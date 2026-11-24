import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { USE_MOCK } from '../services/index.js';
const NAV = [['/', 'Ana səhifə', '⌂'], ['/catalog', 'Kataloq', '⚙'], ['/cart', 'Səbət', '🛒'], ['/tickets', 'Sifarişlər', '☰'], ['/debt', 'Borc', '₼'], ['/profile', 'Profil', '☺']];
export default function Layout() {
  const { user, logout } = useAuth(); const { count } = useCart(); const nav = useNavigate();
  const links = (cls) => NAV.map(([to, label, ic]) => (
    <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `${cls}${isActive ? ' on' : ''}`}>
      <span aria-hidden>{ic}</span><span>{label}</span>{to === '/cart' && count > 0 && <b className="cnt">{count}</b>}
    </NavLink>));
  return (
   
<div className="shell">
  <aside className="side">

    <div className="brand">
      <img
        src="/logo.png"
        alt="Elxan Avto"
        className="sidebar-logo"
      />
    </div>

    <nav>{links('nl')}</nav>

    <div className="who">
      <strong>{user.shop_name || user.full_name}</strong>
      <small>{user.phone_number}</small>

      <button
        className="btn ghost"
        onClick={async () => {
          await logout();
          nav('/login');
        }}
      >
        Çıxış et
      </button>
    </div>

  </aside>

  <div className="main">
    {USE_MOCK && (
      <div className="mockbar">
        Demo rejimi — sınaq məlumatları istifadə olunur, serverə qoşulmayıb.
      </div>
    )}

    <main>
      <Outlet />
    </main>
  </div>

  <nav className="tabs">
    {links('tab')}
  </nav>
</div>

  );
}
