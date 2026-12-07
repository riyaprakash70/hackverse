import { useRef, useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useInView, animate } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Cpu, Landmark, Link2, HeartPulse, Leaf, GraduationCap, Building2, GitBranch, ArrowUpRight, Check, Inbox } from 'lucide-react';
import { money, hash, hue, initials, daysUntil, parseDay, fmtShort } from '../utils';

// Cursor: dot that grows on interactive things and shows a word when data-cursor is set.
export function Cursor() {
  const x = useMotionValue(-50), y = useMotionValue(-50), sx = useSpring(x, { damping: 25, stiffness: 300 }), sy = useSpring(y, { damping: 25, stiffness: 300 });
  const [s, setS] = useState({ big: false, label: '' });
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(hover:none)').matches;
  useEffect(() => {
    if (touch) return undefined;
    const mv = (e) => { x.set(e.clientX); y.set(e.clientY); const t = e.target.closest?.('[data-cursor],a,button'); setS({ big: !!t, label: t?.dataset?.cursor || '' }); };
    addEventListener('mousemove', mv); return () => removeEventListener('mousemove', mv);
  }, []);
  if (touch) return null;
  return <motion.div className="cursor" style={{ x: sx, y: sy }} animate={{ width: s.label ? 84 : s.big ? 44 : 12, height: s.label ? 84 : s.big ? 44 : 12 }}>{s.label}</motion.div>;
}

// Button that leans toward the pointer.
const MLink = motion(Link);
export function Magnetic({ to, onClick, children, className = 'btn', type, disabled }) {
  const r = useRef(), x = useMotionValue(0), y = useMotionValue(0), sx = useSpring(x, { stiffness: 200, damping: 15 }), sy = useSpring(y, { stiffness: 200, damping: 15 });
  const mv = (e) => { const b = r.current.getBoundingClientRect(); x.set((e.clientX - b.left - b.width / 2) * .3); y.set((e.clientY - b.top - b.height / 2) * .3); };
  const M = to ? MLink : motion.button;
  return <M ref={r} className={className} onMouseMove={mv} onMouseLeave={() => { x.set(0); y.set(0); }} to={to} onClick={onClick} type={type} disabled={disabled} style={{ x: sx, y: sy }}>{children}</M>;
}

// Letters rise one by one. Words stay together so long titles wrap cleanly on phones.
export function Letters({ text, className, delay = 0 }) {
  let n = 0;
  return <span className={className} aria-label={text}>{text.split(' ').map((w, wi) => <span key={wi}>{wi > 0 && ' '}<span className="word" aria-hidden>{[...w].map((c, i) => {
    const k = n++;
    return <span key={i} className="mask"><motion.span className="ch" initial={{ y: k % 2 ? '125%' : '95%', rotate: k % 3 ? 4 : -6 }} animate={{ y: 0, rotate: 0 }} transition={{ delay: delay + k * .04, duration: .9, ease: [.2, .8, .2, 1] }}>{c}</motion.span></span>;
  })}</span></span>)}</span>;
}

// Counts up when scrolled into view and again whenever `to` changes.
export function Count({ to, prefix = '', suffix = '', decimals = 0, duration = 1.4 }) {
  const r = useRef(), v = useInView(r, { once: true }), [n, setN] = useState(0), from = useRef(0);
  useEffect(() => {
    if (!v) return undefined;
    const c = animate(from.current, to, { duration, ease: 'easeOut', onUpdate: (x) => { from.current = x; setN(x); } });
    return () => c.stop();
  }, [v, to]);
  return <span ref={r}>{prefix}{decimals ? n.toFixed(decimals) : Math.round(n).toLocaleString('en-IN')}{suffix}</span>;
}

