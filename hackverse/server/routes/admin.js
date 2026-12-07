import { HttpError } from '../lib/http.js';
import { uid, nowIso, text, emailOf, password, listOf, oneOf, randomPassword } from '../lib/util.js';
import { hashPassword } from '../lib/auth.js';
import { AWARDS, notify, recompute, ranking, publishResults } from '../lib/domain.js';
import { userView, teamView, subView } from '../lib/views.js';

const byId = (arr, id) => arr.find((x) => x.id === id);

export default function adminRoutes(r, { db, save, need }) {
  const admin = need('admin');
  const user = (id) => byId(db.users, id)?.name || 'Someone';
  const hackName = (id) => byId(db.hackathons, id)?.name || 'a hackathon';

  // ---------- overview + analytics ----------
  const lastDays = (n) => Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.now() - (n - 1 - i) * 864e5);
    return { key: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }) };
  });
  const perDay = (items, field, days) => days.map((d) => items.filter((x) => String(x[field] || '').slice(0, 10) === d.key).length);

  r.get('/api/admin/stats', admin, (req, res) => {
    const days = lastDays(7);
    const participants = db.users.filter((u) => u.role === 'participant');
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - (5 - i));
      return { key: d.toISOString().slice(0, 7), label: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }) };
    });
    const colleges = {};
    participants.forEach((p) => { const c = p.college || 'Other'; colleges[c] = (colleges[c] || 0) + 1; });
    const topColleges = Object.entries(colleges).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sizes = [1, 2, 3, 4].map((n) => db.teams.filter((t) => t.memberIds.length === n).length);
    const hacks = db.hackathons.slice(0, 8);
    res.json({
      counts: {
        hackathons: db.hackathons.length, active: db.hackathons.filter((h) => h.status === 'open').length, participants: participants.length,
        teams: db.teams.length, submissions: db.submissions.filter((s) => s.status !== 'Draft').length,
        judges: db.users.filter((u) => u.role === 'judge').length, evaluated: db.submissions.filter((s) => s.status === 'Evaluated').length,
        messages: db.messages.filter((m) => !m.read).length,
      },
      byStatus: { open: db.hackathons.filter((h) => h.status === 'open').length, upcoming: db.hackathons.filter((h) => h.status === 'upcoming').length, ended: db.hackathons.filter((h) => h.status === 'ended').length },
      registrations7d: { labels: days.map((d) => d.label), data: perDay(db.registrations, 'createdAt', days) },
      submissions7d: { labels: days.map((d) => d.label), data: perDay(db.submissions.filter((s) => s.submittedAt), 'submittedAt', days) },
      participantsByMonth: { labels: months.map((m) => m.label), data: months.map((m) => participants.filter((p) => String(p.createdAt).slice(0, 7) === m.key).length) },
      submissionsPerHack: { labels: hacks.map((h) => h.name.length > 9 ? h.name.slice(0, 8) + '…' : h.name), data: hacks.map((h) => db.submissions.filter((s) => s.hackathonId === h.id && s.status !== 'Draft').length) },
      teamSizes: { labels: ['1', '2', '3', '4'], data: sizes },
      colleges: { labels: topColleges.map(([c]) => c.replace('University', 'Univ.')), data: topColleges.map(([, n]) => n) },
    });
  });

  r.get('/api/admin/activity', admin, (req, res) => {
    const ev = [];
    db.registrations.slice(-25).forEach((x) => ev.push({ id: x.id, type: 'registration', text: `${user(x.userId)} registered for ${hackName(x.hackathonId)}`, at: x.createdAt }));
    db.submissions.filter((s) => s.submittedAt).slice(-25).forEach((s) => ev.push({ id: s.id, type: 'submission', text: `${subView(db, s).team} submitted ${s.project}`, at: s.submittedAt }));
    db.evaluations.slice(-25).forEach((e) => ev.push({ id: e.id, type: 'evaluation', text: `${user(e.judgeId)} scored ${byId(db.submissions, e.submissionId)?.project || 'a project'}`, at: e.updatedAt }));
    db.messages.slice(-10).forEach((m) => ev.push({ id: m.id, type: 'message', text: `New message from ${m.name}`, at: m.createdAt }));
    res.json({ activity: ev.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10) });
  });

  // ---------- people ----------
  r.get('/api/admin/participants', admin, (req, res) => {
    const q = (req.query.q || '').toLowerCase();
    const rows = db.users.filter((u) => u.role === 'participant' && (!q || `${u.name} ${u.email} ${u.college}`.toLowerCase().includes(q))).map((u) => ({
      ...userView(u), hackathons: db.registrations.filter((x) => x.userId === u.id).length,
      teams: db.teams.filter((t) => t.memberIds.includes(u.id)).map((t) => t.name),
      submissions: db.submissions.filter((s) => s.userId === u.id || db.teams.some((t) => t.id === s.teamId && t.memberIds.includes(u.id))).length,
    }));
    res.json({ participants: rows });
  });

  r.patch('/api/admin/users/:id', admin, (req, res) => {
    const u = byId(db.users, req.params.id);
    if (!u) throw new HttpError(404, 'User not found.');
    if (u.role === 'admin') throw new HttpError(400, 'Admin accounts cannot be changed here.');
    u.status = oneOf(req.body.status, ['Active', 'Suspended'], 'Status');
    save();
    res.json({ user: userView(u) });
  });

  r.get('/api/admin/teams', admin, (req, res) => res.json({ teams: db.teams.map((t) => teamView(db, t)) }));

  r.delete('/api/admin/teams/:id', admin, (req, res) => {
    const t = byId(db.teams, req.params.id);
    if (!t) throw new HttpError(404, 'Team not found.');
    const subIds = new Set(db.submissions.filter((s) => s.teamId === t.id).map((s) => s.id));
    db.teams = db.teams.filter((x) => x.id !== t.id);
    db.invites = db.invites.filter((i) => i.teamId !== t.id);
    db.submissions = db.submissions.filter((s) => s.teamId !== t.id);
    db.evaluations = db.evaluations.filter((e) => !subIds.has(e.submissionId));
    t.memberIds.forEach((id) => notify(db, id, `${t.name} was removed by an organiser.`, 'info'));
    save();
    res.json({ ok: true });
  });

  // ---------- submissions ----------
  r.get('/api/admin/submissions', admin, (req, res) => {
    const { hackathonId, status } = req.query;
    let list = db.submissions.filter((s) => !hackathonId || s.hackathonId === hackathonId);
    if (status) list = list.filter((s) => (s.disqualified ? 'Disqualified' : s.status) === status);
    list.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    res.json({ submissions: list.map((s) => subView(db, s)) });
  });

  r.post('/api/admin/submissions/:id/assign', admin, (req, res) => {
    const s = byId(db.submissions, req.params.id);
    if (!s) throw new HttpError(404, 'Submission not found.');
    const j = db.users.find((u) => u.id === req.body.judgeId && u.role === 'judge');
    if (!j) throw new HttpError(404, 'Judge not found.');
    const on = req.body.assigned !== false;
    if (on && !s.judgeIds.includes(j.id)) s.judgeIds.push(j.id);
    if (!on) s.judgeIds = s.judgeIds.filter((id) => id !== j.id);
    save();
    res.json({ submission: subView(db, s) });
  });

  r.post('/api/admin/submissions/:id/disqualify', admin, (req, res) => {
    const s = byId(db.submissions, req.params.id);
    if (!s) throw new HttpError(404, 'Submission not found.');
    s.disqualified = req.body.on !== false;
    if (s.disqualified) s.award = null;
    save();
    res.json({ submission: subView(db, s) });
  });

  // ---------- judges ----------
  const judgeView = (u) => {
    const hacks = db.hackathons.filter((h) => h.judgeIds.includes(u.id));
    return { ...userView(u), hackathonIds: hacks.map((h) => h.id), hacks: hacks.map((h) => h.name), reviews: db.evaluations.filter((e) => e.judgeId === u.id).length };
  };
  const setAssignments = (judge, ids) => {
    const set = new Set(ids);
    db.hackathons.forEach((h) => {
      const has = h.judgeIds.includes(judge.id);
      if (set.has(h.id) && !has) h.judgeIds.push(judge.id);
      if (!set.has(h.id) && has) h.judgeIds = h.judgeIds.filter((id) => id !== judge.id);
    });
  };

  r.get('/api/admin/judges', admin, (req, res) => res.json({ judges: db.users.filter((u) => u.role === 'judge').map(judgeView) }));

  r.post('/api/admin/judges', admin, async (req, res) => {
    const b = req.body;
    const email = emailOf(b.email);
    if (db.users.some((u) => u.email === email)) throw new HttpError(409, 'That email already has an account.');
    const temp = b.password ? password(b.password) : randomPassword();
    const u = { id: uid('u_'), name: text(b.name, 'Name', { min: 2, max: 60, required: true }), email, passHash: await hashPassword(temp), role: 'judge', status: 'Active', skills: [], bio: '', expertise: text(b.expertise, 'Expertise', { max: 60 }) || 'General', createdAt: nowIso() };
    db.users.push(u);
    save();
    res.json({ judge: judgeView(u), tempPassword: b.password ? null : temp }, 201);
  });

  r.patch('/api/admin/judges/:id', admin, (req, res) => {
    const u = db.users.find((x) => x.id === req.params.id && x.role === 'judge');
    if (!u) throw new HttpError(404, 'Judge not found.');
    if (req.body.name !== undefined) u.name = text(req.body.name, 'Name', { min: 2, max: 60, required: true });
    if (req.body.expertise !== undefined) u.expertise = text(req.body.expertise, 'Expertise', { max: 60 });
    if (req.body.hackathonIds !== undefined) {
      const ids = listOf(req.body.hackathonIds, 'Hackathons', { max: 100, itemMax: 40 });
      if (ids.some((id) => !byId(db.hackathons, id))) throw new HttpError(400, 'One of the hackathons does not exist.');
      setAssignments(u, ids);
    }
    save();
    res.json({ judge: judgeView(u) });
  });

  r.delete('/api/admin/judges/:id', admin, (req, res) => {
    const u = db.users.find((x) => x.id === req.params.id && x.role === 'judge');
    if (!u) throw new HttpError(404, 'Judge not found.');
    const touched = new Set(db.evaluations.filter((e) => e.judgeId === u.id).map((e) => e.submissionId));
    db.evaluations = db.evaluations.filter((e) => e.judgeId !== u.id);
    db.users = db.users.filter((x) => x.id !== u.id);
    db.hackathons.forEach((h) => { h.judgeIds = h.judgeIds.filter((id) => id !== u.id); });
    db.submissions.forEach((s) => { s.judgeIds = s.judgeIds.filter((id) => id !== u.id); if (touched.has(s.id)) recompute(db, s); });
    save();
    res.json({ ok: true });
  });

  // ---------- announcements ----------
  r.post('/api/admin/announcements', admin, (req, res) => {
    const msg = text(req.body.text, 'Announcement', { min: 3, max: 280, required: true });
    const hackathonId = req.body.hackathonId || null;
    if (hackathonId && !byId(db.hackathons, hackathonId)) throw new HttpError(404, 'Hackathon not found.');
    const a = { id: uid('a_'), text: msg, hackathonId, authorId: req.user.id, createdAt: nowIso() };
    db.announcements.unshift(a);
    const audience = new Set(hackathonId
      ? db.registrations.filter((x) => x.hackathonId === hackathonId).map((x) => x.userId)
      : db.users.filter((u) => u.role === 'participant' && u.status === 'Active').map((u) => u.id));
    audience.forEach((id) => notify(db, id, hackathonId ? `${hackName(hackathonId)}: ${msg}` : msg, 'announce', { hackathonId }));
    save();
    res.json({ announcement: { id: a.id, text: a.text, createdAt: a.createdAt, hackathon: hackathonId ? hackName(hackathonId) : null, audience: audience.size } }, 201);
  });

  r.delete('/api/admin/announcements/:id', admin, (req, res) => {
    const before = db.announcements.length;
    db.announcements = db.announcements.filter((a) => a.id !== req.params.id);
    if (db.announcements.length === before) throw new HttpError(404, 'Announcement not found.');
    save();
    res.json({ ok: true });
  });

  // ---------- results ----------
  const resultsView = (h) => ({
    hackathon: { id: h.id, name: h.name, status: h.status, resultsPublished: !!h.resultsPublished },
    rows: ranking(db, h.id).map((s, i) => ({ id: s.id, rank: i + 1, team: subView(db, s).team, project: s.project, score: s.score, reviews: db.evaluations.filter((e) => e.submissionId === s.id).length, award: s.award, suggested: AWARDS[i] || 'None' })),
  });

  r.get('/api/admin/results', admin, (req, res) => {
    const options = db.hackathons.map((h) => ({ id: h.id, name: h.name, resultsPublished: !!h.resultsPublished, evaluated: ranking(db, h.id).length }));
    const id = req.query.hackathonId || options.find((o) => o.evaluated)?.id || options[0]?.id;
    const h = byId(db.hackathons, id);
    res.json({ hackathons: options, ...(h ? resultsView(h) : { hackathon: null, rows: [] }) });
  });

  r.post('/api/admin/results/announce', admin, (req, res) => {
    const h = byId(db.hackathons, req.body.hackathonId);
    if (!h) throw new HttpError(404, 'Hackathon not found.');
    if (!ranking(db, h.id).length) throw new HttpError(409, 'No evaluated submissions to rank yet.');
    const awards = {};
    for (const [id, label] of Object.entries(req.body.awards || {})) awards[id] = oneOf(label, [...AWARDS, 'None'], 'Award');
    publishResults(db, h, awards);
    save();
    res.json(resultsView(h));
  });

  // ---------- contact inbox ----------
  r.get('/api/admin/messages', admin, (req, res) => res.json({ messages: db.messages.map((m) => ({ ...m })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }));
  r.patch('/api/admin/messages/:id', admin, (req, res) => {
    const m = byId(db.messages, req.params.id);
    if (!m) throw new HttpError(404, 'Message not found.');
    m.read = req.body.read !== false;
    save();
    res.json({ message: m });
  });
  r.delete('/api/admin/messages/:id', admin, (req, res) => {
    const before = db.messages.length;
    db.messages = db.messages.filter((m) => m.id !== req.params.id);
    if (db.messages.length === before) throw new HttpError(404, 'Message not found.');
    save();
    res.json({ ok: true });
  });
}
