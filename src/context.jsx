import {createContext,useContext,useState,useEffect,useCallback} from 'react';
import {HACKS,USERS,SUBS} from './data';
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
export const useStored=(k,d)=>{const s=useState(()=>load(k,d));useEffect(()=>localStorage.setItem(k,JSON.stringify(s[0])),[k,s[0]]);return s};
const Auth=createContext(),Hack=createContext(),Note=createContext();
export const useAuth=()=>useContext(Auth),useHack=()=>useContext(Hack),useNote=()=>useContext(Note);

export function Providers({children}){
 const [user,setUser]=useStored('hv_user',null);
 const [users,setUsers]=useStored('hv_users',USERS);
 const [hacks,setHacks]=useStored('hv_hacks',HACKS);
 const [subs,setSubs]=useStored('hv_subs',SUBS);
 const [toasts,setToasts]=useState([]);
 const notify=useCallback(m=>{const id=Date.now()+Math.random();setToasts(t=>[...t,{id,m}]);setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),3200)},[]);
 // --- Auth: swap these two for real API calls later ---
 const login=(email,password)=>{const all=[...USERS,...users];const u=all.find(x=>x.email.toLowerCase()===email.trim().toLowerCase()&&x.password===password.trim());if(u)setUser(u);return u||null};
 const quick=role=>{const u=USERS.find(x=>x.role===role);setUser(u);return u};
 const register=u=>{u={...u,email:u.email.trim().toLowerCase()};if([...USERS,...users].some(x=>x.email===u.email))return null;setUsers([...users,u]);setUser(u);return u};
 const logout=()=>setUser(null);
 const registerFor=id=>setHacks(hacks.map(h=>h.id===id&&!h.registered.includes(user.email)?{...h,registered:[...h.registered,user.email]}:h));
 const createHack=h=>setHacks([{...h,id:'h'+Date.now(),status:'upcoming',people:0,registered:[],org:'E-Cell Geeta University'},...hacks]);
 const evaluate=(id,score,feedback)=>setSubs(subs.map(s=>s.id===id?{...s,score,feedback,status:'Evaluated'}:s));
 return <Auth.Provider value={{user,login,quick,register,logout}}><Hack.Provider value={{hacks,subs,registerFor,createHack,evaluate}}>
  <Note.Provider value={notify}>{children}
   <div className="toasts" role="status" aria-live="polite">{toasts.map(t=><div key={t.id} className="toast">{t.m}</div>)}</div>
  </Note.Provider></Hack.Provider></Auth.Provider>;
}
