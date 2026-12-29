// MOCK service — same interface as api.js. Used when VITE_USE_MOCK !== 'false'.
// Demo login: +994501234567 / demo1234   (suspended: +994500000000 / demo1234)
import { ApiError } from './http.js';
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 250));
const BR = [{ id: 'b1', name: 'Elit', address_line: '8 Noyabr prospekti', city: 'Bakı', phone_number: '+994706002756', opening_hours: { mon_sat: '09:00-19:00', sun: '10:00-17:00' } }, { id: 'b2', name: 'Çobanzadə', address_line: 'Çobanzadə qəs., Əhmədli yolu', city: 'Bakı', phone_number: '+994507002756', opening_hours: { mon_sat: '09:00-18:00' } }, { id: 'b3', name: 'Sumqayıt', address_line: 'Sülh küç. 12', city: 'Sumqayıt', phone_number: '+994557002756', opening_hours: null }];
const RAW = [
  // [ad, oem, sku, brend, marka, model, kateqoriya, vəziyyət, qiymət, status]
  ['Ön əyləc kolodkası dəsti', '04465-02220', 'BRK-001', 'BREMBO', 'Toyota', 'Corolla', 'brakes', 'NEW', 38.5, 'ACTIVE'],
  ['Yağ filteri', '15208-65F0E', 'FLT-014', 'DENSO', 'Nissan', 'Qashqai', 'filters', 'AFTERMARKET', 6.2, 'ACTIVE'],
  ['Zamanlama qayışı dəsti', '13568-09130', 'ENG-107', 'GATES', 'Toyota', 'Camry', 'engine', 'OEM_GENUINE', 112, 'ACTIVE'],
  ['Ön sol amortizator', '54303-EB70A', 'SUS-221', 'BOSCH', 'Nissan', 'Navara', 'suspension', 'NEW', 74, 'ACTIVE'],
  ['Generator 120A', '37300-2B100', 'ELE-330', 'DENSO', 'Hyundai', 'Elantra', 'electrical', 'REFURBISHED', 96, 'ACTIVE'],
  ['Sağ far (komplekt)', '92102-2S000', 'LGT-052', 'HYU-KIA', 'Hyundai', 'Tucson', 'electrical', 'USED', 120, 'ACTIVE'],
  ['Hava filteri', '17801-0H050', 'FLT-022', 'TOYOTA', 'Toyota', 'Camry', 'filters', 'NEW', 8.9, 'ACTIVE'],
  ['Svecə (iridium)', '90919-01253', 'ENG-018', 'DENSO', 'Toyota', 'Corolla', 'engine', 'OEM_GENUINE', 9.5, 'ACTIVE'],
  ['Arxa əyləc diski', '58411-2S000', 'BRK-044', 'BREMBO', 'Hyundai', 'Tucson', 'brakes', 'NEW', 52, 'ACTIVE'],
  ['Radiator, alüminium', '21460-JD000', 'COO-009', 'NISSAN', 'Nissan', 'Qashqai', 'cooling', 'AFTERMARKET', 145, 'ACTIVE'],
  ['Mufta dəsti (istehsaldan çıxıb)', '30210-4M400', 'TRN-003', 'NISSAN', 'Nissan', 'Almera', 'transmission', 'NEW', 160, 'DISCONTINUED'],
  ['Ön təkər podşipniki', '40202-JD000', 'SUS-310', 'NSK', 'Nissan', 'Qashqai', 'suspension', 'NEW', 29, 'ACTIVE'],
  ['Yağ filteri', '26300-35505', 'FLT-101', 'HYU-KIA', 'Hyundai', 'Accent', 'filters', 'OEM_GENUINE', 7.45, 'ACTIVE'],
  ['Yağ filtr', 'FGSO1005', 'FLT-102', 'FOLGEL', 'Kia', 'Rio', 'filters', 'AFTERMARKET', 3.42, 'ACTIVE'],
];
const TR = { ə: 'e', ö: 'o', ü: 'u', ı: 'i', ş: 's', ç: 'c', ğ: 'g' };
const slug = (s) => s.toLowerCase().replace(/[əöüışçğ]/g, (c) => TR[c]).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const PARTS = RAW.map(([name, oem, sku, brand, make, model, category, condition, p, status], i) => ({
  id: 'p' + (i + 1), slug: slug(name + ' ' + sku), name, oem_number: oem, sku, make, model, category, condition, status, brand,
  wholesale_price: p, image_url: null,
  year_from: 2008 + (i % 5), year_to: 2016 + (i % 6), description: `${name} — ${make} ${model} üçün. Topdansatış təchizatı, qalıq filiallar üzrə saxlanılır.`,
  fitments: [{ make, model, year_from: 2008 + (i % 5), year_to: 2016 + (i % 6) }],
}));
// Kataloq nümunəsindəki qalıqlar: [Elit, Çobanzadə, Sumqayıt]
const FIXED = { p13: [10, 10, 10], p14: [10, 0, 3] };
const avail = (pid) => BR.map((b, j) => ({ branch_id: b.id, branch_name: b.name, available_quantity: PARTS.find((p) => p.id === pid)?.status === 'DISCONTINUED' ? 0 : FIXED[pid] ? FIXED[pid][j] : ((+pid.slice(1) * (j + 3) * 7) % 13), incoming_quantity: FIXED[pid] ? 0 : (+pid.slice(1) + j) % 4 === 0 ? 5 : 0 }));
const iso = (d) => new Date(Date.now() - d * 864e5).toISOString();
let TICKETS = [
  mk('ELT-261029-0042', 'b1', 'FULFILLED', [['p1', 2], ['p7', 3]], 21),
  mk('CBZ-261030-0007', 'b2', 'READY', [['p3', 1]], 4),
  mk('ELT-261101-0013', 'b1', 'ACCEPTED', [['p2', 10], ['p12', 4]], 2),
  mk('SMG-261102-0003', 'b3', 'SUBMITTED', [['p8', 8]], 1),
  mk('ELT-261015-0019', 'b1', 'REJECTED', [['p5', 1]], 18, 'Mal emalatxanada yoxlanılır.'),
  mk('CBZ-261010-0002', 'b2', 'CANCELLED', [['p4', 2]], 24),
];
function mk(num, bid, status, lines, daysAgo, rejection_reason = null) {
  const items = lines.map(([pid, q]) => { const p = PARTS.find((x) => x.id === pid); return { id: num + pid, part_id: pid, part_name_snapshot: p.name, sku_snapshot: p.sku, oem_snapshot: p.oem_number, quantity: q, sold_for_price: p.wholesale_price, line_total: +(p.wholesale_price * q).toFixed(2) }; });
  const br = BR.find((b) => b.id === bid);
  return { id: 't-' + num, ticket_number: num, branch_id: bid, branch_name: br.name, branch: br, version: 1, payment_type: status === 'FULFILLED' ? 'PART_PAYMENT' : null, amount_paid: status === 'FULFILLED' ? 50 : 0, amount_on_credit: status === 'FULFILLED' ? +(items.reduce((s, i) => s + i.line_total, 0) - 50).toFixed(2) : 0, refund_due: 0, status, currency: 'AZN', items, total_amount: +items.reduce((s, i) => s + i.line_total, 0).toFixed(2), customer_note: null, rejection_reason, submitted_at: iso(daysAgo), created_at: iso(daysAgo), ready_at: ['READY', 'FULFILLED'].includes(status) ? iso(daysAgo - 0.8) : null, accepted_at: ['ACCEPTED', 'READY', 'FULFILLED'].includes(status) ? iso(daysAgo - 0.5) : null, fulfilled_at: status === 'FULFILLED' ? iso(daysAgo - 1) : null, cancelled_at: status === 'CANCELLED' ? iso(daysAgo - 1) : null };
}
let ME = { id: 'u1', role: 'SUPER_USER', status: 'ACTIVE', phone_number: '+994501234567', full_name: 'Rəşad Məmmədov', email: 'resad@avtoservis.az', shop_name: 'Məmmədov Avto Servis', address_line: 'Nizami küç. 12', city: 'Bakı', region: 'Abşeron', country: 'Azərbaycan', tax_id: '1234567890' };
let PASS = 'demo1234';
const LEDGER = [
  { id: 4, created_at: iso(3), entry_type: 'PAYMENT', direction: 'CREDIT', amount: 150, method: 'CASH', branch_name: 'Elit', balance_after: 410 },
  { id: 3, created_at: iso(21), entry_type: 'PAYMENT', direction: 'CREDIT', amount: 100, method: 'BANK_TRANSFER', branch_name: 'Çobanzadə', balance_after: 560 },
  { id: 2, created_at: iso(21), entry_type: 'CREDIT_SALE', direction: 'DEBIT', amount: 160.4, method: null, branch_name: 'Elit', ticket_id: 't-ELT-261029-0042', ticket_number: 'ELT-261029-0042', balance_after: 660 },
  { id: 1, created_at: iso(45), entry_type: 'CREDIT_SALE', direction: 'DEBIT', amount: 499.6, method: null, branch_name: 'Sumqayıt', balance_after: 499.6 },
];
const authed = () => { if (!sessionStorage.getItem('mock_session')) throw new ApiError(401, 'UNAUTHORIZED', 'Sessiya başa çatıb'); };

