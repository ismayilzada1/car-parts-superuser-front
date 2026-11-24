import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/index.js';
import { useAsync, Spinner, ErrorBox, Empty } from '../components/ui.jsx';
import { money, date, ENTRY, METHOD } from '../lib.js';
const PS = 20;
export default function Debt() {
  const [page, setPage] = useState(1); const [type, setType] = useState('');
  const s = useAsync(() => api.me.debt({ page, pageSize: PS, entry_type: type }), [page, type]);
  if (s.loading && !s.data) return <Spinner />; if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;
  const d = s.data; const pages = Math.max(1, Math.ceil((d.meta?.total || 0) / PS));
  return (<>
    <header className="ph"><div><h1>Borc və ödənişlər</h1><p className="mut">Yalnız oxunur. Ödənişlər filialda qeyd olunur.</p></div></header>
    <div className="grid2"><section className="card"><h2>Cari borc</h2><p className="big">{money(d.debt_balance, d.currency)}</p></section>
      <section className="card"><h2>Son ödəniş</h2><p className="big sm2">{d.last_payment_at ? date(d.last_payment_at) : 'Hələ ödəniş yoxdur'}</p></section></div>
    <section className="card"><div className="row sp"><h2>Tarixçə</h2>
      <select className="inl" value={type} aria-label="Növə görə filtr" onChange={(e) => { setType(e.target.value); setPage(1); }}><option value="">Bütün qeydlər</option>{Object.entries(ENTRY).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      {!d.ledger.length ? <Empty title="Hələ qeyd yoxdur" /> : <>
      <div className="tw"><table className="table"><thead><tr><th>Tarix</th><th>Növ</th><th>Məbləğ</th><th>Filial</th><th>Sifariş</th><th>Qalıq borc</th></tr></thead><tbody>
        {d.ledger.map((r) => <tr key={r.id}><td data-label="Tarix">{date(r.created_at, true)}</td><td data-label="Növ">{ENTRY[r.entry_type] || r.entry_type}{r.method ? <span className="mut sm"> · {METHOD[r.method] || r.method}</span> : ''}{r.note && r.entry_type !== 'CREDIT_SALE' && r.entry_type !== 'PAYMENT' ? <><br /><span className="mut sm">{r.note}</span></> : null}</td>
          <td data-label="Məbləğ" className={r.direction === 'CREDIT' ? 'okc' : 'warn'}>{r.direction === 'CREDIT' ? '−' : '+'}{money(r.amount, d.currency)}</td><td data-label="Filial">{r.branch_name || '—'}</td>
          <td data-label="Sifariş">{r.ticket_id ? <Link to={`/tickets/${r.ticket_id}`}>{r.ticket_number || 'Aç'}</Link> : '—'}</td><td data-label="Qalıq borc">{money(r.balance_after, d.currency)}</td></tr>)}</tbody></table></div>
      {pages > 1 && <div className="pager"><button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Əvvəlki</button><span>Səhifə {page} / {pages}</span><button className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Növbəti →</button></div>}</>}</section>
  </>);
}
