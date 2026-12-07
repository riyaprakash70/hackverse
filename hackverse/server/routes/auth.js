import crypto from 'node:crypto';
import { HttpError } from '../lib/http.js';
import { hashPassword, verifyPassword, signToken } from '../lib/auth.js';
import { uid, nowIso, text, emailOf, password, oneOf, urlOf, listOf } from '../lib/util.js';
import { userView } from '../lib/views.js';

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export default function authRoutes(r, { db, save, cfg, secret, need, limit }) {
  const session = (u) => ({ token: signToken({ sub: u.id, role: u.role }, secret), user: userView(u) });

  r.get('/api/health', (req, res) => res.json({ ok: true, demo: cfg.demo, staffSignup: !!cfg.staffCode, time: nowIso() }));

  r.post('/api/auth/register', async (req, res) => {
    limit(req, 'register', 10, 3600e3);
    const b = req.body;
    const name = text(b.name, 'Name', { min: 2, max: 60, required: true });
    const email = emailOf(b.email);
    const pw = password(b.password);
    const role = b.role ? oneOf(b.role, ['participant', 'admin', 'judge'], 'Role') : 'participant';
    if (role !== 'participant') {
      // Anyone could otherwise make themselves an admin, so staff accounts need an invite code.
      if (!cfg.staffCode || !same(b.staffCode || '', cfg.staffCode)) throw new HttpError(403, 'A valid staff invite code is required for admin and judge accounts.');
    }
    if (db.users.some((u) => u.email === email)) throw new HttpError(409, 'That email already has an account.');
    const u = {
      id: uid('u_'), name, email, passHash: await hashPassword(pw), role, status: 'Active', skills: [], bio: '',
      college: text(b.college, 'College', { max: 80 }), course: text(b.course, 'Course', { max: 60 }), year: text(b.year, 'Year', { max: 20 }), createdAt: nowIso(),
    };
    db.users.push(u);
    save();
    res.json(session(u), 201);
  });

  r.post('/api/auth/login', async (req, res) => {
    const email = text(req.body.email, 'Email', { required: true, max: 120 }).toLowerCase();
    limit(req, `login:${email}`, 8, 15 * 60e3);
    const u = db.users.find((x) => x.email === email);
    const ok = u ? await verifyPassword(String(req.body.password || ''), u.passHash) : await verifyPassword('x', 'scrypt$00$00');
    if (!u || !ok) throw new HttpError(401, 'Email or password is wrong.');
    if (u.status === 'Suspended') throw new HttpError(403, 'This account is suspended. Please contact the organisers.');
    limit.reset(req, `login:${email}`);
    res.json(session(u));
  });

  // One-click demo login. Only works while DEMO_MODE is on (never enable it on a public server).
  r.post('/api/auth/demo', (req, res) => {
    if (!cfg.demo) throw new HttpError(403, 'Demo accounts are turned off on this server.');
    const role = oneOf(req.body.role, ['participant', 'admin', 'judge'], 'Role');
    const u = db.users.find((x) => x.role === role && x.email.endsWith('@hackverse.com'));
    if (!u) throw new HttpError(404, 'Demo account not found.');
    res.json(session(u));
  });

  r.get('/api/auth/me', need(), (req, res) => res.json({ user: userView(req.user) }));

  r.patch('/api/auth/me', need(), (req, res) => {
    const b = req.body, u = req.user;
    if (b.name !== undefined) u.name = text(b.name, 'Name', { min: 2, max: 60, required: true });
    if (b.college !== undefined) u.college = text(b.college, 'College', { max: 80 });
    if (b.course !== undefined) u.course = text(b.course, 'Course', { max: 60 });
    if (b.year !== undefined) u.year = text(b.year, 'Year', { max: 20 });
    if (b.bio !== undefined) u.bio = text(b.bio, 'Bio', { max: 300, multiline: true });
    if (b.expertise !== undefined) u.expertise = text(b.expertise, 'Expertise', { max: 60 });
    for (const k of ['github', 'linkedin', 'portfolio']) if (b[k] !== undefined) u[k] = urlOf(b[k], k[0].toUpperCase() + k.slice(1));
    if (b.skills !== undefined) u.skills = listOf(b.skills, 'Skills', { max: 12, itemMax: 24 });
    save();
    res.json({ user: userView(u) });
  });

  r.post('/api/auth/password', need(), async (req, res) => {
    limit(req, `pw:${req.user.id}`, 6, 15 * 60e3);
    if (!(await verifyPassword(String(req.body.current || ''), req.user.passHash))) throw new HttpError(400, 'Your current password is wrong.');
    req.user.passHash = await hashPassword(password(req.body.next));
    save();
    res.json({ ok: true });
  });
}
