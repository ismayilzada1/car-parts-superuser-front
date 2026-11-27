// REAL API client. Base path /api/v1.
//  - The access token (short-lived JWT) is kept in memory + sessionStorage (tab-scoped) so F5 / HMR reloads do not
//    discard a valid token or burn a single-use refresh cookie unnecessarily.
//  - The refresh token is an HttpOnly, SameSite=Strict cookie scoped to /api/v1/auth, so the browser must reach the
//    API on the SAME ORIGIN as the page (Vite proxy in dev/preview, a reverse proxy in production).
//  - Refresh tokens are SINGLE-USE: presenting an already-used one makes the server revoke every session of the user.
//    That is why refreshSession() is single-flight (and serialised across tabs) — never fire two refreshes at once.
export const ORIGIN = import.meta.env.VITE_API_BASE || '';
const BASE = ORIGIN + '/api/v1';
const STORAGE_KEY = 'elxan_auth_token';
const REQUIRED_ROLE = 'SUPER_USER';

let token = null;
let tokenExp = 0;
let refreshTimer = null;
let onAuthLost = () => {};

export function getJwtPayload(jwt) {
  if (typeof jwt !== 'string') return null;
  const parts = jwt.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? b64 + '='.repeat(4 - (b64.length % 4)) : b64;
    const json =
      typeof globalThis.atob === 'function'
        ? globalThis.atob(pad)
        : Buffer.from(pad, 'base64').toString('utf8');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isWrongRole(jwt, userObj) {
  const role = userObj?.role || getJwtPayload(jwt)?.role;
  return Boolean(role && role !== REQUIRED_ROLE);
}

function loadStoredToken() {
  try {
    const raw = globalThis.sessionStorage?.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const payload = getJwtPayload(parsed?.token);
    const exp = parsed?.exp || (payload?.exp ? payload.exp * 1000 : 0);
    if (
      parsed?.token &&
      !isWrongRole(parsed.token) &&
      (!exp || exp > Date.now() + 5000)
    ) {
      token = parsed.token;
      tokenExp = exp;
    } else {
      globalThis.sessionStorage?.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
loadStoredToken();

function scheduleProactiveRefresh() {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
  if (typeof window === 'undefined' || !token || !tokenExp) return;
  const delay = Math.max(15000, tokenExp - Date.now() - 60000);
  refreshTimer = setTimeout(() => {
    if (token && document.visibilityState !== 'hidden') {
      refreshSession().catch(() => {});
    }
  }, delay);
}

export function setToken(t, expiresInSec) {
  if (t && isWrongRole(t)) {
    t = null;
  }
  token = t || null;
  const payload = getJwtPayload(token);
  tokenExp = token
    ? expiresInSec
      ? Date.now() + Number(expiresInSec) * 1000
      : payload?.exp
        ? payload.exp * 1000
        : 0
    : 0;
  try {
    if (token) {
      globalThis.sessionStorage?.setItem(STORAGE_KEY, JSON.stringify({ token, exp: tokenExp }));
    } else {
      globalThis.sessionStorage?.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  scheduleProactiveRefresh();
}

export const hasStoredToken = () =>
  Boolean(token && !isWrongRole(token) && (!tokenExp || tokenExp > Date.now() + 5000));
export const setAuthLostHandler = (f) => {
  onAuthLost = f;
};

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const uuid = () =>
  globalThis.crypto?.randomUUID?.() ??
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });

async function raw(path, { method = 'GET', body, headers = {} } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token && path !== '/auth/login' && path !== '/auth/refresh'
          ? { Authorization: `Bearer ${token}` }
          : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Serverə qoşulmaq mümkün olmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.'
    );
  }
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const e = json?.error;
    if (!e) {
      if (res.status >= 500)
        throw new ApiError(
          res.status,
          'SERVER_UNAVAILABLE',
          'Server cavab vermir. Zəhmət olmasa bir azdan yenidən cəhd edin.'
        );
      throw new ApiError(res.status, 'HTTP_' + res.status, `Sorğu uğursuz oldu (${res.status})`);
    }
    let message = e.message || `Sorğu uğursuz oldu (${res.status})`;
    if (e.code === 'VALIDATION_ERROR' && Array.isArray(e.details) && e.details.length) {
      message +=
        ': ' + e.details.map((d) => (d.field ? `${d.field} – ${d.message}` : d.message)).join('; ');
    }
    throw new ApiError(res.status, e.code || 'HTTP_' + res.status, message, e.details);
  }
  return json;
}

let inflight = null;
const withLock = (fn) =>
  globalThis.navigator?.locks ? globalThis.navigator.locks.request('elxan-avto-refresh', fn) : fn();

export function refreshSession() {
  inflight ??= withLock(async () => {
    const r = await raw('/auth/refresh', { method: 'POST' });
    // If another localhost port (Admin/Staff panel) overwrote the shared refresh cookie with a non-SUPER_USER session:
    if (isWrongRole(r?.access_token, r?.user)) {
      if (!hasStoredToken()) {
        setToken(null);
        onAuthLost();
      }
      throw new ApiError(
        403,
        'WRONG_ROLE',
        'Bu portal yalnız topdansatış müştəriləri üçündür. Zəhmət olmasa yenidən daxil olun.'
      );
    }
    setToken(r.access_token, r.expires_in);
    return r;
  }).finally(() => {
    inflight = null;
  });
  return inflight;
}

const RETRY_CODES = new Set(['TOKEN_EXPIRED', 'TOKEN_MISSING', 'TOKEN_INVALID', 'UNAUTHORIZED']);
const NO_REFRESH_PATHS = new Set(['/auth/login', '/auth/refresh', '/auth/logout', '/auth/change-password']);

export async function http(path, opts, retry = true) {
  const used = token;
  try {
    return await raw(path, opts);
  } catch (e) {
    const isRoleForbidden =
      e.status === 403 &&
      (e.code === 'FORBIDDEN' ||
        e.code === 'INSUFFICIENT_ROLE' ||
        /role cannot perform/i.test(e.message || ''));

    if (isRoleForbidden && !NO_REFRESH_PATHS.has(path)) {
      // The active token belongs to a non-SUPER_USER (e.g. Admin/Staff cookie conflict on localhost).
      // Clear the invalid token and log out to /login so the user can sign in as SUPER_USER.
      setToken(null);
      onAuthLost();
      throw e;
    }

    if (e.status === 401 && retry && RETRY_CODES.has(e.code) && !NO_REFRESH_PATHS.has(path)) {
      if (token === used || !token) {
        try {
          await refreshSession();
        } catch (r) {
          if (r.status === 401 || r.status === 403) {
            setToken(null);
            onAuthLost();
            throw e;
          }
          throw r;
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
