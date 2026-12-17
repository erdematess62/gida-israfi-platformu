from datetime import date, datetime, time
import re
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    full_name: str = Field(min_length=2, max_length=120)
    city: str = Field(min_length=2, max_length=60)
    district: str = Field(default="", max_length=60)
    account_type: str = "user"  # user | business (admin buradan oluşturulamaz)
    business: "BusinessIn | None" = None

    @model_validator(mode="after")
    def _chk(self):
        if self.account_type not in ("user", "business"):
            raise ValueError("Geçersiz hesap türü.")
        if self.account_type == "business" and not self.business:
            raise ValueError("İşletme bilgileri zorunludur.")
        return self

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class ProfileIn(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    city: str | None = Field(default=None, max_length=60)
    district: str | None = Field(default=None, max_length=60)

class ForgotIn(BaseModel):
    email: EmailStr

class ResetIn(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=72)

class BusinessIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    type: str = Field(min_length=2, max_length=60)
    address: str = Field(min_length=5, max_length=300)
    city: str = Field(min_length=2, max_length=60)
    district: str = Field(min_length=2, max_length=60)
    phone: str = Field(min_length=5, max_length=40)
    contact_email: str = ""
    verification_info: str = Field(min_length=3, max_length=2000)

class HourIn(BaseModel):
    weekday: int = Field(ge=0, le=6)
    open_time: time
    close_time: time
    is_closed: bool = False

    @model_validator(mode="after")
    def _chk(self):
        if not self.is_closed and self.close_time <= self.open_time:
            raise ValueError("Kapanış saati açılıştan sonra olmalı.")
        return self

class ListingIn(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    category_id: int
    description: str = ""
    unit: str = "adet"
    weight_info: str = ""
    price: float = Field(default=0, ge=0, le=100000)  # 0 = ücretsiz bağış
    quantity: int = Field(ge=1, le=10000)
    ingredients: str = ""
    allergens: str = ""
    prepared_at: date | None = None
    stt: date | None = None
    tett: date | None = None
    package_state: str
    packaging: str = ""
    storage: str = ""
    photos: list[str] = []

    @field_validator("package_state")
    @classmethod
    def _ps(cls, v):
        if v not in ("open", "closed"):
            raise ValueError("Ambalaj durumu 'açık' veya 'kapalı' olmalı.")
        return v

    @model_validator(mode="after")
    def _chk(self):
        from .timeutil import today_tr
        today = today_tr()
        if not self.stt and not self.tett:
            raise ValueError("Son tüketim tarihi (STT) veya tavsiye edilen tüketim tarihi (TETT) girilmelidir.")
        if self.prepared_at and self.prepared_at > today:
            raise ValueError("Hazırlanma/paketlenme tarihi bugünden ileri olamaz.")
        for name, d in (("Son tüketim tarihi", self.stt), ("Tavsiye edilen tüketim tarihi", self.tett)):
            if d and d < today:
                raise ValueError(f"{name} bugünden önce olamaz.")
            if d and self.prepared_at and d <= self.prepared_at:
                raise ValueError(f"{name}, hazırlanma/paketlenme tarihinden sonra olmalı.")
        if len(self.photos) > 5:
            raise ValueError("En fazla 5 fotoğraf eklenebilir.")
        if any(not _UPLOAD.match(p) for p in self.photos):
            raise ValueError("Geçersiz fotoğraf adresi.")
        return self

_UPLOAD = re.compile(r"^/uploads/[A-Za-z0-9_.-]+$")

class ReservationIn(BaseModel):
    listing_id: int
    quantity: int = Field(ge=1, le=100)

class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=1000)
    photos: list[str] = []

    @field_validator("photos")
    @classmethod
    def _p(cls, v):
        if len(v) > 3:
            raise ValueError("Yoruma en fazla 3 fotoğraf eklenebilir.")
        if any(not _UPLOAD.match(p) for p in v):
            raise ValueError("Geçersiz fotoğraf adresi.")
        return v

class ReplyIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)

class BusinessProfileIn(BaseModel):
    description: str | None = Field(default=None, max_length=1500)
    photo: str | None = None
    phone: str | None = Field(default=None, min_length=5, max_length=40)
    contact_email: str | None = Field(default=None, max_length=255)
    address: str | None = Field(default=None, min_length=5, max_length=300)
    city: str | None = Field(default=None, min_length=2, max_length=60)
    district: str | None = Field(default=None, min_length=2, max_length=60)

    @field_validator("photo")
    @classmethod
    def _ph(cls, v):
        if v and not _UPLOAD.match(v):
            raise ValueError("Geçersiz fotoğraf adresi.")
        return v

_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")

class ThemeIn(BaseModel):
    brand: str
    cream: str
    warn: str
    background: str
    text: str

    @field_validator("brand", "cream", "warn", "background", "text")
    @classmethod
    def _hex(cls, v):
        if not _HEX.match(v):
            raise ValueError("Renk #rrggbb biçiminde olmalı.")
        return v.lower()

class ComplaintIn(BaseModel):
    listing_id: int | None = None
    business_id: int | None = None
    kind: str
    text: str = Field(min_length=5, max_length=2000)

    @field_validator("kind")
    @classmethod
    def _k(cls, v):
        if v not in ("inappropriate", "misleading", "other"):
            raise ValueError("Geçersiz şikâyet türü.")
        return v

    @model_validator(mode="after")
    def _t(self):
        if not self.listing_id and not self.business_id:
            raise ValueError("İlan veya işletme belirtilmelidir.")
        return self

class ReasonIn(BaseModel):
    reason: str = Field(default="", max_length=1000)

class CategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    parent_id: int | None = None
    active: bool = True
