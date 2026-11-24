import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert } from '../components/ui.jsx';
import { LogoutIcon, LockIcon } from '../components/icons.jsx';
import { errText } from '../lib.js';

const F = [
  ['full_name', 'Ad, soyad', true],
  ['email', 'E-poçt'],
  ['shop_name', 'Mağaza adı'],
  ['address_line', 'Ünvan'],
  ['city', 'Şəhər'],
  ['region', 'Rayon / region'],
  ['country', 'Ölkə'],
  ['tax_id', 'VÖEN'],
];
const MAXLEN = {
  full_name: 120,
  email: 255,
  shop_name: 160,
  address_line: 255,
  city: 120,
  region: 120,
  country: 120,
  tax_id: 60,
};
const PW_MIN = 10;

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState(() => Object.fromEntries(F.map(([k]) => [k, user[k] || ''])));
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ cur: '', n: '', c: '' });
  const [pm, setPm] = useState(null);
  const [pbusy, setPbusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    if (f.full_name.trim().length < 2)
      return setMsg(['err', 'Ad və soyad mütləqdir (ən azı 2 simvol).']);
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email.trim()))
      return setMsg(['err', 'Düzgün e-poçt ünvanı daxil edin.']);
    const over = F.find(([k]) => f[k].trim().length > MAXLEN[k]);
    if (over)
      return setMsg(['err', `"${over[1]}" çox uzundur (ən çox ${MAXLEN[over[0]]} simvol).`]);
    setBusy(true);
    try {
      setUser(
        await api.me.update(
          Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null]))
        )
      );
      setMsg(['ok', 'Profil yadda saxlanıldı.']);
    } catch (x) {
      setMsg([
        'err',
        x.status === 409
          ? 'Bu e-poçt ünvanı başqa hesabda istifadə olunur.'
          : errText(x),
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function change(e) {
    e.preventDefault();
    setPm(null);
    if (pw.n.length < PW_MIN)
      return setPm(['err', `Yeni şifrə ən azı ${PW_MIN} simvol olmalıdır.`]);
    if (pw.n.length > 128) return setPm(['err', 'Yeni şifrə ən çox 128 simvol ola bilər.']);
    if (pw.n !== pw.c) return setPm(['err', 'Yeni şifrələr uyğun gəlmir.']);
    if (pw.n === pw.cur) return setPm(['err', 'Yeni şifrə cari şifrədən fərqli olmalıdır.']);
    setPbusy(true);
    try {
      await api.auth.changePassword(pw.cur, pw.n);
      setPw({ cur: '', n: '', c: '' });
      setPm(['ok', 'Şifrə dəyişdirildi. Digər cihazlardakı sessiyalar bağlandı.']);
    } catch (x) {
      setPm([
        'err',
        x.code === 'INVALID_CREDENTIALS' ? 'Cari şifrə yanlışdır.' : errText(x),
      ]);
    } finally {
      setPbusy(false);
    }
  }

  const field = (k, label) => (
    <label key={k}>
      {label}
      <input
        value={f[k]}
        maxLength={MAXLEN[k]}
        onChange={(e) => setF({ ...f, [k]: e.target.value })}
        type={k === 'email' ? 'email' : 'text'}
      />
    </label>
  );

  return (
    <>
      <header className="ph">
        <div>
          <h1>Profil və parametrlər</h1>
          <p className="ph-sub">Şəxsi məlumatlar, mağaza rekvizitləri və təhlükəsizlik.</p>
        </div>
        <button
          className="btn"
          onClick={async () => {
            await logout();
            nav('/login');
          }}
        >
          <LogoutIcon size={15} />
          <span>Çıxış et</span>
        </button>
      </header>

      <div className="grid2" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={save}>
          <h2>Şəxsi və mağaza məlumatları</h2>
          <label>
            Telefon nömrəsi (giriş adı)
            <input value={user.phone_number} disabled />
          </label>

          <div className="form-grid2">
            {field('full_name', 'Ad, soyad')}
            {field('email', 'E-poçt')}
          </div>

          {field('shop_name', 'Mağaza adı')}
          {field('address_line', 'Ünvan')}

          <div className="form-grid2">
            {field('city', 'Şəhər')}
            {field('region', 'Rayon / region')}
          </div>

          <div className="form-grid2">
            {field('country', 'Ölkə')}
            {field('tax_id', 'VÖEN')}
          </div>

          <p className="mut sm" style={{ marginBottom: 14 }}>
            Telefon nömrəsini dəyişmək üçün Elxan Avto ilə əlaqə saxlayın.
          </p>

          {msg && <Alert kind={msg[0]}>{msg[1]}</Alert>}

          <button className="btn pri" disabled={busy}>
            {busy ? 'Saxlanılır…' : 'Dəyişiklikləri saxla'}
          </button>
        </form>

        <form className="card" onSubmit={change}>
          <div className="card-hd">
            <h2>Şifrəni dəyiş</h2>
            <span className="kpi-ico">
              <LockIcon size={16} />
            </span>
          </div>

          <label>
            Cari şifrə
            <input
              type="password"
              autoComplete="current-password"
              value={pw.cur}
              onChange={(e) => setPw({ ...pw, cur: e.target.value })}
              required
            />
          </label>

          <label>
            Yeni şifrə
            <input
              type="password"
              autoComplete="new-password"
              minLength={PW_MIN}
              maxLength="128"
              value={pw.n}
              onChange={(e) => setPw({ ...pw, n: e.target.value })}
              required
            />
          </label>

          <label>
            Yeni şifrəni təkrarlayın
            <input
              type="password"
              autoComplete="new-password"
              value={pw.c}
              onChange={(e) => setPw({ ...pw, c: e.target.value })}
              required
            />
          </label>

          <p className="mut sm" style={{ marginBottom: 14 }}>
            Təhlükəsizlik üçün ən azı {PW_MIN} simvol tələb olunur.
          </p>

          {pm && <Alert kind={pm[0]}>{pm[1]}</Alert>}

          <button className="btn pri" disabled={pbusy}>
            {pbusy ? 'Yenilənir…' : 'Şifrəni yenilə'}
          </button>
        </form>
      </div>
    </>
  );
}
