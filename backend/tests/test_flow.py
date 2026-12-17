import threading
from datetime import timedelta
from .conftest import *

def test_admin_cannot_register_publicly(client):
    r = client.post("/api/auth/register", json={"email": "x@t.com", "password": "parola1234", "full_name": "X Y", "city": "İzmir", "account_type": "admin"})
    assert r.status_code == 422

def test_unapproved_business_cannot_list(client):
    bh = register_business(client, approve=False)
    assert client.post("/api/listings", json=listing_payload(), headers=bh).status_code == 403

def test_listing_needs_admin_approval_and_hides_until_then(client):
    bh = register_business(client)
    lid = client.post("/api/listings", json=listing_payload(), headers=bh).json()["id"]
    assert client.get("/api/listings").json() == []
    client.post(f"/api/admin/listings/{lid}/approve", headers=login(client, "admin@t.com", "adminpass1"))
    assert len(client.get("/api/listings").json()) == 1

def test_stt_or_tett_required(client):
    bh = register_business(client)
    p = listing_payload(); p.pop("stt")
    assert client.post("/api/listings", json=p, headers=bh).status_code == 422

def test_stock_flow_and_limits(client):
    bh = register_business(client); lid = publish(client, bh, qty=10)
    uh = register_user(client)
    r = client.post("/api/reservations", json={"listing_id": lid, "quantity": 5}, headers=uh)
    assert r.status_code == 201
    l = client.get(f"/api/listings/{lid}").json()
    assert (l["qty_available"], l["qty_reserved"]) == (5, 5)
    # ücretsiz günlük limit 5 aşılamaz
    assert client.post("/api/reservations", json={"listing_id": lid, "quantity": 1}, headers=uh).status_code == 409
    rid = r.json()["id"]
    # iptal: stok ve limit geri gelir
    assert client.post(f"/api/reservations/{rid}/cancel", headers=uh).status_code == 200
    l = client.get(f"/api/listings/{lid}").json()
    assert (l["qty_available"], l["qty_reserved"]) == (10, 0)
    assert client.post("/api/reservations", json={"listing_id": lid, "quantity": 5}, headers=uh).status_code == 201

def test_paid_limit_separate_and_twenty(client):
    bh = register_business(client); lid = publish(client, bh, qty=40, price=30)
    uh = register_user(client)
    assert client.post("/api/reservations", json={"listing_id": lid, "quantity": 20}, headers=uh).status_code == 201
    assert client.post("/api/reservations", json={"listing_id": lid, "quantity": 1}, headers=uh).status_code == 409
    assert client.get("/api/my/limits", headers=uh).json()["paid"]["remaining"] == 0

def test_sold_out_and_delivery(client):
    bh = register_business(client); lid = publish(client, bh, qty=2)
    uh = register_user(client)
    rid = client.post("/api/reservations", json={"listing_id": lid, "quantity": 2}, headers=uh).json()["id"]
    assert client.get(f"/api/listings/{lid}").json()["status"] == "sold_out"
    assert client.post("/api/reservations", json={"listing_id": lid, "quantity": 1}, headers=register_user(client, "u2@t.com")).status_code == 409
    # adres artık herkese açık
    assert client.get(f"/api/reservations/{rid}", headers=uh).json()["address"]
    assert client.post(f"/api/reservations/{rid}/approve", headers=bh).status_code == 200
    assert "address" in client.get(f"/api/reservations/{rid}", headers=uh).json()
    # değerlendirme tamamlanmadan olmaz
    assert client.post(f"/api/reservations/{rid}/review", json={"rating": 5}, headers=uh).status_code == 409
    assert client.post(f"/api/reservations/{rid}/complete", headers=bh).status_code == 200
    l = client.get(f"/api/listings/{lid}").json()
    assert (l["qty_delivered"], l["qty_reserved"], l["qty_available"]) == (2, 0, 0)
    assert client.post(f"/api/reservations/{rid}/review", json={"rating": 5, "comment": "iyi"}, headers=uh).status_code == 201
    assert client.post(f"/api/reservations/{rid}/review", json={"rating": 4}, headers=uh).status_code == 409

