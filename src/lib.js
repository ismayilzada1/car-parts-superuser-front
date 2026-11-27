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

// opening_hours filialda müxtəlif JSON formatlarında gələ bilər:
// 1) Real backend: { days: "Mon - Sat", mode: "different", open: "09:00", close: "19:00", schedule: [{ day: "mon", open: "09:00", close: "19:00", dayIdx: 0, isOpen: true }, ...] }
// 2) Digər formatlar: { mon_sat: '09:00-19:00', sun: '10:00-17:00' }
const DAY_LABELS = {
  mon_sat: 'Bazar ertəsi - Şənbə',
  'mon-sat': 'Bazar ertəsi - Şənbə',
  'mon - sat': 'Bazar ertəsi - Şənbə',
  mon_fri: 'Bazar ertəsi - Cümə',
  'mon-fri': 'Bazar ertəsi - Cümə',
  'mon - fri': 'Bazar ertəsi - Cümə',
  weekdays: 'Bazar ertəsi - Cümə',
  sat_sun: 'Şənbə - Bazar',
  'sat-sun': 'Şənbə - Bazar',
  'sat - sun': 'Şənbə - Bazar',
  weekend: 'Şənbə - Bazar',
  daily: 'Hər gün',
  everyday: 'Hər gün',
  all: 'Hər gün',
  mon: 'Bazar ertəsi',
  monday: 'Bazar ertəsi',
  tue: 'Çərşənbə axşamı',
  tuesday: 'Çərşənbə axşamı',
  wed: 'Çərşənbə',
  wednesday: 'Çərşənbə',
  thu: 'Cümə axşamı',
  thursday: 'Cümə axşamı',
  fri: 'Cümə',
  friday: 'Cümə',
  sat: 'Şənbə',
  saturday: 'Şənbə',
  sun: 'Bazar',
  sunday: 'Bazar',
};

const SINGLE_DAY_ORDER = [
  ['mon', 'monday'],
  ['tue', 'tuesday'],
  ['wed', 'wednesday'],
  ['thu', 'thursday'],
  ['fri', 'friday'],
  ['sat', 'saturday'],
  ['sun', 'sunday'],
];

const SINGLE_DAY_NAMES = [
  'Bazar ertəsi',
  'Çərşənbə axşamı',
  'Çərşənbə',
  'Cümə axşamı',
  'Cümə',
  'Şənbə',
  'Bazar',
];

function translateDaysText(str) {
  return String(str || '')
    .replace(/\bMonday\b|\bMon\b/gi, 'Bazar ertəsi')
    .replace(/\bTuesday\b|\bTue\b/gi, 'Çərşənbə axşamı')
    .replace(/\bWednesday\b|\bWed\b/gi, 'Çərşənbə')
    .replace(/\bThursday\b|\bThu\b/gi, 'Cümə axşamı')
    .replace(/\bFriday\b|\bFri\b/gi, 'Cümə')
    .replace(/\bSaturday\b|\bSat\b/gi, 'Şənbə')
    .replace(/\bSunday\b|\bSun\b/gi, 'Bazar');
}

function normTimeStr(s) {
  const clean = String(s || '').trim();
  if (!clean || /^(closed|off|bağlı|bagli|istirahət|-|—)$/i.test(clean)) {
    return 'Bağlıdır';
  }
  return clean.replace(/\s*[-–—]\s*/g, ' - ');
}

function formatHourVal(v) {
  if (v === null || v === undefined || v === false) return 'Bağlıdır';
  if (typeof v === 'string') return normTimeStr(v);
  if (Array.isArray(v)) {
    const parts = v.map(formatHourVal).filter((x) => x && x !== 'Bağlıdır');
    return parts.length ? parts.join(', ') : 'Bağlıdır';
  }
  if (typeof v === 'object') {
    if (v.closed === true || v.is_closed === true || v.open === false || v.isOpen === false) {
      return 'Bağlıdır';
    }
    const start = v.open || v.open_time || v.opens_at || v.start || v.from;
    const end = v.close || v.close_time || v.closes_at || v.end || v.to;
    if (start && end) return `${start} - ${end}`;
    if (v.hours) return formatHourVal(v.hours);
    const times = Object.values(v).filter((x) => typeof x === 'string' && /\d{1,2}:\d{2}/.test(x));
    if (times.length >= 2) return `${times[0]} - ${times[1]}`;
    if (times.length === 1) return normTimeStr(times[0]);
    return 'Bağlıdır';
  }
  return normTimeStr(String(v));
}

