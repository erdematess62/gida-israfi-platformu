from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import Business, BusinessHour, User, Review, FoodListing, Reservation
from ..schemas import BusinessIn, HourIn, BusinessProfileIn, ReplyIn, ThemeIn
from ..timeutil import now_tr as _now
from ..security import require_role, optional_user
from .. import geo
from ..services import business_open_state
from ..serializers import business_out, listing_out, reservation_out

router = APIRouter(prefix="/api", tags=["business"])

def my_business(u: User, db: Session) -> Business:
    b = db.scalar(select(Business).where(Business.owner_id == u.id))
    if not b:
        raise HTTPException(404, "İşletme profili bulunamadı.")
    return b

def rating_of(db: Session, bid: int):
    avg, n = db.execute(select(func.avg(Review.rating), func.count(Review.id)).where(Review.business_id == bid)).one()
    return {"average": round(float(avg), 2) if avg else None, "count": n}

def _locate(b: Business, cache: dict, budget: list):
    """Önce tam adres, olmazsa ilçe merkezi. İstek başına en çok 4 dış arama."""
    if b.lat is not None: return
    if budget[0] > 0:
        budget[0] -= 1
        pt = geo.geocode(b.city, b.district, b.address)
        if pt:
            b.lat, b.lng = pt; b.loc_exact = True; return
    key = (b.city, b.district)
    if key not in cache and budget[0] > 0:
        budget[0] -= 1; cache[key] = geo.geocode(*key)
    if cache.get(key):
        b.lat, b.lng = geo.jitter(*cache[key], b.id); b.loc_exact = False

@router.get("/businesses-map")
def businesses_map(db: Session = Depends(get_db)):
    """Haritadaki onaylı işletmeler (adres herkese açıktır)."""
    bs = db.scalars(select(Business).where(Business.status == "approved").order_by(Business.id)).all()
    cache: dict = {}; budget = [4]
    for b in bs: _locate(b, cache, budget)
    db.commit()
    counts = dict(db.execute(select(FoodListing.business_id, func.count()).where(FoodListing.status == "published").group_by(FoodListing.business_id)).all())
    out = []
    for b in bs:
        if b.lat is None: continue
        is_open, _ = business_open_state(b)
        out.append({"id": b.id, "name": b.name, "type": b.type, "city": b.city, "district": b.district, "address": b.address,
                    "lat": b.lat, "lng": b.lng, "exact": b.loc_exact, "is_open": is_open, "listing_count": counts.get(b.id, 0)})
    return out

def _review_out(r: Review, with_user=False):
    d = {"id": r.id, "rating": r.rating, "comment": r.comment, "photos": r.photos or [], "reply": r.reply,
         "replied_at": r.replied_at.isoformat() if r.replied_at else None, "created_at": r.created_at.isoformat()}
    if with_user:  # yalnızca ad; e-posta paylaşılmaz
        d["user_name"] = r.user.full_name.split()[0] if r.user and r.user.full_name else "Kullanıcı"
    return d

@router.get("/businesses/{bid}")
def public_business(bid: int, db: Session = Depends(get_db), user: User | None = Depends(optional_user)):
    b = db.get(Business, bid)
    owner = user and (user.id == b.owner_id if b else False)
    if not b or (b.status != "approved" and not owner and not (user and user.role == "admin")):
        raise HTTPException(404, "İşletme bulunamadı.")
    d = business_out(b, private=False, rating=rating_of(db, bid))
    ls = db.scalars(select(FoodListing).where(FoodListing.business_id == bid, FoodListing.status == "published")).all()
    d["listings"] = [listing_out(l, with_business=False) for l in ls]
    revs = db.scalars(select(Review).where(Review.business_id == bid).order_by(Review.id.desc()).limit(20)).all()
    d["reviews"] = [_review_out(r) for r in revs]
    return d