def test_reject_returns_stock_and_limit(client):
    bh = register_business(client); lid = publish(client, bh, qty=5)
    uh = register_user(client)
    rid = client.post("/api/reservations", json={"listing_id": lid, "quantity": 2}, headers=uh).json()["id"]
    client.post(f"/api/reservations/{rid}/reject", headers=bh)
    assert client.get(f"/api/listings/{lid}").json()["qty_available"] == 5
    assert client.get("/api/my/limits", headers=uh).json()["free"]["used"] == 0

def test_closed_business_blocks_reservation(client):
    bh = register_business(client, open_always=False)
    # hiç çalışma saati yok → kapalı
    lid = publish(client, bh, qty=5)
    uh = register_user(client)
    r = client.post("/api/reservations", json={"listing_id": lid, "quantity": 1}, headers=uh)
    assert r.status_code == 409 and "kapalı" in r.json()["detail"]
    assert client.get(f"/api/listings/{lid}").status_code == 200  # görüntüleme açık

def test_other_business_cannot_manage(client):
    bh = register_business(client); lid = publish(client, bh)
    other = register_business(client, email="b2@t.com")
    assert client.post(f"/api/listings/{lid}/close", headers=other).status_code == 404
    uh = register_user(client)
    rid = client.post("/api/reservations", json={"listing_id": lid, "quantity": 1}, headers=uh).json()["id"]
    assert client.post(f"/api/reservations/{rid}/approve", headers=other).status_code == 404
    assert client.get(f"/api/reservations/{rid}", headers=register_user(client, "u3@t.com")).status_code == 404

def test_admin_routes_protected(client):
    uh = register_user(client)
    assert client.get("/api/admin/stats", headers=uh).status_code == 403
    assert client.get("/api/admin/stats").status_code == 401
    assert client.get("/api/admin/stats", headers=login(client, "admin@t.com", "adminpass1")).status_code == 200

def test_search_filters(client):
    bh = register_business(client)
    publish(client, bh, title="Ücretsiz simit", price=0); publish(client, bh, title="Pasta", price=20)
    assert len(client.get("/api/listings?price=free").json()) == 1
    assert len(client.get("/api/listings?q=pasta").json()) == 1
    assert len(client.get("/api/listings?city=İzmir").json()) == 2
    assert len(client.get("/api/listings?city=Ankara").json()) == 0

def test_restricted_user_cannot_login(client):
    uh = register_user(client)
    uid = client.get("/api/auth/me", headers=uh).json()["id"]
    client.post(f"/api/admin/users/{uid}/restrict", json={"reason": "x"}, headers=login(client, "admin@t.com", "adminpass1"))
    assert client.get("/api/auth/me", headers=uh).status_code == 401

def test_complaint_and_admin_remove_releases(client):
    bh = register_business(client); lid = publish(client, bh, qty=4)
    uh = register_user(client)
    client.post("/api/reservations", json={"listing_id": lid, "quantity": 1}, headers=uh)
    assert client.post("/api/complaints", json={"listing_id": lid, "kind": "misleading", "text": "yanıltıcı bilgi"}, headers=uh).status_code == 201
    ah = login(client, "admin@t.com", "adminpass1")
    assert len(client.get("/api/admin/complaints", headers=ah).json()) == 1
    client.post(f"/api/admin/listings/{lid}/remove", json={"reason": "uygunsuz"}, headers=ah)
    assert client.get("/api/listings").json() == []

def test_password_reset(client, capsys):
    register_user(client)
    client.post("/api/auth/forgot", json={"email": "u@t.com"})
    tok = capsys.readouterr().out.split("token=")[1].split()[0]
    assert client.post("/api/auth/reset", json={"token": tok, "password": "yeniparola1"}).status_code == 200
    assert client.post("/api/auth/login", json={"email": "u@t.com", "password": "yeniparola1"}).status_code == 200
    assert client.post("/api/auth/reset", json={"token": tok, "password": "baska12345"}).status_code == 400

