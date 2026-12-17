import { useEffect, useState, type ReactNode } from 'react'
import { Loader2, AlertTriangle, Inbox, ChevronDown, Eye, EyeOff } from 'lucide-react'
import { ApiError } from '../lib/api'

export const inputCls = 'w-full border border-neutral-300 rounded-lg px-3 py-2.5 bg-white mt-1 focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand'
export const btn = 'inline-flex items-center justify-center gap-2 bg-brand text-white px-4 py-2.5 rounded-lg font-medium hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand'
export const btn2 = 'inline-flex items-center justify-center gap-2 border border-brand text-brand px-4 py-2.5 rounded-lg font-medium hover:bg-cream disabled:opacity-50 disabled:cursor-not-allowed'
export const btnDanger = 'inline-flex items-center justify-center gap-2 bg-danger text-white px-3 py-2 rounded-md hover:opacity-90 disabled:opacity-50'

export const Loading = () => <div className="flex items-center gap-2 text-neutral-600 py-8" role="status"><Loader2 className="animate-spin" size={18} />Yükleniyor...</div>
export const Empty = ({ text }: { text: string }) => <div className="flex flex-col items-center gap-2 text-neutral-600 py-10 border border-dashed rounded-xl"><Inbox />{text}</div>
export const ErrorBox = ({ error, retry }: { error: string; retry?: () => void }) => (
  <div className="border border-danger/40 bg-red-50 text-danger rounded-md p-3 flex items-center gap-3 flex-wrap" role="alert">
    <AlertTriangle size={18} /><span className="flex-1">{error}</span>{retry && <button className={btn2} onClick={retry}>Tekrar dene</button>}
  </div>)
export const Ok = ({ text }: { text: string }) => <div className="border border-ok/40 bg-green-50 text-ok rounded-md p-3" role="status">{text}</div>
export const Badge = ({ children, tone = 'cream' }: { children: ReactNode; tone?: 'cream' | 'ok' | 'warn' | 'danger' }) => (
  <span className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${{ cream: 'bg-cream text-brand', ok: 'bg-ok text-white', warn: 'bg-warn text-white', danger: 'bg-danger text-white' }[tone]}`}>{children}</span>)
export const Field = ({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) => (
  <label className="block"><span className="text-sm font-medium">{label}{required && <span className="text-danger"> *</span>}</span>{children}
    {error && <span className="text-sm text-danger block mt-1">{error}</span>}</label>)

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true)
  const [n, setN] = useState(0)
  useEffect(() => {
    let live = true; setLoading(true); setError('')
    fn().then(d => live && setData(d)).catch((e: ApiError) => live && setError(e.message)).finally(() => live && setLoading(false))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n])
  return { data, error, loading, reload: () => setN(x => x + 1), setData }
}
export function Async<T>({ s, children, empty }: { s: ReturnType<typeof useLoad<T>>; children: (d: T) => ReactNode; empty?: string }) {
  if (s.loading && !s.data) return <Loading />
  if (s.error) return <ErrorBox error={s.error} retry={s.reload} />
  if (!s.data) return null
  if (empty && Array.isArray(s.data) && s.data.length === 0) return <Empty text={empty} />
  return <>{children(s.data)}</>
}

/** Açılır bölüm: başlığa basınca içerik görünür. Uzun/genel kısımlar için. */
export function Collapsible({ title, count, defaultOpen = false, children }: { title: ReactNode; count?: number; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="border border-neutral-200 rounded-xl bg-white">
      <button type="button" className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left font-semibold" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="flex items-center gap-2">{title}{count !== undefined && <span className="text-xs bg-cream text-brand rounded-full px-2 py-0.5 font-medium">{count}</span>}</span>
        <ChevronDown size={18} className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-4 pb-4 pt-1">{children}</div>}
    </section>)
}

/** Şifre alanı + göster/gizle düğmesi. */
export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false)
  return (
    <span className="relative block">
      <input {...props} type={show ? 'text' : 'password'} className={`${inputCls} pr-11`} />
      <button type="button" className="absolute right-1 top-1/2 -translate-y-1/2 mt-0.5 p-2 text-neutral-600 hover:text-brand rounded-md" aria-label={show ? 'Şifreyi gizle' : 'Şifreyi göster'} aria-pressed={show} onClick={() => setShow(!show)}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </span>)
}
