import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/index.js';
import { useCart } from '../context/CartContext.jsx';
import {
  useAsync,
  Spinner,
  ErrorBox,
  Empty,
  Badge,
  Modal,
  Alert,
  Pagination,
} from '../components/ui.jsx';
import {
  CartIcon,
  CartPlusIcon,
  CatalogIcon,
  SearchIcon,
  SlidersIcon,
  WhatsAppIcon,
  LedgerIcon,
  PartPlaceholderIcon,
  CloseIcon,
} from '../components/icons.jsx';
import {
  money,
  amount,
  currencySymbol,
  getCurrency,
  fmtPhone,
  waLink,
  COND,
} from '../lib.js';

const PS = 12;
const PAGE_SIZES = [12, 25, 50, 100];

function AddModal({ part, branches, rows, onClose, onAdded }) {
  const { add } = useCart();
  const stock = (id) => rows?.find((x) => x.branch_id === id)?.available_quantity ?? 0;
  const first = branches.find((b) => stock(b.id) > 0);
  const [branch, setBranch] = useState(first?.id || '');
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  const max = branch ? stock(branch) : 0;

  function go() {
    if (!branch) return setErr('Filial seçin.');
    if (!(qty >= 1)) return setErr('Say ən azı 1 olmalıdır.');
    if (qty > max) return setErr(`Bu filialda yalnız ${max} ədəd var.`);
    add(part, qty, branch);
    onAdded(part, branches.find((b) => b.id === branch)?.name);
    onClose();
  }

  return (
    <Modal title="Səbətə əlavə et" onClose={onClose}>
      <p>
        <strong>{part.name}</strong>
        <br />
        <span className="mut sm">
          {[part.brand, part.oem_number || part.sku].filter(Boolean).join(' · ')}
        </span>
      </p>
      {rows == null ? (
        <p className="mut">Filial qalıqları yüklənir…</p>
      ) : !first ? (
        <Alert kind="warn">Bu mal heç bir filialda stokda yoxdur.</Alert>
      ) : (
        <>
          <label>
            Filial
            <select
              value={branch}
              onChange={(e) => {
                setBranch(e.target.value);
                setErr('');
              }}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id} disabled={stock(b.id) < 1}>
                  {b.name} — {stock(b.id) > 0 ? `${stock(b.id)} ədəd` : 'stokda yoxdur'}
                </option>
              ))}
            </select>
          </label>
          <label>
            Say
            <input
              className="qty"
              type="number"
              min="1"
              max={max || undefined}
              value={qty}
              onChange={(e) => {
                setQty(Math.max(0, +e.target.value | 0));
                setErr('');
              }}
            />
          </label>
          <div className="sum">
            <span className="mut sm">Vahid: {money(part.wholesale_price)}</span>
            <strong>{money(part.wholesale_price * (qty || 0))}</strong>
          </div>
          <Alert kind="err">{err}</Alert>
        </>
      )}
      <div className="row end">
        <button type="button" className="btn" onClick={onClose}>
          Bağla
        </button>
        {first && (
          <button type="button" className="btn pri" onClick={go}>
            <CartPlusIcon size={16} />
            <span>Səbətə at</span>
          </button>
        )}
      </div>
    </Modal>
  );
}