// Dialog. Keeps its last content while fading out so closing never flashes an empty box.
export function Modal({ open, onClose, title, wide, hideClose, children }) {
  const last = useRef(null);
  if (open) last.current = { title, children };
  const c = open ? { title, children } : last.current;
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);
  return <AnimatePresence>{open && c && <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
    <motion.div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={typeof c.title === 'string' ? c.title : undefined}
      initial={{ scale: .92, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: .95, y: 10, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }} onClick={(e) => e.stopPropagation()}>
      {c.title && <h3 className="mtitle">{c.title}</h3>}{c.children}{!hideClose && <button className="btn ghost" onClick={onClose}>Close</button>}
    </motion.div></motion.div>}</AnimatePresence>;
}

export function Confetti() {
  const bits = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ left: Math.random() * 100 + '%', c: ['#FF6B6B', '#FFD166', '#6DD5FA', '#F8FAFC'][i % 4], d: 2.5 + Math.random() * 2, w: Math.random() * .8 })), []);
  return <div aria-hidden className="confetti">{bits.map((b, i) => <motion.i key={i} style={{ left: b.left, background: b.c }} initial={{ y: -20, rotate: 0 }} animate={{ y: '110vh', rotate: 720 }} transition={{ duration: b.d, delay: b.w, ease: 'easeIn' }} />)}</div>;
}

export const Pill = ({ t }) => <span className={'pill ' + String(t).toLowerCase().replace(/\s/g, '-')}>{t}</span>;
export const Btn = ({ loading, children, className = 'btn', ...p }) => <button {...p} className={className} disabled={loading || p.disabled}>{loading && <span className="spin" />}{children}</button>;
export const Spinner = () => <span className="spin dark" role="status" aria-label="Loading" />;

// Fades and slides up when it enters the screen.
export const Reveal = ({ children, delay = 0, y = 30, className, ...p }) =>
  <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: .6, delay, ease: [.2, .8, .2, 1] }} {...p}>{children}</motion.div>;

// Card that tilts toward the pointer.
export function Tilt({ children, className, max = 7, ...p }) {
  const r = useRef(), x = useMotionValue(0), y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-.5, .5], [max, -max]), { stiffness: 200, damping: 18 }), ry = useSpring(useTransform(x, [-.5, .5], [-max, max]), { stiffness: 200, damping: 18 });
  const mv = (e) => { const b = r.current.getBoundingClientRect(); x.set((e.clientX - b.left) / b.width - .5); y.set((e.clientY - b.top) / b.height - .5); };
  return <motion.div ref={r} className={className} style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }} onMouseMove={mv} onMouseLeave={() => { x.set(0); y.set(0); }} {...p}>{children}</motion.div>;
}

export const Skel = ({ h = 16, w = '100%', r = 10, style }) => <i className="skel" style={{ height: h, width: w, borderRadius: r, ...style }} />;
export const CardsSkeleton = ({ n = 6, h = 330 }) => <div className="cards">{Array.from({ length: n }, (_, i) => <Skel key={i} h={h} r={26} />)}</div>;
export const ListSkeleton = ({ n = 5, h = 64 }) => <div className="list">{Array.from({ length: n }, (_, i) => <Skel key={i} h={h} r={16} />)}</div>;
export const StatsSkeleton = ({ n = 6 }) => <div className="statrow">{Array.from({ length: n }, (_, i) => <Skel key={i} h={118} r={20} />)}</div>;

export function Empty({ icon: I = Inbox, title, text, action }) {
  return <motion.div className="empty" initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }}>
    <motion.span animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}><I size={34} /></motion.span>
    <h3>{title}</h3>{text && <p>{text}</p>}{action}</motion.div>;
}

export const ErrorBox = ({ error, retry }) => error ? <div className="errbox" role="alert"><b>Could not load this.</b> {error.message} {retry && <button className="btn ghost" onClick={retry}>Try again</button>}</div> : null;

