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
LIMIT_FREE_PER_DAY = 2
LIMIT_PAID_PER_DAY = 5
