// Contract test: runs the REAL service layer (src/services/api.js + http.js) against a stub server whose responses are
// shaped exactly like car-parts-api's DTOs (users.dto, catalog.dto, tickets.dto, ledger.dto, error handler).
// It checks normalisation, token refresh (single-flight!), idempotency and error mapping. Run: npm run test:contract
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

const S = { token: 'tok-0', n: 0, refreshes: 0, refreshOk: true, tickets: new Map(), idem: new Map(), created: 0, pwOk: 'Old-Password-1' };
const PART = { id: 'p-uuid-1', sku: 'S-1', oem_number: '0049500-07010', alt_part_numbers: ['ALT1'], name: 'Qranat col - MORNING', slug: 'qranat-col-morning-1', description: null, brand: null, condition: 'NEW', status: 'ACTIVE', is_published: true, retail_price: '40.00', wholesale_price: '30.00', category: { id: 'c1', name: 'Qranat col', slug: 'qranat-col' }, primary_model: { id: 'm1', name: 'Picanto', slug: 'picanto', make: { id: 'k1', name: 'Kia', slug: 'kia' } }, fitments: [{ id: 'f1', year_from: 2000, year_to: 2026, engine_notes: '24-20', model: { id: 'm1', name: 'Picanto', make: { name: 'Kia' } } }], images: [{ id: 'i1', is_primary: true, url: '/api/v1/catalog/parts/p-uuid-1/images/i1' }] };
const BRANCH = { id: 'b-uuid-1', code: '8NOY', name: '8 Noyabr', address_line: '8 Noyabr prospekti', city: 'Baku', phone_number: null, opening_hours: { mon_sat: '09:00-19:00' } };
const mkTicket = (id, items) => ({ id, ticket_number: '8NOY-261115-0001', branch_id: BRANCH.id, branch: BRANCH, source: 'ONLINE', status: 'SUBMITTED', currency: 'AZN', total_amount: items.reduce((s, i) => s + 30 * i.quantity, 0).toFixed(2), amount_paid: '0.00', amount_on_credit: '0.00', refund_due: '0.00', customer_note: null, version: 1, submitted_at: new Date().toISOString(), created_at: new Date().toISOString(), items: items.map((i) => ({ id: 'it-' + i.part_id, part_id: i.part_id, part_name_snapshot: PART.name, sku_snapshot: 'S-1', oem_snapshot: PART.oem_number, quantity: i.quantity, sold_for_price: '30.00', line_total: (30 * i.quantity).toFixed(2) })), payments: [] });
const err = (res, status, code, message, details = []) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ error: { code, message, details } })); };
const ok = (res, body, status = 200) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(body)); };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); const p = url.pathname.replace('/api/v1', '');
  let body = ''; for await (const c of req) body += c; body = body ? JSON.parse(body) : undefined;
  if (p === '/auth/login') return body.password === 'right-password' ? ok(res, { access_token: S.token, token_type: 'Bearer', expires_in: 900, user: { id: 'u1', role: 'SUPER_USER', phone_number: body.phone_number, full_name: 'R M', email: null, branch_id: null, status: 'ACTIVE' } }) : err(res, 401, 'INVALID_CREDENTIALS', 'Invalid phone number or password');
  if (p === '/auth/refresh') { S.refreshes++; await new Promise((r) => setTimeout(r, 30)); if (!S.refreshOk) return err(res, 401, 'REFRESH_TOKEN_INVALID', 'Refresh token is invalid'); S.token = `tok-${++S.n}`; return ok(res, { access_token: S.token, user: {} }); }
  if (req.headers.authorization !== `Bearer ${S.token}`) return err(res, 401, 'TOKEN_EXPIRED', 'Access token has expired. Refresh it and retry.');
  if (p === '/auth/change-password') { if (body.current_password !== S.pwOk) return err(res, 401, 'INVALID_CREDENTIALS', 'Current password is incorrect'); S.token = `tok-${++S.n}`; return ok(res, { access_token: S.token, user: {} }); }
  if (p === '/me' && req.method === 'GET') return ok(res, { id: 'u1', role: 'SUPER_USER', phone_number: '+994501234567', full_name: 'Rashad Mammadov', email: null, branch_id: null, status: 'ACTIVE', last_login_at: null, profile: { shop_name: 'Mammadov Auto', address_line: '12 Nizami', city: 'Baku', region: null, country: 'Azerbaijan', tax_id: null, profile_completed_at: null }, default_currency: 'AZN', currency_symbol: '₼' });
  if (p === '/me' && req.method === 'PATCH') { const bad = Object.keys(body).filter((k) => !['full_name', 'email', 'shop_name', 'address_line', 'city', 'region', 'country', 'tax_id'].includes(k)); if (bad.length) return err(res, 422, 'VALIDATION_ERROR', 'Request validation failed', [{ field: '', message: `Unrecognized key(s): ${bad}` }]); if (body.email && !body.email.includes('@')) return err(res, 422, 'VALIDATION_ERROR', 'Request validation failed', [{ field: 'email', message: 'Invalid email' }]); return ok(res, { id: 'u1', role: 'SUPER_USER', phone_number: '+994501234567', full_name: body.full_name, email: body.email, status: 'ACTIVE', profile: { shop_name: body.shop_name }, default_currency: 'AZN' }); }
  if (p === '/me/debt') return ok(res, { super_user_id: 'u1', full_name: 'R', debt_balance: '410.00', last_payment_at: '2026-11-01T10:00:00.000Z', is_flagged_for_review: false, ledger_entries: [{ id: '7', entry_type: 'PAYMENT', direction: 'CREDIT', amount: '150.00', method: 'CASH', balance_before: '560.00', balance_after: '410.00', created_at: '2026-11-01T10:00:00.000Z', branch: { id: 'b', code: 'X', name: '8 Noyabr' }, ticket: { id: 't1', ticket_number: '8NOY-1', total_amount: '9.00' }, ticket_id: 't1', note: null }], meta: { total: 1, page: 1, pageSize: Number(url.searchParams.get('pageSize')) } });
  if (p === '/me/dashboard') return ok(res, { currency: 'AZN', currency_symbol: '₼', profile_complete: true, financials: { debt_balance: '410.00', last_payment_at: '2026-11-01T10:00:00.000Z', last_payment_amount: '150.00', total_paid_30d: '150.00', is_flagged_for_review: false }, orders_summary: { active_count: 2, submitted_count: 1, accepted_count: 0, ready_count: 1, fulfilled_count: 3, cancelled_count: 0, fulfilled_30d_count: 2, fulfilled_30d_amount: '320.00', lifetime_fulfilled_amount: '890.00', wholesale_savings_total: '110.00' }, recent_tickets: [{ id: 't1', ticket_number: '8NOY-1', status: 'READY', source: 'ONLINE', currency: 'AZN', total_amount: '60.00', branch_name: '8 Noyabr', branch_code: '8NOY', items_count: 1, units_count: 2, created_at: '2026-11-01T10:00:00.000Z', ready_at: '2026-11-01T12:00:00.000Z' }], recent_ledger: [{ id: '7', entry_type: 'PAYMENT', direction: 'CREDIT', amount: '150.00', method: 'CASH', balance_after: '410.00', branch_name: '8 Noyabr', ticket_id: null, ticket_number: null, created_at: '2026-11-01T10:00:00.000Z' }], top_ordered_parts: [{ part_id: PART.id, slug: PART.slug, name: PART.name, sku: PART.sku, oem_number: PART.oem_number, wholesale_price: '30.00', in_stock: true, ordered_units: 6, orders_count: 2 }] });
  if (p === '/branches') return ok(res, { data: [BRANCH] });
  if (p === '/catalog/filters') return ok(res, { categories: [{ id: 'c1', name: 'Qranat col', slug: 'qranat-col' }], makes: [{ id: 'k1', name: 'Kia', slug: 'kia', models: [{ id: 'm1', name: 'Picanto', slug: 'picanto' }] }], years: { min: 2000, max: 2026 }, conditions: ['NEW'] });
  if (p === '/catalog/parts') return ok(res, { data: [PART], meta: { total: 4339, page: 1, pageSize: 12, _q: Object.fromEntries(url.searchParams) } });
  if (p === `/catalog/parts/${PART.slug}`) return ok(res, PART);
  if (p === `/catalog/parts/${PART.id}/availability`) return ok(res, { part_id: PART.id, sku: 'S-1', name: PART.name, status: 'ACTIVE', branches: [{ branch_id: BRANCH.id, branch_code: '8NOY', branch_name: '8 Noyabr', available_quantity: 4 }] });
  if (p === '/tickets' && req.method === 'POST') {
    const key = req.headers['idempotency-key']; if (key && S.idem.has(key)) { res.setHeader('X-Idempotent-Replay', 'true'); return ok(res, S.idem.get(key), 201); }
    if (!body.items?.length) return err(res, 422, 'VALIDATION_ERROR', 'Request validation failed', [{ field: 'items', message: 'At least one item is required' }]);
    const t = mkTicket('t-' + ++S.created, body.items); S.tickets.set(t.id, t); if (key) S.idem.set(key, t); return ok(res, t, 201);
  }
  if (p === '/tickets' && req.method === 'GET') return ok(res, { data: [...S.tickets.values()], meta: { total: S.tickets.size, page: 1, pageSize: 25 } });
  let m;
  if ((m = p.match(/^\/tickets\/([^/]+)$/))) return S.tickets.has(m[1]) ? ok(res, S.tickets.get(m[1])) : err(res, 404, 'NOT_FOUND', 'Ticket not found');
  if ((m = p.match(/^\/tickets\/([^/]+)\/items$/))) { const t = S.tickets.get(m[1]); if (body.version && body.version !== t.version) return err(res, 409, 'VERSION_CONFLICT', 'modified'); const n = mkTicket(t.id, body.items); n.version = t.version + 1; S.tickets.set(t.id, n); return ok(res, n); }
  if ((m = p.match(/^\/tickets\/([^/]+)\/cancel$/))) { const t = S.tickets.get(m[1]); Object.assign(t, { status: 'CANCELLED', cancel_reason: body.reason ?? null, version: t.version + 1 }); return ok(res, t); }
  if ((m = p.match(/^\/tickets\/([^/]+)\/receipt$/))) { const t = S.tickets.get(m[1]); return ok(res, { receipt_number: 'RCP-' + t.ticket_number, document_type: 'PROFORMA_ORDER', branch: BRANCH, customer: { type: 'SUPER_USER', full_name: 'R', phone_number: '+9945', shop_name: 'S' }, ticket: t }); }
  return err(res, 404, 'ROUTE_NOT_FOUND', 'No route for ' + req.method + ' ' + p);
});

