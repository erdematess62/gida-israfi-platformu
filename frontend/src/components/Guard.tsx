import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Loading } from './ui'
export default function Guard({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/giris" replace />
  if (!roles.includes(user.role)) return <Navigate to="/403" replace />
  return <>{children}</>
}
