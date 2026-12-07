import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarCheck, CheckCircle2, Users, Send, Trophy, Award, Plus, UserPlus, Copy, Crown, LogOut, Trash2, Pencil, Bell, Check, X, Printer, BadgeCheck, Github, ExternalLink, Rocket, Mail, Megaphone, Medal, UserCheck } from 'lucide-react';
import { useAuth, useHack, useNote, useConfirm } from '../context';
import { useApi, post, patch, del } from '../api';
import { Page, Stat, Stats, Field } from '../components/ui';
import { Modal, Pill, Btn, Skel, Empty, ErrorBox, StatsSkeleton, ListSkeleton, Countdown, Ring, Avatar, Tabs } from '../components/Kit';
import Profile from '../components/Profile';
import { money, greeting, fmtDate, fmtShort, daysUntil, timeAgo, copyText } from '../utils';

export function PDash() {
  const { user } = useAuth(), { registerFor } = useHack(), notify = useNote(), { data, loading, error, reload } = useApi('/me/dashboard'), [busy, setBusy] = useState('');
  const join = async (id) => { setBusy(id); try { await registerFor(id); notify('Successfully registered!'); reload(); } catch (e) { notify.error(e); } finally { setBusy(''); } };
  const s = data?.stats, nd = data?.nextDeadline;
  return <Page title={`${greeting()}, ${user.name.split(' ')[0]}`} sub="Here is where you stand.">
    <ErrorBox error={error} retry={reload} />
    {loading && !data ? <StatsSkeleton /> : s && <Stats><Stat I={CalendarCheck} n={s.joined} l="Hackathons joined" /><Stat I={CheckCircle2} n={s.completed} l="Completed" /><Stat I={Users} n={s.teams} l="Active teams" /><Stat I={Send} n={s.submissions} l="Submissions" /><Stat I={Trophy} n={s.wins} l="Wins" /><Stat I={Award} n={s.certificates} l="Certificates" /></Stats>}
    {data && <div className="two big">
      <div className="card"><h3>Next deadline</h3>{nd ? <><p className="lead2"><b>{nd.name}</b> registration closes {fmtDate(nd.deadline)}</p><Countdown to={nd.deadline} /><Link className="btn ghost" to={`/hackathons/${nd.id}`}>Open hackathon</Link></> : <p className="mute">No deadlines coming up. Join a hackathon to start the clock.</p>}</div>
      <div className="card center"><h3>Your profile</h3><Ring value={data.completeness.percent} size={110}><b>{data.completeness.percent}%</b></Ring>
        {data.completeness.missing.length ? <p className="mute">Still missing: {data.completeness.missing.slice(0, 3).join(', ')}{data.completeness.missing.length > 3 ? '…' : ''}</p> : <p className="mute">All done. Nice!</p>}<Link className="btn ghost" to="/participant/profile">Edit profile</Link></div></div>}
    {data && <><h3>Open for registration</h3>{data.open.length ? <div className="list">{data.open.map((h) => <div className="li" key={h.id}><Link to={`/hackathons/${h.id}`} className="lilink"><b>{h.name}</b><span>{h.theme}</span><span>{daysUntil(h.deadline) <= 0 ? 'closes today' : `closes in ${daysUntil(h.deadline)} days`}</span></Link><Btn loading={busy === h.id} className="btn small" onClick={() => join(h.id)}>Register</Btn></div>)}</div> : <p className="mute">You have joined everything that is open. Nice!</p>}
      <h3>Announcements</h3>{data.announcements.length ? <div className="feed">{data.announcements.map((a, i) => <motion.div key={a.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .06 }}><Megaphone size={18} /><div><p>{a.text}</p><small>{a.hackathon ? a.hackathon + ' · ' : ''}{timeAgo(a.createdAt)}</small></div></motion.div>)}</div> : <p className="mute">Nothing new.</p>}
      <div className="qa"><Link className="btn" to="/participant/teams">Manage team</Link><Link className="btn ghost" to="/participant/submissions">My submissions</Link><Link className="btn ghost" to="/hackathons">Browse hackathons</Link></div></>}</Page>;
}

export const PProfile = () => <Profile role="participant" />;

