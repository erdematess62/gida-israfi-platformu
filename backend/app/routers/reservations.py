from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import Reservation, FoodListing, User, Review, Complaint, Business
from ..schemas import ReservationIn, ReviewIn, ComplaintIn
from ..security import current_user, require_role
from ..serializers import reservation_out
from ..services import create_reservation, release_stock, expire_stale, used_today, limit_for
from ..timeutil import today_tr
from .business import my_business

router = APIRouter(prefix="/api", tags=["reservations"])

@router.post("/reservations", status_code=201)
def reserve(d: ReservationIn, u: User = Depends(require_role("user", "business")), db: Session = Depends(get_db)):
    expire_stale(db)
    r = create_reservation(db, u, d.listing_id, d.quantity)
    return reservation_out(r, show_address=False)

@router.get("/my/limits")
def my_limits(u: User = Depends(current_user), db: Session = Depends(get_db)):
    t = today_tr()
    out = {}
    for name, free in (("free", True), ("paid", False)):
        used = used_today(db, u.id, t, free); lim = limit_for(free)
        out[name] = {"limit": lim, "used": used, "remaining": max(lim - used, 0)}
    return out

@router.get("/my/reservations")
def my_reservations(u: User = Depends(current_user), db: Session = Depends(get_db)):
    expire_stale(db)
    rs = db.scalars(select(Reservation).where(Reservation.user_id == u.id).order_by(Reservation.id.desc())).all()
    return [reservation_out(r, True) for r in rs]

@router.get("/reservations/{rid}")
def get_one(rid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    r = db.get(Reservation, rid)
    if not r:
        raise HTTPException(404, "Rezervasyon bulunamadı.")
    is_owner_biz = r.listing.business.owner_id == u.id
    if r.user_id != u.id and not is_owner_biz and u.role != "admin":
        raise HTTPException(404, "Rezervasyon bulunamadı.")  # varlığını da sızdırma
    d = reservation_out(r, show_address=(r.user_id == u.id or is_owner_biz))
    d["can_review"] = r.user_id == u.id and r.status == "completed" and not db.scalar(select(Review).where(Review.reservation_id == r.id))
    return d

def _locked(rid: int, db: Session) -> Reservation:
    r = db.scalars(select(Reservation).where(Reservation.id == rid).with_for_update()).first()
    if not r:
        raise HTTPException(404, "Rezervasyon bulunamadı.")
    db.scalars(select(FoodListing).where(FoodListing.id == r.listing_id).with_for_update()).first()
    return r

@router.post("/reservations/{rid}/cancel")
def cancel(rid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    r = _locked(rid, db)
    if r.user_id != u.id:
        raise HTTPException(404, "Rezervasyon bulunamadı.")
    if r.status not in ("pending", "approved", "ready"):
        raise HTTPException(409, "Bu rezervasyon iptal edilemez.")
    release_stock(r.listing, r.quantity)
    r.status = "cancelled"  # limit sorgusu iptalleri saymaz: hak otomatik geri verilir
    db.commit()
    return reservation_out(r, True)

def _biz_action(rid, u, db, allowed_from, new_status, release=False, deliver=False):
    r = _locked(rid, db)
    if r.listing.business.owner_id != u.id:
        raise HTTPException(404, "Rezervasyon bulunamadı.")
    if r.status not in allowed_from:
        raise HTTPException(409, f"Bu işlem '{r.status}' durumunda yapılamaz.")
    l = r.listing
    if release:
        release_stock(l, r.quantity)
    if deliver:
        l.qty_reserved -= r.quantity
        l.qty_delivered += r.quantity
    r.status = new_status
    db.commit()
    return reservation_out(r, False)

@router.post("/reservations/{rid}/approve")
def approve(rid: int, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    return _biz_action(rid, u, db, ("pending",), "approved")

@router.post("/reservations/{rid}/reject")
def reject(rid: int, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    return _biz_action(rid, u, db, ("pending",), "rejected", release=True)

@router.post("/reservations/{rid}/ready")
def ready(rid: int, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    return _biz_action(rid, u, db, ("approved",), "ready")

@router.post("/reservations/{rid}/complete")
def complete(rid: int, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    return _biz_action(rid, u, db, ("approved", "ready"), "completed", deliver=True)

@router.post("/reservations/{rid}/no-show")
def no_show(rid: int, u: User = Depends(require_role("business")), db: Session = Depends(get_db)):
    return _biz_action(rid, u, db, ("approved", "ready"), "no_show", release=True)

@router.post("/reservations/{rid}/review", status_code=201)
def review(rid: int, d: ReviewIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    r = db.get(Reservation, rid)
    if not r or r.user_id != u.id:
        raise HTTPException(404, "Rezervasyon bulunamadı.")
    if r.status != "completed":
        raise HTTPException(409, "Yalnızca tamamlanmış rezervasyonlar değerlendirilebilir.")
    if db.scalar(select(Review).where(Review.reservation_id == rid)):
        raise HTTPException(409, "Bu rezervasyon zaten değerlendirildi.")
    db.add(Review(reservation_id=rid, business_id=r.listing.business_id, user_id=u.id, rating=d.rating, comment=d.comment, photos=d.photos))
    db.commit()
    return {"message": "Değerlendirmeniz kaydedildi."}

@router.post("/complaints", status_code=201)
def complain(d: ComplaintIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    bid = d.business_id
    if d.listing_id:
        l = db.get(FoodListing, d.listing_id)
        if not l:
            raise HTTPException(404, "İlan bulunamadı.")
        bid = l.business_id
    elif not db.get(Business, bid):
        raise HTTPException(404, "İşletme bulunamadı.")
    db.add(Complaint(user_id=u.id, listing_id=d.listing_id, business_id=bid, kind=d.kind, text=d.text))
    db.commit()
    return {"message": "Şikâyetiniz alındı."}
