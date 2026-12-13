"""PostgreSQL'de eşzamanlı rezervasyon denemesi (pytest dışı; elle çalıştırılır).
Kullanım: DATABASE_URL=postgresql+psycopg://postgres@localhost:5433/gida_test python tests/pg_concurrency.py
10 farklı kullanıcı aynı anda 3 stoklu ilana 1'er adet rezervasyon yollar; tam 3'ü başarılı olmalı.
Ayrıca tek kullanıcı aynı anda 6 istek yollar; ücretsiz limit (2) aşılmamalı."""
import os, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
os.environ.setdefault("UPLOAD_DIR", tempfile.mkdtemp())
assert os.environ["DATABASE_URL"].startswith("postgresql"), "PostgreSQL URL gerekli"
from fastapi.testclient import TestClient
from app.db import Base, engine, SessionLocal
from app.main import app
from app.models import User, FoodListing
from app.security import hash_password
from app.seed import seed_categories
from tests.conftest import register_user, register_business, publish, hdr

Base.metadata.drop_all(engine); Base.metadata.create_all(engine)
with SessionLocal() as db:
    seed_categories(db)
    db.add(User(email="admin@t.com", password_hash=hash_password("adminpass1"), full_name="Admin", role="admin")); db.commit()

with TestClient(app) as c:
    bh = register_business(c)
    lid = publish(c, bh, qty=3)
    users = [register_user(c, f"u{i}@t.com") for i in range(10)]
    def go(h): return c.post("/api/reservations", json={"listing_id": lid, "quantity": 1}, headers=h).status_code
    with ThreadPoolExecutor(10) as ex: codes = list(ex.map(go, users))
    ok = codes.count(201)
    with SessionLocal() as db: l = db.get(FoodListing, lid); print("A) kodlar:", sorted(codes), "| rezerve:", l.qty_reserved, "kalan:", l.qty_available)
    assert ok == 3 and l.qty_reserved == 3 and l.qty_available == 0, "STOK HATASI"
    lid2 = publish(c, bh, qty=20)
    one = register_user(c, "tek@t.com")
    def go2(_): return c.post("/api/reservations", json={"listing_id": lid2, "quantity": 1}, headers=one).status_code
    with ThreadPoolExecutor(6) as ex: codes2 = list(ex.map(go2, range(6)))
    print("B) kodlar:", sorted(codes2))
    assert codes2.count(201) == 2, "LİMİT HATASI"
print("TAMAM: stok ve limit eşzamanlı isteklerde doğru.")
