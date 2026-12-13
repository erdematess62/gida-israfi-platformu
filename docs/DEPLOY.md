# Manuel deploy kontrol listesi
1. `backend/.env`: `DATABASE_URL` (PostgreSQL), uzun rastgele `SECRET_KEY`, `CORS_ORIGINS`, `UPLOAD_DIR`.
2. PostgreSQL bağlantısını doğrula; `cd backend && python -m alembic upgrade head` ile tabloları oluştur ve `python -m app.create_admin` ile yöneticiyi aç.
3. `cd frontend && npm ci && npm run build` (üretim derlemesi `frontend/dist`).
4. `uvicorn app.main:app --host 0.0.0.0 --port 8000` – backend `frontend/dist`'i de sunar.
5. Temel akışı elle dene: kayıt → işletme onayı → ilan onayı → rezervasyon → teslim → değerlendirme.
6. Gizli bilgiler (.env, veritabanı, uploads) Git'e girmemeli.

## Fotoğraflar
`UPLOAD_DIR` kalıcı bir diske (volume) işaret etmeli ve yedeklenmeli; sunucu yeniden kurulursa fotoğraflar kaybolur. Çok sunuculu kuruluma geçilirse S3 benzeri bir depoya taşınmalı.
