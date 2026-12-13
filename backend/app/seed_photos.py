"""Deneme ilanlarına kategoriye uygun örnek fotoğraf bağlar (demo_photos/ -> UPLOAD_DIR).
Yalnızca fotoğrafı olmayan ilanlara dokunur; ilan durumu değişmez. Kaynaklar/lisanslar: demo_photos/KAYNAKLAR.json
Kullanım: python -m app.seed_photos"""
import shutil
from pathlib import Path
from sqlalchemy import select
from . import config
from .db import SessionLocal
from .models import FoodListing

SRC = Path(__file__).resolve().parent.parent / "demo_photos"
DST = Path(config.UPLOAD_DIR); DST.mkdir(parents=True, exist_ok=True)
for f in SRC.glob("kategori_*.jpg"):
    shutil.copy(f, DST / f.name)
n = 0
with SessionLocal() as db:
    for l in db.scalars(select(FoodListing)):
        if not l.photos and (SRC / f"kategori_{l.category_id}.jpg").exists():
            l.photos = [f"/uploads/kategori_{l.category_id}.jpg"]; n += 1
    db.commit()
print(f"{n} ilana fotoğraf bağlandı.")