export function PHacks() {
  const { withdraw } = useHack(), notify = useNote(), ask = useConfirm(), { data, loading, error, reload } = useApi('/me/hackathons');
  const out = async (h) => { if (!(await ask({ title: `Withdraw from ${h.name}?`, text: 'Your registration will be removed. You can join again before the deadline.', yes: 'Withdraw', danger: true }))) return; try { await withdraw(h.id); notify('You have withdrawn.', 'info'); reload(); } catch (e) { notify.error(e); } };
  const mine = data?.hackathons || [];
  const G = (t, f) => { const L = mine.filter(f); return <><h3>{t} <em className="cnt">{L.length}</em></h3>{L.length ? <div className="cards sm">{L.map((h, i) => <motion.div className="mini" key={h.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .06 }}><Pill t={h.status} /><h4>{h.name}</h4><p>{h.theme} · ends {fmtShort(h.end)}</p>
    <div className="bar"><motion.i initial={{ width: 0 }} animate={{ width: h.progress + '%' }} transition={{ duration: .9 }} /></div><small>{h.progress}% · {h.submission ? `${h.submission.status}: ${h.submission.project}` : h.status === 'upcoming' ? 'Opens soon' : 'No submission yet'}</small>
    <div className="qa"><Link className="btn ghost small" to={`/hackathons/${h.id}`}>Details</Link>{h.status === 'open' && !h.submission && <Link className="btn small" to={`/participant/submissions?new=${h.id}`}><Rocket size={14} /> Submit project</Link>}{h.status !== 'ended' && !h.submission && <button className="btn ghost small" onClick={() => out(h)}>Withdraw</button>}</div></motion.div>)}</div> : <p className="mute">None yet.</p>}</>; };
  return <Page title="My hackathons" action={<Link className="btn" to="/hackathons"><Plus size={16} /> Join another</Link>}><ErrorBox error={error} retry={reload} />
    {loading && !data ? <ListSkeleton /> : !mine.length ? <Empty icon={CalendarCheck} title="You have not joined any hackathon yet" action={<Link className="btn" to="/hackathons">Browse hackathons</Link>} /> : <>{G('Active', (h) => h.status === 'open')}{G('Upcoming', (h) => h.status === 'upcoming')}{G('Completed', (h) => h.status === 'ended')}</>}</Page>;
}

export function PTeams() {
  const notify = useNote(), ask = useConfirm(), { user } = useAuth(), { refreshCounters } = useAuth(), { data, loading, error, reload } = useApi('/me/teams');
  const [m, setM] = useState(null), [v, setV] = useState(''), [busy, setBusy] = useState(false);
  const done = () => { setM(null); setV(''); };
  const run = async (fn, ok) => { setBusy(true); try { await fn(); if (ok) notify(ok); reload(); refreshCounters(); done(); } catch (e) { notify.error(e); } finally { setBusy(false); } };
  const submit = (e) => { e.preventDefault(); if (m.k === 'create') run(() => post('/teams', { name: v }), 'Team created'); if (m.k === 'join') run(() => post('/teams/join', { code: v.trim() }), 'You joined the team'); if (m.k === 'invite') run(async () => { const r = await post(`/teams/${m.id}/invite`, { email: v }); notify(`Invite sent to ${r.invitedName}`); }); };
  const leave = async (t) => { if (await ask({ title: `Leave ${t.name}?`, text: t.leaderId === user.id && t.members.length > 1 ? 'Leadership will pass to another member.' : 'You will no longer be part of this team.', yes: 'Leave team', danger: true })) run(() => post(`/teams/${t.id}/leave`), 'You left the team'); };
  const remove = async (t) => { if (await ask({ title: `Delete ${t.name}?`, text: 'This removes the team for everyone in it.', yes: 'Delete team', danger: true })) run(() => del(`/teams/${t.id}`), 'Team deleted'); };
  const kick = async (t, mem) => { if (await ask({ title: `Remove ${mem.name}?`, text: `${mem.name} will be taken out of ${t.name}.`, yes: 'Remove', danger: true })) run(() => del(`/teams/${t.id}/members/${mem.id}`), `${mem.name} removed`); };
  const copy = async (c) => notify((await copyText(c)) ? 'Team ID copied. Share it so friends can join.' : 'Could not copy', 'info');
  const T = data?.teams || [], inv = data?.invites || [];
  return <Page title="My teams" action={<><button className="btn" onClick={() => setM({ k: 'create' })}><Plus size={16} /> Create team</button><button className="btn ghost" onClick={() => setM({ k: 'join' })}>Join team</button></>}><ErrorBox error={error} retry={reload} />
    <AnimatePresence>{inv.map((i) => <motion.div key={i.id} className="invite" layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}><Mail size={20} /><span><b>{i.from}</b> invited you to join <b>{i.team.name}</b></span>
      <button className="btn small" onClick={() => run(() => post(`/invites/${i.id}/accept`), 'Invite accepted')}>Accept</button><button className="btn ghost small" onClick={() => run(() => post(`/invites/${i.id}/decline`), 'Invite declined')}>Decline</button></motion.div>)}</AnimatePresence>
    {loading && !data ? <ListSkeleton h={200} n={2} /> : !T.length ? <Empty icon={Users} title="You are not in a team yet" text="Create one, or join with a Team ID from a friend." action={<button className="btn" onClick={() => setM({ k: 'create' })}>Create a team</button>} /> :
      <div className="cards sm">{T.map((t, i) => <motion.div className="mini team" key={t.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .07 }}>
        <div className="teamtop"><button className="code" onClick={() => copy(t.id)} title="Copy team ID"><Copy size={13} /> {t.id}</button><small>{t.members.length}/4 members</small></div><h4>{t.name}</h4>
        <ul className="mem">{t.members.map((n) => <li key={n.id}><Avatar name={n.name} size={30} /><span>{n.name}{n.id === t.leaderId && <Crown size={14} className="crown2" />}</span>{t.leaderId === user.id && n.id !== t.leaderId && <button aria-label={'Remove ' + n.name} onClick={() => kick(t, n)}><X size={14} /></button>}</li>)}</ul>
        {!!t.skills.length && <div className="pills">{t.skills.map((s) => <span className="chip" key={s}>{s}</span>)}</div>}{!!t.hackathons.length && <small>Entered: {t.hackathons.join(', ')}</small>}
        <div className="qa">{t.leaderId === user.id && t.members.length < 4 && <button className="btn ghost small" onClick={() => setM({ k: 'invite', id: t.id })}><UserPlus size={14} /> Invite</button>}<button className="btn ghost small" onClick={() => leave(t)}><LogOut size={14} /> Leave</button>{t.leaderId === user.id && <button className="btn ghost small danger" onClick={() => remove(t)}><Trash2 size={14} /> Delete</button>}</div></motion.div>)}</div>}
    <Modal open={!!m} onClose={done} title={{ create: 'Create a team', join: 'Join a team', invite: 'Invite a member' }[m?.k]}><form onSubmit={submit}>
      <Field l={m?.k === 'create' ? 'Team name' : m?.k === 'join' ? 'Team ID' : 'Their email'} hint={m?.k === 'join' ? 'Looks like T-1040. Ask your team leader.' : m?.k === 'invite' ? 'They must already have a participant account.' : ''}><input autoFocus required type={m?.k === 'invite' ? 'email' : 'text'} value={v} onChange={(e) => setV(e.target.value)} /></Field>
      <Btn loading={busy}>Confirm</Btn></form></Modal></Page>;
}

