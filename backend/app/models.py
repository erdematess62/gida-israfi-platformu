from datetime import datetime, date, time
from sqlalchemy import String, Integer, Boolean, DateTime, Date, Time, Text, ForeignKey, UniqueConstraint, JSON, Numeric, CheckConstraint, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .db import Base
from .timeutil import now_tr

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(20), default="user")  # user | business | admin
    city: Mapped[str] = mapped_column(String(60), default="")
    district: Mapped[str] = mapped_column(String(60), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now_tr)

class Business(Base):
    __tablename__ = "businesses"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    name: Mapped[str] = mapped_column(String(160))
    type: Mapped[str] = mapped_column(String(60))
    address: Mapped[str] = mapped_column(String(300))
    city: Mapped[str] = mapped_column(String(60))
    district: Mapped[str] = mapped_column(String(60))
    phone: Mapped[str] = mapped_column(String(40))
    contact_email: Mapped[str] = mapped_column(String(255), default="")
    verification_info: Mapped[str] = mapped_column(Text, default="")  # vergi no / başvuru notu
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending | approved | rejected
    reject_reason: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now_tr)
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)  # yaklaşık konum (ilçe merkezi), tam adres değil
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    loc_exact: Mapped[bool] = mapped_column(Boolean, default=False)  # True: konum tam adresten bulundu; False: ilçe merkezine yakın tahmin
    description: Mapped[str] = mapped_column(Text, default="")
    photo: Mapped[str] = mapped_column(String(300), default="")
    hours: Mapped[list["BusinessHour"]] = relationship(cascade="all, delete-orphan")

class BusinessHour(Base):
    __tablename__ = "business_hours"
    __table_args__ = (UniqueConstraint("business_id", "weekday"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    business_id: Mapped[int] = mapped_column(ForeignKey("businesses.id"))
    weekday: Mapped[int] = mapped_column(Integer)  # 0 = Pazartesi
    open_time: Mapped[time] = mapped_column(Time)
    close_time: Mapped[time] = mapped_column(Time)
    is_closed: Mapped[bool] = mapped_column(Boolean, default=False)

class Category(Base):
    __tablename__ = "categories"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True)
    parent_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id"), nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)

class FoodListing(Base):
    __tablename__ = "food_listings"
    __table_args__ = (
        CheckConstraint("qty_available >= 0", name="ck_avail_nonneg"),
        CheckConstraint("qty_reserved >= 0", name="ck_reserved_nonneg"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    business_id: Mapped[int] = mapped_column(ForeignKey("businesses.id"), index=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"))
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text, default="")
    unit: Mapped[str] = mapped_column(String(30), default="adet")  # adet | paket | porsiyon
    weight_info: Mapped[str] = mapped_column(String(60), default="")  # gramaj
    price: Mapped[float] = mapped_column(Numeric(10, 2), default=0)  # 0 = ücretsiz (bağış)
    qty_total: Mapped[int] = mapped_column(Integer)
    qty_available: Mapped[int] = mapped_column(Integer)
    qty_reserved: Mapped[int] = mapped_column(Integer, default=0)
    qty_delivered: Mapped[int] = mapped_column(Integer, default=0)
    ingredients: Mapped[str] = mapped_column(Text, default="")
    allergens: Mapped[str] = mapped_column(Text, default="")
    prepared_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    stt: Mapped[date | None] = mapped_column(Date, nullable=True)   # Son Tüketim Tarihi
    tett: Mapped[date | None] = mapped_column(Date, nullable=True)  # Tavsiye Edilen Tüketim Tarihi
    packaging: Mapped[str] = mapped_column(String(120), default="")
    package_state: Mapped[str] = mapped_column(String(10), default="")  # open | closed (ambalaj açık mı, kapalı mı)
    storage: Mapped[str] = mapped_column(String(200), default="")
    pickup_start: Mapped[datetime] = mapped_column(DateTime)
    pickup_end: Mapped[datetime] = mapped_column(DateTime)
    photos: Mapped[list] = mapped_column(JSON, default=list)
    # draft | pending | published | sold_out | expired | closed | removed
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    reject_reason: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now_tr)
    business: Mapped[Business] = relationship()
    category: Mapped[Category] = relationship()

class Reservation(Base):
    __tablename__ = "reservations"
    id: Mapped[int] = mapped_column(primary_key=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("food_listings.id"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    quantity: Mapped[int] = mapped_column(Integer)
    is_free: Mapped[bool] = mapped_column(Boolean)
    total_price: Mapped[float] = mapped_column(Numeric(10, 2), default=0)
    limit_date: Mapped[date] = mapped_column(Date, index=True)  # Europe/Istanbul gün
    # pending | approved | ready | completed | rejected | cancelled | expired | no_show
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now_tr)
    listing: Mapped[FoodListing] = relationship()
    user: Mapped[User] = relationship()

class Review(Base):
    __tablename__ = "reviews"
    id: Mapped[int] = mapped_column(primary_key=True)
    reservation_id: Mapped[int] = mapped_column(ForeignKey("reservations.id"), unique=True)
    business_id: Mapped[int] = mapped_column(ForeignKey("businesses.id"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    rating: Mapped[int] = mapped_column(Integer)
    user: Mapped["User"] = relationship(foreign_keys=[user_id])
    comment: Mapped[str] = mapped_column(Text, default="")
    photos: Mapped[list] = mapped_column(JSON, default=list)
    reply: Mapped[str] = mapped_column(Text, default="")  # işletmenin yanıtı
    replied_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now_tr)

class Setting(Base):
    __tablename__ = "settings"
    key: Mapped[str] = mapped_column(String(60), primary_key=True)
    value: Mapped[str] = mapped_column(Text, default="")

class Complaint(Base):
    __tablename__ = "complaints"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    listing_id: Mapped[int | None] = mapped_column(ForeignKey("food_listings.id"), nullable=True)
    business_id: Mapped[int | None] = mapped_column(ForeignKey("businesses.id"), nullable=True)
    kind: Mapped[str] = mapped_column(String(30))  # inappropriate | misleading | other
    text: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="open")  # open | resolved | dismissed
    admin_note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now_tr)

class AdminAction(Base):
    __tablename__ = "admin_actions"
    id: Mapped[int] = mapped_column(primary_key=True)
    admin_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(60))
    target_type: Mapped[str] = mapped_column(String(30))
    target_id: Mapped[int] = mapped_column(Integer)
    note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now_tr)

class PasswordReset(Base):
    __tablename__ = "password_resets"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime)
    used: Mapped[bool] = mapped_column(Boolean, default=False)
