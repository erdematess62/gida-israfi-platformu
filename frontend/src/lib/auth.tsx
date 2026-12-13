import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, getToken, setToken } from './api'
export type User = { id: number; email: string; full_name: string; role: 'user' | 'business' | 'admin'; city: string; district: string }
type Ctx = { user: User | null; loading: boolean; login: (token: string, u: User) => void; logout: () => void; setUser: (u: User) => void }
const AuthCtx = createContext<Ctx>(null!)
export const useAuth = () => useContext(AuthCtx)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(!!getToken())
  useEffect(() => {
    if (getToken()) api<User>('/api/auth/me').then(setUser).catch(() => setToken(null)).finally(() => setLoading(false))
    const h = () => setUser(null); window.addEventListener('auth-expired', h); return () => window.removeEventListener('auth-expired', h)
  }, [])
  return <AuthCtx.Provider value={{ user, loading, setUser,
    login: (t, u) => { setToken(t); setUser(u) }, logout: () => { setToken(null); setUser(null) } }}>{children}</AuthCtx.Provider>
}