function SubModal({ open, onClose, sub, hacks, teams, preset, onSaved }) {
  const notify = useNote(), blank = { hackathonId: '', teamId: '', project: '', description: '', repo: '', demo: '' }, [f, setF] = useState(blank), [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setF(sub ? { hackathonId: sub.hackathonId, teamId: sub.teamId || '', project: sub.project, description: sub.description, repo: sub.repo, demo: sub.demo } : { ...blank, hackathonId: preset || hacks[0]?.id || '' }); }, [open, sub]);
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const go = async (draft) => {
    setBusy(true);
    try { sub ? await patch(`/submissions/${sub.id}`, { ...f, draft }) : await post('/submissions', { ...f, teamId: f.teamId || undefined, draft }); notify(draft ? 'Draft saved' : 'Project submitted!'); onSaved(); onClose(); } catch (e) { notify.error(e); } finally { setBusy(false); }
  };
  const isDraft = !sub || sub.rawStatus === 'Draft';
  return <Modal open={open} onClose={onClose} wide title={sub ? 'Edit submission' : 'New submission'}><form onSubmit={(e) => { e.preventDefault(); go(false); }}>
    {!sub && <div className="two"><Field l="Hackathon"><select required value={f.hackathonId} onChange={s('hackathonId')}>{hacks.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></Field>
      <Field l="Submit as"><select value={f.teamId} onChange={s('teamId')}><option value="">Solo (just me)</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field></div>}
    <Field l="Project name"><input required minLength={3} maxLength={80} value={f.project} onChange={s('project')} /></Field>
    <Field l="What does it do?" hint={`${f.description.length}/1500`}><textarea rows="4" maxLength={1500} value={f.description} onChange={s('description')} /></Field>
    <div className="two"><Field l="Repository link"><input placeholder="github.com/you/project" value={f.repo} onChange={s('repo')} /></Field><Field l="Demo link (optional)"><input placeholder="https://" value={f.demo} onChange={s('demo')} /></Field></div>
    <div className="qa">{isDraft && <Btn type="button" loading={busy} className="btn ghost" onClick={() => go(true)}>Save draft</Btn>}<Btn loading={busy}>{isDraft ? 'Submit project' : 'Save changes'}</Btn></div></form></Modal>;
}

