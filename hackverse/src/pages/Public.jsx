import { useState, useMemo, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useScroll } from 'framer-motion';
import { useRef } from 'react';
import { Trophy, Medal, Award, Mail, MapPin, Search, Share2, CalendarPlus, Clock, Users, CheckCircle2, Crown, ChevronDown, BadgeCheck, XCircle, Send, Compass } from 'lucide-react';
import { useHack, useAuth, useNote } from '../context';
import { useApi, api, post } from '../api';
import { Magnetic, HackCard, Pill, PageHero, Reveal, Tilt, Tabs, Count, Countdown, CardsSkeleton, Skel, Empty, ErrorBox, Confetti, Btn } from '../components/Kit';
import { Field } from '../components/ui';
import { CHALL, SCHED, PERKS, SPECIAL, FAQ } from '../data';
import { money, fmtDate, fmtShort, addDaysTo, daysUntil, copyText, downloadIcs, timeAgo, parseDay } from '../utils';

export function Hackathons() {
  const { hacks, hacksLoading } = useHack();
  const [f, setF] = useState('all'), [q, setQ] = useState(''), [sort, setSort] = useState('default');
  const count = (s) => hacks.filter((h) => s === 'all' || h.status === s).length;
  const list = useMemo(() => {
    let L = hacks.filter((h) => (f === 'all' || h.status === f) && `${h.name} ${h.theme} ${h.org}`.toLowerCase().includes(q.toLowerCase()));
    if (sort === 'prize') L = [...L].sort((a, b) => b.prize - a.prize);
    if (sort === 'deadline') L = [...L].sort((a, b) => a.deadline.localeCompare(b.deadline));
    if (sort === 'popular') L = [...L].sort((a, b) => b.people - a.people);
    return L;
  }, [hacks, f, q, sort]);
  return <><PageHero kicker="Find your next build" title="Hackathons" sub="Pick one, register, and start building." />
    <section className="sec">
      <div className="toolbar"><Tabs id="hk-tabs" value={f} onChange={setF} tabs={['all', 'open', 'upcoming', 'ended'].map((t) => [t, t[0].toUpperCase() + t.slice(1), count(t)])} />
        <label className="search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or theme" aria-label="Search hackathons" /></label>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort hackathons"><option value="default">Newest</option><option value="prize">Biggest prize</option><option value="deadline">Deadline soonest</option><option value="popular">Most popular</option></select></div>
      {hacksLoading ? <CardsSkeleton n={6} /> : <>
        <p className="resline">Showing <b>{list.length}</b> of {hacks.length} hackathons</p>
        <motion.div className="cards" layout><AnimatePresence mode="popLayout">{list.map((h) => <motion.div key={h.id} layout initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .9 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}><HackCard h={h} /></motion.div>)}</AnimatePresence></motion.div>
        {!list.length && <Empty icon={Compass} title="No hackathons match" text="Try another status or a different search." action={<button className="btn" onClick={() => { setF('all'); setQ(''); }}>Clear filters</button>} />}</>}
    </section></>;
}

