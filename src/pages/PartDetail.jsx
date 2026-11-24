import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/index.js';
import { useCart } from '../context/CartContext.jsx';
import { useAsync, Spinner, ErrorBox, Badge } from '../components/ui.jsx';
import Stock from '../components/Stock.jsx';
import { money, COND } from '../lib.js';

function Detail({ p }) {
  const { add } = useCart(); const [qty, setQty] = useState(1); const [added, setAdded] = useState(false); const [branch, setBranch] = useState('');
  const av = useAsync(() => api.catalog.availability(p.id), [p.id]);
  const off = p.status === 'DISCONTINUED';
  const rows = av.data || [];
  const chosen = branch || rows.find((b) => b.available_quantity > 0)?.branch_id || '';
  return (<>
    <p><Link to="/catalog">← Kataloqa qayıt</Link></p>
    <div className="grid2 detail">
      <div className="card bigimg">{p.image_url ? <img src={p.image_url} alt={p.name} /> : <span aria-hidden>⚙</span>}</div>
      <div className="card"><div className="row"><span className="chip">{COND[p.condition] || p.condition}</span>{off && <Badge status="DISCONTINUED" />}</div>
        <h1>{p.name}</h1><p className="mut">{[p.brand, p.category_name].filter(Boolean).join(' · ')}</p>
        <p className="price lg">{money(p.wholesale_price)}<small> topdan / ədəd</small></p>
        {off && <p className="alert a-err">Bu mal istehsaldan çıxarılıb və sifariş edilə bilməz.</p>}
        <label>Filial<select value={chosen} disabled={off || !rows.length} onChange={(e) => setBranch(e.target.value)}>
          {!rows.length && <option value="">—</option>}
          {rows.map((b) => <option key={b.branch_id} value={b.branch_id} disabled={b.available_quantity < 1}>{b.branch_name} — {b.available_quantity > 0 ? `${b.available_quantity} ədəd` : 'stokda yoxdur'}</option>)}</select></label>
        <div className="row"><input className="qty" type="number" min="1" value={qty} disabled={off} aria-label="Say" onChange={(e) => setQty(Math.max(1, +e.target.value || 1))} />
          <button className="btn pri" disabled={off || !chosen} onClick={() => { add(p, qty, chosen); setAdded(true); setTimeout(() => setAdded(false), 1500); }}>{off ? 'Sifariş etmək olmur' : added ? 'Səbətə əlavə edildi ✓' : 'Səbətə at'}</button></div>
        <dl className="dl"><dt>OEM kodu</dt><dd>{p.oem_number}</dd><dt>SKU</dt><dd>{p.sku}</dd>
          {p.alt_part_numbers?.length > 0 && <div className="dlr"><dt>Alternativ kodlar</dt><dd>{p.alt_part_numbers.join(', ')}</dd></div>}
          {(p.fitments || []).map((f, i) => <div key={i} className="dlr"><dt>Uyğundur</dt><dd>{[f.make, f.model].filter(Boolean).join(' ')} {f.year_from}–{f.year_to}{f.engine_notes ? ` · ${f.engine_notes}` : ''}</dd></div>)}</dl>
        {p.description && <p>{p.description}</p>}
        <h2>Filiallar üzrə stok</h2>
        {av.loading ? <Spinner label="Filiallar yoxlanılır…" /> : av.error ? <ErrorBox error={av.error} onRetry={av.reload} /> : <Stock rows={rows} />}
        <p className="mut sm">Filial sifarişinizi qəbul edənə qədər mal rezerv olunmur.</p></div>
    </div></>);
}
export default function PartDetail() {
  const { slug } = useParams();
  const s = useAsync(() => api.catalog.part(slug), [slug]);
  if (s.loading) return <Spinner />; if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;
  return <Detail p={s.data} />;
}
