import {motion} from 'framer-motion';
export {Pill} from './Kit';
export const Page=({title,sub,action,children})=><div className="pg"><div className="pghead"><div><h1>{title}</h1>{sub&&<p>{sub}</p>}</div>{action}</div>{children}</div>;
export const Stat=({n,l,I})=><motion.div className="stat" whileHover={{y:-4}}>{I&&<I size={22}/>}<strong>{n}</strong><span>{l}</span></motion.div>;
export const Stats=({children})=><div className="statrow">{children}</div>;
export function Table({cols,rows}){return <div className="tw"><table><thead><tr>{cols.map(c=><th key={c}>{c}</th>)}</tr></thead>
 <tbody>{rows.map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j} data-l={cols[j]}>{c}</td>)}</tr>)}{!rows.length&&<tr><td colSpan={cols.length}>Nothing here yet.</td></tr>}</tbody></table></div>}
export const Bars=({data,labels,title})=>{const m=Math.max(...data);return <div className="chartbox"><h3>{title}</h3><svg viewBox="0 0 300 130" role="img" aria-label={title}>
 {data.map((v,i)=><g key={i}><motion.rect x={i*(280/data.length)+8} width={280/data.length-14} rx="5" initial={{height:0,y:110}} animate={{height:v/m*100,y:110-v/m*100}} transition={{delay:i*.05,type:'spring'}}/>
 <text x={i*(280/data.length)+8+(280/data.length-14)/2} y="126" textAnchor="middle">{labels[i]}</text></g>)}</svg></div>};
