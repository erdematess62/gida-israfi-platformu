import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, BarChart3 } from 'lucide-react'
import { api, ApiError, fileUrl } from '../lib/api'
import { bizStatus, days, dateOnly, dt, listingStatus, priceText, resStatus } from '../lib/format'
import { Async, Badge, Collapsible, ErrorBox, Field, Ok, btn, btn2, btnDanger, inputCls, useLoad } from '../components/ui'

export default function BusinessPanel() {
  const biz = useLoad<any>(() => api('/api/my/business'))
  const ls = useLoad<any[]>(() => api('/api/my/business/listings'))
  const rs = useLoad<any[]>(() => api('/api/my/business/reservations'))
  const [err, setErr] = useState('')
  const act = async (id: number, a: string) => { setErr(''); try { await api(`/api/reservations/${id}/${a}`, { body: {} }); rs.reload(); ls.reload() } catch (x) { setErr((x as ApiError).message) } }
  const close = async (id: number) => { if (!confirm('İlanı kapatmak istiyor musunuz?')) return; try { await api(`/api/listings/${id}/close`, { body: {} }); ls.reload() } catch (x) { setErr((x as ApiError).message) } }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap"><h1 className="text-xl font-bold">İşletme paneli</h1>
        <div className="flex gap-2 flex-wrap">
          <Link to="/isletme-paneli/siparislerim" className={btn2}><ShoppingBag size={16} />Siparişlerim</Link>
          <Link to="/isletme-paneli/istatistik" className={btn2}><BarChart3 size={16} />İstatistikler</Link></div></div>
      {err && <ErrorBox error={err} />}
      <Async s={biz}>{b => (<>
        <div className="bg-cream rounded-xl p-4 space-y-1">
          <div className="flex items-center gap-2 flex-wrap"><b>{b.name}</b><Badge tone={b.status === 'approved' ? 'ok' : b.status === 'rejected' ? 'danger' : 'warn'}>{bizStatus[b.status]}</Badge></div>
          <p className="text-sm text-neutral-700">{b.address}, {b.district}/{b.city}</p>
          {b.status === 'pending' && <p className="text-sm">Başvurunuz yönetici tarafından inceleniyor. Onaylanana kadar ilan yayınlayamazsınız.</p>}
          {b.status === 'rejected' && <p className="text-sm text-danger">Reddedildi: {b.reject_reason}</p>}
          <p className="text-sm">{b.is_open ? 'Şu an açık' : `Şu an kapalı${b.next_open ? ` · sonraki açılış ${dt(b.next_open)}` : ''}`}</p>
        </div>
        <Collapsible title="Genel rezervasyonlar" count={rs.data?.filter(r => r.status === 'pending').length || undefined}>
          <Async s={rs} empty="Henüz rezervasyon yok.">{d => <ul className="space-y-2">{d.map(r => (
            <li key={r.id} className="border rounded-xl p-3 flex justify-between gap-2 flex-wrap">
              <div><b>{r.listing_title}</b> × {r.quantity} · {r.customer_name}<br /><span className="text-sm text-neutral-600">{priceText(r.total_price)}{r.is_free ? '' : ' (işletmede ödenecek)'}</span></div>
              <div className="flex items-center gap-2 flex-wrap"><Badge>{resStatus[r.status]}</Badge>
                {r.status === 'pending' && <><button className={btn} onClick={() => act(r.id, 'approve')}>Onayla</button><button className={btnDanger} onClick={() => act(r.id, 'reject')}>Reddet</button></>}
                {r.status === 'approved' && <button className={btn2} onClick={() => act(r.id, 'ready')}>Hazır</button>}
                {['approved', 'ready'].includes(r.status) && <><button className={btn} onClick={() => act(r.id, 'complete')}>Teslim edildi</button><button className={btn2} onClick={() => act(r.id, 'no-show')}>Gelmedi</button></>}</div></li>))}</ul>}</Async>
        </Collapsible>
        <Collapsible title="İlanlarım" count={ls.data?.length}>
          <div className="mb-3"><Link to="/isletme-paneli/ilan" className={`${btn} ${b.status !== 'approved' ? 'pointer-events-none opacity-50' : ''}`} aria-disabled={b.status !== 'approved'}>Yeni ilan</Link></div>
          <Async s={ls} empty="Henüz ilanınız yok.">{d => <ul className="space-y-2">{d.map(l => (
            <li key={l.id} className="border rounded-xl p-3 flex justify-between gap-2 flex-wrap">
              <div><b>{l.title}</b> · {priceText(l.price)}<br /><span className="text-sm text-neutral-600">Kullanılabilir {l.qty_available} · Rezerve {l.qty_reserved} · Teslim {l.qty_delivered} / {l.qty_total}{l.stt ? ` · STT ${dateOnly(l.stt)}` : ''}</span>
                {l.reject_reason && <p className="text-sm text-danger">Gerekçe: {l.reject_reason}</p>}</div>
              <div className="flex items-center gap-2"><Badge tone={l.status === 'published' ? 'ok' : 'cream'}>{listingStatus[l.status]}</Badge>
                {!['closed', 'removed', 'expired'].includes(l.status) && <><Link to={`/isletme-paneli/ilan/${l.id}`} className={btn2}>Düzenle</Link><button className={btnDanger} onClick={() => close(l.id)}>Kapat</button></>}</div></li>))}</ul>}</Async>
        </Collapsible>
        <Collapsible title="Kullanıcı yorumları"><Reviews /></Collapsible>
        <Collapsible title="Profili düzenle"><ProfileEditor b={b} onSaved={biz.reload} /></Collapsible>
        <Collapsible title="Çalışma saatleri"><Hours initial={b.hours} onSaved={biz.reload} /></Collapsible>
      </>)}</Async>
    </div>)
}

