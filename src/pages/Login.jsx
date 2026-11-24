import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert } from '../components/ui.jsx';
import { isE164 } from '../lib.js';
import { USE_MOCK } from '../services/index.js';
export default function Login() {
  const { login } = useAuth();
  const [phone, setPhone] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr('');
    const p = phone.replace(/[\s()-]/g, '');
    if (!isE164(p)) return setErr('Telefon nömrəsini beynəlxalq formatda daxil edin. Məsələn: +994501234567.');
    if (!pw) return setErr('Şifrənizi daxil edin.');
    setBusy(true);
    try { await login(p, pw); }
    catch (x) {
      setErr(x.code === 'WRONG_ROLE' ? x.message
        : x.status === 401 ? 'Telefon nömrəsi və ya şifrə yanlışdır.'
        : x.code === 'ACCOUNT_SUSPENDED' || x.status === 403 ? 'Bu hesab blok olunub. Zəhmət olmasa Elxan Avto ilə əlaqə saxlayın.'
        : x.status === 423 || x.status === 429 || x.code === 'ACCOUNT_LOCKED' ? 'Çoxsaylı uğursuz giriş cəhdi. 15 dəqiqə sonra yenidən cəhd edin'
        : 'Giriş mümkün olmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.');
      setBusy(false);
    }
  }
  return (
     <div className="login">
    <form className="card login-card" onSubmit={submit} noValidate>

      <div className="login-header">
        <img
          src="/logo.png"
          alt="Elxan Avto"
          className="login-logo"
        />
      </div>

      <div className="login-intro">
        <h1>Topdansatış portalı</h1>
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
          autoComplete="current-password"
        />
      </label>

      <button className="btn pri" disabled={busy}>
        {busy ? 'Daxil olunur…' : 'Daxil ol'}
      </button>

      <p className="login-footer">
        Şifrənizi unutmusunuz? Filialınızla əlaqə saxlayın.
      </p>

      {USE_MOCK && (
        <p className="mut hint">
          Demo: +994501234567 / demo1234<br />
          Bloklanmış hesab: +994500000000 / demo1234
        </p>
      )}

    </form>
  </div>
  );
}
