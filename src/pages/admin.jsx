import {useState} from 'react';import {useNavigate} from 'react-router-dom';import {motion,AnimatePresence} from 'framer-motion';
import {useHack,useNote,useStored} from '../context';import {Page,Stat,Stats,Table,Pill,Bars} from '../components/ui';import {Modal,Confetti} from '../components/Kit';import {PEOPLE,TEAMS,JUDGES,money} from '../data';
import {Layers,Zap,Users,Send,Gavel,UsersRound} from 'lucide-react';
const D=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

export function ADash(){const {hacks,subs}=useHack();
 return <Page title="Admin overview" sub="Everything across all hackathons."><Stats><Stat I={Layers} n={hacks.length} l="Total hackathons"/><Stat I={Zap} n={hacks.filter(h=>h.status==='open').length} l="Active now"/><Stat I={Users} n={PEOPLE.length*80} l="Participants"/><Stat I={UsersRound} n={TEAMS.length*160} l="Teams"/><Stat I={Send} n={subs.length} l="Submissions"/><Stat I={Gavel} n={JUDGES.length} l="Judges"/></Stats>
  <div className="two"><Bars title="Registrations this week" data={[30,45,38,70,62,90,84]} labels={D}/><Bars title="Submissions this week" data={[4,9,6,14,20,31,25]} labels={D}/></div></Page>}
export function AHacks(){const {hacks}=useHack(),[x,setX]=useStored('hv_hidden',[]);
 return <Page title="Hackathons"><Table cols={['Name','Theme','Status','Dates','Prize','']} rows={hacks.filter(h=>!x.includes(h.id)).map(h=>[<b>{h.name}</b>,h.theme,<Pill t={h.status}/>,`${h.start} to ${h.end}`,money(h.prize),<button className="btn ghost" onClick={()=>setX([...x,h.id])}>Delete</button>])}/></Page>}
export function ACreate(){const {createHack}=useHack(),notify=useNote(),nav=useNavigate(),[f,s]=useState({prize:0});const set=k=>e=>s({...f,[k]:e.target.value});
 const F=[['Name','name'],['Theme','theme'],['Banner image URL','banner'],['Start date','start','date'],['End date','end','date'],['Registration deadline','deadline','date'],['Prize pool in ₹','prize','number'],['Maximum participants','max','number']];
 return <Page title="Create hackathon"><form onSubmit={e=>{e.preventDefault();createHack({...f,prize:+f.prize});notify('Hackathon created');nav('/admin/hackathons')}}><div className="two">
  {F.map(([l,k,t])=><label className="fld" key={k}><span>{l}</span><input required={k!=='banner'} type={t||'text'} onChange={set(k)}/></label>)}</div>
  {['Description','Rules','Eligibility','Challenges (comma separated)'].map(l=><label className="fld" key={l}><span>{l}</span><textarea rows="2"/></label>)}<button className="btn">Create hackathon</button></form></Page>}
export function AParts(){const [P,setP]=useStored('hv_people',PEOPLE),[v,setV]=useState(null);
 return <Page title="Participants"><Table cols={['Name','Email','College','Hackathons','Team','Status','']} rows={P.map(p=>[<b>{p.name}</b>,p.email,p.college,p.hacks,p.team,<Pill t={p.status}/>,<><button className="btn ghost" onClick={()=>setV(p)}>View</button><button className="btn ghost" onClick={()=>setP(P.map(x=>x.id===p.id?{...x,status:x.status==='Active'?'Suspended':'Active'}:x))}>{p.status==='Active'?'Suspend':'Restore'}</button></>])}/>
  <Modal open={!!v} onClose={()=>setV(null)}>{v&&<><h3>{v.name}</h3><p>{v.email}</p><p>{v.college} · {v.hacks} hackathons · Team {v.team}</p></>}</Modal></Page>}
export function ATeams(){const [T,setT]=useStored('hv_ateams',TEAMS);
 return <Page title="Teams"><Table cols={['Team','Members','Hackathon','Submission','']} rows={T.map(t=>[<b>{t.name}</b>,t.members.join(', '),t.hack,<Pill t={t.status}/>,<button className="btn ghost" onClick={()=>setT(T.filter(x=>x.id!==t.id))}>Delete</button>])}/></Page>}
