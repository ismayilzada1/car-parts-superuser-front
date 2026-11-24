import { useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../services/index.js';
import { useAsync, Spinner, ErrorBox, Empty, Badge, Modal, Alert } from '../components/ui.jsx';
import {
  OrdersIcon,
  ArrowLeftIcon,
  ReceiptIcon,
  EditIcon,
  TrashIcon,
  PrinterIcon,
  BuildingIcon,
  MapPinIcon,
  PhoneIcon,
  ClockIcon,
} from '../components/icons.jsx';
import {
  money,
  date,
  hours,
  errText,
  fmtPhone,
  STATUS,
  PAY,
  canCancel,
  canEdit,
  MAX_QTY,
} from '../lib.js';

const STAT = ['SUBMITTED', 'ACCEPTED', 'READY', 'FULFILLED', 'REJECTED', 'CANCELLED'];

export function Tickets() {
  const [sp, setSp] = useSearchParams();
  const status = sp.get('status') || '';
  const s = useAsync(() => api.tickets.list({ status, pageSize: 50 }), [status]);

  return (
    <>
      <header className="ph">
        <div>
          <h1>Sifarişlər</h1>
          <p className="ph-sub">Göndərilmiş və tamamlanmış bütün topdansatış sifarişləriniz.</p>
        </div>
      </header>

      <div className="pills">
        {['', ...STAT].map((x) => (
          <button
            key={x}
            className={`pill${status === x ? ' on' : ''}`}
            onClick={() => setSp(x ? { status: x } : {})}
          >
            {x ? STATUS[x] : 'Hamısı'}
          </button>
        ))}
      </div>

      {s.loading ? (
        <Spinner />
      ) : s.error ? (
        <ErrorBox error={s.error} onRetry={s.reload} />
      ) : !s.data.data.length ? (
        <div className="card">
          <Empty icon={OrdersIcon} title="Sifariş tapılmadı">
            <Link className="btn pri" to="/catalog">
              Kataloqa bax
            </Link>
          </Empty>
        </div>
      ) : (
        <div className="card tw" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Sifariş</th>
                <th>Filial</th>
                <th>Yaradılıb</th>
                <th className="r">Cəmi</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {s.data.data.map((t) => (
                <tr key={t.id}>
                  <td data-label="Sifariş">
                    <Link to={`/tickets/${t.id}`}>
                      <span className="code-tag">{t.ticket_number}</span>
                    </Link>
                  </td>
                  <td data-label="Filial">{t.branch_name}</td>
                  <td data-label="Yaradılıb">{date(t.created_at)}</td>
                  <td data-label="Cəmi" className="r pr">
                    {money(t.total_amount, t.currency)}
                  </td>
                  <td data-label="Status">
                    <Badge status={t.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {s.data.meta?.total > s.data.data.length && (
            <p className="mut sm" style={{ padding: '10px 14px' }}>
              Son {s.data.data.length} sifariş göstərilir (cəmi {s.data.meta.total}).
            </p>
          )}
        </div>
      )}
    </>
  );
}

export function TicketDetail() {
  const { id } = useParams();
  const { state } = useLocation();
  const s = useAsync(() => api.tickets.get(id), [id]);
  const [ask, setAsk] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState(null);
  const [saved, setSaved] = useState(false);

  if (s.loading && !s.data) return <Spinner />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;

  const t = s.data;

  async function cancel() {
    setBusy(true);
    setErr('');
    try {
      await api.tickets.cancel(t.id, reason.trim(), t.version);
      setAsk(false);
      s.reload();
    } catch (x) {
      setErr(
        x.code === 'INVALID_STATE_TRANSITION'
          ? 'Bu sifariş artıq ləğv edilə bilməz.'
          : x.code === 'VERSION_CONFLICT'
            ? 'Sifariş filial tərəfindən indicə yeniləndi. Yoxlayıb yenidən cəhd edin.'
            : errText(x)
      );
      if (x.status === 409) {
        setAsk(false);
        s.reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const openEdit = () => {
    setErr('');
    setEdit({
      rows: t.items.map((i) => ({
        part_id: i.part_id,
        name: i.part_name_snapshot,
        sku: i.sku_snapshot,
        quantity: i.quantity,
        price: i.sold_for_price,
      })),
    });
  };

  const setRow = (pid, patch) =>
    setEdit((e) => ({ rows: e.rows.map((r) => (r.part_id === pid ? { ...r, ...patch } : r)) }));

  async function saveEdit() {
    if (!edit.rows.length)
      return setErr('Sifarişdə ən azı bir mal olmalıdır. Əvəzinə sifarişi ləğv edin.');
    if (edit.rows.some((r) => !(r.quantity >= 1))) return setErr('Say ən azı 1 olmalıdır.');
    setBusy(true);
    setErr('');
    try {
      await api.tickets.updateItems(
        t.id,
        edit.rows.map((r) => ({ part_id: r.part_id, quantity: r.quantity })),
        t.version
      );
      setEdit(null);
      setSaved(true);
      s.reload();
    } catch (x) {
      setErr(
        x.code === 'INVALID_STATE_TRANSITION'
          ? 'Filial sifarişi artıq emal edib, mallar dəyişdirilə bilməz.'
          : x.code === 'VERSION_CONFLICT'
            ? 'Sifariş indicə yeniləndi. Pəncərəni bağlayıb yoxlayın.'
            : x.code === 'PART_UNAVAILABLE'
              ? `${errText(x)} Həmin sətri silin.`
              : errText(x)
      );
      if (x.status === 409) {
        setEdit(null);
        s.reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const b = t.branch;
  const tl = [
    ['Göndərilib', t.submitted_at || t.created_at],
    ['Qəbul edilib', t.accepted_at],
    ['Hazırdır', t.ready_at],
    ['Tamamlanıb', t.fulfilled_at],
    ['Rədd edilib', t.rejected_at],
    ['Ləğv edilib', t.cancelled_at],
  ].filter(([, d]) => d);
  const newTotal = edit
    ? edit.rows.reduce((a, r) => a + Number(r.price) * (r.quantity || 0), 0)
    : 0;

  return (
    <>
      <Link className="back-link" to="/tickets">
        <ArrowLeftIcon />
        <span>Bütün sifarişlər</span>
      </Link>

      {state?.created && <Alert>Sifariş göndərildi. Filial tezliklə onu nəzərdən keçirəcək.</Alert>}
      {saved && <Alert>Mallar yeniləndi.</Alert>}

      <header className="ph">
        <div>
          <div className="row">
            <h1 className="mono" style={{ fontSize: '1.35rem' }}>
              {t.ticket_number}
            </h1>
            <Badge status={t.status} />
          </div>
          <p className="ph-sub">
            {t.branch_name} · yaradılıb {date(t.created_at, true)}
          </p>
        </div>

        <div className="row">
          <Link className="btn" to={`/tickets/${t.id}/receipt`}>
            <ReceiptIcon size={15} />
            <span>{t.status === 'FULFILLED' ? 'Qəbz' : 'Sifariş surəti'}</span>
          </Link>
          {canEdit(t) && (
            <button className="btn" onClick={openEdit}>
              <EditIcon size={15} />
              <span>Malları dəyiş</span>
            </button>
          )}
          {canCancel(t) && (
            <button
              className="btn danger"
              onClick={() => {
                setErr('');
                setAsk(true);
              }}
            >
              Sifarişi ləğv et
            </button>
          )}
        </div>
      </header>

      {t.status === 'REJECTED' && (
        <Alert kind="err">
          Rədd edilib{t.rejection_reason ? `: ${t.rejection_reason}` : '. Səbəb göstərilməyib.'}
        </Alert>
      )}
      {t.status === 'CANCELLED' && t.cancel_reason && (
        <Alert kind="warn">Ləğv edilib: {t.cancel_reason}</Alert>
      )}
      {!canCancel(t) && ['READY', 'FULFILLED'].includes(t.status) && (
        <p className="mut sm" style={{ marginBottom: 14 }}>
          Hazır və ya tamamlanmış sifarişlər onlayn ləğv edilə bilməz. Filial ilə əlaqə saxlayın.
        </p>
      )}
      {t.status === 'READY' && (
        <Alert kind="warn">
          Sifarişiniz hazırdır və götürülməyi gözləyir
          {b?.address_line ? ` (${[b.address_line, b.city].filter(Boolean).join(', ')})` : ''}.
        </Alert>
      )}

      <div className="grid2 cart">
        <section className="card">
          <h2>Sifariş tərkibi</h2>
          <div className="tw">
            <table className="table">
              <thead>
                <tr>
                  <th>Mal</th>
                  <th className="c">Say</th>
                  <th className="r">Vahid qiymət</th>
                  <th className="r">Məbləğ</th>
                </tr>
              </thead>
              <tbody>
                {t.items.map((i) => (
                  <tr key={i.id}>
                    <td data-label="Mal">
                      <strong>{i.part_name_snapshot}</strong>
                      <br />
                      <span className="mut sm mono">
                        {i.sku_snapshot} · {i.oem_snapshot}
                      </span>
                    </td>
                    <td data-label="Say" className="c">
                      {i.quantity}
                    </td>
                    <td data-label="Vahid qiymət" className="r">
                      {money(i.sold_for_price, t.currency)}
                    </td>
                    <td data-label="Məbləğ" className="r pr">
                      {money(i.line_total, t.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sum">
            <span>Cəmi</span>
            <strong>{money(t.total_amount, t.currency)}</strong>
          </div>

          {t.status === 'FULFILLED' && (
            <div className="kv">
              <span>Ödəniş</span>
              <b>{PAY[t.payment_type] || t.payment_type}</b>
              <span>Götürərkən ödənilib</span>
              <b>{money(t.amount_paid, t.currency)}</b>
              <span>Borcunuza əlavə olunub</span>
              <b>{money(t.amount_on_credit, t.currency)}</b>
              {Number(t.refund_due) > 0 && (
                <>
                  <span>Qaytarılmalı məbləğ</span>
                  <b>{money(t.refund_due, t.currency)}</b>
                </>
              )}
            </div>
          )}

          {t.customer_note && (
            <p style={{ marginTop: 12 }}>
              <span className="mut">Qeydiniz:</span> {t.customer_note}
            </p>
          )}
        </section>

        <div>
          <section className="card">
            <h2>Tarixçə</h2>
            <ul className="tl">
              {tl.map(([l, d]) => (
                <li key={l}>
                  <b>{l}</b>
                  <span className="mut sm">{date(d, true)}</span>
                </li>
              ))}
            </ul>
          </section>

          {b && (
            <section className="card">
              <h2>Filial</h2>
              <div className="branch-meta" style={{ marginBottom: 0 }}>
                <div className="bm-row">
                  <BuildingIcon size={15} />
                  <strong>{b.name}</strong>
                </div>
                {(b.address_line || b.city) && (
                  <div className="bm-row">
                    <MapPinIcon size={15} />
                    <span>{[b.address_line, b.city].filter(Boolean).join(', ')}</span>
                  </div>
                )}
                {b.phone_number && (
                  <div className="bm-row">
                    <PhoneIcon size={15} />
                    <span>{fmtPhone(b.phone_number)}</span>
                  </div>
                )}
                {b.opening_hours && (
                  <div className="bm-row">
                    <ClockIcon size={15} />
                    <span>{hours(b.opening_hours)}</span>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {ask && (
        <Modal title="Bu sifarişi ləğv edək?" onClose={() => setAsk(false)}>
          <p>
            <span className="mono">{t.ticket_number}</span> ləğv ediləcək
            {t.status === 'ACCEPTED' ? ' və rezerv olunmuş mal azad ediləcək' : ''}. Bu əməliyyatı
            geri qaytarmaq olmaz.
          </p>
          <label>
            Səbəb (məcburi deyil)
            <input value={reason} maxLength="255" onChange={(e) => setReason(e.target.value)} />
          </label>
          <Alert kind="err">{err}</Alert>
          <div className="row end">
            <button className="btn" onClick={() => setAsk(false)}>
              Sifarişi saxla
            </button>
            <button className="btn danger" disabled={busy} onClick={cancel}>
              {busy ? 'Ləğv edilir…' : 'Bəli, ləğv et'}
            </button>
          </div>
        </Modal>
      )}

      {edit && (
        <Modal title="Malları dəyiş" onClose={() => setEdit(null)}>
          <p className="mut sm" style={{ marginBottom: 10 }}>
            Filial sifarişi qəbul edənə qədər sayı dəyişə və ya sətirləri silə bilərsiniz. Qiymətlər
            göndərildiyi kimi qalır.
          </p>
          {edit.rows.map((r) => (
            <div key={r.part_id} className="erow">
              <span>
                <strong>{r.name}</strong>
                <br />
                <span className="mut sm mono">
                  {r.sku} · {money(r.price, t.currency)}
                </span>
              </span>
              <input
                className="qty"
                type="number"
                min="1"
                max={MAX_QTY}
                value={r.quantity}
                aria-label={`${r.name} sayı`}
                onChange={(e) =>
                  setRow(r.part_id, { quantity: Math.min(MAX_QTY, Math.max(0, +e.target.value | 0)) })
                }
              />
              <button
                type="button"
                className="iconbtn del-ico"
                aria-label={`${r.name} sil`}
                title="Sil"
                onClick={() =>
                  setEdit((e) => ({ rows: e.rows.filter((x) => x.part_id !== r.part_id) }))
                }
              >
                <TrashIcon size={16} />
              </button>
            </div>
          ))}
          <div className="sum">
            <span>Yeni cəm</span>
            <strong>{money(newTotal, t.currency)}</strong>
          </div>
          <div style={{ marginTop: 10 }}>
            <Alert kind="err">{err}</Alert>
          </div>
          <div className="row end">
            <button className="btn" onClick={() => setEdit(null)}>
              Bağla
            </button>
            <button className="btn pri" disabled={busy} onClick={saveEdit}>
              {busy ? 'Saxlanılır…' : 'Dəyişiklikləri saxla'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Receipt() {
  const { id } = useParams();
  const s = useAsync(() => api.tickets.receipt(id), [id]);
  if (s.loading) return <Spinner />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;

  const r = s.data;
  const t = r.ticket;
  const b = r.branch;
  const c = r.customer;

  return (
    <>
      <Link className="back-link noprint" to={`/tickets/${id}`}>
        <ArrowLeftIcon />
        <span>Sifarişə qayıt</span>
      </Link>

      <article className="card rcpt">
        <header className="row sp">
          <div>
            <h1>
              {r.document_type === 'RECEIPT_INVOICE'
                ? 'Qəbz / qaimə'
                : 'Sifariş surəti (qaimə deyil)'}
            </h1>
            <p className="mut sm mono" style={{ marginTop: 4 }}>
              {r.receipt_number} · {date(r.generated_at, true)}
            </p>
          </div>
          <button className="btn noprint" onClick={() => window.print()}>
            <PrinterIcon size={15} />
            <span>Çap et</span>
          </button>
        </header>

        <div className="grid2 rc2">
          <div>
            <h2>Filial</h2>
            <p>
              <strong>{b?.name}</strong>
            </p>
            <p className="mut">{[b?.address_line, b?.city].filter(Boolean).join(', ')}</p>
            <p className="mut">{b?.phone_number}</p>
          </div>
          <div>
            <h2>Müştəri</h2>
            <p>
              <strong>{c.shop_name || c.full_name}</strong>
            </p>
            <p className="mut">
              {c.shop_name ? `${c.full_name} · ` : ''}
              {c.phone_number}
            </p>
          </div>
        </div>

        <p className="mut sm" style={{ marginBottom: 12 }}>
          Sifariş <span className="mono">{t.ticket_number}</span> · <Badge status={t.status} />
        </p>

        <div className="tw">
          <table className="table">
            <thead>
              <tr>
                <th>Mal</th>
                <th>SKU</th>
                <th className="c">Say</th>
                <th className="r">Vahid qiymət</th>
                <th className="r">Məbləğ</th>
              </tr>
            </thead>
            <tbody>
              {t.items.map((i) => (
                <tr key={i.id}>
                  <td data-label="Mal">{i.part_name_snapshot}</td>
                  <td data-label="SKU" className="mono">
                    {i.sku_snapshot}
                  </td>
                  <td data-label="Say" className="c">
                    {i.quantity}
                  </td>
                  <td data-label="Vahid qiymət" className="r">
                    {money(i.sold_for_price, t.currency)}
                  </td>
                  <td data-label="Məbləğ" className="r pr">
                    {money(i.line_total, t.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sum">
          <span>Cəmi</span>
          <strong>{money(t.total_amount, t.currency)}</strong>
        </div>

        {t.status === 'FULFILLED' && (
          <div className="kv">
            <span>Ödəniş</span>
            <b>{PAY[t.payment_type] || t.payment_type}</b>
            <span>Ödənilib</span>
            <b>{money(t.amount_paid, t.currency)}</b>
            <span>Nisyə</span>
            <b>{money(t.amount_on_credit, t.currency)}</b>
          </div>
        )}
      </article>
    </>
  );
}
