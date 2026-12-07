import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { api, post, del, token } from './api';
import { Modal } from './components/Kit';

const Auth = createContext(), Hack = createContext(), Note = createContext(), Ask = createContext();
export const useAuth = () => useContext(Auth), useHack = () => useContext(Hack), useNote = () => useContext(Note), useConfirm = () => useContext(Ask);

const ICON = { ok: CheckCircle2, error: AlertCircle, info: Info };

export function Providers({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!token.get());
  const [config, setConfig] = useState({ demo: false, staffSignup: false, offline: false });
  const [counters, setCounters] = useState({});
  const [toasts, setToasts] = useState([]);
  const [hacks, setHacks] = useState([]);
  const [hacksLoading, setHacksLoading] = useState(true);
  const [dialog, setDialog] = useState(null);

  const notify = useMemo(() => {
    const f = (m, kind = 'ok') => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t.slice(-3), { id, m, kind }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 5200 : 3400);
    };
    f.error = (e) => f(e?.message || 'Something went wrong.', 'error');
    return f;
  }, []);

  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...(typeof opts === 'string' ? { text: opts } : opts), resolve })), []);
  const answer = (v) => { dialog?.resolve(v); setDialog(null); };

  const refreshCounters = useCallback(() => { if (token.get()) api('/counters').then(setCounters).catch(() => {}); }, []);
  const loadHacks = useCallback(() => api('/hackathons').then((d) => setHacks(d.hackathons)).catch(() => {}).finally(() => setHacksLoading(false)), []);

  useEffect(() => { api('/health').then((h) => setConfig({ demo: h.demo, staffSignup: h.staffSignup, offline: false })).catch(() => setConfig((c) => ({ ...c, offline: true }))); }, []);
  useEffect(() => {
    if (!token.get()) return;
    api('/auth/me').then((d) => setUser(d.user)).catch((e) => { if (e.status === 401 || e.status === 403) token.clear(); }).finally(() => setBooting(false));
  }, []);
  useEffect(() => { loadHacks(); }, [user?.id, loadHacks]);
  useEffect(() => {
    const out = () => { token.clear(); setUser(null); setCounters({}); notify('Your session ended. Please log in again.', 'info'); };
    window.addEventListener('hv:unauthorized', out);
    return () => window.removeEventListener('hv:unauthorized', out);
  }, [notify]);
  useEffect(() => {
    if (!user) return undefined;
    refreshCounters();
    const t = setInterval(() => { if (document.visibilityState === 'visible') refreshCounters(); }, 30000);
    return () => clearInterval(t);
  }, [user?.id, refreshCounters]);

  const start = (d) => { token.set(d.token); setUser(d.user); return d.user; };
  const auth = useMemo(() => ({
    user, booting, config, counters, refreshCounters, setUser,
    login: async (email, password) => start(await post('/auth/login', { email, password })),
    register: async (form) => start(await post('/auth/register', form)),
    demo: async (role) => start(await post('/auth/demo', { role })),
    logout: () => { token.clear(); setUser(null); setCounters({}); },
  }), [user, booting, config, counters, refreshCounters]);

  const hackCtx = useMemo(() => ({
    hacks, hacksLoading, reloadHacks: loadHacks,
    registerFor: async (id) => { const d = await post(`/hackathons/${id}/register`); setHacks((l) => l.map((h) => (h.id === id ? d.hackathon : h))); refreshCounters(); return d.hackathon; },
    withdraw: async (id) => { const d = await del(`/hackathons/${id}/register`); setHacks((l) => l.map((h) => (h.id === id ? d.hackathon : h))); return d.hackathon; },
  }), [hacks, hacksLoading, loadHacks, refreshCounters]);

  return <Auth.Provider value={auth}><Hack.Provider value={hackCtx}><Note.Provider value={notify}><Ask.Provider value={confirm}>
    {children}
    <div className="toasts" role="status" aria-live="polite"><AnimatePresence>{toasts.map((t) => { const I = ICON[t.kind]; return (
      <motion.div key={t.id} layout className={`toast ${t.kind}`} initial={{ opacity: 0, x: 60, scale: .9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 60 }}>
        <I size={18} /><span>{t.m}</span></motion.div>); })}</AnimatePresence></div>
    <Modal open={!!dialog} onClose={() => answer(false)} title={dialog?.title || 'Are you sure?'} hideClose>
      <p>{dialog?.text}</p>
      <div className="qa"><button className={'btn' + (dialog?.danger ? ' danger' : '')} onClick={() => answer(true)} autoFocus>{dialog?.yes || 'Yes, continue'}</button><button className="btn ghost" onClick={() => answer(false)}>Cancel</button></div>
    </Modal>
  </Ask.Provider></Note.Provider></Hack.Provider></Auth.Provider>;
}
