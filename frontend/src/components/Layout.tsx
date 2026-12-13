import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Leaf, Menu, X } from 'lucide-react'
import { useAuth } from '../lib/auth'
const link = ({ isActive }: { isActive: boolean }) => `px-3 py-2 rounded-md text-sm font-medium ${isActive ? 'bg-cream text-brand' : 'text-neutral-700 hover:bg-cream hover:text-brand'}`
export default function Layout() {
  const { user, logout } = useAuth(); const nav = useNavigate(); const [open, setOpen] = useState(false)
  const panel = user?.role === 'admin' ? '/yonetici' : user?.role === 'business' ? '/isletme-paneli' : '/panel'
  const close = () => setOpen(false)
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-neutral-200 bg-white/95 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-bold text-brand flex items-center gap-2 text-lg"><span className="bg-brand text-white rounded-lg p-1.5 shrink-0 inline-flex"><Leaf size={16} /></span>Gıda Paylaşım</Link>
          <button className="sm:hidden p-2 inline-flex items-center" aria-label="Menü" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          <nav className={`${open ? 'flex' : 'hidden'} sm:flex flex-col sm:flex-row gap-1 absolute sm:static top-full left-0 right-0 bg-white sm:bg-transparent p-3 sm:p-0 border-b sm:border-0`} onClick={close}>
            <NavLink to="/ilanlar" className={link}>İlanlar</NavLink>
            <NavLink to="/harita" className={link}>Harita</NavLink>
            <NavLink to="/nasil-calisir" className={link}>Nasıl çalışır?</NavLink>
            {user ? <>
              <NavLink to={panel} className={link}>Panelim</NavLink>
              <button className="px-3 py-2 text-sm text-neutral-700 text-left" onClick={() => { logout(); nav('/') }}>Çıkış ({user.full_name.split(' ')[0]})</button>
            </> : <><NavLink to="/giris" className={link}>Giriş</NavLink><NavLink to="/kayit" className="px-4 py-2 rounded-md text-sm font-medium bg-brand text-white hover:bg-brand-dark text-center">Kayıt ol</NavLink></>}
          </nav>
        </div>
      </header>
      <div className="bg-warn text-white text-center text-sm py-1.5 px-3">Deneme sürümü: geri bildirimleriniz bizim için değerli. Ürünler ve işletmeler örnek amaçlıdır.</div>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8"><Outlet /></main>
      <footer className="bg-cream text-sm text-neutral-700 mt-8">
        <div className="max-w-5xl mx-auto px-4 py-4 flex gap-4 flex-wrap">
          <Link to="/gizlilik">Gizlilik ve koşullar</Link><Link to="/iletisim">İletişim ve yardım</Link>
          <span className="ml-auto flex items-center gap-1"><Leaf size={14} className="text-brand" />Gıda israfını birlikte önleyelim</span>
        </div>
      </footer>
    </div>
  )
}
