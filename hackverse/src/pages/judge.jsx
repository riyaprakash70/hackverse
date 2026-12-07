import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, Clock, CheckCircle2, Star, Github, ExternalLink, Medal, Eye } from 'lucide-react';
import { useNote, useAuth } from '../context';
import { useApi, post } from '../api';
import { Page, Stat, Stats, Table, Field, SearchBox } from '../components/ui';
import { Modal, Confetti, Pill, Btn, Empty, ErrorBox, StatsSkeleton, ListSkeleton, Ring, Tabs, Skel } from '../components/Kit';
import Profile from '../components/Profile';
import { money, fmtShort, timeAgo } from '../utils';
import { CRITERIA as RUBRIC } from '../data';

export function JDash() {
  const { data, loading, error, reload } = useApi('/judge/dashboard'), s = data?.stats, total = s ? s.completed + s.pending : 0;
  return <Page title="Judge overview" sub="What is waiting for you."><ErrorBox error={error} retry={reload} />
    {loading && !data ? <StatsSkeleton n={4} /> : s && <Stats><Stat I={Layers} n={s.hackathons} l="Assigned hackathons" /><Stat I={Clock} n={s.pending} l="Pending reviews" /><Stat I={CheckCircle2} n={s.completed} l="Completed reviews" /><Stat I={Star} n={s.average} decimals={1} suffix="/50" l="Average score" /></Stats>}
    {data && <div className="two big"><div className="card center"><h3>Review progress</h3><Ring value={s.completed} max={total} size={130}><b>{total ? Math.round(s.completed / total * 100) : 100}%</b></Ring><p className="mute">{s.pending ? `${s.pending} left to score` : 'Everything is scored. Great work!'}</p></div>
      <div className="card"><h3>Up next</h3>{data.next.length ? <div className="list">{data.next.map((x, i) => <motion.div key={x.id} className="li" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .07 }}><Link to={`/judge/evaluation/${x.id}`} className="lilink"><b>{x.project}</b><span>{x.team} · {x.hack}</span></Link></motion.div>)}</div> : <p className="mute">Nothing pending.</p>}
        {!!data.recent.length && <><h3>Recently scored</h3><div className="feed">{data.recent.map((r) => <div key={r.id}><Star size={17} /><div><p>{r.project}: <b>{r.total}/50</b></p><small>{timeAgo(r.at)}</small></div></div>)}</div></>}</div></div>}
    <Link className="btn" to="/judge/submissions">Start reviewing</Link></Page>;
}

export function JHacks() {
  const { data, loading, error, reload } = useApi('/judge/hackathons'), H = data?.hackathons || [];
  return <Page title="Assigned hackathons"><ErrorBox error={error} retry={reload} />{loading && !data ? <ListSkeleton h={170} n={3} /> : !H.length ? <Empty icon={Layers} title="No hackathons assigned yet" text="An admin will assign you to one soon." /> :
    <div className="cards sm">{H.map((h, i) => <motion.div className="mini" key={h.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .07 }}><Pill t={h.status} /><h4>{h.name}</h4><p>{h.theme}</p>
      <div className="bar"><motion.i initial={{ width: 0 }} animate={{ width: (h.submissions ? h.scored / h.submissions * 100 : 0) + '%' }} transition={{ duration: .9 }} /></div><small>{h.scored} of {h.submissions} scored · Prize pool {money(h.prize)}</small><Link className="btn ghost small" to={`/judge/submissions?hack=${h.id}`}>View submissions</Link></motion.div>)}</div>}</Page>;
}