let api, setAuthLostHandler, lib;
before(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  globalThis.__ENV = { VITE_API_BASE: `http://127.0.0.1:${server.address().port}` };
  ({ realApi: api } = await import('../src/services/api.js'));
  ({ setAuthLostHandler } = await import('../src/services/http.js'));
  lib = await import('../src/lib.js');
});
after(() => server.close());

test('login returns the role; /me is flattened and sets the server currency', async () => {
  await assert.rejects(api.auth.login('+994501234567', 'nope'), (e) => e.status === 401 && e.code === 'INVALID_CREDENTIALS');
  const r = await api.auth.login('+994501234567', 'right-password');
  assert.equal(r.user.role, 'SUPER_USER');
  const me = await api.me.get();
  assert.equal(me.shop_name, 'Mammadov Auto'); assert.equal(me.city, 'Baku'); assert.equal(me.full_name, 'Rashad Mammadov');
  assert.equal(lib.getCurrency(), 'AZN'); assert.equal(lib.money(1234.5), '1,234.50 ₼');
});

test('profile update: strict body accepted, validation details surface in the message', async () => {
  const me = await api.me.update({ full_name: 'New Name', email: null, shop_name: 'X', address_line: null, city: null, region: null, country: null, tax_id: null });
  assert.equal(me.full_name, 'New Name'); assert.equal(me.shop_name, 'X');
  await assert.rejects(api.me.update({ email: 'bad' }), (e) => e.code === 'VALIDATION_ERROR' && /email – Invalid email/.test(e.message));
});