export function PSubs() {
  const notify = useNote(), ask = useConfirm(), [sp, setSp] = useSearchParams(), subs = useApi('/me/submissions'), hk = useApi('/me/hackathons'), tm = useApi('/me/teams');
  const [m, setM] = useState(null);
  const eligible = (hk.data?.hackathons || []).filter((h) => h.status === 'open' && !h.submission);
  const preset = sp.get('new');
  useEffect(() => { if (preset && hk.data && !m) { setM({ new: true }); setSp({}, { replace: true }); } }, [preset, hk.data]);
  const reload = () => { subs.reload(); hk.reload(); };
  const drop = async (s) => { if (!(await ask({ title: 'Delete this draft?', text: s.project, yes: 'Delete', danger: true }))) return; try { await del(`/submissions/${s.id}`); notify('Draft deleted', 'info'); reload(); } catch (e) { notify.error(e); } };
  const L = subs.data?.submissions || [];
  return <Page title="My submissions" action={<button className="btn" disabled={!eligible.length} title={eligible.length ? '' : 'Join an open hackathon first'} onClick={() => setM({ new: true })}><Plus size={16} /> New submission</button>}><ErrorBox error={subs.error} retry={subs.reload} />
    {subs.loading && !subs.data ? <ListSkeleton h={150} n={3} /> : !L.length ? <Empty icon={Send} title="No submissions yet" text="Register for an open hackathon, then submit your project here." action={<Link className="btn" to="/participant/hackathons">My hackathons</Link>} /> :
      <div className="subs">{L.map((s, i) => <motion.div className="subcard" key={s.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .06 }}>
        <div className="subtop"><div><small>{s.hack} · {s.team}</small><h4>{s.project}</h4></div><div className="subtags">{s.award && <span className="award"><Medal size={14} /> {s.award}</span>}<Pill t={s.status} /></div></div>
        {s.description && <p>{s.description}</p>}
        {s.score != null && <div className="scorebar"><div className="bar"><motion.i initial={{ width: 0 }} animate={{ width: s.score / 50 * 100 + '%' }} transition={{ duration: 1 }} /></div><b>{s.score}/50</b></div>}
        {s.feedback.map((f) => <blockquote key={f.judge}>“{f.text}”<cite>{f.judge}</cite></blockquote>)}
        <div className="qa">{s.repo && <a className="btn ghost small" href={s.repo} target="_blank" rel="noreferrer"><Github size={14} /> Repo</a>}{s.demo && <a className="btn ghost small" href={s.demo} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Demo</a>}
          {['Draft', 'Submitted'].includes(s.status) && <button className="btn ghost small" onClick={() => setM({ sub: s })}><Pencil size={14} /> Edit</button>}{s.status === 'Draft' && <button className="btn ghost small danger" onClick={() => drop(s)}><Trash2 size={14} /> Delete</button>}</div></motion.div>)}</div>}
    <SubModal open={!!m} onClose={() => setM(null)} sub={m?.sub} hacks={eligible} teams={tm.data?.teams || []} preset={preset} onSaved={reload} /></Page>;
}

export function PCerts() {
  const notify = useNote(), { data, loading, error, reload } = useApi('/me/certificates'), [c, setC] = useState(null);
  const L = data?.certificates || [], win = (x) => x.award !== 'Participation';
  const txt = (x) => (win(x) ? (x.award === 'Special mention' ? 'a special mention' : `${x.award.toLowerCase()} place`) : 'participation');
  return <Page title="Certificates"><ErrorBox error={error} retry={reload} />
    {loading && !data ? <ListSkeleton h={170} n={2} /> : !L.length ? <Empty icon={Award} title="No certificates yet" text="They appear here once the results of a hackathon you took part in are announced." /> :
      <div className="cards sm">{L.map((x, i) => <motion.div className={'mini cert' + (win(x) ? ' gold' : '')} key={x.id} initial={{ opacity: 0, rotate: -3, y: 24 }} animate={{ opacity: 1, rotate: 0, y: 0 }} transition={{ delay: i * .1, type: 'spring' }} whileHover={{ y: -6, rotate: .8 }}>
        <Award size={30} /><h4>{x.hackathon}</h4><p>{win(x) ? x.award : 'Participation'} · {fmtDate(x.issuedAt.slice(0, 10))}</p><small>{x.code}</small><button className="btn small" onClick={() => setC(x)}>View certificate</button></motion.div>)}</div>}
    <Modal open={!!c} onClose={() => setC(null)} wide title="Certificate">{c && <><div className="certview" id="certprint"><BadgeCheck size={36} /><small>Certificate of {win(c) ? 'achievement' : 'participation'}</small><h2>{c.name}</h2><p>earned <b>{txt(c)}</b> at <b>{c.hackathon}</b></p><small>{fmtDate(c.issuedAt.slice(0, 10))} · {c.code} · E-Cell Geeta University</small></div>
      <div className="qa"><button className="btn" onClick={() => printCert() || notify('Allow pop-ups to print the certificate.', 'info')}><Printer size={16} /> Print or save as PDF</button><button className="btn ghost" onClick={async () => notify((await copyText(`${location.origin}/verify/${c.code}`)) ? 'Verification link copied' : 'Could not copy', 'info')}><Copy size={16} /> Copy verify link</button></div></>}</Modal></Page>;
}