function Reviews() {
  const rv = useLoad<any[]>(() => api('/api/my/business/reviews'))
  const [open, setOpen] = useState<number | null>(null); const [text, setText] = useState(''); const [err, setErr] = useState('')
  const send = async (id: number) => { setErr('')
    try { await api(`/api/my/business/reviews/${id}/reply`, { body: { text } }); setOpen(null); setText(''); rv.reload() } catch (x) { setErr((x as ApiError).message) } }
  return (
    <Async s={rv} empty="Henüz yorum yok.">{d => <ul className="space-y-3">{d.map(r => (
      <li key={r.id} className="border rounded-xl p-3 space-y-2 text-sm">
        <div><b className="text-warn">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</b> <span className="text-neutral-600">{r.user_name} · {dateOnly(r.created_at)}</span></div>
        {r.comment && <p>{r.comment}</p>}
        {r.photos.length > 0 && <div className="flex gap-2 flex-wrap">{r.photos.map((p: string) => <a key={p} href={fileUrl(p)} target="_blank" rel="noreferrer"><img src={fileUrl(p)} alt="Yorum fotoğrafı" className="h-20 w-20 object-cover rounded" /></a>)}</div>}
        {r.reply ? <p className="bg-cream rounded-md p-2"><b>Yanıtınız:</b> {r.reply}</p> : null}
        {open === r.id ? <div className="space-y-2">
          {err && <ErrorBox error={err} />}
          <textarea rows={3} maxLength={1000} className={inputCls} aria-label="Yanıtınız" value={text} onChange={e => setText(e.target.value)} />
          <div className="flex gap-2"><button className={btn} disabled={!text.trim()} onClick={() => send(r.id)}>Gönder</button><button className={btn2} onClick={() => setOpen(null)}>Vazgeç</button></div></div>
          : <button className={btn2} onClick={() => { setOpen(r.id); setText(r.reply ?? ''); setErr('') }}>{r.reply ? 'Yanıtı düzenle' : 'Yanıtla'}</button>}
      </li>))}</ul>}</Async>)
}

