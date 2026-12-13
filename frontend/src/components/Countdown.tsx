import { useEffect, useState } from 'react'
import { Timer } from 'lucide-react'
import { isUrgent, leftText, msLeft } from '../lib/format'

/** Dakikada bir yenilenen şimdiki zaman. */
export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), everyMs); return () => clearInterval(t) }, [everyMs])
  return now
}

/** Kartın üstündeki aciliyet etiketleri: "2 sa 10 dk kaldı" ve "Son N adet". Hiçbiri gerekmiyorsa boş döner. */
export function UrgencyTags({ l }: { l: any }) {
  const now = useNow()
  const urgent = l.status === 'published' && isUrgent(l, now)
  const few = l.status === 'published' && l.qty_available > 0 && l.qty_available <= 2
  if (!urgent && !few) return null
  return (
    <div className="absolute top-2 left-2 flex gap-1.5 flex-wrap">
      {urgent && <span className="inline-flex items-center gap-1 bg-warn text-white text-xs font-medium px-2 py-1 rounded-full shadow"><Timer size={12} />{leftText(msLeft(l.pickup_end, now))}</span>}
      {few && <span className="bg-danger text-white text-xs font-medium px-2 py-1 rounded-full shadow">Son {l.qty_available} {l.unit}</span>}
    </div>)
}
