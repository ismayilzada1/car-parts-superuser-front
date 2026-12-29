import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { USE_MOCK } from '../services/index.js';
import {
  DashboardIcon,
  CatalogIcon,
  CartIcon,
  OrdersIcon,
  LedgerIcon,
  UserIcon,
  LogoutIcon,
} from './icons.jsx';

const NAV = [
  ['/catalog', 'Kataloq', CatalogIcon],
  ['/analytics', 'Analitika', DashboardIcon],
  ['/cart', 'Səbət', CartIcon],
  ['/tickets', 'Sifarişlər', OrdersIcon],
  ['/debt', 'Borc', LedgerIcon],
  ['/profile', 'Profil', UserIcon],
];

function initialsOf(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'EA';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const nav = useNavigate();
  const displayName = user.shop_name || user.full_name;

  const links = (cls, iconSize) =>
    NAV.map(([to, label, Icon]) => (
      <NavLink
        key={to}
        to={to}
        end={to === '/'}
        className={({ isActive }) => `${cls}${isActive ? ' on' : ''}`}
      >
        <Icon size={iconSize} />
        <span>{label}</span>
        {to === '/cart' && count > 0 && <b className="cnt">{count}</b>}
      </NavLink>
    ));

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <img src="/logo.png" alt="Elxan Avto" className="sidebar-logo" />
          <span className="brand-sub">Topdansatış portalı</span>
        </div>

        <nav aria-label="Əsas menyu">{links('nl', 18)}</nav>

        <div className="who">
          <div className="who-row">
            <div className="who-av" aria-hidden="true">
              {initialsOf(displayName)}
            </div>
            <div className="who-meta">
              <strong title={displayName}>{displayName}</strong>
              <small>{user.phone_number}</small>
            </div>
          </div>

          <button
            type="button"
            className="side-logout"
            onClick={async () => {
              await logout();
              nav('/login');
            }}
          >
            <LogoutIcon size={16} />
            <span>Çıxış et</span>
          </button>
        </div>
      </aside>

      <div className="main">
        {USE_MOCK && (
          <div className="mockbar">
            <span className="mockbar-dot" aria-hidden="true" />
            <span>Demo rejimi — sınaq məlumatları istifadə olunur, serverə qoşulmayıb.</span>
          </div>
        )}

        <main>
          <Outlet />
        </main>
      </div>

      <nav className="tabs" aria-label="Mobil menyu">
        {links('tab', 18)}
      </nav>
    </div>
  );
}
