// Run with:  npm test      (uses Node's built-in test runner, no extra packages)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { addDays } from '../lib/util.js';

let app, base;
const call = async (method, url, body, token) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const ok = async (method, url, body, token, status = 200) => { const r = await call(method, url, body, token); assert.equal(r.status, status, `${method} ${url} -> ${r.status} ${JSON.stringify(r.body)}`); return r.body; };
const fail = async (method, url, body, token, status, msg) => { const r = await call(method, url, body, token); assert.equal(r.status, status, `${method} ${url} -> ${r.status} ${JSON.stringify(r.body)}`); if (msg) assert.match(r.body.error, msg); return r.body; };

const S = {}; // shared state between tests (they run in order)

before(async () => {
  app = await createApp({ dataFile: ':memory:', rateLimit: false, seedDemo: false, demo: false, staffCode: 'staff-123', adminEmail: 'boss@hv.test', adminPassword: 'bosspass1', staticDir: '/nonexistent' });
  base = `http://localhost:${await app.listen(0)}`;
});
after(() => app.close());

const signup = async (name, email, extra = {}) => (await ok('POST', '/api/auth/register', { name, email, password: 'password123', ...extra }, null, 201));

test('health and unknown routes', async () => {
  const h = await ok('GET', '/api/health');
  assert.equal(h.ok, true); assert.equal(h.demo, false);
  await fail('GET', '/api/nope', undefined, null, 404);
  await fail('DELETE', '/api/health', undefined, null, 405);
  await fail('POST', '/api/auth/demo', { role: 'admin' }, null, 403, /turned off/);
});

test('registration validates input, hashes passwords and protects staff roles', async () => {
  await fail('POST', '/api/auth/register', { name: 'A', email: 'a@x.com', password: 'password123' }, null, 400, /Name/);
  await fail('POST', '/api/auth/register', { name: 'Asha', email: 'nope', password: 'password123' }, null, 400, /valid email/);
  await fail('POST', '/api/auth/register', { name: 'Asha', email: 'asha@x.com', password: 'short' }, null, 400, /8 characters/);
  await fail('POST', '/api/auth/register', { name: 'Evil', email: 'evil@x.com', password: 'password123', role: 'admin' }, null, 403, /invite code/);
  await fail('POST', '/api/auth/register', { name: 'Evil', email: 'evil@x.com', password: 'password123', role: 'admin', staffCode: 'wrong' }, null, 403);
  const a = await signup('Asha Rao', 'Asha@X.com', { college: 'Geeta University' });
  assert.equal(a.user.email, 'asha@x.com');          // emails are normalised
  assert.equal(a.user.passHash, undefined);          // never sent to the browser
  assert.match(app.db.users.find((u) => u.email === 'asha@x.com').passHash, /^scrypt\$/);
  S.asha = a;
  await fail('POST', '/api/auth/register', { name: 'Asha Again', email: 'asha@x.com', password: 'password123' }, null, 409);
  S.ben = await signup('Ben Das', 'ben@x.com');
  S.cara = await signup('Cara Roy', 'cara@x.com');
  S.dev = await signup('Dev Rao', 'dev@x.com');
  S.eve = await signup('Eve Jain', 'eve@x.com');
  const staff = await signup('Joy Judge', 'joy@x.com', { role: 'judge', staffCode: 'staff-123' });
  assert.equal(staff.user.role, 'judge'); S.judge1 = staff;
  S.judge2 = await signup('Kim Judge', 'kim@x.com', { role: 'judge', staffCode: 'staff-123' });
});

test('login, tokens and suspended accounts', async () => {
  await fail('POST', '/api/auth/login', { email: 'asha@x.com', password: 'wrongpass1' }, null, 401, /wrong/);
  await fail('POST', '/api/auth/login', { email: 'ghost@x.com', password: 'password123' }, null, 401);
  const admin = await ok('POST', '/api/auth/login', { email: 'boss@hv.test', password: 'bosspass1' });
  assert.equal(admin.user.role, 'admin'); S.admin = admin;
  assert.equal((await ok('GET', '/api/auth/me', undefined, S.asha.token)).user.name, 'Asha Rao');
  await fail('GET', '/api/auth/me', undefined, S.asha.token.slice(0, -2) + 'xx', 401);   // tampered signature
  await fail('GET', '/api/auth/me', undefined, null, 401);
  await ok('PATCH', `/api/admin/users/${S.eve.user.id}`, { status: 'Suspended' }, admin.token);
  await fail('POST', '/api/auth/login', { email: 'eve@x.com', password: 'password123' }, null, 403, /suspended/);
  await fail('GET', '/api/auth/me', undefined, S.eve.token, 403);                          // old token stops working too
  await ok('PATCH', `/api/admin/users/${S.eve.user.id}`, { status: 'Active' }, admin.token);
  await ok('GET', '/api/auth/me', undefined, S.eve.token);
});

