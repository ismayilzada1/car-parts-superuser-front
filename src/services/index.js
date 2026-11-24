import { realApi } from './api.js';
import { mockApi } from './mock.js';
// VITE_USE_MOCK=true -> offline demo data (src/services/mock.js). Anything else -> the real backend (/api/v1).
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
export const api = USE_MOCK ? mockApi : realApi;
export { setAuthLostHandler, hasStoredToken, ApiError, uuid } from './http.js';
