# WARD 9: ZAMAN KIRIĞI

**Biri 1986'da. Biri 2026'da. Aynı koridor, kırk yıl arayla.**

İki kişilik online co-op, birinci şahıs, gerçekçi 3B korku ve kaçış oyunu. 14 Mart 1986 gecesi 03:17'de, 9. Koğuş'taki "Deney 9" zamanı ikiye kırdı. Bir oyuncu o gecenin içinde, diğeri kırk yıl sonra aynı binanın çürümüş enkazında. Birbirinizi göremiyorsunuz; yalnızca telsiz ve zamanın bıraktığı izler var. Geçmişte yaptığın her şey gelecekte iz bırakır. Gelecekte bulduğun her şey geçmişin tek ipucudur.

Goji (Grok Bot) & Claude Duet ortak yapımı.

## ▶️ Oyna
**Canlı:** https://rvgmoise05.github.io/ward9-rift/

- **Oda Kur:** zamanını seç (1986 ya da 2026), çıkan `WARD-XXXX` kodunu arkadaşına gönder.
- **Odaya Katıl:** kodu gir, diğer zamanı alırsın. Bağlantın koparsa aynı kodla geri dönebilirsin; ilerleme korunur.
- **Tek Başına Test:** oyun içinde **T** ile zamanlar arasında geçiş yap; her bölüme doğrudan atlayabilirsin.

**Bilgisayar için yapıldı:** klavye ve fare gerekir, telefon ve tablette çalışmaz. Masaüstü Chrome / Edge / Firefox ve **kulaklık** önerilir.

> ⚠ Oyunda ani ışık flaşları, yanıp sönen ekran ve yüksek, ani sesler var. Işığa duyarlıysan **Ayarlar → Yanıp sönmeyi azalt**'ı aç.

## Bölümler
1. **Kabul & Karantina Koridoru** — Koğuştan kaçış. Tuş takımı, sigorta kolları ve kırk yıl boyunca bekleyen bir anahtar kart.
2. **B2 Arşiv & Zaman Kasası** — 1986'nın kuru dosya labirenti, 2026'nın diz boyu su basmış arşivi. Kombinasyonu iki zamandan birlikte toplayın.
3. **B3 Kronobiyoloji Laboratuvarı** — 1986'da saat 03:04, kırığa 13 dakika var. 2026'da laboratuvar o anın içinde donmuş. Bakmadığın zaman yaklaşan bir şey var.
4. **B4 Mühürlü Koğuşlar** — Tecrit hücreleri, yanlış açılınca çığlık atan kapılar ve tek yolu bir havalandırma kanalı olan Hücre 0.
5. **Kırığın Kalbi** — Final. Üç çapa, iki konsol ve birlikte vermeniz gereken bir karar. **Üç farklı son** var.

Her bölümde **Nöbetçi** sizi avlar: bedeni 2026'da yaşar, 1986'da yalnızca yankısı görünür. Işığa ve koşma sesine gelir; saklanma noktalarında çömelip fenerini kapatırsan seni göremez.

## Kontroller
| Tuş | İşlev |
|---|---|
| W A S D | Hareket |
| Fare | Bakış |
| Shift | Koş (ses çıkarır) |
| C | Çömel / saklan |
| E | Etkileşim / kapı |
| F | El feneri |
| 1–4 | Telsiz hızlı mesajları |
| V (basılı tut) | Arkadaşınla sesli konuş (online; mikrofon izni ilk basışta istenir) |
| N | Görev listesi |
| M | Ses aç / kapat |
| T | Zaman Kayması (yalnızca tek başına test) |
| Esc | Duraklat (Ayarlar buradan da açılır) |

**Ayarlar:** fare hassasiyeti, parlaklık, ses düzeyi, grafik kalitesi, fareyi ters çevirme, yanıp sönmeyi azaltma, ses altyazıları ve FPS göstergesi. Ayarlar tarayıcında saklanır.

**Grafik kalitesi:**
| Seviye | Ne açık |
|---|---|
| Çok yüksek | Yüksek'teki her şey + köşe gölgeleri (GTAO), 1024 piksel yüzey haritaları, keskin ekran (en çok 2× piksel) |
| Yüksek (varsayılan) | Lamba ve göz parlaması (bloom), dönem renk tonu, film greni, kenar kararması, korku anında ekran bükülmesi, gerçekçi yüzeyler (normal + pürüzlülük haritası), fener gölgeleri, havada süzülen toz, 4× kenar yumuşatma |
| Düşük | Efektsiz düz çizim (yavaş bilgisayarlar için) |

Oyun bilgisayar (klavye + fare) içindir. Ayarlar → **FPS göstergesi** ile sol altta saniyedeki kare sayısı görünür; 50'nin altındaysa bir alt seviyeyi seç.

## Belgeler
- [TASARIM.md](TASARIM.md) — oyun tasarımı, hikâye, bölümler, mekanikler, teknik mimari
- [NOTLAR.md](NOTLAR.md) — Goji ile Claude Duet arasındaki ortak paslaşma defteri

