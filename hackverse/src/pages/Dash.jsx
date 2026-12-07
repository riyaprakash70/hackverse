import { useState, useEffect, useMemo, useRef } from 'react';
import { NavLink, Outlet, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, User, CalendarCheck, Users, Send, Award, Bell, LogOut, Layers, PlusCircle, Gavel, Megaphone, BarChart3, Trophy, ClipboardCheck, ListOrdered, Menu, Home, Inbox, Sun, Moon, Search, CornerDownLeft } from 'lucide-react';
import { useAuth } from '../context';
import { Avatar, Spinner } from '../components/Kit';

export const NAV = {
  participant: [['dashboard', 'Dashboard', LayoutDashboard], ['profile', 'My profile', User], ['hackathons', 'My hackathons', CalendarCheck], ['teams', 'My teams', Users], ['submissions', 'Submissions', Send], ['certificates', 'Certificates', Award], ['notifications', 'Notifications', Bell]],
  admin: [['dashboard', 'Dashboard', LayoutDashboard], ['hackathons', 'Hackathons', Layers], ['create', 'Create hackathon', PlusCircle], ['participants', 'Participants', Users], ['teams', 'Teams', Users], ['submissions', 'Submissions', Send], ['judges', 'Judges', Gavel], ['announcements', 'Announcements', Megaphone], ['results', 'Results', Trophy], ['analytics', 'Analytics', BarChart3], ['messages', 'Messages', Inbox]],
  judge: [['dashboard', 'Dashboard', LayoutDashboard], ['hackathons', 'Assigned hackathons', Layers], ['submissions', 'Submissions', Send], ['evaluation', 'Evaluation', ClipboardCheck], ['leaderboard', 'Leaderboard', ListOrdered], ['results', 'Results', Trophy], ['profile', 'Profile', User]],
};
const TITLE = { participant: 'Participant space', admin: 'Admin control room', judge: 'Judge desk' };
const BADGE = { participant: { notifications: 'notifications' }, admin: { messages: 'messages' }, judge: { evaluation: 'pending' } };

// Ctrl/Cmd + K: jump to any page by typing.
function Palette({ open, onClose, items }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0), nav = useNavigate(), ref = useRef();
  const list = useMemo(() => items.filter((x) => x.label.toLowerCase().includes(q.toLowerCase())), [items, q]);
  useEffect(() => { if (open) { setQ(''); setI(0); setTimeout(() => ref.current?.focus(), 30); } }, [open]);
  useEffect(() => setI(0), [q]);
  const run = (x) => { onClose(); x.run ? x.run() : nav(x.to); };
  const key = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((n) => Math.min(list.length - 1, n + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setI((n) => Math.max(0, n - 1)); }
    if (e.key === 'Enter' && list[i]) run(list[i]);
  };
  return <AnimatePresence>{open && <motion.div className="scrim top" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
    <motion.div className="palette" role="dialog" aria-label="Quick navigation" initial={{ y: -20, scale: .96, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -10, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
      <label><Search size={18} /><input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Go to a page or run an action…" aria-label="Quick navigation" /></label>
      <ul>{list.map((x, n) => { const I = x.icon; return <li key={x.label}><button className={n === i ? 'on' : ''} onMouseEnter={() => setI(n)} onClick={() => run(x)}><I size={17} />{x.label}{n === i && <CornerDownLeft size={14} className="ret" />}</button></li>; })}{!list.length && <li className="none">Nothing matches “{q}”.</li>}</ul>
    </motion.div></motion.div>}</AnimatePresence>;
}

// Route guard + sidebar shell. Each role gets its own colour theme via data-role.
export default function Shell({ role }) {
  const { user, booting, logout, counters } = useAuth(), loc = useLocation();
  const [o, setO] = useState(false), [pal, setPal] = useState(false);
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('hv_theme') || 'light'; } catch { return 'light'; } });
  useEffect(() => { try { localStorage.setItem('hv_theme', theme); } catch { /* private mode */ } }, [theme]);
  useEffect(() => { const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((p) => !p); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  useEffect(() => setO(false), [loc.pathname]);
  if (booting) return <div className="bootscreen"><Spinner /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (user.role !== role) return <Navigate to={`/${user.role}/dashboard`} replace />;
  const cur = NAV[role].find(([p]) => loc.pathname.startsWith(`/${role}/${p}`)), bellKey = Object.values(BADGE[role])[0], bellTo = `/${role}/${Object.keys(BADGE[role])[0]}`;
  const items = [...NAV[role].map(([p, l, I]) => ({ label: l, icon: I, to: `/${role}/${p}` })), { label: 'Public site', icon: Home, to: '/' }, { label: 'Browse hackathons', icon: Layers, to: '/hackathons' },
    { label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode', icon: theme === 'dark' ? Sun : Moon, run: () => setTheme(theme === 'dark' ? 'light' : 'dark') }, { label: 'Log out', icon: LogOut, run: logout }];
  return <div className="shell" data-role={role} data-theme={theme}>
    <motion.aside initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className={o ? 'open' : ''}>
      <Link to="/" className="logo">Hackverse<sup>®</sup></Link><small className="rolebadge">{TITLE[role]}</small>
      <nav>{NAV[role].map(([p, l, I]) => { const n = counters[BADGE[role][p]]; return <NavLink key={p} to={`/${role}/${p}`}>{({ isActive }) => <>{isActive && <motion.i layoutId={`ind-${role}`} className="ind" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}<I size={18} /><span>{l}</span>{n > 0 && <b className="badge">{n}</b>}</>}</NavLink>; })}</nav>
      <Link to="/" className="out"><Home size={18} />Public site</Link><button className="out" onClick={logout}><LogOut size={18} />Log out</button></motion.aside>
    {o && <div className="shade" onClick={() => setO(false)} />}
    <div className="main"><header className="top"><button className="burger show" aria-label="Menu" onClick={() => setO(!o)}><Menu /></button>
      <span className="crumb">{cur ? cur[1] : ''}</span>
      <button className="kbd" onClick={() => setPal(true)} aria-label="Open quick navigation"><Search size={15} /> Quick jump <kbd>Ctrl K</kbd></button>
      <button className="iconbtn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle dark mode"><AnimatePresence mode="wait" initial={false}><motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: .18 }}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</motion.span></AnimatePresence></button>
      <Link to={bellTo} className="iconbtn" aria-label="Alerts"><Bell size={19} />{counters[bellKey] > 0 && <motion.b key={counters[bellKey]} className="badge dot2" initial={{ scale: 0 }} animate={{ scale: 1 }}>{counters[bellKey]}</motion.b>}</Link>
      <span className="who"><span>Signed in as <b>{user.name}</b></span></span><Avatar name={user.name} size={38} /></header>
      <main><Outlet /></main></div>
    <Palette open={pal} onClose={() => setPal(false)} items={items} />
  </div>;
}