function printCert() {
  const el = document.getElementById('certprint');
  const w = window.open('', '_blank', 'width=900,height=650');
  if (!w || !el) return false;
  w.document.write(`<html><head><title>Certificate</title><style>body{font-family:Georgia,serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#101114}.certview{text-align:center;border:8px double #101114;padding:3rem;max-width:760px}h2{font-size:3rem;margin:1rem 0}small{color:#555;display:block}svg{color:#FF6B6B}</style></head><body>${el.outerHTML}</body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 250);
  return true;
}
const NI = { invite: Mail, result: Trophy, eval: CheckCircle2, announce: Megaphone, info: Bell };
export function PNotes() {
  const { refreshCounters } = useAuth(), notify = useNote(), { data, loading, error, reload, setData } = useApi('/me/notifications'), [tab, setTab] = useState('all');
  const L = (data?.notifications || []).filter((n) => tab === 'all' || !n.read), unread = (data?.notifications || []).filter((n) => !n.read).length;
  const mark = async (n) => { if (n.read) return; setData((d) => ({ notifications: d.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)) })); try { await post('/me/notifications/read', { ids: [n.id] }); refreshCounters(); } catch (e) { notify.error(e); } };
  const all = async () => { setData((d) => ({ notifications: d.notifications.map((x) => ({ ...x, read: true })) })); await post('/me/notifications/read', { all: true }).catch(notify.error); refreshCounters(); };
  const rm = async (n) => { setData((d) => ({ notifications: d.notifications.filter((x) => x.id !== n.id) })); await del(`/me/notifications/${n.id}`).catch(notify.error); refreshCounters(); };
  const reply = async (n, yes) => { try { await post(`/invites/${n.data.inviteId}/${yes ? 'accept' : 'decline'}`); notify(yes ? 'Invite accepted' : 'Invite declined', yes ? 'ok' : 'info'); reload(); refreshCounters(); } catch (e) { notify.error(e); reload(); } };
  return <Page title="Notifications" action={<button className="btn ghost" onClick={all} disabled={!unread}><UserCheck size={16} /> Mark all as read</button>}><ErrorBox error={error} retry={reload} />
    <Tabs id="nt-tabs" value={tab} onChange={setTab} tabs={[['all', 'All', data?.notifications.length], ['unread', 'Unread', unread]]} />
    {loading && !data ? <ListSkeleton /> : !L.length ? <Empty icon={Bell} title={tab === 'all' ? 'No notifications yet' : 'You are all caught up'} /> :
      <div className="list"><AnimatePresence initial={false}>{L.map((n) => { const I = NI[n.type] || Bell; return <motion.div layout key={n.id} className={'li note' + (n.read ? ' read' : '')} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40, height: 0 }} onClick={() => mark(n)}>
        <span className="nico"><I size={18} /></span><div className="ntxt"><b>{n.text}</b><small>{timeAgo(n.createdAt)}</small></div>
        {n.type === 'invite' && !n.read && <div className="qa" onClick={(e) => e.stopPropagation()}><button className="btn small" onClick={() => reply(n, true)}><Check size={14} /> Accept</button><button className="btn ghost small" onClick={() => reply(n, false)}>Decline</button></div>}
        {!n.read && <span className="dot" />}<button className="x" aria-label="Delete notification" onClick={(e) => { e.stopPropagation(); rm(n); }}><X size={15} /></button></motion.div>; })}</AnimatePresence></div>}</Page>;
}
