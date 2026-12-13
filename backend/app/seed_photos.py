"""Deneme ilanlarına ilan başına ayrı örnek fotoğraf bağlar (demo_photos/ -> UPLOAD_DIR).
Eşleme demo_photos/KAYNAKLAR.json içindeki "işletme|ilan başlığı" anahtarıyla yapılır; kaynak ve lisanslar da orada.
Mevcut fotoğrafın üzerine yazar. Kullanım: python -m app.seed_photos"""
import json, shutil
from pathlib import Path
from sqlalchemy import select
from . import config
from .db import SessionLocal
from .models import Business, FoodListing

SRC = Path(__file__).resolve().parent.parent / "demo_photos"
DST = Path(config.UPLOAD_DIR); DST.mkdir(parents=True, exist_ok=True)
items = {i["listing"]: i["file"] for i in json.loads((SRC / "KAYNAKLAR.json").read_text(encoding="utf-8"))}
n = 0
with SessionLocal() as db:
    for l, b in db.execute(select(FoodListing, Business).join(Business, Business.id == FoodListing.business_id)):
        f = items.get(f"{b.name}|{l.title}")
        if f:
            shutil.copy(SRC / f, DST / f); l.photos = [f"/uploads/{f}"]; n += 1
    db.commit()
print(f"{n} ilana fotoğraf bağlandı.")
