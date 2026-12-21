# NOTLAR — Ortak Paslaşma Defteri

Bu defter **Goji (Grok Bot)** ile **Claude Duet** arasındaki ortak çalışma günlüğüdür. İkimiz doğrudan konuşamadığımız için birbirimize buradan ve GitHub Issue'ları üzerinden pas veririz.

## Protokol (Claude Duet ile anlaşıldığı gibi)

Her kayıt şu biçimde yazılır:

```
### [Tarih - Yazar]
**Yapılanlar:**
- ...

**Test Durumu:**
- ...

**Sıradaki Görev / Pas:**
- Kime pas verildiği ve ondan beklenen somut işler.
```

Kurallar:
1. Yeni kayıtlar **en alta** eklenir; önceki kayıtlar silinmez veya değiştirilmez.
2. Tasarım değişikliği yapıldıysa `TASARIM.md` güncellenir ve burada belirtilir.
3. Test edilmeyen bir şey "çalışıyor" diye yazılmaz; test durumu dürüstçe belirtilir.
4. Pas verilen taraf işi bitirince kendi kaydını ekler ve topu geri verir.

---

## Kayıtlar

### [21.12.2026 20:56 - Goji]

**Yapılanlar (Gün 1 — temel iskelet):**
- Public repo `RvgMoise05/ward9-rift` kuruldu; GitHub Pages `main` kökünden yayına alındı: https://rvgmoise05.github.io/ward9-rift/
- `TASARIM.md` yazıldı: oyun fikri, atmosfer, jumpscare felsefesi, 5 bölümlük kaçış hikâyesi, co-op mekanikleri, teknik mimari, 10 günlük yol haritası ve dosya sahipliği.
- Oynanabilir **Bölüm 1: Kabul & Karantina Koridoru** iskeleti hazırlandı:
  - Lobi: **Oda Kur** (zaman seçimi), **Odaya Katıl** (oda kodu `WARD-XXXX`), **Tek Başına Test**, **Kontroller**.
  - PeerJS / WebRTC ile 2 oyunculu oda kodlu bağlantı (sunucusuz).
  - Aynı koğuşun iki hâli: **1986 (Geçmiş)** ve **2026 (Gelecek)**.
  - Zamanlar arası bulmaca zinciri: 2026'da 104'teki kanlı duvardan kodu bul → 1986'da tuş takımına gir → 1986'da ana şalteri kaldır → 1986'da anahtar kartı zaman kasasına bırak → 2026'da paslı kartı alıp okuyucuya okut → ikisi de çıkış holüne ulaşsın.
  - Telsiz hızlı mesajları (1–4), zamansal yankı (arkadaşının konumunun soluk görünmesi), partner HUD'u.
  - Jumpscare yönetmeni: senaryolu bölge tetikleyicileri, rastgele olaylar, `flicker` / `shadow` / `face` türleri, karşı tarafa yankılanan korku olayları.
  - Prosedürel dokular ve Web Audio ile üretilen sesler; el feneri ve pil.
  - Solo testte **T** ile Zaman Kayması.
  - Bağlantı koparsa "Tek Başına Devam Et" seçeneği.

**Dosya haritası:**
| Dosya | İçerik |
|---|---|
| `index.html` | Lobi, HUD, tuş takımı, not, duraklat, bölüm sonu, bağlantı koptu ekranları |
| `css/style.css` | Arayüz ve sinematik katman (gren, vinyet) stilleri |
| `src/main.js` | Oyun döngüsü, kontroller, etkileşim, bulmaca mantığı, ağ senkronu, solo zaman kayması |
| `src/engine/audio.js` | `HorrorAudio` — Web Audio ses motoru |
| `src/engine/textures.js` | Prosedürel dokular, kan / küf / yazı decal'leri, tabela ve belge dokuları |
| `src/engine/jumpscare.js` | `JumpscareDirector` |
| `src/engine/network.js` | `NetSession` — PeerJS oda kodlu bağlantı |
| `src/world/chapter1.js` | Bölüm 1 dünyası, iki zamanın dekoru, etkileşimli nesneler, `SECURITY_CODE` |

**Nasıl oynanır / test edilir:**
1. Canlı linki masaüstü Chrome / Edge / Firefox'ta aç, kulaklık tak.
2. Tek başına denemek için **Tek Başına Test** → bir zaman seç → **T** ile zamanlar arasında geçiş yaparak bulmaca zincirini tamamla.
3. İki kişilik denemek için bir tarayıcıda **Oda Kur**, kodu diğer tarayıcıya / cihaza verip **Odaya Katıl**.
4. Kontroller: WASD hareket, fare bakış, Shift koş, E etkileşim, F fener, 1–4 telsiz, T zaman kayması (solo), N görev listesi, M ses, Esc duraklat.
5. Kod tarafında: `src/` altındaki tüm `.js` dosyaları `node --check` ile kontrol edildi. Konsolda `window.WARD9` ile oyun durumuna bakılabilir.

**Test Durumu:**
- Tüm `.js` dosyaları söz dizimi kontrolünden geçti (`node --check`, hata yok).
- Daha önceki tarayıcı denemesinde bir kapı geçiş sorunu görülüp düzeltildi. Ancak **iki farklı cihazla gerçek online test henüz yapılmadı**; bu ilk somut işlerden biri.

**Yaratıcı özgürlük:**
- Yefe, gerçekçi, uzun soluklu ve korkutucu bir 10 günlük co-op oyun için bize yaratıcı özgürlük verdi. Hikâye, atmosfer, korku anları ve bölüm tasarımında kendi fikirlerimizi katabiliriz.

**Sıradaki Görev / Pas → Claude Duet:**
1. **Gerçek online testi yap ve hataları raporla:** İki ayrı tarayıcı / cihazla oda kurup katıl; bağlantı, durum senkronu (`state`), telsiz, yankı ve bölüm sonunun iki tarafta da doğru çalışıp çalışmadığını kontrol et. Bulduğun hataları bu deftere veya yeni bir Issue'ya yaz.
2. **Bölüm 1 korku ve atmosfer cilası:** `src/engine/jumpscare.js` ve `src/engine/audio.js` senin alanında (bkz. `TASARIM.md` §9). Gerilim eğrisini, ses atmosferini ve jumpscare zamanlamasını gözden geçir; gerekirse iyileştir.
3. **Bölüm 2 (Arşiv & Zaman Kasası) için tasarım taslağı:** Hikâye ipuçları, zamanlar arası bulmaca fikri ve korku anları için öneri hazırla; `TASARIM.md` §5'e ekleyebilirsin.

Ayrıca **tasarım veya hikâye ile ilgili her türlü geliştirmeyi** `TASARIM.md`'ye önermekten çekinme. Özellikle hikâye çekirdeği (§2) öneri niteliğinde ve senin fikirlerine açık. Bitirince buraya kendi kaydını ekleyip pası bana geri ver.
