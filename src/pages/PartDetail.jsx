import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../services/index.js';
import { useCart } from '../context/CartContext.jsx';
import { useAsync, Spinner, ErrorBox, Badge, Alert } from '../components/ui.jsx';
import {
  ArrowLeftIcon,
  CartPlusIcon,
  CheckIcon,
  PartPlaceholderIcon,
} from '../components/icons.jsx';
import Stock from '../components/Stock.jsx';
import { money, COND } from '../lib.js';

function Detail({ p }) {
  const { add } = useCart();
  const location = useLocation();
  const matchedAltOem = location.state?.matchedAltOem || null;
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [branch, setBranch] = useState('');
  const av = useAsync(() => api.catalog.availability(p.id), [p.id]);
  const off = p.status === 'DISCONTINUED';
  const rows = av.data || [];
  const chosen = branch || rows.find((b) => b.available_quantity > 0)?.branch_id || '';

  return (
    <>
      <Link className="back-link" to="/catalog">
        <ArrowLeftIcon />
        <span>Kataloqa qayıt</span>
      </Link>

      <div className="grid2 detail">
        <div className="card bigimg">
          {p.image_url ? (
            <img src={p.image_url} alt={p.name} />
          ) : (
            <>
              <PartPlaceholderIcon size={58} />
              <span className="bigimg-cap">Məhsul şəkli əlavə edilməyib</span>
            </>
          )}
        </div>

        <div className={`card detail-main-card${matchedAltOem ? ' alt-oem-detail-card' : ''}`}>
          {matchedAltOem && (
            <span className="alt-oem-detail-corner">Fərqli OEM · Eyni detal</span>
          )}
          <div className="row" style={{ marginBottom: 8 }}>
            <span className="chip">{COND[p.condition] || p.condition}</span>
            {off && <Badge status="DISCONTINUED" />}
          </div>

          <h1>{p.name}</h1>
          <p className="mut sm" style={{ marginTop: 4 }}>
            {[p.brand, p.category_name].filter(Boolean).join(' · ')}
          </p>

          {matchedAltOem && (
            <div className="alt-oem-detail-note">
              Axtarılan OEM: <strong className="mono">{matchedAltOem}</strong> — bu detalın əsas
              OEM kodu <strong className="mono">{p.oem_number}</strong> olsa da, eyni detaldır.
            </div>
          )}

          <p className="price lg">
            {money(p.wholesale_price)}
            <small> · topdan / ədəd</small>
          </p>

          {off && (
            <Alert kind="err">Bu mal istehsaldan çıxarılıb və sifariş edilə bilməz.</Alert>
          )}

          <div className="buy-box">
            <label>
              Filial seçimi
              <select
                value={chosen}
                disabled={off || !rows.length}
                onChange={(e) => setBranch(e.target.value)}
              >
                {!rows.length && <option value="">—</option>}
                {rows.map((b) => (
                  <option key={b.branch_id} value={b.branch_id} disabled={b.available_quantity < 1}>
                    {b.branch_name} —{' '}
                    {b.available_quantity > 0 ? `${b.available_quantity} ədəd` : 'stokda yoxdur'}
                  </option>
                ))}
              </select>
            </label>

            <div className="row">
              <input
                className="qty"
                type="number"
                min="1"
                value={qty}
                disabled={off}
                aria-label="Say"
                onChange={(e) => setQty(Math.max(1, +e.target.value || 1))}
              />
              <button
                className="btn pri"
                disabled={off || !chosen}
                onClick={() => {
                  add(p, qty, chosen);
                  setAdded(true);
                  setTimeout(() => setAdded(false), 1500);
                }}
              >
                {off ? (
                  'Sifariş etmək olmur'
                ) : added ? (
                  <>
                    <CheckIcon size={16} />
                    <span>Səbətə əlavə edildi</span>
                  </>
                ) : (
                  <>
                    <CartPlusIcon size={16} />
                    <span>Səbətə at</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <h2>Texniki göstəricilər</h2>
          <dl className="dl">
            <div className="dl-row">
              <dt>OEM kodu</dt>
              <dd className="mono">{p.oem_number || '—'}</dd>
            </div>
            <div className="dl-row">
              <dt>SKU</dt>
              <dd className="mono">{p.sku}</dd>
            </div>
            {p.alt_part_numbers?.length > 0 && (
              <div className="dl-row">
                <dt>Uyğun / Alternativ OEM</dt>
                <dd>
                  <div className="alt-oem-tag-list">
                    {p.alt_part_numbers.map((code) => (
                      <span
                        key={code}
                        className={`code-tag${
                          matchedAltOem &&
                          code.toUpperCase().replace(/[^A-Z0-9]/g, '') ===
                            matchedAltOem.toUpperCase().replace(/[^A-Z0-9]/g, '')
                            ? ' alt-oem-tag-hit'
                            : ''
                        }`}
                      >
                        {code}
                      </span>
                    ))}
                  </div>
                </dd>
              </div>
            )}
            {(p.fitments || []).map((f, i) => (
              <div key={i} className="dl-row">
                <dt>Uyğunluq</dt>
                <dd>
                  {[f.make, f.model].filter(Boolean).join(' ')} {f.year_from}–{f.year_to}
                  {f.engine_notes ? ` · ${f.engine_notes}` : ''}
                </dd>
              </div>
            ))}
          </dl>

          {p.description && <p className="mut sm">{p.description}</p>}

          <h2 style={{ marginTop: 18 }}>Filiallar üzrə stok</h2>
          {av.loading ? (
            <Spinner label="Filiallar yoxlanılır…" />
          ) : av.error ? (
            <ErrorBox error={av.error} onRetry={av.reload} />
          ) : (
            <Stock rows={rows} />
          )}
          <p className="mut sm">Filial sifarişinizi qəbul edənə qədər mal rezerv olunmur.</p>
        </div>
      </div>
    </>
  );
}

export default function PartDetail() {
  const { slug } = useParams();
  const s = useAsync(() => api.catalog.part(slug), [slug]);
  if (s.loading) return <Spinner />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;
  return <Detail p={s.data} />;
}