function groupDayItems(ordered) {
  const grouped = [];
  for (const item of ordered) {
    const prev = grouped[grouped.length - 1];
    if (prev && prev.endIdx === item.idx - 1 && prev.time === item.time) {
      prev.endIdx = item.idx;
      prev.endName = item.name;
    } else {
      grouped.push({
        startIdx: item.idx,
        endIdx: item.idx,
        startName: item.name,
        endName: item.name,
        time: item.time,
      });
    }
  }
  return grouped.map((g) => ({
    days: g.startIdx === g.endIdx ? g.startName : `${g.startName} - ${g.endName}`,
    time: g.time,
  }));
}

export function scheduleRows(oh) {
  if (!oh) return [];
  if (typeof oh === 'string') {
    return [{ days: 'Hər gün', time: normTimeStr(translateDaysText(oh)) }];
  }
  if (typeof oh !== 'object') return [];

  // Backend format: { schedule: [{ day: 'mon', open: '09:00', close: '19:00', dayIdx: 0, isOpen: true }, ...] }
  if (Array.isArray(oh.schedule) && oh.schedule.length) {
    const sorted = [...oh.schedule].sort((a, b) => (a.dayIdx ?? 0) - (b.dayIdx ?? 0));
    const ordered = sorted.map((s, idx) => {
      const dKey = String(s.day || '').toLowerCase();
      const name = DAY_LABELS[dKey] || SINGLE_DAY_NAMES[s.dayIdx ?? idx] || translateDaysText(s.day);
      const isOpen = s.isOpen !== false && s.closed !== true && s.open && s.close;
      const time = isOpen ? `${s.open} - ${s.close}` : 'Bağlıdır';
      return { idx: s.dayIdx ?? idx, name, time };
    });
    return groupDayItems(ordered);
  }

  // Birbaşa { days: 'Mon - Sat', open: '09:00', close: '19:00' } formatı
  if ('open' in oh || 'close' in oh || 'start' in oh || 'from' in oh) {
    const rawDay = oh.days || oh.day || 'Hər gün';
    const dayLabel = DAY_LABELS[String(rawDay).toLowerCase()] || translateDaysText(rawDay);
    return [{ days: dayLabel, time: formatHourVal(oh) }];
  }

  const keys = Object.keys(oh);
  if (!keys.length) return [];

  const lowerMap = Object.fromEntries(keys.map((k) => [k.toLowerCase(), oh[k]]));
  const allSingle = keys.every((k) =>
    SINGLE_DAY_ORDER.some((aliases) => aliases.includes(k.toLowerCase()))
  );

  if (allSingle) {
    const ordered = [];
    SINGLE_DAY_ORDER.forEach((aliases, idx) => {
      const match = aliases.find((a) => a in lowerMap);
      if (match !== undefined) {
        ordered.push({ idx, name: SINGLE_DAY_NAMES[idx], time: formatHourVal(lowerMap[match]) });
      }
    });
    return groupDayItems(ordered);
  }

  return Object.entries(oh).map(([k, v]) => ({
    days: DAY_LABELS[k.toLowerCase()] || translateDaysText(k),
    time: formatHourVal(v),
  }));
}

export function hours(oh) {
  return scheduleRows(oh)
    .map((r) => `${r.days}: ${r.time}`)
    .join(' · ');
}

// Telefon: +994706002756 -> 070 600 27 56 ; 0501112200 -> 050 111 22 00 ; WhatsApp linki: https://wa.me/994706002756
export function fmtPhone(p) {
  const d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('994') && d.length === 12) { const l = '0' + d.slice(3); return `${l.slice(0, 3)} ${l.slice(3, 6)} ${l.slice(6, 8)} ${l.slice(8)}`; }
  if (d.startsWith('0') && d.length === 10) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}`;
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
  FORBIDDEN: 'Bu əməliyyat yalnız topdansatış müştəri (Super User) hesabı üçündür. Yenidən daxil olun.',
  WRONG_ROLE: 'Bu portal yalnız topdansatış müştəriləri üçündür.',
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
