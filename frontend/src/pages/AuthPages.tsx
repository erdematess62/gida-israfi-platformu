import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { cities, ILCELER } from '../lib/format'
import { Field, ErrorBox, Ok, PasswordInput, btn, inputCls } from '../components/ui'

const home = (role: string) => (role === 'admin' ? '/yonetici' : role === 'business' ? '/isletme-paneli' : '/panel')
const errOf = (e: unknown) => e as ApiError

export function Login() {
  const { login } = useAuth(); const nav = useNavigate()
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const r = await api('/api/auth/login', { body: { email, password } }); login(r.token, r.user); nav(home(r.user.role)) }
    catch (x) { setErr(errOf(x).message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="max-w-sm mx-auto space-y-4 bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
      <h1 className="text-xl font-bold">Giriş</h1>
      {err && <ErrorBox error={err} />}
      <Field label="E-posta" required><input type="email" required className={inputCls} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></Field>
      <Field label="Parola" required><PasswordInput required value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /></Field>
      <button className={`${btn} w-full`} disabled={busy}>{busy ? 'Giriş yapılıyor...' : 'Giriş yap'}</button>
      <p className="text-sm flex justify-between"><Link to="/sifremi-unuttum" className="underline">Şifremi unuttum</Link><Link to="/kayit" className="underline">Hesap oluştur</Link></p>
    </form>)
}

