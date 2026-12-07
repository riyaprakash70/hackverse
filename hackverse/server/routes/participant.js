import { HttpError } from '../lib/http.js';
import { uid, nowIso, todayStr, text, emailOf, urlOf, listOf, teamCode } from '../lib/util.js';
import { notify, isOwner } from '../lib/domain.js';
import { hackView, teamView, subView } from '../lib/views.js';

const MAX_TEAM = 4;

export default function participantRoutes(r, { db, save, need }) {
  const me = need('participant');
  const myTeamIds = (u) => db.teams.filter((t) => t.memberIds.includes(u.id)).map((t) => t.id);
  const mySubs = (u) => db.submissions.filter((s) => s.userId === u.id || myTeamIds(u).includes(s.teamId));
  const team = (id) => { const t = db.teams.find((x) => x.id === String(id).toUpperCase()); if (!t) throw new HttpError(404, 'Team not found.'); return t; };
  const leaderOf = (u, t) => { if (t.leaderId !== u.id) throw new HttpError(403, 'Only the team leader can do that.'); };

  // ---------- dashboard ----------
  r.get('/api/me/dashboard', me, (req, res) => {
    const u = req.user;
    const joinedIds = db.registrations.filter((x) => x.userId === u.id).map((x) => x.hackathonId);
    const joined = db.hackathons.filter((h) => joinedIds.includes(h.id));
    const subs = mySubs(u);
    const fields = [u.college, u.course, u.year, u.github, u.linkedin, u.portfolio, u.bio, (u.skills || []).length >= 3 ? 'ok' : ''];
    const missing = ['college', 'course', 'year', 'GitHub link', 'LinkedIn link', 'portfolio link', 'bio', 'three skills'].filter((_, i) => !fields[i]);
    const next = joined.filter((h) => h.status !== 'ended' && h.deadline >= todayStr()).sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
    res.json({
      stats: {
        joined: joined.length, completed: joined.filter((h) => h.status === 'ended').length, teams: myTeamIds(u).length,
        submissions: subs.filter((s) => s.status !== 'Draft').length, wins: subs.filter((s) => s.award === 'First').length,
        certificates: db.certificates.filter((c) => c.userId === u.id).length,
      },
      open: db.hackathons.filter((h) => h.status === 'open' && !joinedIds.includes(h.id) && h.deadline >= todayStr()).slice(0, 3).map((h) => hackView(db, h, u)),
      nextDeadline: next ? { id: next.id, name: next.name, deadline: next.deadline } : null,
      announcements: db.announcements.filter((a) => !a.hackathonId || joinedIds.includes(a.hackathonId)).slice(0, 5)
        .map((a) => ({ id: a.id, text: a.text, createdAt: a.createdAt, hackathon: db.hackathons.find((h) => h.id === a.hackathonId)?.name || null })),
      completeness: { percent: Math.round(((fields.length - missing.length) / fields.length) * 100), missing },
    });
  });

  r.get('/api/me/hackathons', me, (req, res) => {
    const u = req.user;
    const rows = db.registrations.filter((x) => x.userId === u.id).map((x) => {
      const h = db.hackathons.find((y) => y.id === x.hackathonId);
      if (!h) return null;
      const sub = mySubs(u).find((s) => s.hackathonId === h.id);
      const progress = !sub ? (h.status === 'upcoming' ? 10 : 20) : sub.status === 'Draft' ? 55 : 100;
      return { ...hackView(db, h, u), registeredAt: x.createdAt, progress, submission: sub ? { id: sub.id, status: sub.disqualified ? 'Disqualified' : sub.status, project: sub.project, award: sub.award } : null };
    }).filter(Boolean);
    res.json({ hackathons: rows });
  });

  // ---------- teams ----------
  r.get('/api/me/teams', me, (req, res) => {
    const u = req.user;
    const invites = db.invites.filter((i) => i.userId === u.id && i.status === 'pending').map((i) => ({
      id: i.id, team: { id: i.teamId, name: db.teams.find((t) => t.id === i.teamId)?.name || 'Team' },
      from: db.users.find((x) => x.id === i.invitedBy)?.name || 'Someone', createdAt: i.createdAt,
    }));
    res.json({ teams: db.teams.filter((t) => t.memberIds.includes(u.id)).map((t) => teamView(db, t)), invites });
  });

  r.post('/api/teams', me, (req, res) => {
    let id; do { id = teamCode(); } while (db.teams.some((t) => t.id === id));
    const t = { id, name: text(req.body.name, 'Team name', { min: 2, max: 40, required: true }), leaderId: req.user.id, memberIds: [req.user.id], skills: listOf(req.body.skills, 'Skills', { max: 8, itemMax: 24 }), createdAt: nowIso() };
    db.teams.push(t);
    save();
    res.json({ team: teamView(db, t) }, 201);
  });

  r.post('/api/teams/join', me, (req, res) => {
    const t = team(text(req.body.code, 'Team ID', { required: true, max: 20 }));
    if (t.memberIds.includes(req.user.id)) throw new HttpError(409, 'You are already in this team.');
    if (t.memberIds.length >= MAX_TEAM) throw new HttpError(409, `This team is full (${MAX_TEAM} members).`);
    t.memberIds.push(req.user.id);
    notify(db, t.leaderId, `${req.user.name} joined ${t.name}.`, 'info');
    save();
    res.json({ team: teamView(db, t) });
  });

  r.patch('/api/teams/:id', me, (req, res) => {
    const t = team(req.params.id); leaderOf(req.user, t);
    if (req.body.name !== undefined) t.name = text(req.body.name, 'Team name', { min: 2, max: 40, required: true });
    if (req.body.skills !== undefined) t.skills = listOf(req.body.skills, 'Skills', { max: 8, itemMax: 24 });
    save();
    res.json({ team: teamView(db, t) });
  });

  r.post('/api/teams/:id/invite', me, (req, res) => {
    const t = team(req.params.id); leaderOf(req.user, t);
    const email = emailOf(req.body.email);
    const target = db.users.find((u) => u.email === email && u.role === 'participant');
    if (!target) throw new HttpError(404, 'No participant has that email yet. Ask them to sign up first.');
    if (t.memberIds.includes(target.id)) throw new HttpError(409, `${target.name} is already in the team.`);
    if (t.memberIds.length >= MAX_TEAM) throw new HttpError(409, `This team is full (${MAX_TEAM} members).`);
    if (db.invites.some((i) => i.teamId === t.id && i.userId === target.id && i.status === 'pending')) throw new HttpError(409, 'An invite is already waiting for that person.');
    const inv = { id: uid('i_'), teamId: t.id, userId: target.id, invitedBy: req.user.id, status: 'pending', createdAt: nowIso() };
    db.invites.push(inv);
    notify(db, target.id, `${req.user.name} invited you to join ${t.name}.`, 'invite', { inviteId: inv.id, teamId: t.id });
    save();
    res.json({ ok: true, invitedName: target.name }, 201);
  });

  const answer = (accept) => (req, res) => {
    const inv = db.invites.find((i) => i.id === req.params.id && i.userId === req.user.id && i.status === 'pending');
    if (!inv) throw new HttpError(404, 'That invite is no longer available.');
    const t = db.teams.find((x) => x.id === inv.teamId);
    if (accept) {
      if (!t) throw new HttpError(404, 'That team no longer exists.');
      if (t.memberIds.length >= MAX_TEAM) throw new HttpError(409, 'That team is already full.');
      t.memberIds.push(req.user.id);
      notify(db, inv.invitedBy, `${req.user.name} accepted your invite to ${t.name}.`, 'info');
    }
    inv.status = accept ? 'accepted' : 'declined';
    db.notifications.forEach((n) => { if (n.userId === req.user.id && n.data?.inviteId === inv.id) n.read = true; });
    save();
    res.json({ ok: true, team: t ? teamView(db, t) : null });
  };
  r.post('/api/invites/:id/accept', me, answer(true));
  r.post('/api/invites/:id/decline', me, answer(false));

  const dropTeam = (t) => {
    db.teams = db.teams.filter((x) => x.id !== t.id);
    db.invites = db.invites.filter((i) => i.teamId !== t.id);
    db.submissions = db.submissions.filter((s) => s.teamId !== t.id); // only drafts can reach this point
  };
  const lockedSubs = (t) => db.submissions.some((s) => s.teamId === t.id && s.status !== 'Draft');

  r.delete('/api/teams/:id/members/:userId', me, (req, res) => {
    const t = team(req.params.id); leaderOf(req.user, t);
    if (req.params.userId === t.leaderId) throw new HttpError(400, 'The leader cannot be removed. Delete the team or leave it instead.');
    if (!t.memberIds.includes(req.params.userId)) throw new HttpError(404, 'That person is not in the team.');
    t.memberIds = t.memberIds.filter((id) => id !== req.params.userId);
    notify(db, req.params.userId, `You were removed from ${t.name}.`, 'info');
    save();
    res.json({ team: teamView(db, t) });
  });

  r.post('/api/teams/:id/leave', me, (req, res) => {
    const t = team(req.params.id);
    if (!t.memberIds.includes(req.user.id)) throw new HttpError(404, 'You are not in this team.');
    if (t.memberIds.length === 1) {
      if (lockedSubs(t)) throw new HttpError(409, 'This team has submitted projects, so it cannot be removed.');
      dropTeam(t);
    } else {
      t.memberIds = t.memberIds.filter((id) => id !== req.user.id);
      if (t.leaderId === req.user.id) { t.leaderId = t.memberIds[0]; notify(db, t.leaderId, `You are now the leader of ${t.name}.`, 'info'); }
    }
    save();
    res.json({ ok: true });
  });

  r.delete('/api/teams/:id', me, (req, res) => {
    const t = team(req.params.id); leaderOf(req.user, t);
    if (lockedSubs(t)) throw new HttpError(409, 'This team has submitted projects, so it cannot be deleted.');
    t.memberIds.filter((id) => id !== req.user.id).forEach((id) => notify(db, id, `${t.name} was deleted by its leader.`, 'info'));
    dropTeam(t);
    save();
    res.json({ ok: true });
  });

  // ---------- submissions ----------
  r.get('/api/me/submissions', me, (req, res) => {
    const subs = mySubs(req.user).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    res.json({ submissions: subs.map((s) => subView(db, s)) });
  });

  function parseSub(b, draft) {
    const project = text(b.project, 'Project name', { min: 3, max: 80, required: true });
    const description = text(b.description, 'Description', { max: 1500, multiline: true, required: !draft });
    const repo = urlOf(b.repo, 'Repository link', { required: !draft });
    const demo = urlOf(b.demo, 'Demo link');
    return { project, description, repo, demo };
  }

  r.post('/api/submissions', me, (req, res) => {
    const u = req.user, b = req.body;
    const h = db.hackathons.find((x) => x.id === b.hackathonId);
    if (!h) throw new HttpError(404, 'Pick a hackathon first.');
    if (!db.registrations.some((x) => x.hackathonId === h.id && x.userId === u.id)) throw new HttpError(403, 'Register for this hackathon before submitting.');
    if (h.status !== 'open') throw new HttpError(409, h.status === 'ended' ? 'This hackathon has ended.' : 'Submissions open once the hackathon starts.');
    let teamId = null;
    if (b.teamId) { const t = team(b.teamId); if (!t.memberIds.includes(u.id)) throw new HttpError(403, 'You are not in that team.'); teamId = t.id; }
    const exists = db.submissions.some((s) => s.hackathonId === h.id && (teamId ? s.teamId === teamId : s.userId === u.id && !s.teamId));
    if (exists) throw new HttpError(409, 'There is already a submission for this hackathon. Edit it instead.');
    const draft = b.draft !== false;
    const s = { id: uid('s_'), hackathonId: h.id, teamId, userId: u.id, ...parseSub(b, draft), status: draft ? 'Draft' : 'Submitted', judgeIds: [], score: null, award: null, disqualified: false, createdAt: nowIso(), updatedAt: nowIso(), submittedAt: draft ? null : nowIso() };
    db.submissions.push(s);
    save();
    res.json({ submission: subView(db, s) }, 201);
  });

  const mine = (req) => {
    const s = db.submissions.find((x) => x.id === req.params.id);
    if (!s || !isOwner(db, s, req.user.id)) throw new HttpError(404, 'Submission not found.');
    return s;
  };

  r.patch('/api/submissions/:id', me, (req, res) => {
    const s = mine(req);
    if (s.disqualified) throw new HttpError(409, 'This submission was disqualified and can no longer be edited.');
    if (s.status === 'Evaluated') throw new HttpError(409, 'Judges already scored this project, so it is locked.');
    const h = db.hackathons.find((x) => x.id === s.hackathonId);
    if (h?.status === 'ended') throw new HttpError(409, 'This hackathon has ended.');
    const finalise = req.body.draft === false || s.status === 'Submitted';
    Object.assign(s, parseSub({ ...s, ...req.body }, !finalise));
    if (req.body.draft === false && s.status === 'Draft') { s.status = 'Submitted'; s.submittedAt = nowIso(); }
    s.updatedAt = nowIso();
    save();
    res.json({ submission: subView(db, s) });
  });

  r.delete('/api/submissions/:id', me, (req, res) => {
    const s = mine(req);
    if (s.status !== 'Draft') throw new HttpError(409, 'Only drafts can be deleted.');
    db.submissions = db.submissions.filter((x) => x.id !== s.id);
    save();
    res.json({ ok: true });
  });

  // ---------- certificates ----------
  r.get('/api/me/certificates', me, (req, res) => {
    const list = db.certificates.filter((c) => c.userId === req.user.id).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)).map((c) => ({
      id: c.id, code: c.code, award: c.award, issuedAt: c.issuedAt, hackathon: db.hackathons.find((h) => h.id === c.hackathonId)?.name || 'Hackathon', name: req.user.name,
    }));
    res.json({ certificates: list });
  });
}
