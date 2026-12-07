import {useState} from 'react';import {useNavigate} from 'react-router-dom';import {useAuth,useNote} from '../context';
const Field=({l,...p})=><label className="fld"><span>{l}</span><input required {...p}/></label>;
export function Login(){
 const {login,quick}=useAuth(),nav=useNavigate(),notify=useNote(),[e,setE]=useState(''),[p,setP]=useState('');
 const go=ev=>{ev.preventDefault();const u=login(e,p);u?nav(`/${u.role}/dashboard`):notify('Email or password is wrong. Try a demo account below.')};
 return <section className="sec pt narrow"><h1 className="ptitle">Log in</h1><form onSubmit={go}>
  <Field l="Email" type="email" value={e} onChange={x=>setE(x.target.value)}/><Field l="Password" type="password" value={p} onChange={x=>setP(x.target.value)}/>
  <button className="btn">Log in</button></form>
  <div className="demo"><p>No account yet? Jump straight in with a demo role:</p>{['participant','admin','judge'].map(r=>
   <button key={r} className="btn ghost" onClick={()=>{quick(r);nav(`/${r}/dashboard`)}}>Enter as {r}</button>)}
   <p className="hint">Or type: participant@hackverse.com / password123, admin@hackverse.com / admin123, judge@hackverse.com / judge123</p></div></section>;
}
export function Register(){
 const {register}=useAuth(),nav=useNavigate(),notify=useNote(),[f,setF]=useState({role:'participant'});
 const s=k=>e=>setF({...f,[k]:e.target.value});
 const go=ev=>{ev.preventDefault();const u=register(f);u?nav(`/${u.role}/dashboard`):notify('That email already has an account.')};
 return <section className="sec pt narrow"><h1 className="ptitle">Create your account</h1><form onSubmit={go}>
  {[['Name','name'],['Email','email','email'],['Password','password','password'],['College','college'],['Course','course'],['Year','year']].map(([l,k,t])=><Field key={k} l={l} type={t||'text'} onChange={s(k)}/>)}
  <label className="fld"><span>I am joining as</span><select value={f.role} onChange={s('role')}><option value="participant">a participant</option><option value="admin">an admin</option><option value="judge">a judge</option></select></label>
  <button className="btn">Create account</button></form></section>;
}