test('profile and password changes', async () => {
  const r = await ok('PATCH', '/api/auth/me', { bio: 'Hi', github: 'github.com/asha', skills: ['React', 'react', 'CSS'] }, S.asha.token);
  assert.equal(r.user.github, 'https://github.com/asha'); assert.deepEqual(r.user.skills, ['React', 'CSS']);
  await fail('PATCH', '/api/auth/me', { linkedin: 'javascript:alert(1)' }, S.asha.token, 400);
  await fail('POST', '/api/auth/password', { current: 'nope', next: 'newpassword1' }, S.asha.token, 400, /current password/);
  await ok('POST', '/api/auth/password', { current: 'password123', next: 'newpassword1' }, S.asha.token);
  await ok('POST', '/api/auth/login', { email: 'asha@x.com', password: 'newpassword1' });
  await ok('POST', '/api/auth/password', { current: 'newpassword1', next: 'password123' }, S.asha.token);
});

test('role based access control', async () => {
  await fail('GET', '/api/admin/stats', undefined, S.asha.token, 403);
  await fail('GET', '/api/admin/stats', undefined, null, 401);
  await fail('GET', '/api/judge/dashboard', undefined, S.asha.token, 403);
  await fail('GET', '/api/me/dashboard', undefined, S.judge1.token, 403);
  await fail('POST', '/api/hackathons', { name: 'X' }, S.asha.token, 403);
});

test('admin creates, validates, edits and lists hackathons', async () => {
  const body = { name: 'Alpha Hack', theme: 'AI', start: addDays(10), end: addDays(12), deadline: addDays(5), prize: 50000, max: 3, status: 'open', challenges: 'One, Two' };
  await fail('POST', '/api/hackathons', { ...body, name: 'x' }, S.admin.token, 400);
  await fail('POST', '/api/hackathons', { ...body, end: addDays(9) }, S.admin.token, 400, /end date/);
  await fail('POST', '/api/hackathons', { ...body, deadline: addDays(11) }, S.admin.token, 400, /deadline/);
  await fail('POST', '/api/hackathons', { ...body, start: '2026-13-45' }, S.admin.token, 400);
  S.h1 = (await ok('POST', '/api/hackathons', body, S.admin.token, 201)).hackathon;
  S.h2 = (await ok('POST', '/api/hackathons', { ...body, name: 'Beta Build', theme: 'Web3', prize: 90000, status: 'upcoming', max: 0 }, S.admin.token, 201)).hackathon;
  S.hOld = (await ok('POST', '/api/hackathons', { ...body, name: 'Old Hack', start: addDays(-5), end: addDays(-3), deadline: addDays(-8), status: 'open' }, S.admin.token, 201)).hackathon;
  const edit = await ok('PATCH', `/api/hackathons/${S.h1.id}`, { prize: 60000 }, S.admin.token);
  assert.equal(edit.hackathon.prize, 60000); assert.equal(edit.hackathon.name, 'Alpha Hack');
  const all = (await ok('GET', '/api/hackathons')).hackathons;
  assert.equal(all.length, 3); assert.equal(all[0].name, 'Old Hack');              // newest first
  assert.deepEqual((await ok('GET', '/api/hackathons?status=open&sort=prize')).hackathons.map((h) => h.name), ['Alpha Hack', 'Old Hack']);
  assert.equal((await ok('GET', '/api/hackathons?q=web3')).hackathons.length, 1);
  const detail = (await ok('GET', `/api/hackathons/${S.h1.id}`)).hackathon;
  assert.deepEqual(detail.challenges, ['One', 'Two']);
  await fail('GET', '/api/hackathons/nope', undefined, null, 404);
});

