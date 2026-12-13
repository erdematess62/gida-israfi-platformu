import { useEffect, useRef, useState } from 'react'

/** Görünür olunca 0'dan değere sayar. Hareketi azaltma tercihi varsa doğrudan değeri gösterir. */
export default function CountUp({ value, ms = 1200 }: { value: number; ms?: number }) {
  const [n, setN] = useState(0); const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || value === 0) { setN(value); return }
    let raf = 0, started = false
    const run = () => { const t0 = performance.now(); const step = (t: number) => { const k = Math.min(1, (t - t0) / ms); setN(Math.round(value * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step) }; raf = requestAnimationFrame(step) }
    const io = new IntersectionObserver(es => { if (!started && es[0].isIntersecting) { started = true; run() } })
    if (ref.current) io.observe(ref.current)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [value, ms])
  return <span ref={ref}>{n.toLocaleString('tr-TR')}</span>
}