def test_forgot_sends_email_with_link(client, monkeypatch):
    from app import mailer, config
    sent = []
    monkeypatch.setattr(config, "SMTP_HOST", "smtp.test"); monkeypatch.setattr(config, "SMTP_USER", "")
    class FakeSMTP:
        def __init__(self, *a, **k): pass
        def __enter__(self): return self
        def __exit__(self, *a): pass
        def starttls(self, **k): pass
        def send_message(self, m): sent.append(m)
    monkeypatch.setattr(mailer.smtplib, "SMTP", FakeSMTP)
    register_user(client, "sifre@t.com")
    assert client.post("/api/auth/forgot", json={"email": "sifre@t.com"}).status_code == 200
    assert client.post("/api/auth/forgot", json={"email": "yok@t.com"}).status_code == 200  # hesap varlığı belli olmaz
    assert len(sent) == 1 and sent[0]["To"] == "sifre@t.com"
    assert "/sifre-sifirla?token=" in sent[0].get_content()


def test_map_shows_only_approved_with_public_address(client, monkeypatch):
    from app import geo
    monkeypatch.setattr(geo, "geocode", lambda city, district, address="": (38.42, 27.13))
    register_business(client, email="harita1@t.com", approve=True)
    register_business(client, email="harita2@t.com", approve=False)
    r = client.get("/api/businesses-map")
    assert r.status_code == 200
    rows = r.json()
    assert len(rows) >= 1 and all(abs(x["lat"] - 38.42) < 0.02 and abs(x["lng"] - 27.13) < 0.03 for x in rows)
    assert all(x["address"] and "phone" not in x for x in rows)
    ids = {x["id"] for x in rows}
    pend = client.get("/api/my/business", headers=login(client, "harita2@t.com", "parola1234")).json()["id"]
    assert pend not in ids
    # aynı işletme iki kez istendiğinde konum sabit kalır
    assert client.get("/api/businesses-map").json() == rows


def test_business_stats_only_own_and_counts(client):
    bh = register_business(client, email="stat1@t.com")
    other = register_business(client, email="stat2@t.com")
    j = client.get("/api/my/business/stats", headers=bh).json()
    assert j["totals"]["delivered"] == 0 and j["totals"]["success_rate"] is None and len(j["series"]) == 30
    assert client.get("/api/my/business/stats?days=999", headers=bh).json()["days"] == 90
    assert client.get("/api/my/business/stats").status_code in (401, 403)
    free = publish(client, bh, qty=5)
    paid = publish(client, bh, qty=5, price=40)
    u1 = register_user(client, "s1@t.com")
    for lid, q in ((free, 2), (paid, 1)):
        rid = client.post("/api/reservations", json={"listing_id": lid, "quantity": q}, headers=u1).json()["id"]
        assert client.post(f"/api/reservations/{rid}/approve", headers=bh).status_code == 200
        assert client.post(f"/api/reservations/{rid}/complete", headers=bh).status_code == 200
    rid = client.post("/api/reservations", json={"listing_id": free, "quantity": 1}, headers=register_user(client, "s2@t.com")).json()["id"]
    assert client.post(f"/api/reservations/{rid}/reject", headers=bh).status_code == 200
    t = client.get("/api/my/business/stats", headers=bh).json()["totals"]
    assert (t["delivered"], t["donated"], t["revenue"], t["reservations"], t["customers"]) == (3, 2, 40.0, 3, 1)
    assert t["success_rate"] == 67 and t["stock_left"] == 7
    # başka işletmenin verisi karışmaz
    assert client.get("/api/my/business/stats", headers=other).json()["totals"]["reservations"] == 0


def test_listing_date_rules_and_no_pickup_window(client):
    from datetime import timedelta
    from app.timeutil import today_tr
    bh = register_business(client)
    t = today_tr()
    bad = lambda **k: client.post("/api/listings", json=listing_payload(**k), headers=bh).status_code
    assert bad(stt=(t - timedelta(days=1)).isoformat()) == 422           # geçmiş SKT
    assert bad(prepared_at=t.isoformat(), stt=t.isoformat()) == 422      # SKT hazırlanmadan sonra olmalı
    assert bad(package_state="belki") == 422                              # ambalaj açık/kapalı
    r = client.post("/api/listings", json=listing_payload(package_state="open"), headers=bh)
    assert r.status_code == 201 and r.json()["package_state"] == "open"
    assert client.post("/api/listings", json=listing_payload(stt=t.isoformat(), prepared_at=(t - timedelta(days=1)).isoformat()), headers=bh).status_code == 201

