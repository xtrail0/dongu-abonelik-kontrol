# Döngü — Abonelik Kontrol (PC & Mobil)

Popüler dijital aboneliklerini tek yerden takip etmeni sağlayan, **%100 çevrimdışı çalışan** modern abonelik ve ödeme takvimi uygulaması. Hem **Windows PC (EXE)** hem **Android (APK)** için ayrı arayüz ve yerel derlemeler içerir.

## İndirme

- **Android (APK):** [Dongu-Mobil.apk indir](https://github.com/xtrail0/dongu-abonelik-kontrol/releases/latest/download/Dongu-Mobil.apk)
- **Windows PC (64-bit EXE):** [Dongu-PC.exe indir](https://github.com/xtrail0/dongu-abonelik-kontrol/releases/latest/download/Dongu-PC.exe)
- **Tüm Sürümler:** [GitHub Releases](https://github.com/xtrail0/dongu-abonelik-kontrol/releases/latest)

> **Windows notu:** `Dongu-PC.exe` tek dosyadır (`WebView2Loader.dll` içine gömülüdür); ayrı DLL taşımaya gerek yoktur. Windows 10/11'de yerleşik Microsoft Edge WebView2 Runtime ile çalışır.
>
> **Android notu:** APK dosyası v2 imzalıdır ve bilgisayar bağlantısı olmadan tamamen çevrimdışı çalışır. İlk kurulumda Android "Bu kaynaktan izin ver" onayı isteyebilir.

## Özellikler

- **25 Popüler Servis Kataloğu:** Spotify, YouTube Premium, Google AI (Gemini), Xbox Game Pass, Discord Nitro, Netflix, Amazon Prime, Disney+, ChatGPT, Claude, Apple iCloud+, Apple Music, PlayStation Plus, Max, Exxen, GAİN, MUBI, TOD, Microsoft 365, Adobe CC, Canva Pro, GeForce NOW, Telegram Premium, Duolingo Super ve TorBox — güncel TL ve döviz (`USD` / `EUR`) tarifeleriyle.
- **Spiral Abonelik Takvimi:** 12 halkalı metal spiral tasarım, yukarı doğru serbest/çapraz kıvrılan sayfa çevirme animasyonu, `<` / `>` okları ve **Bugün** düğmesi.
- **Çoklu Gün İkon Dizilimi:** Aynı güne birden fazla abonelik denk geldiğinde tüm marka ikonları katmanlı çapraz deste olarak görünür.
- **İsteğe Bağlı Ödeme Bildirimleri:** Varsayılan kapalıdır; Analiz sekmesinden ödeme günü / 1 gün önce / 3 gün önce ve saat seçilebilir, `Bildirim Test Et` düğmesiyle denenebilir.
  - Android: `AlarmManager.setAndAllowWhileIdle` + bildirim kanalı + Android 13+ izin akışı.
  - Windows PC: Yerel Windows bildirimi (`ToastNotificationManager` + `NotifyIcon` yedeği).
- **Aydınlık & Karanlık Mod:** Warm alabaster gündüz ve matte obsidian karanlık tema.
- **Mobil Odaklı Deneyim:** Liquid Glass kayan alt bar (sürükleme yay animasyonlu), sabit spiral takvim + bağımsız kaydırılabilen aylık liste, kaydırınca başlıkla birleşik kapanıp açılan katalog arama barı, sürükleyerek kapatılan alt pencereler.
- **İlk Açılış Girişi & Misafir Modu:** Uygulama ilk açıldığında **Giriş Yap / Kayıt Ol** ekranı sunar; isteyen **Misafir Olarak Devam Et** diyerek hesapsız kullanabilir ve dilediği zaman **Analiz** sekmesinden giriş yapabilir. Kayıt olduktan hemen sonra bulut senkronizasyonu otomatik başlar.
- **Otomatik Bulut Senkronizasyonu (PC ↔ Mobil):** **Supabase** üzerinden kullanıcı başına izole (RLS) olarak iki yönlü ve çakışma korumalı eşitlenir. Değişiklik yapıldığında ve uygulama ilk açıldığında otomatik senkronize edilir; arka planda gereksiz yoklama yapmaz. Bildirim saati her cihazda ayrı tutulur.
- **Uygulama İçi Güncelleme Kontrolü:** Yeni bir GitHub sürümü yayınlandığında hem PC hem Android uygulamasında **Güncelle** butonu ve değişiklik listesi (*Neler Güncellendi?*) otomatik görünür.
- **Canlı Döviz Kuru Güncelleme:** USD/EUR → TRY kurları günde 1 kez arka planda otomatik kontrol edilir; Analiz & Ayarlar bölümündeki **Kurları Güncelle** butonu ile istenildiğinde tek tıkla yenilenir.

## Klasör Yapısı

```text
├── pc/        # HTML/CSS/JS arayüz + Rust (tao/wry) tek dosya Windows EXE
└── mobile/    # Saf Android SDK WebView + Java bridge (API 26–35) ve simülasyon aracı
```

## Yerelden Derleme

### Windows PC (`Dongu-PC.exe`)
```powershell
powershell -ExecutionPolicy Bypass -File "pc\build-exe.ps1"
```

### Android (`Dongu-Mobil.apk`)
`mobile/keystore.properties` dosyasını (veya `DONGU_STORE_FILE`, `DONGU_STORE_PASS`, `DONGU_KEY_ALIAS`, `DONGU_KEY_PASS` ortam değişkenlerini) tanımladıktan sonra:
```powershell
powershell -ExecutionPolicy Bypass -File "mobile\build-apk.ps1"
```