export function Register() {
  const { login } = useAuth(); const nav = useNavigate()
  const [type, setType] = useState<'user' | 'business'>('user')
  const [f, setF] = useState<any>({ email: '', password: '', full_name: '', city: '', district: '' })
  const [b, setB] = useState<any>({ name: '', type: '', address: '', city: '', district: '', phone: '', verification_info: '' })
  const [err, setErr] = useState(''); const [fields, setFields] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false)
  const set = (k: string) => (e: any) => setF(k === 'city' ? { ...f, city: e.target.value, district: '' } : { ...f, [k]: e.target.value })
  const setb = (k: string) => (e: any) => setB({ ...b, [k]: e.target.value })
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setFields({}); setBusy(true)
    try {
      const body: any = { ...f, account_type: type }
      if (type === 'business') body.business = { ...b, city: b.city || f.city }
      const r = await api('/api/auth/register', { body }); login(r.token, r.user); nav(home(r.user.role))
    } catch (x) { setErr(errOf(x).message); setFields(errOf(x).fields ?? {}) } finally { setBusy(false) }
  }
  const er = (k: string) => fields[k]
  return (
    <form onSubmit={submit} className="max-w-md mx-auto space-y-4 bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
      <h1 className="text-xl font-bold">Kayıt</h1>
      <div className="flex gap-2" role="radiogroup" aria-label="Hesap türü">
        {([['user', 'Bireysel'], ['business', 'İşletme']] as const).map(([v, t]) => (
          <button type="button" key={v} role="radio" aria-checked={type === v} onClick={() => setType(v)} className={`flex-1 px-3 py-2 rounded-md border ${type === v ? 'bg-brand text-white' : 'text-brand'}`}>{t}</button>))}
      </div>
      {err && <ErrorBox error={err} />}
      <Field label="Ad soyad" required error={er('full_name')}><input required className={inputCls} value={f.full_name} onChange={set('full_name')} /></Field>
      <Field label="E-posta" required error={er('email')}><input type="email" required className={inputCls} value={f.email} onChange={set('email')} /></Field>
      <Field label="Parola (en az 8 karakter)" required error={er('password')}><PasswordInput minLength={8} required value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
      <Field label="Şehir" required error={er('city')}><select required className={inputCls} value={f.city} onChange={set('city')}><option value="">Seçin</option>{cities.map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="İlçe"><select className={inputCls} value={f.district} onChange={set('district')} disabled={!ILCELER[f.city]}><option value="">{f.city ? 'Seçin' : 'Önce il seçin'}</option>{(ILCELER[f.city] ?? []).map(d => <option key={d}>{d}</option>)}</select></Field>
      {type === 'business' && <fieldset className="space-y-3 border rounded-md p-3">
        <legend className="px-1 text-sm font-semibold">İşletme bilgileri</legend>
        <Field label="İşletme adı" required error={er('business.name')}><input required className={inputCls} value={b.name} onChange={setb('name')} /></Field>
        <Field label="İşletme türü (fırın, market...)" required error={er('business.type')}><input required className={inputCls} value={b.type} onChange={setb('type')} /></Field>
        <Field label="Açık adres (herkese görünür)" required error={er('business.address')}><input required className={inputCls} value={b.address} onChange={setb('address')} /></Field>
        <Field label="İşletme ili" required error={er('business.city')}><select required className={inputCls} value={b.city || f.city} onChange={e => setB({ ...b, city: e.target.value, district: '' })}><option value="">Seçin</option>{cities.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="İşletme ilçesi" required error={er('business.district')}><select required className={inputCls} value={b.district} onChange={setb('district')} disabled={!ILCELER[b.city || f.city]}><option value="">Seçin</option>{(ILCELER[b.city || f.city] ?? []).map(d => <option key={d}>{d}</option>)}</select></Field>
        <Field label="Telefon" required error={er('business.phone')}><input required className={inputCls} value={b.phone} onChange={setb('phone')} /></Field>
        <Field label="Doğrulama bilgisi (vergi no vb.)" required error={er('business.verification_info')}><input required className={inputCls} value={b.verification_info} onChange={setb('verification_info')} /></Field>
        <p className="text-xs text-neutral-600">Başvurunuz yönetici onayından sonra ilan yayınlayabilirsiniz. Çalışma saatlerini işletme panelinden girersiniz.</p>
      </fieldset>}
      <button className={`${btn} w-full`} disabled={busy}>{busy ? 'Kaydediliyor...' : 'Kayıt ol'}</button>
      <p className="text-sm">Hesabınız var mı? <Link to="/giris" className="underline">Giriş yapın</Link></p>
    </form>)
}

export function Forgot() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => { e.preventDefault(); setErr(''); setMsg('')
    try { const r = await api('/api/auth/forgot', { body: { email } }); setMsg(r.message) } catch (x) { setErr(errOf(x).message) } }
  return (
    <form onSubmit={submit} className="max-w-sm mx-auto space-y-4 bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
      <h1 className="text-xl font-bold">Şifremi unuttum</h1>
      {err && <ErrorBox error={err} />}{msg && <Ok text={msg} />}
      <Field label="E-posta" required><input type="email" required className={inputCls} value={email} onChange={e => setEmail(e.target.value)} /></Field>
      <button className={`${btn} w-full`}>Bağlantı gönder</button>
      <p className="text-xs text-neutral-600">E-posta servisi bağlanana kadar sıfırlama bağlantısı sunucu günlüğüne yazılır (geliştirme).</p>
    </form>)
}

export function ResetPassword() {
  const [sp] = useSearchParams(); const [password, setPassword] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => { e.preventDefault(); setErr(''); setMsg('')
    try { const r = await api('/api/auth/reset', { body: { token: sp.get('token') ?? '', password } }); setMsg(r.message) } catch (x) { setErr(errOf(x).message) } }
  return (
    <form onSubmit={submit} className="max-w-sm mx-auto space-y-4 bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
      <h1 className="text-xl font-bold">Yeni parola belirle</h1>
      {err && <ErrorBox error={err} />}{msg && <Ok text={msg} />}
      <Field label="Yeni parola" required><PasswordInput minLength={8} required value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" /></Field>
      <button className={`${btn} w-full`}>Parolayı güncelle</button>
      {msg && <Link to="/giris" className="underline text-sm">Giriş yap</Link>}
    </form>)
}
