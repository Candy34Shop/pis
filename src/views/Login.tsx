import { useState } from 'react';
import type { Employee } from '../lib';
import { checkPassword } from '../lib';
import { C, FONT } from '../ui';
import { useT } from '../i18n';

const LOCK_MINUTES = 15;
const LOCK_KEY = 'izin-giris-kilit';
type LockMap = Record<string, { attempts: number; lockedUntil?: number }>;
const readLocks = (): LockMap => { try { return JSON.parse(localStorage.getItem(LOCK_KEY) || '{}'); } catch { return {}; } };
const writeLocks = (m: LockMap) => { try { localStorage.setItem(LOCK_KEY, JSON.stringify(m)); } catch { /* localStorage kullanılamıyor */ } };

const EyeIcon = ({ open }: { open: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
    {!open && <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
  </svg>
);

/** Sicil/e-posta + şifre girişi. Şifreler hash'lenerek saklanır, ancak uygulama istemci tarafında çalıştığı ve
 * verisi ortak bir depoda (Page Storage) durduğu için bu, sunucu tarafı yetkilendirmenin yerini tutmaz —
 * gerçek kurumsal kullanımda bu alan bir SSO/kimlik sağlayıcısına bağlanmalıdır. Kilit, tarayıcı/cihaz bazlı
 * (localStorage) tutulur ve 15 dakika sonra kendiliğinden açılır; farklı bir cihaz veya tarayıcıdan deneme
 * bu kilidi etkilemez. */
export default function Login({ emps, onLogin, onForgot }: { emps: Employee[]; onLogin: (emp: Employee) => void; onForgot: (idOrEmail: string) => void }) {
  const tr = useT();
  const [idOrEmail, setIdOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [, forceTick] = useState(0);
  const idKey = idOrEmail.trim().toLowerCase();
  const lockEntry = idKey ? readLocks()[idKey] : undefined;
  const lockedUntil = lockEntry?.lockedUntil && lockEntry.lockedUntil > Date.now() ? lockEntry.lockedUntil : undefined;
  const locked = !!lockedUntil;
  const minutesLeft = lockedUntil ? Math.ceil((lockedUntil - Date.now()) / 60000) : 0;

  const recordAttempt = (key: string) => {
    if (!key) return;
    const locks = readLocks();
    const cur = locks[key] ?? { attempts: 0 };
    const attempts = cur.attempts + 1;
    locks[key] = attempts >= 5 ? { attempts: 0, lockedUntil: Date.now() + LOCK_MINUTES * 60000 } : { attempts };
    writeLocks(locks);
    forceTick((t) => t + 1);
  };
  const clearAttempts = (key: string) => { const locks = readLocks(); delete locks[key]; writeLocks(locks); };

  const submit = () => {
    setErr('');
    if (locked) return;
    const v = idKey;
    if (!v) return setErr(tr('login_err_id_required'));
    if (!password) return setErr(tr('login_err_pw_required'));
    const emp = emps.find((e) => e.active && (e.email.toLowerCase() === v || e.sicilNo.toLowerCase() === v));
    if (!emp) { recordAttempt(v); return setErr(tr('login_err_invalid')); }
    if (!emp.password) return setErr(tr('login_err_no_password'));
    if (!checkPassword(emp, password)) { recordAttempt(v); return setErr(tr('login_err_invalid')); }
    clearAttempts(v);
    onLogin(emp);
  };

  const sendForgot = () => {
    const v = idOrEmail.trim().toLowerCase();
    if (!v) return setErr(tr('login_err_forgot_required'));
    onForgot(v);
    setForgotSent(true);
  };

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: FONT, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 380, background: '#fff', border: `1px solid ${C.line}`, borderRadius: 12, padding: 32, boxShadow: '0 4px 20px rgba(20,24,28,.06)' }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: C.ink, marginBottom: 4 }}>{tr('app_title')}</div>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>{tr('login_subtitle')}</div>

        {!showForgot ? (
          <>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 5 }}>{tr('login_id_label')}</label>
            <input style={inp} value={idOrEmail} onChange={(e) => setIdOrEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="ad.soyad@sirket.com.tr" autoFocus disabled={locked} />
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.muted, margin: '14px 0 5px' }}>{tr('login_password_label')}</label>
            <div style={{ position: 'relative' }}>
              <input type={showPw ? 'text' : 'password'} style={{ ...inp, paddingRight: 40 }} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="••••••••" disabled={locked} />
              <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'} style={{ position: 'absolute', right: 8, top: 0, height: 40, display: 'flex', alignItems: 'center', background: 'none', border: 'none', color: C.muted, cursor: 'pointer' }}><EyeIcon open={showPw} /></button>
            </div>
            {err && <div role="alert" style={{ color: C.red, fontSize: 13, marginTop: 10 }}>{err}</div>}
            {locked && <div role="alert" style={{ color: C.red, fontSize: 13, marginTop: 10 }}>{tr('login_locked_minutes', { minutes: String(minutesLeft) })}</div>}
            <button onClick={submit} disabled={locked} style={{ width: '100%', height: 40, marginTop: 18, borderRadius: 7, border: 'none', background: locked ? '#9fb9b6' : C.teal, color: '#fff', fontWeight: 700, fontSize: 14.5, cursor: locked ? 'not-allowed' : 'pointer', fontFamily: FONT }}>{tr('login_btn')}</button>
            <button onClick={() => { setShowForgot(true); setErr(''); setForgotSent(false); }} style={{ display: 'block', margin: '14px auto 0', background: 'none', border: 'none', color: C.teal, fontSize: 13, cursor: 'pointer', fontFamily: FONT }}>{tr('login_forgot')}</button>
          </>
        ) : (
          <>
            {forgotSent ? (
              <div style={{ fontSize: 13.5, color: C.ink, lineHeight: 1.6 }}>{tr('login_forgot_sent')}</div>
            ) : (
              <>
                <div style={{ fontSize: 13.5, color: C.muted, marginBottom: 12 }}>{tr('login_forgot_hint')}</div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 5 }}>{tr('login_id_label')}</label>
                <input style={inp} value={idOrEmail} onChange={(e) => setIdOrEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendForgot()} autoFocus />
                {err && <div role="alert" style={{ color: C.red, fontSize: 13, marginTop: 10 }}>{err}</div>}
                <button onClick={sendForgot} style={{ width: '100%', height: 40, marginTop: 16, borderRadius: 7, border: 'none', background: C.teal, color: '#fff', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', fontFamily: FONT }}>{tr('login_forgot_send')}</button>
              </>
            )}
            <button onClick={() => { setShowForgot(false); setErr(''); setPassword(''); }} style={{ display: 'block', margin: '14px auto 0', background: 'none', border: 'none', color: C.muted, fontSize: 13, cursor: 'pointer', fontFamily: FONT }}>{tr('login_back')}</button>
          </>
        )}
      </div>
    </div>
  );
}

const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', height: 40, padding: '0 12px', border: '1px solid #c5cad0', borderRadius: 7, fontSize: 14.5, fontFamily: FONT, color: C.ink, background: '#fff' };
