# Teknik Plan – Gıda İsrafını Önleme ve Paylaşım Platformu

Kaynak: PROJECT_REQUIREMENTS.md. Durum: Faz 1-6 uygulandı (bkz. README.md). Faz 7: PostgreSQL'de deneme ve manuel deploy kaldı.

## 1. Mimari
- Frontend: React + TypeScript + Vite + Tailwind + React Router + Lucide (mobil öncelikli)
- Backend: Python + FastAPI (REST, JWT, rol bazlı yetki), SQLAlchemy + Alembic
- Veritabanı: PostgreSQL
- Klasörler: `frontend/`, `backend/`, `docs/`
- Zaman dilimi: Europe/Istanbul

## 2. Aşamalar
| Faz | İçerik | Çıktı |
|---|---|---|
| 1 | Frontend iskeleti, tasarım sistemi (koyu yeşil / beyaz / krem), 18 sayfa, **demo veri** (açıkça işaretli) | Mobil uyumlu tıklanabilir site |
| 2 | Backend: kullanıcı, auth, roller, kategoriler | Kayıt/giriş çalışır |
| 3 | İşletme + doğrulama + çalışma saatleri | İşletme paneli |
| 4 | İlan CRUD + fotoğraf yükleme + admin onayı | İlan akışı |
| 5 | Rezervasyon, stok (transaction + satır kilidi), günlük limit | Rezervasyon akışı |
| 6 | Değerlendirme, şikâyet, admin paneli, istatistik | Yönetim |
| 7 | Test, dokümantasyon, manuel deploy | Yayın |

## 3. Frontend sayfa/rota listesi
/ · /ilanlar · /ilanlar/:id · /nasil-calisir · /isletmeler/:id · /kayit · /giris · /sifremi-unuttum · /panel · /profil · /rezervasyonlar/:id · /isletme-paneli · /isletme-paneli/ilan/yeni · /isletme-paneli/ilan/:id · /yonetici · /gizlilik · /iletisim · 404 · 403

## 4. Veri modeli (başlangıç)
Users, Businesses, BusinessHours, Categories, FoodListings (STT ve TETT ayrı alan), Reservations, Reviews, Complaints, AdminActions. ER diyagramı Faz 2 başında kesinleştirilir.

## 5. Stok / limit kuralları
- Rezervasyonda `SELECT ... FOR UPDATE` ile kullanılabilir stok düşülür; iptalde iade edilir.
- Günlük limit backend'de: ücretsiz 2, ücretli 5, her gün 00:00 yenilenir, iptalde geri verilir.
- İşletme kapalıyken rezervasyon engellenir (backend + buton devre dışı).

## 6. Onayınızı bekleyen kararlar
1. Ücretsiz (2) ve ücretli (5) limit **ayrı mı**, yoksa ortak toplam mı?
2. kg / litre ürünler limitte nasıl sayılacak? (öneri: 1 ilan birimi = 1 ürün)
3. İşletme tam adresi: herkese açık mı, yoksa onaylı rezervasyondan sonra mı? (öneri: onaydan sonra, önce yalnızca ilçe)
4. (Karar verildi) İhtiyaç sahibi doğrulaması YOK: işletme her ilanı ücretsiz (bağış) ya da kendi fiyatıyla verir; kullanıcılar ayrılmaz.
5. Hayvan barınağı / kurum hesapları ve hayvan maması kategorisi kullanılmayacak; kapsam dışı. Platform yalnızca insan tüketimine uygun gıdalara odaklanacak.
6. Fotoğraflar nerede saklanacak? (öneri: sunucu diski, sonra bulut)
7. Faz 1 demo veriyle başlasın mı? (öneri: evet)

## 7. Ortam notu
Node.js LTS (npm ile) kuruldu.
