import { Link } from 'react-router-dom'
import { Store, Search, CalendarCheck, HandHeart, ArrowRight, Leaf, Wheat, CakeSlice, Carrot, UtensilsCrossed, Soup, Drumstick, CupSoda, Baby, Package, Timer, Cloud, Gift } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import ListingCard from '../components/ListingCard'
import { Async, useLoad } from '../components/ui'
import CountUp from '../components/CountUp'
import { isUrgent, msLeft } from '../lib/format'
import { useNow } from '../components/Countdown'

// Ürün başına ortalama 0,5 kg varsayımı × kg başına ~2,5 kg CO2e (FAO 2013: 1,3 Gt israf ≈ 3,3 Gt CO2e). Tahmindir.
const CO2_PER_ITEM = 0.5 * 2.5
const catIcons: Record<string, any> = { 'Ekmek ve fırın ürünleri': Wheat, 'Pastane ürünleri': CakeSlice, 'Sebze ve meyveler': Carrot, 'Hazır yemekler': UtensilsCrossed, 'Çorbalar': Soup, 'Et ve tavuk ürünleri': Drumstick, 'İçecekler': CupSoda, 'Bebek mamaları': Baby, 'Diğer uygun ürünler': Package }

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
  const cats = useLoad<any[]>(() => api('/api/categories'))
  const now = useNow()
  const urgent = (s.data ?? []).filter(l => l.status === 'published' && isUrgent(l, now)).sort((a, b) => msLeft(a.pickup_end, now) - msLeft(b.pickup_end, now)).slice(0, 3)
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
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 -mt-6" aria-label="Platformun etkisi">
          {[{ i: Leaf, v: st.data.items_saved, t: 'ürün çöpe gitmedi' }, { i: Gift, v: st.data.items_donated, t: 'ürün bağışlandı' }, { i: Cloud, v: Math.round(st.data.items_saved * CO2_PER_ITEM), t: 'kg CO₂ tahmini önlendi', u: true }].map(({ i: I, v, t, u }) => (
            <div key={t} className="bg-white rounded-2xl border border-neutral-200 p-5 flex items-center gap-4">
              <span className="w-12 h-12 rounded-full bg-cream text-brand flex items-center justify-center shrink-0"><I size={24} /></span>
              <div><div className="text-3xl font-bold text-brand leading-none"><CountUp value={v} />{u && <sup className="text-xs text-neutral-500 ml-0.5">*</sup>}</div><div className="text-sm text-neutral-700 mt-1">{t}</div></div>
            </div>))}
          <p className="sm:col-span-3 text-xs text-neutral-500">* Tahmini değer: ürün başına ortalama 0,5 kg ve kg başına yaklaşık 2,5 kg CO₂e varsayımıyla (FAO, 2013: yılda 1,3 milyar ton israfın karbon ayak izi 3,3 milyar ton CO₂e). Gerçek ağırlıklar ilana göre değişir.</p>
        </section>)}

      <section>
        <h2 className="text-xl font-bold mb-4">Kategoriye göre keşfet</h2>
        <Async s={cats}>
          {d => <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">{d.map(c => { const I = catIcons[c.name] ?? Package; return (
            <li key={c.id}><Link to={`/ilanlar?kategori=${c.id}`} className="card-hover flex items-center gap-3 bg-white border border-neutral-200 rounded-2xl p-4 hover:shadow-md h-full">
              <span className="w-10 h-10 rounded-full bg-cream text-brand flex items-center justify-center shrink-0"><I size={20} /></span><span className="text-sm font-medium leading-tight">{c.name}</span></Link></li>) })}</ul>}
        </Async>
      </section>

      {urgent.length > 0 && (
        <section>
          <div className="flex items-end justify-between mb-4"><h2 className="text-xl font-bold flex items-center gap-2"><Timer className="text-warn" size={22} />Bitmek üzere</h2><span className="text-sm text-neutral-600">Teslim süresi dolmadan yetiş</span></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{urgent.map(l => <ListingCard key={l.id} l={l} />)}</div>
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
