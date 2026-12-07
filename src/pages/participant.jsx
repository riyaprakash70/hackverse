import {useState} from 'react';import {Link} from 'react-router-dom';import {motion} from 'framer-motion';
import {useAuth,useHack,useNote,useStored} from '../context';import {Page,Stat,Stats,Table,Pill} from '../components/ui';import {Modal} from '../components/Kit';import {money} from '../data';
import {CalendarCheck,CheckCircle2,Users,Send,Trophy,Award,Plus,UserPlus,X} from 'lucide-react';

export function PDash(){const {user}=useAuth(),{hacks}=useHack(),mine=hacks.filter(h=>h.registered.includes(user.email)),open=hacks.filter(h=>h.status==='open'&&!mine.includes(h)).slice(0,3);
 return <Page title={`Welcome back, ${user.name.split(' ')[0]}`} sub="Here is where you stand.">
  <Stats><Stat I={CalendarCheck} n={String(mine.length).padStart(2,'0')} l="Hackathons joined"/><Stat I={CheckCircle2} n={mine.filter(h=>h.status==='ended').length} l="Completed"/><Stat I={Users} n={1} l="Active teams"/><Stat I={Send} n={3} l="Submissions"/><Stat I={Trophy} n={2} l="Wins"/><Stat I={Award} n={2} l="Certificates"/></Stats>
  <h3>Open for registration</h3><div className="list">{open.map(h=><Link className="li" to={`/hackathons/${h.id}`} key={h.id}><b>{h.name}</b><span>{h.theme}</span><span>closes {h.deadline}</span></Link>)}</div>
  <div className="qa"><Link className="btn" to="/participant/teams">Manage team</Link><Link className="btn ghost" to="/participant/submissions">My submissions</Link><Link className="btn ghost" to="/hackathons">Browse hackathons</Link></div></Page>}

export function PProfile(){const {user}=useAuth(),notify=useNote(),[p,setP]=useStored('hv_profile',{college:user.college||'Geeta University',course:'B.Tech CSE',github:'github.com/riya-k',linkedin:'linkedin.com/in/riya-k',portfolio:'riya.dev',skills:['React','Figma','CSS','JavaScript','Branding']}),[ed,setEd]=useState(false),[sk,setSk]=useState('');
 const F=k=><label className="fld" key={k}><span>{k[0].toUpperCase()+k.slice(1)}</span>{ed?<input value={p[k]} onChange={e=>setP({...p,[k]:e.target.value})}/>:<p>{p[k]}</p>}</label>;
 return <Page title="My profile" action={<button className="btn" onClick={()=>{ed&&notify('Profile saved');setEd(!ed)}}>{ed?'Save profile':'Edit profile'}</button>}>
  <div className="prof"><div className="avatar">{user.name[0]}</div><div><h2>{user.name}</h2><p>{user.email}</p></div></div>
  <div className="two">{['college','course','github','linkedin','portfolio'].map(F)}</div>
  <h3>Skills</h3><div className="pills">{p.skills.map((s,i)=><motion.span key={s} className="chip" initial={{scale:0}} animate={{scale:1}} transition={{delay:i*.06}}>{s}{ed&&<button aria-label={'Remove '+s} onClick={()=>setP({...p,skills:p.skills.filter(x=>x!==s)})}><X size={12}/></button>}</motion.span>)}</div>
  {ed&&<form className="inl" onSubmit={e=>{e.preventDefault();sk&&setP({...p,skills:[...p.skills,sk]});setSk('')}}><input placeholder="Add a skill" value={sk} onChange={e=>setSk(e.target.value)}/><button className="btn ghost">Add</button></form>}</Page>}

export function PHacks(){const {user}=useAuth(),{hacks}=useHack(),mine=hacks.filter(h=>h.registered.includes(user.email));
 const G=(t,f,pr)=>{const L=mine.filter(f);return <><h3>{t}</h3>{L.length?<div className="cards sm">{L.map(h=><div className="mini" key={h.id}><Pill t={h.status}/><h4>{h.name}</h4><p>Team Nova · due {h.end}</p>
  <div className="bar"><motion.i initial={{width:0}} animate={{width:pr+'%'}}/></div><small>{pr}% done · {pr>=100?'Submitted':pr>30?'Draft saved':'Not started'}</small></div>)}</div>:<p className="mute">None yet.</p>}</>};
 return <Page title="My hackathons">{G('Active',h=>h.status==='open',60)}{G('Upcoming',h=>h.status==='upcoming',10)}{G('Completed',h=>h.status==='ended',100)}</Page>}

