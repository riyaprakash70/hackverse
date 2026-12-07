import {useState,useRef} from 'react';import {Routes,Route,useLocation,Navigate} from 'react-router-dom';import {AnimatePresence,motion} from 'framer-motion';
import Loader from './components/Loader';import Navbar from './components/Navbar';import {Cursor} from './components/Kit';
import Home from './pages/Home';import {Hackathons,HackathonDetails,Challenges,Prizes,Schedule,About,Contact,Verify,NotFound} from './pages/Public';import {Login,Register} from './pages/Auth';
import Shell from './pages/Dash';import * as P from './pages/participant';import * as A from './pages/admin';import * as J from './pages/judge';

const R=(path,El)=><Route key={path} path={path} element={<El/>}/>;
export default function App(){
 const [ready,setReady]=useState(false),loc=useLocation(),ref=useRef(),dash=/^\/(participant|admin|judge)/.test(loc.pathname);
 return <><Cursor/>{!ready&&<Loader onDone={()=>setReady(true)}/>}{!dash&&<Navbar/>}
  <AnimatePresence mode="wait"><motion.div ref={ref} key={dash?loc.pathname.split('/')[1]:loc.pathname} initial={{clipPath:'inset(100% 0 0 0)',opacity:.4}} animate={{clipPath:'inset(0% 0 0 0)',opacity:1}}
   exit={{opacity:0,scale:.98}} transition={{duration:.5,ease:[.7,0,.2,1]}} onAnimationComplete={()=>{if(ref.current)ref.current.style.clipPath='none'}}>
   <Routes location={loc}>
    {R('/',Home)}{R('/hackathons',Hackathons)}{R('/hackathons/:id',HackathonDetails)}{R('/challenges',Challenges)}{R('/prizes',Prizes)}{R('/schedule',Schedule)}{R('/about',About)}{R('/contact',Contact)}{R('/verify',Verify)}{R('/verify/:code',Verify)}{R('/login',Login)}{R('/register',Register)}
    <Route path="/participant" element={<Shell role="participant"/>}><Route index element={<Navigate to="dashboard" replace/>}/>
     {R('dashboard',P.PDash)}{R('profile',P.PProfile)}{R('hackathons',P.PHacks)}{R('teams',P.PTeams)}{R('submissions',P.PSubs)}{R('certificates',P.PCerts)}{R('notifications',P.PNotes)}</Route>
    <Route path="/admin" element={<Shell role="admin"/>}><Route index element={<Navigate to="dashboard" replace/>}/>
     {R('dashboard',A.ADash)}{R('hackathons',A.AHacks)}{R('create',A.ACreate)}{R('participants',A.AParts)}{R('teams',A.ATeams)}{R('submissions',A.ASubs)}{R('judges',A.AJudges)}{R('announcements',A.AAnn)}{R('results',A.AResults)}{R('analytics',A.AAnalytics)}{R('messages',A.AMessages)}</Route>
    <Route path="/judge" element={<Shell role="judge"/>}><Route index element={<Navigate to="dashboard" replace/>}/>
     {R('dashboard',J.JDash)}{R('hackathons',J.JHacks)}{R('submissions',J.JSubs)}{R('evaluation',J.JEval)}{R('evaluation/:id',J.JEval)}{R('leaderboard',J.JBoard)}{R('results',J.JResults)}{R('profile',J.JProfile)}</Route>
    <Route path="*" element={<NotFound/>}/></Routes></motion.div></AnimatePresence></>;
}
