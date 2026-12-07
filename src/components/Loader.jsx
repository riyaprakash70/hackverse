import {useEffect,useState} from 'react';import {motion} from 'framer-motion';
// A small panel sits bottom-left counting up, then grows until it becomes the page.
export default function Loader({onDone}){
 const [n,setN]=useState(0),[grow,setGrow]=useState(false);
 useEffect(()=>{const t=setInterval(()=>setN(v=>Math.min(100,v+4)),40);return()=>clearInterval(t)},[]);
 useEffect(()=>{if(n>=100)setGrow(true)},[n]);
 return <div className="loader"><motion.div className="panel" initial={{left:24,bottom:24,width:230,height:96,borderRadius:14}}
  animate={grow?{left:0,bottom:0,width:'100vw',height:'100vh',borderRadius:0}:{}} transition={{duration:.9,ease:[.7,0,.2,1]}} onAnimationComplete={()=>grow&&onDone()}>
  <b>Hackverse</b><span>{String(n).padStart(2,'0')}%</span></motion.div>
  <p className="ltxt">Setting up the arena…</p></div>;
}
