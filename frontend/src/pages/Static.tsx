import { Link } from 'react-router-dom'
export function Privacy() {
  return (
    <div className="space-y-3 max-w-2xl">
      <h1 className="text-xl font-bold">Gizlilik ve kullanım koşulları</h1>
      <p>Yalnızca hizmet için gerekli bilgileri (ad, e-posta, şehir/ilçe) topluyoruz. Gelir, ihtiyaç veya sosyal durum bilgisi istemiyoruz ve kullanıcıları bu yönde sınıflandırmıyoruz.</p>
      <p>İşletmelerin tam adresi herkese açık gösterilmez; yalnızca onaylanmış rezervasyon sahibine paylaşılır. Parolalar güvenli biçimde (hash) saklanır.</p>
      <h2 className="font-semibold">Kullanım koşulları (taslak)</h2>
      <ul className="list-disc pl-5 space-y-1">
        <li>İşletmeler, paylaştıkları ürünlerin tüketime uygunluğundan ve ilan bilgilerinin doğruluğundan sorumludur.</li>
        <li>Kullanıcılar günlük limitlere uymayı ve rezerve ettikleri ürünü zamanında teslim almayı kabul eder.</li>
        <li>Ücretli ürünlerin ödemesi işletmede yapılır; platform ödeme aracılığı yapmaz.</li>
        <li>Yanıltıcı veya uygunsuz ilanlar yönetici tarafından kaldırılabilir; hesaplar kısıtlanabilir.</li>
      </ul>
      <p className="text-sm text-neutral-600">Bu metin proje taslağıdır; yayına almadan önce hukuki olarak gözden geçirilmelidir.</p>
    </div>)
}
export function Contact() {
  return (
    <div className="space-y-3 max-w-2xl">
      <h1 className="text-xl font-bold">İletişim ve yardım</h1>
      <p>Bir ilan veya işletme hakkında sorun yaşarsanız ilan sayfasındaki <b>"Bu ilanı bildir"</b> bağlantısını kullanın; yöneticiler inceler.</p>
      <p>İletişim e-postası: <span className="text-neutral-600">[ekibin iletişim e-postası]</span></p>
      <p>Sık sorulanlar için <Link to="/nasil-calisir" className="underline text-brand">Nasıl çalışır?</Link> sayfasına bakın.</p>
    </div>)
}
export function NotFound() { return <div><h1 className="text-xl font-bold">404 – Sayfa bulunamadı</h1><Link to="/" className="underline text-brand">Ana sayfaya dön</Link></div> }
export function Forbidden() { return <div><h1 className="text-xl font-bold">403 – Bu sayfaya erişim yetkiniz yok</h1><Link to="/" className="underline text-brand">Ana sayfaya dön</Link></div> }