test('participants register, hit limits and withdraw', async () => {
  const t = S.asha.token;
  const reg = await ok('POST', `/api/hackathons/${S.h1.id}/register`, {}, t, 201);
  assert.equal(reg.hackathon.joined, true); assert.equal(reg.hackathon.people, 1); assert.equal(reg.hackathon.seatsLeft, 2);
  await fail('POST', `/api/hackathons/${S.h1.id}/register`, {}, t, 409, /already/);
  await fail('POST', `/api/hackathons/${S.hOld.id}/register`, {}, t, 409, /deadline/);
  await fail('POST', `/api/hackathons/${S.h1.id}/register`, {}, S.judge1.token, 403);
  await fail('POST', `/api/hackathons/${S.h1.id}/register`, {}, null, 401);
  for (const u of [S.ben, S.cara]) await ok('POST', `/api/hackathons/${S.h1.id}/register`, {}, u.token, 201);
  await fail('POST', `/api/hackathons/${S.h1.id}/register`, {}, S.dev.token, 409, /full/);
  assert.equal((await ok('GET', '/api/hackathons', undefined, t)).hackathons.find((h) => h.id === S.h1.id).joined, true);
  assert.equal((await ok('GET', '/api/hackathons', undefined, S.dev.token)).hackathons.find((h) => h.id === S.h1.id).joined, false);
  await ok('DELETE', `/api/hackathons/${S.h1.id}/register`, undefined, S.cara.token);
  await fail('DELETE', `/api/hackathons/${S.h1.id}/register`, undefined, S.cara.token, 404);
  await ok('POST', `/api/hackathons/${S.h1.id}/register`, {}, S.dev.token, 201);   // a seat opened up
  const mine = (await ok('GET', '/api/me/hackathons', undefined, t)).hackathons;
  assert.equal(mine.length, 1); assert.equal(mine[0].progress, 20);
  assert.ok((await ok('GET', '/api/me/notifications', undefined, t)).notifications.some((n) => /registered for Alpha Hack/.test(n.text)));
});

test('teams: create, join, invite, accept, leave and limits', async () => {
  const { token } = S.asha;
  S.team = (await ok('POST', '/api/teams', { name: 'Rocket Crew', skills: ['React'] }, token, 201)).team;
  assert.match(S.team.id, /^T-[A-Z0-9]{4}$/); assert.equal(S.team.members.length, 1);
  await fail('POST', '/api/teams', { name: 'x' }, token, 400);
  await fail('POST', '/api/teams/join', { code: 'T-ZZZZ' }, S.ben.token, 404);
  await ok('POST', '/api/teams/join', { code: S.team.id.toLowerCase() }, S.ben.token);   // codes are case-insensitive
  await fail('POST', '/api/teams/join', { code: S.team.id }, S.ben.token, 409, /already/);
  await fail('POST', `/api/teams/${S.team.id}/invite`, { email: 'dev@x.com' }, S.ben.token, 403, /leader/);
  await fail('POST', `/api/teams/${S.team.id}/invite`, { email: 'nobody@x.com' }, token, 404);
  await fail('POST', `/api/teams/${S.team.id}/invite`, { email: 'ben@x.com' }, token, 409, /already in/);
  await ok('POST', `/api/teams/${S.team.id}/invite`, { email: 'dev@x.com' }, token, 201);
  await fail('POST', `/api/teams/${S.team.id}/invite`, { email: 'dev@x.com' }, token, 409, /already waiting/);
  const dev = await ok('GET', '/api/me/teams', undefined, S.dev.token);
  assert.equal(dev.invites.length, 1); assert.equal(dev.invites[0].team.name, 'Rocket Crew');
  const note = (await ok('GET', '/api/me/notifications', undefined, S.dev.token)).notifications.find((n) => n.type === 'invite');
  assert.equal(note.data.inviteId, dev.invites[0].id);
  await fail('POST', `/api/invites/${dev.invites[0].id}/accept`, {}, S.ben.token, 404);       // someone else's invite
  await ok('POST', `/api/invites/${dev.invites[0].id}/accept`, {}, S.dev.token);
  assert.equal((await ok('GET', '/api/me/teams', undefined, S.dev.token)).teams[0].members.length, 3);
  await ok('POST', '/api/teams/join', { code: S.team.id }, S.cara.token);                       // 4th member
  await fail('POST', '/api/teams/join', { code: S.team.id }, S.eve.token, 409, /full/);
  await fail('DELETE', `/api/teams/${S.team.id}/members/${S.asha.user.id}`, undefined, token, 400, /leader/);
  await fail('DELETE', `/api/teams/${S.team.id}/members/${S.ben.user.id}`, undefined, S.cara.token, 403);
  await ok('DELETE', `/api/teams/${S.team.id}/members/${S.cara.user.id}`, undefined, token);
  const upd = await ok('PATCH', `/api/teams/${S.team.id}`, { name: 'Rocket Crew 2' }, token);
  assert.equal(upd.team.name, 'Rocket Crew 2');
});

