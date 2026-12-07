// Turns raw database records into the JSON the frontend receives (and never leaks password hashes).
import { AWARDS } from './domain.js';

const byId = (arr, id) => arr.find((x) => x.id === id);

export const userView = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, college: u.college || '', course: u.course || '', year: u.year || '',
  github: u.github || '', linkedin: u.linkedin || '', portfolio: u.portfolio || '', bio: u.bio || '',
  skills: u.skills || [], expertise: u.expertise || '', status: u.status, createdAt: u.createdAt,
});

export const memberView = (db, id) => {
  const u = byId(db.users, id);
  return { id, name: u ? u.name : 'Former member', email: u ? u.email : '' };
};

export function hackView(db, h, me) {
  const people = db.registrations.filter((r) => r.hackathonId === h.id).length;
  return {
    id: h.id, name: h.name, theme: h.theme, org: h.org, status: h.status, start: h.start, end: h.end, deadline: h.deadline,
    prize: h.prize, max: h.max || 0, banner: h.banner || '', people,
    seatsLeft: h.max ? Math.max(0, h.max - people) : null,
    joined: !!me && db.registrations.some((r) => r.hackathonId === h.id && r.userId === me.id),
    resultsPublished: !!h.resultsPublished,
  };
}

export function hackDetail(db, h, me) {
  const winners = h.resultsPublished
    ? db.submissions.filter((s) => s.hackathonId === h.id && s.award)
        .sort((a, b) => AWARDS.indexOf(a.award) - AWARDS.indexOf(b.award))
        .map((s) => ({ award: s.award, team: s.teamId ? byId(db.teams, s.teamId)?.name : byId(db.users, s.userId)?.name, project: s.project }))
    : [];
  const announcements = db.announcements.filter((a) => a.hackathonId === h.id)
    .map((a) => ({ id: a.id, text: a.text, createdAt: a.createdAt }));
  return {
    ...hackView(db, h, me), description: h.description || '', rules: h.rules || '', eligibility: h.eligibility || '',
    challenges: h.challenges || [], judges: h.judgeIds.length, winners, announcements,
  };
}

export function teamView(db, t) {
  const hackIds = [...new Set(db.submissions.filter((s) => s.teamId === t.id).map((s) => s.hackathonId))];
  return {
    id: t.id, name: t.name, leaderId: t.leaderId, leader: byId(db.users, t.leaderId)?.name || 'Unknown',
    members: t.memberIds.map((id) => memberView(db, id)), skills: t.skills || [], createdAt: t.createdAt,
    hackathons: hackIds.map((id) => byId(db.hackathons, id)?.name).filter(Boolean),
  };
}

export function subView(db, s, { judgeId } = {}) {
  const h = byId(db.hackathons, s.hackathonId);
  const t = s.teamId ? byId(db.teams, s.teamId) : null;
  const evals = db.evaluations.filter((e) => e.submissionId === s.id);
  const mine = judgeId ? evals.find((e) => e.judgeId === judgeId) : null;
  return {
    id: s.id, hackathonId: s.hackathonId, hack: h ? h.name : 'Removed hackathon', teamId: s.teamId,
    team: t ? t.name : byId(db.users, s.userId)?.name || 'Solo entry',
    members: (t ? t.memberIds : [s.userId]).map((id) => memberView(db, id)),
    project: s.project, description: s.description, repo: s.repo, demo: s.demo,
    status: s.disqualified ? 'Disqualified' : s.status, rawStatus: s.status, disqualified: !!s.disqualified,
    score: s.score, award: s.award || null, judgeIds: s.judgeIds,
    judges: s.judgeIds.map((id) => byId(db.users, id)?.name).filter(Boolean), reviews: evals.length,
    // judges never see each other's comments; teams see all of the feedback they received
    feedback: judgeId ? [] : evals.filter((e) => e.feedback).map((e) => ({ judge: byId(db.users, e.judgeId)?.name || 'Judge', text: e.feedback, total: e.total })),
    mine: mine ? { scores: mine.scores, total: mine.total, feedback: mine.feedback } : null,
    submittedAt: s.submittedAt || null, createdAt: s.createdAt, updatedAt: s.updatedAt,
  };
}
