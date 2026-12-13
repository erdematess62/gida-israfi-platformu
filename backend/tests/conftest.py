import os, tempfile
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.gettempdir()}/gida_test.db"
os.environ["GEOCODE_ENABLED"] = "0"
os.environ["UPLOAD_DIR"] = tempfile.mkdtemp()
import pytest
from datetime import datetime, timedelta
from fastapi.testclient import TestClient
from app.db import Base, engine, SessionLocal
from app.main import app
from app.models import User
from app.security import hash_password
from app.seed import seed_categories
from app.timeutil import now_tr

@pytest.fixture()
def client():
    Base.metadata.drop_all(engine); Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed_categories(db)
        db.add(User(email="admin@t.com", password_hash=hash_password("adminpass1"), full_name="Admin", role="admin")); db.commit()
    with TestClient(app) as c:
        yield c

def hdr(t): return {"Authorization": f"Bearer {t}"}

def login(c, email, pw="parola1234"):
    return hdr(c.post("/api/auth/login", json={"email": email, "password": pw}).json()["token"])

def register_user(c, email="u@t.com"):
    r = c.post("/api/auth/register", json={"email": email, "password": "parola1234", "full_name": "Ali Veli", "city": "İzmir"})
    assert r.status_code == 201, r.text
    return hdr(r.json()["token"])

def register_business(c, email="b@t.com", approve=True, open_always=True):
    r = c.post("/api/auth/register", json={"email": email, "password": "parola1234", "full_name": "Sahip", "city": "İzmir",
        "account_type": "business", "business": {"name": "Fırın", "type": "Fırın", "address": "Atatürk Cad. 1", "city": "İzmir",
        "district": "Konak", "phone": "05550000000", "verification_info": "Vergi no 123"}})
    assert r.status_code == 201, r.text
    h = hdr(r.json()["token"])
    if open_always:
        hours = [{"weekday": d, "open_time": "00:00", "close_time": "23:59", "is_closed": False} for d in range(7)]
        assert c.put("/api/my/business/hours", json=hours, headers=h).status_code == 200
    if approve:
        bid = c.get("/api/my/business", headers=h).json()["id"]
        assert c.post(f"/api/admin/businesses/{bid}/approve", headers=login(c, "admin@t.com", "adminpass1")).status_code == 200
    return h

def listing_payload(qty=10, price=0, **kw):
    now = now_tr()
    d = {"title": "Ekmek paketi", "category_id": 1, "quantity": qty, "price": price, "stt": (now + timedelta(days=1)).date().isoformat(),
         "pickup_start": (now - timedelta(hours=1)).isoformat(), "pickup_end": (now + timedelta(hours=5)).isoformat()}
    d.update(kw); return d

def publish(c, bh, **kw):
    r = c.post("/api/listings", json=listing_payload(**kw), headers=bh)
    assert r.status_code == 201, r.text
    lid = r.json()["id"]
    assert c.post(f"/api/admin/listings/{lid}/approve", headers=login(c, "admin@t.com", "adminpass1")).status_code == 200
    return lid
