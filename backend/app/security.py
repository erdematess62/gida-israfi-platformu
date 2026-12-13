import hashlib
from datetime import datetime, timedelta, timezone
import bcrypt, jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from . import config
from .db import get_db
from .models import User

bearer = HTTPBearer(auto_error=False)

def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode()[:72], bcrypt.gensalt()).decode()

def verify_password(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode()[:72], h.encode())
    except ValueError:
        return False

def make_token(user: User) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=config.TOKEN_HOURS)
    return jwt.encode({"sub": str(user.id), "exp": exp}, config.SECRET_KEY, algorithm="HS256")

def sha(s: str) -> str:
    return hashlib.sha256(s.encode()).hexdigest()

def current_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User:
    if not cred:
        raise HTTPException(401, "Giriş yapmalısınız.")
    try:
        uid = int(jwt.decode(cred.credentials, config.SECRET_KEY, algorithms=["HS256"])["sub"])
    except Exception:
        raise HTTPException(401, "Oturum geçersiz veya süresi dolmuş.")
    u = db.get(User, uid)
    if not u or not u.is_active:
        raise HTTPException(401, "Hesap bulunamadı veya kısıtlanmış.")
    return u

def optional_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User | None:
    if not cred:
        return None
    try:
        return current_user(cred, db)
    except HTTPException:
        return None

def require_role(*roles: str):
    def dep(u: User = Depends(current_user)) -> User:
        if u.role not in roles:
            raise HTTPException(403, "Bu işlem için yetkiniz yok.")
        return u
    return dep
