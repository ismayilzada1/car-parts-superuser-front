// REAL API service layer — talks to car-parts-api (/api/v1). Every function returns the SAME shapes as mock.js,
// so pages don't care which one is active. The backend's snake_case DTOs are normalised here:
//   * prices arrive as strings ("30.00") -> numbers
//   * parts: make/model come from primary_model, fitments are flattened, image_url is built from images[]
//   * GET /catalog/parts/:id/availability -> array of branches
//   * tickets: branch_name = branch.name; GET /me/debt -> { ledger, currency, meta }
import { http, qs, setToken, refreshSession, ORIGIN, uuid } from './http.js';
import { setCurrency, getCurrency } from '../lib.js';

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const unwrap = (r) => r?.data ?? r;

function normPart(p) {
  const img = (p.images || []).find((i) => i.is_primary) || p.images?.[0];
  return {
    ...p,
    wholesale_price: num(p.wholesale_price),
    retail_price: num(p.retail_price),
    make: p.primary_model?.make?.name ?? null,
    model: p.primary_model?.name ?? null,
    category_name: p.category?.name ?? null,
    image_url: img ? ORIGIN + img.url : null,
    fitments: (p.fitments || []).map((f) => ({
      make: f.model?.make?.name ?? null, model: f.model?.name ?? null,
      year_from: f.year_from, year_to: f.year_to, engine_notes: f.engine_notes ?? null,
    })),
  };
}
const normTicket = (t) => ({ ...t, branch_name: t.branch?.name ?? null, items: t.items || [], payments: t.payments || [] });
const normMe = (r) => { setCurrency(r.default_currency); return { ...r, ...(r.profile || {}) }; }; // GET /me nests the SU profile

export const realApi = {
  auth: {
    async login(phone_number, password) {
      const r = await http('/auth/login', { method: 'POST', body: { phone_number, password } });
      setToken(r.access_token, r.expires_in);
      return r; // { access_token, expires_in, user: { role, ... } }
    },
    refresh: () => refreshSession(),
    async logout() { try { await http('/auth/logout', { method: 'POST' }); } finally { setToken(null); } },
    // The server revokes all sessions on password change and returns a brand-new session (token + cookie).
    async changePassword(current_password, new_password) {
      const r = await http('/auth/change-password', { method: 'POST', body: { current_password, new_password } });
      setToken(r.access_token, r.expires_in);
      return r;
    },
  },
  me: {
    get: async () => normMe(await http('/me')),
    update: async (b) => normMe(await http('/me', { method: 'PATCH', body: b })),
    // GET /me/debt -> { debt_balance, last_payment_at, ledger_entries[], meta }
    async debt({ page = 1, pageSize = 25, entry_type } = {}) {
      const r = await http('/me/debt' + qs({ page, pageSize, entry_type }));
      return {
        debt_balance: num(r.debt_balance) ?? 0,
        currency: getCurrency(),
        last_payment_at: r.last_payment_at,
        meta: r.meta,
        ledger: (r.ledger_entries || []).map((e) => ({
          ...e, amount: num(e.amount), balance_before: num(e.balance_before), balance_after: num(e.balance_after),
          branch_name: e.branch?.name ?? null, ticket_number: e.ticket?.ticket_number ?? null,
        })),
      };
    },
  },
  branches: {
    list: async () => unwrap(await http('/branches')), // public list of ACTIVE branches (name, address, phone, opening_hours)
  },
  catalog: {
    filters: async () => http('/catalog/filters'), // { categories[], makes[{ models[] }], years, conditions }
    async parts(p = {}) {
      const r = await http('/catalog/parts' + qs({ q: p.q, make: p.make, model: p.model, year: p.year, category: p.category, condition: p.condition, in_stock: p.in_stock, sort: p.sort, page: p.page, pageSize: p.pageSize }));
      return { data: r.data.map(normPart), meta: r.meta };
    },
    part: async (slugOrId) => normPart(await http('/catalog/parts/' + encodeURIComponent(slugOrId))),
    async availability(id) { const r = await http(`/catalog/parts/${id}/availability`); return r.branches || []; },
  },
  tickets: {
    async list(params) { const r = await http('/tickets' + qs(params)); return { data: r.data.map(normTicket), meta: r.meta }; },
    get: async (id) => normTicket(await http('/tickets/' + id)),
    // Idempotency-Key: the caller passes the same key when it retries the same payload (double click, flaky network).
    create: async (payload, key = uuid()) => normTicket(await http('/tickets', { method: 'POST', body: payload, headers: { 'Idempotency-Key': key } })),
    // Only while SUBMITTED. Quantities / removing lines; prices are locked server-side. Pass ticket.version to detect races.
    updateItems: async (id, items, version) => normTicket(await http(`/tickets/${id}/items`, { method: 'PATCH', body: { items, ...(version ? { version } : {}) } })),
    cancel: async (id, reason, version) => normTicket(await http(`/tickets/${id}/cancel`, { method: 'POST', body: { ...(reason ? { reason } : {}), ...(version ? { version } : {}) } })),
    async receipt(id) { const r = await http(`/tickets/${id}/receipt`); return { ...r, ticket: normTicket(r.ticket) }; },
  },
};
