import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/index.js';
import { useAsync, Spinner, ErrorBox, Empty, Pagination } from '../components/ui.jsx';
import { LedgerIcon, ClockIcon } from '../components/icons.jsx';
import { money, date, ENTRY, METHOD } from '../lib.js';

const PS = 20;

export default function Debt() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const s = useAsync(() => api.me.debt({ page, pageSize: PS, entry_type: type }), [page, type]);

  if (s.loading && !s.data) return <Spinner />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;

  const d = s.data;
  const total = d.meta?.total ?? d.ledger.length;

  return (
    <>
      <header className="ph">
        <div>
          <h1>Borc və ödənişlər</h1>
          <p className="ph-sub">Yalnız oxunur. Ödənişlər filialda qeyd olunur.</p>
        </div>
      </header>

      <div className="grid2" style={{ marginBottom: 16 }}>
        <section className="card">
          <div className="kpi-top">
            <span className="kpi-lbl">Cari borc balansı</span>
            <span className="kpi-ico">
              <LedgerIcon size={17} />
            </span>
          </div>
          <p className="big debt-ink">{money(d.debt_balance, d.currency)}</p>
        </section>

        <section className="card">
          <div className="kpi-top">
            <span className="kpi-lbl">Son ödəniş tarixi</span>
            <span className="kpi-ico">
              <ClockIcon size={17} />
            </span>
          </div>
          <p className="big sm2">
            {d.last_payment_at ? date(d.last_payment_at) : 'Hələ ödəniş yoxdur'}
          </p>
        </section>
      </div>

      <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          className="row sp"
          style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)' }}
        >
          <h2 style={{ margin: 0 }}>Hesablaşma tarixçəsi</h2>
          <select
            className="inl"
            value={type}
            aria-label="Növə görə filtr"
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Bütün qeydlər</option>
            {Object.entries(ENTRY).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {!d.ledger.length ? (
          <Empty icon={LedgerIcon} title="Hələ qeyd yoxdur" />
        ) : (
          <>
            <div className="tw">
              <table className="table">
                <thead>
                  <tr>
                    <th>Tarix</th>
                    <th>Növ</th>
                    <th>Filial</th>
                    <th>Sifariş</th>
                    <th className="r">Məbləğ</th>
                    <th className="r">Qalıq borc</th>
                  </tr>
                </thead>
                <tbody>
                  {d.ledger.map((r) => (
                    <tr key={r.id}>
                      <td data-label="Tarix">{date(r.created_at, true)}</td>
                      <td data-label="Növ">
                        <strong>{ENTRY[r.entry_type] || r.entry_type}</strong>
                        {r.method ? (
                          <span className="mut sm"> · {METHOD[r.method] || r.method}</span>
                        ) : (
                          ''
                        )}
                        {r.note && r.entry_type !== 'CREDIT_SALE' && r.entry_type !== 'PAYMENT' ? (
                          <>
                            <br />
                            <span className="mut sm">{r.note}</span>
                          </>
                        ) : null}
                      </td>
                      <td data-label="Filial">{r.branch_name || '—'}</td>
                      <td data-label="Sifariş">
                        {r.ticket_id ? (
                          <Link to={`/tickets/${r.ticket_id}`}>
                            <span className="code-tag">{r.ticket_number || 'Aç'}</span>
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td
                        data-label="Məbləğ"
                        className={`r pr ${r.direction === 'CREDIT' ? 'okc' : 'debt-ink'}`}
                      >
                        {r.direction === 'CREDIT' ? '−' : '+'}
                        {money(r.amount, d.currency)}
                      </td>
                      <td data-label="Qalıq borc" className="r pr debt-ink">
                        {money(r.balance_after, d.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              pageSize={PS}
              total={total}
              noun="qeyd"
              onPage={setPage}
            />
          </>
        )}
      </section>
    </>
  );
}
