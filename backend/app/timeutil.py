from datetime import datetime, date, time, timedelta
from zoneinfo import ZoneInfo
TZ = ZoneInfo("Europe/Istanbul")

def now_tr() -> datetime:
    """Europe/Istanbul saatinde, saat dilimsiz (naive) şimdi. Veritabanında tüm tarihler bu biçimde tutulur."""
    return datetime.now(TZ).replace(tzinfo=None)

def today_tr() -> date:
    return now_tr().date()

def next_open(hours, now: datetime):
    """hours: [(weekday, open_time, close_time, is_closed)]. Şu an açıksa (True, None), değilse (False, sonraki açılış)."""
    by_day = {h[0]: h for h in hours if not h[3]}
    wd = now.weekday()
    if wd in by_day and by_day[wd][1] <= now.time() < by_day[wd][2]:
        return True, None
    for add in range(0, 8):
        d = now.date() + timedelta(days=add)
        h = by_day.get(d.weekday())
        if not h:
            continue
        start = datetime.combine(d, h[1])
        if start > now:
            return False, start
    return False, None
