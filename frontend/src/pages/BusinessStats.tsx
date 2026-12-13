import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Gift, Banknote, PackageCheck, Users, Percent, Star } from 'lucide-react'
import { api } from '../lib/api'
import { resStatus } from '../lib/format'
import { Async, useLoad } from '../components/ui'

type Stats = {
  days: number
  totals: { delivered: number; donated: number; revenue: number; reservations: number; customers: number; returning_customers: number; success_rate: number | null; active_listings: number; stock_left: number }
  series: { date: string; reservations: number; delivered: number }[]
  by_status: Record<string, number>
  top_listings: { title: string; delivered: number }[]
  rating: { average: number | null; count: number }
}
const tr = (n: number) => n.toLocaleString('tr-TR')
const short = (d: string) => new Date(d).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })
const statusColor: Record<string, string> = { completed: '#1f7a4d', approved: '#2f6f8f', ready: '#2f6f8f', pending: '#b7791f', rejected: '#9ca3af', cancelled: '#9ca3af', expired: '#9ca3af', no_show: '#c0392b' }

function Kpi({ icon: I, label, value, note }: { icon: any; label: string; value: string; note?: string }) {
  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-4 flex items-start gap-3">
      <span className="w-10 h-10 rounded-full bg-cream text-brand flex items-center justify-center shrink-0"><I size={20} /></span>
      <div><div className="text-2xl font-bold leading-none">{value}</div><div className="text-sm text-neutral-700 mt-1">{label}</div>{note && <div className="text-xs text-neutral-500">{note}</div>}</div>
    </div>)
}

/** Günlük teslim edilen ürün sütunları + rezervasyon çizgisi. Saf SVG, kütüphanesiz. */
function DailyChart({ data }: { data: Stats['series'] }) {
  const W = 420, H = 210, P = { l: 28, r: 14, t: 12, b: 28 }
  const max = Math.max(4, ...data.map(d => Math.max(d.delivered, d.reservations)))
  const iw = W - P.l - P.r, ih = H - P.t - P.b, bw = iw / data.length
  const y = (v: number) => P.t + ih - (v / max) * ih
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${(P.l + bw * i + bw / 2).toFixed(1)},${y(d.reservations).toFixed(1)}`).join(' ')
  const ticks = [0, Math.round(max / 2), max]
  const every = Math.ceil(data.length / 5)
  const empty = data.every(d => d.delivered === 0 && d.reservations === 0)
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Günlük rezervasyon ve teslim grafiği">
        {ticks.map(t => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#e5e7eb" /><text x={P.l - 6} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#6b7280">{t}</text></g>)}
        {data.map((d, i) => <g key={d.date}>
          <rect x={P.l + bw * i + bw * 0.15} width={bw * 0.7} y={y(d.delivered)} height={ih - (y(d.delivered) - P.t)} rx="2" fill="#1f7a4d"><title>{short(d.date)}: {d.delivered} ürün teslim, {d.reservations} rezervasyon</title></rect>
          {i % every === 0 && <text x={P.l + bw * i + bw / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#6b7280">{short(d.date)}</text>}
        </g>)}
        <path d={line} fill="none" stroke="#b7791f" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <figcaption className="flex gap-4 text-xs text-neutral-600 mt-1 flex-wrap">
        <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm inline-block" style={{ background: '#1f7a4d' }} />Teslim edilen ürün</span>
        <span className="flex items-center gap-1"><i className="w-4 h-0.5 inline-block" style={{ background: '#b7791f' }} />Rezervasyon sayısı</span>
        {empty && <span>Bu dönemde henüz hareket yok.</span>}
      </figcaption>
    </figure>)
}

function StatusBars({ by }: { by: Record<string, number> }) {
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]); const max = Math.max(1, ...rows.map(r => r[1]))
  if (!rows.length) return <p className="text-sm text-neutral-600">Henüz rezervasyon yok.</p>
  return <ul className="space-y-2">{rows.map(([k, v]) => (
    <li key={k} className="text-sm"><div className="flex justify-between"><span>{resStatus[k] ?? k}</span><b>{v}</b></div>
      <div className="h-2 bg-neutral-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(v / max) * 100}%`, background: statusColor[k] ?? '#6b7280' }} /></div></li>))}</ul>
}

export default function BusinessStats() {
  const [days, setDays] = useState(30)
  const s = useLoad<Stats>(() => api(`/api/my/business/stats?days=${days}`), [days])
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div><Link to="/isletme-paneli" className="text-sm text-brand inline-flex items-center gap-1"><ArrowLeft size={14} />İşletme paneli</Link><h1 className="text-xl font-bold">İstatistikler</h1></div>
        <div className="inline-flex border border-neutral-300 rounded-lg overflow-hidden" role="group" aria-label="Son kaç gün">
          {[7, 30, 90].map(d => <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={`px-3 sm:px-4 py-2 text-sm min-h-11 whitespace-nowrap ${days === d ? 'bg-brand text-white' : 'bg-white hover:bg-cream'}`}>{d} gün</button>)}
        </div>
      </div>
      <Async s={s}>{d => (<>
        <section className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          <Kpi icon={PackageCheck} label="Teslim edilen ürün" value={tr(d.totals.delivered)} note={`${d.totals.stock_left} ürün hâlâ rezerve edilebilir (${d.totals.active_listings} yayında ilan)`} />
          <Kpi icon={Gift} label="Bağışlanan ürün" value={tr(d.totals.donated)} note="Ücretsiz ilanlardan teslim edilen" />
          <Kpi icon={Banknote} label="Kazanılan tutar" value={`${tr(d.totals.revenue)} ₺`} note="Teslim edilen ücretli ilanlar (işletmede ödenen)" />
          <Kpi icon={Users} label="Farklı müşteri" value={tr(d.totals.customers)} note={`${d.totals.returning_customers} kişi birden fazla kez aldı`} />
          <Kpi icon={Percent} label="Teslim başarı oranı" value={d.totals.success_rate == null ? '—' : `%${d.totals.success_rate}`} note="Sonuçlanan rezervasyonlardan teslim edilen" />
          <Kpi icon={Star} label="Puan" value={d.rating.average ? d.rating.average.toFixed(1) : '—'} note={`${d.rating.count} değerlendirme`} />
        </section>
        <section className="bg-white border border-neutral-200 rounded-2xl p-4"><h2 className="font-semibold mb-2">Günlük hareket</h2><DailyChart data={d.series} /></section>
        <div className="grid gap-4 md:grid-cols-2">
          <section className="bg-white border border-neutral-200 rounded-2xl p-4"><h2 className="font-semibold mb-3">Rezervasyon sonuçları ({d.totals.reservations})</h2><StatusBars by={d.by_status} /></section>
          <section className="bg-white border border-neutral-200 rounded-2xl p-4"><h2 className="font-semibold mb-3">En çok teslim edilen ilanlar</h2>
            {d.top_listings.length === 0 ? <p className="text-sm text-neutral-600">Bu dönemde teslim edilen ürün yok.</p> :
              <ol className="space-y-2">{d.top_listings.map((l, i) => <li key={l.title} className="flex items-center gap-3 text-sm"><span className="w-6 h-6 rounded-full bg-cream text-brand flex items-center justify-center text-xs font-bold">{i + 1}</span><span className="flex-1 truncate">{l.title}</span><b>{l.delivered}</b></li>)}</ol>}
          </section>
        </div>
      </>)}</Async>
    </div>)
}
