import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { MAX_QTY } from '../lib.js';
const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);
// Köhnə versiyalarda filial yazılmırdı — filialsız sətirlər atılır.
const read = (k) => { try { return (JSON.parse(localStorage.getItem(k)) || []).filter((i) => i.branch_id); } catch { return []; } };
// Hər istifadəçi üçün bir səbət (localStorage açarı cart:<userId>); səbət filiallara görə bölünür (hər sifariş bir filiala gedir).
export function CartProvider({ children }) {
  const { user } = useAuth();
  const key = `cart:${user?.id || 'guest'}`;
  const [st, setSt] = useState(() => ({ key, items: read(key) }));
  const items = st.key === key ? st.items : read(key);
  if (st.key !== key) setSt({ key, items });
  useEffect(() => { if (st.key === key) localStorage.setItem(key, JSON.stringify(st.items)); }, [st, key]);
  const update = (fn) => setSt((s) => ({ key, items: fn(s.key === key ? s.items : read(key)) }));
  const clampQty = (n) => Math.min(MAX_QTY, Math.max(1, n | 0));
  const is = (i, id, bid) => i.id === id && i.branch_id === bid;
  const add = (p, qty = 1, branch_id) => update((cur) => cur.some((i) => is(i, p.id, branch_id))
    ? cur.map((i) => (is(i, p.id, branch_id) ? { ...i, qty: clampQty(i.qty + qty) } : i))
    : [...cur, { id: p.id, branch_id, slug: p.slug, name: p.name, brand: p.brand, sku: p.sku, oem_number: p.oem_number, wholesale_price: p.wholesale_price, qty: clampQty(qty) }]);
  const setQty = (id, branch_id, qty) => update((cur) => cur.map((i) => (is(i, id, branch_id) ? { ...i, qty: clampQty(qty) } : i)));
  const remove = (id, branch_id) => update((cur) => cur.filter((i) => !is(i, id, branch_id)));
  const clear = (branch_id) => update((cur) => cur.filter((i) => i.branch_id !== branch_id));
  const count = items.reduce((s, i) => s + i.qty, 0);
  const countFor = (branch_id) => items.filter((i) => i.branch_id === branch_id).reduce((s, i) => s + i.qty, 0);
  return <Ctx.Provider value={{ items, add, setQty, remove, clear, count, countFor }}>{children}</Ctx.Provider>;
}
