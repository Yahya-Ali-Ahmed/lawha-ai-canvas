# Lawha · لوحة — AI-Native Dinamik Tuval

> **YZM301 Yazılım Mühendisliği Gerçekleme ve Test — Bonus Ödev (Kısım 2)**  
> Boş bir tuvalle başlayan, kullanıcının yazılı veya sesli niyetiyle şekillenen, **"Decision, not Generate"** ilkesiyle deterministik Zod şeması üzerinden widget öneren ve olay kaynaklı **Tuval Hafızası** tutan AI-native web uygulaması.

| Teslim | Bağlantı / Dosya |
|---|---|
| **GitHub Deposu (Public)** | https://github.com/Yahya-Ali-Ahmed/lawha-ai-canvas |
| **Canlı Uygulama (GitHub Pages — Birincil)** | https://yahya-ali-ahmed.github.io/lawha-ai-canvas/ *(statik modda Sağ Üst → Ayarlar'dan kendi Gemini anahtarınızı yalnızca tarayıcı `localStorage`'ına girerek tüm AI özelliklerini kullanabilirsiniz)* |
| **Opsiyonel Serverless Modu (Vercel)** | [`api/intent.ts`](api/intent.ts) + [`vercel.json`](vercel.json) (`GEMINI_API_KEY` sunucu ortam değişkeni ile anahtarsız proxy kurulumu) |
| **Demo Videosu (2 dk 21 sn, MP4)** | [`docs/demo/lawha-demo.mp4`](docs/demo/lawha-demo.mp4) *(YouTube Liste Dışı bağlantısı yükleme sonrası eklenecektir)* |
| **Altın Eval Seti & Ölçüm** | [`tests/golden.json`](tests/golden.json) · [`tests/golden.cache.json`](tests/golden.cache.json) |

---

## Kurulum ve Çalıştırma (≤ 3 Komut)

> Gereksinim: Node.js 20+ (`GEMINI_API_KEY` yalnızca sunucu tarafında tutulur, asla repoya commit edilmez).

```bash
cp .env.example .env      # Sunucu tarafı GEMINI_API_KEY değerinizi yazın (.gitignore'da)
npm install
npm run dev               # http://localhost:5173 (yerel /api/intent proxy dâhil)
```

Testleri çalıştırmak için:

```bash
npm test                  # Vitest: Zod şema kontratı + altın set doğrulaması
npm run test:e2e          # Playwright: Görsel snapshot + Z1-Z9 uçtan uca kabul testi
```

---

## Mimari ve Veri Akışı

LLM **asla serbest HTML veya JavaScript üretmez**. Yalnızca `temperature: 0` ve sabit `responseSchema` ile 10 hazır bileşenden oluşan katalogdan seçim yapar; çıktı hem sunucuda hem istemcide **Zod** ile deterministik olarak doğrulanır.

```mermaid
flowchart LR
  U["Kullanıcı (TR / AR RTL / EN + Web Speech)"] -->|"Niyet metni"| C["React Tuval + PreviewModal ('Saklayayım mı?')"]
  C -->|"POST /api/intent (8s timeout)"| P["Vercel Serverless / Vite Proxy (api/intent.ts)"]
  P -->|"temperature: 0 + responseSchema"| G["Gemini API (gemini-flash-lite-latest)"]
  G -->|"JSON: op, widget_type, w, h, props_json"| Z["Zod Kontrat Doğrulayıcı (src/shared/schema.ts)"]
  Z -->|"Geçerli"| C
  Z -->|"Hata / Bozuk JSON / XSS URL"| E["Z9 Güvenli Hata Bandı (Çökme yok)"]
  C -->|"Evet -> Pin / Taşı / Boyutlandır / Düzenle"| R["react-grid-layout + 10 Yerel Widget"]
  C -->|"Her eylem -> Snapshot"| M["Tuval Hafızası (Event Log + Undo/Restore)"]
  R --> S["İzole Kullanıcı Kalıcılığı (localStorage / opsiyonel Firestore)"]
```

