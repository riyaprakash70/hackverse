import {useState} from 'react';import {Link,useParams,useNavigate} from 'react-router-dom';import {motion} from 'framer-motion';
import {useHack,useAuth,useNote} from '../context';import {Magnetic,HackCard,Pill} from '../components/Kit';import {money,CHALL,SCHED} from '../data';
import {Trophy,Medal,Award,Mail,MapPin} from 'lucide-react';

const Head=({t,p})=><div className="phead"><h1>{t}</h1>{p&&<p>{p}</p>}</div>;
export function Hackathons(){
 const {hacks}=useHack(),[f,setF]=useState('all'),L=hacks.filter(h=>f==='all'||h.status===f);
 return <section className="sec pt"><Head t="Hackathons" p="Pick one, register, and start building."/>
  <div className="tabs" role="tablist">{['all','open','upcoming','ended'].map(t=><button key={t} role="tab" aria-selected={f===t} className={f===t?'on':''} onClick={()=>setF(t)}>{t[0].toUpperCase()+t.slice(1)}</button>)}</div>
  <div className="cards">{L.map((h,i)=><HackCard key={h.id} h={h} i={i} money={money}/>)}{!L.length&&<p>No hackathons here yet.</p>}</div></section>;
}
export function HackathonDetails(){
 const {id}=useParams(),{hacks,registerFor}=useHack(),{user}=useAuth(),notify=useNote(),nav=useNavigate(),h=hacks.find(x=>x.id===id);
 if(!h)return <section className="sec pt"><Head t="Hackathon not found"/><Link className="btn" to="/hackathons">See all hackathons</Link></section>;
 const done=user&&h.registered.includes(user.email);
 const go=()=>{if(!user){notify('Log in first to register');return nav('/login')}registerFor(h.id);notify('Successfully registered!')};
 const faq=[['Who can join?','Any enrolled college student, solo or in a team of up to four.'],['Does it cost anything?','No. Registration is free.'],['What do I submit?','A repository link, a demo link and a short write-up.']];
 return <><div className="dhero"><Pill t={h.status}/><h1>{h.name}</h1><p>{h.theme} · organised by {h.org}</p>
  <div className="facts"><div><small>Starts</small><b>{h.start}</b></div><div><small>Ends</small><b>{h.end}</b></div><div><small>Register by</small><b>{h.deadline}</b></div><div><small>Prize pool</small><b>{money(h.prize)}</b></div></div></div>
  <section className="sec"><div className="cols"><div>
   <h3>Overview</h3><p>Two days to turn a rough idea into a working prototype around {h.theme.toLowerCase()}. Mentors are on call and judges review every project.</p>
   <h3>Problem statement</h3><p>Build a tool that solves a real everyday problem in {h.theme.toLowerCase()}. Show it working, not just slides.</p>
   <h3>Rules and eligibility</h3><p>Original work only. Open-source libraries are fine. All team members must be enrolled students.</p>
   <h3>Timeline</h3><ul className="tl">{SCHED.slice(0,5).map(([a,b])=><li key={a}><b>{a}</b> {b}</li>)}</ul>
   <h3>Questions</h3>{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
  <aside className="sticky"><div className="reg"><small>Prize pool</small><b>{money(h.prize)}</b><p>{h.people+h.registered.length} people so far</p>
   <Magnetic onClick={go} className={'btn'+(done?' ghost':'')}>{done?'You are registered':'Register now'}</Magnetic></div></aside></div></section></>;
}
export function Challenges(){return <section className="sec pt"><Head t="Challenges" p="Ten problem statements across five tracks. Pick one when you register."/>
 <div className="cards sm">{CHALL.map(([t,k],i)=><motion.div key={t} className="chcard" whileHover={{y:-6}} style={{'--c':['#DFF4FF','#FFE9A8','#FFD0D0','#B9E8FF','#E6E0FF'][i%5]}}><Pill t={k}/><h3>{t}</h3><p>Open to all teams. Judged on impact and polish.</p></motion.div>)}</div></section>}
export function Prizes(){const P=[[Medal,'Second place',100000,'#B9E8FF'],[Trophy,'First place',200000,'#FFD166'],[Award,'Third place',50000,'#FFD0D0']];
 return <section className="sec pt"><Head t="Prizes" p="Cash, certificates and a special mention for the project judges loved."/>
  <div className="podium">{P.map(([I,l,n,c],i)=><motion.div key={l} className={'pz p'+i} style={{background:c}} initial={{y:60,opacity:0}} whileInView={{y:0,opacity:1}} viewport={{once:true}} transition={{delay:i*.12}}>
   <I size={40}/><span>{l}</span><strong>{money(n)}</strong></motion.div>)}</div></section>}
export function Schedule(){return <section className="sec pt"><Head t="Schedule" p="Everything happens over three days in November."/>
 <ul className="tl big">{SCHED.map(([a,b],i)=><motion.li key={a} initial={{x:-30,opacity:0}} whileInView={{x:0,opacity:1}} viewport={{once:true}}><b>{a}</b><span>{b}</span></motion.li>)}</ul></section>}
export const About=()=><section className="sec pt"><Head t="About Hackverse" p="Run by the Entrepreneurship Cell at Geeta University."/>
 <div className="cols"><div><p>Hackverse started as a spreadsheet for tracking hackathon teams. It is now one place for students to find events, form teams and submit work, for organisers to run them, and for judges to score fairly.</p><p>Every hackathon has three groups of people, and each gets their own space: participants, admins and judges.</p></div>
 <div className="reg"><MapPin/><p>Geeta University, Panipat, Haryana</p></div></div></section>;
export function Contact(){const notify=useNote();return <section className="sec pt narrow"><Head t="Contact us" p="Questions about a hackathon or sponsoring one? Write to us."/>
 <form onSubmit={e=>{e.preventDefault();e.target.reset();notify('Message sent. We reply within two days.')}}>
 {['Name','Email'].map(l=><label className="fld" key={l}><span>{l}</span><input required type={l==='Email'?'email':'text'}/></label>)}
 <label className="fld"><span>Message</span><textarea required rows="4"/></label><button className="btn"><Mail size={16}/> Send message</button></form></section>}
export const NotFound=()=><section className="sec pt"><Head t="Page not found" p="That page does not exist."/><Link className="btn" to="/">Back home</Link></section>;
