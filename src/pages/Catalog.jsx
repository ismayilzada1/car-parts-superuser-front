import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/index.js';
import { useCart } from '../context/CartContext.jsx';
import { useAsync, Spinner, ErrorBox, Empty, Badge, Modal, Alert, CartIcon, SearchIcon, PhoneIcon } from '../components/ui.jsx';
import { money, amount, currencySymbol, getCurrency, fmtPhone, waLink } from '../lib.js';

const PS = 12;
// Elan zolağı: VITE_ANNOUNCEMENT ilə dəyişdirilir; boş qoyulsa gizlədilir.
const ANNOUNCEMENT = import.meta.env.VITE_ANNOUNCEMENT ?? 'Yeni EEP mallarımız anbara daxil oldu!!!';
const BRANDS = ['Toyota', 'Hyundai', 'Kia', 'Nissan', 'Mitsubishi', 'Lexus', 'Infiniti', 'Mercedes-Benz'];

// "Səbətə at" pəncərəsi: filial və say seçilir (sifariş bir filiala aid olur)
function AddModal({ part, branches, rows, onClose, onAdded }) {
  const { add } = useCart();
  const stock = (id) => rows?.find((x) => x.branch_id === id)?.available_quantity ?? 0;
  const first = branches.find((b) => stock(b.id) > 0);
  const [branch, setBranch] = useState(first?.id || ''); const [qty, setQty] = useState(1); const [err, setErr] = useState('');
  const max = branch ? stock(branch) : 0;
  function go() {
    if (!branch) return setErr('Filial seçin.');
    if (!(qty >= 1)) return setErr('Say ən azı 1 olmalıdır.');
    if (qty > max) return setErr(`Bu filialda yalnız ${max} ədəd var.`);
    add(part, qty, branch); onAdded(part, branches.find((b) => b.id === branch)?.name); onClose();
  }
  return <Modal title="Səbətə əlavə et" onClose={onClose}>
    <p><strong>{part.name}</strong><br /><span className="mut sm">{[part.brand, part.oem_number || part.sku].filter(Boolean).join(' · ')}</span></p>
    {rows == null ? <p className="mut">Filial qalıqları yüklənir…</p> : !first ? <Alert kind="warn">Bu mal heç bir filialda stokda yoxdur.</Alert> : <>
      <label>Filial<select value={branch} onChange={(e) => { setBranch(e.target.value); setErr(''); }}>
        {branches.map((b) => <option key={b.id} value={b.id} disabled={stock(b.id) < 1}>{b.name} — {stock(b.id) > 0 ? `${stock(b.id)} ədəd` : 'stokda yoxdur'}</option>)}</select></label>
      <label>Say<input className="qty" type="number" min="1" max={max || undefined} value={qty} onChange={(e) => { setQty(Math.max(0, +e.target.value | 0)); setErr(''); }} /></label>
      <p className="mut sm">Qiymət: {money(part.wholesale_price)} · Cəmi: <strong>{money(part.wholesale_price * (qty || 0))}</strong></p>
      <Alert kind="err">{err}</Alert></>}
    <div className="row end"><button className="btn" onClick={onClose}>Bağla</button>{first && <button className="btn pri" onClick={go}>Səbətə at</button>}</div>
  </Modal>;
}

