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
} from '../components/icons.jsx';
import { money, date } from '../lib.js';

export default function Dashboard() {
  const { user } = useAuth();
  const debt = useAsync(() => api.me.debt({ pageSize: 1 }), []);
  const tix = useAsync(() => api.tickets.list({ pageSize: 5 }), []);
  const shopMeta = [user.shop_name, user.address_line, user.city].filter(Boolean).join(' · ');

  return (
    <>
      <header className="ph">
        <div>
          <h1>Xoş gəlmisiniz, {user.full_name?.split(' ')[0]}</h1>
          <p className="ph-sub">
            <BuildingIcon size={15} />
            <span>{shopMeta || 'Profil bölməsində mağaza məlumatlarınızı tamamlayın.'}</span>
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

      <div className="grid2">
        <section className="card kpi-card">
          <div>
            <div className="kpi-top">
              <span className="kpi-lbl">Cari borc balansı</span>
              <span className="kpi-ico">
                <LedgerIcon size={17} />
              </span>
            </div>
            {debt.loading ? (
              <Spinner />
            ) : debt.error ? (
              <ErrorBox error={debt.error} onRetry={debt.reload} />
            ) : (
              <>
                <p className="big">{money(debt.data.debt_balance, debt.data.currency)}</p>
                <p className="mut sm">
                  Son ödəniş:{' '}
                  {debt.data.last_payment_at ? date(debt.data.last_payment_at) : 'hələ yoxdur'}
                </p>
              </>
            )}
          </div>
          <div className="kpi-foot">
            <Link className="link-inline" to="/debt">
              <span>Ödəniş tarixçəsinə bax</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </section>

        <section className="card kpi-card">
          <div>
            <div className="card-hd">
              <h2>Son sifarişlər</h2>
              <Link className="link-inline" to="/tickets">
                <span>Hamısı</span>
                <ArrowRightIcon />
              </Link>
            </div>
            {tix.loading ? (
              <Spinner />
            ) : tix.error ? (
              <ErrorBox error={tix.error} onRetry={tix.reload} />
            ) : !tix.data.data.length ? (
              <Empty icon={OrdersIcon} title="Hələ sifariş yoxdur">
                <Link className="btn" to="/catalog">
                  Sifariş üçün mal tapın
                </Link>
              </Empty>
            ) : (
              <ul className="list">
                {tix.data.data.map((t) => (
                  <li key={t.id}>
                    <Link className="list-main" to={`/tickets/${t.id}`}>
                      <strong className="mono">{t.ticket_number}</strong>
                      <span className="mut sm">
                        {date(t.created_at)} · {t.branch_name}
                      </span>
                    </Link>
                    <div className="list-right">
                      <span className="pr sm">{money(t.total_amount, t.currency)}</span>
                      <Badge status={t.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
