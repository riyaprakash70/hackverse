// Talks to the backend (server/). In development Vite forwards /api to http://localhost:5000.
import { useCallback, useEffect, useState } from 'react';

const BASE = import.meta.env?.VITE_API_URL || '';
const KEY = 'hv_token';
export const token = {
  get: () => { try { return localStorage.getItem(KEY); } catch { return null; } },
  set: (t) => { try { localStorage.setItem(KEY, t); } catch { /* private mode */ } },
  clear: () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } },
};

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const t = token.get();
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method, signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('Cannot reach the server. Start it with "npm run dev" (or "npm run server").', 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && t) window.dispatchEvent(new Event('hv:unauthorized'));
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}
export const post = (p, body = {}) => api(p, { method: 'POST', body });
export const patch = (p, body = {}) => api(p, { method: 'PATCH', body });
export const del = (p) => api(p, { method: 'DELETE' });

// Loads data for a page: const {data, loading, error, reload, setData} = useApi('/me/teams')
export function useApi(path) {
  const [state, set] = useState({ data: null, error: null, loading: !!path });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    const ctl = new AbortController();
    set((s) => ({ ...s, loading: true, error: null }));
    api(path, { signal: ctl.signal }).then(
      (data) => set({ data, error: null, loading: false }),
      (e) => { if (e.name !== 'AbortError') set((s) => ({ ...s, error: e, loading: false })); },
    );
    return () => ctl.abort();
  }, [path, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((fn) => set((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })), []);
  return { ...state, reload, setData };
}
