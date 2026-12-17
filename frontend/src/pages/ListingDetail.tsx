import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError, fileUrl } from '../lib/api'
import { useAuth } from '../lib/auth'
import { MapPin } from 'lucide-react'
import { priceText, dt, dateOnly } from '../lib/format'
import { Async, Badge, ErrorBox, useLoad, btn, btn2, inputCls, Field } from '../components/ui'
export default function ListingDetail() {
  const { id } = useParams(); const { user } = useAuth(); const nav = useNavigate()
  const s = useLoad<any>(() => api(`/api/listings/${id}`), [id])
  const [qty, setQty] = useState(1); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const [rep, setRep] = useState(false); const [repText, setRepText] = useState(''); const [repKind, setRepKind] = useState('misleading'); const [repMsg, setRepMsg] = useState('')
  const reserve = async (l: any) => {
    setErr(''); setBusy(true)
    try { const r = await api('/api/reservations', { body: { listing_id: l.id, quantity: qty } }); nav(`/rezervasyon/${r.id}`) }
    catch (e) { setErr((e as ApiError).message); s.reload() } finally { setBusy(false) }
  }
  const report = async (l: any) => {
    setRepMsg('')
    try { await api('/api/complaints', { body: { listing_id: l.id, kind: repKind, text: repText } }); setRepMsg('Şikâyetiniz alındı.'); setRep(false); setRepText('') }
    catch (e) { setRepMsg((e as ApiError).message) }
  }
  return <Async s={s}>{l => {
    const canBuy = l.status === 'published' && l.business.is_open
    return (
      <div className="space-y-4">
        {l.photos.length > 0 && <div className="flex gap-2 overflow-x-auto">{l.photos.map((p: string) => <img key={p} src={fileUrl(p)} alt={l.title} className="h-48 rounded-lg object-cover" />)}</div>}
        <div className="flex items-start justify-between gap-2 flex-wrap"><h1 className="text-xl font-bold">{l.title}</h1><Badge tone={l.is_free ? 'ok' : 'cream'}>{priceText(l.price)}</Badge></div>
        {!l.is_free && <p className="text-sm bg-cream rounded-md p-2">Ödeme online yapılmaz; teslim alırken işletmede ödenir.</p>}
        <p>{l.description}</p>
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
          <div><dt className="inline font-medium">Kategori: </dt><dd className="inline">{l.category}</dd></div>
          <div><dt className="inline font-medium">Kalan: </dt><dd className="inline">{l.qty_available} {l.unit} {l.weight_info && `(${l.weight_info})`}</dd></div>
          {l.stt && <div><dt className="inline font-medium">Son Tüketim Tarihi (STT): </dt><dd className="inline">{dateOnly(l.stt)}</dd></div>}
          {l.tett && <div><dt className="inline font-medium">Tavsiye Edilen Tüketim Tarihi (TETT): </dt><dd className="inline">{dateOnly(l.tett)}</dd></div>}
          {l.prepared_at && <div><dt className="inline font-medium">Hazırlanma/paketlenme: </dt><dd className="inline">{dateOnly(l.prepared_at)}</dd></div>}
          {l.ingredients && <div><dt className="inline font-medium">Malzemeler: </dt><dd className="inline">{l.ingredients}</dd></div>}
          {l.allergens && <div><dt className="inline font-medium">Alerjenler: </dt><dd className="inline">{l.allergens}</dd></div>}
          {l.package_state && <div><dt className="inline font-medium">Ambalaj durumu: </dt><dd className="inline">{l.package_state === 'open' ? 'Açık' : 'Kapalı'}{l.packaging ? ` (${l.packaging})` : ''}</dd></div>}
          {l.storage && <div><dt className="inline font-medium">Saklama: </dt><dd className="inline">{l.storage}</dd></div>}
        </dl>
        <div className="text-sm space-y-2"><p>İşletme: <Link className="underline text-brand" to={`/isletme/${l.business.id}`}>{l.business.name}</Link></p>
          <p><b>Adres:</b> {l.business.address}, {l.business.district}, {l.business.city}</p>
          <Link to={`/harita?isletme=${l.business.id}`} className={btn2}><MapPin size={16} />Konumu haritada göster</Link></div>
        {!l.business.is_open && <p className="text-warn font-medium">İşletme şu an kapalı.{l.business.next_open && ` Bir sonraki açılış: ${dt(l.business.next_open)}.`} İlanı inceleyebilirsiniz, rezervasyon açılışta yapılır.</p>}
        {l.status !== 'published' && <Badge tone="warn">{l.status === 'sold_out' ? 'Stok tükendi' : 'Bu ilan rezervasyona kapalı'}</Badge>}
        {err && <ErrorBox error={err} />}
        {!user ? <Link to="/giris" className={btn}>Rezervasyon için giriş yapın</Link> : user.role === 'admin' ? null : (
          <div className="flex items-end gap-3 flex-wrap">
            <Field label="Adet"><input type="number" min={1} max={Math.max(l.qty_available, 1)} value={qty} onChange={e => setQty(Math.max(1, +e.target.value))} className={`${inputCls} w-24`} disabled={!canBuy} /></Field>
            <button className={btn} disabled={!canBuy || busy} onClick={() => reserve(l)}>{busy ? 'Gönderiliyor...' : 'Rezerve et'}</button>
          </div>)}
        {user && <div><button className="text-sm underline text-neutral-600" onClick={() => setRep(!rep)}>Bu ilanı bildir</button>
          {rep && <div className="mt-2 space-y-2 max-w-md">
            <select className={inputCls} value={repKind} onChange={e => setRepKind(e.target.value)} aria-label="Şikâyet türü"><option value="misleading">Yanıltıcı ürün bilgisi</option><option value="inappropriate">Uygunsuz ilan</option><option value="other">Diğer</option></select>
            <textarea className={inputCls} rows={3} value={repText} onChange={e => setRepText(e.target.value)} placeholder="Açıklama (en az 5 karakter)" />
            <button className={btn2} onClick={() => report(l)}>Gönder</button></div>}
          {repMsg && <p className="text-sm mt-1" role="status">{repMsg}</p>}</div>}
      </div>)
  }}</Async>
}
