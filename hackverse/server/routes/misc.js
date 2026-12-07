import { HttpError } from '../lib/http.js';
import { uid, nowIso, text, emailOf } from '../lib/util.js';
import { judgeCanSee, AWARDS } from '../lib/domain.js';
import { subView } from '../lib/views.js';

export default function miscRoutes(r, { db, save, need, limit }) {
  r.post('/api/contact', (req, res) => {
    limit(req, 'contact', 5, 3600e3);
    const m = { id: uid('m_'), name: text(req.body.name, 'Name', { min: 2, max: 60, required: true }), email: emailOf(req.body.email), text: text(req.body.message, 'Message', { min: 5, max: 1500, required: true, multiline: true }), read: false, createdAt: nowIso() };
    db.messages.unshift(m);
    save();
    res.json({ ok: true }, 201);
  });

  r.get('/api/announcements', (req, res) => {
    const { hackathonId } = req.query;
    const list = db.announcements.filter((a) => !hackathonId || a.hackathonId === hackathonId).slice(0, 30)
      .map((a) => ({ id: a.id, text: a.text, createdAt: a.createdAt, hackathon: db.hackathons.find((h) => h.id === a.hackathonId)?.name || null }));
    res.json({ announcements: list });
  });

  r.get('/api/winners', (req, res) => {
    const rows = db.submissions.filter((s) => s.award === 'First').map((s) => {
      const h = db.hackathons.find((x) => x.id === s.hackathonId);
      return { team: subView(db, s).team, project: s.project, hackathon: h?.name || '', score: s.score, end: h?.end || '' };
    }).sort((a, b) => b.end.localeCompare(a.end)).slice(0, 6);
    res.json({ winners: rows });
  });

  r.get('/api/certificates/verify/:code', (req, res) => {
    const c = db.certificates.find((x) => x.code === req.params.code.toUpperCase());
    if (!c) throw new HttpError(404, 'No certificate with that code was found.');
    const h = db.hackathons.find((x) => x.id === c.hackathonId);
    res.json({ valid: true, name: db.users.find((u) => u.id === c.userId)?.name || 'Participant', award: c.award, hackathon: h?.name || 'Hackathon', organiser: h?.org || 'E-Cell Geeta University', issuedAt: c.issuedAt, isWinner: AWARDS.includes(c.award) });
  });

  // numbers for the sidebar badges
  r.get('/api/counters', need(), (req, res) => {
    const u = req.user, out = { notifications: db.notifications.filter((n) => n.userId === u.id && !n.read).length };
    if (u.role === 'admin') out.messages = db.messages.filter((m) => !m.read).length;
    if (u.role === 'judge') out.pending = db.submissions.filter((s) => judgeCanSee(db, u.id, s) && !db.evaluations.some((e) => e.submissionId === s.id && e.judgeId === u.id)).length;
    res.json(out);
  });

  // ---------- notifications (any signed-in user) ----------
  r.get('/api/me/notifications', need(), (req, res) => {
    const list = db.notifications.filter((n) => n.userId === req.user.id).slice(0, 100);
    res.json({ notifications: list.map((n) => ({ id: n.id, type: n.type, text: n.text, read: n.read, data: n.data, createdAt: n.createdAt })) });
  });

  r.post('/api/me/notifications/read', need(), (req, res) => {
    const ids = Array.isArray(req.body.ids) ? new Set(req.body.ids) : null;
    db.notifications.forEach((n) => { if (n.userId === req.user.id && (req.body.all || ids?.has(n.id))) n.read = true; });
    save();
    res.json({ ok: true });
  });

  r.delete('/api/me/notifications/:id', need(), (req, res) => {
    db.notifications = db.notifications.filter((n) => !(n.id === req.params.id && n.userId === req.user.id));
    save();
    res.json({ ok: true });
  });
}