test('submissions: registration, drafts, validation, duplicates', async () => {
  const t = S.asha.token;
  await fail('POST', '/api/submissions', { hackathonId: S.h2.id, project: 'Nope' }, t, 403, /Register/);
  await ok('POST', `/api/hackathons/${S.h2.id}/register`, {}, t, 201);
  await fail('POST', '/api/submissions', { hackathonId: S.h2.id, project: 'Early bird' }, t, 409, /open once/);   // upcoming hackathon
  await fail('POST', '/api/submissions', { hackathonId: S.h1.id, project: 'Proj', teamId: S.team.id }, S.eve.token, 403);
  await fail('POST', '/api/submissions', { hackathonId: S.h1.id, project: 'ab', teamId: S.team.id }, t, 400);
  const draft = (await ok('POST', '/api/submissions', { hackathonId: S.h1.id, teamId: S.team.id, project: 'Rocket Planner' }, t, 201)).submission;
  assert.equal(draft.status, 'Draft'); assert.equal(draft.team, 'Rocket Crew 2');
  await fail('POST', '/api/submissions', { hackathonId: S.h1.id, teamId: S.team.id, project: 'Second try' }, S.ben.token, 409, /already/);
  await fail('PATCH', `/api/submissions/${draft.id}`, { draft: false }, t, 400, /Description|Repository/);   // cannot submit without repo
  await fail('PATCH', `/api/submissions/${draft.id}`, { draft: false, description: 'A planner', repo: 'ftp://bad' }, t, 400);
  await fail('PATCH', `/api/submissions/${draft.id}`, { project: 'Hijack' }, S.eve.token, 404);                // not on the team
  const sent = (await ok('PATCH', `/api/submissions/${draft.id}`, { draft: false, description: 'A planner for rockets', repo: 'github.com/asha/rocket', demo: 'https://demo.example.com' }, S.ben.token)).submission;
  assert.equal(sent.status, 'Submitted'); assert.equal(sent.repo, 'https://github.com/asha/rocket');          // teammates can edit too
  await fail('DELETE', `/api/submissions/${draft.id}`, undefined, t, 409, /drafts/);
  S.sub = sent;
  assert.equal((await ok('GET', '/api/me/submissions', undefined, S.dev.token)).submissions.length, 1);          // visible to every member
  assert.equal((await ok('GET', '/api/me/submissions', undefined, S.eve.token)).submissions.length, 0);
  await fail('DELETE', `/api/teams/${S.team.id}`, undefined, t, 409, /submitted/);
});