export function PTeams(){const notify=useNote(),{user}=useAuth(),[T,setT]=useStored('hv_teams',[{id:'T-1040',name:'Team Nova',leader:'Riya Kumari',members:['Riya Kumari','Aarav Singh','Neha Gupta'],skills:['React','Node','UI']}]),[m,setM]=useState(null),[v,setV]=useState('');
 const done=()=>{setM(null);setV('')};
 const act={create:()=>{v&&setT([...T,{id:'T-'+(1000+T.length*7),name:v,leader:user.name,members:[user.name],skills:['New team']}]);notify('Team created');done()},
  join:()=>{notify(v?`Join request sent for ${v}`:'Enter a team ID first');done()},
  invite:()=>{if(v){setT(T.map((t,i)=>i===m.i?{...t,members:[...t.members,v]}:t));notify(v+' invited')}done()}};
 return <Page title="My teams" action={<><button className="btn" onClick={()=>setM({k:'create'})}><Plus size={16}/> Create team</button><button className="btn ghost" onClick={()=>setM({k:'join'})}>Join team</button></>}>
  <div className="cards sm">{T.map((t,i)=><div className="mini" key={t.id}><small>{t.id}</small><h4>{t.name}</h4><p>Leader: {t.leader}</p>
   <ul className="mem">{t.members.map(n=><li key={n}>{n}{n!==t.leader&&<button aria-label={'Remove '+n} onClick={()=>setT(T.map((x,j)=>j===i?{...x,members:x.members.filter(y=>y!==n)}:x))}><X size={14}/></button>}</li>)}</ul>
   <div className="pills">{t.skills.map(s=><span className="chip" key={s}>{s}</span>)}</div><button className="btn ghost" onClick={()=>setM({k:'invite',i})}><UserPlus size={16}/> Invite member</button></div>)}</div>
  <Modal open={!!m} onClose={done}><h3>{{create:'Create a team',join:'Join a team',invite:'Invite a member'}[m?.k]}</h3><label className="fld"><span>{m?.k==='create'?'Team name':m?.k==='join'?'Team ID':'Member name'}</span><input autoFocus value={v} onChange={e=>setV(e.target.value)}/></label>
   <button className="btn" onClick={act[m?.k]}>Confirm</button></Modal></Page>}

export function PSubs(){const rows=[['Neon Relay','Crop-scan vision app','Submitted','41/50','Strong idea, polish the onboarding.'],['Pulsehack','Rural clinic queue','Draft','-','-'],['Syllabus 2.0','Syllabus remixer','Winner','46/50','Best use of AI. Great demo.']];
 return <Page title="My submissions"><Table cols={['Hackathon','Project','Status','Score','Judge feedback','Links']} rows={rows.map(r=>[r[0],r[1],<Pill t={r[2]}/>,r[3],r[4],<a className="ul" href="https://github.com" target="_blank" rel="noreferrer">Repo</a>])}/></Page>}

export function PCerts(){const [c,setC]=useState(null),L=[['Syllabus 2.0','First place','Sep 14, 2026','HV-2026-0412'],['Patch Party','Participation','Aug 2, 2026','HV-2026-0288']];
 return <Page title="Certificates"><div className="cards sm">{L.map(x=><div className="mini cert" key={x[3]}><Award/><h4>{x[0]}</h4><p>{x[1]} · {x[2]}</p><small>{x[3]}</small><button className="btn" onClick={()=>setC(x)}>View certificate</button></div>)}</div>
  <Modal open={!!c} onClose={()=>setC(null)}>{c&&<div className="certview"><small>Certificate of achievement</small><h2>Riya Kumari</h2><p>{c[1]} at {c[0]}</p><small>{c[2]} · {c[3]}</small></div>}</Modal></Page>}

export function PNotes(){const [N,setN]=useStored('hv_notes',[['Your submission for Neon Relay was evaluated.',false],['Aarav Singh invited you to Team Nova.',false],['Registration for Chain Reaction closes in 3 days.',true]]);
 return <Page title="Notifications" action={<button className="btn ghost" onClick={()=>setN(N.map(n=>[n[0],true]))}>Mark all as read</button>}><div className="list">{N.map((n,i)=><motion.div layout className={'li'+(n[1]?' read':'')} key={i} onClick={()=>setN(N.map((x,j)=>j===i?[x[0],true]:x))}><b>{n[0]}</b>{!n[1]&&<span className="dot"/>}</motion.div>)}</div></Page>}
