import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, uuid } from '../services/index.js';
import { useCart } from '../context/CartContext.jsx';
import { Spinner, Empty, Alert, ErrorBox } from '../components/ui.jsx';
import {
  CartIcon,
  TrashIcon,
  BuildingIcon,
  MapPinIcon,
  PhoneIcon,
  ClockIcon,
  CheckCircleIcon,
  AlertCircleIcon,
} from '../components/icons.jsx';
import { money, hours, errText, fmtPhone, MAX_LINES, MAX_QTY } from '../lib.js';

export default function Cart() {
  const { items, setQty, remove, clear, countFor } = useCart();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [branches, setBranches] = useState(null);
  const [avail, setAvail] = useState(null);
  const [loadErr, setLoadErr] = useState(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const idem = useRef(null);
  const [tick, setTick] = useState(0);
  const ids = [...new Set(items.map((i) => i.id))].join(',');

  useEffect(() => {
    setLoadErr(null);
    setBranches(null);
    api.branches.list().then(setBranches).catch(setLoadErr);
  }, [tick]);

  useEffect(() => {
    if (!items.length) {
      setAvail({});
      return;
    }
    setAvail(null);
    Promise.all(
      [...new Set(items.map((i) => i.id))].map((id) =>
        api.catalog.availability(id).then((a) => [id, a])
      )
    )
      .then((e) => setAvail(Object.fromEntries(e)))
      .catch((x) => {
        setLoadErr(x);
        setAvail({});
      });
  }, [ids, tick]); // eslint-disable-line

  if (!items.length)
    return (
      <>
        <header className="ph">
          <h1>Səbət</h1>
        </header>
        <div className="card">
          <Empty icon={CartIcon} title="Səbətiniz boşdur">
            <Link className="btn pri" to="/catalog">
              Kataloqa keç
            </Link>
          </Empty>
        </div>
      </>
    );

  if (loadErr) return <ErrorBox error={loadErr} onRetry={() => setTick((t) => t + 1)} />;
  if (!avail || !branches) return <Spinner label="Filial qalıqları yoxlanılır…" />;

  const bid = branches.some((b) => b.id === sp.get('branch'))
    ? sp.get('branch')
    : (branches.find((b) => countFor(b.id) > 0) || branches[0])?.id;
  const br = branches.find((b) => b.id === bid);
  const mine = items.filter((i) => i.branch_id === bid);
  const q = (pid) => avail[pid]?.find((x) => x.branch_id === bid)?.available_quantity ?? 0;
  const short = mine.filter((i) => i.qty > q(i.id));
  const total = mine.reduce((s, i) => s + i.wholesale_price * i.qty, 0);

  async function submit() {
    setErr('');
    if (!mine.length) return setErr('Bu filial üçün səbət boşdur.');
    if (mine.length > MAX_LINES)
      return setErr(
        `Bir sifarişdə ən çox ${MAX_LINES} müxtəlif mal ola bilər. Bəzi sətirləri silin.`
      );
    if (short.length)
      return setErr('Bəzi mallar bu filialdakı qalığı aşır. Sayı dəyişin və ya malı silin.');
    const payload = {
      branch_id: bid,
      items: mine.map((i) => ({ part_id: i.id, quantity: i.qty })),
      customer_note: note.trim() || undefined,
    };
    const sig = JSON.stringify(payload);
    if (idem.current?.sig !== sig) idem.current = { sig, key: uuid() };
    setBusy(true);
    try {
      const t = await api.tickets.create(payload, idem.current.key);
      clear(bid);
      nav(`/tickets/${t.id}`, { state: { created: true } });
    } catch (x) {
      setErr(
        x.code === 'INSUFFICIENT_STOCK'
          ? `${errText(x)} Qalıq dəyişib — səbətinizi yoxlayın.`
          : x.code === 'PART_UNAVAILABLE'
            ? `${errText(x)} Onu səbətdən silib yenidən cəhd edin.`
            : errText(x)
      );
      setBusy(false);
    }
  }

  const sub = br && [br.address_line, br.city].filter(Boolean).join(', ');

  return (
    <>
      <header className="ph">
        <div>
          <h1>Səbət və sifarişin rəsmiləşdirilməsi</h1>
          <p className="ph-sub">Sifarişlər hər filial üzrə ayrıca göndərilir.</p>
        </div>
      </header>

      <div className="pills">
        {branches.map((b) => (
          <button
            key={b.id}
            className={`pill${b.id === bid ? ' on' : ''}`}
            onClick={() => {
              setErr('');
              setSp({ branch: b.id });
            }}
          >
            {b.name} ({countFor(b.id)})
          </button>
        ))}
      </div>

      <div className="grid2 cart">
        <section className="card" style={{ padding: mine.length ? 0 : undefined, overflow: 'hidden' }}>
          {mine.length > 0 && (
            <div style={{ padding: '16px 20px 12px' }}>
              <h2 style={{ margin: 0 }}>Mallar — {br?.name}</h2>
            </div>
          )}
          {!mine.length ? (
            <Empty icon={CartIcon} title="Bu filial üçün səbət boşdur">
              <Link className="btn pri" to="/catalog">
                Kataloqa keç
              </Link>
            </Empty>
          ) : (
            <div className="tw">
              <table className="table">
                <thead>
                  <tr>
                    <th>Mal</th>
                    <th className="r">Vahid qiymət</th>
                    <th className="c">Say</th>
                    <th className="r">Məbləğ</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {mine.map((i) => (
                    <tr key={i.id}>
                      <td data-label="Mal">
                        <strong>{i.name}</strong>
                        <br />
                        <span className="mut sm mono">
                          {[i.brand, i.sku, i.oem_number].filter(Boolean).join(' · ')}
                        </span>
                        {i.qty > q(i.id) && (
                          <>
                            <br />
                            <span className="warn sm">Bu filialda yalnız {q(i.id)} ədəd var</span>
                          </>
                        )}
                      </td>
                      <td data-label="Vahid qiymət" className="r">
                        {money(i.wholesale_price)}
                      </td>
                      <td data-label="Say" className="c">
                        <input
                          className="qty"
                          type="number"
                          min="1"
                          max={MAX_QTY}
                          value={i.qty}
                          onChange={(e) => setQty(i.id, bid, +e.target.value)}
                          aria-label={`${i.name} sayı`}
                        />
                      </td>
                      <td data-label="Məbləğ" className="r pr">
                        {money(i.wholesale_price * i.qty)}
                      </td>
                      <td data-label="" className="act">
                        <button
                          type="button"
                          className="iconbtn del-ico"
                          aria-label={`${i.name} sil`}
                          title="Sil"
                          onClick={() => remove(i.id, bid)}
                        >
                          <TrashIcon size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <h2>Sifariş xülasəsi</h2>
          {!branches.length ? (
            <p className="mut">Hazırda sifariş üçün əlçatan filial yoxdur.</p>
          ) : (
            br && (
              <div className="branch-meta">
                <div className="bm-row">
                  <BuildingIcon size={15} />
                  <strong>{br.name} filialı</strong>
                </div>
                {sub && (
                  <div className="bm-row">
                    <MapPinIcon size={15} />
                    <span>{sub}</span>
                  </div>
                )}
                {br.phone_number && (
                  <div className="bm-row">
                    <PhoneIcon size={15} />
                    <span>{fmtPhone(br.phone_number)}</span>
                  </div>
                )}
                {br.opening_hours && (
                  <div className="bm-row">
                    <ClockIcon size={15} />
                    <span>{hours(br.opening_hours)}</span>
                  </div>
                )}
                <div className="bm-row">
                  {short.length ? (
                    <>
                      <AlertCircleIcon size={15} className="warn" />
                      <span className="warn">{short.length} mal üzrə stok çatmır</span>
                    </>
                  ) : (
                    <>
                      <CheckCircleIcon size={15} className="okc" />
                      <span className="okc">Bütün mallar stokdadır</span>
                    </>
                  )}
                </div>
              </div>
            )
          )}

          <label>
            Qeyd (məcburi deyil)
            <textarea
              rows="3"
              maxLength="500"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Filialın bilməli olduğu məlumat"
            />
          </label>

          <div className="sum">
            <span>Təxmini cəm</span>
            <strong>{money(total)}</strong>
          </div>
          <p className="mut sm" style={{ marginTop: 8 }}>
            Yekun qiymətlər göndəriş zamanı server tərəfindən təyin olunur. Mal yalnız filial
            sifarişi qəbul etdikdə rezerv olunur.
          </p>

          <div style={{ marginTop: 12 }}>
            <Alert kind="err">{err}</Alert>
          </div>

          <button className="btn pri block" disabled={busy || !mine.length} onClick={submit}>
            {busy ? 'Göndərilir…' : 'Sifarişi göndər'}
          </button>
        </section>
      </div>
    </>
  );
}