export function HackathonDetails() {
  const { id } = useParams(), { data, loading, error, setData } = useApi(`/hackathons/${id}`);
  const { registerFor, withdraw, hacks } = useHack(), { user } = useAuth(), notify = useNote(), nav = useNavigate();
  const [tab, setTab] = useState('overview'), [busy, setBusy] = useState(false), [party, setParty] = useState(false);
  if (loading && !data) return <div className="dhero"><Skel h={60} w="50%" /><Skel h={24} w="30%" style={{ marginTop: 20 }} /></div>;
  if (error?.status === 404 || !data) return <PageHero title="Not found" sub="That hackathon does not exist."><Link className="btn" to="/hackathons">See all hackathons</Link></PageHero>;
  const h = data.hackathon, left = daysUntil(h.deadline), canJoin = h.status !== 'ended' && left >= 0 && (h.seatsLeft === null || h.seatsLeft > 0);
  const act = async () => {
    if (!user) { notify('Log in first to register', 'info'); return nav('/login', { state: { from: `/hackathons/${h.id}` } }); }
    if (user.role !== 'participant') return notify('Only participant accounts can register.', 'info');
    setBusy(true);
    try {
      if (h.joined) { const u = await withdraw(h.id); setData((d) => ({ hackathon: { ...d.hackathon, ...u } })); notify('You have withdrawn from this hackathon.', 'info'); }
      else { const u = await registerFor(h.id); setData((d) => ({ hackathon: { ...d.hackathon, ...u } })); notify('Successfully registered!'); setParty(true); setTimeout(() => setParty(false), 4500); }
    } catch (e) { notify.error(e); } finally { setBusy(false); }
  };
  const share = async () => { const url = location.href; if (navigator.share) { try { await navigator.share({ title: h.name, url }); return; } catch { /* cancelled */ } } notify((await copyText(url)) ? 'Link copied to clipboard' : 'Could not copy the link', 'info'); };
  const cal = () => downloadIcs(h.name.replace(/\W+/g, '-'), [{ title: h.name, start: h.start, end: h.end, desc: `${h.theme} hackathon by ${h.org}` }, { title: `${h.name}: registration closes`, start: h.deadline, desc: 'Last day to register' }]);
  const span = Math.max(0, Math.round((parseDay(h.end) - parseDay(h.start)) / 864e5));
  const faq = FAQ.slice(0, 3), related = hacks.filter((x) => x.id !== h.id).slice(0, 3);
  const tabs = [['overview', 'Overview'], ['challenges', 'Challenges', h.challenges.length], ['timeline', 'Timeline'], ['faq', 'FAQ'], ['updates', 'Updates', h.announcements.length]];
  if (h.winners.length) tabs.push(['results', 'Results']);
  const seatPct = h.max ? Math.min(100, Math.round(h.people / h.max * 100)) : 0;
  return <>{party && <Confetti />}
    <div className="dhero" style={h.banner ? { '--banner': `url(${h.banner})` } : undefined} data-banner={!!h.banner}><i className="pb pb1" /><i className="pb pb2" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}><Pill t={h.status} /><h1>{h.name}</h1><p>{h.theme} · organised by {h.org}</p></motion.div>
      <div className="facts">{[['Starts', fmtDate(h.start)], ['Ends', fmtDate(h.end)], ['Register by', fmtDate(h.deadline)], ['Prize pool', money(h.prize)]].map(([a, b], i) =>
        <motion.div key={a} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 + i * .08 }}><small>{a}</small><b>{b}</b></motion.div>)}</div></div>
    <section className="sec"><div className="cols"><div>
      <Tabs id="hd-tabs" value={tab} onChange={setTab} tabs={tabs} />
      <AnimatePresence mode="wait"><motion.div key={tab} className="tabpanel" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .25 }}>
        {tab === 'overview' && <><h3>Overview</h3><p>{h.description || 'Details coming soon.'}</p><h3>Rules and eligibility</h3><p>{h.rules}</p><p>{h.eligibility}</p></>}
        {tab === 'challenges' && <><h3>Problem statements</h3><div className="chlist">{h.challenges.length ? h.challenges.map((c, i) => <motion.div key={c} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .07 }}><em>{i + 1}</em><b>{c}</b></motion.div>) : <p>Problem statements will be announced soon.</p>}</div></>}
        {tab === 'timeline' && <><h3>Timeline</h3><ul className="tl2">{[['Registration closes', fmtDate(h.deadline), ''], ...SCHED.slice(0, 5).map(([d, t, what]) => [what, fmtShort(addDaysTo(h.start, Math.min(+d.split(' ')[1] - 1, span))), t])].map(([a, b, c], i) =>
          <motion.li key={a} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .07 }}><b>{b}{c && ` · ${c}`}</b><span>{a}</span></motion.li>)}</ul></>}
        {tab === 'faq' && <><h3>Questions</h3>{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</>}
        {tab === 'updates' && <><h3>Updates from the organisers</h3>{h.announcements.length ? <div className="list">{h.announcements.map((a) => <div className="li static" key={a.id}><b>{a.text}</b><span>{timeAgo(a.createdAt)}</span></div>)}</div> : <p>No updates yet. Check back soon.</p>}</>}
        {tab === 'results' && <><h3>Winners</h3><div className="list">{h.winners.map((w, i) => <motion.div className={'li static rank r' + i} key={w.award + w.team} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .1 }}><em>{['🥇', '🥈', '🥉', '⭐'][i] || '⭐'}</em><b>{w.team}</b><span>{w.project} · {w.award}</span></motion.div>)}</div></>}
      </motion.div></AnimatePresence></div>
      <aside className="sticky"><div className="reg"><small>Prize pool</small><b><Count to={h.prize} prefix="₹" /></b>
        {canJoin && left >= 0 && <><small>Registration closes in</small><Countdown to={h.deadline} /></>}
        {h.max > 0 && <><div className="bar"><motion.i initial={{ width: 0 }} animate={{ width: seatPct + '%' }} transition={{ duration: 1 }} /></div><p className={h.seatsLeft !== null && h.seatsLeft < h.max * .1 ? 'urgent' : ''}><Users size={15} /> {h.seatsLeft === 0 ? 'Full' : `${h.seatsLeft} of ${h.max} seats left`}</p></>}
        {!h.max && <p><Users size={15} /> {h.people} people so far</p>}
        {h.status === 'ended' ? <p className="mute2"><Clock size={15} /> This hackathon has ended.</p>
          : <Btn loading={busy} onClick={act} className={'btn wide' + (h.joined ? ' ghost' : '')} disabled={!h.joined && !canJoin}>{h.joined ? <><CheckCircle2 size={17} /> Registered · withdraw</> : !canJoin ? (left < 0 ? 'Registration closed' : 'Full') : 'Register now'}</Btn>}
        <div className="regtools"><button className="btn ghost" onClick={share}><Share2 size={15} /> Share</button><button className="btn ghost" onClick={cal}><CalendarPlus size={15} /> Add to calendar</button></div></div></aside></div></section>
    {related.length > 0 && <section className="sec"><Reveal><h2 className="h2 small">More hackathons</h2></Reveal><div className="cards">{related.map((x) => <HackCard key={x.id} h={x} />)}</div></section>}</>;
}

