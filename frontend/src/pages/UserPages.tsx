import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { MapPin, ImagePlus } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { cities, ILCELER, priceText, resStatus } from '../lib/format'
import { Async, Badge, Collapsible, ErrorBox, Field, Ok, btn, btn2, inputCls, useLoad } from '../components/ui'

const tone = (s: string) => (['completed', 'approved', 'ready'].includes(s) ? 'ok' : ['pending'].includes(s) ? 'warn' : ['rejected', 'cancelled', 'expired', 'no_show'].includes(s) ? 'danger' : 'cream') as any

export function Dashboard() {
  const { user } = useAuth()
  const lim = useLoad<any>(() => api('/api/my/limits')); const rs = useLoad<any[]>(() => api('/api/my/reservations'))
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-2"><h1 className="text-xl font-bold">Merhaba, {user?.full_name}</h1><Link to="/profil" className={btn2}>Profili düzenle</Link></div>
      <Async s={lim}>{l => (
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="bg-cream rounded-xl p-3"><b>Bugün ücretsiz hakkınız</b><p>{l.free.remaining} / {l.free.limit} kaldı</p></div>
          <div className="bg-cream rounded-xl p-3"><b>Bugün ücretli hakkınız</b><p>{l.paid.remaining} / {l.paid.limit} kaldı</p></div>
          <p className="col-span-2 text-xs text-neutral-600">Limitler her gün 00:00'da (Türkiye saati) yenilenir.</p></div>)}</Async>
      <Collapsible title="Rezervasyonlarım" count={rs.data?.length} defaultOpen>
        <Async s={rs} empty="Henüz rezervasyonunuz yok.">{d => <ul className="space-y-2">{d.map(r => (
          <li key={r.id}><Link to={`/rezervasyon/${r.id}`} className="flex justify-between gap-2 border rounded-xl p-3 hover:shadow-sm flex-wrap">
            <span><b>{r.listing_title}</b> × {r.quantity}<br /><span className="text-sm text-neutral-600">{r.business_name} · {r.address}, {r.district}</span></span>
            <Badge tone={tone(r.status)}>{resStatus[r.status]}</Badge></Link></li>))}</ul>}</Async></Collapsible>
    </div>)
}

export function Profile() {
  const { user, setUser } = useAuth()
  const [f, setF] = useState({ full_name: user?.full_name ?? '', city: user?.city ?? '', district: user?.district ?? '' })
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => { e.preventDefault(); setMsg(''); setErr('')
    try { setUser(await api('/api/auth/me', { method: 'PATCH', body: f })); setMsg('Profiliniz güncellendi.') } catch (x) { setErr((x as ApiError).message) } }
  return (
    <form onSubmit={submit} className="max-w-sm space-y-3">
      <h1 className="text-xl font-bold">Profil düzenleme</h1>
      {err && <ErrorBox error={err} />}{msg && <Ok text={msg} />}
      <Field label="Ad soyad" required><input required minLength={2} className={inputCls} value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} /></Field>
      <Field label="Şehir (varsayılan arama bölgeniz)"><select className={inputCls} value={f.city} onChange={e => setF({ ...f, city: e.target.value, district: '' })}><option value="">Seçin</option>{cities.map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="İlçe"><select className={inputCls} value={f.district} onChange={e => setF({ ...f, district: e.target.value })} disabled={!ILCELER[f.city]}><option value="">Seçin</option>{(ILCELER[f.city] ?? []).map(d => <option key={d}>{d}</option>)}</select></Field>
      <p className="text-sm text-neutral-600">E-posta: {user?.email}</p>
      <button className={btn}>Kaydet</button>
    </form>)
}

export function ReservationDetail() {
  const { id } = useParams(); const s = useLoad<any>(() => api(`/api/reservations/${id}`), [id])
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [rating, setRating] = useState(5); const [comment, setComment] = useState(''); const [msg, setMsg] = useState(''); const [shots, setShots] = useState<File[]>([])
  const act = async (path: string, body?: unknown) => { setErr(''); setBusy(true)
    try { await api(`/api/reservations/${id}/${path}`, { body: body ?? {} }); s.reload() } catch (x) { setErr((x as ApiError).message) } finally { setBusy(false) } }
  return <Async s={s}>{r => (
    <div className="space-y-3 max-w-xl">
      <div className="flex items-center gap-2 flex-wrap"><h1 className="text-xl font-bold">Rezervasyon #{r.id}</h1><Badge tone={tone(r.status)}>{resStatus[r.status]}</Badge></div>
      <p><Link to={`/ilanlar/${r.listing_id}`} className="underline text-brand">{r.listing_title}</Link> × {r.quantity} {r.unit} · {priceText(r.total_price)}</p>
      <p className="text-sm">İşletme: <Link to={`/isletme/${r.business_id}`} className="underline">{r.business_name}</Link></p>
      {r.payment_note && <p className="text-sm bg-cream rounded-md p-2">{r.payment_note}</p>}
      <div className="text-sm border rounded-md p-3 space-y-2"><p><b>Adres:</b> {r.address} ({r.district}, {r.city})</p>
        {r.business_phone && <p><b>Telefon:</b> {r.business_phone}</p>}
        <Link to={`/harita?isletme=${r.business_id}`} className={btn2}><MapPin size={16} />Konumu haritada göster</Link></div>
      {err && <ErrorBox error={err} />}
      {['pending', 'approved', 'ready'].includes(r.status) && <button className={btn2} disabled={busy} onClick={() => confirm('Rezervasyonu iptal etmek istiyor musunuz?') && act('cancel')}>Rezervasyonu iptal et</button>}
      {r.can_review && <form className="border rounded-md p-3 space-y-2" onSubmit={async e => { e.preventDefault(); setErr('')
        try {
          const photos: string[] = []
          for (const file of shots) { const fd = new FormData(); fd.append('file', file); photos.push((await api<{ url: string }>('/api/uploads', { form: fd })).url) }
          await api(`/api/reservations/${id}/review`, { body: { rating, comment, photos } }); setMsg('Değerlendirmeniz kaydedildi.'); s.reload() } catch (x) { setErr((x as ApiError).message) } }}>
        <h2 className="font-semibold">İşletmeyi değerlendir</h2>
        <select aria-label="Puan" className={inputCls} value={rating} onChange={e => setRating(+e.target.value)}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} yıldız</option>)}</select>
        <textarea aria-label="Yorum" className={inputCls} rows={3} value={comment} onChange={e => setComment(e.target.value)} placeholder="Teslim alma deneyiminiz (isteğe bağlı)" />
        <div><label className="inline-flex items-center gap-2 text-sm cursor-pointer text-brand underline"><ImagePlus size={16} />Fotoğraf ekle (en fazla 3)
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={e => setShots([...shots, ...Array.from(e.target.files ?? [])].slice(0, 3))} /></label>
          {shots.length > 0 && <div className="flex gap-2 flex-wrap mt-2">{shots.map((f, i) => <div key={i} className="relative"><img src={URL.createObjectURL(f)} alt="Önizleme" className="h-16 w-16 object-cover rounded" />
            <button type="button" aria-label="Fotoğrafı kaldır" className="absolute -top-1 -right-1 bg-danger text-white rounded-full w-5 h-5 text-xs" onClick={() => setShots(shots.filter((_, j) => j !== i))}>×</button></div>)}</div>}</div>
        <button className={btn}>Gönder</button></form>}
      {msg && <Ok text={msg} />}
    </div>)}</Async>
}

/** İşletme hesabının müşteri olarak verdiği siparişler. */
export function MyOrders() {
  const rs = useLoad<any[]>(() => api('/api/my/reservations'))
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap"><h1 className="text-xl font-bold">Siparişlerim</h1><Link to="/isletme-paneli" className={btn2}>İşletme paneline dön</Link></div>
      <Async s={rs} empty="Henüz siparişiniz yok. İlanlardan rezervasyon yaptığınızda burada görünür.">{d => <ul className="space-y-2">{d.map(r => (
        <li key={r.id}><Link to={`/rezervasyon/${r.id}`} className="flex justify-between gap-2 border rounded-xl p-3 hover:shadow-sm flex-wrap">
          <span><b>{r.listing_title}</b> × {r.quantity}<br /><span className="text-sm text-neutral-600">{r.business_name} · {r.address}, {r.district}</span></span>
          <Badge tone={tone(r.status)}>{resStatus[r.status]}</Badge></Link></li>))}</ul>}</Async>
    </div>)
}