### Özellikler (Z1–Z9 + Özgünlük)
- **Z1 & Z7 (İzole Giriş & Kalıcılık):** Kullanıcı adına göre izole oturum (`localStorage`) + ortam değişkenleri (`VITE_FIREBASE_*`) sağlandığında otomatik etkinleşen Firebase Auth (Google) & Firestore (`users/{uid}`) desteği.
- **Z2 (Bomboş İlk Tuval):** İlk girişte 0 hazır kutu bulunur; örnek niyet çipleri yalnızca girdi kutusunu doldurur.
- **Z3 & Sesli Giriş:** Metin girişi + Web Speech API (`tr-TR`, `ar-SA`, `en-US`) desteği.
- **Z4 ("Saklayayım mı?" Önizleme):** Oluşturulan ve güncellenen her kutu önce canlı önizleme kartıyla gelir (*Evet, Sakla* → tuvale sabitlenir, *Hayır* → kaybolur).
- **Z5 (Pin, Taşı, Boyutlandır):** `react-grid-layout` ile sürükle-bırak, köşe tutamacıyla boyutlandırma ve erişilebilir `+`/`-` hızlı boyut butonları.
- **Z6 (Doğal Dille İyileştir & Sil):** Kutu seçiliyken *"ilerleme çubuğu ekle"* → `op: update` + `target_id`; ayrıca silme butonu ve doğal dille silme (`op: delete`).
- **Z9 (Güvenli Hata Yönetimi):** 8 saniye `AbortController` zaman aşımı, HTTP 429/500/503 yakalama, `javascript:` URL engeli, React `ErrorBoundary` ve anlaşılır uyarı bandı.
- **10 Yerel Bileşen Kataloğu:** `note`, `todo`, `countdown` (dinamik ilerleme çubuğu destekli), `clock` (çoklu IANA saat dilimi), `weather` (Open-Meteo, anahtarsız), `prayer_times` (Aladhan API + Hicri tarih — **Arap dünyası özgünlüğü**), `currency` (open.er-api.com — TRY/SAR/AED/USD/EUR/EGP), `link`, `habit`, `chart` (SVG çubuk/çizgi).
- **Tuval Hafızası:** Her onay, ret, taşıma, güncelleme ve silme olayını anlık görüntüsüyle kaydeden zaman çizelgesi (*Geri Al / Bu Ana Dön*).
- **Tam Çoklu Dil & RTL:** Türkçe (TR), Arapça (AR — tam `dir="rtl"`) ve İngilizce (EN).

---

## Ekran Görüntüleri

### Boş Tuval (İlk Giriş — Z2)
![Boş Tuval](docs/screenshots/empty.png)

### Dolu Tuval (4+ Kutu, Canlı Namaz Vakitleri, Döviz, Geri Sayım ve Yapılacaklar)
![Dolu Tuval](docs/screenshots/full.png)

---

## Test ve Ölçülen Eval Sonuçları

| Test Takımı | Komut | Sonuç | Kapsam |
|---|---|---|---|
| **Zod Şema & Güvenlik Kontratı** | `npm test` (`tests/schema.test.ts`) | **6 / 6 PASS** | Geçerli şema + clamp, bozuk JSON reddi, bilinmeyen tip (`html_iframe`) reddi, `javascript:` URL XSS engeli, eksik/bilinmeyen `target_id` reddi, token maliyet hesabı |
| **Altın Niyet Seti (Canlı Gemini)** | `RUN_LIVE_EVAL=1 npm run test:golden` (`tests/golden.json`) | **12 / 12 PASS (%100)** | 12 karışık TR + AR + EN niyet (10 widget tipi + `update` + `delete`). Şema geçerliliği **12/12**, `op` doğruluğu **12/12**, `type` doğruluğu **12/12** |
| **Playwright Görsel Snapshot + Z1–Z9 E2E** | `npm run test:e2e` (`tests/e2e/lawha.spec.ts`) | **2 / 2 PASS** | Sabit 4 kutulu tuval `toHaveScreenshot` piksel karşılaştırması + Z1–Z9 kullanıcı akışı (giriş, boş tuval, "Hayır" reddi, 4 kutu ekleme, boyutlandırma, iyileştirme, silme, yenileme kalıcılığı, kullanıcı izolasyonu, HTTP 500 & bozuk JSON Z9 güvenliği) |

> Canlı ölçüm ham kayıtları: [`tests/golden.cache.json`](tests/golden.cache.json) (ölçüm zamanı: `2026-12-18T18:09:30Z`, model: `gemini-flash-lite-latest`, `temperature: 0`).

---

## Sorgu Başına Maliyet (`usageMetadata` Ölçümü)

