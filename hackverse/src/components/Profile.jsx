import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Pencil, Save, KeyRound } from 'lucide-react';
import { useAuth, useNote } from '../context';
import { patch, post } from '../api';
import { Page, Field } from './ui';
import { Avatar, Ring, Btn } from './Kit';

const SUGGEST = ['React', 'Node', 'Python', 'Figma', 'SQL', 'Java', 'ML', 'UI design'];
const doneOf = (u) => [u.college, u.course, u.year, u.github, u.linkedin, u.portfolio, u.bio, (u.skills || []).length >= 3].filter(Boolean).length;

// Shared by the participant and judge profile pages.
export default function Profile({ role }) {
  const { user, setUser } = useAuth(), notify = useNote();
  const [ed, setEd] = useState(false), [d, setD] = useState(user), [sk, setSk] = useState(''), [busy, setBusy] = useState(false), [pw, setPw] = useState({ current: '', next: '' }), [pwBusy, setPwBusy] = useState(false);
  const fields = role === 'judge' ? [['expertise', 'Expertise'], ['college', 'Organisation']] : [['college', 'College'], ['course', 'Course'], ['year', 'Year'], ['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['portfolio', 'Portfolio']];
  const pct = Math.round(doneOf(ed ? d : user) / 8 * 100);
  const addSkill = (s) => { s = s.trim(); if (s && !d.skills.some((x) => x.toLowerCase() === s.toLowerCase()) && d.skills.length < 12) setD({ ...d, skills: [...d.skills, s] }); setSk(''); };
  const save = async () => {
    setBusy(true);
    try { const r = await patch('/auth/me', { name: d.name, bio: d.bio, skills: d.skills, ...Object.fromEntries(fields.map(([k]) => [k, d[k]])) }); setUser(r.user); setD(r.user); setEd(false); notify('Profile saved'); } catch (e) { notify.error(e); } finally { setBusy(false); }
  };
  const changePw = async (e) => { e.preventDefault(); setPwBusy(true); try { await post('/auth/password', pw); setPw({ current: '', next: '' }); notify('Password changed'); } catch (er) { notify.error(er); } finally { setPwBusy(false); } };
  const cur = ed ? d : user;
  return <Page title={role === 'judge' ? 'Profile' : 'My profile'} action={ed ? <><Btn loading={busy} onClick={save}><Save size={16} /> Save profile</Btn><button className="btn ghost" onClick={() => { setD(user); setEd(false); }}>Cancel</button></> : <button className="btn" onClick={() => { setD(user); setEd(true); }}><Pencil size={16} /> Edit profile</button>}>
    <div className="prof"><Avatar name={cur.name} size={84} /><div className="profinfo">{ed ? <Field l="Name"><input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></Field> : <h2>{user.name}</h2>}<p>{user.email}</p></div>
      <div className="profring"><Ring value={pct} size={92} stroke={9}><b>{pct}%</b></Ring><small>Profile complete</small></div></div>
    <div className="two">{fields.map(([k, l]) => <Field key={k} l={l}>{ed ? <input value={d[k] || ''} onChange={(e) => setD({ ...d, [k]: e.target.value })} /> : <p className="val">{user[k] || <span className="mute">Not added yet</span>}</p>}</Field>)}</div>
    <Field l="About me">{ed ? <textarea rows="3" maxLength={300} value={d.bio || ''} onChange={(e) => setD({ ...d, bio: e.target.value })} /> : <p className="val">{user.bio || <span className="mute">Not added yet</span>}</p>}</Field>
    <h3>Skills</h3><div className="pills"><AnimatePresence>{cur.skills.map((s) => <motion.span key={s} layout className="chip" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>{s}{ed && <button aria-label={'Remove ' + s} onClick={() => setD({ ...d, skills: d.skills.filter((x) => x !== s) })}><X size={12} /></button>}</motion.span>)}</AnimatePresence>{!cur.skills.length && <span className="mute">No skills yet.</span>}</div>
    {ed && <><form className="inl" onSubmit={(e) => { e.preventDefault(); addSkill(sk); }}><input placeholder="Add a skill and press Enter" value={sk} onChange={(e) => setSk(e.target.value)} /><button className="btn ghost"><Plus size={16} /> Add</button></form>
      <div className="pills sug">{SUGGEST.filter((s) => !d.skills.includes(s)).map((s) => <button key={s} className="chipbtn" onClick={() => addSkill(s)}>+ {s}</button>)}</div></>}
    <h3>Security</h3><form className="inl pwform" onSubmit={changePw}><input type="password" required placeholder="Current password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /><input type="password" required minLength={8} placeholder="New password (8+ characters)" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /><Btn loading={pwBusy} className="btn ghost"><KeyRound size={16} /> Change password</Btn></form>
  </Page>;
}
