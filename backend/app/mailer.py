"""E-posta gönderimi. SMTP_HOST boşsa e-posta gönderilmez, içerik sunucu konsoluna yazılır (geliştirme)."""
import smtplib, ssl
from email.message import EmailMessage
from . import config

def send_mail(to: str, subject: str, body: str) -> bool:
    if not config.SMTP_HOST:
        print(f"[E-POSTA - SMTP ayarlı değil] Kime: {to} | Konu: {subject}\n{body}")
        return False
    msg = EmailMessage()
    msg["From"] = config.SMTP_FROM or config.SMTP_USER
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)
    try:
        if config.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(config.SMTP_HOST, config.SMTP_PORT, context=ssl.create_default_context(), timeout=15) as s:
                if config.SMTP_USER: s.login(config.SMTP_USER, config.SMTP_PASSWORD)
                s.send_message(msg)
        else:
            with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=15) as s:
                s.starttls(context=ssl.create_default_context())
                if config.SMTP_USER: s.login(config.SMTP_USER, config.SMTP_PASSWORD)
                s.send_message(msg)
        return True
    except Exception as e:  # gönderim hatası kullanıcı akışını bozmasın
        print("E-posta gönderilemedi:", type(e).__name__, e)
        return False