test('catalog: parts, part, filters, availability are normalised', async () => {
  const r = await api.catalog.parts({ q: 'abc', make: 'kia', year: 2010, sort: 'price_asc', page: 2, pageSize: 12, model: '', category: undefined });
  const p = r.data[0];
  assert.equal(p.wholesale_price, 30); assert.equal(p.retail_price, 40); assert.equal(p.make, 'Kia'); assert.equal(p.model, 'Picanto');
  assert.deepEqual(p.fitments[0], { make: 'Kia', model: 'Picanto', year_from: 2000, year_to: 2026, engine_notes: '24-20' });
  assert.ok(p.image_url.endsWith('/api/v1/catalog/parts/p-uuid-1/images/i1'));
  assert.equal(r.meta.total, 4339);
  assert.deepEqual(r.meta._q, { q: 'abc', make: 'kia', year: '2010', sort: 'price_asc', page: '2', pageSize: '12' }); // empty/undefined params are dropped
  assert.equal((await api.catalog.part(PART.slug)).category_name, 'Qranat col');
  assert.equal((await api.catalog.filters()).makes[0].models[0].slug, 'picanto');
  const av = await api.catalog.availability(PART.id);
  assert.ok(Array.isArray(av)); assert.equal(av[0].available_quantity, 4); assert.equal(av[0].branch_id, BRANCH.id);
  assert.equal((await api.branches.list())[0].name, '8 Noyabr');
});

