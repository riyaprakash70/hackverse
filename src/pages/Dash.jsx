import {useState} from 'react';import {NavLink,Outlet,Navigate,Link} from 'react-router-dom';import {motion} from 'framer-motion';
import {LayoutDashboard,User,CalendarCheck,Users,Send,Award,Bell,LogOut,Layers,PlusCircle,Gavel,Megaphone,BarChart3,Trophy,ClipboardCheck,ListOrdered,Menu,Home} from 'lucide-react';
import {useAuth} from '../context';

export const NAV={
 participant:[['dashboard','Dashboard',LayoutDashboard],['profile','My profile',User],['hackathons','My hackathons',CalendarCheck],['teams','My teams',Users],['submissions','Submissions',Send],['certificates','Certificates',Award],['notifications','Notifications',Bell]],
 admin:[['dashboard','Dashboard',LayoutDashboard],['hackathons','Hackathons',Layers],['create','Create hackathon',PlusCircle],['participants','Participants',Users],['teams','Teams',Users],['submissions','Submissions',Send],['judges','Judges',Gavel],['announcements','Announcements',Megaphone],['results','Results',Trophy],['analytics','Analytics',BarChart3]],
 judge:[['dashboard','Dashboard',LayoutDashboard],['hackathons','Assigned hackathons',Layers],['submissions','Submissions',Send],['evaluation','Evaluation',ClipboardCheck],['leaderboard','Leaderboard',ListOrdered],['results','Results',Trophy],['profile','Profile',User]]};
const TITLE={participant:'Participant space',admin:'Admin control room',judge:'Judge desk'};

// Route guard + sidebar shell. Each role gets its own colour theme via data-role.
export default function Shell({role}){
 const {user,logout}=useAuth(),[o,setO]=useState(false);
 if(!user||user.role!==role)return <Navigate to="/login" replace/>;
 return <div className="shell" data-role={role}><motion.aside initial={{x:-60,opacity:0}} animate={{x:0,opacity:1}} className={o?'open':''}>
  <Link to="/" className="logo">Hackverse<sup>®</sup></Link><small className="rolebadge">{TITLE[role]}</small>
  <nav>{NAV[role].map(([p,l,I])=><NavLink key={p} to={`/${role}/${p}`} onClick={()=>setO(false)}><I size={18}/>{l}</NavLink>)}</nav>
  <Link to="/" className="out"><Home size={18}/>Public site</Link><button className="out" onClick={logout}><LogOut size={18}/>Log out</button></motion.aside>
  <div className="main"><header className="top"><button className="burger show" aria-label="Menu" onClick={()=>setO(!o)}><Menu/></button><span>Signed in as <b>{user.name}</b></span><span className="av">{user.name[0]}</span></header>
   <main><Outlet/></main></div></div>;
}