export function Challenges() {
  const tracks = ['All', ...new Set(CHALL.map((c) => c[1]))];
  const [t, setT] = useState('All'), [q, setQ] = useState('');
  const L = CHALL.filter((c) => (t === 'All' || c[1] === t) && `${c[0]} ${c[3]}`.toLowerCase().includes(q.toLowerCase()));
  const tone = { Easy: 'ok', Medium: 'mid', Hard: 'hard' };
  return <><PageHero tone="sun" kicker="Ten ideas to start from" title="Challenges" sub={`${CHALL.length} problem statements across ${tracks.length - 1} tracks. Pick one when you register.`} />
    <section className="sec"><div className="toolbar"><div className="chips">{tracks.map((x) => <button key={x} className={'chipbtn' + (t === x ? ' on' : '')} onClick={() => setT(x)}>{x}</button>)}</div>
      <label className="search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search challenges" aria-label="Search challenges" /></label></div>
      <motion.div className="cards sm" layout><AnimatePresence mode="popLayout">{L.map(([title, track, lvl, blurb], i) => <motion.div key={title} layout initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .9 }}>
        <Tilt className="chcard" whileHover={{ y: -6 }} style={{ '--c': ['#DFF4FF', '#FFE9A8', '#FFD0D0', '#B9E8FF', '#E6E0FF'][i % 5] }}><div className="chtop"><Pill t={track} /><span className={'lvl ' + tone[lvl]}>{lvl}</span></div><h3>{title}</h3><p>{blurb}</p><Link to="/hackathons" className="ul chgo">Find a hackathon →</Link></Tilt></motion.div>)}</AnimatePresence></motion.div>
      {!L.length && <Empty title="No challenges match" text="Try a different track or search." />}</section></>;
}

