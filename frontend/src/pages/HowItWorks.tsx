export default function HowItWorks() {
  const steps = [
    ['İşletmeler ilan verir', 'Market, fırın, pastane ve restoranlar gün sonunda kalan ürünleri ücretsiz bağış olarak ya da kendi belirledikleri fiyatla ilan eder. İlanlar yönetici onayından sonra yayınlanır.'],
    ['Siz rezerve edersiniz', 'İlanları inceleyin, işletme açıkken adet seçerek rezervasyon yapın. Aşırı alımı önlemek için günlük limit vardır: ücretsiz ürünlerde 2, ücretli ürünlerde 5 adet.'],
    ['İşletme onaylar', 'İşletme talebinizi onaylayınca tam adres görünür. İptal ederseniz limit hakkınız geri verilir.'],
    ['Teslim alırsınız', 'Belirtilen saat aralığında ürünü teslim alın. Ücretli ürünlerin ödemesi işletmede yapılır; sitede online ödeme yoktur.'],
    ['Değerlendirirsiniz', 'Teslim sonrası işletmeyi 1-5 yıldızla değerlendirebilirsiniz.'],
  ]
  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-xl font-bold">Nasıl çalışır?</h1>
      <p>Amacımız gıda israfını önlemek. Platform kullanıcıları gelir veya ihtiyaç durumuna göre ayırmaz; herkes aynı koşullarla ilanlara ulaşır.</p>
      <ol className="space-y-3">{steps.map(([t, d], i) => (
        <li key={t} className="flex gap-3"><span className="bg-brand text-white rounded-full w-8 h-8 flex items-center justify-center shrink-0">{i + 1}</span>
          <div><h2 className="font-semibold">{t}</h2><p className="text-neutral-700">{d}</p></div></li>))}</ol>
    </div>)
}
