# إرشادات أصول المتجر وتوليد حزمة الأندرويد (.aab) — سينما الكيان

## 1. الأصول الرسومية المطلوبة في Google Play Console (موجودة وجاهزة في `store_assets/`)
- **أيقونة التطبيق (App Icon):** `store_assets/icon-512x512.png` — مقاس `512 × 512` بكسل (PNG عالية الدقة بدون شفافية مزعجة).
- **صورة الغلاف المميزة (Feature Graphic):** `store_assets/feature-graphic-1024x500.png` — مقاس `1024 × 500` بكسل.
- **لقطات الشاشة (Screenshots — 1280×720 للتلفزيون/الكمبيوتر والهاتف):**
  - `store_assets/screenshot-1-home-tv.png`
  - `store_assets/screenshot-2-ramadan-seasons.png`
  - `store_assets/screenshot-3-player-3engines.png`
  - `store_assets/screenshot-4-actors-series.png`
- **سياسة الخصوصية:** `store_assets/privacy-policy.html` (منشورة مباشرة على GitHub Pages).

## 2. خطوات توليد حزمة الأندرويد الموقّعة (`app-release-bundle.aab`) عبر Bubblewrap
1. تأكد أن مستودع GitHub Pages منشور ويعمل على:
   `https://abuelkher3344-del.github.io/cinema-al-kayan/`
2. أنشئ مجلد بناء مؤقتاً للـ TWA مثلاً `D:\CinemaAlKayan_App\twa_build` (أو داخل `C:\Users\CSS\twa-builds\cinemaalkayan`) وانسخ إليه `store_assets/twa-manifest.json`.
3. نفّذ أوامر Bubblewrap:
   ```powershell
   $env:PATH = "C:\Users\CSS\AppData\Local\Programs\dev-tools\node;C:\Users\CSS\AppData\Local\Programs\dev-tools\jdk17\bin;$env:PATH"
   bubblewrap.cmd update --manifest="./twa-manifest.json"
   bubblewrap.cmd build
   ```
4. عند طلب كلمة مرور مفتاح التوقيع (`android.keystore`)، راجع ملف:
   `D:\CinemaAlKayan_App\security_keys\signing-info.txt` (المستبعد تماماً من GitHub).
5. بعد رفع `.aab` إلى Google Play Console، انسخ بصمة **SHA-256 App Signing key certificate** من Google Play Console وأضفها إلى مصفوفة `sha256_cert_fingerprints` في:
   - `public/.well-known/assetlinks.json`
   - ومستودع الجذر `D:\abuelkher3344-del.github.io\.well-known\assetlinks.json` دون حذف أي تطبيق سابق.
