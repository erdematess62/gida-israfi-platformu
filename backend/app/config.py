import os
from pathlib import Path

def _load_env():
    f = Path(__file__).resolve().parent.parent / ".env"
    if f.exists():
        for line in f.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())
_load_env()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dev.db")  # geliştirme: sqlite, yayın: PostgreSQL
SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret-change-me-0123456789abcdef")
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")]
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
TOKEN_HOURS = 24
LIMIT_FREE_PER_DAY = 5
LIMIT_PAID_PER_DAY = 20

# E-posta (boşsa konsola yazılır)
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", "")
APP_URL = os.getenv("APP_URL", "http://localhost:5173").rstrip("/")  # e-postadaki bağlantıların kökü

GEOCODE_ENABLED = os.getenv("GEOCODE_ENABLED", "1") == "1"  # harita için ilçe merkezi arama (OpenStreetMap Nominatim)
