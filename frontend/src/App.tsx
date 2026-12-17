import MapPage from './pages/MapPage'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Guard from './components/Guard'
import Home from './pages/Home'
import Listings from './pages/Listings'
import ListingDetail from './pages/ListingDetail'
import HowItWorks from './pages/HowItWorks'
import BusinessDetail from './pages/BusinessDetail'
import { Login, Register, Forgot, ResetPassword } from './pages/AuthPages'
import { Dashboard, Profile, ReservationDetail, MyOrders } from './pages/UserPages'
import BusinessStats from './pages/BusinessStats'
import BusinessPanel from './pages/BusinessPanel'
import ListingForm from './pages/ListingForm'
import AdminPanel from './pages/AdminPanel'
import { Privacy, Contact, NotFound, Forbidden } from './pages/Static'

const G = (roles: string[], el: React.ReactNode) => <Guard roles={roles}>{el}</Guard>
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="ilanlar" element={<Listings />} />
        <Route path="ilanlar/:id" element={<ListingDetail />} />
        <Route path="nasil-calisir" element={<HowItWorks />} />
        <Route path="harita" element={<MapPage />} />
        <Route path="isletme/:id" element={<BusinessDetail />} />
        <Route path="kayit" element={<Register />} />
        <Route path="giris" element={<Login />} />
        <Route path="sifremi-unuttum" element={<Forgot />} />
        <Route path="sifre-sifirla" element={<ResetPassword />} />
        <Route path="panel" element={G(['user'], <Dashboard />)} />
        <Route path="profil" element={G(['user', 'business', 'admin'], <Profile />)} />
        <Route path="rezervasyon/:id" element={G(['user', 'business', 'admin'], <ReservationDetail />)} />
        <Route path="isletme-paneli" element={G(['business'], <BusinessPanel />)} />
        <Route path="isletme-paneli/siparislerim" element={G(['business'], <MyOrders />)} />
        <Route path="isletme-paneli/istatistik" element={G(['business'], <BusinessStats />)} />
        <Route path="isletme-paneli/ilan" element={G(['business'], <ListingForm />)} />
        <Route path="isletme-paneli/ilan/:id" element={G(['business'], <ListingForm />)} />
        <Route path="yonetici" element={G(['admin'], <AdminPanel />)} />
        <Route path="gizlilik" element={<Privacy />} />
        <Route path="iletisim" element={<Contact />} />
        <Route path="403" element={<Forbidden />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
