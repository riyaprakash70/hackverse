import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { Count, Skel, Empty } from './Kit';
export { Pill } from './Kit';

// Page wrapper for dashboards: header, then every block rises in one after another (see .pg in pages.css).
export const Page = ({ title, sub, action, children }) => <div className="pg"><div className="pghead"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{action && <div className="pgact">{action}</div>}</div>{children}</div>;
export const Stat = ({ n, l, I, suffix, decimals }) => <motion.div className="stat" whileHover={{ y: -4 }}>{I && <span className="stat-i"><I size={20} /></span>}
  <strong>{typeof n === 'number' ? <Count to={n} suffix={suffix} decimals={decimals} /> : n}</strong><span>{l}</span></motion.div>;
export const Stats = ({ children }) => <div className="statrow">{children}</div>;

export const Field = ({ l, hint, error, children, className = '' }) => <label className={'fld ' + className}><span>{l}</span>{children}{hint && <small className="hint2">{hint}</small>}{error && <small className="err" role="alert">{error}</small>}</label>;

export function SearchBox({ value, onChange, placeholder = 'Search…' }) {
  return <label className="search"><Search size={18} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>;
}

export function Table({ cols, rows, empty = 'Nothing here yet.', loading }) {
  return <div className="tw"><table><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
    <tbody>{loading ? Array.from({ length: 4 }, (_, i) => <tr key={i}><td colSpan={cols.length}><Skel h={22} /></td></tr>)
      : rows.map((r, i) => <motion.tr key={r.key ?? i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * .035 }}>{r.map((c, j) => <td key={j} data-l={cols[j]}>{c}</td>)}</motion.tr>)}
      {!loading && !rows.length && <tr><td colSpan={cols.length}><Empty title={empty} /></td></tr>}</tbody></table></div>;
}

export function Bars({ data, labels, title }) {
  const [hi, setHi] = useState(null), m = Math.max(...data, 1), w = 280 / data.length;
  return <div className="chartbox"><h3>{title}{hi != null && <em className="tip">{labels[hi]}: {data[hi]}</em>}</h3><svg viewBox="0 0 300 140" role="img" aria-label={title}>
    {data.map((v, i) => <g key={i} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} opacity={hi == null || hi === i ? 1 : .45}>
      <motion.rect x={i * w + 8} width={w - 14} rx="5" initial={{ height: 0, y: 110 }} animate={{ height: v / m * 90, y: 110 - v / m * 90 }} transition={{ delay: i * .05, type: 'spring', stiffness: 120, damping: 16 }} />
      <text className="val" x={i * w + 8 + (w - 14) / 2} y={104 - v / m * 90} textAnchor="middle">{v}</text>
      <text x={i * w + 8 + (w - 14) / 2} y="128" textAnchor="middle">{data.length > 6 && labels[i].length > 7 ? labels[i].slice(0, 6) + '…' : labels[i]}</text></g>)}</svg></div>;
}

export function LineChart({ data, labels, title }) {
  const m = Math.max(...data, 1), n = data.length, px = (i) => 20 + i * (260 / Math.max(n - 1, 1)), py = (v) => 105 - v / m * 85;
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${px(i)},${py(v)}`).join(' ');
  return <div className="chartbox"><h3>{title}</h3><svg viewBox="0 0 300 140" role="img" aria-label={title}>
    <motion.path d={`${d} L${px(n - 1)},110 L${px(0)},110Z`} className="area" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .6 }} />
    <motion.path d={d} className="line2" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: 'easeInOut' }} />
    {data.map((v, i) => <g key={i}><motion.circle className="pt" cx={px(i)} cy={py(v)} r="3.5" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: .4 + i * .1 }}><title>{labels[i]}: {v}</title></motion.circle>
      <text x={px(i)} y="128" textAnchor="middle">{labels[i]}</text></g>)}</svg></div>;
}

const COLORS = ['var(--coral)', 'var(--sun)', 'var(--sky)', 'var(--vio)'];
export function Donut({ items, title }) {
  const total = items.reduce((a, b) => a + b.value, 0) || 1, r = 38, c = 2 * Math.PI * r;
  let acc = 0;
  return <div className="chartbox"><h3>{title}</h3><div className="donut"><svg viewBox="0 0 100 100" role="img" aria-label={title}>
    <circle cx="50" cy="50" r={r} className="dtrack" />
    {items.map((it, i) => { const len = it.value / total * c, off = -acc; acc += len; return <motion.circle key={it.label} cx="50" cy="50" r={r} className="dseg" stroke={COLORS[i % 4]} strokeDasharray={`${len} ${c}`} strokeDashoffset={off} transform="rotate(-90 50 50)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * .2 }} />; })}
    <text x="50" y="54" textAnchor="middle" className="dtotal">{total === 1 && !items.some((x) => x.value) ? 0 : total}</text></svg>
    <ul>{items.map((it, i) => <li key={it.label}><i style={{ background: COLORS[i % 4] }} />{it.label}<b>{it.value}</b></li>)}</ul></div></div>;
}
