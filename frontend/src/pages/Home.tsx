import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import ListingCard from '../components/ListingCard'
import { Async, useLoad, btn } from '../components/ui'
export default function Home() {
  const s = useLoad<any[]>(() => api('/api/listings'))
  return (
    <div className="space-y-8">
      <section className="bg-cream rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-brand">Gıda israfını birlikte önleyelim</h1>
        <p className="mt-2 text-neutral-700">İşletmelerin gün sonunda kalan ürünleri, işletmenin tercihine göre ücretsiz bağış olarak ya da belirlediği fiyatla herkese açıktır. Amaç ürünün çöpe gitmemesi.</p>
        <Link to="/ilanlar" className={`${btn} mt-4`}>İlanlara göz at</Link>
      </section>
      <section>
        <h2 className="font-semibold mb-3">Son ilanlar</h2>
        <Async s={s} empty="Şu anda yayında ilan yok. Daha sonra tekrar kontrol edin.">
          {d => <div className="grid gap-3 sm:grid-cols-2">{d.slice(0, 6).map(l => <ListingCard key={l.id} l={l} />)}</div>}
        </Async>
      </section>
    </div>
  )
}
