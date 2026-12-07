import {useState} from 'react';import {useNavigate,useParams,Link} from 'react-router-dom';import {motion} from 'framer-motion';
import {useAuth,useHack,useNote} from '../context';import {Page,Stat,Stats,Pill,Table} from '../components/ui';import {Modal,Confetti} from '../components/Kit';import {money} from '../data';
import {Layers,Clock,CheckCircle2,Star} from 'lucide-react';
const CR=['Innovation','Technical implementation','UI and UX','Impact','Presentation'];

export function JDash(){const {subs,hacks}=useHack(),d=subs.filter(s=>s.score).length;
 return <Page title="Judge overview" sub="What is waiting for you."><Stats><Stat I={Layers} n={Math.min(3,hacks.length)} l="Assigned hackathons"/><Stat I={Clock} n={subs.length-d} l="Pending reviews"/><Stat I={CheckCircle2} n={d} l="Completed reviews"/><Stat I={Star} n={Math.round(subs.filter(s=>s.score).reduce((a,s)=>a+s.score,0)/Math.max(d,1))+'/50'} l="Average score"/></Stats>
  <Link className="btn" to="/judge/submissions">Start reviewing</Link></Page>}
export function JHacks(){const {hacks}=useHack();return <Page title="Assigned hackathons"><div className="cards sm">{hacks.slice(0,3).map(h=><div className="mini" key={h.id}><Pill t={h.status}/><h4>{h.name}</h4><p>{h.theme}</p><small>Prize pool {money(h.prize)}</small><Link className="btn ghost" to="/judge/submissions">View submissions</Link></div>)}</div></Page>}
export function JSubs(){const {subs}=useHack(),nav=useNavigate(),[v,setV]=useState(null);
 return <Page title="Submissions"><div className="cards sm">{subs.map(s=><div className="mini" key={s.id}><Pill t={s.status}/><h4>{s.project}</h4><p>{s.team} · {s.hack}</p><div className="qa">
  <button className="btn ghost" onClick={()=>setV(s)}>View project</button><a className="btn ghost" href="https://github.com" target="_blank" rel="noreferrer">Open GitHub</a><a className="btn ghost" href="https://example.com" target="_blank" rel="noreferrer">Open demo</a>
  <button className="btn" onClick={()=>nav('/judge/evaluation/'+s.id)}>{s.score?'Re-score':'Start evaluation'}</button></div></div>)}</div>
  <Modal open={!!v} onClose={()=>setV(null)}>{v&&<><h3>{v.project}</h3><p><b>Team:</b> {v.team}</p><p><b>Problem:</b> People lose hours to a task that should take minutes.</p><p><b>Solution:</b> A small web app with a clear flow, built in two days, with a working demo.</p><p><b>Presentation:</b> 10 slides, 5 minute pitch.</p></>}</Modal></Page>}
export function JEval(){const {id}=useParams(),{subs,evaluate}=useHack(),notify=useNote(),nav=useNavigate(),s=subs.find(x=>x.id===id),[v,setV]=useState([5,5,5,5,5]),[fb,setFb]=useState(''),[ok,setOk]=useState(false);
 if(!id)return <Page title="Evaluation" sub="Choose a project to score."><div className="list">{subs.filter(x=>!x.score).map(x=><Link className="li" to={'/judge/evaluation/'+x.id} key={x.id}><b>{x.project}</b><span>{x.team}</span></Link>)}</div></Page>;
 if(!s)return <Page title="Project not found"/>;const tot=v.reduce((a,b)=>a+b,0);
 return <Page title={s.project} sub={`${s.team} · ${s.hack}`}>{CR.map((c,i)=><label className="fld" key={c}><span>{c}: <b>{v[i]}</b>/10</span><input type="range" min="0" max="10" value={v[i]} onChange={e=>setV(v.map((x,j)=>j===i?+e.target.value:x))}/></label>)}
  <label className="fld"><span>Feedback for the team</span><textarea rows="3" value={fb} onChange={e=>setFb(e.target.value)}/></label><h2 className="tot">Total {tot}/50</h2>
  <button className="btn" onClick={()=>{evaluate(s.id,tot,fb);notify('Evaluation submitted');setOk(true);setTimeout(()=>nav('/judge/leaderboard'),1800)}}>Submit evaluation</button>
  {ok&&<motion.div className="reveal" initial={{opacity:0}} animate={{opacity:1}}><Confetti/><motion.h2 initial={{scale:.5}} animate={{scale:1}}>Scored {tot}/50</motion.h2><p>Taking you to the leaderboard…</p></motion.div>}</Page>}
export function JBoard(){const {subs}=useHack(),L=[...subs].filter(s=>s.score).sort((a,b)=>b.score-a.score);
 return <Page title="Leaderboard"><div className="list">{L.map((s,i)=><motion.div layout transition={{type:'spring',stiffness:300,damping:30}} className={'li rank r'+i} key={s.id}><em>{String(i+1).padStart(2,'0')}</em><b>{s.team}</b><span>{s.project}</span><strong>{s.score}/50</strong></motion.div>)}</div></Page>}
export function JResults(){const {subs}=useHack(),L=[...subs].filter(s=>s.score).sort((a,b)=>b.score-a.score).slice(0,3);
 return <Page title="Results" sub="Top three by your scores. The admin publishes the final announcement."><Table cols={['Place','Team','Project','Score']} rows={L.map((s,i)=>[['First','Second','Third'][i],<b>{s.team}</b>,s.project,s.score+'/50'])}/></Page>}
export function JProfile(){const {user}=useAuth();return <Page title="Profile"><div className="prof"><div className="avatar">{user.name[0]}</div><div><h2>{user.name}</h2><p>{user.email}</p><p>Expertise: AI and data</p></div></div></Page>}
