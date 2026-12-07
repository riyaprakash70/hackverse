import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, User, ShieldCheck, Gavel, Rocket, Users, Trophy, Zap } from 'lucide-react';
import { useAuth, useNote } from '../context';
import { Btn } from '../components/Kit';
import { Field } from '../components/ui';

const QUOTES = [[Rocket, 'Find a hackathon and register in one click.'], [Users, 'Form a team and invite your friends.'], [Zap, 'Ship your idea and submit the demo.'], [Trophy, 'Get scored by real judges and win.']];
function Art() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % QUOTES.length), 3200); return () => clearInterval(t); }, []);
  const [Ic, text] = QUOTES[i];
  return <aside className="authart"><i className="pb pb1" /><i className="pb pb2" /><i className="pb pb3" /><Link to="/" className="logo">Hackverse<sup>®</sup></Link>
    <AnimatePresence mode="wait"><motion.div key={i} className="aq" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }}><Ic size={40} /><p>{text}</p></motion.div></AnimatePresence>
    <div className="dots">{QUOTES.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div></aside>;
}
const Pass = ({ value, onChange, label = 'Password', autoComplete }) => {
  const [show, setShow] = useState(false);
  return <Field l={label}><div className="passwrap"><input required type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} /><button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></Field>;
};
const ROLES = [['participant', 'Participant', User], ['judge', 'Judge', Gavel], ['admin', 'Admin', ShieldCheck]];

export function Login() {
  const { login, demo, config } = useAuth(), nav = useNavigate(), loc = useLocation(), notify = useNote();
  const [e, setE] = useState(''), [p, setP] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const done = (u) => nav(loc.state?.from && u.role === 'participant' ? loc.state.from : `/${u.role}/dashboard`, { replace: true });
  const go = async (ev) => { ev.preventDefault(); setBusy(true); setErr(''); try { done(await login(e, p)); } catch (x) { setErr(x.message); notify.error(x); } finally { setBusy(false); } };
  const quick = async (r) => { try { done(await demo(r)); } catch (x) { notify.error(x); } };
  return <section className="authwrap"><Art /><div className="authform"><motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
    <h1 className="ptitle">Welcome back</h1><p className="sub">Log in to your Hackverse space.</p>
    <form onSubmit={go}><Field l="Email"><input required type="email" autoComplete="email" value={e} onChange={(x) => setE(x.target.value)} /></Field><Pass value={p} onChange={(x) => setP(x.target.value)} autoComplete="current-password" />
      <AnimatePresence>{err && <motion.p className="formerr" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>{err}</motion.p>}</AnimatePresence>
      <Btn loading={busy} className="btn wide">Log in</Btn></form>
    <p className="switch">New here? <Link className="ul" to="/register">Create an account</Link></p>
    {config.demo && <div className="demo"><p>Just looking around? Jump in with a demo role:</p><div className="demogrid">{ROLES.map(([r, l, I]) => <button key={r} className="demobtn" onClick={() => quick(r)}><I size={22} /><b>{l}</b></button>)}</div>
      <p className="hint">Or type: participant@hackverse.com / password123, admin@hackverse.com / admin123, judge@hackverse.com / judge123</p></div>}
    {config.offline && <p className="formerr">The server is not responding. Start it with <code>npm run dev</code>.</p>}</motion.div></div></section>;
}

const strength = (p) => { let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return Math.min(4, s); };
export function Register() {
  const { register, config } = useAuth(), nav = useNavigate(), notify = useNote();
  const [f, setF] = useState({ role: 'participant', name: '', email: '', password: '', college: '', course: '', year: '', staffCode: '' }), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value }), st = strength(f.password);
  const go = async (ev) => { ev.preventDefault(); setBusy(true); setErr(''); try { const u = await register(f); notify(`Welcome, ${u.name.split(' ')[0]}!`); nav(`/${u.role}/dashboard`, { replace: true }); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  return <section className="authwrap"><Art /><div className="authform"><motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
    <h1 className="ptitle">Create your account</h1><p className="sub">It takes a minute and it is free.</p>
    <form onSubmit={go}>
      {config.staffSignup && <div className="rolepick" role="radiogroup" aria-label="I am joining as">{ROLES.map(([r, l, I]) => <button type="button" key={r} role="radio" aria-checked={f.role === r} className={f.role === r ? 'on' : ''} onClick={() => setF({ ...f, role: r })}><I size={20} />{l}</button>)}</div>}
      <div className="two"><Field l="Name"><input required minLength={2} value={f.name} onChange={s('name')} autoComplete="name" /></Field><Field l="Email"><input required type="email" value={f.email} onChange={s('email')} autoComplete="email" /></Field></div>
      <Pass value={f.password} onChange={s('password')} autoComplete="new-password" />
      <div className="meter" aria-live="polite"><div>{[0, 1, 2, 3].map((i) => <motion.i key={i} animate={{ opacity: i < st ? 1 : .15, scaleY: i < st ? 1 : .6 }} className={'s' + st} />)}</div><small>{f.password ? ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][st] : 'Use at least 8 characters'}</small></div>
      <div className="two"><Field l="College"><input value={f.college} onChange={s('college')} /></Field><Field l="Course"><input value={f.course} onChange={s('course')} /></Field></div>
      <Field l="Year"><input value={f.year} onChange={s('year')} placeholder="e.g. 3rd year" /></Field>
      <AnimatePresence>{f.role !== 'participant' && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
        <Field l="Staff invite code" hint="Admin and judge accounts need a code from the organisers."><input required value={f.staffCode} onChange={s('staffCode')} /></Field></motion.div>}</AnimatePresence>
      <AnimatePresence>{err && <motion.p className="formerr" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>{err}</motion.p>}</AnimatePresence>
      <Btn loading={busy} className="btn wide">Create account</Btn></form>
    <p className="switch">Already have an account? <Link className="ul" to="/login">Log in</Link></p></motion.div></div></section>;
}