test('judging: assignment, scoring rules, averages and privacy', async () => {
  const [j1, j2] = [S.judge1.token, S.judge2.token];
  assert.equal((await ok('GET', '/api/judge/submissions', undefined, j1)).submissions.length, 0);               // not assigned yet
  await fail('GET', `/api/judge/submissions/${S.sub.id}`, undefined, j1, 404);
  await ok('PATCH', `/api/admin/judges/${S.judge1.user.id}`, { hackathonIds: [S.h1.id] }, S.admin.token);
  await fail('PATCH', `/api/admin/judges/${S.judge1.user.id}`, { hackathonIds: ['ghost'] }, S.admin.token, 400);
  assert.equal((await ok('GET', '/api/judge/submissions', undefined, j1)).submissions.length, 1);
  assert.equal((await ok('GET', '/api/judge/dashboard', undefined, j1)).stats.pending, 1);
  assert.equal((await ok('GET', '/api/counters', undefined, j1)).pending, 1);

  await ok('POST', `/api/admin/submissions/${S.sub.id}/assign`, { judgeId: S.judge2.user.id }, S.admin.token);   // direct assignment
  assert.equal((await ok('GET', '/api/judge/submissions', undefined, j2)).submissions.length, 1);

  const bad = [[], [1, 2, 3, 4], [1, 2, 3, 4, 11], [1, 2, 3, 4, -1], [1, 2, 3, 4, 2.5], ['a', 2, 3, 4, 5]];
  for (const scores of bad) await fail('POST', `/api/judge/submissions/${S.sub.id}/evaluate`, { scores }, j1, 400);
  await fail('POST', `/api/judge/submissions/${S.sub.id}/evaluate`, { scores: [5, 5, 5, 5, 5] }, S.asha.token, 403);

  const e1 = await ok('POST', `/api/judge/submissions/${S.sub.id}/evaluate`, { scores: [9, 8, 8, 8, 8], feedback: 'Great demo.' }, j1);
  assert.equal(e1.submission.score, 41); assert.equal(e1.submission.status, 'Evaluated'); assert.equal(e1.submission.feedback.length, 0);
  const e2 = await ok('POST', `/api/judge/submissions/${S.sub.id}/evaluate`, { scores: [10, 10, 9, 9, 9] }, j2);
  assert.equal(e2.submission.score, 44);                                                                         // (41 + 47) / 2
  const again = await ok('POST', `/api/judge/submissions/${S.sub.id}/evaluate`, { scores: [10, 9, 8, 8, 7] }, j1);
  assert.equal(again.submission.score, 44.5);                                                                      // re-scoring replaces, never duplicates
  assert.equal(app.db.evaluations.filter((e) => e.submissionId === S.sub.id).length, 2);

  const mine = (await ok('GET', '/api/me/submissions', undefined, S.asha.token)).submissions[0];
  assert.equal(mine.score, 44.5); assert.equal(mine.feedback[0].text, 'Great demo.');
  const notes = (await ok('GET', '/api/me/notifications', undefined, S.ben.token)).notifications.filter((n) => /was evaluated/.test(n.text));
  assert.equal(notes.length, 1);                                                                                 // one notification, not one per re-score
  await fail('PATCH', `/api/submissions/${S.sub.id}`, { project: 'Too late' }, S.asha.token, 409, /locked/);
  assert.equal((await ok('GET', '/api/judge/leaderboard', undefined, j1)).rows[0].score, 44.5);
  assert.equal((await ok('GET', '/api/judge/dashboard', undefined, j1)).stats.pending, 0);
});

test('admin: disqualify, results, certificates and verification', async () => {
  const a = S.admin.token;
  const dq = await ok('POST', `/api/admin/submissions/${S.sub.id}/disqualify`, { on: true }, a);
  assert.equal(dq.submission.status, 'Disqualified');
  assert.equal((await ok('GET', '/api/judge/submissions', undefined, S.judge1.token)).submissions.length, 0);
  await fail('POST', '/api/admin/results/announce', { hackathonId: S.h1.id }, a, 409, /No evaluated/);
  await ok('POST', `/api/admin/submissions/${S.sub.id}/disqualify`, { on: false }, a);

  await fail('POST', '/api/admin/results/announce', { hackathonId: S.h1.id, awards: { [S.sub.id]: 'Gold' } }, a, 400);
  const res = await ok('POST', '/api/admin/results/announce', { hackathonId: S.h1.id }, a);
  assert.equal(res.rows[0].award, 'First'); assert.equal(res.hackathon.resultsPublished, true);
  assert.equal(app.db.hackathons.find((h) => h.id === S.h1.id).status, 'ended');

  const certs = (await ok('GET', '/api/me/certificates', undefined, S.asha.token)).certificates;
  assert.equal(certs.length, 1); assert.equal(certs[0].award, 'First'); assert.match(certs[0].code, /^HV-\d{4}-\d{4}$/);
  assert.equal((await ok('GET', '/api/me/certificates', undefined, S.dev.token)).certificates.length, 1);       // whole team
  assert.equal((await ok('GET', '/api/me/certificates', undefined, S.eve.token)).certificates.length, 0);
  const v = await ok('GET', `/api/certificates/verify/${certs[0].code.toLowerCase()}`);
  assert.equal(v.valid, true); assert.equal(v.name, 'Asha Rao'); assert.equal(v.hackathon, 'Alpha Hack');
  await fail('GET', '/api/certificates/verify/HV-0000-0000', undefined, null, 404);
  assert.deepEqual((await ok('GET', '/api/winners')).winners.map((w) => w.team), ['Rocket Crew 2']);
  assert.equal((await ok('GET', `/api/hackathons/${S.h1.id}`)).hackathon.winners[0].award, 'First');

  await fail('POST', `/api/judge/submissions/${S.sub.id}/evaluate`, { scores: [1, 1, 1, 1, 1] }, S.judge1.token, 409, /already announced/);
  const before = app.db.certificates.length;
  await ok('POST', '/api/admin/results/announce', { hackathonId: S.h1.id, awards: { [S.sub.id]: 'Special mention' } }, a);   // re-announcing updates, never duplicates
  assert.equal(app.db.certificates.length, before);
  assert.equal((await ok('GET', '/api/me/certificates', undefined, S.asha.token)).certificates[0].award, 'Special mention');
});

