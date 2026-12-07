export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtDate = (s) => (s ? parseDay(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const fmtShort = (s) => (s ? parseDay(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '');
export const addDaysTo = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return ymd(d); };
// whole days left until the end of that date (0 = today, negative = passed)
export const daysUntil = (s) => { const d = parseDay(s); d.setHours(23, 59, 59, 999); return Math.floor((d - Date.now()) / 864e5); };
export const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const hue = (s) => hash(s) % 360;
export const initials = (name = '?') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

export function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(iso.slice(0, 10));
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
    a.remove(); return ok;
  }
}

export function downloadFile(name, content, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const toCsv = (rows) => rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');

// Calendar file (.ics) with all-day events: events = [{title, start:'YYYY-MM-DD', end:'YYYY-MM-DD', desc}]
export function downloadIcs(name, events) {
  const d = (s) => s.replace(/-/g, '');
  const esc = (s = '') => s.replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const body = events.map((e, i) => ['BEGIN:VEVENT', `UID:hv-${hash(e.title)}-${i}@hackverse`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${d(e.start)}`, `DTEND;VALUE=DATE:${d(addDaysTo(e.end || e.start, 1))}`, `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.desc)}`, 'END:VEVENT'].join('\r\n')).join('\r\n');
  downloadFile(`${name}.ics`, `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Hackverse//EN\r\n${body}\r\nEND:VCALENDAR`, 'text/calendar');
}
