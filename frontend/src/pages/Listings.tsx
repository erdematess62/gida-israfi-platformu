import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { cities } from '../lib/format'
import ListingCard from '../components/ListingCard'
import { Async, useLoad, inputCls } from '../components/ui'
export default function Listings() {
  const { user, loading } = useAuth()
  const [sp] = useSearchParams()
  const [q, setQ] = useState(''); const [cat, setCat] = useState(sp.get('kategori') ?? ''); const [price, setPrice] = useState(sp.get('fiyat') ?? '')
  const [city, setCity] = useState(''); const [district, setDistrict] = useState(''); const [now, setNow] = useState(false)
  const [init, setInit] = useState(false)
  // Kayıtlı kullanıcının şehri varsayılan arama bölgesidir (ilçe isteğe bağlı); "Tüm şehirler"i seçebilir.
  useEffect(() => { if (!loading && !init) { setInit(true); if (user?.city) setCity(user.city) } }, [loading, user, init])
  const cats = useLoad<any[]>(() => api('/api/categories'))
  const qs = new URLSearchParams(); if (q) qs.set('q', q); if (cat) qs.set('category_id', cat); if (price) qs.set('price', price)
  if (city) qs.set('city', city); if (district) qs.set('district', district); if (now) qs.set('available_now', 'true')
  const s = useLoad<any[]>(() => (loading ? Promise.resolve([]) : api('/api/listings?' + qs)), [qs.toString(), loading])
  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Gıda ilanları</h1>
      <div className="grid gap-2 sm:grid-cols-3 mb-4">
        <input aria-label="Ürün veya işletme ara" value={q} onChange={e => setQ(e.target.value)} placeholder="Ürün veya işletme ara..." className={inputCls} />
        <select aria-label="Kategori" value={cat} onChange={e => setCat(e.target.value)} className={inputCls}>
          <option value="">Tüm kategoriler</option>{cats.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select aria-label="Fiyat" value={price} onChange={e => setPrice(e.target.value)} className={inputCls}>
          <option value="">Ücretsiz ve ücretli</option><option value="free">Yalnızca ücretsiz</option><option value="paid">Yalnızca ücretli</option></select>
        <select aria-label="Şehir" value={city} onChange={e => setCity(e.target.value)} className={inputCls}>
          <option value="">Tüm şehirler</option>{cities.map(c => <option key={c}>{c}</option>)}</select>
        <input aria-label="İlçe" value={district} onChange={e => setDistrict(e.target.value)} placeholder="İlçe" className={inputCls} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={now} onChange={e => setNow(e.target.checked)} />Şimdi teslim alınabilir</label>
      </div>
      <Async s={s} empty="Bu filtrelere uygun ilan bulunamadı.">
        {d => <div className="grid gap-3 sm:grid-cols-2">{d.map(l => <ListingCard key={l.id} l={l} />)}</div>}
      </Async>
    </div>
  )
}