test('admin: judges, announcements, teams, participants', async () => {
  const a = S.admin.token;
  const made = await ok('POST', '/api/admin/judges', { name: 'Lee Judge', email: 'lee@x.com', expertise: 'Design' }, a, 201);
  assert.ok(made.tempPassword.length >= 10);
  await ok('POST', '/api/auth/login', { email: 'lee@x.com', password: made.tempPassword });                    // temp password works
  await fail('POST', '/api/admin/judges', { name: 'Lee Two', email: 'lee@x.com' }, a, 409);
  await ok('DELETE', `/api/admin/judges/${made.judge.id}`, undefined, a);
  await fail('POST', '/api/auth/login', { email: 'lee@x.com', password: made.tempPassword }, null, 401);

  const ann = await ok('POST', '/api/admin/announcements', { text: 'Mentors are online', hackathonId: S.h2.id }, a, 201);
  assert.equal(ann.announcement.audience, 1);                                                                    // only people registered for Beta Build
  assert.ok((await ok('GET', '/api/me/notifications', undefined, S.asha.token)).notifications.some((n) => /Mentors are online/.test(n.text)));
  assert.equal((await ok('GET', `/api/announcements?hackathonId=${S.h2.id}`)).announcements.length, 1);
  await ok('DELETE', `/api/admin/announcements/${ann.announcement.id}`, undefined, a);
  await fail('POST', '/api/admin/announcements', { text: 'hi' }, a, 400);

  const parts = (await ok('GET', '/api/admin/participants?q=asha', undefined, a)).participants;
  assert.equal(parts.length, 1); assert.equal(parts[0].teams[0], 'Rocket Crew 2');
  assert.equal(parts[0].passHash, undefined);
  await fail('PATCH', `/api/admin/users/${S.admin.user.id}`, { status: 'Suspended' }, a, 400);
  assert.equal((await ok('GET', '/api/admin/teams', undefined, a)).teams.length, 1);

  const stats = await ok('GET', '/api/admin/stats', undefined, a);
  assert.equal(stats.counts.hackathons, 3); assert.equal(stats.counts.participants, 5);
  assert.equal(stats.registrations7d.data.reduce((x, y) => x + y, 0), 4);   // Cara withdrew
  assert.ok((await ok('GET', '/api/admin/activity', undefined, a)).activity.length > 0);
});

test('contact form, inbox and counters', async () => {
  await fail('POST', '/api/contact', { name: 'Zed', email: 'bad', message: 'Hello there' }, null, 400);
  await fail('POST', '/api/contact', { name: 'Zed', email: 'zed@x.com', message: 'Hi' }, null, 400);
  await ok('POST', '/api/contact', { name: 'Zed', email: 'zed@x.com', message: 'Can we sponsor you?' }, null, 201);
  const a = S.admin.token;
  assert.equal((await ok('GET', '/api/counters', undefined, a)).messages, 1);
  const msgs = (await ok('GET', '/api/admin/messages', undefined, a)).messages;
  await ok('PATCH', `/api/admin/messages/${msgs[0].id}`, { read: true }, a);
  assert.equal((await ok('GET', '/api/counters', undefined, a)).messages, 0);
  await fail('GET', '/api/admin/messages', undefined, S.asha.token, 403);
  await ok('DELETE', `/api/admin/messages/${msgs[0].id}`, undefined, a);
});

