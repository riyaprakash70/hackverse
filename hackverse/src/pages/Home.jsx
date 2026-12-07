import {useRef} from 'react';import {motion,useScroll,useTransform,useMotionValue,useSpring} from 'framer-motion';import {Link} from 'react-router-dom';
import {Letters,Count,Magnetic,HackCard,CardsSkeleton} from '../components/Kit';import {useHack} from '../context';import {useApi} from '../api';import {WINNERS,CHALLENGES,STEPS} from '../data';

function Hero(){
 const mx=useMotionValue(0),my=useMotionValue(0),x=useSpring(mx,{damping:30}),y=useSpring(my,{damping:30}),rx=useTransform(x,v=>-v*1.6),ry=useTransform(y,v=>-v*1.6);
 return <section className="hero" onMouseMove={e=>{mx.set((e.clientX/innerWidth-.5)*50);my.set((e.clientY/innerHeight-.5)*50)}}>
  <motion.div className="blob b1" style={{x,y}}/><motion.div className="blob b2" style={{x:rx,y:ry}}/><motion.div className="blob b3" style={{x,y:ry}}/>
  <div className="hero-in"><h1><Letters text="Hack." delay={.1}/><br/><Letters text="Build." delay={.35}/><br/><Letters text="Impact." delay={.7}/></h1>
  <p className="lead">One portal to find a hackathon, form a team, submit your project and get scored by real judges.</p>
  <div className="row2"><Magnetic to="/hackathons">Find a hackathon</Magnetic><Magnetic to="/register" className="btn ghost">Create account</Magnetic></div></div></section>;
}
// A small card grows into the full-screen Challenges panel as you scroll.
function Expand(){
 const r=useRef(),{scrollYProgress:p}=useScroll({target:r,offset:['start start','end end']});
 const v=useTransform(p,[0,.4],[30,0]),clip=useTransform(v,k=>`inset(${k}% ${k*1.6}% ${k}% ${k*1.6}% round ${k}px)`),o=useTransform(p,[.3,.55],[0,1]),sc=useTransform(p,[0,.4],[.55,1]);
 return <section ref={r} className="expand"><div className="stick"><motion.div className="xpanel" style={{clipPath:clip}}>
  <motion.h2 style={{scale:sc}}>Challenges</motion.h2>
  <motion.ul style={{opacity:o}}>{CHALLENGES.map(c=><li key={c}>{c}</li>)}</motion.ul></motion.div></div></section>;
}
function Steps(){
 const r=useRef(),{scrollYProgress:p}=useScroll({target:r,offset:['start 70%','end 60%']});
 return <section className="sec" ref={r}><h2 className="h2">How it works</h2><div className="steps"><motion.div className="line" style={{scaleY:p}}/>
  {STEPS.map(([t,d],i)=><motion.div key={t} className="step" initial={{x:i%2?60:-60,opacity:0}} whileInView={{x:0,opacity:1}} viewport={{once:true,margin:'-80px'}}><em>{i+1}</em><div><h3>{t}</h3><p>{d}</p></div></motion.div>)}</div></section>;
}
export default function Home(){
 const {hacks,hacksLoading}=useHack(),open=hacks.filter(h=>h.status==='open').slice(0,3),{data:win}=useApi('/winners'),winners=win?.winners?.length?win.winners.slice(0,3).map(w=>[w.team,`${w.hackathon}${w.score?` · ${w.score}/50`:''}`]):WINNERS;
 return <><Hero/>
  <div className="marquee" aria-hidden><div>{Array(6).fill('Build something that matters  ✺  ').join('')}</div></div>
  <section className="sec"><h2 className="h2">Open right now</h2><p className="sub">Register before the deadline and start building.</p>
   {hacksLoading?<CardsSkeleton n={3}/>:<div className="cards">{open.map(h=><HackCard key={h.id} h={h}/>)}</div>}<Link className="btn ghost" to="/hackathons">See all hackathons</Link></section>
  <section className="sec words"><motion.h2 initial={{x:-200,opacity:0}} whileInView={{x:0,opacity:1}} viewport={{once:true}} transition={{duration:.9}}>Build something</motion.h2>
   <motion.h2 className="r" initial={{x:200,opacity:0}} whileInView={{x:0,opacity:1}} viewport={{once:true}} transition={{duration:.9,delay:.15}}>that matters.</motion.h2></section>
  <Expand/>
  <section className="sec stats">{[[50,'+','hackathons run'],[12,'K+','participants'],[800,'+','teams formed'],[120,'+','winners']].map(([n,s,l])=>
   <div key={l}><strong><Count to={n} suffix={s}/></strong><span>{l}</span></div>)}</section>
  <Steps/>
  <section className="sec dark"><h2 className="h2">Past winners</h2><ul className="wins">{winners.map(([t,h],i)=><motion.li key={t} whileHover={{x:16}}><em>{i+1}</em><b>{t}</b><span>{h}</span></motion.li>)}</ul></section>
  <section className="sec cta"><h2 className="h2">Your next big idea starts here.</h2><Magnetic to="/register">Join Hackverse</Magnetic></section>
  <footer className="foot"><Link to="/schedule" className="ul">Schedule</Link><Link to="/contact" className="ul">Contact</Link><Link to="/about" className="ul">About</Link><Link to="/verify" className="ul">Verify certificate</Link><span>Hackverse® by E-Cell Geeta University</span></footer></>;
}