export function Prizes() {
  const P = [[Medal, 'Second place', 100000, '#B9E8FF', 220], [Trophy, 'First place', 200000, '#FFD166', 300], [Award, 'Third place', 50000, '#FFD0D0', 170]];
  return <><PageHero tone="peach" kicker="Win big" title="Prizes" sub="Cash, certificates and a special mention for the project judges loved." />
    <section className="sec"><div className="podium">{P.map(([I, l, n, c, hgt], i) => <motion.div key={l} className={'pz p' + i} style={{ background: c }} initial={{ y: 80, opacity: 0, height: 120 }} whileInView={{ y: 0, opacity: 1, height: hgt }} viewport={{ once: true }} transition={{ delay: i * .15, type: 'spring', stiffness: 90, damping: 16 }}>
      {i === 1 && <motion.span className="crown" animate={{ y: [0, -6, 0], rotate: [-6, 6, -6] }} transition={{ repeat: Infinity, duration: 3 }}><Crown size={30} /></motion.span>}<I size={36} /><span>{l}</span><strong><Count to={n} prefix="₹" /></strong></motion.div>)}</div>
      <Reveal className="poolbar"><span>Total prize money on offer</span><b><Count to={350000} prefix="₹" /></b></Reveal>
      <Reveal><h2 className="h2 small">Special awards</h2></Reveal>
      <div className="cards sm">{SPECIAL.map(([t, d, c], i) => <Reveal key={t} delay={i * .1}><Tilt className="chcard" style={{ '--c': c }}><Award /><h3>{t}</h3><p>{d}</p></Tilt></Reveal>)}</div>
      <Reveal><h2 className="h2 small">What everyone gets</h2></Reveal>
      <div className="perks">{PERKS.map(([t, d], i) => <Reveal key={t} delay={i * .08} className="perk"><CheckCircle2 /><div><h4>{t}</h4><p>{d}</p></div></Reveal>)}</div></section></>;
}

export function Schedule() {
  const days = ['All', 'Day 1', 'Day 2', 'Day 3'], [d, setD] = useState('All'), ref = useRef();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
  const L = SCHED.filter((x) => d === 'All' || x[0] === d);
  return <><PageHero tone="lilac" kicker="Same rhythm every time" title="Schedule" sub="Every hackathon runs over three days. Exact dates are on each hackathon's page." />
    <section className="sec"><Tabs id="sc-tabs" value={d} onChange={setD} tabs={days.map((x) => [x, x])} />
      <div className="tlwrap" ref={ref}><motion.i className="tlfill" style={{ scaleY: p }} /><ul className="tl big"><AnimatePresence mode="popLayout">{L.map(([day, time, what]) => <motion.li key={day + time} layout initial={{ x: -30, opacity: 0 }} whileInView={{ x: 0, opacity: 1 }} viewport={{ once: true }} exit={{ opacity: 0 }}><b>{day} · {time}</b><span>{what}</span></motion.li>)}</AnimatePresence></ul></div>
      <Link to="/hackathons" className="btn">See dates for a hackathon</Link></section></>;
}

const ROLES = [['Participants', 'Find events, form teams, submit work and collect certificates.', Users], ['Admins', 'Create hackathons, manage people, assign judges and announce winners.', Crown], ['Judges', 'Review projects, score five criteria and shape the leaderboard.', BadgeCheck]];
export function About() {
  const [open, setOpen] = useState(0);
  return <><PageHero kicker="Who we are" title="About Hackverse" sub="Run by the Entrepreneurship Cell at Geeta University." />
    <section className="sec"><div className="cols"><Reveal><p className="big">Hackverse started as a spreadsheet for tracking hackathon teams. It is now one place for students to find events, form teams and submit work, for organisers to run them, and for judges to score fairly.</p>
      <p>Every hackathon has three groups of people, and each gets their own space.</p></Reveal>
      <Reveal delay={.15} className="reg"><MapPin /><p>Geeta University, Panipat, Haryana</p></Reveal></div>
      <div className="cards sm">{ROLES.map(([t, d, I], i) => <Reveal key={t} delay={i * .1}><Tilt className="chcard" style={{ '--c': ['#DFF4FF', '#FFE9A8', '#FFD0D0'][i] }}><I size={30} /><h3>{t}</h3><p>{d}</p></Tilt></Reveal>)}</div>
      <Reveal><h2 className="h2 small">Questions</h2></Reveal>
      <div className="acc">{FAQ.map(([q, a], i) => <Reveal key={q} delay={i * .05}><button className="acc-q" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>{q}<motion.span animate={{ rotate: open === i ? 180 : 0 }}><ChevronDown /></motion.span></button>
        <AnimatePresence initial={false}>{open === i && <motion.p className="acc-a" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>{a}</motion.p>}</AnimatePresence></Reveal>)}</div></section></>;
}