def test_listing_expires_after_stt(client):
    from app.db import SessionLocal
    from app.models import FoodListing
    from app.timeutil import now_tr
    from datetime import timedelta
    bh = register_business(client); lid = publish(client, bh)
    with SessionLocal() as db:
        l = db.get(FoodListing, lid); l.pickup_end = now_tr() - timedelta(minutes=1); db.commit()
    assert client.get("/api/listings").json() == []
    assert client.get(f"/api/listings/{lid}").json()["status"] == "expired"

def test_price_range_filter(client):
    bh = register_business(client)
    publish(client, bh, price=10); publish(client, bh, price=50); publish(client, bh, price=0)
    f = lambda q: sorted(x["price"] for x in client.get("/api/listings?" + q).json())
    assert f("min_price=20") == [50.0]
    assert f("min_price=5&max_price=20") == [10.0]
    assert f("max_price=0") == [0.0]

def test_review_photos_and_business_reply(client):
    bh = register_business(client); lid = publish(client, bh)
    uh = register_user(client)
    rid = client.post("/api/reservations", json={"listing_id": lid, "quantity": 1}, headers=uh).json()["id"]
    client.post(f"/api/reservations/{rid}/approve", headers=bh); client.post(f"/api/reservations/{rid}/complete", headers=bh)
    up = client.post("/api/uploads", files={"file": ("a.png", b"\x89PNG\r\n\x1a\n" + b"0" * 50, "image/png")}, headers=uh)
    assert up.status_code == 200, up.text
    url = up.json()["url"]
    assert client.post(f"/api/reservations/{rid}/review", json={"rating": 5, "comment": "süper", "photos": ["http://x/y.png"]}, headers=uh).status_code == 422
    assert client.post(f"/api/reservations/{rid}/review", json={"rating": 5, "comment": "süper", "photos": [url]}, headers=uh).status_code == 201
    rv = client.get("/api/my/business/reviews", headers=bh).json()
    assert len(rv) == 1 and rv[0]["photos"] == [url] and rv[0]["reply"] == ""
    assert client.post(f"/api/my/business/reviews/{rv[0]['id']}/reply", json={"text": "Teşekkürler"}, headers=uh).status_code == 403
    assert client.post(f"/api/my/business/reviews/{rv[0]['id']}/reply", json={"text": "Teşekkürler"}, headers=bh).status_code == 200
    bid = client.get("/api/my/business", headers=bh).json()["id"]
    pub = client.get(f"/api/businesses/{bid}").json()
    assert pub["reviews"][0]["reply"] == "Teşekkürler" and pub["address"]

def test_business_profile_and_theme(client):
    bh = register_business(client)
    r = client.patch("/api/my/business/profile", json={"description": "Aile fırını"}, headers=bh)
    assert r.status_code == 200 and r.json()["description"] == "Aile fırını"
    assert client.patch("/api/my/business/profile", json={"photo": "http://dis/x.png"}, headers=bh).status_code == 422
    ah = login(client, "admin@t.com", "adminpass1")
    th = {"brand": "#112233", "cream": "#f6f1e4", "warn": "#e8830c", "background": "#fafafa", "text": "#171717"}
    assert client.put("/api/admin/theme", json=th, headers=bh).status_code == 403
    assert client.put("/api/admin/theme", json={**th, "brand": "kırmızı"}, headers=ah).status_code == 422
    assert client.put("/api/admin/theme", json=th, headers=ah).status_code == 200
    assert client.get("/api/theme").json()["brand"] == "#112233"
    assert client.delete("/api/admin/theme", headers=ah).status_code == 200
    assert client.get("/api/theme").json()["brand"] == "#1f5f3a"