function ProfileEditor({ b, onSaved }: { b: any; onSaved: () => void }) {
  const [f, setF] = useState({ description: b.description ?? '', phone: b.phone ?? '', contact_email: b.contact_email ?? '', photo: b.photo ?? '' })
  const [file, setFile] = useState<File | null>(null); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const preview = file ? URL.createObjectURL(file) : f.photo ? fileUrl(f.photo) : ''
  const save = async (e: FormEvent) => { e.preventDefault(); setMsg(''); setErr(''); setBusy(true)
    try {
      let photo = f.photo
      if (file) { const fd = new FormData(); fd.append('file', file); photo = (await api<{ url: string }>('/api/uploads', { form: fd })).url }
      await api('/api/my/business/profile', { method: 'PATCH', body: { ...f, photo } })
      setFile(null); setF({ ...f, photo }); setMsg('Profil kaydedildi.'); onSaved()
    } catch (x) { setErr((x as ApiError).message) } finally { setBusy(false) } }
  return (
    <form onSubmit={save} className="space-y-3">
      {err && <ErrorBox error={err} />}{msg && <Ok text={msg} />}
      <div className="space-y-1"><span className="text-sm font-medium">İşletme fotoğrafı</span>
        {preview && <img src={preview} alt="İşletme fotoğrafı" className="h-32 w-full max-w-xs object-cover rounded-lg" />}
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Fotoğraf seç" onChange={e => setFile(e.target.files?.[0] ?? null)} className="block text-sm" />
        {f.photo && !file && <button type="button" className="text-sm underline text-danger" onClick={() => setF({ ...f, photo: '' })}>Fotoğrafı kaldır</button>}</div>
      <Field label="İşletme açıklaması"><textarea rows={4} maxLength={1500} className={inputCls} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="İşletmenizi ve paylaştığınız ürünleri tanıtın." /></Field>
      <div className="grid sm:grid-cols-2 gap-2">
        <Field label="Telefon"><input className={inputCls} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="İletişim e-postası"><input type="email" className={inputCls} value={f.contact_email} onChange={e => setF({ ...f, contact_email: e.target.value })} /></Field></div>
      <button className={btn} disabled={busy}>{busy ? 'Kaydediliyor...' : 'Kaydet'}</button>
    </form>)
}

function Hours({ initial, onSaved }: { initial: any[]; onSaved: () => void }) {
  const mk = () => days.map((_, i) => initial.find(h => h.weekday === i) ?? { weekday: i, open_time: '09:00', close_time: '18:00', is_closed: true })
  const [h, setH] = useState<any[]>(mk); const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  useEffect(() => setH(mk()), [initial]) // eslint-disable-line
  const save = async (e: FormEvent) => { e.preventDefault(); setMsg(''); setErr('')
    try { await api('/api/my/business/hours', { method: 'PUT', body: h }); setMsg('Çalışma saatleri kaydedildi.'); onSaved() } catch (x) { setErr((x as ApiError).message) } }
  const up = (i: number, k: string, v: any) => setH(h.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  return (
    <form onSubmit={save} className="space-y-2">
      <p className="text-sm text-neutral-600">Saatler Türkiye saatidir.</p>
      {err && <ErrorBox error={err} />}{msg && <Ok text={msg} />}
      {h.map((x, i) => (
        <div key={i} className="flex items-center gap-2 flex-wrap text-sm"><span className="w-24">{days[i]}</span>
          <label className="flex items-center gap-1"><input type="checkbox" checked={x.is_closed} onChange={e => up(i, 'is_closed', e.target.checked)} />Kapalı</label>
          <input aria-label={`${days[i]} açılış`} type="time" disabled={x.is_closed} value={x.open_time} onChange={e => up(i, 'open_time', e.target.value)} className="border rounded px-2 py-1" />
          –<input aria-label={`${days[i]} kapanış`} type="time" disabled={x.is_closed} value={x.close_time} onChange={e => up(i, 'close_time', e.target.value)} className="border rounded px-2 py-1" /></div>))}
      <button className={btn}>Kaydet</button>
    </form>)
}