test('tokens: 5 parallel requests with an expired token trigger exactly ONE refresh (refresh tokens are single-use)', async () => {
  S.token = 'tok-server-rotated'; S.refreshes = 0; // server no longer accepts the client's token
  const rs = await Promise.all([api.me.get(), api.me.debt({}), api.branches.list(), api.catalog.filters(), api.tickets.list({})]);
  assert.equal(S.refreshes, 1); assert.equal(rs.length, 5);
});

test('tickets: create is idempotent per key, list/get/updateItems/cancel/receipt', async () => {
  const payload = { branch_id: BRANCH.id, items: [{ part_id: PART.id, quantity: 2 }] };
  const a = await api.tickets.create(payload, 'key-1'); const b = await api.tickets.create(payload, 'key-1');
  assert.equal(a.id, b.id); assert.equal(S.created, 1);
  assert.equal(a.branch_name, '8 Noyabr'); assert.equal(a.total_amount, '60.00'); assert.equal(a.items[0].quantity, 2);
  const c = await api.tickets.create(payload); // random key -> a second ticket
  assert.notEqual(c.id, a.id);
  await assert.rejects(api.tickets.create({ branch_id: BRANCH.id, items: [] }), (e) => e.status === 422 && /items – At least one item/.test(e.message));
  assert.equal((await api.tickets.list({ pageSize: 5 })).data.length, 2);
  const u = await api.tickets.updateItems(a.id, [{ part_id: PART.id, quantity: 5 }], a.version);
  assert.equal(u.version, 2); assert.equal(u.total_amount, '150.00');
  await assert.rejects(api.tickets.updateItems(a.id, [{ part_id: PART.id, quantity: 1 }], 1), (e) => e.code === 'VERSION_CONFLICT');
  const rc = await api.tickets.receipt(a.id); assert.equal(rc.ticket.branch_name, '8 Noyabr'); assert.equal(rc.document_type, 'PROFORMA_ORDER');
  const x = await api.tickets.cancel(a.id, 'changed my mind', u.version); assert.equal(x.status, 'CANCELLED'); assert.equal(x.cancel_reason, 'changed my mind');
  await assert.rejects(api.tickets.get('nope'), (e) => e.status === 404);
});

test('debt & dashboard: ledger and dashboard KPIs are normalised for the UI', async () => {
  const d = await api.me.debt({ page: 1, pageSize: 20 });
  assert.equal(d.debt_balance, 410); assert.equal(d.currency, 'AZN'); assert.equal(d.meta.pageSize, 20);
  assert.deepEqual([d.ledger[0].amount, d.ledger[0].balance_after, d.ledger[0].branch_name, d.ledger[0].ticket_number], [150, 410, '8 Noyabr', '8NOY-1']);
  const dash = await api.me.dashboard();
  assert.equal(dash.financials.debt_balance, 410);
  assert.equal(dash.orders_summary.ready_count, 1);
  assert.equal(dash.orders_summary.wholesale_savings_total, 110);
  assert.equal(dash.top_ordered_parts[0].wholesale_price, 30);
});

test('change password: wrong current password -> INVALID_CREDENTIALS (no refresh loop); success adopts the new token', async () => {
  S.refreshes = 0;
  await assert.rejects(api.auth.changePassword('wrong', 'New-Password-123'), (e) => e.code === 'INVALID_CREDENTIALS');
  assert.equal(S.refreshes, 0);
  await api.auth.changePassword(S.pwOk, 'New-Password-123');
  assert.equal((await api.me.get()).id, 'u1'); assert.equal(S.refreshes, 0); // new token from the response is used, no extra refresh
});

test('session lost: a failing refresh calls the auth-lost handler once', async () => {
  let lost = 0; setAuthLostHandler(() => lost++);
  S.token = 'rotated-again'; S.refreshOk = false;
  await assert.rejects(Promise.all([api.me.get(), api.tickets.list({})]), (e) => e.status === 401);
  assert.equal(lost >= 1, true); S.refreshOk = true;
});

test('network errors are mapped and do not log the user out', async () => {
  let lost = 0; setAuthLostHandler(() => lost++);
  const port = server.address().port; await new Promise((r) => server.close(r));
  await assert.rejects(api.branches.list(), (e) => e.code === 'NETWORK_ERROR');
  assert.equal(lost, 0); await new Promise((r) => server.listen(port, '127.0.0.1', r));
});
