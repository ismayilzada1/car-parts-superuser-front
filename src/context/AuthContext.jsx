import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, setAuthLostHandler } from '../services/index.js';
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const clear = useCallback(() => setUser(null), []);
  useEffect(() => {
    setAuthLostHandler(clear);
    // Restore the session from the HttpOnly refresh cookie (single call: refresh tokens are single-use).
    api.auth.refresh().then(() => api.me.get()).then(setUser).catch(() => {}).finally(() => setBooting(false));
    localStorage.removeItem('cart'); // legacy key from older builds (carts are now stored per user)
  }, [clear]);
  async function login(phone, password) {
    const r = await api.auth.login(phone, password);
    // This portal is for Super Users only; staff/admin accounts use their own apps.
    if (r.user?.role && r.user.role !== 'SUPER_USER') {
      await api.auth.logout().catch(() => {});
      throw Object.assign(new Error('Bu portal yalnız topdansatış müştəriləri üçündür.'), { code: 'WRONG_ROLE' });
    }
    setUser(await api.me.get());
  }
  async function logout() {
    if (user) localStorage.removeItem('cart:' + user.id);
    try { await api.auth.logout(); } catch {}
    setUser(null);
  }
  return <Ctx.Provider value={{ user, booting, login, logout, setUser }}>{children}</Ctx.Provider>;
}
