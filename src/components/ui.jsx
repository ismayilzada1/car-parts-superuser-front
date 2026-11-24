import { useEffect, useState, useCallback } from 'react';
import { STATUS, errText } from '../lib.js';
export const Spinner = ({ label = 'Yüklənir…' }) => <div className="state"><div className="spin" /><p>{label}</p></div>;
export const ErrorBox = ({ error, onRetry }) => <div className="state err" role="alert"><p>{errText(error)}</p>{onRetry && <button className="btn" onClick={onRetry}>Yenidən cəhd edin</button>}</div>;
export const Empty = ({ title, children }) => <div className="state"><h3>{title}</h3>{children}</div>;
export const Badge = ({ status }) => <span className={`badge b-${status}`}>{STATUS[status] || status}</span>;
export const Alert = ({ kind = 'ok', children }) => children ? <div className={`alert a-${kind}`} role={kind === 'err' ? 'alert' : 'status'}>{children}</div> : null;
export function Modal({ title, children, onClose }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onClose]);
  return <div className="overlay" onClick={onClose}><div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}><h3>{title}</h3>{children}</div></div>;
}
export function useAsync(fn, deps) {
  const [s, set] = useState({ data: null, loading: true, error: null });
  const run = useCallback(() => { set((x) => ({ ...x, loading: true, error: null })); fn().then((data) => set({ data, loading: false, error: null }), (error) => set({ data: null, loading: false, error })); }, deps); // eslint-disable-line
  useEffect(() => { run(); }, [run]);
  return { ...s, reload: run };
}

const ico = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
export const CartIcon = () => <svg {...ico}><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2.5 3.5h2.7l2.3 11.2a1.6 1.6 0 0 0 1.6 1.3h8.1a1.6 1.6 0 0 0 1.6-1.2L21 8H6.2" /></svg>;
export const SearchIcon = () => <svg {...ico}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>;
export const PhoneIcon = () => <svg {...ico} width="18" height="18"><path d="M5 4h3.5l1.7 4.2-2.2 1.4a11 11 0 0 0 5.4 5.4l1.4-2.2L19 14.5V18a2 2 0 0 1-2 2A14 14 0 0 1 3 6a2 2 0 0 1 2-2Z" /></svg>;