test('notifications can be read and deleted, but only by their owner', async () => {
  const t = S.asha.token;
  const list = (await ok('GET', '/api/me/notifications', undefined, t)).notifications;
  assert.ok(list.length > 2);
  assert.ok((await ok('GET', '/api/counters', undefined, t)).notifications > 0);
  await ok('POST', '/api/me/notifications/read', { ids: [list[0].id] }, t);
  await ok('DELETE', `/api/me/notifications/${list[0].id}`, undefined, S.ben.token);                           // not Ben's: silently ignored
  assert.equal((await ok('GET', '/api/me/notifications', undefined, t)).notifications.length, list.length);
  await ok('POST', '/api/me/notifications/read', { all: true }, t);
  assert.equal((await ok('GET', '/api/counters', undefined, t)).notifications, 0);
  await ok('DELETE', `/api/me/notifications/${list[0].id}`, undefined, t);
  assert.equal((await ok('GET', '/api/me/notifications', undefined, t)).notifications.length, list.length - 1);
});

test('deleting a hackathon removes everything attached to it', async () => {
  await ok('DELETE', `/api/hackathons/${S.h1.id}`, undefined, S.admin.token);
  assert.equal(app.db.submissions.length, 0); assert.equal(app.db.evaluations.length, 0); assert.equal(app.db.certificates.length, 0);
  assert.equal(app.db.registrations.filter((r) => r.hackathonId === S.h1.id).length, 0);
  await ok('DELETE', `/api/teams/${S.team.id}`, undefined, S.asha.token);                                      // now the team can go
});

test('bad requests: invalid JSON, oversized body, odd URLs', async () => {
  const raw = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' });
  assert.equal(raw.status, 400);
  const arr = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[1]' });
  assert.equal(arr.status, 400);
  const big = await fetch(base + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'x'.repeat(1_100_000) }) }).catch((e) => ({ status: 'closed', e }));
  assert.ok([413, 'closed'].includes(big.status));
  assert.equal((await fetch(base + '/api/hackathons/%E0%A4%A')).status, 400);
  const pre = await fetch(base + '/api/hackathons', { method: 'OPTIONS' });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('x-content-type-options'), 'nosniff');
});

test('login rate limiting kicks in (and can be switched off for tests)', async () => {
  const limited = await createApp({ dataFile: ':memory:', rateLimit: true, seedDemo: false, adminEmail: 'a@b.co', adminPassword: 'password123', staticDir: '/nonexistent' });
  const b = `http://localhost:${await limited.listen(0)}`;
  const go = (pw) => fetch(b + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'a@b.co', password: pw }) });
  for (let i = 0; i < 8; i++) assert.equal((await go('wrong-pass')).status, 401);
  assert.equal((await go('wrong-pass')).status, 429);
  assert.equal((await go('password123')).status, 429);   // even the right password waits
  await limited.close();
});

test('data is saved to disk and survives a restart', async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hv-')), 'db.json');
  const first = await createApp({ dataFile: file, rateLimit: false, seedDemo: true, staticDir: '/nonexistent' });
  const p1 = await first.listen(0);
  const login = await (await fetch(`http://localhost:${p1}/api/auth/demo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'participant' }) })).json();
  await fetch(`http://localhost:${p1}/api/teams`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` }, body: JSON.stringify({ name: 'Persisted Team' }) });
  await first.close();
  const second = await createApp({ dataFile: file, rateLimit: false, seedDemo: true, staticDir: '/nonexistent' });
  assert.ok(second.db.teams.some((t) => t.name === 'Persisted Team'));
  assert.equal(second.db.users.filter((u) => u.email === 'participant@hackverse.com').length, 1);    // not seeded twice
  const p2 = await second.listen(0);
  const again = await fetch(`http://localhost:${p2}/api/auth/me`, { headers: { Authorization: `Bearer ${login.token}` } });
  assert.equal(again.status, 200);                                                                      // old tokens still valid: the secret is persisted
  await second.close();
  fs.rmSync(path.dirname(file), { recursive: true, force: true });
});