export function JSubs() {
  const nav = useNavigate(), [sp] = useSearchParams(), [st, setSt] = useState('all'), [h, setH] = useState(sp.get('hack') || ''), [q, setQ] = useState(''), [v, setV] = useState(null);
  const { data, loading, error, reload } = useApi(`/judge/submissions?status=${st === 'all' ? '' : st}&hackathonId=${h}&q=${encodeURIComponent(q)}`), L = data?.submissions || [];
  return <Page title="Submissions"><ErrorBox error={error} retry={reload} />
    <div className="toolbar"><Tabs id="js-tabs" value={st} onChange={setSt} tabs={[['all', 'All'], ['pending', 'To score'], ['done', 'Scored']]} />
      <select value={h} onChange={(e) => setH(e.target.value)} aria-label="Hackathon"><option value="">All hackathons</option>{(data?.hackathons || []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select><SearchBox value={q} onChange={setQ} placeholder="Search projects" /></div>
    {loading && !data ? <ListSkeleton h={140} n={3} /> : !L.length ? <Empty icon={Eye} title="No submissions here" text="Try a different filter." /> : <div className="cards sm"><AnimatePresence mode="popLayout">{L.map((s) => <motion.div className="mini" key={s.id} layout initial={{ opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .94 }}>
      <Pill t={s.mine ? 'Evaluated' : 'Submitted'} /><h4>{s.project}</h4><p>{s.team} · {s.hack}</p>{s.mine && <small>Your score: <b>{s.mine.total}/50</b></small>}
      <div className="qa"><button className="btn ghost small" onClick={() => setV(s)}>View project</button>{s.repo && <a className="btn ghost small" href={s.repo} target="_blank" rel="noreferrer"><Github size={14} /> GitHub</a>}{s.demo && <a className="btn ghost small" href={s.demo} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Demo</a>}
        <button className="btn small" onClick={() => nav('/judge/evaluation/' + s.id)}>{s.mine ? 'Re-score' : 'Start evaluation'}</button></div></motion.div>)}</AnimatePresence></div>}
    <Modal open={!!v} onClose={() => setV(null)} title={v?.project}>{v && <><p><b>Team:</b> {v.team} ({v.members.map((m) => m.name).join(', ')})</p><p><b>Hackathon:</b> {v.hack}</p><p>{v.description || 'The team did not add a description.'}</p></>}</Modal></Page>;
}

export function JEval() {
  const { id } = useParams(), nav = useNavigate(), notify = useNote(), { refreshCounters } = useAuth();
  const list = useApi(id ? null : '/judge/submissions?status=pending'), one = useApi(id ? `/judge/submissions/${id}` : null);
  const [v, setV] = useState([5, 5, 5, 5, 5]), [fb, setFb] = useState(''), [ok, setOk] = useState(null), [busy, setBusy] = useState(false);
  const s = one.data?.submission;
  useEffect(() => { if (s) { setV(s.mine?.scores || [5, 5, 5, 5, 5]); setFb(s.mine?.feedback || ''); setOk(null); } }, [s?.id]);
  if (!id) return <Page title="Evaluation" sub="Choose a project to score."><ErrorBox error={list.error} retry={list.reload} />{list.loading && !list.data ? <ListSkeleton /> : !list.data?.submissions.length ? <Empty icon={CheckCircle2} title="All caught up" text="No projects are waiting for your score." action={<Link className="btn" to="/judge/leaderboard">See the leaderboard</Link>} /> :
    <div className="list">{list.data.submissions.map((x) => <Link className="li" to={'/judge/evaluation/' + x.id} key={x.id}><b>{x.project}</b><span>{x.team} · {x.hack}</span></Link>)}</div>}</Page>;
  if (one.loading && !one.data) return <Page title="Loading…"><Skel h={300} r={20} /></Page>;
  if (!s) return <Page title="Project not found" sub={one.error?.message}><Link className="btn" to="/judge/submissions">Back to submissions</Link></Page>;
  const tot = v.reduce((a, b) => a + b, 0), level = tot >= 40 ? 'great' : tot >= 25 ? 'good' : 'low';
  const submit = async () => {
    setBusy(true);
    try { const r = await post(`/judge/submissions/${s.id}/evaluate`, { scores: v, feedback: fb }); notify('Evaluation submitted'); refreshCounters(); setOk(r); setTimeout(() => nav(r.nextId ? `/judge/evaluation/${r.nextId}` : '/judge/leaderboard'), 2000); } catch (e) { notify.error(e); } finally { setBusy(false); }
  };
  return <Page title={s.project} sub={`${s.team} · ${s.hack}`} action={<><Link className="btn ghost" to="/judge/submissions">Back</Link></>}>
    <div className="evalgrid"><div>
      {s.description && <div className="card"><p>{s.description}</p><div className="qa">{s.repo && <a className="btn ghost small" href={s.repo} target="_blank" rel="noreferrer"><Github size={14} /> GitHub</a>}{s.demo && <a className="btn ghost small" href={s.demo} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Demo</a>}</div></div>}
      {RUBRIC.map(([c, hint], i) => <Field key={c} l={<>{c}: <b>{v[i]}</b>/10</>} hint={hint}><input type="range" min="0" max="10" value={v[i]} style={{ '--p': v[i] * 10 + '%' }} onChange={(e) => setV(v.map((x, j) => (j === i ? +e.target.value : x)))} /></Field>)}
      <Field l="Feedback for the team" hint={`${fb.length}/600`}><textarea rows="3" maxLength={600} value={fb} onChange={(e) => setFb(e.target.value)} /></Field></div>
    <div className="gauge sticky"><Ring value={tot} max={50} size={170} stroke={14}><span className={'gnum ' + level}><motion.b key={tot} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>{tot}</motion.b><small>out of 50</small></span></Ring>
      <p className="mute">{level === 'great' ? 'Outstanding work' : level === 'good' ? 'Solid project' : 'Needs more polish'}</p><Btn loading={busy} className="btn wide" onClick={submit}>{s.mine ? 'Update score' : 'Submit evaluation'}</Btn></div></div>
    <AnimatePresence>{ok && <motion.div className="reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><Confetti /><motion.h2 initial={{ scale: .5 }} animate={{ scale: 1 }}>Scored {tot}/50</motion.h2><p>{ok.nextId ? 'Taking you to the next project…' : 'Taking you to the leaderboard…'}</p></motion.div>}</AnimatePresence></Page>;
}

export function JBoard() {
  const [h, setH] = useState(''), { data, loading, error, reload } = useApi(`/judge/leaderboard?hackathonId=${h}`), L = data?.rows || [];
  const podium = [L[1], L[0], L[2]].filter(Boolean);
  return <Page title="Leaderboard"><ErrorBox error={error} retry={reload} /><div className="toolbar"><select value={h} onChange={(e) => setH(e.target.value)} aria-label="Hackathon"><option value="">All my hackathons</option>{(data?.hackathons || []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    {loading && !data ? <ListSkeleton /> : !L.length ? <Empty icon={Medal} title="No scores yet" text="Score a project and it will appear here." /> : <>
      {L.length >= 3 && <div className="podium2">{podium.map((s) => <motion.div key={s.id} className={'step2 p' + s.rank} initial={{ height: 0, opacity: 0 }} animate={{ height: s.rank === 1 ? 190 : s.rank === 2 ? 150 : 120, opacity: 1 }} transition={{ delay: s.rank === 1 ? .4 : s.rank === 2 ? .2 : 0, type: 'spring', stiffness: 80 }}><b>{s.team}</b><small>{s.project}</small><strong>{s.score}</strong><em>{s.rank}</em></motion.div>)}</div>}
      <div className="list">{L.map((s) => <motion.div layout transition={{ type: 'spring', stiffness: 300, damping: 30 }} className={'li rank r' + (s.rank - 1)} key={s.id}><em>{String(s.rank).padStart(2, '0')}</em><b>{s.team}</b><span>{s.project} · {s.hack}</span><strong>{s.score}/50</strong></motion.div>)}</div></>}</Page>;
}

export function JResults() {
  const { data, loading, error, reload } = useApi('/judge/leaderboard'), [h, setH] = useState('');
  const L = (data?.rows || []).filter((r) => !h || data.hackathons.find((x) => x.id === h)?.name === r.hack).slice(0, 3);
  return <Page title="Results" sub="Top three by the final scores. The admin publishes the official announcement."><ErrorBox error={error} retry={reload} />
    <div className="toolbar"><select value={h} onChange={(e) => setH(e.target.value)} aria-label="Hackathon"><option value="">All my hackathons</option>{(data?.hackathons || []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    <Table loading={loading && !data} cols={['Place', 'Team', 'Project', 'Hackathon', 'Score']} rows={L.map((s, i) => Object.assign([['First', 'Second', 'Third'][i], <b>{s.team}</b>, s.project, s.hack, `${s.score}/50`], { key: s.id }))} /></Page>;
}
export const JProfile = () => <Profile role="judge" />;
