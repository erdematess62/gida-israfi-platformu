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
    # --- İzmir ilçeleri (sunum için genişletilmiş demo) ---
    ("demo.bornova.firin@example.com", "Bornova Ekmek Evi", "Fırın", "İzmir", "Bornova", "Mustafa Kemal Cad. No:88"),
    ("demo.bornova.kafe@example.com", "Kazımdirik Kahve Durağı", "Kafe", "İzmir", "Bornova", "Kazımdirik Mah. 372 Sk. No:14"),
    ("demo.gaziemir.market@example.com", "Gaziemir Yıldız Market", "Market", "İzmir", "Gaziemir", "Atıfbey Mah. 73 Sk. No:9"),
    ("demo.balçova.manav@example.com", "Balçova Yeşil Sepet", "Manav", "İzmir", "Balçova", "Onur Mah. Mithatpaşa Cad. No:151"),
    ("demo.narlidere.pastane@example.com", "Narlıdere Sahil Pastanesi", "Pastane", "İzmir", "Narlıdere", "Atatürk Mah. Sahil Yolu No:26"),
    ("demo.cigli.restoran@example.com", "Çiğli Ev Yemekleri", "Restoran", "İzmir", "Çiğli", "Ataşehir Mah. 8001 Sk. No:4"),
    ("demo.bayrakli.lokanta@example.com", "Bayraklı Sofra Evi", "Restoran", "İzmir", "Bayraklı", "Adalet Mah. Manas Bulvarı No:33"),
    ("demo.konak.kafe@example.com", "Konak Alsancak Kafe", "Kafe", "İzmir", "Konak", "Alsancak Mah. Kıbrıs Şehitleri Cad. No:71"),
    ("demo.karabaglar.firin@example.com", "Karabağlar Sıcak Fırın", "Fırın", "İzmir", "Karabağlar", "Bozyaka Mah. Ordu Cad. No:19"),
    ("demo.buca.kafe@example.com", "Şirinyer Çay Bahçesi", "Kafe", "İzmir", "Buca", "Şirinyer Mah. Menderes Cad. No:57"),
    ("demo.bornova.market@example.com", "Bornova Semt Market", "Market", "İzmir", "Bornova", "Erzene Mah. Ankara Cad. No:210"),
    ("demo.urla.manav@example.com", "Urla Köy Ürünleri", "Manav", "İzmir", "Urla", "Cumhuriyet Cad. No:6"),
    ("demo.menemen.pastane@example.com", "Menemen Unlu Mamuller", "Pastane", "İzmir", "Menemen", "Mermerli Mah. Şehitler Cad. No:31"),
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
    # --- İzmir ilçe işletmelerinin ilanları ---
    (5, "Gün sonu ekmek (4'lü)", 1, 15, "paket", 0, "Bornova şubemizde gün sonunda kalan tam buğday ekmekleri.", "Un, su, maya, tuz", "gluten", 1),
    (5, "Tam buğday somun", 1, 10, "adet", 12, "Katkısız tam buğday ekmeği, son saat indirimi.", "Tam buğday unu, su, maya", "gluten", 2),
    (6, "Filtre kahve (sıcak servis)", 7, 12, "adet", 20, "Gün sonu kalan filtre kahve, kendi bardağınızla.", "Kahve", "kafein", 1),
    (6, "Sandviç çeşitleri", 4, 8, "adet", 25, "Kaşarlı ve ton balıklı soğuk sandviçler.", "Ekmek, peynir, ton balığı", "gluten, süt, balık", 1),
    (7, "Sebze meyve kasası (3 kg)", 3, 9, "paket", 0, "Görünümü bozuk ama taze ürünlerden sürpriz kasa.", "", "", 2),
    (7, "Ekmek ve simit paketi", 1, 12, "paket", 15, "Sabah kalan simit ve ekmekler.", "Un, susam", "gluten, susam", 1),
    (8, "Mevsim sebze poşeti", 3, 20, "paket", 10, "Domates, biber, kabak, patlıcan.", "", "", 3),
    (8, "Meyve suyu (1 L)", 7, 10, "adet", 14, "Günlük sıkım elma suyu.", "Elma", "", 2),
    (9, "Dilim pasta (2 dilim)", 2, 12, "adet", 28, "Sahil şubemizde gün sonu kalan dilim pastalar.", "Un, şeker, süt, yumurta", "gluten, süt, yumurta", 1),
    (9, "Kruvasan", 2, 10, "adet", 15, "Tereyağlı kruvasan, son saat paketi.", "Un, tereyağı", "gluten, süt", 1),
    (10, "Günün menüsü (tabak)", 4, 18, "porsiyon", 40, "Çorba + ana yemek + pilav, gün sonu indirimli.", "Mevsim sebze, tahıl", "", 1),
    (10, "Mercimek çorbası (1 L)", 5, 10, "adet", 0, "Gün sonu bağış, kendi kabınızla alabilirsiniz.", "Mercimek, havuç, soğan", "", 1),
    (11, "Izgara tavuk porsiyon", 6, 8, "porsiyon", 55, "Gün sonu kalan ızgara tavuk, sadece 8 porsiyon.", "Tavuk, baharat", "", 1),
    (11, "Pilav üstü tavuk", 4, 10, "porsiyon", 45, "Bayraklı şubemizde gün sonu menüsü.", "Tavuk, pirinç, tereyağı", "süt", 1),
    (12, "Gün sonu tost", 4, 14, "adet", 22, "Kaşarlı tost, Alsancak şubesi.", "Ekmek, kaşar, tereyağı", "gluten, süt", 1),
    (12, "Sıcak çikolata", 7, 12, "adet", 18, "Gün sonu kalan sıcak çikolata, kendi bardağınızla.", "Süt, çikolata", "süt", 1),
    (13, "Sıcak ekmek paketi", 1, 20, "paket", 0, "Karabağlar şubemizde akşam çıkan ekmekler.", "Un, su, maya", "gluten", 1),
    (13, "Poğaça (5'li)", 1, 12, "paket", 25, "Peynirli poğaça, gün sonu.", "Un, peynir, yağ", "gluten, süt", 1),
    (14, "Çay + simit", 7, 25, "adet", 10, "Şirinyer'de gün sonu simit ve tavşan kanı çay.", "Un, susam", "gluten, susam", 1),
    (14, "Kumru (yarım)", 4, 8, "adet", 30, "Gün sonu kalan yarım kumrular.", "Ekmek, sucuk, peynir", "gluten, süt", 1),
    (15, "Kuru gıda kolisi", 9, 6, "koli", 0, "Son kullanma tarihi yaklaşan paketli ürünler.", "Karışık", "gluten, süt", 15),
    (15, "Bebek maması kavanozu", 8, 8, "adet", 18, "Kapalı ambalaj, TETT yakın.", "Sebze püresi", "", 20),
    (16, "Zeytinyağı (500 ml)", 9, 10, "adet", 120, "Urla üreticisinden, hasat sonu indirimi.", "Zeytinyağı", "", 60),
    (16, "Köy yumurtası (10'lu)", 9, 12, "paket", 45, "Urla köylerinden günlük yumurta.", "Yumurta", "yumurta", 10),
    (17, "Unlu mamul paketi", 1, 14, "paket", 20, "Açma, simit, poğaça karışık gün sonu paketi.", "Un, maya, susam", "gluten, susam", 1),
    (17, "Yaş pasta dilimi", 2, 10, "adet", 22, "Menemen şubemizde gün sonu kalan dilimler.", "Un, şeker, krema", "gluten, süt, yumurta", 1),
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
