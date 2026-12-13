import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { bizStatus, days, dt, listingStatus, priceText, resStatus } from '../lib/format'
import { Async, Badge, ErrorBox, Ok, btn, btn2, btnDanger, inputCls, useLoad } from '../components/ui'

export default function BusinessPanel() {
  const biz = useLoad<any>(() => api('/api/my/business'))
  const ls = useLoad<any[]>(() => api('/api/my/business/listings'))
  const rs = useLoad<any[]>(() => api('/api/my/business/reservations'))
  const [err, setErr] = useState('')
  const act = async (id: number, a: string) => { setErr(''); try { await api(`/api/reservations/${id}/${a}`, { body: {} }); rs.reload(); ls.reload() } catch (x) { setErr((x as ApiError).message) } }
  const close = async (id: number) => { if (!confirm('İlanı kapatmak istiyor musunuz?')) return; try { await api(`/api/listings/${id}/close`, { body: {} }); ls.reload() } catch (x) { setErr((x as ApiError).message) } }
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap"><h1 className="text-xl font-bold">İşletme paneli</h1><Link to="/isletme-paneli/istatistik" className={btn2}>İstatistikler</Link></div>
      {err && <ErrorBox error={err} />}
      <Async s={biz}>{b => (<>
        <div className="bg-cream rounded-xl p-4 space-y-1">
          <div className="flex items-center gap-2 flex-wrap"><b>{b.name}</b><Badge tone={b.status === 'approved' ? 'ok' : b.status === 'rejected' ? 'danger' : 'warn'}>{bizStatus[b.status]}</Badge></div>
          {b.status === 'pending' && <p className="text-sm">Başvurunuz yönetici tarafından inceleniyor. Onaylanana kadar ilan yayınlayamazsınız.</p>}
          {b.status === 'rejected' && <p className="text-sm text-danger">Reddedildi: {b.reject_reason}</p>}
          <p className="text-sm">{b.is_open ? 'Şu an açık' : `Şu an kapalı${b.next_open ? ` · sonraki açılış ${dt(b.next_open)}` : ''}`}</p>
        </div>
        <Hours initial={b.hours} onSaved={biz.reload} />
        <div className="flex gap-2 flex-wrap items-center"><h2 className="font-semibold flex-1">İlanlarım</h2>
          <Link to="/isletme-paneli/ilan" className={`${btn} ${b.status !== 'approved' ? 'pointer-events-none opacity-50' : ''}`} aria-disabled={b.status !== 'approved'}>Yeni ilan</Link></div>
      </>)}</Async>
      <Async s={ls} empty="Henüz ilanınız yok.">{d => <ul className="space-y-2">{d.map(l => (
        <li key={l.id} className="border rounded-xl p-3 flex justify-between gap-2 flex-wrap">
          <div><b>{l.title}</b> · {priceText(l.price)}<br /><span className="text-sm text-neutral-600">Kullanılabilir {l.qty_available} · Rezerve {l.qty_reserved} · Teslim {l.qty_delivered} / {l.qty_total}</span>
            {l.reject_reason && <p className="text-sm text-danger">Gerekçe: {l.reject_reason}</p>}</div>
          <div className="flex items-center gap-2"><Badge tone={l.status === 'published' ? 'ok' : 'cream'}>{listingStatus[l.status]}</Badge>
            {!['closed', 'removed', 'expired'].includes(l.status) && <><Link to={`/isletme-paneli/ilan/${l.id}`} className={btn2}>Düzenle</Link><button className={btnDanger} onClick={() => close(l.id)}>Kapat</button></>}</div></li>))}</ul>}</Async>
      <h2 className="font-semibold">Gelen rezervasyonlar</h2>
      <Async s={rs} empty="Henüz rezervasyon yok.">{d => <ul className="space-y-2">{d.map(r => (
        <li key={r.id} className="border rounded-xl p-3 flex justify-between gap-2 flex-wrap">
          <div><b>{r.listing_title}</b> × {r.quantity} · {r.customer_name}<br /><span className="text-sm text-neutral-600">{priceText(r.total_price)}{r.is_free ? '' : ' (işletmede ödenecek)'}</span></div>
          <div className="flex items-center gap-2 flex-wrap"><Badge>{resStatus[r.status]}</Badge>
            {r.status === 'pending' && <><button className={btn} onClick={() => act(r.id, 'approve')}>Onayla</button><button className={btnDanger} onClick={() => act(r.id, 'reject')}>Reddet</button></>}
            {r.status === 'approved' && <button className={btn2} onClick={() => act(r.id, 'ready')}>Hazır</button>}
            {['approved', 'ready'].includes(r.status) && <><button className={btn} onClick={() => act(r.id, 'complete')}>Teslim edildi</button><button className={btn2} onClick={() => act(r.id, 'no-show')}>Gelmedi</button></>}</div></li>))}</ul>}</Async>
    </div>)
}

function Hours({ initial, onSaved }: { initial: any[]; onSaved: () => void }) {
  const mk = () => days.map((_, i) => initial.find(h => h.weekday === i) ?? { weekday: i, open_time: '09:00', close_time: '18:00', is_closed: true })
  const [h, setH] = useState<any[]>(mk); const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  useEffect(() => setH(mk()), [initial]) // eslint-disable-line
  const save = async (e: FormEvent) => { e.preventDefault(); setMsg(''); setErr('')
    try { await api('/api/my/business/hours', { method: 'PUT', body: h }); setMsg('Çalışma saatleri kaydedildi.'); onSaved() } catch (x) { setErr((x as ApiError).message) } }
  const up = (i: number, k: string, v: any) => setH(h.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  return (
    <form onSubmit={save} className="border rounded-xl p-4 space-y-2">
      <h2 className="font-semibold">Çalışma saatleri (Türkiye saati)</h2>
      {err && <ErrorBox error={err} />}{msg && <Ok text={msg} />}
      {h.map((x, i) => (
        <div key={i} className="flex items-center gap-2 flex-wrap text-sm"><span className="w-24">{days[i]}</span>
          <label className="flex items-center gap-1"><input type="checkbox" checked={x.is_closed} onChange={e => up(i, 'is_closed', e.target.checked)} />Kapalı</label>
          <input aria-label={`${days[i]} açılış`} type="time" disabled={x.is_closed} value={x.open_time} onChange={e => up(i, 'open_time', e.target.value)} className="border rounded px-2 py-1" />
          –<input aria-label={`${days[i]} kapanış`} type="time" disabled={x.is_closed} value={x.close_time} onChange={e => up(i, 'close_time', e.target.value)} className="border rounded px-2 py-1" /></div>))}
      <button className={btn}>Kaydet</button>
    </form>)
}
