import { HttpError } from '../lib/http.js';
import { uid, nowIso, todayStr, text, intOf, oneOf, urlOf, dateOf, listOf } from '../lib/util.js';
import { notify } from '../lib/domain.js';
import { hackView, hackDetail } from '../lib/views.js';

const STATUSES = ['open', 'upcoming', 'ended'];

// Validates the whole hackathon form. `base` holds existing values when editing.
function parseHack(b, base = {}) {
  const m = { ...base, ...b };
  const h = {
    name: text(m.name, 'Name', { min: 3, max: 80, required: true }),
    theme: text(m.theme, 'Theme', { min: 2, max: 60, required: true }),
    org: text(m.org, 'Organiser', { max: 80 }) || 'E-Cell Geeta University',
    status: oneOf(m.status || 'upcoming', STATUSES, 'Status'),
    start: dateOf(m.start, 'Start date'), end: dateOf(m.end, 'End date'), deadline: dateOf(m.deadline, 'Registration deadline'),
    prize: intOf(m.prize, 'Prize pool', { max: 1e8 }), max: intOf(m.max, 'Maximum participants', { max: 100000 }),
    banner: urlOf(m.banner, 'Banner image link'),
    description: text(m.description, 'Description', { max: 2000, multiline: true }),
    rules: text(m.rules, 'Rules', { max: 2000, multiline: true }),
    eligibility: text(m.eligibility, 'Eligibility', { max: 1000, multiline: true }),
    challenges: listOf(m.challenges, 'Challenges', { max: 10, itemMax: 80 }),
  };
  if (h.end < h.start) throw new HttpError(400, 'The end date cannot be before the start date.');
  if (h.deadline > h.start) throw new HttpError(400, 'The registration deadline must be on or before the start date.');
  return h;
}

export default function hackathonRoutes(r, { db, save, need, optional }) {
  const find = (id) => {
    const h = db.hackathons.find((x) => x.id === id);
    if (!h) throw new HttpError(404, 'Hackathon not found.');
    return h;
  };

  r.get('/api/hackathons', optional, (req, res) => {
    const { status, q, sort } = req.query;
    let list = db.hackathons.map((h) => hackView(db, h, req.user));
    if (STATUSES.includes(status)) list = list.filter((h) => h.status === status);
    if (q) { const s = q.toLowerCase(); list = list.filter((h) => `${h.name} ${h.theme} ${h.org}`.toLowerCase().includes(s)); }
    if (sort === 'prize') list.sort((a, b) => b.prize - a.prize);
    else if (sort === 'deadline') list.sort((a, b) => a.deadline.localeCompare(b.deadline));
    else if (sort === 'popular') list.sort((a, b) => b.people - a.people);
    res.json({ hackathons: list });
  });

  r.get('/api/hackathons/:id', optional, (req, res) => res.json({ hackathon: hackDetail(db, find(req.params.id), req.user) }));

  r.post('/api/hackathons', need('admin'), (req, res) => {
    const h = { id: uid('h'), ...parseHack(req.body), judgeIds: [], resultsPublished: false, createdAt: nowIso() };
    db.hackathons.unshift(h);
    save();
    res.json({ hackathon: hackView(db, h) }, 201);
  });

  r.patch('/api/hackathons/:id', need('admin'), (req, res) => {
    const h = find(req.params.id);
    Object.assign(h, parseHack(req.body, h));
    save();
    res.json({ hackathon: hackView(db, h) });
  });

  r.delete('/api/hackathons/:id', need('admin'), (req, res) => {
    const h = find(req.params.id);
    const subIds = new Set(db.submissions.filter((s) => s.hackathonId === h.id).map((s) => s.id));
    db.hackathons = db.hackathons.filter((x) => x.id !== h.id);
    db.registrations = db.registrations.filter((x) => x.hackathonId !== h.id);
    db.submissions = db.submissions.filter((x) => x.hackathonId !== h.id);
    db.evaluations = db.evaluations.filter((x) => !subIds.has(x.submissionId));
    db.announcements = db.announcements.filter((x) => x.hackathonId !== h.id);
    db.certificates = db.certificates.filter((x) => x.hackathonId !== h.id);
    save();
    res.json({ ok: true });
  });

  r.post('/api/hackathons/:id/register', need('participant'), (req, res) => {
    const h = find(req.params.id);
    if (h.status === 'ended') throw new HttpError(409, 'This hackathon has ended.');
    if (h.deadline < todayStr()) throw new HttpError(409, 'The registration deadline has passed.');
    if (db.registrations.some((x) => x.hackathonId === h.id && x.userId === req.user.id)) throw new HttpError(409, 'You are already registered.');
    if (h.max && db.registrations.filter((x) => x.hackathonId === h.id).length >= h.max) throw new HttpError(409, 'This hackathon is full.');
    db.registrations.push({ id: uid('r_'), userId: req.user.id, hackathonId: h.id, createdAt: nowIso() });
    notify(db, req.user.id, `You are registered for ${h.name}. Start by forming a team.`, 'info');
    save();
    res.json({ hackathon: hackView(db, h, req.user) }, 201);
  });

  r.delete('/api/hackathons/:id/register', need('participant'), (req, res) => {
    const h = find(req.params.id);
    if (db.submissions.some((s) => s.hackathonId === h.id && s.userId === req.user.id && s.status !== 'Draft')) throw new HttpError(409, 'You already submitted a project, so you cannot withdraw.');
    if (h.status === 'ended') throw new HttpError(409, 'This hackathon has ended.');
    const before = db.registrations.length;
    db.registrations = db.registrations.filter((x) => !(x.hackathonId === h.id && x.userId === req.user.id));
    if (db.registrations.length === before) throw new HttpError(404, 'You are not registered for this hackathon.');
    db.submissions = db.submissions.filter((s) => !(s.hackathonId === h.id && s.userId === req.user.id && s.status === 'Draft'));
    save();
    res.json({ hackathon: hackView(db, h, req.user) });
  });
}
