// ---- valyuta: serverə məxsusdur (DEFAULT_CURRENCY sistem parametri, GET /me ilə qaytarılır) ----
let CURRENCY = 'AZN';
export const setCurrency = (c) => { if (c) CURRENCY = c; };
export const getCurrency = () => CURRENCY;
const SYMBOL = { AZN: '₼', USD: '$', EUR: '€', GBP: '£', TRY: '₺', RUB: '₽' };
const NF = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const amount = (v) => NF.format(Number(v || 0));
export const currencySymbol = (cur) => { const c = cur || CURRENCY; return SYMBOL[c] || c; };
export const money = (v, cur) => `${amount(v)} ${currencySymbol(cur)}`;

const MONTHS_AZ = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avqust',
  'sentyabr',
  'oktyabr',
  'noyabr',
  'dekabr',
];
export function date(d, time = false) {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  const base = `${dt.getDate()} ${MONTHS_AZ[dt.getMonth()]} ${dt.getFullYear()}`;
  if (!time) return base;
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${base}, ${hh}:${mm}`;
}
export const STATUS = { SUBMITTED: 'Göndərilib', ACCEPTED: 'Qəbul edilib', READY: 'Götürülməyə hazırdır', FULFILLED: 'Tamamlanıb', REJECTED: 'Rədd edilib', CANCELLED: 'Ləğv edilib', DISCONTINUED: 'İstehsaldan çıxarılıb' };
export const COND = { NEW: 'Yeni', USED: 'İşlənmiş', REFURBISHED: 'Bərpa olunmuş', OEM_GENUINE: 'Orijinal (OEM)', AFTERMARKET: 'Analoq' };
export const ENTRY = { CREDIT_SALE: 'Nisyə satış', PAYMENT: 'Ödəniş', ADJUSTMENT: 'Düzəliş', WRITE_OFF: 'Silinmə' };
export const PAY = { CASH: 'Tam ödənilib', CREDIT: 'Nisyə', PART_PAYMENT: 'Qismən ödəniş' };
export const METHOD = { CASH: 'nağd', BANK_TRANSFER: 'bank köçürməsi', POS: 'POS', OTHER: 'digər' };
// Super istifadəçi yalnız SUBMITTED və ya ACCEPTED sifarişləri ləğv edə bilər (backend bu rol üçün READY-ni rədd edir).
export const canCancel = (t) => t.status === 'SUBMITTED' || t.status === 'ACCEPTED';
// Sifarişin tərkibini yalnız filial onu qəbul etməyənə qədər dəyişmək olar.
export const canEdit = (t) => t.status === 'SUBMITTED';
export const isE164 = (s) => /^\+[1-9]\d{7,14}$/.test(s);
export const MAX_LINES = 100; // POST /tickets ən çox 100 sətir qəbul edir
export const MAX_QTY = 10000;

// opening_hours filialda sərbəst JSON-dur, məs. { mon_sat: '09:00-19:00', sun: '10:00-17:00' }
const DAYS = { mon_sat: 'B.e.–Şən.', mon_fri: 'B.e.–Cümə', sat: 'Şən.', sun: 'Baz.', mon: 'B.e.', tue: 'Ç.a.', wed: 'Çər.', thu: 'C.a.', fri: 'Cümə' };
export function hours(oh) {
  if (!oh) return '';
  if (typeof oh === 'string') return oh;
  return Object.entries(oh).map(([k, v]) => `${DAYS[k] || k} ${typeof v === 'string' ? v : JSON.stringify(v)}`).join(' · ');
}

// Telefon: +994706002756 -> 070 600 27 56 ; WhatsApp linki: https://wa.me/994706002756
export function fmtPhone(p) {
  const d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('994') && d.length === 12) { const l = '0' + d.slice(3); return `${l.slice(0, 3)} ${l.slice(3, 6)} ${l.slice(6, 8)} ${l.slice(8)}`; }
  return p || '';
}
export const waLink = (p) => `https://wa.me/${String(p || '').replace(/\D/g, '')}`;

// Backend xəta kodları -> Azərbaycan dilində mesaj (kod tanınmırsa serverin mesajı göstərilir)
const ERR = {
  NETWORK_ERROR: 'Serverə qoşulmaq mümkün olmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.',
  SERVER_UNAVAILABLE: 'Server cavab vermir. Zəhmət olmasa bir azdan yenidən cəhd edin.',
  UNAUTHORIZED: 'Sessiya başa çatıb. Yenidən daxil olun.',
  TOKEN_EXPIRED: 'Sessiya başa çatıb. Yenidən daxil olun.',
  INVALID_CREDENTIALS: 'Telefon nömrəsi və ya şifrə yanlışdır.',
  INVALID_PASSWORD: 'Cari şifrə yanlışdır.',
  ACCOUNT_SUSPENDED: 'Bu hesab blok olunub. Zəhmət olmasa Elxan Avto ilə əlaqə saxlayın.',
  NOT_FOUND: 'Məlumat tapılmadı.',
  INSUFFICIENT_STOCK: 'Anbarda kifayət qədər mal yoxdur.',
  PART_UNAVAILABLE: 'Bu mal artıq sifariş üçün əlçatan deyil.',
  PART_DISCONTINUED: 'Bu mal istehsaldan çıxarılıb.',
  BRANCH_INACTIVE: 'Bu filial hazırda sifariş qəbul etmir.',
  IDEMPOTENCY_IN_PROGRESS: 'Əvvəlki göndərişiniz hələ emal olunur.',
  INVALID_STATE_TRANSITION: 'Sifarişin cari statusunda bu əməliyyat mümkün deyil.',
  VERSION_CONFLICT: 'Sifariş indicə yeniləndi. Yoxlayıb yenidən cəhd edin.',
};
export function errText(e) {
  if (!e) return '';
  if (e.code === 'VALIDATION_ERROR') return 'Daxil edilən məlumatlarda xəta var' + (Array.isArray(e.details) && e.details.length ? ': ' + e.details.map((d) => (d.field ? `${d.field} – ${d.message}` : d.message)).join('; ') : '.');
  return ERR[e.code] || e.message || String(e);
}
