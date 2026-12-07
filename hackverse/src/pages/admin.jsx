import { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, Zap, Users, Send, Gavel, UsersRound, Plus, Trash2, Pencil, Download, Mail, Megaphone, Trophy, Eye, Ban, RotateCcw, Copy, Inbox, Check, UserPlus, X, Activity, Star } from 'lucide-react';
import { useHack, useNote, useConfirm, useAuth } from '../context';
import { useApi, post, patch, del, api } from '../api';
import { Page, Stat, Stats, Table, Bars, LineChart, Donut, Field, SearchBox } from '../components/ui';
import { Modal, Confetti, Pill, Btn, Empty, ErrorBox, StatsSkeleton, Skel, HackCard, Tabs, Avatar } from '../components/Kit';
import { money, fmtDate, timeAgo, toCsv, downloadFile, copyText, ymd, addDaysTo } from '../utils';

export function ADash() {
  const { data: s, loading, error, reload } = useApi('/admin/stats'), act = useApi('/admin/activity');
  const c = s?.counts, AI = { registration: Users, submission: Send, evaluation: Star, message: Mail };
  return <Page title="Admin overview" sub="Everything across all hackathons."><ErrorBox error={error} retry={reload} />
    {loading && !s ? <StatsSkeleton /> : c && <Stats><Stat I={Layers} n={c.hackathons} l="Total hackathons" /><Stat I={Zap} n={c.active} l="Active now" /><Stat I={Users} n={c.participants} l="Participants" /><Stat I={UsersRound} n={c.teams} l="Teams" /><Stat I={Send} n={c.submissions} l="Submissions" /><Stat I={Gavel} n={c.judges} l="Judges" /></Stats>}
    {s && <><div className="two"><Bars title="Registrations this week" data={s.registrations7d.data} labels={s.registrations7d.labels} /><LineChart title="Submissions this week" data={s.submissions7d.data} labels={s.submissions7d.labels} /></div>
      <div className="two big"><Donut title="Hackathons by status" items={[{ label: 'Open', value: s.byStatus.open }, { label: 'Upcoming', value: s.byStatus.upcoming }, { label: 'Ended', value: s.byStatus.ended }]} />
        <div className="card"><h3><Activity size={18} /> Recent activity</h3>{act.data?.activity.length ? <div className="feed">{act.data.activity.map((a, i) => { const I = AI[a.type] || Activity; return <motion.div key={a.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .04 }}><I size={17} /><div><p>{a.text}</p><small>{timeAgo(a.at)}</small></div></motion.div>; })}</div> : <p className="mute">Nothing yet.</p>}</div></div></>}
    <div className="qa"><Link className="btn" to="/admin/create"><Plus size={16} /> New hackathon</Link><Link className="btn ghost" to="/admin/announcements">Post announcement</Link><Link className="btn ghost" to="/admin/messages">Inbox{c?.messages ? ` (${c.messages})` : ''}</Link></div></Page>;
}

