import {useRef,useEffect,useState} from 'react';
import {motion,useMotionValue,useSpring,useInView,animate} from 'framer-motion';
import {Link} from 'react-router-dom';

// Cursor: dot that grows on interactive things and shows a word when data-cursor is set.
export function Cursor(){
 const x=useMotionValue(-50),y=useMotionValue(-50),sx=useSpring(x,{damping:25,stiffness:300}),sy=useSpring(y,{damping:25,stiffness:300});
 const [s,setS]=useState({big:false,label:''});
 const touch=typeof matchMedia!=='undefined'&&matchMedia('(hover:none)').matches;
 useEffect(()=>{if(touch)return;
  const mv=e=>{x.set(e.clientX);y.set(e.clientY);const t=e.target.closest?.('[data-cursor],a,button');setS({big:!!t,label:t?.dataset?.cursor||''})};
  addEventListener('mousemove',mv);return()=>removeEventListener('mousemove',mv)},[]);
 if(touch)return null;
 return <motion.div className="cursor" style={{x:sx,y:sy}} animate={{width:s.label?84:s.big?44:12,height:s.label?84:s.big?44:12}}>{s.label}</motion.div>;
}

// Button that leans toward the pointer.
const MLink=motion(Link);
export function Magnetic({to,onClick,children,className='btn',type}){
 const r=useRef(),x=useMotionValue(0),y=useMotionValue(0),sx=useSpring(x,{stiffness:200,damping:15}),sy=useSpring(y,{stiffness:200,damping:15});
 const mv=e=>{const b=r.current.getBoundingClientRect();x.set((e.clientX-b.left-b.width/2)*.3);y.set((e.clientY-b.top-b.height/2)*.3)};
 const M=to?MLink:motion.button;
 return <M ref={r} className={className} onMouseMove={mv} onMouseLeave={()=>{x.set(0);y.set(0)}} to={to} onClick={onClick} type={type} style={{x:sx,y:sy}}>{children}</M>;
}

// Letters rise one by one; odd ones arrive lower and tilted for an uneven rhythm.
export function Letters({text,className,delay=0}){
 return <span className={className} aria-label={text}>{[...text].map((c,i)=>
  <span key={i} className="mask" aria-hidden><motion.span className="ch" initial={{y:i%2?'125%':'95%',rotate:i%3?4:-6}} animate={{y:0,rotate:0}}
   transition={{delay:delay+i*.04,duration:.9,ease:[.2,.8,.2,1]}}>{c===' '?'\u00a0':c}</motion.span></span>)}</span>;
}

export function Count({to,suffix=''}){
 const r=useRef(),v=useInView(r,{once:true}),[n,setN]=useState(0);
 useEffect(()=>{if(v)animate(0,to,{duration:1.6,ease:'easeOut',onUpdate:setN})},[v]);
 return <span ref={r}>{Math.round(n)}{suffix}</span>;
}

export function Modal({open,onClose,children}){
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[]);
 if(!open)return null;
 return <motion.div className="scrim" initial={{opacity:0}} animate={{opacity:1}} onClick={onClose}>
  <motion.div className="modal" role="dialog" aria-modal initial={{scale:.9,y:30}} animate={{scale:1,y:0}} onClick={e=>e.stopPropagation()}>
   {children}<button className="btn ghost" onClick={onClose}>Close</button></motion.div></motion.div>;
}

export function Confetti(){
 return <div aria-hidden className="confetti">{Array.from({length:70},(_,i)=><motion.i key={i}
  style={{left:Math.random()*100+'%',background:['#FF6B6B','#FFD166','#6DD5FA','#F8FAFC'][i%4]}}
  initial={{y:-20,rotate:0}} animate={{y:'110vh',rotate:720}} transition={{duration:2.5+Math.random()*2,delay:Math.random()*.8,ease:'easeIn'}}/>)}</div>;
}

import {Cpu,Landmark,Link2,HeartPulse,Leaf,GraduationCap,Building2,GitBranch,ArrowUpRight} from 'lucide-react';
const ICONS=[Cpu,Landmark,Link2,HeartPulse,Leaf,GraduationCap,Building2,GitBranch];
export const Pill=({t})=><span className={'pill '+t.toLowerCase().replace(/\s/g,'-')}>{t}</span>;
// Hackathon card: coloured header with icon, seat bar, prize and a corner arrow.
export function HackCard({h,i=0,money}){
 const Ic=ICONS[i%8],c=['#6DD5FA','#FFD166','#FF9B9B','#B9E8FF'][i%4];
 return <motion.div whileHover={{y:-10,rotate:i%2?.8:-.8}} transition={{type:'spring',stiffness:250,damping:18}}>
  <Link to={`/hackathons/${h.id}`} className="hcard" style={{'--c':c}} data-cursor="View">
   <div className="hc-top"><Ic size={44} strokeWidth={1.5}/><Pill t={h.status}/></div>
   <div className="hc-body"><h3>{h.name}</h3><p>{h.theme} · {h.org}</p>
    <div className="bar"><i style={{width:Math.round(h.people/(h.people+90)*100)+'%'}}/></div><small>{h.people} people joined · closes {h.deadline}</small>
    <div className="hc-foot"><div><small>Prize pool</small><b>{money(h.prize)}</b></div><span className="go"><ArrowUpRight/></span></div></div></Link></motion.div>;
}
