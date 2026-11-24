import { Link } from 'react-router-dom';
import { api } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync, Spinner, ErrorBox, Badge, Empty } from '../components/ui.jsx';
import { money, date } from '../lib.js';
export default function Dashboard() {
  const { user } = useAuth();
  const debt = useAsync(() => api.me.debt({ pageSize: 1 }), []);
  const tix = useAsync(() => api.tickets.list({ pageSize: 5 }), []);
  return (<>
    <header className="ph"><div><h1>Xoş gəlmisiniz, {user.full_name?.split(' ')[0]}</h1><p className="mut">{[user.shop_name, user.address_line, user.city].filter(Boolean).join(' · ') || 'Profil bölməsində mağaza məlumatlarınızı tamamlayın.'}</p></div>
      <div className="row"><Link className="btn pri" to="/catalog">Kataloqa bax</Link><Link className="btn" to="/tickets">Sifarişlərim</Link></div></header>
    <div className="grid2">
      <section className="card"><h2>Cari borc</h2>
        {debt.loading ? <Spinner /> : debt.error ? <ErrorBox error={debt.error} onRetry={debt.reload} /> : <>
          <p className="big">{money(debt.data.debt_balance, debt.data.currency)}</p>
          <p className="mut">Son ödəniş: {debt.data.last_payment_at ? date(debt.data.last_payment_at) : 'hələ yoxdur'}</p>
          <Link to="/debt">Ödəniş tarixçəsinə bax →</Link></>}</section>
      <section className="card"><h2>Son sifarişlər</h2>
        {tix.loading ? <Spinner /> : tix.error ? <ErrorBox error={tix.error} onRetry={tix.reload} /> : !tix.data.data.length ? <Empty title="Hələ sifariş yoxdur"><Link to="/catalog">Sifariş üçün mal tapın</Link></Empty> :
          <ul className="list">{tix.data.data.map((t) => <li key={t.id}><Link to={`/tickets/${t.id}`}><strong>{t.ticket_number}</strong><span className="mut">{date(t.created_at)} · {t.branch_name}</span></Link><Badge status={t.status} /></li>)}</ul>}
        <Link to="/tickets">Bütün sifarişlər →</Link></section>
    </div></>);
}
