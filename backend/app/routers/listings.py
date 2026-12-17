import uuid
from datetime import datetime, time as dtime
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy import select, or_
from sqlalchemy.orm import Session
from .. import config
from ..db import get_db
from ..models import FoodListing, Category, Business, User
from ..schemas import ListingIn
from ..security import require_role, optional_user, current_user
from ..serializers import listing_out
from ..services import expire_stale, business_open_state, refresh_listing_status
from ..timeutil import now_tr
from .business import my_business

router = APIRouter(prefix="/api", tags=["listings"])

@router.get("/categories")
def categories(db: Session = Depends(get_db)):
    cs = db.scalars(select(Category).where(Category.active == True).order_by(Category.id)).all()  # noqa: E712
    return [{"id": c.id, "name": c.name, "parent_id": c.parent_id} for c in cs]

@router.get("/listings")
def search(q: str | None = None, category_id: int | None = None, city: str | None = None, district: str | None = None,
           price: str | None = Query(None, pattern="^(free|paid)$"), min_price: float | None = Query(None, ge=0),
           max_price: float | None = Query(None, ge=0), available_now: bool = False,
           db: Session = Depends(get_db)):
    expire_stale(db)
    stmt = select(FoodListing).join(Business).where(FoodListing.status == "published", Business.status == "approved")
    if q:
        like = f"%{q.lower()}%"
        from sqlalchemy import func
        stmt = stmt.where(or_(func.lower(FoodListing.title).like(like), func.lower(Business.name).like(like)))
    if category_id: stmt = stmt.where(FoodListing.category_id == category_id)
    if city: stmt = stmt.where(Business.city.ilike(city))
    if district: stmt = stmt.where(Business.district.ilike(district))
    if price == "free": stmt = stmt.where(FoodListing.price == 0)
    if price == "paid": stmt = stmt.where(FoodListing.price > 0)
    if min_price is not None: stmt = stmt.where(FoodListing.price >= min_price)
    if max_price is not None: stmt = stmt.where(FoodListing.price <= max_price)
    ls = db.scalars(stmt.order_by(FoodListing.pickup_end)).all()
    if available_now:  # işletme şu an açık
        now = now_tr()
        ls = [l for l in ls if business_open_state(l.business, now)[0]]
    return [listing_out(l) for l in ls]

@router.get("/listings/{lid}")
def detail(lid: int, db: Session = Depends(get_db), user: User | None = Depends(optional_user)):
    expire_stale(db)
    l = db.get(FoodListing, lid)
    allowed = l and (l.status in ("published", "sold_out", "expired") or
                     (user and (user.role == "admin" or l.business.owner_id == user.id)))
    if not allowed:
        raise HTTPException(404, "İlan bulunamadı.")
    return listing_out(l)

def _apply(l: FoodListing, d: ListingIn, db: Session):
    if not db.get(Category, d.category_id):
        raise HTTPException(422, "Kategori bulunamadı.")
    for f in ("title", "category_id", "description", "unit", "weight_info", "ingredients", "allergens", "prepared_at",
              "stt", "tett", "packaging", "package_state", "storage", "photos"):
        setattr(l, f, getattr(d, f))
    l.price = d.price
    # Teslim tarihi kullanıcıdan alınmaz: ilan, son tüketim gününün sonuna kadar açık kalır.
    last = min(x for x in (d.stt, d.tett) if x)
    l.pickup_start = l.pickup_start if l.pickup_start else now_tr()
    l.pickup_end = datetime.combine(last, dtime(23, 59, 59))

@router.post("/listings", status_code=201)
def create(d: ListingIn, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    if b.status != "approved":
        raise HTTPException(403, "İşletmeniz doğrulanmadan ilan yayınlayamazsınız.")
    l = FoodListing(business_id=b.id, qty_total=d.quantity, qty_available=d.quantity, status="pending",
                    category_id=d.category_id, title=d.title, pickup_start=now_tr(), pickup_end=now_tr())
    _apply(l, d, db)
    db.add(l); db.commit()
    return listing_out(l)

def _own(lid, u, db) -> FoodListing:
    l = db.scalars(select(FoodListing).where(FoodListing.id == lid).with_for_update()).first()
    if not l or l.business.owner_id != u.id:
        raise HTTPException(404, "İlan bulunamadı.")
    return l

@router.put("/listings/{lid}")
def update(lid: int, d: ListingIn, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    l = _own(lid, u, db)
    if l.status in ("closed", "removed", "expired"):
        raise HTTPException(409, "Bu ilan düzenlenemez.")
    if d.quantity < l.qty_reserved + l.qty_delivered:
        raise HTTPException(422, "Miktar, rezerve ve teslim edilen toplamın altına düşürülemez.")
    l.qty_total = d.quantity
    l.qty_available = d.quantity - l.qty_reserved - l.qty_delivered
    _apply(l, d, db)
    if l.status in ("published", "sold_out"):
        l.status = "pending"  # değişen içerik yeniden onaya gider
    l.reject_reason = ""
    db.commit()
    return listing_out(l)

@router.post("/listings/{lid}/close")
def close(lid: int, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    l = _own(lid, u, db)
    l.status = "closed"
    db.commit()
    return listing_out(l)

@router.post("/uploads")
async def upload(file: UploadFile = File(...), u: User = Depends(current_user)):
    ext = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}.get(file.content_type)
    if not ext:
        raise HTTPException(422, "Yalnızca JPG, PNG veya WEBP yüklenebilir.")
    data = await file.read()
    if len(data) > 3 * 1024 * 1024:
        raise HTTPException(422, "Fotoğraf en fazla 3 MB olabilir.")
    Path(config.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex}{ext}"
    (Path(config.UPLOAD_DIR) / name).write_bytes(data)
    return {"url": f"/uploads/{name}"}
