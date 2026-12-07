// Small helpers: ids, dates and input validation. Validators throw HttpError(400) with a friendly message.
import crypto from 'node:crypto';
import { HttpError } from './http.js';

export const uid = (prefix = '') => prefix + crypto.randomBytes(6).toString('hex');
export const nowIso = () => new Date().toISOString();
export const todayStr = () => new Date().toISOString().slice(0, 10);
export const addDays = (n, from = Date.now()) => new Date(from + n * 864e5).toISOString().slice(0, 10);
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const teamCode = () => 'T-' + Array.from(crypto.randomBytes(4), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
export const randomPassword = () => crypto.randomBytes(9).toString('base64url');

const bad = (message) => new HttpError(400, message);

export function text(v, label, { min = 0, max = 200, required = false, multiline = false } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) throw bad(`${label} is required.`);
    return '';
  }
  if (typeof v !== 'string') throw bad(`${label} must be text.`);
  let s = v.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '');
  s = multiline ? s.trim() : s.replace(/\s+/g, ' ').trim();
  if (required && !s) throw bad(`${label} is required.`);
  if (s && s.length < min) throw bad(`${label} must be at least ${min} characters.`);
  if (s.length > max) throw bad(`${label} must be at most ${max} characters.`);
  return s;
}

export function emailOf(v) {
  const s = text(v, 'Email', { required: true, max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw bad('Enter a valid email address.');
  return s;
}

export function password(v) {
  if (typeof v !== 'string' || v.length < 8) throw bad('Password must be at least 8 characters.');
  if (v.length > 100) throw bad('Password is too long.');
  return v;
}

export function intOf(v, label, { min = 0, max = 1e9, required = false } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) throw bad(`${label} is required.`);
    return 0;
  }
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${label} must be a whole number between ${min} and ${max}.`);
  return n;
}

export function oneOf(v, list, label) {
  if (!list.includes(v)) throw bad(`${label} must be one of: ${list.join(', ')}.`);
  return v;
}

export function urlOf(v, label, { required = false } = {}) {
  const s = text(v, label, { max: 300, required });
  if (!s) return '';
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { throw bad(`${label} must be a valid link.`); }
  if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) throw bad(`${label} must be a valid link.`);
  return u.href;
}

export function dateOf(v, label) {
  const s = text(v, label, { required: true, max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) throw bad(`${label} must be a valid date.`);
  return s;
}

export function listOf(v, label, { max = 10, itemMax = 60 } = {}) {
  if (v === undefined || v === null || v === '') return [];
  const raw = Array.isArray(v) ? v : String(v).split(',');
  const out = [];
  for (const item of raw) {
    const s = text(typeof item === 'string' ? item : String(item), label, { max: itemMax });
    if (s && !out.some((x) => x.toLowerCase() === s.toLowerCase())) out.push(s);
  }
  if (out.length > max) throw bad(`${label} can have at most ${max} items.`);
  return out;
}
