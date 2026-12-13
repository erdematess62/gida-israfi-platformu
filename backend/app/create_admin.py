"""İlk yönetici hesabı: ADMIN_EMAIL ve ADMIN_PASSWORD ortam değişkenleriyle  python -m app.create_admin"""
import os
from sqlalchemy import select
from .db import SessionLocal, Base, engine
from .models import User
from .security import hash_password

def main():
    email, pw = os.getenv("ADMIN_EMAIL"), os.getenv("ADMIN_PASSWORD")
    if not email or not pw or len(pw) < 8:
        raise SystemExit("ADMIN_EMAIL ve en az 8 karakterli ADMIN_PASSWORD gerekli.")
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalar(select(User).where(User.email == email.lower())):
            raise SystemExit("Bu e-posta zaten kayıtlı.")
        db.add(User(email=email.lower(), password_hash=hash_password(pw), full_name="Yönetici", role="admin"))
        db.commit()
    print("Yönetici oluşturuldu.")

if __name__ == "__main__":
    main()
