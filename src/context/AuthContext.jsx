import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, USE_MOCK, setAuthLostHandler, hasStoredToken } from '../services/index.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const clear = useCallback(() => setUser(null), []);

  useEffect(() => {
    setAuthLostHandler(clear);
    localStorage.removeItem('cart');

    // If a valid short-lived access token already exists in sessionStorage (e.g. F5 reload or HMR),
    // fetch /me directly instead of rotating the single-use refresh token on every reload.
    const restore =
      !USE_MOCK && hasStoredToken()
        ? api.me.get().catch(() => api.auth.refresh().then(() => api.me.get()))
        : api.auth.refresh().then(() => api.me.get());

    restore
      .then(setUser)
      .catch(() => {})
      .finally(() => setBooting(false));
  }, [clear]);

  async function login(phone, password) {
    const r = await api.auth.login(phone, password);
    if (r.user?.role && r.user.role !== 'SUPER_USER') {
      await api.auth.logout().catch(() => {});
      throw Object.assign(new Error('Bu portal yalnız topdansatış müştəriləri üçündür.'), {
        code: 'WRONG_ROLE',
      });
    }
    setUser(await api.me.get());
  }

  async function logout() {
    if (user) localStorage.removeItem('cart:' + user.id);
    try {
      await api.auth.logout();
    } catch {
      // ignore logout network errors
    }
    setUser(null);
  }

  return (
    <Ctx.Provider value={{ user, booting, login, logout, setUser }}>
      {children}
    </Ctx.Provider>
  );
}
