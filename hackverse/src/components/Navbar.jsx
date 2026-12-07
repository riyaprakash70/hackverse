import {useEffect,useState} from 'react';
import {NavLink,Link} from 'react-router-dom';
import {Menu,X} from 'lucide-react';
import {motion,useScroll} from 'framer-motion';
import {useAuth} from '../context';
import {Magnetic} from './Kit';

export default function Navbar(){
 const [s,setS]=useState(false),[o,setO]=useState(false),{user}=useAuth(),{scrollYProgress}=useScroll();
 useEffect(()=>{
   const f=()=>setS(scrollY>60);addEventListener('scroll',f);return()=>removeEventListener('scroll',f)},[]);
 const L=[['/hackathons','Hackathons'],['/challenges','Challenges'],['/prizes','Prizes'],['/schedule','Schedule'],['/about','About']];
 return <>
  <motion.div className="progress" style={{scaleX:scrollYProgress}}/>
  <header className={'nav'+(s?' solid':'')}><Link to="/" className="logo">Hackverse<sup>®</sup></Link>
   <nav className={o?'open':''} onClick={()=>setO(false)}>{L.map(([t,n])=><NavLink key={t} to={t} className="ul">{n}</NavLink>)}</nav>
   <div className="navr">{user?<Magnetic to={`/${user.role}/dashboard`}>Open dashboard</Magnetic>:<><Link to="/login" className="ul">Log in</Link><Magnetic to="/register">Join now</Magnetic></>}
   <button className="burger" aria-label="Menu" onClick={()=>setO(!o)}>{o?<X/>:<Menu/>}</button>
   </div>
   </header></>;
}
