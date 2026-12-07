import { HttpError } from '../lib/http.js';
import { nowIso, uid, text } from '../lib/util.js';
import { CRITERIA, judgeCanSee, memberIds, notify, recompute } from '../lib/domain.js';
import { subView } from '../lib/views.js';

export default function judgingRoutes(r, { db, save, need }) {
  const judge = need('judge');
  const visible = (u) => db.submissions.filter((s) => judgeCanSee(db, u.id, s));
  const myEval = (u, s) => db.evaluations.find((e) => e.submissionId === s.id && e.judgeId === u.id);
  const pendingFor = (u) => visible(u).filter((s) => !myEval(u, s));
  const getSub = (req) => {
    const s = db.submissions.find((x) => x.id === req.params.id);
    if (!s || !judgeCanSee(db, req.user.id, s)) throw new HttpError(404, 'Submission not found.');
    return s;
  };

  r.get('/api/judge/dashboard', judge, (req, res) => {
    const u = req.user, vis = visible(u), mine = db.evaluations.filter((e) => e.judgeId === u.id && vis.some((s) => s.id === e.submissionId));
    const pending = pendingFor(u);
    res.json({
      stats: {
        hackathons: db.hackathons.filter((h) => h.judgeIds.includes(u.id)).length, pending: pending.length, completed: mine.length,
        average: mine.length ? Math.round((mine.reduce((a, e) => a + e.total, 0) / mine.length) * 10) / 10 : 0,
      },
      next: pending.slice(0, 3).map((s) => subView(db, s, { judgeId: u.id })),
      recent: mine.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4).map((e) => ({ id: e.submissionId, project: db.submissions.find((s) => s.id === e.submissionId)?.project, total: e.total, at: e.updatedAt })),
    });
  });

  r.get('/api/judge/hackathons', judge, (req, res) => {
    const rows = db.hackathons.filter((h) => h.judgeIds.includes(req.user.id)).map((h) => {
      const subs = visible(req.user).filter((s) => s.hackathonId === h.id);
      return { id: h.id, name: h.name, theme: h.theme, status: h.status, prize: h.prize, end: h.end, submissions: subs.length, scored: subs.filter((s) => myEval(req.user, s)).length };
    });
    res.json({ hackathons: rows });
  });

  r.get('/api/judge/submissions', judge, (req, res) => {
    const { status, hackathonId, q } = req.query, u = req.user;
    let list = visible(u);
    if (hackathonId) list = list.filter((s) => s.hackathonId === hackathonId);
    if (status === 'pending') list = list.filter((s) => !myEval(u, s));
    if (status === 'done') list = list.filter((s) => myEval(u, s));
    let rows = list.map((s) => subView(db, s, { judgeId: u.id }));
    if (q) { const k = q.toLowerCase(); rows = rows.filter((s) => `${s.project} ${s.team} ${s.hack}`.toLowerCase().includes(k)); }
    const hackathons = db.hackathons.filter((h) => h.judgeIds.includes(u.id)).map((h) => ({ id: h.id, name: h.name }));
    res.json({ submissions: rows, hackathons, criteria: CRITERIA });
  });

  r.get('/api/judge/submissions/:id', judge, (req, res) => res.json({ submission: subView(db, getSub(req), { judgeId: req.user.id }), criteria: CRITERIA }));

  r.post('/api/judge/submissions/:id/evaluate', judge, (req, res) => {
    const s = getSub(req), u = req.user;
    const h = db.hackathons.find((x) => x.id === s.hackathonId);
    if (h?.resultsPublished) throw new HttpError(409, 'Results were already announced for this hackathon.');
    const scores = req.body.scores;
    if (!Array.isArray(scores) || scores.length !== CRITERIA.length || scores.some((n) => !Number.isInteger(n) || n < 0 || n > 10)) {
      throw new HttpError(400, `Give ${CRITERIA.length} scores, each a whole number from 0 to 10.`);
    }
    let ev = myEval(u, s);
    // leaving `feedback` out of a re-score keeps the earlier comment
    const feedback = req.body.feedback === undefined && ev ? ev.feedback : text(req.body.feedback, 'Feedback', { max: 600, multiline: true });
    const total = scores.reduce((a, b) => a + b, 0);
    const first = !s.score && !db.evaluations.some((e) => e.submissionId === s.id);
    if (ev) Object.assign(ev, { scores, total, feedback, updatedAt: nowIso() });
    else { ev = { id: uid('e_'), submissionId: s.id, judgeId: u.id, scores, total, feedback, createdAt: nowIso(), updatedAt: nowIso() }; db.evaluations.push(ev); }
    recompute(db, s);
    s.updatedAt = nowIso();
    if (first) memberIds(db, s).forEach((id) => notify(db, id, `Your submission for ${h?.name || 'a hackathon'} was evaluated.`, 'eval', { submissionId: s.id }));
    save();
    const next = pendingFor(u).find((x) => x.id !== s.id);
    res.json({ submission: subView(db, s, { judgeId: u.id }), nextId: next?.id || null });
  });

  r.get('/api/judge/leaderboard', judge, (req, res) => {
    const u = req.user;
    let list = visible(u).filter((s) => s.status === 'Evaluated' && s.score != null);
    if (req.query.hackathonId) list = list.filter((s) => s.hackathonId === req.query.hackathonId);
    list.sort((a, b) => b.score - a.score);
    const hackathons = db.hackathons.filter((h) => h.judgeIds.includes(u.id)).map((h) => ({ id: h.id, name: h.name }));
    res.json({ rows: list.map((s, i) => { const v = subView(db, s, { judgeId: u.id }); return { id: s.id, rank: i + 1, team: v.team, project: v.project, hack: v.hack, score: s.score, reviews: v.reviews, mine: v.mine?.total ?? null, award: s.award }; }), hackathons });
  });
}
