// Demo data so every page has something to show on first launch.
// Dates are generated relative to "today", so the demo never looks stale.
// In production (SEED_DEMO=false) only an admin account is created, from ADMIN_EMAIL / ADMIN_PASSWORD.
import { hashPassword } from './lib/auth.js';
import { uid, addDays, nowIso } from './lib/util.js';
import { publishResults, recompute, notify } from './lib/domain.js';

const DAY = 864e5;
// small deterministic random generator so the demo data is the same every time
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ago = (days, hours = 0) => new Date(Date.now() - days * DAY - hours * 36e5).toISOString();

export async function seedAdminOnly(db, { email, password }) {
  if (!email || !password) return;
  db.users.push({ id: uid('u_'), name: 'Admin', email: email.toLowerCase(), passHash: await hashPassword(password), role: 'admin', status: 'Active', skills: [], createdAt: nowIso() });
}

export async function seedDemo(db) {
  const rand = rng(7);
  const demoHash = await hashPassword('password123'); // shared by the sample accounts (demo only)
  const adminHash = await hashPassword('admin123');
  const judgeHash = await hashPassword('judge123');
  const mk = (o) => { const u = { id: uid('u_'), status: 'Active', skills: [], bio: '', createdAt: ago(5 + Math.floor(rand() * 170)), ...o }; db.users.push(u); return u; };

  // ---- people ----
  const riya = mk({ name: 'Riya Kumari', email: 'participant@hackverse.com', passHash: demoHash, role: 'participant', college: 'Geeta University', course: 'B.Tech CSE', year: '3rd year',
    github: 'https://github.com/riya-k', linkedin: 'https://linkedin.com/in/riya-k', portfolio: 'https://riya.dev', skills: ['React', 'Figma', 'CSS', 'JavaScript', 'Branding'], bio: 'Frontend developer who likes turning rough ideas into polished demos.', createdAt: ago(150) });
  mk({ name: 'Admin Desk', email: 'admin@hackverse.com', passHash: adminHash, role: 'admin', createdAt: ago(200) });
  const judges = [['Dr. Meera Nair', 'AI and data', 'judge@hackverse.com', judgeHash], ['Rahul Khanna', 'Fintech'], ['Sana Qureshi', 'Web3'], ['Dr. Alok Tiwari', 'Healthcare'], ['Priya Menon', 'Design'], ['Jatin Arora', 'Open source']]
    .map(([name, expertise, email, hash]) => mk({ name, expertise, role: 'judge', email: email || `${name.split(' ').pop().toLowerCase()}@hackverse.com`, passHash: hash || judgeHash, createdAt: ago(190) }));
  const names = ['Aarav Singh', 'Neha Gupta', 'Rohan Mehta', 'Ishita Verma', 'Kabir Malhotra', 'Ananya Rao', 'Vikram Joshi', 'Sneha Iyer', 'Arjun Nair', 'Pooja Sharma', 'Dev Patel', 'Meera Kapoor', 'Karan Bhatia', 'Tanya Arora', 'Yash Chauhan'];
  const colleges = ['Geeta University', 'NIT Kurukshetra', 'DTU Delhi', 'IIIT Sonepat'];
  const people = names.map((name, i) => mk({ name, email: `${name.split(' ')[0].toLowerCase()}@geeta.edu`, passHash: demoHash, role: 'participant', college: colleges[i % 4], course: 'B.Tech CSE', year: `${1 + (i % 4)}${['st', 'nd', 'rd', 'th'][i % 4]} year`, skills: [['React', 'Node'], ['Python', 'ML'], ['UI', 'Figma'], ['Java', 'SQL']][i % 4], status: i % 7 === 6 ? 'Suspended' : 'Active' }));
  const P = Object.fromEntries(people.map((p) => [p.name.split(' ')[0], p]));

  // ---- hackathons ----
  const hn = ['Neon Relay', 'Ledger Lab', 'Chain Reaction', 'Pulsehack', 'Greenline', 'Syllabus 2.0', 'Metro Mind', 'Patch Party'];
  const themes = ['AI for Bharat', 'Fintech rails', 'Web3 commons', 'Health stack', 'Climate ops', 'Education', 'Smart cities', 'Open source'];
  const plan = [['open', 6, 10], ['open', 9, 13], ['upcoming', 24, 28], ['open', 4, 8], ['upcoming', 30, 35], ['ended', -40, -35], ['ended', -70, -66], ['open', 12, 16]];
  const chal = ['AI for farmers', 'UPI for the offline', 'Wallets without seed phrases', 'Clinic queue killer', 'Carbon meter for campuses', 'Syllabus remixer', 'Bus-route brain', 'First-PR finder'];
  const judgeMap = [[0], [0, 1], [2], [0, 3], [4], [0, 4], [4], [5]];
  const hacks = hn.map((name, i) => {
    const [status, dl, st] = plan[i];
    const h = {
      id: `h${i + 1}`, name, theme: themes[i], org: 'E-Cell Geeta University', status, deadline: addDays(dl), start: addDays(st), end: addDays(st + 2),
      prize: (i + 1) * 25000, max: 150 + i * 25, banner: '',
      description: `Two days to turn a rough idea into a working prototype on the theme “${themes[i]}”. Mentors are on call and judges review every project.`,
      rules: 'Original work only. Open-source libraries are fine. All team members must be enrolled students.',
      eligibility: 'Any enrolled college student, solo or in a team of up to four.',
      challenges: [chal[i], chal[(i + 3) % 8], chal[(i + 5) % 8]], judgeIds: judgeMap[i].map((j) => judges[j].id), resultsPublished: false, createdAt: ago(60 - i * 5),
    };
    db.hackathons.push(h);
    return h;
  });

  // ---- teams ----
  const T = {};
  const mkTeam = (code, name, leader, members, skills) => { T[name] = { id: code, name, leaderId: leader.id, memberIds: [leader, ...members].map((m) => m.id), skills, createdAt: ago(40) }; db.teams.push(T[name]); };
  mkTeam('T-1040', 'Team Nova', riya, [P.Aarav, P.Neha], ['React', 'Node', 'UI']);
  mkTeam('T-1041', 'Pixel Forge', P.Rohan, [P.Ishita, P.Kabir], ['Design', 'Canvas']);
  mkTeam('T-1042', 'Byte Bandits', P.Ananya, [P.Vikram, P.Sneha], ['Python', 'APIs']);
  mkTeam('T-1043', 'Null Pointers', P.Arjun, [P.Pooja, P.Dev], ['Java', 'SQL']);
  mkTeam('T-1044', 'Git Happens', P.Meera, [P.Karan, P.Tanya], ['Git', 'Docs']);
  mkTeam('T-1045', 'Stack Overflowers', P.Yash, [], ['Rust']);

  // ---- registrations (spread over the last week so the charts have a shape) ----
  const reg = (user, hack, when) => { if (!db.registrations.some((r) => r.userId === user.id && r.hackathonId === hack.id)) db.registrations.push({ id: uid('r_'), userId: user.id, hackathonId: hack.id, createdAt: when || ago(rand() * 7, rand() * 20) }); };
  [0, 2, 3, 5].forEach((i) => reg(riya, hacks[i], ago(20 + i)));
  people.forEach((p, i) => { [i % 8, (i + 2) % 8, (i + 5) % 8].slice(0, 2 + (i % 2)).forEach((h) => reg(p, hacks[h])); });

  // ---- submissions ----
  const split = (total) => { const base = Math.floor(total / 5); const out = Array(5).fill(base); for (let i = 0; i < total - base * 5; i++) out[i]++; return out; };
  const subs = [];
  const mkSub = (hi, team, project, status, score, feedback, judgeIdxs = [0]) => {
    const h = hacks[hi]; const t = T[team];
    t.memberIds.forEach((id) => reg({ id }, h, ago(30 + hi)));
    const s = { id: uid('s_'), hackathonId: h.id, teamId: t.id, userId: t.leaderId, project, description: `${project}: a small web app built over a weekend. It solves one everyday problem end to end, with a working demo.`, repo: 'https://github.com/hackverse-demo/' + project.toLowerCase().replace(/[^a-z0-9]+/g, '-'), demo: 'https://example.com/demo', status, judgeIds: [], score: null, award: null, disqualified: false, createdAt: ago(hi > 4 ? 40 : rand() * 6, 5), updatedAt: ago(1), submittedAt: status === 'Draft' ? null : hi > 4 ? ago(38 - hi) : ago(rand() * 6, rand() * 20) };
    db.submissions.push(s); subs.push(s);
    if (score) {
      const totals = Array.isArray(score) ? score : [score];
      totals.forEach((total, k) => db.evaluations.push({ id: uid('e_'), submissionId: s.id, judgeId: judges[judgeIdxs[k]].id, scores: split(total), total, feedback: k === 0 ? feedback : '', createdAt: ago(1), updatedAt: ago(1) }));
      recompute(db, s);
    }
    return s;
  };
  mkSub(0, 'Team Nova', 'Crop-scan vision app', 'Submitted', 41, 'Strong idea, polish the onboarding.');
  mkSub(0, 'Git Happens', 'Bus-route mind map', 'Submitted');
  mkSub(1, 'Pixel Forge', 'Offline UPI ledger', 'Submitted', 37, 'Great offline-first thinking. Add error states.');
  mkSub(1, 'Byte Bandits', 'Seedless wallet', 'Submitted');
  mkSub(3, 'Team Nova', 'Rural clinic queue', 'Draft');
  mkSub(3, 'Stack Overflowers', 'Campus carbon meter', 'Submitted');
  mkSub(3, 'Null Pointers', 'Medicine reminder', 'Submitted', 33, 'Useful, but the flow needs fewer taps.');
  mkSub(5, 'Team Nova', 'Syllabus remixer', 'Submitted', [48, 44], 'Best use of AI. Great demo.', [0, 4]);
  mkSub(5, 'Pixel Forge', 'Quiz forge', 'Submitted', 39, 'Clean design and a solid pitch.');
  mkSub(5, 'Byte Bandits', 'Study buddy', 'Submitted', 35, 'Good start, needs more depth.');
  mkSub(6, 'Null Pointers', 'Bus-route brain', 'Submitted', 44, 'Impressive routing logic.', [4]);
  mkSub(6, 'Git Happens', 'Metro crowd map', 'Submitted', 36, 'Nice map UI.', [4]);
  publishResults(db, hacks[5]);
  publishResults(db, hacks[6]);

  // ---- announcements, messages, notifications ----
  db.announcements.push(
    { id: uid('a_'), text: 'Mentor office hours for Neon Relay teams open this week.', hackathonId: 'h1', authorId: db.users[1].id, createdAt: ago(1) },
    { id: uid('a_'), text: `Registration for Pulsehack closes on ${addDays(4)}.`, hackathonId: 'h4', authorId: db.users[1].id, createdAt: ago(2) },
    { id: uid('a_'), text: 'Welcome to Hackverse! Complete your profile so teammates can find you.', hackathonId: null, authorId: db.users[1].id, createdAt: ago(9) });
  db.messages.push(
    { id: uid('m_'), name: 'Simran Kaur', email: 'simran@example.com', text: 'Can a team have members from two different colleges?', read: false, createdAt: ago(0, 6) },
    { id: uid('m_'), name: 'Local Startup Hub', email: 'hello@startuphub.example', text: 'We would love to sponsor the next hackathon. Who should we talk to?', read: true, createdAt: ago(3) });
  const invite = { id: uid('i_'), teamId: 'T-1044', userId: riya.id, invitedBy: P.Meera.id, status: 'pending', createdAt: ago(0, 3) };
  db.invites.push(invite);
  notify(db, riya.id, `Meera Kapoor invited you to join Git Happens.`, 'invite', { inviteId: invite.id, teamId: 'T-1044' });
  notify(db, riya.id, `Registration for Pulsehack closes in 4 days.`, 'info');
  notify(db, riya.id, 'Your submission for Neon Relay was evaluated.', 'eval');
  db.notifications.forEach((n) => { n.createdAt = ago(rand() * 2); });
}
