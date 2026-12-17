import { useParams } from 'react-router-dom'
import { Star, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, fileUrl } from '../lib/api'
import { days, dateOnly } from '../lib/format'
import ListingCard from '../components/ListingCard'
import { Async, Badge, Collapsible, Empty, btn2, useLoad } from '../components/ui'
export default function BusinessDetail() {
  const { id } = useParams(); const s = useLoad<any>(() => api(`/api/businesses/${id}`), [id])
  return <Async s={s}>{b => (
    <div className="space-y-4">
      {b.photo && <img src={fileUrl(b.photo)} alt={b.name} className="w-full max-h-64 object-cover rounded-2xl" />}
      <div className="flex items-center gap-2 flex-wrap"><h1 className="text-xl font-bold">{b.name}</h1><Badge tone={b.is_open ? 'ok' : 'warn'}>{b.is_open ? 'Şu an açık' : 'Şu an kapalı'}</Badge></div>
      <p className="text-sm text-neutral-700">{b.type}</p>
      <p className="text-sm"><b>Adres:</b> {b.address}, {b.district}, {b.city}</p>
      <Link to={`/harita?isletme=${b.id}`} className={btn2}><MapPin size={16} />Konumu haritada göster</Link>
      <p className="flex items-center gap-1"><Star size={16} className="text-warn" />{b.rating.average ? `${b.rating.average} (${b.rating.count} değerlendirme)` : 'Henüz değerlendirme yok'}</p>
      {b.description && <p className="text-sm whitespace-pre-line">{b.description}</p>}
      <Collapsible title="Yayındaki ilanlar" count={b.listings.length} defaultOpen>
        {b.listings.length === 0 ? <Empty text="Bu işletmenin şu an yayında ilanı yok." /> : <div className="grid gap-3 sm:grid-cols-2">{b.listings.map((l: any) => <ListingCard key={l.id} l={{ ...l, business: { ...b, is_open: b.is_open } }} />)}</div>}</Collapsible>
      <Collapsible title="Çalışma saatleri">
        {b.hours.length === 0 ? <p className="text-sm text-neutral-600">Çalışma saatleri girilmemiş.</p> :
          <ul className="text-sm">{b.hours.map((h: any) => <li key={h.weekday}>{days[h.weekday]}: {h.is_closed ? 'Kapalı' : `${h.open_time} – ${h.close_time}`}</li>)}</ul>}</Collapsible>
      <Collapsible title="Kullanıcı yorumları" count={b.reviews.length}>
        {b.reviews.length === 0 ? <p className="text-sm text-neutral-600">Henüz yorum yok.</p> : <ul className="space-y-2">{b.reviews.map((r: any) => (
          <li key={r.id} className="border rounded-md p-3 text-sm space-y-1"><b className="text-warn">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</b> <span className="text-neutral-500">{dateOnly(r.created_at)}</span>
            {r.comment && <p>{r.comment}</p>}
            {r.photos?.length > 0 && <div className="flex gap-2 flex-wrap">{r.photos.map((p: string) => <a key={p} href={fileUrl(p)} target="_blank" rel="noreferrer"><img src={fileUrl(p)} alt="Yorum fotoğrafı" className="h-20 w-20 object-cover rounded" loading="lazy" /></a>)}</div>}
            {r.reply && <p className="bg-cream rounded-md p-2"><b>İşletme yanıtı:</b> {r.reply}</p>}</li>))}</ul>}</Collapsible>
    </div>)}</Async>
}
