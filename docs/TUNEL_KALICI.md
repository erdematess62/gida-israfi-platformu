# Kalıcı (Named) Cloudflare Tunnel Kurulumu — Windows

Kaynak: Cloudflare Docs, "Windows" (Run cloudflared as a service) ve "Create Local Tunnel".
https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/as-a-service/windows/
https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/create-local-tunnel/

Hızlı tünel (`tunel.bat`) her açılışta **yeni ve rastgele** bir adres üretir, uptime garantisi yoktur.
Sabit adres istiyorsan aşağıdaki adımlar gerekir. **Ön koşul: Cloudflare'a bağlı bir alan adı (domain).**

Bu makinede cloudflared hazır:
`C:\Program Files (x86)\cloudflared\cloudflared.exe` (sürüm 2026.12.2)

---

## 1. Cloudflare hesabına giriş

```
"C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel login
```

Tarayıcı açılır, alan adını seçip yetkilendirirsin. `C:\Users\atese\.cloudflared\cert.pem` oluşur.
Bu dosya olmadan tünel oluşturulamaz.

## 2. Tüneli oluştur

```
"C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel create gida-platformu
```

Çıktıda bir **Tunnel ID** (UUID) verir ve
`C:\Users\atese\.cloudflared\<TUNNEL-ID>.json` kimlik dosyasını yazar.
Tünel listesi: `cloudflared tunnel list`

## 3. config.yml

`C:\Users\atese\.cloudflared\config.yml` dosyasını `config.yml` şablonundaki gibi doldur
(`<TUNNEL-ID>` ve `<alan-adin>` yerlerini değiştir).

Doğrula:

```
"C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel ingress validate
```

## 4. DNS kaydı

```
"C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel route dns gida-platformu gida.alan-adin.com
```

Bu, `gida.alan-adin.com` için `<TUNNEL-ID>.cfargotunnel.com` adresine CNAME yazar.

## 5. Çalıştır (elle)

```
"C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel run gida-platformu
```

## 6. Windows servisi olarak kur (bilgisayar açılınca kendiliğinden)

Yönetici olarak CMD aç:

```
cd C:\Program Files (x86)\cloudflared
cloudflared.exe service install
mkdir C:\Windows\System32\config\systemprofile\.cloudflared
copy C:\Users\atese\.cloudflared\cert.pem C:\Windows\System32\config\systemprofile\.cloudflared\cert.pem
copy C:\Users\atese\.cloudflared\<TUNNEL-ID>.json C:\Windows\System32\config\systemprofile\.cloudflared\<TUNNEL-ID>.json
copy C:\Users\atese\.cloudflared\config.yml C:\Windows\System32\config\systemprofile\.cloudflared\config.yml
```

Registry: `HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\Cloudflared`
`ImagePath` değerini şuna ayarla (fazladan boşluk bırakma):

```
C:\Program Files (x86)\cloudflared\cloudflared.exe --config=C:\Windows\System32\config\systemprofile\.cloudflared\config.yml tunnel run
```

Başlat:

```
sc start cloudflared
```

---

## Önemli notlar

- Servis, **kullanıcı oturumu kapalıyken de** çalışır; ama sitenin kendisi (uvicorn + vite) ayrı çalışmalı.
  Vite geliştirme sunucusu yerine `npm run build` çıktısını servis etmek sunum için daha sağlamdır.
- Tünel yalnızca `http://127.0.0.1:5173` adresine bağlanır; bu adres ayakta değilse 502 döner.
- Alan adı Cloudflare'da değilse önce nameserver'ları Cloudflare'a taşımak gerekir.
