from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import Business, BusinessHour, User, Review, FoodListing, Reservation
from ..schemas import BusinessIn, HourIn
from ..security import require_role, optional_user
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
    d["reviews"] = [{"rating": r.rating, "comment": r.comment, "created_at": r.created_at.isoformat()} for r in revs]
    return d

@router.get("/my/business")
def get_my_business(u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
    return business_out(b, private=True, rating=rating_of(db, b.id))

@router.put("/my/business")
def update_my_business(data: BusinessIn, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    b = my_business(u, db)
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