export default function Catalog() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();

  const q0 = sp.get('q') || '';
  const make = sp.get('make') || '';
  const model = sp.get('model') || '';
  const year = sp.get('year') || '';
  const category = sp.get('category') || '';
  const condition = sp.get('condition') || '';
  const mode = sp.get('mode') === 'all' ? 'all' : 'stock';
  const page = Math.max(1, +(sp.get('page') || 1));
  const rawPs = +(sp.get('ps') || PS);
  const ps = PAGE_SIZES.includes(rawPs) ? rawPs : PS;

  const [q, setQ] = useState(q0);
  useEffect(() => {
    setQ(q0);
  }, [q0]);

  const { countFor } = useCart();
  const [pick, setPick] = useState(null);
  const [flash, setFlash] = useState('');

  const branches = useAsync(() => api.branches.list(), []);
  const filters = useAsync(() => api.catalog.filters(), []);
  const debt = useAsync(() => api.me.debt({ pageSize: 1 }), []);
  const res = useAsync(
    () =>
      api.catalog.parts({
        q: q0 || undefined,
        make: make || undefined,
        model: model || undefined,
        year: year || undefined,
        category: category || undefined,
        condition: condition || undefined,
        in_stock: mode === 'stock' ? 'true' : undefined,
        page,
        pageSize: ps,
      }),
    [q0, make, model, year, category, condition, mode, page, ps]
  );

  const [avail, setAvail] = useState({});
  useEffect(() => {
    let off = false;
    setAvail({});
    Promise.all(
      (res.data?.data || []).map((p) =>
        api.catalog.availability(p.id).then(
          (a) => [p.id, a],
          () => [p.id, null]
        )
      )
    ).then((e) => {
      if (!off) setAvail(Object.fromEntries(e));
    });
    return () => {
      off = true;
    };
  }, [res.data]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(''), 3000);
    return () => clearTimeout(t);
  }, [flash]);

  const bs = branches.data || [];
  const fdata = filters.data?.data || filters.data || {};
  const makes = fdata.makes || [];
  const categories = fdata.categories || [];
  const conditions = fdata.conditions?.length ? fdata.conditions : Object.keys(COND);
  const selectedMake = makes.find((m) => (m.slug || m.name) === make);
  const models = selectedMake?.models || [];

  const yearMin = fdata.years?.min || 1995;
  const yearMax = fdata.years?.max || new Date().getFullYear();
  const yearList = [];
  for (let y = yearMax; y >= yearMin; y--) yearList.push(y);

  const upd = (patch) => {
    const n = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    setSp(n);
  };

  const resetAll = () => {
    setQ('');
    setSp({});
  };

  const search = (e) => {
    e.preventDefault();
    upd({ q: q.trim(), page: '' });
  };

  const stockOf = (p, b) =>
    avail[p.id] === undefined
      ? undefined
      : avail[p.id] === null
        ? null
        : avail[p.id].find((x) => x.branch_id === b.id)?.available_quantity ?? 0;
  const cell = (n) => (n === undefined ? '…' : n === null ? '—' : n);
  const total = (p) => (avail[p.id] || []).reduce((s, x) => s + (x.available_quantity || 0), 0);

  let rows = res.data?.data || [];
  if (mode === 'stock') rows = rows.filter((p) => !avail[p.id] || total(p) > 0);
  const count = res.data?.meta?.total ?? res.data?.meta?.totalCount ?? rows.length;
  const pages = Math.max(1, Math.ceil(count / ps));

  // If user was on a high page number and results shrank below that page, snap back to last valid page
  useEffect(() => {
    if (!res.loading && res.data && page > pages) {
      upd({ page: pages > 1 ? String(pages) : '' });
    }
  }, [res.loading, res.data, page, pages]); // eslint-disable-line

  const sym = currencySymbol();

  const activeChips = [
    q0 && { key: 'q', label: `Axtarış: "${q0}"`, clear: () => { setQ(''); upd({ q: '', page: '' }); } },
    make && {
      key: 'make',
      label: `Marka: ${selectedMake?.name || make}`,
      clear: () => upd({ make: '', model: '', page: '' }),
    },
    model && {
      key: 'model',
      label: `Model: ${models.find((m) => (m.slug || m.name) === model)?.name || model}`,
      clear: () => upd({ model: '', page: '' }),
    },
    year && { key: 'year', label: `İl: ${year}`, clear: () => upd({ year: '', page: '' }) },
    category && {
      key: 'category',
      label: `Kateqoriya: ${categories.find((c) => (c.slug || c.id) === category)?.name || category}`,
      clear: () => upd({ category: '', page: '' }),
    },
    condition && {
      key: 'condition',
      label: `Vəziyyət: ${COND[condition] || condition}`,
      clear: () => upd({ condition: '', page: '' }),
    },
  ].filter(Boolean);

  return (
    <>
      <form className="cbar" onSubmit={search}>
        <div className="search-grp">
          <div className="search-box">
            <SearchIcon size={16} />
            <input
              className="csearch"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ad, OEM kodu və ya SKU üzrə axtarış…"
              aria-label="Axtarış"
            />
          </div>
          <button className="btn pri" type="submit">
            Axtar
          </button>
        </div>

        <div className="cbtns">
          {bs.map((b) => {
            const c = countFor(b.id);
            return (
              <button
                key={b.id}
                type="button"
                className="cbtn"
                onClick={() => nav(`/cart?branch=${b.id}`)}
              >
                <CartIcon size={15} />
                <span>{b.name}</span>
                <b className={`bdg${c > 0 ? ' has' : ''}`}>{c}</b>
              </button>
            );
          })}
          <Link to="/debt" className="debt-pill">
            <LedgerIcon size={15} />
            <span>Borc:</span>
            <b className="debt-ink">
              {debt.data ? money(debt.data.debt_balance, debt.data.currency) : '…'}
            </b>
          </Link>
        </div>
      </form>

      <section className="card filter-bar" aria-label="Ehtiyat hissəsi filtrləri">
        <div className="filter-hd">
          <span className="filter-title">
            <SlidersIcon size={15} />
            <span>Filtrlər</span>
          </span>
          {(activeChips.length > 0 || mode === 'all') && (
            <button type="button" className="link-btn" onClick={resetAll}>
              Filtrləri sıfırla
            </button>
          )}
        </div>

        <div className="filter-grid">
          <label>
            Marka
            <select
              value={make}
              onChange={(e) => upd({ make: e.target.value, model: '', page: '' })}
            >
              <option value="">Bütün markalar</option>
              {makes.map((m) => {
                const val = m.slug || m.name;
                return (
                  <option key={m.id || val} value={val}>
                    {m.name}
                  </option>
                );
              })}
            </select>
          </label>

          <label>
            Model
            <select
              value={model}
              disabled={!make || !models.length}
              onChange={(e) => upd({ model: e.target.value, page: '' })}
            >
              <option value="">{make ? 'Bütün modellər' : 'Əvvəl marka seçin'}</option>
              {models.map((m) => {
                const val = m.slug || m.name;
                return (
                  <option key={m.id || val} value={val}>
                    {m.name}
                  </option>
                );
              })}
            </select>
          </label>

          <label>
            Buraxılış ili
            <select value={year} onChange={(e) => upd({ year: e.target.value, page: '' })}>
              <option value="">Bütün illər</option>
              {yearList.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>

          <label>
            Kateqoriya
            <select
              value={category}
              onChange={(e) => upd({ category: e.target.value, page: '' })}
            >
              <option value="">Bütün kateqoriyalar</option>
              {categories.map((c) => {
                const val = c.slug || c.id;
                return (
                  <option key={c.id || val} value={val}>
                    {c.name}
                  </option>
                );
              })}
            </select>
          </label>

          <label>
            Vəziyyət
            <select
              value={condition}
              onChange={(e) => upd({ condition: e.target.value, page: '' })}
            >
              <option value="">Hamısı</option>
              {conditions.map((c) => (
                <option key={c} value={c}>
                  {COND[c] || c}
                </option>
              ))}
            </select>
          </label>

          <label>
            Mövcudluq
            <select
              value={mode}
              onChange={(e) => upd({ mode: e.target.value === 'all' ? 'all' : '', page: '' })}
            >
              <option value="stock">Yalnız stokda olanlar</option>
              <option value="all">Bütün mallar</option>
            </select>
          </label>
        </div>

        {activeChips.length > 0 && (
          <div className="active-filters">
            {activeChips.map((ch) => (
              <button key={ch.key} type="button" className="filter-chip" onClick={ch.clear}>
                <span>{ch.label}</span>
                <CloseIcon size={13} />
              </button>
            ))}
          </div>
        )}
      </section>

      {flash && <Alert>{flash}</Alert>}

      {res.loading ? (
        <Spinner />
      ) : res.error ? (
        <ErrorBox error={res.error} onRetry={res.reload} />
      ) : !rows.length && pages <= 1 ? (
        <div className="card">
          <Empty icon={CatalogIcon} title="Uyğun ehtiyat hissəsi tapılmadı">
            <button className="btn" onClick={resetAll}>
              Filtrləri təmizlə
            </button>
          </Empty>
        </div>
      ) : (
        <div className="card cat">
          {!rows.length ? (
            <Empty icon={CatalogIcon} title="Bu səhifədə stokda olan mal yoxdur">
              <p className="mut sm">
                Digər səhifələrə keçin və ya Mövcudluq filtrini &ldquo;Bütün mallar&rdquo; edin.
              </p>
            </Empty>
          ) : (
            <div className="cat-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Brend</th>
                    <th>Şəkil</th>
                    <th>Ad</th>
                    <th>Kod</th>
                    {bs.map((b) => (
                      <th key={b.id} className="c">
                        {b.name}
                      </th>
                    ))}
                    <th className="r">Qiymət ({getCurrency()})</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const off = p.status === 'DISCONTINUED';
                    const isAltOem = Boolean(p.is_alt_oem_match);
                    const link = `/catalog/${p.slug || p.id}`;
                    const linkState = isAltOem
                      ? { matchedAltOem: p.matched_alt_oem || q0 }
                      : undefined;
                    return (
                      <tr
                        key={p.id}
                        className={[off ? 'off' : '', isAltOem ? 'alt-oem-row' : '']
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <td data-label="Brend" className="brandc">
                          {p.brand || p.make || '—'}
                        </td>
                        <td data-label="Şəkil">
                          <Link to={link} state={linkState} className="thumb" aria-label={p.name}>
                            {p.image_url ? (
                              <img src={p.image_url} alt={p.name} loading="lazy" />
                            ) : (
                              <PartPlaceholderIcon size={20} />
                            )}
                          </Link>
                        </td>
                        <td data-label="Ad" className="pname-cell">
                          <div className="pname-head">
                            <Link to={link} state={linkState} className="pname">
                              {p.name}
                            </Link>
                            {isAltOem && (
                              <span
                                className="alt-oem-corner-badge"
                                title={
                                  p.matched_alt_oem
                                    ? `Uyğun OEM: ${p.matched_alt_oem} (Əsas OEM: ${p.oem_number})`
                                    : 'Fərqli OEM, lakin eyni detaldır'
                                }
                              >
                                Fərqli OEM · Eyni detal
                              </span>
                            )}
                          </div>
                          {(() => {
                            const fits = p.fitments || [];
                            if (fits.length > 0) {
                              const fmt = (f) => {
                                const car = [f.make, f.model].filter(Boolean).join(' ');
                                const yrs =
                                  f.year_from && f.year_to
                                    ? f.year_from === f.year_to
                                      ? `${f.year_from}`
                                      : `${f.year_from}–${f.year_to}`
                                    : '';
                                return [car, yrs].filter(Boolean).join(' · ');
                              };
                              const firstLabel = fmt(fits[0]);
                              if (!firstLabel) return null;
                              return (
                                <div
                                  className="pfit-sub"
                                  title={fits.map(fmt).filter(Boolean).join(', ')}
                                >
                                  <span>{firstLabel}</span>
                                  {fits.length > 1 && (
                                    <span className="pfit-more">+{fits.length - 1}</span>
                                  )}
                                </div>
                              );
                            }
                            if (p.make || p.model) {
                              return (
                                <div className="pfit-sub">
                                  <span>{[p.make, p.model].filter(Boolean).join(' ')}</span>
                                </div>
                              );
                            }
                            return null;
                          })()}
                          {off && (
                            <div style={{ marginTop: 4 }}>
                              <Badge status="DISCONTINUED" />
                            </div>
                          )}
                        </td>
                        <td data-label="Kod">
                          <div className="code-stack">
                            <span className="code-tag">{p.oem_number || p.sku}</span>
                            {isAltOem && p.matched_alt_oem && (
                              <span className="alt-oem-matched-sub">
                                Uyğun: {p.matched_alt_oem}
                              </span>
                            )}
                          </div>
                        </td>
                        {bs.map((b) => {
                          const n = stockOf(p, b);
                          return (
                            <td
                              key={b.id}
                              data-label={b.name}
                              className={`c num${n > 0 ? ' in-qty' : n ? '' : ' z'}`}
                            >
                              {cell(n)}
                            </td>
                          );
                        })}
                        <td data-label="Qiymət" className="r pr">
                          {amount(p.wholesale_price)} <small>{sym}</small>
                        </td>
                        <td data-label="" className="act">
                          <button
                            type="button"
                            className="iconbtn"
                            disabled={off}
                            aria-label={`${p.name} — səbətə at`}
                            title="Səbətə at"
                            onClick={() => setPick(p)}
                          >
                            <CartPlusIcon size={17} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={page}
            pageSize={ps}
            total={count}
            noun="mal"
            pageSizes={PAGE_SIZES}
            onPage={(next) => {
              upd({ page: next > 1 ? String(next) : '' });
            }}
            onPageSize={(nextPs) => upd({ ps: nextPs === PS ? '' : String(nextPs), page: '' })}
          />
        </div>
      )}

      {(makes.length > 0 || bs.some((b) => b.phone_number)) && (
        <section className="cfoot">
          {makes.length > 0 && (
            <div>
              <div className="row sp" style={{ marginBottom: 12 }}>
                <h4 className="cap" style={{ margin: 0 }}>
                  Ehtiyat hissələri təklif etdiyimiz markalar
                </h4>
                {make && (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => upd({ make: '', model: '', page: '' })}
                  >
                    Hamısını göstər
                  </button>
                )}
              </div>
              <div className="brands">
                {makes.map((m) => {
                  const key = m.slug || m.name;
                  const on = make === key;
                  return (
                    <button
                      key={m.id || key}
                      type="button"
                      className={`bmark${on ? ' on' : ''}`}
                      onClick={() => {
                        upd({ make: on ? '' : key, model: '', page: '' });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      {m.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {bs.some((b) => b.phone_number) && (
            <div>
              <h4 className="cap">Filiallarımız · WhatsApp əlaqə</h4>
              <ul className="wa">
                {bs
                  .filter((b) => b.phone_number)
                  .map((b) => (
                    <li key={b.id}>
                      <a href={waLink(b.phone_number)} target="_blank" rel="noreferrer">
                        <span className="waico">
                          <WhatsAppIcon size={18} />
                        </span>
                        <span>
                          <small>{b.name} filialı</small>
                          <strong>{fmtPhone(b.phone_number)}</strong>
                        </span>
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {pick && (
        <AddModal
          part={pick}
          branches={bs}
          rows={avail[pick.id]}
          onClose={() => setPick(null)}
          onAdded={(p, bn) => setFlash(`${p.name} səbətə əlavə edildi${bn ? ` (${bn})` : ''}.`)}
        />
      )}
    </>
  );
}
