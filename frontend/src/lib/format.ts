export const priceText = (p: number) => (p === 0 ? 'Ücretsiz (bağış)' : `${p.toLocaleString('tr-TR')} ₺`)
export const dt = (s: string) => new Date(s).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
export const dateOnly = (s: string) => new Date(s).toLocaleDateString('tr-TR')
export const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
export const listingStatus: Record<string, string> = { draft: 'Taslak / düzenleme gerekli', pending: 'Onay bekliyor', published: 'Yayında', sold_out: 'Stok tükendi', expired: 'Süresi doldu', closed: 'İşletme kapattı', removed: 'Yönetici kaldırdı' }
export const resStatus: Record<string, string> = { pending: 'Talep bekliyor', approved: 'Onaylandı', rejected: 'Reddedildi', ready: 'Teslim almaya hazır', completed: 'Tamamlandı', cancelled: 'İptal edildi', expired: 'Süresi doldu', no_show: 'Teslim alınmadı' }
export const bizStatus: Record<string, string> = { pending: 'Doğrulama bekliyor', approved: 'Onaylı', rejected: 'Reddedildi' }
export { ILLER as cities, ILCELER } from './turkiye'

/** Teslim bitişine kalan süre (ms). Süre bitmişse 0. */
export const msLeft = (end: string, now = Date.now()) => Math.max(0, new Date(end).getTime() - now)
export const leftText = (ms: number) => {
  const m = Math.ceil(ms / 60000), h = Math.floor(m / 60)
  return h >= 1 ? `${h} sa ${m % 60} dk kaldı` : `${m} dk kaldı`
}
/** "Bitmek üzere": teslim penceresi açık ve bitişe 6 saat veya daha az var. */
export const URGENT_MS = 6 * 3600_000
export const isUrgent = (l: { pickup_start: string; pickup_end: string }, now = Date.now()) => {
  const left = msLeft(l.pickup_end, now)
  return left > 0 && left <= URGENT_MS && new Date(l.pickup_start).getTime() <= now
}

/** Rengi koyulaştırır (hover rengi için). */
export const darken = (hex: string, f = 0.78) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('')
