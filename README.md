# Gıda İsrafını Önleme ve Paylaşım Platformu

İşletmeler gün sonunda kalan ürünleri **ücretsiz (bağış)** ya da **kendi belirledikleri fiyatla** ilan eder; kullanıcılar rezerve eder. Kullanıcılar gelir/ihtiyaca göre ayrılmaz. Ödeme online değil, işletmede yapılır.

Kaynak şartname: `proje md.md`. Teknik plan: `TEKNIK_PLAN.md`.

## Yapı
- `backend/` Python + FastAPI + SQLAlchemy (geliştirmede SQLite, yayında PostgreSQL)
- `frontend/` React + TypeScript + Vite + Tailwind + React Router + Lucide
- `docs/` Jira epic listesi, deploy kontrol listesi, API özeti

## Geliştirme
```
# Backend
cd backend
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt   # Linux/Mac: .venv/bin/python
copy .env.example .env        # değerleri doldurun (GitHub'a yüklemeyin)
set ADMIN_EMAIL=...&& set ADMIN_PASSWORD=...&& .venv/Scripts/python.exe -m app.create_admin
.venv/Scripts/python.exe -m uvicorn app.main:app --reload --port 8000
.venv/Scripts/python.exe -m pytest -q

# Frontend (ayrı terminal) – /api isteklerini 8000'e yönlendirir
cd frontend && npm install && npm run dev
```
Yönetici hesabı yalnızca `app.create_admin` ile oluşturulur; kayıt ekranından yönetici olunamaz.

## Veritabanı migration (PostgreSQL)
```
cd backend
set DATABASE_URL=postgresql+psycopg://kullanici:parola@host:5432/gida
.venv/Scripts/python.exe -m alembic upgrade head
# model değişince: alembic revision --autogenerate -m "açıklama"
```
SQLite'ta (geliştirme) tablolar uygulama açılırken otomatik oluşur.

## Uygulanan kurallar
- Stok: rezervasyonda ilan satırı kilitlenir (`SELECT ... FOR UPDATE`), kullanılabilir / rezerve / teslim ayrı tutulur; iptal/red/gelmedi stoğu geri verir.
- Günlük limit: ücretsiz 2, ücretli 5 (ayrı sayaçlar), Europe/Istanbul gününe göre 00:00'da yenilenir, iptalde otomatik geri gelir. Backend denetler.
- İşletme kapalıyken rezervasyon engellenir; ilan görüntüleme açık kalır; sonraki açılış zamanı gösterilir.
- İşletme onaylanmadan ilan yayınlanamaz; her ilan (ve düzenleme) yönetici onayından geçer.
- Tam adres yalnızca onaylanmış rezervasyon sahibine/işletmeye görünür.
- Değerlendirme: yalnızca tamamlanmış rezervasyon, rezervasyon başına bir kez.

## Bilinen eksikler / sonraki adımlar
- E-posta kodu hazır ama SMTP hesabı tanımlanmadı: `backend/.env` içine `SMTP_*` ve `APP_URL` yazılana kadar şifre sıfırlama bağlantısı sunucu konsoluna yazılır. Gerçek bir SMTP sunucusuyla denenmedi (testte sahte SMTP kullanıldı).
- Fotoğraflar yerel diskte (`backend/uploads`); yayında dosya depolama servisine taşınmalı.
- kg/litre birimleri limitte henüz ayrı sayılmıyor (her ilan birimi 1 ürün).
- Süresi dolan ilanlar hem istek anında hem dakikada bir arka plan görevinde kapatılır.
- Gizlilik/koşullar metni taslaktır, hukuki gözden geçirme gerekir.
- Eşzamanlı rezervasyon PostgreSQL 17'de denendi (`backend/tests/pg_concurrency.py`, elle çalıştırılır); normal testler SQLite ile.


## Harita

`/harita` sayfası onaylı işletmeleri Leaflet + OpenStreetMap üzerinde gösterir; "Konumumu kullan" ile kullanıcının
konumuna göre uzaklık sıralaması yapılır (konum tarayıcıda kalır, sunucuya gönderilmez).

- Gizlilik: Harita yalnızca **yaklaşık konum** verir (ilçe merkezi + işletmeye özgü sabit küçük kaydırma). Tam adres
  yine yalnızca onaylı rezervasyondan sonra görünür. `/api/businesses-map` adres ve telefon döndürmez.
- Konumlar ilk istekte OpenStreetMap Nominatim ile ilçe adından bulunur ve `businesses.lat/lng` alanına kaydedilir
  (istek başına en çok 4 arama; ilçe değişirse yeniden bulunur). Yoğun kullanımda Nominatim kullanım koşulları gereği
  kendi geocoding servisinize geçin. `GEOCODE_ENABLED=0` aramayı kapatır (testlerde kapalı).
- Harita karoları OpenStreetMap'ten gelir; yayında yoğun trafik için kendi karo sağlayıcınızı kullanın.
