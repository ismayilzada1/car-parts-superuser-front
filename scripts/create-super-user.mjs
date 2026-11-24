#!/usr/bin/env node
// The portal has no registration: Super Users are provisioned by an Admin (POST /api/v1/admin/super-users).
// This script does that through the real API so you can log in right away.
//
//   ADMIN_PHONE=+2348000000001 ADMIN_PASSWORD='...' npm run demo-user
//
// Admin credentials = ADMIN_PHONE / ADMIN_PASSWORD from car-parts-api/.env (they were seeded by `npm run db:setup`).
// Optional: API_URL (default http://localhost:4000), SU_PHONE, SU_PASSWORD (>= 10 chars), SU_NAME, SU_SHOP,
//           SET_CURRENCY=AZN  -> also sets the DEFAULT_CURRENCY system setting (used for new tickets and shown in the UI).
const API = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '') + '/api/v1';
const { ADMIN_PHONE, ADMIN_PASSWORD } = process.env;
const su = {
  phone_number: process.env.SU_PHONE || '+994501234567',
  temporary_password: process.env.SU_PASSWORD || 'Demo-Password-2026',
  full_name: process.env.SU_NAME || 'Rashad Mammadov',
  shop_name: process.env.SU_SHOP || 'Mammadov Auto Service',
  address_line: '12 Nizami St', city: 'Baku', region: 'Absheron', country: 'Azerbaijan',
};
if (!ADMIN_PHONE || !ADMIN_PASSWORD) { console.error('Set ADMIN_PHONE and ADMIN_PASSWORD (see car-parts-api/.env).'); process.exit(1); }

async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(API + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
    .catch(() => { console.error(`Cannot reach ${API}. Is car-parts-api running (npm run dev)?`); process.exit(1); });
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, json };
}

const login = await call('/auth/login', { method: 'POST', body: { phone_number: ADMIN_PHONE, password: ADMIN_PASSWORD } });
if (login.status !== 200) { console.error(`Admin login failed (${login.status}): ${login.json?.error?.message}`); process.exit(1); }
const token = login.json.access_token;

if (process.env.SET_CURRENCY) {
  const r = await call('/admin/settings/DEFAULT_CURRENCY', { method: 'PATCH', token, body: { value: process.env.SET_CURRENCY } });
  console.log(r.status === 200 ? `DEFAULT_CURRENCY set to ${process.env.SET_CURRENCY.toUpperCase()}` : `Could not set currency (${r.status}): ${r.json?.error?.message}`);
}

const created = await call('/admin/super-users', { method: 'POST', token, body: su });
if (created.status === 201) console.log(`Super User created.\n  phone:    ${su.phone_number}\n  password: ${su.temporary_password}`);
else if (created.status === 409) console.log(`A user with ${su.phone_number} already exists - use that account (or pass SU_PHONE=...).`);
else { console.error(`Failed (${created.status}): ${created.json?.error?.message} ${JSON.stringify(created.json?.error?.details || '')}`); process.exit(1); }
