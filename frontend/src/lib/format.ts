export const priceText = (p: number) => (p === 0 ? 'Ücretsiz (bağış)' : `${p.toLocaleString('tr-TR')} ₺`)
export const dt = (s: string) => new Date(s).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
export const dateOnly = (s: string) => new Date(s).toLocaleDateString('tr-TR')
export const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
export const listingStatus: Record<string, string> = { draft: 'Taslak / düzenleme gerekli', pending: 'Onay bekliyor', published: 'Yayında', sold_out: 'Stok tükendi', expired: 'Süresi doldu', closed: 'İşletme kapattı', removed: 'Yönetici kaldırdı' }
export const resStatus: Record<string, string> = { pending: 'Talep bekliyor', approved: 'Onaylandı', rejected: 'Reddedildi', ready: 'Teslim almaya hazır', completed: 'Tamamlandı', cancelled: 'İptal edildi', expired: 'Süresi doldu', no_show: 'Teslim alınmadı' }
export const bizStatus: Record<string, string> = { pending: 'Doğrulama bekliyor', approved: 'Onaylı', rejected: 'Reddedildi' }
export const cities = ['Adana','Ankara','Antalya','Bursa','Diyarbakır','Eskişehir','Gaziantep','İstanbul','İzmir','Kayseri','Konya','Mersin','Samsun','Trabzon','Diğer']
