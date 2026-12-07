// Builds the whole server. Kept separate from index.js so the tests can start it on a random port.
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRouter, createHttpServer, HttpError } from './lib/http.js';
import { createStore } from './lib/store.js';
import { verifyToken } from './lib/auth.js';
import { seedDemo, seedAdminOnly } from './seed.js';
import authRoutes from './routes/auth.js';
import hackathonRoutes from './routes/hackathons.js';
import participantRoutes from './routes/participant.js';
import adminRoutes from './routes/admin.js';
import judgingRoutes from './routes/judging.js';
import miscRoutes from './routes/misc.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export function readConfig(env = process.env) {
  const prod = env.NODE_ENV === 'production';
  const flag = (v, fallback) => (v === undefined || v === '' ? fallback : ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase()));
  return {
    port: Number(env.PORT) || 5000,
    dataFile: env.DATA_FILE || path.join(here, 'data', 'db.json'),
    staticDir: env.STATIC_DIR || path.join(here, '..', 'dist'),
    corsOrigin: env.CORS_ORIGIN || '*',
    prod,
    demo: flag(env.DEMO_MODE, !prod),         // one-click demo logins + sample data
    seedDemo: flag(env.SEED_DEMO, !prod),
    staffCode: env.STAFF_CODE ?? (prod ? '' : 'hackverse-staff'), // lets people sign up as admin/judge
    adminEmail: env.ADMIN_EMAIL, adminPassword: env.ADMIN_PASSWORD,
    jwtSecret: env.JWT_SECRET,
    rateLimit: flag(env.RATE_LIMIT, true),
    trustProxy: flag(env.TRUST_PROXY, false),
  };
}

export async function createApp(overrides = {}) {
  const cfg = { ...readConfig(), ...overrides };
  const store = createStore(cfg.dataFile);
  const { db } = store;

  if (!db.meta.secret) { db.meta.secret = crypto.randomBytes(32).toString('hex'); store.save(); }
  const secret = cfg.jwtSecret || db.meta.secret;
  if (cfg.prod && !cfg.jwtSecret) console.warn('[hackverse] JWT_SECRET is not set. A random secret saved in the database file is being used.');

  if (db.users.length === 0) {
    if (cfg.seedDemo) await seedDemo(db); else await seedAdminOnly(db, { email: cfg.adminEmail, password: cfg.adminPassword });
    store.save();
  }

  // --- tiny in-memory rate limiter (per IP + key) ---
  const hits = new Map();
  const limit = (req, key, max, windowMs) => {
    if (!cfg.rateLimit) return;
    const k = `${key}|${req.ip}`, t = Date.now();
    const recent = (hits.get(k) || []).filter((x) => t - x < windowMs);
    if (recent.length >= max) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
    recent.push(t);
    hits.set(k, recent);
    if (hits.size > 5000) for (const [key2, v] of hits) if (!v.some((x) => t - x < windowMs)) hits.delete(key2);
  };
  limit.reset = (req, key) => hits.delete(`${key}|${req.ip}`);

  // --- auth middleware ---
  const userFrom = (req) => {
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
    const p = m && verifyToken(m[1], secret);
    return p ? db.users.find((u) => u.id === p.sub) || null : null;
  };
  const optional = (req) => { const u = userFrom(req); req.user = u && u.status !== 'Suspended' ? u : null; };
  const need = (...roles) => (req) => {
    const u = userFrom(req);
    if (!u) throw new HttpError(401, 'Please log in to continue.');
    if (u.status === 'Suspended') throw new HttpError(403, 'This account is suspended. Please contact the organisers.');
    if (roles.length && !roles.includes(u.role)) throw new HttpError(403, 'You do not have access to this.');
    req.user = u;
  };

  const router = createRouter();
  const ctx = { db, save: store.save, cfg, secret, need, optional, limit };
  [authRoutes, hackathonRoutes, participantRoutes, adminRoutes, judgingRoutes, miscRoutes].forEach((mount) => mount(router, ctx));

  const server = createHttpServer({ router, staticDir: cfg.staticDir, corsOrigin: cfg.corsOrigin, trustProxy: cfg.trustProxy });
  return {
    server, store, cfg, db,
    listen: (port = cfg.port) => new Promise((resolve) => server.listen(port, () => resolve(server.address().port))),
    close: () => new Promise((resolve) => { store.flush(); server.close(() => resolve()); server.closeAllConnections?.(); }),
  };
}
