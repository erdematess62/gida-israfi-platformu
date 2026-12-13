import secrets
from datetime import timedelta
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from .. import config
from ..db import get_db
from ..mailer import send_mail
from ..models import User, Business, PasswordReset
from ..schemas import RegisterIn, LoginIn, ProfileIn, ForgotIn, ResetIn
from ..security import hash_password, verify_password, make_token, current_user, sha
from ..serializers import user_out
from ..timeutil import now_tr

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "Bu e-posta ile kayıtlı bir hesap var.")
    u = User(email=email, password_hash=hash_password(data.password), full_name=data.full_name,
             role="business" if data.account_type == "business" else "user", city=data.city, district=data.district)
    db.add(u); db.flush()
    if data.account_type == "business":
        b = data.business
        db.add(Business(owner_id=u.id, name=b.name, type=b.type, address=b.address, city=b.city, district=b.district,
                        phone=b.phone, contact_email=b.contact_email or email, verification_info=b.verification_info))
    db.commit()
    return {"token": make_token(u), "user": user_out(u)}

@router.post("/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.email == data.email.lower()))
    if not u or not verify_password(data.password, u.password_hash):
        raise HTTPException(401, "E-posta veya parola hatalı.")
    if not u.is_active:
        raise HTTPException(403, "Hesabınız kısıtlanmıştır.")
    return {"token": make_token(u), "user": user_out(u)}

@router.get("/me")
def me(u: User = Depends(current_user)):
    return user_out(u)

@router.patch("/me")
def update_me(data: ProfileIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(u, k, v)
    db.commit()
    return user_out(u)

@router.post("/forgot")
def forgot(data: ForgotIn, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Sıfırlama bağlantısını e-postayla yollar (SMTP yoksa konsola yazar). Cevap hesap varlığını belli etmez."""
    u = db.scalar(select(User).where(User.email == data.email.lower()))
    if u:
        token = secrets.token_urlsafe(32)
        db.add(PasswordReset(user_id=u.id, token_hash=sha(token), expires_at=now_tr() + timedelta(hours=1)))
        db.commit()
        link = f"{config.APP_URL}/sifre-sifirla?token={token}"
        background.add_task(send_mail, u.email, "Şifre sıfırlama",
            f"Merhaba {u.full_name},\n\nParolanızı sıfırlamak için 1 saat geçerli bu bağlantıyı açın:\n{link}\n\nBu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.")
    return {"message": "Bu e-posta kayıtlıysa şifre sıfırlama bağlantısı gönderilecektir."}

@router.post("/reset")
def reset(data: ResetIn, db: Session = Depends(get_db)):
    pr = db.scalar(select(PasswordReset).where(PasswordReset.token_hash == sha(data.token)))
    if not pr or pr.used or pr.expires_at < now_tr():
        raise HTTPException(400, "Bağlantı geçersiz veya süresi dolmuş.")
    u = db.get(User, pr.user_id)
    u.password_hash = hash_password(data.password); pr.used = True
    db.commit()
    return {"message": "Parolanız güncellendi."}