export function HackForm({ initial, onSubmit, label, onChange }) {
  const [f, setF] = useState(() => ({ name: '', theme: '', banner: '', start: '', end: '', deadline: '', prize: 100000, max: 200, status: 'upcoming', description: '', rules: '', eligibility: '', ...initial, challenges: Array.isArray(initial?.challenges) ? initial.challenges.join(', ') : initial?.challenges || '' }));
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => onChange?.(f), [f]);
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const go = async (e) => {
    e.preventDefault(); setErr('');
    if (f.end < f.start) return setErr('The end date cannot be before the start date.');
    if (f.deadline > f.start) return setErr('The registration deadline must be on or before the start date.');
    setBusy(true); try { await onSubmit({ ...f, prize: +f.prize, max: +f.max }); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return <form onSubmit={go}><div className="two">
    <Field l="Name"><input required minLength={3} value={f.name} onChange={s('name')} /></Field><Field l="Theme"><input required value={f.theme} onChange={s('theme')} /></Field>
    <Field l="Start date"><input required type="date" value={f.start} onChange={s('start')} /></Field><Field l="End date"><input required type="date" min={f.start} value={f.end} onChange={s('end')} /></Field>
    <Field l="Registration deadline" hint="On or before the start date"><input required type="date" max={f.start} value={f.deadline} onChange={s('deadline')} /></Field>
    <Field l="Status"><select value={f.status} onChange={s('status')}><option value="upcoming">Upcoming</option><option value="open">Open</option><option value="ended">Ended</option></select></Field>
    <Field l="Prize pool in ₹"><input required type="number" min="0" value={f.prize} onChange={s('prize')} /></Field><Field l="Maximum participants" hint="0 means no limit"><input type="number" min="0" value={f.max} onChange={s('max')} /></Field></div>
    <Field l="Banner image link (optional)"><input placeholder="https://" value={f.banner} onChange={s('banner')} /></Field>
    <Field l="Description"><textarea rows="3" value={f.description} onChange={s('description')} /></Field><div className="two"><Field l="Rules"><textarea rows="3" value={f.rules} onChange={s('rules')} /></Field><Field l="Eligibility"><textarea rows="3" value={f.eligibility} onChange={s('eligibility')} /></Field></div>
    <Field l="Challenges" hint="Separate with commas"><textarea rows="2" value={f.challenges} onChange={s('challenges')} /></Field>
    <AnimatePresence>{err && <motion.p className="formerr" role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{err}</motion.p>}</AnimatePresence><Btn loading={busy}>{label}</Btn></form>;
}

export function ACreate() {
  const { reloadHacks } = useHack(), notify = useNote(), nav = useNavigate(), [pv, setPv] = useState({});
  const defaults = useMemo(() => ({ deadline: ymd(new Date(Date.now() + 7 * 864e5)), start: ymd(new Date(Date.now() + 10 * 864e5)), end: ymd(new Date(Date.now() + 12 * 864e5)) }), []);
  const card = { id: 'preview', name: pv.name || 'Your hackathon name', theme: pv.theme || 'Theme', org: 'E-Cell Geeta University', status: pv.status || 'upcoming', deadline: pv.deadline || defaults.deadline, prize: +pv.prize || 0, max: +pv.max || 0, people: 0, joined: false };
  return <Page title="Create hackathon" sub="Fill in the details. The card on the right shows how people will see it."><div className="createcols"><div><HackForm initial={defaults} label="Create hackathon" onChange={setPv}
    onSubmit={async (f) => { await post('/hackathons', f); await reloadHacks(); notify('Hackathon created'); nav('/admin/hackathons'); }} /></div>
    <div className="previewcol"><small className="mute">Live preview</small><div className="nopointer"><HackCard h={card} /></div></div></div></Page>;
}

export function AHacks() {
  const { hacks, hacksLoading, reloadHacks } = useHack(), notify = useNote(), ask = useConfirm(), [q, setQ] = useState(''), [f, setF] = useState('all'), [ed, setEd] = useState(null);
  const L = hacks.filter((h) => (f === 'all' || h.status === f) && `${h.name} ${h.theme}`.toLowerCase().includes(q.toLowerCase()));
  const setStatus = async (h, status) => { try { await patch(`/hackathons/${h.id}`, { status }); await reloadHacks(); notify(`${h.name} is now ${status}`, 'info'); } catch (e) { notify.error(e); } };
  const remove = async (h) => { if (!(await ask({ title: `Delete ${h.name}?`, text: 'Registrations, submissions and scores for it will be deleted too. This cannot be undone.', yes: 'Delete everything', danger: true }))) return; try { await del(`/hackathons/${h.id}`); await reloadHacks(); notify('Hackathon deleted', 'info'); } catch (e) { notify.error(e); } };
  const edit = async (h) => { try { const d = await api(`/hackathons/${h.id}`); setEd(d.hackathon); } catch (e) { notify.error(e); } };
  return <Page title="Hackathons" action={<Link className="btn" to="/admin/create"><Plus size={16} /> Create</Link>}>
    <div className="toolbar"><Tabs id="ah-tabs" value={f} onChange={setF} tabs={['all', 'open', 'upcoming', 'ended'].map((t) => [t, t[0].toUpperCase() + t.slice(1)])} /><SearchBox value={q} onChange={setQ} placeholder="Search hackathons" /></div>
    <Table loading={hacksLoading} cols={['Name', 'Theme', 'Status', 'Dates', 'People', 'Prize', '']} rows={L.map((h) => Object.assign([<b>{h.name}</b>, h.theme, <select className="mini-select" aria-label={`Status of ${h.name}`} value={h.status} onChange={(e) => setStatus(h, e.target.value)}><option>open</option><option>upcoming</option><option>ended</option></select>, `${fmtDate(h.start)} to ${fmtDate(h.end)}`, h.max ? `${h.people}/${h.max}` : h.people, money(h.prize),
      <><button className="btn ghost small" onClick={() => edit(h)}><Pencil size={14} /> Edit</button><button className="btn ghost small danger" onClick={() => remove(h)}><Trash2 size={14} /></button></>], { key: h.id }))} />
    <Modal open={!!ed} onClose={() => setEd(null)} wide title={`Edit ${ed?.name || ''}`}>{ed && <HackForm initial={ed} label="Save changes" onSubmit={async (f) => { await patch(`/hackathons/${ed.id}`, f); await reloadHacks(); notify('Hackathon updated'); setEd(null); }} />}</Modal></Page>;
}

export function AParts() {
  const [q, setQ] = useState(''), { data, loading, error, reload } = useApi('/admin/participants'), notify = useNote(), ask = useConfirm(), [v, setV] = useState(null);
  const P = (data?.participants || []).filter((p) => `${p.name} ${p.email} ${p.college}`.toLowerCase().includes(q.toLowerCase()));
  const toggle = async (p) => {
    const sus = p.status === 'Active';
    if (sus && !(await ask({ title: `Suspend ${p.name}?`, text: 'They will be logged out and unable to sign in until restored.', yes: 'Suspend', danger: true }))) return;
    try { await patch(`/admin/users/${p.id}`, { status: sus ? 'Suspended' : 'Active' }); notify(sus ? `${p.name} suspended` : `${p.name} restored`, 'info'); reload(); } catch (e) { notify.error(e); }
  };
  const csv = () => downloadFile('participants.csv', toCsv([['Name', 'Email', 'College', 'Hackathons', 'Teams', 'Status'], ...P.map((p) => [p.name, p.email, p.college, p.hackathons, p.teams.join('; '), p.status])]), 'text/csv');
  return <Page title="Participants" sub={data ? `${P.length} of ${data.participants.length} people` : ''} action={<button className="btn ghost" onClick={csv} disabled={!P.length}><Download size={16} /> Export CSV</button>}><ErrorBox error={error} retry={reload} />
    <div className="toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search name, email or college" /></div>
    <Table loading={loading && !data} cols={['Name', 'Email', 'College', 'Hackathons', 'Team', 'Status', '']} rows={P.map((p) => Object.assign([<span className="who2"><Avatar name={p.name} size={30} /><b>{p.name}</b></span>, p.email, p.college || '-', p.hackathons, p.teams.join(', ') || '-', <Pill t={p.status} />,
      <><button className="btn ghost small" onClick={() => setV(p)}><Eye size={14} /> View</button><button className="btn ghost small" onClick={() => toggle(p)}>{p.status === 'Active' ? <><Ban size={14} /> Suspend</> : <><RotateCcw size={14} /> Restore</>}</button></>], { key: p.id }))} />
    <Modal open={!!v} onClose={() => setV(null)} title={v?.name}>{v && <><p>{v.email}</p><p>{v.college || 'No college'} · {v.course} {v.year}</p><p>{v.hackathons} hackathons · {v.submissions} submissions · Teams: {v.teams.join(', ') || 'none'}</p><p>Joined {fmtDate(v.createdAt.slice(0, 10))}</p>{!!v.skills.length && <div className="pills">{v.skills.map((s) => <span className="chip" key={s}>{s}</span>)}</div>}</>}</Modal></Page>;
}

export function ATeams() {
  const { data, loading, error, reload } = useApi('/admin/teams'), notify = useNote(), ask = useConfirm(), [q, setQ] = useState('');
  const T = (data?.teams || []).filter((t) => `${t.name} ${t.members.map((m) => m.name).join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  const rm = async (t) => { if (!(await ask({ title: `Delete ${t.name}?`, text: 'Its submissions and scores are deleted too.', yes: 'Delete team', danger: true }))) return; try { await del(`/admin/teams/${t.id}`); notify('Team deleted', 'info'); reload(); } catch (e) { notify.error(e); } };
  return <Page title="Teams"><ErrorBox error={error} retry={reload} /><div className="toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search teams or members" /></div>
    <Table loading={loading && !data} cols={['Team', 'Members', 'Hackathons', 'Size', '']} rows={T.map((t) => Object.assign([<b>{t.name}</b>, t.members.map((m) => m.name).join(', '), t.hackathons.join(', ') || '-', `${t.members.length}/4`, <button className="btn ghost small danger" onClick={() => rm(t)}><Trash2 size={14} /> Delete</button>], { key: t.id }))} /></Page>;
}

export function ASubs() {
  const { hacks } = useHack(), notify = useNote(), [h, setH] = useState(''), [st, setSt] = useState(''), [v, setV] = useState(null);
  const { data, loading, error, reload } = useApi(`/admin/submissions?hackathonId=${h}&status=${st}`), judges = useApi('/admin/judges').data?.judges || [];
  const run = async (fn, msg) => { try { await fn(); if (msg) notify(msg, 'info'); reload(); } catch (e) { notify.error(e); } };
  return <Page title="Submissions"><ErrorBox error={error} retry={reload} />
    <div className="toolbar"><select value={h} onChange={(e) => setH(e.target.value)} aria-label="Filter by hackathon"><option value="">All hackathons</option>{hacks.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Filter by status"><option value="">Any status</option>{['Draft', 'Submitted', 'Evaluated', 'Disqualified'].map((x) => <option key={x}>{x}</option>)}</select></div>
    <Table loading={loading && !data} cols={['Project', 'Team', 'Hackathon', 'Status', 'Score', 'Judges', '']} rows={(data?.submissions || []).map((s) => Object.assign([<b>{s.project}</b>, s.team, s.hack, <Pill t={s.status} />, s.score != null ? `${s.score}/50` : '-',
      <div className="pills">{s.judgeIds.map((id, i) => <span className="chip" key={id}>{s.judges[i]}<button aria-label="Unassign" onClick={() => run(() => post(`/admin/submissions/${s.id}/assign`, { judgeId: id, assigned: false }))}><X size={11} /></button></span>)}</div>,
      <><select className="mini-select" aria-label="Assign judge" value="" onChange={(e) => e.target.value && run(() => post(`/admin/submissions/${s.id}/assign`, { judgeId: e.target.value }), 'Judge assigned')}><option value="">Assign judge</option>{judges.filter((j) => !s.judgeIds.includes(j.id)).map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select>
        <button className="btn ghost small" onClick={() => setV(s)}><Eye size={14} /></button><button className="btn ghost small" onClick={() => run(() => post(`/admin/submissions/${s.id}/disqualify`, { on: !s.disqualified }), s.disqualified ? 'Reinstated' : 'Disqualified')}>{s.disqualified ? 'Reinstate' : 'Disqualify'}</button></>], { key: s.id }))} />
    <Modal open={!!v} onClose={() => setV(null)} title={v?.project}>{v && <><p><b>{v.team}</b> · {v.hack}</p><p>{v.description || 'No description yet.'}</p><p>{v.members.map((m) => m.name).join(', ')}</p><div className="qa">{v.repo && <a className="btn ghost small" href={v.repo} target="_blank" rel="noreferrer">Repository</a>}{v.demo && <a className="btn ghost small" href={v.demo} target="_blank" rel="noreferrer">Demo</a>}</div></>}</Modal></Page>;
}

export function AJudges() {
  const notify = useNote(), ask = useConfirm(), { hacks } = useHack(), { data, loading, error, reload } = useApi('/admin/judges'), [f, setF] = useState({ name: '', email: '', expertise: '', password: '' }), [busy, setBusy] = useState(false), [temp, setTemp] = useState(null), [openId, setOpenId] = useState(null);
  const add = async (e) => { e.preventDefault(); setBusy(true); try { const r = await post('/admin/judges', f); setF({ name: '', email: '', expertise: '', password: '' }); r.tempPassword ? setTemp({ email: r.judge.email, pw: r.tempPassword }) : notify('Judge added'); reload(); } catch (x) { notify.error(x); } finally { setBusy(false); } };
  const assign = async (j, id) => { const ids = j.hackathonIds.includes(id) ? j.hackathonIds.filter((x) => x !== id) : [...j.hackathonIds, id]; try { await patch(`/admin/judges/${j.id}`, { hackathonIds: ids }); reload(); } catch (e) { notify.error(e); } };
  const rm = async (j) => { if (!(await ask({ title: `Remove ${j.name}?`, text: `Their ${j.reviews} scores will be removed and project averages recalculated.`, yes: 'Remove judge', danger: true }))) return; try { await del(`/admin/judges/${j.id}`); notify('Judge removed', 'info'); reload(); } catch (e) { notify.error(e); } };
  return <Page title="Judges"><ErrorBox error={error} retry={reload} />
    <form className="inl wrap" onSubmit={add}><input required placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><input required type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /><input placeholder="Expertise" value={f.expertise} onChange={(e) => setF({ ...f, expertise: e.target.value })} /><input type="password" minLength={8} placeholder="Password (blank = generate)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /><Btn loading={busy}><UserPlus size={16} /> Add judge</Btn></form>
    <Table loading={loading && !data} cols={['Name', 'Email', 'Expertise', 'Assigned hackathons', 'Scored', '']} rows={(data?.judges || []).map((j) => Object.assign([<span className="who2"><Avatar name={j.name} size={30} /><b>{j.name}</b></span>, j.email, j.expertise || '-',
      <div className="assign"><button className="btn ghost small" onClick={() => setOpenId(openId === j.id ? null : j.id)}>{j.hacks.length ? `${j.hacks.length} assigned` : 'Assign'}</button>
        <AnimatePresence>{openId === j.id && <motion.div className="dropdown" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{hacks.map((h) => <label key={h.id}><input type="checkbox" checked={j.hackathonIds.includes(h.id)} onChange={() => assign(j, h.id)} />{h.name}</label>)}</motion.div>}</AnimatePresence></div>,
      j.reviews, <button className="btn ghost small danger" onClick={() => rm(j)}><Trash2 size={14} /> Remove</button>], { key: j.id }))} />
    <Modal open={!!temp} onClose={() => setTemp(null)} title="Judge created">{temp && <><p>Share these sign-in details with the judge. The password is shown only once.</p><div className="secret"><span>{temp.email}</span><b>{temp.pw}</b></div><button className="btn" onClick={async () => notify((await copyText(`${temp.email} / ${temp.pw}`)) ? 'Copied' : 'Could not copy', 'info')}><Copy size={16} /> Copy details</button></>}</Modal></Page>;
}

export function AAnn() {
  const { hacks } = useHack(), notify = useNote(), ask = useConfirm(), { data, loading, reload } = useApi('/announcements'), [t, setT] = useState(''), [h, setH] = useState(''), [busy, setBusy] = useState(false);
  const post_ = async (e) => { e.preventDefault(); setBusy(true); try { const r = await post('/admin/announcements', { text: t, hackathonId: h || null }); setT(''); notify(`Posted. ${r.announcement.audience} people notified.`); reload(); } catch (x) { notify.error(x); } finally { setBusy(false); } };
  const rm = async (a) => { if (!(await ask({ title: 'Delete announcement?', text: a.text, yes: 'Delete', danger: true }))) return; try { await del(`/admin/announcements/${a.id}`); reload(); } catch (e) { notify.error(e); } };
  return <Page title="Announcements" sub="Everyone you pick gets a notification."><form className="inl wrap" onSubmit={post_}><input required minLength={3} maxLength={280} placeholder="Write an announcement" value={t} onChange={(e) => setT(e.target.value)} /><select value={h} onChange={(e) => setH(e.target.value)} aria-label="Audience"><option value="">All participants</option>{hacks.map((x) => <option key={x.id} value={x.id}>Only {x.name}</option>)}</select><Btn loading={busy}><Megaphone size={16} /> Post</Btn></form>
    {loading && !data ? <Skel h={60} /> : !data?.announcements.length ? <Empty icon={Megaphone} title="No announcements yet" /> : <div className="list"><AnimatePresence>{data.announcements.map((a) => <motion.div layout className="li static" key={a.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}><b>{a.text}</b><span>{a.hackathon || 'Everyone'} · {timeAgo(a.createdAt)}</span><button className="x" aria-label="Delete announcement" onClick={() => rm(a)}><Trash2 size={15} /></button></motion.div>)}</AnimatePresence></div>}</Page>;
}

export function AResults() {
  const notify = useNote(), ask = useConfirm(), [hid, setHid] = useState(''), { data, loading, error, reload } = useApi(`/admin/results${hid ? `?hackathonId=${hid}` : ''}`), [pick, setPick] = useState({}), [st, setSt] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => setPick({}), [data?.hackathon?.id]);
  const rows = data?.rows || [], top = [...rows].sort((a, b) => b.score - a.score).slice(0, 3), H = data?.hackathon;
  const announce = async () => {
    if (!(await ask({ title: `Announce winners for ${H.name}?`, text: 'Teams are notified and certificates are issued. You can re-announce later to fix awards.', yes: 'Announce' }))) return;
    setBusy(true);
    try { await post('/admin/results/announce', { hackathonId: H.id, awards: Object.fromEntries(rows.map((r) => [r.id, pick[r.id] || r.award || r.suggested])) }); setSt(1); setTimeout(() => setSt(2), 2200); reload(); } catch (e) { notify.error(e); } finally { setBusy(false); }
  };
  return <Page title="Results" sub="Pick winners from the leaderboard." action={<Btn loading={busy} onClick={announce} disabled={!rows.length}><Trophy size={16} /> {H?.resultsPublished ? 'Re-announce' : 'Announce winners'}</Btn>}><ErrorBox error={error} retry={reload} />
    <div className="toolbar"><select value={hid || H?.id || ''} onChange={(e) => setHid(e.target.value)} aria-label="Hackathon">{(data?.hackathons || []).map((x) => <option key={x.id} value={x.id}>{x.name} ({x.evaluated} scored){x.resultsPublished ? ' ✓' : ''}</option>)}</select>{H?.resultsPublished && <span className="published"><Check size={14} /> Results published</span>}</div>
    <Table loading={loading && !data} empty="No evaluated submissions for this hackathon yet." cols={['Rank', 'Team', 'Project', 'Score', 'Judges', 'Award']} rows={rows.map((t) => Object.assign([t.rank, <b>{t.team}</b>, t.project, `${t.score}/50`, t.reviews, <select aria-label="Award" value={pick[t.id] || t.award || t.suggested} onChange={(e) => setPick({ ...pick, [t.id]: e.target.value })}>{['First', 'Second', 'Third', 'Special mention', 'None'].map((o) => <option key={o}>{o}</option>)}</select>], { key: t.id }))} />
    <AnimatePresence>{st > 0 && <motion.div className="reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSt(0)}>
      {st === 1 ? <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}>And the winner is…</motion.p> : <><Confetti /><motion.h2 initial={{ scale: .4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{top[0]?.team}</motion.h2><p>{top[0]?.project}</p>
        <div className="three">{top.slice(1, 3).map((t, i) => <motion.div key={t.id} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1 + i * .6 }}>{i + 2}. {t.team}</motion.div>)}</div><small>Click anywhere to close</small></>}</motion.div>}</AnimatePresence></Page>;
}

export function AAnalytics() {
  const { data: s, loading, error, reload } = useApi('/admin/stats');
  return <Page title="Analytics" sub="Live numbers from your database."><ErrorBox error={error} retry={reload} />{loading && !s ? <StatsSkeleton n={4} /> : s && <div className="two">
    <LineChart title="Participants by month" data={s.participantsByMonth.data} labels={s.participantsByMonth.labels} /><Bars title="Submissions per hackathon" data={s.submissionsPerHack.data} labels={s.submissionsPerHack.labels} />
    <Bars title="Team size" data={s.teamSizes.data} labels={s.teamSizes.labels} /><Bars title="Colleges" data={s.colleges.data} labels={s.colleges.labels} />
    <Donut title="Hackathons by status" items={[{ label: 'Open', value: s.byStatus.open }, { label: 'Upcoming', value: s.byStatus.upcoming }, { label: 'Ended', value: s.byStatus.ended }]} />
    <Donut title="Scoring progress" items={[{ label: 'Evaluated', value: s.counts.evaluated }, { label: 'Waiting', value: Math.max(0, s.counts.submissions - s.counts.evaluated) }]} /></div>}</Page>;
}

export function AMessages() {
  const notify = useNote(), ask = useConfirm(), { refreshCounters } = useAuth(), { data, loading, error, reload, setData } = useApi('/admin/messages'), [open, setOpen] = useState(null);
  const read = async (m, on = true) => { setData((d) => ({ messages: d.messages.map((x) => (x.id === m.id ? { ...x, read: on } : x)) })); await patch(`/admin/messages/${m.id}`, { read: on }).catch(notify.error); refreshCounters(); };
  const rm = async (m) => { if (!(await ask({ title: 'Delete this message?', text: `From ${m.name}`, yes: 'Delete', danger: true }))) return; await del(`/admin/messages/${m.id}`).catch(notify.error); reload(); refreshCounters(); };
  const L = data?.messages || [];
  return <Page title="Messages" sub={`${L.filter((m) => !m.read).length} unread`}><ErrorBox error={error} retry={reload} />
    {loading && !data ? <Skel h={80} /> : !L.length ? <Empty icon={Inbox} title="Inbox is empty" text="Messages from the contact form show up here." /> : <div className="list"><AnimatePresence>{L.map((m) => <motion.div layout key={m.id} className={'msg' + (m.read ? ' read' : '')} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}>
      <button className="msghead" onClick={() => { setOpen(open === m.id ? null : m.id); if (!m.read) read(m); }}><Avatar name={m.name} size={36} /><span><b>{m.name}</b><small>{m.email}</small></span><em>{timeAgo(m.createdAt)}</em>{!m.read && <span className="dot" />}</button>
      <AnimatePresence>{open === m.id && <motion.div className="msgbody" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}><p>{m.text}</p><div className="qa"><a className="btn small" href={`mailto:${m.email}?subject=Re: your message to Hackverse`}><Mail size={14} /> Reply</a><button className="btn ghost small" onClick={() => read(m, !m.read)}>Mark as {m.read ? 'unread' : 'read'}</button><button className="btn ghost small danger" onClick={() => rm(m)}><Trash2 size={14} /> Delete</button></div></motion.div>}</AnimatePresence></motion.div>)}</AnimatePresence></div>}</Page>;
}