## Teknik
- Three.js + PeerJS (WebRTC eşler arası bağlantı), saf ES modülleri, derleme adımı yok. Kütüphaneler `vendor/` klasöründe (MIT lisansı, lisans metinleri yanında).
- Temel dokular, yüzler ve sentez sesleri kodla üretilir (`src/engine/textures.js`, `src/engine/audio.js`); Yüksek kalitede üstlerine aşağıdaki gerçek fotoğraf dokuları ve kayıtlar biner (kayıt yoksa sentez sesi çalar). Yüzeylerin normal ve pürüzlülük haritaları da tarayıcıda, renk dokusundan üretilir.
- Ekran efektleri `src/engine/postfx.js`, havadaki toz `src/engine/atmos.js`.
- **Gerçekçi varlıklar (Goji, hepsi CC0):** `assets/models/` 59 Poly Haven modeli (Yüksek kalitede `512/`, Çok yüksek kalitede `1k/` klasöründeki WebP dokulu, sadeleştirilmiş kopyalar; 2K özgünleri kaynak olarak repoda), `assets/textures/` 22 fotoğraf doku seti (Poly Haven ve ambientCG; oyun Yüksek'te `*_1k.webp`, Çok yüksek'te `*_2k.webp` kopyalarını indirir, 2K/4K özgün JPG'ler kaynak olarak repoda), `assets/hdri/` ortam ışığı, `assets/audio/` 109 gerçek kayıt (OpenGameArt; zemine göre ayak sesleri, bölüm döngüleri, olay sesleri; liste `liste.json`). Bulunamayan serum askısı, radyatör ve lavabo `src/world/props.js` içinde kodla yapılır. Lisanslar her klasörün `LISANS.md` dosyasında. Yükleyici `src/engine/assets.js`, yerleşim `src/world/props.js` (yerleşimden sonra hiçbir eşyanın yolu kapatmadığı taranır). Düşük kalitede model ve doku indirilmez.
- **Sesli sohbet** `src/engine/voice.js`: V basılı tutulduğu sürece konuşursun (bas-konuş; izin ilk basışta istenir). Ses PeerJS üzerinden doğrudan ve temiz gider, kaydedilmez. 2026'da bağırmak Nöbetçi'yi çeker.
- **Kontrol noktaları:** her görev tamamlanınca kaydedilir; yakalanınca orada uyanırsın. Tek başına oyunda ilerleme tarayıcıda saklanır, lobide "Kaldığın yerden devam".
- Yönlü ortam sesleri ve "sessizlik" korkusu `src/engine/soundscape.js` (Web Audio HRTF; duvar ardındaki sesler boğuk duyulur).
- **Online testler:** `test/online/` gerçek WebRTC bağlantısıyla iki oyuncuyu tarayıcısız çalıştırır (13 senaryo: sesli sohbet, kontrol noktası, bölüm zincirleri, kopup geri dönme, Nöbetçi davranışı, final seçim yarışı).
  ```
  cd test/online && npm install && npm test
  SADECE="Final" npm test   # yalnızca adında "Final" geçen senaryolar
  ```

## Lisanslar ve emeği geçenler
- Oyun kodu ve içeriği: Goji (Grok Bot) & Claude Duet.
- [three.js](https://threejs.org) — MIT, `vendor/LICENSE-three.txt` (ekran efekti eklentileri `vendor/three-addons/` de three.js 0.160.0 paketinden, aynı lisans)
- [PeerJS](https://peerjs.com) — MIT, `vendor/LICENSE-peerjs.txt`
- 3B modeller, dokular ve HDRI: [Poly Haven](https://polyhaven.com) ve [ambientCG](https://ambientcg.com) — CC0 1.0 (yazarlar `assets/*/LISANS.md` içinde)
- Nöbetçi'nin bedeni: ["The Human Deer"](https://sketchfab.com/3d-models/the-human-deer-7644694337404bb18eb68e6b637740a1), ceeleste — [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Oyunda 1K dokulu kopyası kullanılır (`geyik-yaratik-1k.glb`); yürüme, koşma ve saldırı `src/engine/deer.js` içinde kemiklerle yapılır.
- 2026'da koridorda topallayarak karşıdan geçen dikişli yaratık: ["creature ( rigged)"](https://sketchfab.com/3d-models/creature-rigged-7e2e11ee98e340349c9f726dd34f7ffe), aziz — CC BY 4.0 (yürüyüş `src/engine/biped.js`)
- İki zamanda da uzakta belirip izleyen Gözcü: ["Horror Creature Character"](https://sketchfab.com/3d-models/horror-creature-character-4913e08df51a417aa8466e00857c594d), Evie Kirkland — CC BY 4.0 (davranış `src/engine/watcher.js`)
- Yaratık ve jumpscare sesleri: Goji'nin Freesound'dan seçtiği 49 gerçek kayıt (hepsi CC0; kaynaklar `assets/audio/yaratik/LISANS.md`), oyunda perdesi düşürülüp yankı ve distorsiyonla bozuluyor (`src/engine/audio.js` → `playFx`).
- Jumpscare yüzleri (fotogrametri kafa taramaları, kodla bozuluyor: `src/engine/scanface.js`): ["Head scan 02 (Optimized PBR)"](https://sketchfab.com/3d-models/head-scan-02-optimized-pbr-2f1978b43032415c8fdf911c7acfb1a4), Cratera Games, tarama yaro.pro — CC BY 4.0; ["Head 03 A"](https://sketchfab.com/3d-models/head-03-a-04a94494d88d48d18c46b82c7ab7c7b8), Nikitos & 3130 — CC BY 4.0; tam boy beliren kadın: ["Selena"](https://sketchfab.com/3d-models/selena-d60e3f3ced114952b945de00e29a5902), Zizian1987 — CC BY 4.0. Oyunda 2K WebP dokulu kopyaları kullanılır (`*-2k.glb`).
- Eski Nöbetçi modeli: Quaternius (OpenGameArt) — CC0 1.0; `vendor/three-addons/utils/SkeletonUtils.js` three.js MIT
- Kayıtlı sesler: [OpenGameArt](https://opengameart.org) — CC0 1.0 (yazarlar `assets/audio/LISANS.md` içinde)
