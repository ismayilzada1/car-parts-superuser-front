import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Catalog from './pages/Catalog.jsx';
import PartDetail from './pages/PartDetail.jsx';
import Cart from './pages/Cart.jsx';
import { Tickets, TicketDetail, Receipt } from './pages/Tickets.jsx';
import Debt from './pages/Debt.jsx';
import Profile from './pages/Profile.jsx';

function Protected({ children }) {
  const { user, booting } = useAuth();
  if (booting) return <Spinner label="Sessiya bərpa olunur…" />;
  return user ? children : <Navigate to="/login" replace />;
}
export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/catalog" replace /> : <Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Navigate to="/catalog" replace />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="catalog/:slug" element={<PartDetail />} />
        <Route path="analytics" element={<Dashboard />} />
        <Route path="cart" element={<Cart />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="tickets/:id/receipt" element={<Receipt />} />
        <Route path="debt" element={<Debt />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/catalog" replace />} />
    </Routes>
  );
}