export const mockApi = {
  auth: {
    async login(phone, pw) {
      await wait(0);
      if (phone === '+994500000000' && pw === 'demo1234') throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'Hesab bloklanıb');
      if (phone !== ME.phone_number || pw !== PASS) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Telefon nömrəsi və ya şifrə yanlışdır');
      sessionStorage.setItem('mock_session', '1'); return { access_token: 'mock-token' };
    },
    async refresh() { authed(); return { access_token: 'mock-token' }; },
    async logout() { sessionStorage.removeItem('mock_session'); },
    async changePassword(cur, next) { await wait(0); if (cur !== PASS) throw new ApiError(422, 'INVALID_PASSWORD', 'Cari şifrə yanlışdır'); PASS = next; },
  },
  me: {
    async get() { authed(); return wait(ME); },
    async update(b) { authed(); ME = { ...ME, ...b }; return wait(ME); },
    async dashboard() {
      authed();
      const byStatus = (st) => TICKETS.filter((t) => t.status === st);
      const fulfilled = byStatus('FULFILLED');
      const fulfilledSum = +fulfilled.reduce((s, t) => s + t.total_amount, 0).toFixed(2);
      const paid30d = +LEDGER.filter((e) => e.entry_type === 'PAYMENT').reduce((s, e) => s + e.amount, 0).toFixed(2);
      return wait({
        currency: 'AZN',
        profile_complete: Boolean(ME.shop_name),
        financials: {
          debt_balance: 410,
          last_payment_at: LEDGER[0].created_at,
          last_payment_amount: LEDGER[0].amount,
          total_paid_30d: paid30d,
          is_flagged_for_review: false,
        },
        orders_summary: {
          active_count: byStatus('SUBMITTED').length + byStatus('ACCEPTED').length + byStatus('READY').length,
          submitted_count: byStatus('SUBMITTED').length,
          accepted_count: byStatus('ACCEPTED').length,
          ready_count: byStatus('READY').length,
          fulfilled_count: fulfilled.length,
          cancelled_count: byStatus('CANCELLED').length + byStatus('REJECTED').length,
          fulfilled_30d_count: fulfilled.length,
          fulfilled_30d_amount: fulfilledSum,
          lifetime_fulfilled_amount: fulfilledSum,
          wholesale_savings_total: 64.5,
        },
        recent_tickets: TICKETS.slice(0, 5).map((t) => ({
          id: t.id,
          ticket_number: t.ticket_number,
          status: t.status,
          source: 'ONLINE',
          currency: t.currency,
          total_amount: t.total_amount,
          branch_name: t.branch_name,
          branch_code: t.branch_id.toUpperCase(),
          items_count: t.items.length,
          units_count: t.items.reduce((s, i) => s + i.quantity, 0),
          created_at: t.created_at,
          ready_at: t.ready_at,
        })),
        recent_ledger: LEDGER.slice(0, 4).map((e) => ({
          id: String(e.id),
          entry_type: e.entry_type,
          direction: e.direction,
          amount: e.amount,
          method: e.method,
          balance_after: e.balance_after,
          branch_name: e.branch_name,
          ticket_id: e.ticket_id ?? null,
          ticket_number: e.ticket_number ?? null,
          created_at: e.created_at,
        })),
        top_ordered_parts: PARTS.slice(0, 4).map((p, idx) => ({
          part_id: p.id,
          slug: p.slug,
          name: p.name,
          sku: p.sku,
          oem_number: p.oem_number,
          wholesale_price: p.wholesale_price,
          in_stock: true,
          ordered_units: 12 - idx * 2,
          orders_count: 2,
        })),
      });
    },
    async debt({ page = 1, pageSize = 25, entry_type } = {}) { authed(); const r = LEDGER.filter((e) => !entry_type || e.entry_type === entry_type); return wait({ debt_balance: 410, currency: 'AZN', last_payment_at: LEDGER[0].created_at, ledger: r.slice((page - 1) * pageSize, page * pageSize), meta: { total: r.length, page, pageSize } }); },
  },
  branches: { async list() { authed(); return wait(BR); } },
  catalog: {
    async filters() {
      const makes = [...new Set(PARTS.map((p) => p.make))].map((m) => ({ name: m, slug: slug(m), models: [...new Set(PARTS.filter((p) => p.make === m).map((p) => p.model))].map((n) => ({ name: n, slug: slug(n) })) }));
      const categories = [...new Set(PARTS.map((p) => p.category))].map((c) => ({ name: c[0].toUpperCase() + c.slice(1), slug: c }));
      const years = { min: Math.min(...PARTS.map((p) => p.year_from)), max: Math.max(...PARTS.map((p) => p.year_to)) };
      const conditions = [...new Set(PARTS.map((p) => p.condition))];
      return wait({ makes, categories, years, conditions });
    },
    async parts({ q = '', make, model, year, category, condition, in_stock, page = 1, pageSize = 12 } = {}) {
      authed();
      const n = q.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      const baseFiltered = PARTS.filter((p) => (!make || slug(p.make) === make) && (!model || slug(p.model) === model) && (!category || p.category === category) && (!condition || p.condition === condition) && (!year || (+year >= p.year_from && +year <= p.year_to)) && (!in_stock || avail(p.id).some((a) => a.available_quantity > 0)));
      let r = baseFiltered;
      if (n) {
        const direct = [];
        const alt = [];
        for (const p of baseFiltered) {
          const isDirect = [p.name, p.oem_number, p.sku, p.brand].some((s) =>
            String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(n)
          );
          if (isDirect) {
            direct.push({ ...p, is_alt_oem_match: false, matched_alt_oem: null });
          } else {
            const hit = (p.alt_part_numbers || []).find((c) =>
              String(c || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(n)
            );
            if (hit) {
              alt.push({ ...p, is_alt_oem_match: true, matched_alt_oem: hit });
            }
          }
        }
        r = [...direct, ...alt];
      }
      return wait({ data: r.slice((page - 1) * pageSize, page * pageSize), meta: { total: r.length } });
    },
    async part(id) { authed(); const p = PARTS.find((x) => x.slug === id || x.id === id); if (!p) throw new ApiError(404, 'NOT_FOUND', 'Mal tapılmadı'); return wait(p); },
    async availability(id) { authed(); return wait(avail(id)); },
  },
  tickets: {
    async list({ status, page = 1, pageSize = 25 } = {}) { authed(); const r = TICKETS.filter((t) => !status || t.status === status); return wait({ data: r.slice((page - 1) * pageSize, page * pageSize), meta: { total: r.length } }); },
    async get(id) { authed(); const t = TICKETS.find((x) => x.id === id); if (!t) throw new ApiError(404, 'NOT_FOUND', 'Sifariş tapılmadı'); return wait(t); },
    async create({ branch_id, items, customer_note }, _key) {
      authed(); await wait(0);
      for (const it of items) { const p = PARTS.find((x) => x.id === it.part_id); const a = avail(it.part_id).find((x) => x.branch_id === branch_id)?.available_quantity ?? 0; if (p.status !== 'ACTIVE') throw new ApiError(409, 'PART_DISCONTINUED', `${p.name} istehsaldan çıxarılıb`); if (it.quantity > a) throw new ApiError(409, 'INSUFFICIENT_STOCK', `${p.sku} kodlu mal üçün stok kifayət etmir`); }
      const t = mk(`${branch_id.toUpperCase()}-${Date.now().toString().slice(-6)}`, branch_id, 'SUBMITTED', items.map((i) => [i.part_id, i.quantity]), 0);
      t.customer_note = customer_note || null; TICKETS = [t, ...TICKETS]; return t;
    },
    async updateItems(id, items) {
      authed(); await wait(0); const t = TICKETS.find((x) => x.id === id);
      if (t.status !== 'SUBMITTED') throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Sifarişin tərkibini yalnız SUBMITTED statusunda dəyişmək olar');
      t.items = items.map((i) => { const p = PARTS.find((x) => x.id === i.part_id); const prev = t.items.find((x) => x.part_id === i.part_id); return { id: t.ticket_number + i.part_id, part_id: i.part_id, part_name_snapshot: p.name, sku_snapshot: p.sku, oem_snapshot: p.oem_number, quantity: i.quantity, sold_for_price: prev?.sold_for_price ?? p.wholesale_price, line_total: +((prev?.sold_for_price ?? p.wholesale_price) * i.quantity).toFixed(2) }; });
      t.total_amount = +t.items.reduce((s, i) => s + i.line_total, 0).toFixed(2); t.version += 1; return structuredClone(t);
    },
    async receipt(id) {
      authed(); const t = TICKETS.find((x) => x.id === id); if (!t) throw new ApiError(404, 'NOT_FOUND', 'Sifariş tapılmadı');
      return wait({ receipt_number: 'RCP-' + t.ticket_number, generated_at: new Date().toISOString(), document_type: t.status === 'FULFILLED' ? 'RECEIPT_INVOICE' : 'PROFORMA_ORDER', branch: t.branch, customer: { type: 'SUPER_USER', full_name: ME.full_name, phone_number: ME.phone_number, shop_name: ME.shop_name }, ticket: t });
    },
    async cancel(id, reason) {
      authed(); await wait(0); const t = TICKETS.find((x) => x.id === id);
      if (!['SUBMITTED', 'ACCEPTED'].includes(t.status)) throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Bu sifariş artıq ləğv edilə bilməz');
      t.status = 'CANCELLED'; t.cancel_reason = reason || null; t.cancelled_at = new Date().toISOString(); return structuredClone(t);
    },
  },
};
