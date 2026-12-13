import { useState } from 'react'
import { api, ApiError } from '../lib/api'
import { bizStatus, dt, listingStatus, priceText } from '../lib/format'
import { Async, Badge, ErrorBox, btn, btn2, btnDanger, inputCls, useLoad } from '../components/ui'

const tabs = [['stats', 'İstatistikler'], ['biz', 'İşletme başvuruları'], ['listings', 'İlanlar'], ['users', 'Kullanıcılar'], ['complaints', 'Şikâyetler'], ['cats', 'Kategoriler'], ['log', 'İşlem geçmişi']] as const
export default function AdminPanel() {
  const [tab, setTab] = useState<string>('stats'); const [err, setErr] = useState('')
  const run = async (fn: () => Promise<unknown>, reload: () => void) => { setErr(''); try { await fn(); reload() } catch (x) { setErr((x as ApiError).message) } }
  const ask = (q: string) => { const r = prompt(q); return r === null ? null : r }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Yönetici paneli</h1>
      <div className="flex gap-1 flex-wrap" role="tablist">{tabs.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-3 py-2 rounded-md text-sm ${tab === k ? 'bg-brand text-white' : 'bg-cream text-brand'}`}>{t}</button>)}</div>
      {err && <ErrorBox error={err} />}
      {tab === 'stats' && <Stats />}
      {tab === 'biz' && <Biz run={run} ask={ask} />}
      {tab === 'listings' && <Listings run={run} ask={ask} />}
      {tab === 'users' && <Users run={run} ask={ask} />}
      {tab === 'complaints' && <Complaints run={run} ask={ask} />}
      {tab === 'cats' && <Cats run={run} />}
      {tab === 'log' && <Log />}
    </div>)
}
type P = { run: (fn: () => Promise<unknown>, reload: () => void) => void; ask: (q: string) => string | null }

function Stats() {
  const s = useLoad<any>(() => api('/api/admin/stats'))
  const L: Record<string, string> = { users: 'Bireysel kullanıcı', businesses: 'Onaylı işletme', pending_businesses: 'Bekleyen işletme', pending_listings: 'Onay bekleyen ilan', published_listings: 'Yayındaki ilan', open_complaints: 'Açık şikâyet', reservations: 'Toplam rezervasyon', completed_reservations: 'Tamamlanan', items_saved: 'Kurtarılan ürün adedi' }
  return <Async s={s}>{d => <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{Object.entries(L).map(([k, t]) => <div key={k} className="bg-cream rounded-xl p-4"><div className="text-2xl font-bold text-brand">{d[k]}</div><div className="text-sm">{t}</div></div>)}</div>}</Async>
}
function Biz({ run, ask }: P) {
  const s = useLoad<any[]>(() => api('/api/admin/businesses'))
  return <Async s={s} empty="Başvuru yok.">{d => <ul className="space-y-2">{d.map(b => (
    <li key={b.id} className="border rounded-xl p-3 flex justify-between gap-2 flex-wrap"><div><b>{b.name}</b> · {b.type} · {b.district}, {b.city}<br /><span className="text-sm text-neutral-600">{b.address} · {b.phone}<br />Doğrulama: {b.verification_info}</span></div>
      <div className="flex items-center gap-2"><Badge tone={b.status === 'approved' ? 'ok' : b.status === 'rejected' ? 'danger' : 'warn'}>{bizStatus[b.status]}</Badge>
        {b.status !== 'approved' && <button className={btn} onClick={() => run(() => api(`/api/admin/businesses/${b.id}/approve`, { body: {} }), s.reload)}>Onayla</button>}
        {b.status !== 'rejected' && <button className={btnDanger} onClick={() => { const r = ask('Red gerekçesi:'); if (r) run(() => api(`/api/admin/businesses/${b.id}/reject`, { body: { reason: r } }), s.reload) }}>Reddet</button>}</div></li>))}</ul>}</Async>
}
function Listings({ run, ask }: P) {
  const s = useLoad<any[]>(() => api('/api/admin/listings'))
  return <Async s={s} empty="İlan yok.">{d => <ul className="space-y-2">{d.map(l => (
    <li key={l.id} className="border rounded-xl p-3 flex justify-between gap-2 flex-wrap"><div><b>{l.title}</b> · {priceText(l.price)} · {l.qty_total} {l.unit}<br /><span className="text-sm text-neutral-600">{l.business?.name} · STT {l.stt ?? '-'} · TETT {l.tett ?? '-'} · Alerjen: {l.allergens || '-'} · {dt(l.pickup_start)}</span></div>
      <div className="flex items-center gap-2 flex-wrap"><Badge>{listingStatus[l.status]}</Badge>
        {l.status === 'pending' && <><button className={btn} onClick={() => run(() => api(`/api/admin/listings/${l.id}/approve`, { body: {} }), s.reload)}>Onayla</button>
          <button className={btnDanger} onClick={() => { const r = ask('Red gerekçesi:'); if (r) run(() => api(`/api/admin/listings/${l.id}/reject`, { body: { reason: r } }), s.reload) }}>Reddet</button></>}
        {!['removed', 'closed', 'expired'].includes(l.status) && <button className={btn2} onClick={() => { const r = ask('Kaldırma gerekçesi:'); if (r !== null) run(() => api(`/api/admin/listings/${l.id}/remove`, { body: { reason: r } }), s.reload) }}>Kaldır</button>}</div></li>))}</ul>}</Async>
}
function Users({ run, ask }: P) {
  const s = useLoad<any[]>(() => api('/api/admin/users'))
  return <Async s={s}>{d => <ul className="space-y-2">{d.map(u => (
    <li key={u.id} className="border rounded-xl p-3 flex justify-between gap-2 flex-wrap"><span>{u.full_name} · {u.email} · <Badge>{u.role}</Badge></span>
      {u.role !== 'admin' && (u.is_active ? <button className={btnDanger} onClick={() => { const r = ask('Kısıtlama gerekçesi:'); if (r !== null) run(() => api(`/api/admin/users/${u.id}/restrict`, { body: { reason: r } }), s.reload) }}>Kısıtla</button>
        : <button className={btn2} onClick={() => run(() => api(`/api/admin/users/${u.id}/unrestrict`, { body: {} }), s.reload)}>Kısıtlamayı kaldır</button>)}</li>))}</ul>}</Async>
}
function Complaints({ run, ask }: P) {
  const s = useLoad<any[]>(() => api('/api/admin/complaints'))
  return <Async s={s} empty="Şikâyet yok.">{d => <ul className="space-y-2">{d.map(c => (
    <li key={c.id} className="border rounded-xl p-3 flex justify-between gap-2 flex-wrap"><div><b>{c.kind}</b> · ilan #{c.listing_id ?? '-'} · işletme #{c.business_id ?? '-'}<p className="text-sm">{c.text}</p>{c.admin_note && <p className="text-xs text-neutral-600">Not: {c.admin_note}</p>}</div>
      <div className="flex items-center gap-2"><Badge tone={c.status === 'open' ? 'warn' : 'cream'}>{c.status}</Badge>
        {c.status === 'open' && <><button className={btn} onClick={() => { const r = ask('Çözüm notu:'); if (r !== null) run(() => api(`/api/admin/complaints/${c.id}/resolve`, { body: { reason: r } }), s.reload) }}>Çözüldü</button>
          <button className={btn2} onClick={() => { const r = ask('Reddetme notu:'); if (r !== null) run(() => api(`/api/admin/complaints/${c.id}/resolve?dismiss=true`, { body: { reason: r } }), s.reload) }}>Geçersiz</button></>}</div></li>))}</ul>}</Async>
}
function Cats({ run }: Pick<P, 'run'>) {
  const s = useLoad<any[]>(() => api('/api/categories')); const [name, setName] = useState('')
  return (<div className="space-y-3">
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); run(() => api('/api/admin/categories', { body: { name } }), () => { setName(''); s.reload() }) }}>
      <input aria-label="Yeni kategori" className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="Yeni kategori adı" minLength={2} required /><button className={btn}>Ekle</button></form>
    <Async s={s}>{d => <ul className="space-y-1">{d.map(c => <li key={c.id} className="border rounded-md p-2 flex justify-between"><span>{c.name}</span>
      <button className={btn2} onClick={() => run(() => api(`/api/admin/categories/${c.id}`, { method: 'PUT', body: { name: c.name, parent_id: c.parent_id, active: false } }), s.reload)}>Pasifleştir</button></li>)}</ul>}</Async></div>)
}
function Log() {
  const s = useLoad<any[]>(() => api('/api/admin/actions'))
  return <Async s={s} empty="Henüz işlem yok.">{d => <ul className="space-y-1 text-sm">{d.map(a => <li key={a.id} className="border rounded-md p-2">{dt(a.created_at)} · <b>{a.action}</b> · {a.target_type} #{a.target_id}{a.note && ` · ${a.note}`}</li>)}</ul>}</Async>
}
