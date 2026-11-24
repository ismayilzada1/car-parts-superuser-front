// REAL API client. Base path /api/v1.
//  - The access token (15 min JWT) lives in memory only.
//  - The refresh token is an HttpOnly, SameSite=Strict cookie scoped to /api/v1/auth, so the browser must reach the
//    API on the SAME ORIGIN as the page (Vite proxy in dev/preview, a reverse proxy in production).
//  - Refresh tokens are SINGLE-USE: presenting an already-used one makes the server revoke every session of the user.
//    That is why refreshSession() is single-flight (and serialised across tabs) — never fire two refreshes at once.
export const ORIGIN = import.meta.env.VITE_API_BASE || '';
const BASE = ORIGIN + '/api/v1';

let token = null;
let onAuthLost = () => {};
export const setToken = (t) => { token = t; };
export const setAuthLostHandler = (f) => { onAuthLost = f; };

export class ApiError extends Error {
  constructor(status, code, message, details) { super(message); this.status = status; this.code = code; this.details = details; }
}

export const uuid = () => globalThis.crypto?.randomUUID?.()
  ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); });

async function raw(path, { method = 'GET', body, headers = {} } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Serverə qoşulmaq mümkün olmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.');
  }
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const e = json?.error;
    if (!e) {
      if (res.status >= 500) throw new ApiError(res.status, 'SERVER_UNAVAILABLE', 'Server cavab vermir. Zəhmət olmasa bir azdan yenidən cəhd edin.');
      throw new ApiError(res.status, 'HTTP_' + res.status, `Sorğu uğursuz oldu (${res.status})`);
    }
    let message = e.message || `Sorğu uğursuz oldu (${res.status})`;
    // Backend validation errors: details = [{ field, message }]
    if (e.code === 'VALIDATION_ERROR' && Array.isArray(e.details) && e.details.length) {
      message += ': ' + e.details.map((d) => (d.field ? `${d.field} – ${d.message}` : d.message)).join('; ');
    }
    throw new ApiError(res.status, e.code || 'HTTP_' + res.status, message, e.details);
  }
  return json;
}

let inflight = null;
const withLock = (fn) => (globalThis.navigator?.locks ? globalThis.navigator.locks.request('elxan-avto-refresh', fn) : fn());
export function refreshSession() {
  inflight ??= withLock(async () => {
    const r = await raw('/auth/refresh', { method: 'POST' });
    token = r.access_token;
    return r;
  }).finally(() => { inflight = null; });
  return inflight;
}

const RETRY_CODES = new Set(['TOKEN_EXPIRED', 'TOKEN_MISSING', 'TOKEN_INVALID']);
export async function http(path, opts, retry = true) {
  const used = token;
  try { return await raw(path, opts); }
  catch (e) {
    if (e.status === 401 && retry && RETRY_CODES.has(e.code) && path !== '/auth/login' && path !== '/auth/refresh') {
      // Another request may already have refreshed while this one was in flight: then just retry with the new token.
      if (token === used || !token) {
        try { await refreshSession(); }
        catch (r) {
          if (r.status === 401 || r.status === 403) { token = null; onAuthLost(); throw e; }
          throw r; // network / server trouble: keep the session, surface the error
        }
      }
      return http(path, opts, false);
    }
    throw e;
  }
}

export const qs = (o) => {
  const p = new URLSearchParams();
  Object.entries(o || {}).forEach(([k, v]) => v !== '' && v != null && p.set(k, v));
  const s = p.toString();
  return s ? '?' + s : '';
};
