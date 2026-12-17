import { Link } from 'react-router-dom'
import { Clock, MapPin, Leaf } from 'lucide-react'
import { priceText, dateOnly } from '../lib/format'
import { fileUrl } from '../lib/api'
import { Badge } from './ui'
import { UrgencyTags } from './Countdown'
export default function ListingCard({ l }: { l: any }) {
  return (
    <Link to={`/ilanlar/${l.id}`} className="card-hover block rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg bg-white">
      <div className="relative">
      {l.photos?.[0]
        ? <img src={fileUrl(l.photos[0])} alt={l.title} className="w-full h-40 object-cover" loading="lazy" />
        : <div className="w-full h-40 bg-cream text-brand/40 flex items-center justify-center" aria-hidden><Leaf size={48} /></div>}
        <UrgencyTags l={l} />
      </div>
      <div className="p-4">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-semibold">{l.title}</h3>
          <Badge tone={l.is_free ? 'ok' : 'cream'}>{priceText(l.price)}</Badge>
        </div>
        {l.business && <p className="text-sm text-neutral-600 mt-1 flex items-center gap-1"><MapPin size={14} />{l.business.name} · {l.business.address ? `${l.business.address}, ` : ''}{l.business.district}, {l.business.city}</p>}
        <p className="text-sm mt-2">Kalan: <b>{l.qty_available}</b> {l.unit}</p>
        <p className="text-sm text-neutral-600 flex items-center gap-1"><Clock size={14} />{l.stt ? `Son tüketim: ${dateOnly(l.stt)}` : l.tett ? `Tavsiye edilen tüketim: ${dateOnly(l.tett)}` : ''}{l.package_state && ` · Ambalaj ${l.package_state === 'open' ? 'açık' : 'kapalı'}`}</p>
        {l.status === 'sold_out' && <div className="mt-2"><Badge tone="warn">Stok tükendi</Badge></div>}
        {l.business && !l.business.is_open && <div className="mt-2"><Badge tone="warn">İşletme şu an kapalı</Badge></div>}
      </div>
    </Link>
  )
}