12 altın niyet üzerinde canlı Gemini API `usageMetadata` alanından ölçülen gerçek değerler:

| Metrik | Ölçülen Değer |
|---|---|
| Sabit Model & Sıcaklık | `gemini-flash-lite-latest` · `temperature: 0` |
| Ortalama Girdi (Prompt) Token | **670.5 token** |
| Ortalama Çıktı (Output) Token | **110.5 token** |
| Ortalama Toplam Token / Sorgu | **781 token** |
| Gecikme (p50 / p95 / Min–Maks) | **3,439.5 ms** / **6,595 ms** / 1,073–15,994 ms *(ücretsiz katman eşzamanlı yük altında)* |
| **Tahmini Maliyet / Sorgu** | **~$0.000111** (`$0.000101` – `$0.000129`; `$0.10/1M` girdi, `$0.40/1M` çıktı referans fiyatıyla ~9.000 sorgu / `$1`; Gemini AI Studio ücretsiz katmanında **$0.00**) |

---

## Bilinen Sınırlar

1. **Ücretsiz Katman Hız Sınırı:** Gemini AI Studio ücretsiz katmanında `15 RPM` sınırı bulunur; arka arkaya çok hızlı isteklerde `RATE_LIMITED (429)` dönebilir (arayüz çökmeden Z9 hata bandıyla bildirir).
2. **Statik Barındırma (Birincil: GitHub Pages + BYOK) vs. Opsiyonel Serverless (Vercel):** Birincil canlı yayın olan [GitHub Pages](https://yahya-ali-ahmed.github.io/lawha-ai-canvas/) üzerinde Sağ Üst → *Ayarlar* menüsünden girdiğiniz Gemini API anahtarı yalnızca tarayıcı `localStorage`'ında saklanır ve doğrudan istemciden Gemini REST API'sine bağlanır. İsteğe bağlı olarak Vercel üzerinde yayınlandığında `/api/intent` proxy'si devreye girer ve `GEMINI_API_KEY` tamamen sunucuda kalır.
3. **Oturum Modu:** Firebase Auth + Firestore entegrasyonu `src/lib/storage.ts` içinde hazırdır (`VITE_FIREBASE_*` tanımlandığında aktif olur); varsayılan kurulumda PM tarafından onaylanan izole kullanıcı adı + `localStorage` oturum yedeği aktiftir (`_PM/DECISIONS.md` S1).

---

## AI Ajan Beyanı

Bu proje **Antigravity** ortamında **Gemini** (`pro` / `flash`) ve **Claude** (mimari planlama brief'i) iş birliğiyle geliştirildi.

1. **Kullanılan adımlar:** Sözleşme ve Zod şeması tasarımı, 10 widget kataloğu ve `react-grid-layout` arayüzü, Vitest/Playwright testleri, canlı `golden.json` değerlendirmesi ve Playwright video/ekran görüntüsü üretimi.
2. **Yakalanan sorun #1 — Düşünme (thinking) gecikmesi ve `props` şema şişmesi:** İlk denemede `gemini-2.5-flash` büyük iç içe `responseSchema` ve varsayılan thinking tokenları nedeniyle `7.9–18.8 sn` yanıt verip 8 sn zaman aşımına takıldı ve `countdown` içine ilgisiz `targetPerDay` alanı sızdırdı. Model `gemini-flash-lite-latest` olarak sabitlenip `responseSchema` düzleştirildi ve Zod ile sıkılaştırıldı.
3. **Yakalanan sorun #2 — İsteğe bağlı alanların erken kesilmesi:** `GEMINI_RESPONSE_SCHEMA` içinde `props_json` alanı zorunlu tutulmadığında `temperature: 0` çıktısı `widget_type` sonrası kesildi; `required` listesine `widget_type, title, w, h, props_json` eklenerek canlı altın sette **12/12 (%100)** şema geçerliliğine ulaşıldı.
4. **Statik Dağıtım Tercihi (GitHub Pages + BYOK):** Birincil canlı barındırma olarak GitHub Pages seçildi; bu nedenle tarayıcıda izole oturum (`localStorage` — `_PM/DECISIONS.md` D7) ve istemci taraflı BYOK (`localStorage`) Gemini anahtar desteği varsayılan olarak etkinleştirildi. İsteğe bağlı Firebase Auth/Firestore ve Vercel serverless (`api/intent.ts`) desteği de hazır durumdadır.