export function ASubs(){const {subs}=useHack(),notify=useNote(),[dq,setDq]=useState([]);
 return <Page title="Submissions"><Table cols={['Project','Team','Hackathon','Submitted','Status','Score','']} rows={subs.map(s=>[<b>{s.project}</b>,s.team,s.hack,'Nov 12',<Pill t={dq.includes(s.id)?'Disqualified':s.status}/>,s.score?s.score+'/50':'-',
  <><select aria-label="Assign judge" onChange={e=>notify(`${e.target.value} assigned to ${s.project}`)}><option>Assign judge</option>{JUDGES.map(j=><option key={j.id}>{j.name}</option>)}</select><button className="btn ghost" onClick={()=>{setDq([...dq,s.id]);notify('Disqualified')}}>Disqualify</button></>])}/></Page>}
export function AJudges(){const notify=useNote(),[J,setJ]=useStored('hv_judges',JUDGES),[n,setN]=useState('');
 return <Page title="Judges"><form className="inl" onSubmit={e=>{e.preventDefault();n&&setJ([...J,{id:'j'+Date.now(),name:n,email:n.split(' ').pop().toLowerCase()+'@hackverse.com',exp:'General',hacks:[]}]);setN('');notify('Judge added')}}>
  <input placeholder="New judge name" value={n} onChange={e=>setN(e.target.value)}/><button className="btn">Add judge</button></form>
  <Table cols={['Name','Email','Expertise','Assigned','']} rows={J.map(j=>[<b>{j.name}</b>,j.email,j.exp,j.hacks.join(', ')||'None',<button className="btn ghost" onClick={()=>setJ(J.filter(x=>x.id!==j.id))}>Remove</button>])}/></Page>}
export function AResults(){const {subs}=useHack(),[st,setSt]=useState(0),top=[...subs].filter(x=>x.score).sort((a,b)=>b.score-a.score),[pick,setPick]=useState({});
 return <Page title="Results" sub="Pick winners from the leaderboard." action={<button className="btn" onClick={()=>{setSt(1);setTimeout(()=>setSt(2),2200)}}>Announce winners</button>}>
  <Table cols={['Rank','Team','Project','Score','Award']} rows={top.map((t,i)=>[i+1,<b>{t.team}</b>,t.project,t.score+'/50',<select aria-label="Award" value={pick[t.id]||['First','Second','Third'][i]||'None'} onChange={e=>setPick({...pick,[t.id]:e.target.value})}>{['First','Second','Third','Special mention','None'].map(o=><option key={o}>{o}</option>)}</select>])}/>
  <AnimatePresence>{st>0&&<motion.div className="reveal" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setSt(0)}>
   {st===1?<motion.p initial={{opacity:0}} animate={{opacity:1}}>And the winner is…</motion.p>:<><Confetti/><motion.h2 initial={{scale:.4,opacity:0}} animate={{scale:1,opacity:1}}>{top[0]?.team}</motion.h2><p>{top[0]?.project}</p>
    <div className="three">{top.slice(1,3).map((t,i)=><motion.div key={t.id} initial={{y:40,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:1+i*.6}}>{i+2}. {t.team}</motion.div>)}</div><small>Click anywhere to close</small></>}</motion.div>}</AnimatePresence></Page>}
export function AAnn(){const notify=useNote(),[A,setA]=useStored('hv_ann',[['Registration for Neon Relay closes Friday.','Nov 1']]),[t,setT]=useState('');
 return <Page title="Announcements"><form className="inl" onSubmit={e=>{e.preventDefault();t&&setA([[t,'Today'],...A]);setT('');notify('Announcement posted')}}><input placeholder="Write an announcement" value={t} onChange={e=>setT(e.target.value)}/><button className="btn">Post</button></form>
  <div className="list">{A.map(([x,d],i)=><motion.div layout className="li" key={i}><b>{x}</b><span>{d}</span></motion.div>)}</div></Page>}
export function AAnalytics(){return <Page title="Analytics"><div className="two"><Bars title="Participants by month" data={[120,260,310,480,520,760]} labels={['May','Jun','Jul','Aug','Sep','Oct']}/><Bars title="Submissions per hackathon" data={[41,35,28,52,19,60,44,23]} labels={['H1','H2','H3','H4','H5','H6','H7','H8']}/>
  <Bars title="Team size" data={[12,45,70,30]} labels={['1','2','3','4']}/><Bars title="Colleges" data={[80,55,40,25]} labels={['Geeta','NITK','DTU','IIIT']}/></div></Page>}
