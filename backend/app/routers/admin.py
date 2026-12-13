from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import User, Business, FoodListing, Reservation, Complaint, Category, AdminAction, Review
from ..schemas import ReasonIn, CategoryIn
from ..security import require_role
from ..serializers import business_out, listing_out, user_out
from ..services import log_admin, release_stock

router = APIRouter(prefix="/api/admin", tags=["admin"])
Admin = Depends(require_role("admin"))

@router.get("/stats")
def stats(u: User = Admin, db: Session = Depends(get_db)):
    c = lambda m, *w: db.scalar(select(func.count()).select_from(m).where(*w))  # noqa: E731
    saved = db.scalar(select(func.coalesce(func.sum(Reservation.quantity), 0)).where(Reservation.status == "completed"))
    return {"users": c(User, User.role == "user"), "businesses": c(Business, Business.status == "approved"),
            "pending_businesses": c(Business, Business.status == "pending"),
            "pending_listings": c(FoodListing, FoodListing.status == "pending"),
            "published_listings": c(FoodListing, FoodListing.status == "published"),
            "open_complaints": c(Complaint, Complaint.status == "open"),
            "reservations": c(Reservation), "completed_reservations": c(Reservation, Reservation.status == "completed"),
            "items_saved": int(saved)}

@router.get("/businesses")
def businesses(status: str | None = None, u: User = Admin, db: Session = Depends(get_db)):
    st = select(Business).order_by(Business.id.desc())
    if status: st = st.where(Business.status == status)
    return [business_out(b, private=True) for b in db.scalars(st)]

@router.post("/businesses/{bid}/approve")
def approve_business(bid: int, u: User = Admin, db: Session = Depends(get_db)):
    b = db.get(Business, bid)
    if not b: raise HTTPException(404, "İşletme bulunamadı.")
    b.status = "approved"; b.reject_reason = ""
    log_admin(db, u, "business_approve", "business", bid); db.commit()
    return business_out(b, private=True)

@router.post("/businesses/{bid}/reject")
def reject_business(bid: int, d: ReasonIn, u: User = Admin, db: Session = Depends(get_db)):
    b = db.get(Business, bid)
    if not b: raise HTTPException(404, "İşletme bulunamadı.")
    if not d.reason.strip(): raise HTTPException(422, "Red gerekçesi yazmalısınız.")
    b.status = "rejected"; b.reject_reason = d.reason
    log_admin(db, u, "business_reject", "business", bid, d.reason); db.commit()
    return business_out(b, private=True)

@router.get("/listings")
def listings(status: str | None = None, u: User = Admin, db: Session = Depends(get_db)):
    st = select(FoodListing).order_by(FoodListing.id.desc())
    if status: st = st.where(FoodListing.status == status)
    return [listing_out(l) for l in db.scalars(st)]

@router.post("/listings/{lid}/approve")
def approve_listing(lid: int, u: User = Admin, db: Session = Depends(get_db)):
    l = db.get(FoodListing, lid)
    if not l: raise HTTPException(404, "İlan bulunamadı.")
    if l.status != "pending": raise HTTPException(409, "Yalnızca onay bekleyen ilanlar onaylanır.")
    l.status = "published" if l.qty_available > 0 else "sold_out"; l.reject_reason = ""
    log_admin(db, u, "listing_approve", "listing", lid); db.commit()
    return listing_out(l)

@router.post("/listings/{lid}/reject")
def reject_listing(lid: int, d: ReasonIn, u: User = Admin, db: Session = Depends(get_db)):
    l = db.get(FoodListing, lid)
    if not l: raise HTTPException(404, "İlan bulunamadı.")
    if not d.reason.strip(): raise HTTPException(422, "Red gerekçesi yazmalısınız.")
    l.status = "draft"; l.reject_reason = d.reason  # işletme düzenleyip tekrar gönderebilir
    log_admin(db, u, "listing_reject", "listing", lid, d.reason); db.commit()
    return listing_out(l)

