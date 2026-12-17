import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, MapPin, Store } from 'lucide-react'
import { api } from '../lib/api'
import { Async, Badge, Collapsible, btn, useLoad } from '../components/ui'

type Biz = { id: number; name: string; type: string; city: string; district: string; address: string; lat: number; lng: number; is_open: boolean; listing_count: number }
type Pos = { lat: number; lng: number }

const km = (a: Pos, b: Pos) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
const pin = (open: boolean) => L.divIcon({
  className: '', iconSize: [30, 38], iconAnchor: [15, 38], popupAnchor: [0, -34],
  html: `<svg width="30" height="38" viewBox="0 0 30 38" aria-hidden="true"><path d="M15 1C7.3 1 1 7.2 1 14.8 1 25 15 37 15 37s14-12 14-22.2C29 7.2 22.7 1 15 1z" fill="${open ? '#1f5f3a' : '#6b7280'}" stroke="#fff" stroke-width="2"/><circle cx="15" cy="15" r="5.5" fill="#fff"/></svg>`,
})
const me = L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div style="width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 2px #2563eb"></div>' })

export default function MapPage() {
  const s = useLoad<Biz[]>(() => api('/api/businesses-map'))
  const focusId = Number(useSearchParams()[0].get('isletme')) || 0
  const [pos, setPos] = useState<Pos | null>(null)
  const [geoMsg, setGeoMsg] = useState('')
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const meMarker = useRef<L.Marker | null>(null)

  const sorted = useMemo(() => {
    const d = s.data ?? []
    return pos ? d.map(b => ({ ...b, km: km(pos, b) })).sort((a, b) => a.km - b.km) : d.map(b => ({ ...b, km: null as number | null }))
  }, [s.data, pos])

  useEffect(() => {
    if (!el.current || map.current) return
    map.current = L.map(el.current).setView([39, 35], 6)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    return () => { map.current?.remove(); map.current = null }
  }, [])

  useEffect(() => {
    if (!map.current || !layer.current || !s.data) return
    layer.current.clearLayers()
    s.data.forEach(b => {
      const m = L.marker([b.lat, b.lng], { icon: pin(b.is_open), title: b.name, alt: b.name })
      const box = document.createElement('div')
      box.innerHTML = `<strong></strong><br><span></span><br><span></span><br><span></span><br><a style="color:#1f5f3a;font-weight:600">İşletme sayfasını aç →</a>`
      box.querySelector('strong')!.textContent = b.name
      const sp = box.querySelectorAll('span')
      sp[0].textContent = `${b.type} · ${b.district}, ${b.city}`
      sp[2].textContent = `Adres: ${b.address}`
      sp[1].textContent = `${b.is_open ? 'Şu an açık' : 'Şu an kapalı'} · ${b.listing_count} açık ilan`
      const a = box.querySelector('a')!; a.setAttribute('href', `/isletme/${b.id}`)
      m.bindPopup(box).addTo(layer.current!)
      if (b.id === focusId) { map.current!.setView([b.lat, b.lng], 16); m.openPopup() }
    })
    if (!pos && !focusId && s.data.length) map.current.fitBounds(L.latLngBounds(s.data.map(b => [b.lat, b.lng] as [number, number])).pad(0.2), { maxZoom: 12 })
  }, [s.data]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!map.current || !pos) return
    meMarker.current?.remove()
    meMarker.current = L.marker([pos.lat, pos.lng], { icon: me, title: 'Konumun' }).addTo(map.current).bindPopup('Konumun')
    const near = [...sorted].slice(0, 3).map(b => [b.lat, b.lng] as [number, number])
    map.current.fitBounds(L.latLngBounds([[pos.lat, pos.lng], ...near]).pad(0.3), { maxZoom: 14 })
  }, [pos]) // eslint-disable-line react-hooks/exhaustive-deps

  const locate = () => {
    setGeoMsg('')
    if (!navigator.geolocation) return setGeoMsg('Tarayıcın konum özelliğini desteklemiyor.')
    setGeoMsg('Konumun alınıyor...')
    navigator.geolocation.getCurrentPosition(
      p => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); setGeoMsg('') },
      e => setGeoMsg(e.code === 1 ? 'Konum izni verilmedi. Tarayıcı adres çubuğundaki izin ayarından açabilirsin; haritayı yine de gezebilirsin.' : 'Konum alınamadı. Haritayı elle gezebilirsin.'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div><h1 className="text-2xl font-bold">Yakınındaki işletmeler</h1>
          <p className="text-neutral-600 text-sm">İşaretçiye tıkla, işletme sayfasına git. Adresler işletmelerin kendi bildirdiği açık adreslerdir; konum adresten bulunur, bulunamazsa ilçe civarı gösterilir.</p></div>
        <button className={btn} onClick={locate}><Crosshair size={18} />Konumumu kullan</button>
      </div>
      {geoMsg && <p className="text-sm text-neutral-700" role="status">{geoMsg}</p>}
      <div ref={el} className="h-[55vh] min-h-72 rounded-2xl border border-neutral-200 overflow-hidden z-0" aria-label="İşletmelerin haritası" />
      <Collapsible title="İşletme listesi" count={s.data?.length}>
      <Async s={s} empty="Haritada gösterilecek işletme yok.">
        {() => (
          <ul className="grid gap-3 sm:grid-cols-2">
            {sorted.map(b => (
              <li key={b.id}>
                <Link to={`/isletme/${b.id}`} className="card-hover flex items-center gap-3 bg-white border border-neutral-200 rounded-2xl p-4 hover:shadow-md">
                  <span className="w-10 h-10 rounded-full bg-cream text-brand flex items-center justify-center shrink-0"><Store size={20} /></span>
                  <span className="flex-1 min-w-0">
                    <span className="font-semibold block truncate">{b.name}</span>
                    <span className="text-sm text-neutral-600 flex items-center gap-1"><MapPin size={14} />{b.address}, {b.district}, {b.city}{b.km != null && <> · <strong>{b.km < 1 ? `${Math.round(b.km * 1000)} m` : `${b.km.toFixed(1)} km`}</strong></>}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1"><Badge tone={b.is_open ? 'ok' : 'cream'}>{b.is_open ? 'Açık' : 'Kapalı'}</Badge><span className="text-xs text-neutral-600">{b.listing_count} ilan</span></span>
                </Link>
              </li>))}
          </ul>)}
      </Async>
      </Collapsible>
    </div>
  )
}
