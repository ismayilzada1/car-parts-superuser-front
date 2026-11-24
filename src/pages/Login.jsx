import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert } from '../components/ui.jsx';
import { CheckCircleIcon } from '../components/icons.jsx';
import { isE164 } from '../lib.js';
import { USE_MOCK } from '../services/index.js';

export default function Login() {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    const p = phone.replace(/[\s()-]/g, '');
    if (!isE164(p))
      return setErr('Telefon nömrəsini beynəlxalq formatda daxil edin. Məsələn: +994501234567.');
    if (!pw) return setErr('Şifrənizi daxil edin.');
    setBusy(true);
    try {
      await login(p, pw);
    } catch (x) {
      setErr(
        x.code === 'WRONG_ROLE'
          ? x.message
          : x.status === 401
            ? 'Telefon nömrəsi və ya şifrə yanlışdır.'
            : x.code === 'ACCOUNT_SUSPENDED' || x.status === 403
              ? 'Bu hesab blok olunub. Zəhmət olmasa Elxan Avto ilə əlaqə saxlayın.'
              : x.status === 423 || x.status === 429 || x.code === 'ACCOUNT_LOCKED'
                ? 'Çoxsaylı uğursuz giriş cəhdi. 15 dəqiqə sonra yenidən cəhd edin'
                : 'Giriş mümkün olmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.'
      );
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <aside className="login-aside">
        <div className="login-brand">
          <img src="/logo.png" alt="Elxan Avto" />
        </div>

        <div className="login-hero">
          <span className="login-eyebrow">B2B Tərəfdaş Şəbəkəsi</span>
          <h2>Avtomobil ehtiyat hissələrinin topdansatış platforması</h2>
          <p>
            Filiallar üzrə anbar qalıqlarını real vaxtda yoxlayın, sifarişlərinizi birbaşa
            rəsmiləşdirin və qarşılıqlı hesablaşmaları izləyin.
          </p>
          <ul className="login-feats">
            <li>
              <CheckCircleIcon size={17} />
              <span>OEM və SKU kodları üzrə dəqiq kataloq axtarışı</span>
            </li>
            <li>
              <CheckCircleIcon size={17} />
              <span>Filiallar üzrə canlı stok və yolda olan mallar</span>
            </li>
            <li>
              <CheckCircleIcon size={17} />
              <span>Şəffaf sifariş statusu, qaimə və borc tarixçəsi</span>
            </li>
          </ul>
        </div>

        <div className="login-copy">© {new Date().getFullYear()} Elxan Avto · Bütün hüquqlar qorunur</div>
      </aside>

      <div className="login-main">
        <form className="login-card" onSubmit={submit} noValidate>
          <div className="login-mob-logo">
            <img src="/logo.png" alt="Elxan Avto" />
          </div>

          <div className="login-hd">
            <h1>Topdansatış portalı</h1>
            <p className="mut sm">Tərəfdaş hesabınıza daxil olmaq üçün məlumatları yazın.</p>
          </div>

          <Alert kind="err">{err}</Alert>

          <label>
            Telefon nömrəsi
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+994501234567"
              inputMode="tel"
              autoComplete="username"
            />
          </label>

          <label>
            Şifrə
            <input
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </label>

          <button className="btn pri block" disabled={busy}>
            {busy ? 'Daxil olunur…' : 'Daxil ol'}
          </button>

          <p className="login-footer">
            Şifrənizi unutmusunuz? Filialınızla əlaqə saxlayın.
          </p>

          {USE_MOCK && (
            <div className="demo-box">
              <strong>Demo giriş məlumatları</strong>
              <div className="mono">+994501234567 / demo1234</div>
              <div className="mono">Bloklanmış: +994500000000 / demo1234</div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