@router.post("/listings/{lid}/remove")
def remove_listing(lid: int, d: ReasonIn, u: User = Admin, db: Session = Depends(get_db)):
    l = db.scalars(select(FoodListing).where(FoodListing.id == lid).with_for_update()).first()
    if not l: raise HTTPException(404, "İlan bulunamadı.")
    for r in db.scalars(select(Reservation).where(Reservation.listing_id == lid, Reservation.status.in_(("pending", "approved", "ready")))):
        r.status = "cancelled"; release_stock(l, r.quantity)
    l.status = "removed"; l.reject_reason = d.reason
    log_admin(db, u, "listing_remove", "listing", lid, d.reason); db.commit()
    return listing_out(l)

@router.get("/users")
def users(u: User = Admin, db: Session = Depends(get_db)):
    return [user_out(x) for x in db.scalars(select(User).order_by(User.id.desc()))]

@router.post("/users/{uid}/restrict")
def restrict(uid: int, d: ReasonIn, u: User = Admin, db: Session = Depends(get_db)):
    t = db.get(User, uid)
    if not t: raise HTTPException(404, "Kullanıcı bulunamadı.")
    if t.role == "admin": raise HTTPException(403, "Yönetici hesabı kısıtlanamaz.")
    t.is_active = False; log_admin(db, u, "user_restrict", "user", uid, d.reason); db.commit()
    return user_out(t)

@router.post("/users/{uid}/unrestrict")
def unrestrict(uid: int, u: User = Admin, db: Session = Depends(get_db)):
    t = db.get(User, uid)
    if not t: raise HTTPException(404, "Kullanıcı bulunamadı.")
    t.is_active = True; log_admin(db, u, "user_unrestrict", "user", uid); db.commit()
    return user_out(t)

@router.get("/complaints")
def complaints(u: User = Admin, db: Session = Depends(get_db)):
    return [{"id": c.id, "user_id": c.user_id, "listing_id": c.listing_id, "business_id": c.business_id, "kind": c.kind,
             "text": c.text, "status": c.status, "admin_note": c.admin_note, "created_at": c.created_at.isoformat()}
            for c in db.scalars(select(Complaint).order_by(Complaint.id.desc()))]

@router.post("/complaints/{cid}/resolve")
def resolve(cid: int, d: ReasonIn, dismiss: bool = False, u: User = Admin, db: Session = Depends(get_db)):
    c = db.get(Complaint, cid)
    if not c: raise HTTPException(404, "Şikâyet bulunamadı.")
    c.status = "dismissed" if dismiss else "resolved"; c.admin_note = d.reason
    log_admin(db, u, "complaint_" + c.status, "complaint", cid, d.reason); db.commit()
    return {"id": c.id, "status": c.status}

@router.post("/categories", status_code=201)
def add_category(d: CategoryIn, u: User = Admin, db: Session = Depends(get_db)):
    if db.scalar(select(Category).where(Category.name == d.name)): raise HTTPException(409, "Bu kategori zaten var.")
    c = Category(name=d.name, parent_id=d.parent_id, active=d.active); db.add(c); db.flush()
    log_admin(db, u, "category_add", "category", c.id, d.name); db.commit()
    return {"id": c.id, "name": c.name}

@router.put("/categories/{cid}")
def edit_category(cid: int, d: CategoryIn, u: User = Admin, db: Session = Depends(get_db)):
    c = db.get(Category, cid)
    if not c: raise HTTPException(404, "Kategori bulunamadı.")
    c.name, c.parent_id, c.active = d.name, d.parent_id, d.active
    log_admin(db, u, "category_edit", "category", cid, d.name); db.commit()
    return {"id": c.id, "name": c.name, "active": c.active}

@router.get("/actions")
def actions(u: User = Admin, db: Session = Depends(get_db)):
    return [{"id": a.id, "admin_id": a.admin_id, "action": a.action, "target_type": a.target_type, "target_id": a.target_id,
             "note": a.note, "created_at": a.created_at.isoformat()}
            for a in db.scalars(select(AdminAction).order_by(AdminAction.id.desc()).limit(200))]