export function Tabs({ tabs, value, onChange, id = 'tabs' }) {
  return <div className="tabs2" role="tablist">{tabs.map(([k, label, count]) => <button key={k} role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>
    {value === k && <motion.i layoutId={id} className="tpill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}<span>{label}{count != null && <em>{count}</em>}</span></button>)}</div>;
}

// Coloured banner at the top of public pages, with floating shapes and rising letters.
export function PageHero({ kicker, title, sub, tone = 'ice', children }) {
  return <header className="phero" data-tone={tone}><i className="pb pb1" /><i className="pb pb2" /><i className="pb pb3" />
    <div className="phero-in">{kicker && <motion.span className="kick" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>{kicker}</motion.span>}
      <h1><Letters text={title} delay={.05} /></h1>
      {sub && <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .55 }}>{sub}</motion.p>}{children}</div></header>;
}

export function Ring({ value = 0, max = 100, size = 120, stroke = 10, children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, max ? value / max : 0));
  return <div className="ring" style={{ width: size, height: size }}><svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
    <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="rt" />
    <motion.circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="rp" strokeDasharray={c} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - p) }} transition={{ duration: 1.1, ease: 'easeOut' }} /></svg>
    <div className="ring-in">{children}</div></div>;
}

export const Avatar = ({ name = '?', size = 38 }) => <span className="avatar2" style={{ width: size, height: size, fontSize: size * .38, background: `linear-gradient(135deg,hsl(${hue(name)} 80% 78%),hsl(${(hue(name) + 50) % 360} 80% 68%))` }} title={name}>{initials(name)}</span>;

export function Countdown({ to }) {
  const end = useMemo(() => { const d = parseDay(to); d.setHours(23, 59, 59, 999); return d.getTime(); }, [to]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((end - now) / 1000));
  const parts = [['days', Math.floor(s / 86400)], ['hrs', Math.floor((s % 86400) / 3600)], ['min', Math.floor((s % 3600) / 60)], ['sec', s % 60]];
  return <div className="cd" role="timer" aria-label="Time left">{parts.map(([l, v]) => <div key={l}><span className="cdn"><AnimatePresence mode="popLayout" initial={false}>
    <motion.b key={v} initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} transition={{ duration: .25 }}>{String(v).padStart(2, '0')}</motion.b></AnimatePresence></span><small>{l}</small></div>)}</div>;
}

const ICONS = [Cpu, Landmark, Link2, HeartPulse, Leaf, GraduationCap, Building2, GitBranch];
// Hackathon card: coloured header with icon, seat bar, prize and a corner arrow.
export function HackCard({ h }) {
  const Ic = ICONS[hash(h.id) % 8], c = ['#6DD5FA', '#FFD166', '#FF9B9B', '#B9E8FF'][hash(h.id) % 4];
  const left = daysUntil(h.deadline), open = h.status !== 'ended';
  const pct = h.max ? Math.min(100, Math.round(h.people / h.max * 100)) : Math.min(100, Math.round(h.people / (h.people + 40) * 100));
  return <motion.div whileHover={{ y: -10, rotate: hash(h.id) % 2 ? .8 : -.8 }} transition={{ type: 'spring', stiffness: 250, damping: 18 }}>
    <Link to={`/hackathons/${h.id}`} className="hcard" style={{ '--c': c }} data-cursor="View">
      <div className="hc-top"><Ic size={44} strokeWidth={1.5} /><div className="hc-tags">{h.joined && <span className="joined"><Check size={13} /> Joined</span>}<Pill t={h.status} /></div></div>
      <div className="hc-body"><h3>{h.name}</h3><p>{h.theme} · {h.org}</p>
        <div className="bar"><motion.i initial={{ width: 0 }} whileInView={{ width: pct + '%' }} viewport={{ once: true }} transition={{ duration: .9 }} /></div>
        <small>{h.people} joined{h.max ? ` of ${h.max}` : ''} · {open ? (left < 0 ? 'registration closed' : left === 0 ? 'closes today' : `closes in ${left} day${left > 1 ? 's' : ''} (${fmtShort(h.deadline)})`) : 'ended'}</small>
        <div className="hc-foot"><div><small>Prize pool</small><b>{money(h.prize)}</b></div><span className="go"><ArrowUpRight /></span></div></div></Link></motion.div>;
}
