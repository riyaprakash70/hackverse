// Business rules shared by several routes: notifications, scoring, rankings, results + certificates.
import { uid, nowIso } from './util.js';

export const CRITERIA = ['Innovation', 'Technical implementation', 'UI and UX', 'Impact', 'Presentation'];
export const AWARDS = ['First', 'Second', 'Third', 'Special mention'];

export function notify(db, userId, text, type = 'info', data = {}) {
  db.notifications.unshift({ id: uid('n_'), userId, type, text, read: false, data, createdAt: nowIso() });
}

// Who is behind a submission: every member of its team, or just the creator for a solo entry.
export function memberIds(db, s) {
  const t = s.teamId && db.teams.find((x) => x.id === s.teamId);
  return t ? [...t.memberIds] : [s.userId];
}

export function isOwner(db, s, userId) {
  return memberIds(db, s).includes(userId) || s.userId === userId;
}

// The final score is the average of every judge's total (out of 50).
export function recompute(db, s) {
  const ev = db.evaluations.filter((e) => e.submissionId === s.id);
  s.score = ev.length ? Math.round((ev.reduce((a, e) => a + e.total, 0) / ev.length) * 10) / 10 : null;
  if (ev.length) { if (s.status === 'Submitted') s.status = 'Evaluated'; }
  else if (s.status === 'Evaluated') s.status = 'Submitted';
}

export function ranking(db, hackId) {
  return db.submissions
    .filter((s) => s.hackathonId === hackId && s.status === 'Evaluated' && !s.disqualified && s.score != null)
    .sort((a, b) => b.score - a.score || String(a.submittedAt).localeCompare(String(b.submittedAt)));
}

// A judge sees submitted entries of hackathons they are assigned to, plus entries assigned to them directly.
export function judgeCanSee(db, judgeId, s) {
  if (s.status === 'Draft' || s.disqualified) return false;
  const h = db.hackathons.find((x) => x.id === s.hackathonId);
  return !!h && (h.judgeIds.includes(judgeId) || s.judgeIds.includes(judgeId));
}

const nextCode = (db) => {
  db.meta.certSeq = (db.meta.certSeq || 0) + 1;
  return `HV-${new Date().getUTCFullYear()}-${String(db.meta.certSeq).padStart(4, '0')}`;
};
const awardText = (a) => ({ First: 'first place', Second: 'second place', Third: 'third place', 'Special mention': 'a special mention' }[a] || a);

// Saves the awards, marks the hackathon as finished and (re)issues certificates.
// `awards` maps submission id -> award label (or 'None'). Missing ids default to First/Second/Third by rank.
export function publishResults(db, h, awards = {}) {
  const ranked = ranking(db, h.id);
  const firstTime = !h.resultsPublished;
  const changed = new Set();
  const chosen = {};
  ranked.forEach((s, i) => {
    const pick = awards[s.id] !== undefined ? awards[s.id] : AWARDS[i] || null;
    chosen[s.id] = pick === 'None' ? null : pick;
  });
  for (const s of db.submissions.filter((x) => x.hackathonId === h.id)) {
    const next = chosen[s.id] ?? null;
    if ((s.award || null) !== next) changed.add(s.id);
    s.award = next;
  }
  h.resultsPublished = true;
  h.status = 'ended';

  const keep = new Set();
  for (const s of db.submissions) {
    if (s.hackathonId !== h.id || s.status === 'Draft' || s.disqualified) continue;
    const team = s.teamId ? db.teams.find((t) => t.id === s.teamId)?.name : null;
    for (const userId of memberIds(db, s)) {
      const label = s.award || 'Participation';
      let cert = db.certificates.find((c) => c.hackathonId === h.id && c.userId === userId);
      if (!cert) {
        cert = { id: uid('c_'), code: nextCode(db), userId, hackathonId: h.id, award: label, issuedAt: nowIso() };
        db.certificates.push(cert);
      } else cert.award = label;
      keep.add(cert.id);
      if (firstTime || changed.has(s.id)) {
        notify(db, userId, s.award
          ? `Results for ${h.name} are out. ${team || 'Your entry'} won ${awardText(s.award)}!`
          : `Results for ${h.name} are out. Your participation certificate is ready.`, 'result', { hackathonId: h.id });
      }
    }
  }
  db.certificates = db.certificates.filter((c) => c.hackathonId !== h.id || keep.has(c.id));
}
