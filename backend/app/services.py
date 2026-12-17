"""İş kuralları: stok, günlük limit, çalışma saatleri, süre dolumu."""
from datetime import datetime
from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from . import config
from .models import FoodListing, Reservation, Business, User, AdminAction
from .timeutil import now_tr, next_open

ACTIVE_FOR_LIMIT = ("pending", "approved", "ready", "completed", "no_show")

def business_open_state(b: Business, now: datetime | None = None):
    now = now or now_tr()
    hours = [(h.weekday, h.open_time, h.close_time, h.is_closed) for h in b.hours]
    if not hours:
        return False, None
    return next_open(hours, now)

def used_today(db: Session, user_id: int, day, is_free: bool) -> int:
    q = select(func.coalesce(func.sum(Reservation.quantity), 0)).where(
        Reservation.user_id == user_id, Reservation.limit_date == day,
        Reservation.is_free == is_free, Reservation.status.in_(ACTIVE_FOR_LIMIT))
    return int(db.scalar(q) or 0)

def limit_for(is_free: bool) -> int:
    return config.LIMIT_FREE_PER_DAY if is_free else config.LIMIT_PAID_PER_DAY

def expire_stale(db: Session):
    """Teslim süresi geçen ilanları ve rezervasyonları günceller (istek anında, tembel)."""
    now = now_tr()
    stale = db.scalars(select(FoodListing).where(
        FoodListing.status.in_(("published", "sold_out", "pending", "draft")), FoodListing.pickup_end < now)).all()
    for l in stale:
        l.status = "expired"
        for r in db.scalars(select(Reservation).where(Reservation.listing_id == l.id,
                            Reservation.status.in_(("pending", "approved", "ready")))):
            r.status = "expired" if r.status == "pending" else "no_show"
            l.qty_reserved -= r.quantity
            l.qty_available += r.quantity
    if stale:
        db.commit()

def refresh_listing_status(l: FoodListing):
    if l.status in ("published", "sold_out"):
        l.status = "sold_out" if l.qty_available <= 0 else "published"

def release_stock(l: FoodListing, qty: int):
    l.qty_reserved -= qty
    l.qty_available += qty
    refresh_listing_status(l)

def create_reservation(db: Session, user: User, listing_id: int, qty: int) -> Reservation:
    # Aynı kullanıcının eşzamanlı isteklerini sıraya sokmak için kullanıcı satırı, stok için ilan satırı kilitlenir.
    db.execute(select(User.id).where(User.id == user.id).with_for_update())
    l = db.scalars(select(FoodListing).where(FoodListing.id == listing_id).with_for_update()).first()
    if not l or l.status not in ("published",):
        raise HTTPException(404 if not l else 409, "İlan bulunamadı veya rezervasyona kapalı.")
    now = now_tr()
    if l.pickup_end < now:
        raise HTTPException(409, "Bu ilanın teslim süresi dolmuş.")
    b = l.business
    if b.status != "approved":
        raise HTTPException(409, "İşletme onaylı değil.")
    is_open, nxt = business_open_state(b, now)
    if not is_open:
        msg = "İşletme şu anda kapalı."
        if nxt:
            msg += f" Bir sonraki açılış: {nxt:%d.%m.%Y %H:%M}."
        raise HTTPException(409, msg)
    if b.owner_id == user.id:
        raise HTTPException(403, "Kendi ilanınızı rezerve edemezsiniz.")
    if qty > l.qty_available:
        raise HTTPException(409, f"Yeterli stok yok. Kalan: {l.qty_available}.")
    is_free = Decimal(str(l.price)) == 0
    today = now.date()
    used = used_today(db, user.id, today, is_free)
    lim = limit_for(is_free)
    if used + qty > lim:
        kind = "ücretsiz" if is_free else "ücretli"
        raise HTTPException(409, f"Günlük {kind} ürün limitiniz {lim}. Bugün kullanılan: {used}, kalan hak: {max(lim - used, 0)}.")
    l.qty_available -= qty
    l.qty_reserved += qty
    refresh_listing_status(l)
    r = Reservation(listing_id=l.id, user_id=user.id, quantity=qty, is_free=is_free,
                    total_price=Decimal(str(l.price)) * qty, limit_date=today, status="pending")
    db.add(r)
    db.commit()
    return r

def log_admin(db: Session, admin: User, action: str, ttype: str, tid: int, note: str = ""):
    db.add(AdminAction(admin_id=admin.id, action=action, target_type=ttype, target_id=tid, note=note))