@router.get("/my/business")
def get_my_business(u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    return business_out(b, private=True, rating=rating_of(db, b.id))

@router.put("/my/business")
def update_my_business(data: BusinessIn, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    if (b.city, b.district, b.address) != (data.city, data.district, data.address):
        b.lat = b.lng = None; b.loc_exact = False  # yeni adres: konum yeniden bulunur
    for k, v in data.model_dump().items():
        setattr(b, k, v)
    if b.status == "rejected":
        b.status = "pending"; b.reject_reason = ""  # yeniden başvuru
    db.commit()
    return business_out(b, private=True)

@router.put("/my/business/hours")
def set_hours(hours: list[HourIn], u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    if len({h.weekday for h in hours}) != len(hours):
        raise HTTPException(422, "Aynı gün birden fazla kez girilmiş.")
    b.hours.clear(); db.flush()
    for h in hours:
        b.hours.append(BusinessHour(weekday=h.weekday, open_time=h.open_time, close_time=h.close_time, is_closed=h.is_closed))
    db.commit()
    return business_out(b, private=True)

@router.get("/my/business/listings")
def my_listings(u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    ls = db.scalars(select(FoodListing).where(FoodListing.business_id == b.id).order_by(FoodListing.id.desc())).all()
    return [listing_out(l, with_business=False) for l in ls]

@router.get("/my/business/reservations")
def my_business_reservations(u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    rs = db.scalars(select(Reservation).join(FoodListing).where(FoodListing.business_id == b.id).order_by(Reservation.id.desc())).all()
    out = []
    for r in rs:
        d = reservation_out(r, show_address=False)
        d["customer_name"] = r.user.full_name  # yalnızca ad; e-posta paylaşılmaz
        out.append(d)
    return out


@router.get("/my/business/stats")
def my_stats(days: int = 30, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    """İşletme istatistikleri: yalnızca kendi verisi. Müşteri kimliği içermez."""
    from datetime import timedelta
    from ..models import now_tr
    days = max(7, min(days, 90))
    b = my_business(u, db)
    today = now_tr().date()
    start = today - timedelta(days=days - 1)
    rs = db.scalars(select(Reservation).join(FoodListing).where(FoodListing.business_id == b.id,
                    Reservation.created_at >= start)).all()
    series = {start + timedelta(days=i): {"reservations": 0, "delivered": 0} for i in range(days)}
    by_status: dict[str, int] = {}
    per_listing: dict[int, dict] = {}
    revenue = 0.0; delivered = 0; donated = 0; customers = set(); repeat: dict[int, int] = {}
    for r in rs:
        by_status[r.status] = by_status.get(r.status, 0) + 1
        d = r.created_at.date()
        if d in series:
            series[d]["reservations"] += 1
            if r.status == "completed": series[d]["delivered"] += r.quantity
        if r.status == "completed":
            delivered += r.quantity; customers.add(r.user_id); repeat[r.user_id] = repeat.get(r.user_id, 0) + 1
            if r.is_free: donated += r.quantity
            else: revenue += float(r.total_price)
            t = per_listing.setdefault(r.listing_id, {"title": r.listing.title, "delivered": 0})
            t["delivered"] += r.quantity
    decided = sum(by_status.get(k, 0) for k in ("completed", "no_show", "expired", "cancelled", "rejected"))
    ls = db.scalars(select(FoodListing).where(FoodListing.business_id == b.id)).all()
    return {
        "days": days,
        "totals": {"delivered": delivered, "donated": donated, "revenue": round(revenue, 2),
                   "reservations": len(rs), "customers": len(customers),
                   "returning_customers": sum(1 for v in repeat.values() if v > 1),
                   "success_rate": round(by_status.get("completed", 0) / decided * 100) if decided else None,
                   "active_listings": sum(1 for l in ls if l.status == "published"),
                   "stock_left": sum(l.qty_available for l in ls if l.status == "published")},
        "series": [{"date": d.isoformat(), **v} for d, v in series.items()],
        "by_status": by_status,
        "top_listings": sorted(per_listing.values(), key=lambda x: -x["delivered"])[:5],
        "rating": rating_of(db, b.id),
    }


@router.patch("/my/business/profile")
def update_profile(d: BusinessProfileIn, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    """Açıklama, fotoğraf ve iletişim/adres bilgileri."""
    b = my_business(u, db)
    data = d.model_dump(exclude_unset=True)
    if any(k in data and data[k] != getattr(b, k) for k in ("address", "city", "district")):
        b.lat = b.lng = None; b.loc_exact = False
    for k, v in data.items():
        if v is None: continue
        setattr(b, k, v)
    db.commit()
    return business_out(b, private=True, rating=rating_of(db, b.id))

@router.get("/my/business/reviews")
def my_reviews(u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    rs = db.scalars(select(Review).where(Review.business_id == b.id).order_by(Review.id.desc())).all()
    return [_review_out(r, with_user=True) for r in rs]

@router.post("/my/business/reviews/{rid}/reply")
def reply_review(rid: int, d: ReplyIn, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    r = db.get(Review, rid)
    if not r or r.business_id != b.id:
        raise HTTPException(404, "Yorum bulunamadı.")
    r.reply = d.text.strip(); r.replied_at = _now()
    db.commit()
    return _review_out(r, with_user=True)

# ---- Tema (yönetici ayarlar, herkes okur)
from ..models import Setting
import json as _json
DEFAULT_THEME = {"brand": "#1f5f3a", "cream": "#f6f1e4", "warn": "#e8830c", "background": "#fafafa", "text": "#171717"}

def read_theme(db: Session) -> dict:
    s = db.get(Setting, "theme")
    try: return {**DEFAULT_THEME, **_json.loads(s.value)} if s else dict(DEFAULT_THEME)
    except Exception: return dict(DEFAULT_THEME)

@router.get("/theme")
def get_theme(db: Session = Depends(get_db)):
    return read_theme(db)

@router.put("/admin/theme")
def put_theme(d: ThemeIn, u: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    s = db.get(Setting, "theme")
    if not s: s = Setting(key="theme"); db.add(s)
    s.value = _json.dumps(d.model_dump()); db.commit()
    return d.model_dump()

@router.delete("/admin/theme")
def reset_theme(u: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    s = db.get(Setting, "theme")
    if s: db.delete(s); db.commit()
    return DEFAULT_THEME