export default function Catalog() {
  const [sp, setSp] = useSearchParams(); const nav = useNavigate();
  const q0 = sp.get('q') || ''; const mode = sp.get('mode') === 'all' ? 'all' : 'stock'; const page = Math.max(1, +(sp.get('page') || 1));
  const [q, setQ] = useState(q0);
  const { countFor } = useCart();
  const [pick, setPick] = useState(null); const [flash, setFlash] = useState('');
  const branches = useAsync(() => api.branches.list(), []);
  const debt = useAsync(() => api.me.debt({ pageSize: 1 }), []);
  const res = useAsync(() => api.catalog.parts({ q: q0, in_stock: mode === 'stock' ? 'true' : undefined, page, pageSize: PS }), [q0, mode, page]);
  const [avail, setAvail] = useState({}); // partId -> filiallar üzrə qalıq (null = yüklənmədi)
  useEffect(() => {
    let off = false; setAvail({});
    Promise.all((res.data?.data || []).map((p) => api.catalog.availability(p.id).then((a) => [p.id, a], () => [p.id, null]))).then((e) => { if (!off) setAvail(Object.fromEntries(e)); });
    return () => { off = true; };
  }, [res.data]);
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(''), 3000); return () => clearTimeout(t); }, [flash]);

  const bs = branches.data || [];
  const upd = (patch) => { const n = new URLSearchParams(sp); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setSp(n); };
  const search = (e) => { e.preventDefault(); upd({ q: q.trim(), page: '' }); };
  const stockOf = (p, b) => (avail[p.id] === undefined ? undefined : avail[p.id] === null ? null : (avail[p.id].find((x) => x.branch_id === b.id)?.available_quantity ?? 0));
  const cell = (n) => (n === undefined ? '…' : n === null ? '—' : n);
  const total = (p) => (avail[p.id] || []).reduce((s, x) => s + (x.available_quantity || 0), 0);
  const incoming = (p) => (avail[p.id] || []).reduce((s, x) => s + (x.incoming_quantity || 0), 0);

  let rows = res.data?.data || [];
  if (mode === 'stock') rows = rows.filter((p) => !avail[p.id] || total(p) > 0); // anbarda olmayanları gizlət
  const count = res.data?.meta?.total || 0; const pages = Math.max(1, Math.ceil(count / PS));
  const sym = currencySymbol();

  return (<>
    <form className="cbar" onSubmit={search}>
      <select className="cmode" value={mode} aria-label="Axtarış növü" onChange={(e) => upd({ mode: e.target.value === 'all' ? 'all' : '', page: '' })}><option value="stock">Stokda axtar</option><option value="all">Hamısında axtar</option></select>
      <input className="csearch" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ad, kod və ya SKU" aria-label="Axtarış" />
      <button className="iconbtn" type="submit" aria-label="Axtar"><SearchIcon /></button>
      <div className="cbtns">
        {bs.map((b, i) => <button key={b.id} type="button" className="cbtn" onClick={() => nav(`/cart?branch=${b.id}`)}><CartIcon /><span>{b.name}</span><b className={`bdg t${i % 4}`}>{countFor(b.id)}</b></button>)}
        <Link to="/debt" className="debt">Borc: <b>{debt.data ? money(debt.data.debt_balance, debt.data.currency) : '…'}</b></Link>
      </div>
    </form>
    {ANNOUNCEMENT && <div className="banner" role="note"><span aria-hidden>📢</span> {ANNOUNCEMENT}</div>}
    {flash && <Alert>{flash}</Alert>}

    {res.loading ? <Spinner /> : res.error ? <ErrorBox error={res.error} onRetry={res.reload} /> : !rows.length ? <div className="card"><Empty title="Axtarışa uyğun mal tapılmadı"><button className="btn" onClick={() => { setQ(''); setSp({}); }}>Axtarışı təmizlə</button></Empty></div> : <>
      <div className="card tw cat">
        <table className="table">
          <thead><tr><th>Brend</th><th>Şəkil</th><th>Ad</th><th>Kod</th>{bs.map((b) => <th key={b.id} className="c">{b.name}</th>)}<th className="c">Yolda</th><th className="c">Qiymət ({getCurrency()})</th><th /></tr></thead>
          <tbody>{rows.map((p) => { const off = p.status === 'DISCONTINUED'; const link = `/catalog/${p.slug || p.id}`; return (
            <tr key={p.id} className={off ? 'off' : ''}>
              <td data-label="Brend" className="brandc">{p.brand || p.make || '—'}</td>
              <td data-label="Şəkil"><Link to={link} className="thumb">{p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" /> : <span aria-hidden>⚙</span>}</Link></td>
              <td data-label="Ad"><Link to={link} className="pname">{p.name}</Link>{off && <> <Badge status="DISCONTINUED" /></>}</td>
              <td data-label="Kod" className="code">{p.oem_number || p.sku}</td>
              {bs.map((b) => { const n = stockOf(p, b); return <td key={b.id} data-label={b.name} className={`c num${n ? '' : ' z'}`}>{cell(n)}</td>; })}
              <td data-label="Yolda" className={`c num${incoming(p) ? '' : ' z'}`}>{avail[p.id] === undefined ? '…' : incoming(p)}</td>
              <td data-label="Qiymət" className="c pr">{amount(p.wholesale_price)} <small>{sym}</small></td>
              <td data-label="" className="act"><button className="iconbtn" disabled={off} aria-label={`${p.name} — səbətə at`} title="Səbətə at" onClick={() => setPick(p)}><CartIcon /></button></td>
            </tr>); })}</tbody>
        </table>
      </div>
      <p className="mut sm">{count} mal</p>
      {pages > 1 && <div className="pager"><button className="btn" disabled={page <= 1} onClick={() => upd({ page: page > 2 ? String(page - 1) : '' })}>← Əvvəlki</button><span>Səhifə {page} / {pages}</span><button className="btn" disabled={page >= pages} onClick={() => upd({ page: String(page + 1) })}>Növbəti →</button></div>}</>}

    <section className="cfoot">
      <div><h4 className="cap">Ehtiyat hissələri təklif etdiyimiz markalar</h4><div className="brands">{BRANDS.map((b) => <span key={b} className="bmark">{b}</span>)}</div></div>
      <div><h4 className="cap">Filiallarımız · WhatsApp</h4>
        <ul className="wa">{bs.filter((b) => b.phone_number).map((b) => <li key={b.id}><a href={waLink(b.phone_number)} target="_blank" rel="noreferrer"><span className="waico"><PhoneIcon /></span><span><small>{b.name} filialı</small><strong>{fmtPhone(b.phone_number)}</strong></span></a></li>)}</ul></div>
    </section>
    {pick && <AddModal part={pick} branches={bs} rows={avail[pick.id]} onClose={() => setPick(null)} onAdded={(p, bn) => setFlash(`${p.name} səbətə əlavə edildi${bn ? ` (${bn})` : ''}.`)} />}
  </>);
}
