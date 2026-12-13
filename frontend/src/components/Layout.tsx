import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Leaf, Menu, X } from 'lucide-react'
import { useAuth } from '../lib/auth'
const link = ({ isActive }: { isActive: boolean }) => `px-3 py-2 rounded-md text-sm ${isActive ? 'bg-brand text-white' : 'text-brand hover:bg-cream'}`
export default function Layout() {
  const { user, logout } = useAuth(); const nav = useNavigate(); const [open, setOpen] = useState(false)
  const panel = user?.role === 'admin' ? '/yonetici' : user?.role === 'business' ? '/isletme-paneli' : '/panel'
  const close = () => setOpen(false)
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-neutral-200 bg-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-bold text-brand flex items-center gap-2"><Leaf size={20} />Gıda Paylaşım</Link>
          <button className="sm:hidden p-2" aria-label="Menü" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          <nav className={`${open ? 'flex' : 'hidden'} sm:flex flex-col sm:flex-row gap-1 absolute sm:static top-full left-0 right-0 bg-white sm:bg-transparent p-3 sm:p-0 border-b sm:border-0`} onClick={close}>
            <NavLink to="/ilanlar" className={link}>İlanlar</NavLink>
            <NavLink to="/nasil-calisir" className={link}>Nasıl çalışır?</NavLink>
            {user ? <>
              <NavLink to={panel} className={link}>Panelim</NavLink>
              <button className="px-3 py-2 text-sm text-neutral-700 text-left" onClick={() => { logout(); nav('/') }}>Çıkış ({user.full_name.split(' ')[0]})</button>
            </> : <><NavLink to="/giris" className={link}>Giriş</NavLink><NavLink to="/kayit" className={link}>Kayıt</NavLink></>}
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6"><Outlet /></main>
      <footer className="bg-cream text-sm text-neutral-700">
        <div className="max-w-5xl mx-auto px-4 py-4 flex gap-4 flex-wrap">
          <Link to="/gizlilik">Gizlilik ve koşullar</Link><Link to="/iletisim">İletişim ve yardım</Link>
          <span className="ml-auto">Gıda israfını birlikte önleyelim</span>
        </div>
      </footer>
    </div>
  )
}
