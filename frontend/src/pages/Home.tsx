import { Link } from 'react-router-dom'
import { Store, Search, CalendarCheck, HandHeart, ArrowRight, Leaf } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import ListingCard from '../components/ListingCard'
import { Async, useLoad } from '../components/ui'

const steps = [
  { icon: Store, t: 'İşletme paylaşır', d: 'Gün sonunda kalan ürünler ücretsiz ya da işletmenin belirlediği fiyatla ilana çıkar.' },
  { icon: Search, t: 'Sen bulursun', d: 'Şehrine ve ilçene göre ilanlara bak, işletme açıkken rezerve et.' },
  { icon: CalendarCheck, t: 'Onay gelir', d: 'İşletme onaylayınca tam adres sana görünür.' },
  { icon: HandHeart, t: 'Teslim al', d: 'Belirtilen saatte git, ürünü al. Ödeme (varsa) işletmede.' },
]

export default function Home() {
  const { user } = useAuth()
  const s = useLoad<any[]>(() => api('/api/listings'))
  const st = useLoad<any>(() => api('/api/public/stats').catch(() => null))
  return (
    <div className="space-y-14 -mt-2">
      <section className="rounded-3xl bg-brand text-white px-6 py-10 sm:px-12 sm:py-14 relative overflow-hidden">
        <Leaf className="absolute -right-6 -bottom-6 opacity-10" size={220} aria-hidden />
        <div className="relative max-w-xl space-y-5">
          <p className="inline-flex items-center gap-2 bg-white/15 rounded-full px-3 py-1 text-sm"><Leaf size={14} />Gıda israfına karşı</p>
          <h1 className="text-3xl sm:text-4xl font-bold">Çöpe gitmesin, <span className="text-cream">paylaşılsın.</span></h1>
          <p className="text-white/90 text-lg">Fırınlar, marketler ve restoranlar gün sonunda kalan ürünleri bağış olarak ya da uygun fiyata sunuyor. Sen rezerve et, teslim al.</p>
          <div className="flex gap-3 flex-wrap pt-1">
            <Link to="/ilanlar" className="inline-flex items-center gap-2 bg-cream text-brand font-semibold px-5 py-3 rounded-lg hover:bg-white">İlanlara göz at <ArrowRight size={18} /></Link>
            {!user && <Link to="/kayit" className="inline-flex items-center gap-2 border border-white/60 px-5 py-3 rounded-lg hover:bg-white/10">İşletmeni ekle</Link>}
          </div>
        </div>
      </section>

      {st.data && (
        <section className="grid grid-cols-3 gap-3 text-center -mt-6" aria-label="Platform rakamları">
          {[['items_saved', 'ürün kurtarıldı'], ['businesses', 'işletme'], ['published_listings', 'açık ilan']].map(([k, t]) => (
            <div key={k} className="bg-white rounded-2xl border border-neutral-200 py-4 px-2"><div className="text-2xl font-bold text-brand">{st.data[k]}</div><div className="text-xs sm:text-sm text-neutral-600 leading-tight">{t}</div></div>))}
        </section>)}

      <section>
        <div className="flex items-end justify-between mb-4"><h2 className="text-xl font-bold">Şu an alınabilir</h2><Link to="/ilanlar" className="text-brand text-sm font-medium inline-flex items-center gap-1">Tümü <ArrowRight size={14} /></Link></div>
        <Async s={s} empty="Şu anda yayında ilan yok. Birazdan tekrar bak ya da işletmeni ekleyip ilk ilanı sen ver.">
          {d => <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.slice(0, 6).map(l => <ListingCard key={l.id} l={l} />)}</div>}
        </Async>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-4">Nasıl çalışır?</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: I, t, d }, i) => (
            <li key={t} className="bg-white rounded-2xl border border-neutral-200 p-5">
              <div className="flex items-center gap-3 mb-2"><span className="w-10 h-10 rounded-full bg-cream text-brand flex items-center justify-center"><I size={20} /></span><span className="text-sm text-neutral-500">Adım {i + 1}</span></div>
              <h3 className="font-semibold mb-1">{t}</h3><p className="text-sm text-neutral-700">{d}</p>
            </li>))}
        </ol>
      </section>

      <section className="rounded-3xl bg-cream px-6 py-8 sm:px-10 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div><h2 className="text-xl font-bold text-brand">İşletmen mi var?</h2><p className="text-neutral-700 max-w-lg">Kalan ürünleri çöpe atmak yerine ilana çıkar. İster bağışla, ister kendi fiyatını belirle.</p></div>
        <Link to="/kayit" className="inline-flex items-center justify-center gap-2 bg-brand text-white px-5 py-3 rounded-lg hover:bg-brand-dark shrink-0">İşletme olarak kaydol</Link>
      </section>
    </div>
  )
}
