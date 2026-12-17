"""Harita için yaklaşık konum. Tam adres değil, ilçe merkezi bulunur ve işletme başına küçük, sabit bir kaydırma
uygulanır (aynı ilçedeki işaretçiler üst üste binmesin, gerçek adres de anlaşılmasın)."""
import json, math, urllib.parse, urllib.request
from . import config

def geocode(city: str, district: str, address: str = "") -> tuple[float, float] | None:
    if not config.GEOCODE_ENABLED:
        return None
    place = f"{address}, {district}, {city}, Türkiye" if address else f"{district}, {city}, Türkiye"
    q = urllib.parse.urlencode({"q": place, "format": "json", "limit": 1, "countrycodes": "tr"})
    req = urllib.request.Request("https://nominatim.openstreetmap.org/search?" + q,
                                 headers={"User-Agent": "gida-paylasim-platformu/1.0 (ogrenci projesi)"})
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            d = json.loads(r.read())
        return (float(d[0]["lat"]), float(d[0]["lon"])) if d else None
    except Exception:
        return None

def jitter(lat: float, lng: float, bid: int) -> tuple[float, float]:
    """İşletme numarasından türetilen, ~700 m'ye kadar sabit kaydırma."""
    ang = (bid * 137.508) % 360 * math.pi / 180
    r = 0.002 + ((bid * 7919) % 100) / 100 * 0.005  # derece
    return round(lat + r * math.sin(ang), 5), round(lng + r * math.cos(ang) * 1.3, 5)
