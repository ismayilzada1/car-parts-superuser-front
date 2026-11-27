import { useEffect, useState, useCallback } from 'react';
import { STATUS, errText, scheduleRows } from '../lib.js';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CloseIcon,
  CartIcon,
  SearchIcon,
  PhoneIcon,
  ClockIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
} from './icons.jsx';

export { CartIcon, SearchIcon, PhoneIcon };

export function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-wrap">
      <input {...props} type={show ? 'text' : 'password'} />
      <button
        type="button"
        className="pw-toggle"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
        title={show ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
      >
        {show ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
      </button>
    </div>
  );
}

export const Spinner = ({ label = 'Yüklənir…' }) => (
  <div className="state">
    <div className="spin" />
    <p>{label}</p>
  </div>
);

export const ErrorBox = ({ error, onRetry }) => (
  <div className="state err" role="alert">
    <div className="state-ico">
      <AlertCircleIcon size={24} />
    </div>
    <p>{errText(error)}</p>
    {onRetry && (
      <button className="btn" onClick={onRetry}>
        Yenidən cəhd edin
      </button>
    )}
  </div>
);

export const Empty = ({ icon: Icon, title, children }) => (
  <div className="state empty">
    {Icon && (
      <div className="state-ico">
        <Icon size={24} />
      </div>
    )}
    <h3>{title}</h3>
    {children && <div className="empty-act">{children}</div>}
  </div>
);

export const Badge = ({ status }) => (
  <span className={`badge b-${status}`}>
    <span className="b-dot" aria-hidden="true" />
    {STATUS[status] || status}
  </span>
);

export function BranchSchedule({ openingHours }) {
  const rows = scheduleRows(openingHours);
  if (!rows.length) return null;

  return (
    <div className="bm-row">
      <ClockIcon size={15} />
      <div className="bm-hours">
        {rows.map((r, i) => (
          <div key={i}>
            {r.days}: {r.time}
          </div>
        ))}
      </div>
    </div>
  );
}

export const Alert = ({ kind = 'ok', children }) => {
  if (!children) return null;
  const Icon = kind === 'ok' ? CheckCircleIcon : AlertCircleIcon;
  return (
    <div className={`alert a-${kind}`} role={kind === 'err' ? 'alert' : 'status'}>
      <Icon size={17} className="alert-ico" />
      <div>{children}</div>
    </div>
  );
};

export function Modal({ title, children, onClose }) {
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-hd">
          <h3>{title}</h3>
          <button type="button" className="iconbtn sm-ico" aria-label="Bağla" onClick={onClose}>
            <CloseIcon size={16} />
          </button>
        </div>
        <div className="modal-bd">{children}</div>
      </div>
    </div>
  );
}

function pageRange(cur, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (cur <= 4) return [1, 2, 3, 4, 5, '…', total];
  if (cur >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '…', cur - 1, cur, cur + 1, '…', total];
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  pageSizes,
  onPageSize,
  noun = 'qeyd',
}) {
  const pages = Math.max(1, Math.ceil((total || 0) / pageSize));
  const cur = Math.min(Math.max(1, page), pages);
  const from = total > 0 ? (cur - 1) * pageSize + 1 : 0;
  const to = total > 0 ? Math.min(total, cur * pageSize) : 0;
  const items = pageRange(cur, pages);

  return (
    <div className="table-foot">
      <div className="tf-left">
        <span className="mut sm">
          {total > 0 ? (
            <>
              Göstərilir: <b>{from}–{to}</b> / cəmi <b>{total.toLocaleString('en-US')}</b> {noun}
            </>
          ) : (
            <>0 {noun}</>
          )}
        </span>
        {pageSizes && onPageSize && (
          <label className="tf-size">
            <span>Səhifədə:</span>
            <select
              value={pageSize}
              aria-label="Səhifədə sətir sayı"
              onChange={(e) => onPageSize(Number(e.target.value))}
            >
              {pageSizes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {pages > 1 && (
        <nav className="pg" aria-label="Səhifələmə">
          <button
            type="button"
            className="pg-btn"
            disabled={cur <= 1}
            onClick={() => onPage(cur - 1)}
            aria-label="Əvvəlki səhifə"
          >
            <ArrowLeftIcon />
            <span>Əvvəlki</span>
          </button>

          <div className="pg-nums">
            {items.map((it, idx) =>
              it === '…' ? (
                <span key={`e-${idx}`} className="pg-ell">
                  …
                </span>
              ) : (
                <button
                  key={it}
                  type="button"
                  className={`pg-num${it === cur ? ' on' : ''}`}
                  aria-current={it === cur ? 'page' : undefined}
                  onClick={() => it !== cur && onPage(it)}
                >
                  {it}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            className="pg-btn"
            disabled={cur >= pages}
            onClick={() => onPage(cur + 1)}
            aria-label="Növbəti səhifə"
          >
            <span>Növbəti</span>
            <ArrowRightIcon />
          </button>
        </nav>
      )}
    </div>
  );
}

export function useAsync(fn, deps) {
  const [s, set] = useState({ data: null, loading: true, error: null });
  const run = useCallback(() => {
    set((x) => ({ ...x, loading: true, error: null }));
    fn().then(
      (data) => set({ data, loading: false, error: null }),
      (error) => set({ data: null, loading: false, error })
    );
  }, deps); // eslint-disable-line
  useEffect(() => {
    run();
  }, [run]);
  return { ...s, reload: run };
}
