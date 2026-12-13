import { useParams } from 'react-router-dom'
import { Star } from 'lucide-react'
import { api } from '../lib/api'
import { days, dateOnly } from '../lib/format'
import ListingCard from '../components/ListingCard'
import { Async, Badge, Empty, useLoad } from '../components/ui'
export default function BusinessDetail() {
  const { id } = useParams(); const s = useLoad<any>(() => api(`/api/businesses/${id}`), [id])
  return <Async s={s}>{b => (
    <div className="space-y-5">
      <div className="flex items-center gap-2 flex-wrap"><h1 className="text-xl font-bold">{b.name}</h1><Badge tone={b.is_open ? 'ok' : 'warn'}>{b.is_open ? 'Şu an açık' : 'Şu an kapalı'}</Badge></div>
      <p className="text-sm text-neutral-700">{b.type} · {b.district}, {b.city}</p>
      <p className="flex items-center gap-1"><Star size={16} className="text-warn" />{b.rating.average ? `${b.rating.average} (${b.rating.count} değerlendirme)` : 'Henüz değerlendirme yok'}</p>
      <section><h2 className="font-semibold mb-1">Çalışma saatleri</h2>
        {b.hours.length === 0 ? <p className="text-sm text-neutral-600">Çalışma saatleri girilmemiş.</p> :
          <ul className="text-sm">{b.hours.map((h: any) => <li key={h.weekday}>{days[h.weekday]}: {h.is_closed ? 'Kapalı' : `${h.open_time} – ${h.close_time}`}</li>)}</ul>}</section>
      <section><h2 className="font-semibold mb-2">Yayındaki ilanlar</h2>
        {b.listings.length === 0 ? <Empty text="Bu işletmenin şu an yayında ilanı yok." /> : <div className="grid gap-3 sm:grid-cols-2">{b.listings.map((l: any) => <ListingCard key={l.id} l={{ ...l, business: { ...b, is_open: b.is_open } }} />)}</div>}</section>
      <section><h2 className="font-semibold mb-2">Yorumlar</h2>
        {b.reviews.length === 0 ? <p className="text-sm text-neutral-600">Henüz yorum yok.</p> : <ul className="space-y-2">{b.reviews.map((r: any, i: number) => (
          <li key={i} className="border rounded-md p-3 text-sm"><b>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</b> <span className="text-neutral-500">{dateOnly(r.created_at)}</span><p>{r.comment}</p></li>))}</ul>}</section>
    </div>)}</Async>
}
