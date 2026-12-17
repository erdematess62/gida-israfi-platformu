from .models import FoodListing, Business, Reservation, User
from .services import business_open_state

def user_out(u: User):
    return {"id": u.id, "email": u.email, "full_name": u.full_name, "role": u.role, "city": u.city, "district": u.district, "is_active": u.is_active}

def hours_out(b: Business):
    return [{"weekday": h.weekday, "open_time": h.open_time.strftime("%H:%M"), "close_time": h.close_time.strftime("%H:%M"), "is_closed": h.is_closed}
            for h in sorted(b.hours, key=lambda x: x.weekday)]

def business_out(b: Business, private=False, rating=None):
    is_open, nxt = business_open_state(b)
    d = {"id": b.id, "name": b.name, "type": b.type, "city": b.city, "district": b.district, "phone": b.phone,
         "contact_email": b.contact_email, "status": b.status, "address": b.address,
         "description": b.description, "photo": b.photo, "lat": b.lat, "lng": b.lng, "loc_exact": b.loc_exact, "hours": hours_out(b),
         "is_open": is_open, "next_open": nxt.isoformat() if nxt else None, "rating": rating}
    if private:  # doğrulama bilgisi yalnızca sahibine / admin'e (adres artık herkese açık)
        d.update(verification_info=b.verification_info, reject_reason=b.reject_reason)
    return d

def listing_out(l: FoodListing, with_business=True):
    d = {"id": l.id, "title": l.title, "description": l.description, "category_id": l.category_id,
         "category": l.category.name if l.category else None, "unit": l.unit, "weight_info": l.weight_info,
         "price": float(l.price), "is_free": float(l.price) == 0, "qty_total": l.qty_total,
         "qty_available": l.qty_available, "qty_reserved": l.qty_reserved, "qty_delivered": l.qty_delivered,
         "ingredients": l.ingredients, "allergens": l.allergens,
         "prepared_at": l.prepared_at.isoformat() if l.prepared_at else None,
         "stt": l.stt.isoformat() if l.stt else None, "tett": l.tett.isoformat() if l.tett else None,
         "packaging": l.packaging, "package_state": l.package_state, "storage": l.storage,
         "created_at": l.created_at.isoformat() if l.created_at else None,
         "pickup_start": l.pickup_start.isoformat(), "pickup_end": l.pickup_end.isoformat(),
         "photos": l.photos or [], "status": l.status, "reject_reason": l.reject_reason,
         "business_id": l.business_id}
    if with_business:
        b = l.business
        is_open, nxt = business_open_state(b)
        d["business"] = {"id": b.id, "name": b.name, "city": b.city, "district": b.district, "address": b.address,
                         "is_open": is_open, "next_open": nxt.isoformat() if nxt else None}
    return d

def reservation_out(r: Reservation, show_address: bool):
    l = r.listing; b = l.business
    d = {"id": r.id, "listing_id": l.id, "listing_title": l.title, "business_id": b.id, "business_name": b.name,
         "quantity": r.quantity, "unit": l.unit, "is_free": r.is_free, "total_price": float(r.total_price),
         "status": r.status, "created_at": r.created_at.isoformat(),
         "pickup_start": l.pickup_start.isoformat(), "pickup_end": l.pickup_end.isoformat(),
         "city": b.city, "district": b.district, "address": b.address,
         "payment_note": None if r.is_free else "Ödeme teslim alırken işletmede yapılır."}
    if show_address and r.status in ("approved", "ready", "completed"):
        d["business_phone"] = b.phone
    return d
