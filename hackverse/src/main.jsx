import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter} from 'react-router-dom';
import {MotionConfig} from 'framer-motion';import App from './App';import {Providers} from './context';import './styles.css';import './pages.css';
class EB extends React.Component{state={e:null};static getDerivedStateFromError(e){return{e}}render(){return this.state.e?<div style={{padding:40}}><h2>Something broke</h2><pre>{String(this.state.e)}</pre><button onClick={()=>{localStorage.clear();location.href='/'}}>Reset and reload</button></div>:this.props.children}}
createRoot(document.getElementById('root')).render(<BrowserRouter><EB><MotionConfig reducedMotion="user"><Providers><App/></Providers></MotionConfig></EB></BrowserRouter>);
