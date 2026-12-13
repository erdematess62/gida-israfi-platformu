const BASE = import.meta.env.VITE_API_URL ?? ''
export class ApiError extends Error {
  status: number; fields: Record<string, string>
  constructor(status: number, message: string, fields: Record<string, string> = {}) { super(message); this.status = status; this.fields = fields }
}
export const getToken = () => localStorage.getItem('token')
export const setToken = (t: string | null) => (t ? localStorage.setItem('token', t) : localStorage.removeItem('token'))
export const fileUrl = (u: string) => (u.startsWith('http') ? u : BASE + u)

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const t = getToken(); if (t) headers.Authorization = `Bearer ${t}`
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  let res: Response
  try {
    res = await fetch(BASE + path, { method: opts.method ?? (opts.body || opts.form ? 'POST' : 'GET'), headers, body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined) })
  } catch { throw new ApiError(0, 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.') }
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const fields: Record<string, string> = {}
    for (const e of data.errors ?? []) fields[e.field] = e.message
    const msg = res.status === 500 ? 'Sunucuda bir hata oluştu. Lütfen daha sonra tekrar deneyin.' : typeof data.detail === 'string' ? data.detail : 'İşlem başarısız.'
    if (res.status === 401 && t) { setToken(null); window.dispatchEvent(new Event('auth-expired')) }
    throw new ApiError(res.status, msg, fields)
  }
  return data as T
}
