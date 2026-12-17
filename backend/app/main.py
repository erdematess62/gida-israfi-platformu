from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from . import config
from .db import Base, engine, SessionLocal, add_missing_columns
from .seed import seed_categories
from .routers import auth, business, listings, reservations, admin

import asyncio
from contextlib import asynccontextmanager
from .services import expire_stale

async def _expiry_loop():
    # Süresi dolan ilan/rezervasyonları dakikada bir kapatır (istek gelmese de).
    while True:
        try:
            with SessionLocal() as db:
                await asyncio.to_thread(expire_stale, db)
        except Exception as e:  # döngü hiçbir zaman ölmesin
            print("expire_stale hatası:", e)
        await asyncio.sleep(60)

@asynccontextmanager
async def lifespan(app):
    if engine.dialect.name == "sqlite":  # geliştirme/test: tabloları otomatik aç; PostgreSQL'de `alembic upgrade head` kullanılır
        Base.metadata.create_all(engine)
        add_missing_columns()
    Path(config.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    with SessionLocal() as db:
        seed_categories(db)
    task = asyncio.create_task(_expiry_loop())
    yield
    task.cancel()

app = FastAPI(title="Gıda Paylaşım Platformu API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])

@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    errs = [{"field": ".".join(str(p) for p in e["loc"][1:]), "message": e["msg"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": "Gönderilen bilgilerde hata var.", "errors": errs})

for r in (auth, business, listings, reservations, admin):
    app.include_router(r.router)

Path(config.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR), name="uploads")

@app.get("/api/public/stats")
def public_stats():
    """Ana sayfa rakamları: yalnızca toplam sayılar, kişisel veri yok."""
    from sqlalchemy import select, func
    from .models import Business, FoodListing, Reservation
    with SessionLocal() as db:
        saved = db.scalar(select(func.coalesce(func.sum(Reservation.quantity), 0)).where(Reservation.status == "completed"))
        free = db.scalar(select(func.coalesce(func.sum(Reservation.quantity), 0)).join(FoodListing, FoodListing.id == Reservation.listing_id)
                         .where(Reservation.status == "completed", FoodListing.price == 0))
        return {"items_saved": int(saved), "items_donated": int(free),
                "businesses": db.scalar(select(func.count()).select_from(Business).where(Business.status == "approved")),
                "published_listings": db.scalar(select(func.count()).select_from(FoodListing).where(FoodListing.status == "published"))}

@app.get("/api/health")
def health():
    return {"status": "ok"}

# Yayın: derlenmiş frontend (frontend/dist) varsa aynı sunucudan sunulur (SPA yönlendirmesiyle).
_dist = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if _dist.exists():
    from fastapi.responses import FileResponse
    app.mount("/assets", StaticFiles(directory=_dist / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        if path.startswith("api/"):
            return JSONResponse(status_code=404, content={"detail": "Bulunamadı."})
        f = _dist / path
        return FileResponse(f if path and f.is_file() else _dist / "index.html")
