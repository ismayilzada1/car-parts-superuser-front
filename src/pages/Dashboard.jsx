import { Link } from 'react-router-dom';
import { api } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync, Spinner, ErrorBox, Badge, Empty } from '../components/ui.jsx';
import {
  CatalogIcon,
  OrdersIcon,
  LedgerIcon,
  BuildingIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  ReceiptIcon,
  ClockIcon,
} from '../components/icons.jsx';
import { money, date, ENTRY, METHOD } from '../lib.js';

export default function Dashboard() {
  const { user } = useAuth();
  const dash = useAsync(() => api.me.dashboard(), []);
  const shopMeta = [user.shop_name, user.address_line, user.city].filter(Boolean).join(' · ');

  const d = dash.data;
  const cur = d?.currency;
  const fin = d?.financials;
  const ord = d?.orders_summary;

  return (
    <>
      <header className="ph">
        <div>
          <h1>Xoş gəlmisiniz, {user.full_name?.split(' ')[0]}</h1>
          <p className="ph-sub">
            <BuildingIcon size={15} />
            <span>
              {shopMeta || (
                <Link className="link-inline" to="/profile">
                  Profil bölməsində mağaza məlumatlarınızı tamamlayın →
                </Link>
              )}
            </span>
          </p>
        </div>
        <div className="row">
          <Link className="btn pri" to="/catalog">
            <CatalogIcon size={16} />
            <span>Kataloqa bax</span>
          </Link>
          <Link className="btn" to="/tickets">
            <OrdersIcon size={16} />
            <span>Sifarişlərim</span>
          </Link>
        </div>
      </header>

      {dash.loading ? (
        <div className="card">
          <Spinner label="İcmal məlumatları yüklənir…" />
        </div>
      ) : dash.error ? (
        <div className="card">
          <ErrorBox error={dash.error} onRetry={dash.reload} />
        </div>
      ) : (
        <>
          {/* Urgent Ready-for-Pickup Callout */}
          {ord.ready_count > 0 && (
            <div className="dash-banner ready" role="status">
              <div className="dash-banner-main">
                <CheckCircleIcon size={18} />
                <div>
                  <strong>
                    {ord.ready_count} sifarişiniz filialda təhvil alınmağa hazırdır!
                  </strong>
                  <span>Filiala yaxınlaşaraq sifarişinizi təhvil ala bilərsiniz.</span>
                </div>
              </div>
              <Link className="btn pri" to="/tickets?status=READY">
                <span>Hazır sifarişlərə bax</span>
                <ArrowRightIcon />
              </Link>
            </div>
          )}

          {fin.is_flagged_for_review && (
            <div className="dash-banner warn" role="status">
              <div className="dash-banner-main">
                <AlertCircleIcon size={18} />
                <div>
                  <strong>Hesabınız üzrə ödəniş yoxlanışı aktivdir</strong>
                  <span>Cari borc balansı ilə bağlı filialla əlaqə saxlamağınız tövsiyə olunur.</span>
                </div>
              </div>
              <Link className="btn" to="/debt">
                <span>Borc tarixçəsi</span>
              </Link>
            </div>
          )}

          {/* 4 Core B2B KPI Cards */}
          <div className="dash-kpis">
            <section className="card kpi-card">
              <div>
                <div className="kpi-top">
                  <span className="kpi-lbl">Cari borc balansı</span>
                  <span className="kpi-ico">
                    <LedgerIcon size={17} />
                  </span>
                </div>
                <p className="big debt-ink">
                  {money(fin.debt_balance, cur)}
                </p>
                <p className="mut sm">
                  Son ödəniş:{' '}
                  {fin.last_payment_at
                    ? `${date(fin.last_payment_at)}${
                        fin.last_payment_amount ? ` (${money(fin.last_payment_amount, cur)})` : ''
                      }`
                    : 'hələ yoxdur'}
                </p>
              </div>
              <div className="kpi-foot">
                <Link className="link-inline" to="/debt">
                  <span>Ödəniş tarixçəsi</span>
                  <ArrowRightIcon />
                </Link>
              </div>
            </section>

            <section className="card kpi-card">
              <div>
                <div className="kpi-top">
                  <span className="kpi-lbl">Aktiv sifarişlər</span>
                  <span className="kpi-ico">
                    <ClockIcon size={17} />
                  </span>
                </div>
                <p className="big">{ord.active_count}</p>
                <div className="dash-stage-pills">
                  <Link to="/tickets?status=SUBMITTED" className="stage-chip s-sub">
                    Göndərilib: <b>{ord.submitted_count}</b>
                  </Link>
                  <Link to="/tickets?status=ACCEPTED" className="stage-chip s-acc">
                    Qəbul: <b>{ord.accepted_count}</b>
                  </Link>
                  <Link to="/tickets?status=READY" className="stage-chip s-rdy">
                    Hazır: <b>{ord.ready_count}</b>
                  </Link>
                </div>
              </div>
              <div className="kpi-foot">
                <Link className="link-inline" to="/tickets">
                  <span>Bütün sifarişlər ({ord.fulfilled_count} tamamlanıb)</span>
                  <ArrowRightIcon />
                </Link>
              </div>
            </section>

            <section className="card kpi-card">
              <div>
                <div className="kpi-top">
                  <span className="kpi-lbl">Son 30 gün alış</span>
                  <span className="kpi-ico">
                    <ReceiptIcon size={17} />
                  </span>
                </div>
                <p className="big">{money(ord.fulfilled_30d_amount, cur)}</p>
                <p className="mut sm">
                  Cəmi alış dövriyyəsi: <b>{money(ord.lifetime_fulfilled_amount, cur)}</b>
                </p>
              </div>
              <div className="kpi-foot">
                <span className="mut sm">
                  Son 30 gündə ödənilən: <b>{money(fin.total_paid_30d, cur)}</b>
                </span>
              </div>
            </section>

            <section className="card kpi-card">
              <div>
                <div className="kpi-top">
                  <span className="kpi-lbl">Topdansatış qənaəti</span>
                  <span className="kpi-ico ok-ico">
                    <CheckCircleIcon size={17} />
                  </span>
                </div>
                <p className="big okc">{money(ord.wholesale_savings_total, cur)}</p>
                <p className="mut sm">Pərakəndə qiymətlərlə müqayisədə ümumi tərəfdaş qazancınız</p>
              </div>
              <div className="kpi-foot">
                <Link className="link-inline" to="/catalog">
                  <span>Topdansatış kataloqu</span>
                  <ArrowRightIcon />
                </Link>
              </div>
            </section>
          </div>

          {/* 2-Column Operational Details */}
          <div className="dash-grid">
            {/* Left: Recent Orders */}
            <section className="card">
              <div className="card-hd">
                <h2>Son sifarişlər</h2>
                <Link className="link-inline" to="/tickets">
                  <span>Hamısı</span>
                  <ArrowRightIcon />
                </Link>
              </div>
              {!d.recent_tickets.length ? (
                <Empty icon={OrdersIcon} title="Hələ sifariş yoxdur">
                  <Link className="btn pri" to="/catalog">
                    Kataloqdan sifariş yaradın
                  </Link>
                </Empty>
              ) : (
                <ul className="list">
                  {d.recent_tickets.map((t) => (
                    <li key={t.id}>
                      <Link className="list-main" to={`/tickets/${t.id}`}>
                        <strong className="mono">{t.ticket_number}</strong>
                        <span className="mut sm">
                          {date(t.created_at)}
                          {t.branch_name ? ` · ${t.branch_name}` : ''}
                          {t.units_count > 0 ? ` · ${t.items_count} çeşid (${t.units_count} əd.)` : ''}
                        </span>
                      </Link>
                      <div className="list-right">
                        <strong className="mono">{money(t.total_amount, t.currency)}</strong>
                        <Badge status={t.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Right: Top Ordered Parts + Recent Financial Movements */}
            <div className="dash-side-stack">
              <section className="card">
                <div className="card-hd">
                  <h2>Tez-tez aldığınız hissələr</h2>
                  <Link className="link-inline" to="/catalog">
                    <span>Kataloq</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
                {!d.top_ordered_parts.length ? (
                  <p className="mut sm">
                    İlk sifarişlərinizdən sonra ən çox aldığınız ehtiyat hissələri burada görünəcək.
                  </p>
                ) : (
                  <ul className="list">
                    {d.top_ordered_parts.map((p) => (
                      <li key={p.part_id}>
                        <Link className="list-main" to={`/catalog/${p.slug}`}>
                          <strong className="dash-part-name">{p.name}</strong>
                          <span className="mut sm mono">
                            {p.sku} · {p.ordered_units} əd. alınıb
                          </span>
                        </Link>
                        <div className="list-right">
                          <span className="mono">{money(p.wholesale_price, cur)}</span>
                          <span className={`dash-stk ${p.in_stock ? 'in' : 'out'}`}>
                            {p.in_stock ? 'Anbarda' : 'Bitib'}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card">
                <div className="card-hd">
                  <h2>Son balans hərəkətləri</h2>
                  <Link className="link-inline" to="/debt">
                    <span>Ətraflı</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
                {!d.recent_ledger.length ? (
                  <p className="mut sm">Hələ balans və ya ödəniş əməliyyatı qeydə alınmayıb.</p>
                ) : (
                  <ul className="list">
                    {d.recent_ledger.map((e) => {
                      const isCredit = e.direction === 'CREDIT';
                      return (
                        <li key={e.id}>
                          <div className="list-main">
                            <strong>
                              {ENTRY[e.entry_type] || e.entry_type}
                              {e.method && METHOD[e.method] ? ` (${METHOD[e.method]})` : ''}
                            </strong>
                            <span className="mut sm">
                              {date(e.created_at)}
                              {e.branch_name ? ` · ${e.branch_name}` : ''}
                              {e.ticket_number ? ` · ${e.ticket_number}` : ''}
                            </span>
                          </div>
                          <div className="list-right dash-ledger-amt">
                            <strong className={`mono ${isCredit ? 'okc' : 'debt-ink'}`}>
                              {isCredit ? '−' : '+'}
                              {money(e.amount, cur)}
                            </strong>
                            <span className="mut sm mono">
                              Qalıq: <b className="debt-ink">{money(e.balance_after, cur)}</b>
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </>
  );
}
