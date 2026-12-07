// Tiny HTTP layer (router, JSON body parsing, CORS, static files) built on node:http.
// It follows the same style as Express (router.get('/path/:id', handler)) so it is easy to read
// and easy to swap for Express later if you want to.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

export class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export function createRouter() {
  const routes = [];
  const add = (method) => (pattern, ...handlers) => {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:([A-Za-z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    routes.push({ method, re, keys, handlers });
  };
  return {
    get: add('GET'), post: add('POST'), patch: add('PATCH'), put: add('PUT'), delete: add('DELETE'),
    find(method, pathname) {
      let pathMatched = false;
      for (const r of routes) {
        const m = r.re.exec(pathname);
        if (!m) continue;
        if (r.method !== method) { pathMatched = true; continue; }
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return { route: r, params, pathMatched: true };
      }
      return { route: null, params: {}, pathMatched };
    },
  };
}

function readBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let failed = false;
    req.on('data', (c) => {
      if (failed) return;
      size += c.length;
      if (size > limit) { failed = true; reject(new HttpError(413, 'Request body is too large.')); return; }
      chunks.push(c);
    });
    req.on('end', () => { if (!failed) resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

// Serves the built frontend (dist/) and falls back to index.html for client-side routes.
function serveStatic(root, req, res) {
  if (!fs.existsSync(root)) return false;
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  let file = path.join(root, decodeURIComponent(req.path));
  if (!file.startsWith(root)) { res.writeHead(403); res.end('Forbidden'); return true; }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = path.join(root, 'index.html');
  if (!fs.existsSync(file)) return false;
  const ext = path.extname(file).toLowerCase();
  const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
  headers['Cache-Control'] = req.path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return true; }
  fs.createReadStream(file).pipe(res);
  return true;
}

export function createHttpServer({ router, staticDir, corsOrigin = '*', trustProxy = false }) {
  return http.createServer(async (req, res) => {
    res.json = (data, status = 200) => {
      const body = JSON.stringify(data);
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
      res.end(body);
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      req.path = url.pathname;
      req.query = Object.fromEntries(url.searchParams);
      const fwd = trustProxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      req.ip = fwd || req.socket.remoteAddress || 'unknown';
      req.body = {};

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      if (req.path.startsWith('/api/')) {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Access-Control-Allow-Origin', corsOrigin);
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
        res.setHeader('Vary', 'Origin');
        if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
      }

      if (!req.path.startsWith('/api/')) {
        if (staticDir && serveStatic(staticDir, req, res)) return;
        return res.json({ error: 'Not found' }, 404);
      }

      const { route, params, pathMatched } = router.find(req.method, req.path);
      if (!route) return res.json({ error: pathMatched ? 'Method not allowed' : 'Not found' }, pathMatched ? 405 : 404);
      req.params = params;

      if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
        const raw = await readBody(req);
        if (raw) {
          try { req.body = JSON.parse(raw); } catch { throw new HttpError(400, 'Request body must be valid JSON.'); }
          if (req.body === null || typeof req.body !== 'object' || Array.isArray(req.body)) throw new HttpError(400, 'Request body must be a JSON object.');
        }
      }
      for (const h of route.handlers) {
        await h(req, res);
        if (res.writableEnded) break;
      }
      if (!res.writableEnded) res.json({ ok: true });
    } catch (err) {
      if (res.writableEnded) return;
      if (err instanceof HttpError) return res.json({ error: err.message, ...(err.extra || {}) }, err.status);
      if (err instanceof URIError) return res.json({ error: 'Bad request' }, 400);
      console.error('[server error]', err);
      res.json({ error: 'Something went wrong on the server.' }, 500);
    }
  });
}
