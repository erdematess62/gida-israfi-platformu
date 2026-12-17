"""Deneme verisi: örnek işletmeler ve ilanlar. Çalışan sunucuya API üzerinden ekler (yönetici onayıyla).
Kullanım: ADMIN_EMAIL=... ADMIN_PASSWORD=... python -m app.seed_demo [http://127.0.0.1:8000]
Tekrar çalıştırılırsa var olan işletmeleri atlar; ilanları yeniler. Yalnızca geliştirme/deneme içindir."""
import os, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import httpx

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
PW = "DemoParola123"
now = datetime.now(ZoneInfo("Europe/Istanbul")).replace(tzinfo=None, microsecond=0, second=0)

BIZ = [  # email, ad, tür, şehir, ilçe, adres
    ("demo.firin@example.com", "Buca Taze Fırın", "Fırın", "İzmir", "Buca", "Adatepe Mah. 1203 Sk. No:5"),
    ("demo.market@example.com", "Mavi Market", "Market", "İzmir", "Karşıyaka", "Bostanlı Cad. No:42"),
    ("demo.restoran@example.com", "Sofra Lokantası", "Restoran", "Ankara", "Çankaya", "Kızılay Meydanı No:8"),
    ("demo.pasta@example.com", "Tatlı Köşe Pastanesi", "Pastane", "İstanbul", "Kadıköy", "Moda Cad. No:17"),
    ("demo.manav@example.com", "Bereket Manav", "Manav", "Bursa", "Nilüfer", "Özlüce Mah. 3. Sk. No:2"),
]
# işletme indeksi, başlık, kategori, adet, birim, fiyat, açıklama, malzeme, alerjen, STT gün
L = [
    (0, "Gün sonu ekmek paketi", 1, 12, "paket", 0, "Bugün pişen karışık ekmekler, 3'lü paket.", "Un, su, maya, tuz", "gluten", 1),
    (0, "Simit (6'lı)", 1, 8, "paket", 30, "Taze simit, indirimli son saat paketi.", "Un, susam, pekmez", "gluten, susam", 1),
    (0, "Poğaça karışık", 1, 10, "adet", 0, "Peynirli ve sade poğaçalar.", "Un, peynir, yağ", "gluten, süt", 1),
    (1, "Taze portakal suyu (1 L)", 7, 15, "adet", 12, "Son tüketim tarihi yaklaşan, günlük sıkılmış portakal suyu.", "Portakal", "", 2),
    (1, "Karışık meyve kasası", 9, 6, "paket", 0, "Dış görünüşü kusurlu ama sağlam meyveler (elma, muz, portakal).", "", "", 3),
    (1, "Bebek maması (kavanoz)", 8, 10, "adet", 15, "Kapalı ambalaj, TETT yaklaşıyor.", "Sebze püresi", "", 20),
    (2, "Günün çorbası (porsiyon)", 5, 20, "porsiyon", 0, "Mercimek çorbası, gün sonu bağış.", "Mercimek, havuç, soğan", "", 1),
    (2, "Tavuk pilav tabağı", 4, 12, "porsiyon", 45, "Tavuk sote, pilav, salata.", "Tavuk, pirinç, sebze", "", 1),
    (2, "Kuru fasulye porsiyon", 4, 8, "porsiyon", 0, "Pilavla servis edilen kuru fasulye.", "Fasulye, domates, soğan", "", 1),
    (3, "Dilimlenmiş pasta", 2, 9, "adet", 25, "Çikolatalı ve frambuazlı pasta dilimleri.", "Un, şeker, süt, yumurta, çikolata", "gluten, süt, yumurta", 1),
    (3, "Kurabiye kutusu", 2, 14, "paket", 0, "Gün sonu kalan karışık kurabiyeler.", "Un, tereyağı, şeker", "gluten, süt, fındık", 3),
    (4, "Domates ve salatalık kasası", 3, 10, "paket", 0, "Hafif ezik ama taze sebzeler, 2 kg.", "", "", 2),
    (4, "Yeşillik demeti", 3, 25, "adet", 5, "Maydanoz, dereotu, roka.", "", "", 1),
]

def main():
    c = httpx.Client(base_url=URL, timeout=20)
    ah = {"Authorization": "Bearer " + c.post("/api/auth/login", json={"email": os.environ["ADMIN_EMAIL"], "password": os.environ["ADMIN_PASSWORD"]}).json()["token"]}
    heads = {}
    for i, (em, name, typ, city, dist, addr) in enumerate(BIZ):
        r = c.post("/api/auth/register", json={"email": em, "password": PW, "full_name": name + " Sahibi", "city": city, "account_type": "business",
            "business": {"name": name, "type": typ, "address": addr, "city": city, "district": dist, "phone": f"0555000{i:04d}", "verification_info": "Demo kayıt"}})
        if r.status_code == 201:
            heads[i] = {"Authorization": "Bearer " + r.json()["token"]}
            hours = [{"weekday": d, "open_time": "07:00", "close_time": "23:00", "is_closed": d == 6 and i == 4} for d in range(7)]  # Bereket Manav pazar kapalı
            c.put("/api/my/business/hours", json=hours, headers=heads[i])
            bid = c.get("/api/my/business", headers=heads[i]).json()["id"]
            c.post(f"/api/admin/businesses/{bid}/approve", headers=ah)
            print("işletme eklendi:", name)
        else:
            heads[i] = {"Authorization": "Bearer " + c.post("/api/auth/login", json={"email": em, "password": PW}).json()["token"]}
            print("işletme zaten var:", name)
    mine = {i: {l["title"] for l in c.get("/api/my/business/listings", headers=h).json() if l["status"] not in ("expired", "closed")} for i, h in heads.items()}
    n = 0
    for bi, title, cat, qty, unit, price, desc, ing, alg, stt in L:
        if title in mine[bi]: continue
        body = {"title": title, "category_id": cat, "quantity": qty, "unit": unit, "price": price, "description": desc, "ingredients": ing, "allergens": alg,
                "stt": (now + timedelta(days=stt)).date().isoformat(), "prepared_at": now.date().isoformat(), "package_state": "open" if "porsiyon" in unit or "tabağı" in title else "closed"}
        r = c.post("/api/listings", json=body, headers=heads[bi])
        if r.status_code != 201: print("HATA", title, r.text); continue
        c.post(f"/api/admin/listings/{r.json()['id']}/approve", headers=ah); n += 1
    print(f"{n} ilan eklendi. Demo işletme parolası: {PW}")

main()