export function Contact() {
  const notify = useNote(), [f, setF] = useState({ name: '', email: '', message: '' }), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await post('/contact', f); setSent(true); setF({ name: '', email: '', message: '' }); notify('Message sent. We reply within two days.'); } catch (er) { notify.error(er); } finally { setBusy(false); }
  };
  return <><PageHero tone="mint" kicker="Say hello" title="Contact us" sub="Questions about a hackathon or sponsoring one? Write to us." />
    <section className="sec"><div className="cols even"><div>
      <AnimatePresence mode="wait">{sent ? <motion.div key="ok" className="sentbox" initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }}>
        <svg viewBox="0 0 52 52" width="84"><motion.circle cx="26" cy="26" r="23" fill="none" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} /><motion.path d="M15 27l8 8 15-17" fill="none" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: .4 }} /></svg>
        <h3>Thanks for writing!</h3><p>We got your message and will reply within two days.</p><button className="btn ghost" onClick={() => setSent(false)}>Send another</button></motion.div>
        : <motion.form key="form" onSubmit={submit} exit={{ opacity: 0 }}><Field l="Name"><input required minLength={2} value={f.name} onChange={s('name')} /></Field><Field l="Email"><input required type="email" value={f.email} onChange={s('email')} /></Field>
          <Field l="Message" hint={`${f.message.length}/1500`}><textarea required minLength={5} maxLength={1500} rows="5" value={f.message} onChange={s('message')} /></Field><Btn loading={busy}><Send size={16} /> Send message</Btn></motion.form>}</AnimatePresence></div>
      <div className="infocards">{[[Mail, 'We reply fast', 'Usually within two days.'], [MapPin, 'Find us', 'E-Cell, Geeta University, Panipat, Haryana'], [Users, 'Sponsors welcome', 'Tell us what you have in mind.']].map(([I, t, d], i) => <Reveal key={t} delay={i * .1} className="infocard"><I /><div><h4>{t}</h4><p>{d}</p></div></Reveal>)}</div></div></section></>;
}

export function Verify() {
  const { code: initial } = useParams(), nav = useNavigate(), [code, setCode] = useState(initial || ''), [res, setRes] = useState(null), [busy, setBusy] = useState(false);
  const check = async (e, c = code) => {
    e?.preventDefault(); if (!c.trim()) return; setBusy(true);
    try { setRes({ ok: true, ...(await api(`/certificates/verify/${encodeURIComponent(c.trim())}`)) }); nav(`/verify/${c.trim().toUpperCase()}`, { replace: true }); } catch (er) { setRes({ ok: false, error: er.message }); } finally { setBusy(false); }
  };
  useEffect(() => { if (initial) check(null, initial); }, []);
  return <><PageHero tone="mint" kicker="Trust but verify" title="Verify certificate" sub="Enter the code printed on a Hackverse certificate." />
    <section className="sec narrow"><form className="inl" onSubmit={check}><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="HV-2026-0001" aria-label="Certificate code" /><Btn loading={busy}>Verify</Btn></form>
      <AnimatePresence mode="wait">{res && <motion.div key={res.ok ? res.name : 'bad'} className={'verdict ' + (res.ok ? 'good' : 'bad')} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        {res.ok ? <><BadgeCheck size={40} /><h3>Valid certificate</h3><p><b>{res.name}</b> received <b>{res.award === 'Participation' ? 'a participation certificate' : `${res.award} place`}</b> at <b>{res.hackathon}</b>.</p><small>Issued {fmtDate(res.issuedAt.slice(0, 10))} by {res.organiser}</small></>
          : <><XCircle size={40} /><h3>Not found</h3><p>{res.error}</p></>}</motion.div>}</AnimatePresence></section></>;
}

export const NotFound = () => <section className="nf"><i className="pb pb1" /><i className="pb pb2" /><i className="pb pb3" />
  <motion.h1 initial={{ scale: .5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120 }}>4<motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}>0</motion.span>4</motion.h1>
  <p>That page does not exist.</p><Link className="btn" to="/">Back home</Link></section>;
