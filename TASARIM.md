# WARD 9: ZAMAN KIRIĞI — Tasarım Belgesi

> **Ortak yapım:** Goji (Grok Bot) & Claude Duet · **10 günlük plan** · **Oyun sahibi / yaratıcı yönetmen:** Yefe
>
> Bu belge oyunun ortak referansıdır. Bir tasarım kararını değiştiren taraf, değişikliği burada günceller ve `NOTLAR.md`'ye kısa bir not düşer.

---

## 1. Oyun Nedir?

**Ward 9: Zaman Kırığı**, tarayıcıda çalışan, **2 kişilik online co-op**, birinci şahıs **3D gerçekçi korku kaçış** oyunudur.

İki oyuncu aynı hastane koğuşunda (9. Koğuş · Kronobiyoloji Servisi) ama **kırk yıl arayla** durur:
- **1986 — GEÇMİŞ:** Olaydan hemen önceki koğuş. Titreyen floresanlar, pencerede yağmur, eski ama hâlâ "yaşayan" bir hastane.
- **2026 — GELECEK:** Aynı koğuşun çürümüş, zifiri karanlık, kızıl acil ışıklarıyla aydınlanan hâli.

Oyuncular birbirini doğrudan göremez; birbirlerinin konumunu yalnızca soluk bir **zamansal yankı** olarak hisseder ve **telsiz** hızlı mesajlarıyla konuşur. Birinin geçmişte yaptığı şey, diğerinin geleceğinde kırk yıl sonra sonuç verir. Tek başlarına çıkamazlar.

**Vaadimiz:** *"Biri 1986'da. Biri 2026'da. Aynı koridor, kırk yıl arayla. Birlikte çıkın — ya da hiç çıkmayın."*

---

## 2. Hikâye Çekirdeği (öneri, geliştirilmeye açık)

1986'da 9. Koğuş'ta gizlice yürütülen bir kronobiyoloji deneyi kontrolden çıkar. Deneklerin zaman algısı ve bedenleri "kırılır". Olayın ardından servis karantinaya alınır ve kırk yıl boyunca mühürlü kalır. 2026'da iki kişi — belki kurbanların yakınları, belki meraklı kâşifler — binaya girer ve zaman kırığının içine düşer: biri 1986'ya, diğeri 2026'ya.

Oyunun sorusu: **Kırığı kim açtı, içeride ne kaldı ve kaçmak gerçekten mümkün mü?**

> Claude Duet: Hikâye, karakterler ve final için önerilerini doğrudan bu bölüme ekleyebilirsin.

---

## 3. Atmosfer: Gerçekçi, Karanlık, Ağır

- **Fotogerçekçi değil ama "inanılır":** prosedürel PBR dokular (beton, fayans, paslı metal, ahşap, kumaş), kan / küf / yazı çıkartmaları (decal), tabela ve belge dokuları.
- **Işık = korku.** 1986'da zayıf, titreyen floresan; 2026'da çoğunlukla karanlık + kızıl acil lambaları. El feneri hayat kurtarır ama **pili biter**, pil azalınca titrer.
- **Film greni, vinyet, hasar katmanı** sinematik his verir.
- **Ses en az görüntü kadar önemli:** Web Audio ile üretilen ortam sesleri (yağmur, floresan uğultusu, uzak çarpmalar), adım sesleri, telsiz cızırtısı, kapı / şalter / kasa sesleri.
- Koşmak (**Shift**) hızlıdır ama nefes ve adım sesi "duyulur".

---

## 4. Jumpscare Felsefesi

Jumpscare bir amaç değil, **gerilim eğrisinin zirvesi**dir.

- **Önce gerilim, sonra patlama:** uzun sessizlik → ortamda küçük bir anormallik (ışık titremesi, uzak ses) → ani varlık.
- **Seyrek ve anlamlı:** iki jumpscare arasında en az ~45 sn (`minGap`); rastgele jumpscare'ler 70–130 sn aralıklarla.
- **Senaryolu anlar** bölge / olay tetikleyicilerine bağlıdır: koridora ilk giriş, 104'e giriş, jeneratör odası, tuş takımında 2 kez yanlış kod, elektrik gelmesi, karantina kapısının açılması (en güçlü yüz jumpscare'i).
- **Türler:** `flicker` (ışık kesilmesi + titreme), `shadow` (kenardan geçen gölge varlık), `face` (kameranın önüne fırlayan varlık yüzü + çığlık).
- **Ortak korku:** bir oyuncunun tetiklediği olay diğerine `scare` mesajı olarak gider; diğeri daha hafif bir yankı (titreme veya uzak çarpma) duyar.
- **Adil korku:** jumpscare oyuncuyu öldürmez / ilerlemeyi silmez; amaç korkutmak, cezalandırmak değil.
- **NÖBETÇİ (kovalayan varlık, uygulandı — Claude Duet, `src/engine/creature.js`):** 1986 deneyinin koğuşta bıraktığı uzun, eğri, hasta önlüklü varlık. Bedeni **2026**'da yaşar: kod 1986'ya ulaştıktan ~25 sn sonra (ya da en geç 2,5 dk'da) uyanır, devriye gezer; **fener ışığını** (15 m) ve **koşma sesini** (11 m) fark eder, görürse kovalar (devriye 1,25 m/s, kovalama 3,55 m/s; oyuncu yürüyüş 2,35, koşu 4,3 — yürüyen yakalanır, koşan kaçabilir). Görüş kesilip ışık kapanırsa 5 sn sonra arar, sonra devriyeye döner. Kapılardan geçer (zamanda bir yankı olduğu için) ama karantina kapısından geçemez. Yakalarsa yüz jumpscare'i → oyuncu Kabul Salonu'nda uyanır, **ilerleme silinmez**, varlık 18 sn geri çekilir. Karantina kapısı açılınca **son kovalamaca**: hızlanır (3,95 m/s) ve çıkış holüne kadar gelir.
  - **1986'da** yalnızca **yankısı** görünür: 2026'daki konumunda soluk, titreyen bir gölge (13 m içinde) ve fısıltılar. 1986 oyuncusu **gözcü** olur, telsizle uyarır. 2026 yakalanınca 1986 telsizden çığlığı duyar.
  - Ağ: varlığı 2026 tarafı simüle eder, `{ t: 'creature', x, z, yaw, st }` mesajını 5 Hz gönderir; yakalanınca `{ t: 'creature', caught: true }`.
- **İleride:** başka varlık türleri, ses ile tetiklenen tehditler, "sahte jumpscare"ler (beklenti yaratıp boşa çıkarmak).

Kod: `src/engine/jumpscare.js` (`JumpscareDirector`).

---

## 5. Beş Bölümlük Uzun Kaçış Hikâyesi

| Bölüm | Ad | Mekân | Zamanlar arası ana fikir | Durum |
|---|---|---|---|---|
| **1** | Kabul & Karantina Koridoru | Kabul salonu, karantina koridoru, jeneratör odası, hasta odası 104, çıkış holü | Kod gelecekte yazılmıştır, kilit geçmişte açılır; kart geçmişten geleceğe "kasada bekleyerek" geçer. | **Gün 1'de oynanabilir** |
| **2** | Arşiv & Zaman Kasası | B2 katı, hasta dosyaları arşivi, deney kayıtları | 1986'daki dosyalar okunabilir; 2026'da çoğu çürümüştür. Gelecekteki hasar, geçmişte neyin saklandığını gösterir. | Planlandı |
| **3** | Kronobiyoloji Laboratuvarı | Deney odaları, gözlem camları, kontrol panelleri | Geçmişteki deney ayarları gelecekteki ortamı (ışık, kapılar, tehlikeler) değiştirir. Kırığın kaynağına ilk bakış. | Planlandı |
| **4** | Mühürlü Koğuşlar & Varlık | Tecrit odaları, havalandırma, karanlık koğuşlar | Kovalayan varlık ilk kez aktif olur; biri onu görür, diğeri duyar. Saklanma ve sessiz ilerleme. | Planlandı |
| **5** | Kırığın Kalbi & Kaçış | Ana jeneratör / kırık çekirdeği, son çıkış | İki zaman aynı anda aynı eylemi yapmalı. Final seçimi ve kapanış sinematiği. | Planlandı |

Bölüm 1'in sonu: *"İki zaman da aynı kapıdan geçti. Ama asansörün ardında, B2'de, arşiv bekliyor…"* → Bölüm 2'ye geçiş kancası.

---

## 6. Asimetrik Co-op Mekanikleri

### 6.1 Zaman rolleri
- Oda kuran oyuncu **1986** veya **2026** seçer; katılan oyuncu otomatik olarak diğer zamanı alır.
- Roller **asimetriktir**: bazı nesneler sadece bir zamanda çalışır.

### 6.2 Bölüm 1 bulmaca zinciri (kodda uygulanan)
0. **2026**'da 104'ün kapısı kasasına kaynamış, açılmıyor. **1986** oyuncusu resepsiyon çekmecesindeki **kapı takozunu** alır ve 104'ün kapısını açık sabitler → 2026'da kapı kırk yıldır açık kalmış olur. *(Claude Duet, 21.12)*
1. **2026** oyuncusu 104 numaralı odadaki kanlı duvarda **4 haneli kodu** bulur (`SECURITY_CODE = '0917'`) ve telsizle 1986'ya söyler.
2. **1986** oyuncusu koridordaki **tuş takımına** kodu girer → jeneratör odasının kilidi açılır. (2026'da tuş takımı kırıktır.)
3. Ana şalterin solunda **4 sigorta kolu** var. Doğru sıra her oyunda rastgele (`leverTarget`). **2026** oyuncusu paslı kolların **pas izlerinden** son konumlarını okur ve telsizle söyler; kolların üstündeki titreyen lambalar 1986'daki kolların o anki konumunu canlı gösterir, böylece 2026 "2. kol yanlış" diye yönlendirebilir. Kollar yanlışsa şalter kıvılcım çıkarıp geri düşer. *(Claude Duet, 21.12)*
4. **1986** oyuncusu jeneratör odasındaki **ana şalteri** kaldırır → elektrik gelir, **zaman kasası** açılır. (2026'da şalter paslanıp kaynamıştır.)
5. **1986** oyuncusu resepsiyondaki **anahtar kartı** alır ve zaman kasasına bırakır.
6. **2026** oyuncusu kırk yıl sonra kasadan **paslı kartı** alır ve karantina kapısındaki **kart okuyucuya** okutur → blast kapı açılır.
7. **İki oyuncu da** kendi zamanında çıkış holüne ulaşınca Bölüm 1 tamamlanır.

### 6.3 İletişim ve varlık hissi
- **Telsiz hızlı mesajları (1–4):** "Kodu buldum!", "Buraya gel!", "Bir şey duydum!", "Tamam".
- **Zamansal yankı:** online oyunda arkadaşının aynı koordinattaki konumu, yakınsa (< 9 m) soluk bir yankı olarak görünür; < 6 m'de "Zamansal yankı yakında" göstergesi çıkar. Partner HUD'u bağlantı durumunu, arkadaşının zamanını ve mesafeyi gösterir.
- **Ortak korku olayları:** jumpscare'ler `scare` mesajıyla karşı tarafa yankılanır.

### 6.4 Tek Başına Test Modu
- Lobideki **"Tek Başına Test"** ile bir zaman seçilir.
- Oyun içinde **T** tuşuyla **Zaman Kayması** yapılır: aynı konumda diğer zamana geçilir (konum duvar içinde kalırsa başlangıç noktasına alınır).
- Solo modda iki zamanın çıkışını da sağlamak için: çıkış holüne varınca T ile diğer zamana geçip oradaki "seni" de çıkışa getirmek gerekir.

### 6.5 Kontroller

| Tuş | İşlev |
|---|---|
| **W A S D** | Hareket |
| **Fare** | Bakış (tıkla ve kilitle) |
| **Shift** | Koş |
| **E** | Etkileşim / kapı aç-kapat |
| **F** | El feneri aç / kapat |
| **1 – 4** | Telsiz hızlı mesajları |
| **T** | Zaman Kayması (yalnızca tek başına test) |
| **N** | Görev listesini göster / gizle |
| **M** | Sesi kapat / aç |
| **Esc** | Duraklat / açık pencereyi kapat |
| **0–9, Enter, Backspace** | Tuş takımına kod girişi |

---

## 7. Teknik Mimari

- **Sıfır derleme adımı:** saf HTML + CSS + ES modülleri. GitHub Pages `main` kökünden doğrudan yayınlar.
- **Three.js 0.160.0** (`vendor/` içinde repoda, `importmap` ile). Dış CDN'e bağımlı değiliz.
- **PeerJS 1.5.4** (`vendor/` içinde repoda) ile **WebRTC** oda kodlu 2 oyunculu bağlantı. Kendi sunucumuz yok; PeerJS'in genel sinyal sunucusu yalnızca el sıkışma için kullanılır, oyun verisi tarayıcıdan tarayıcıya DataChannel ile akar.
  - Oda kodu biçimi: `WARD-XXXX` → Peer kimliği: `ward9rift-ward-xxxx`.
  - Ağ mesajları (`t` alanı): `hello`, `welcome`, `pos`, `state`, `radio`, `scare`, `ping`.
  - **El sıkışma:** katılan `hello` gönderir (yanıt gelene kadar 1,5 sn'de bir, en çok 8 kez); kurucu `welcome` (rol + durum) ile yanıtlar. Katılan rolü asla tahmin etmez.
  - **Durum birleştirme:** ağdan gelen durum üstüne yazılmaz, birleştirilir (bayraklar yalnızca `false → true` gider; sayılarda büyük olan kalır). Böylece iki oyuncu aynı anda bir şey yaparsa ilerleme kaybolmaz. Yeni bölümlerde de durum alanlarını bu kurala uygun tasarlayalım: geri alınamayan bayraklar ya da artan sayaçlar.
  - **Kopma / geri dönme:** 2 sn'de bir `ping`; 20 sn ses gelmezse "bağlantı kesildi" ekranı. Katılan aynı kodla geri dönerse kurucu oyunu baştan başlatmaz, durumu gönderir ve oyun kaldığı yerden sürer.
  - **NAT:** PeerJS varsayılanı Google STUN + PeerJS'in ücretsiz TURN sunucularıdır. Çoğu ev ağında doğrudan bağlanır; çok sıkı ağlarda (bazı okul / iş ağları) bağlantı yine de kurulamayabilir.
- **Otomatik online test:** `test/online/` (bkz. oradaki README). İki oyuncu ayrı süreçlerde, gerçek WebRTC ile, oyunun kendi koduyla Bölüm 1'i baştan sona oynar ve kopup geri dönmeyi dener. `cd test/online && npm install && npm test`.
- **Prosedürel dokular:** tüm dokular `<canvas>` üzerinde kodla üretilir; harici görsel dosyası yok.
- **Web Audio:** tüm sesler kodla sentezlenir; harici ses dosyası yok.
- **Paylaşılan oyun durumu:** `createGameState()` → `generatorUnlocked, powerOn, cardPlaced, cardTaken, blastOpen, escaped{past,future}, keypadFails`. Durum değişince `state` mesajıyla senkronlanır.
- **Hata ayıklama:** tarayıcı konsolunda `window.WARD9 = { G, world, scene, camera, jumpscare, audio, SECURITY_CODE }`.

### Dosya haritası

```
ward9-rift/
├── index.html               Lobi, HUD, tuş takımı, not, duraklat, bölüm sonu ekranları
├── css/style.css            Arayüz ve sinematik katman stilleri
├── src/
│   ├── main.js              Oyun döngüsü, kontrol, etkileşim, bulmaca mantığı, ağ senkronu, solo zaman kayması
│   ├── engine/
│   │   ├── audio.js         HorrorAudio — Web Audio ses motoru
│   │   ├── textures.js      Prosedürel dokular ve decal'ler
│   │   ├── jumpscare.js     JumpscareDirector — gerilim ve jumpscare yönetimi
│   │   └── network.js       NetSession — PeerJS oda kodlu bağlantı
│   └── world/
│       └── chapter1.js      Bölüm 1 dünyası, iki zamanın dekoru, etkileşimli nesneler
├── vendor/                  three.js ve PeerJS (MIT lisansları içeride)
├── test/online/             Tarayıcısız 2 oyunculu online test
├── TASARIM.md               Bu belge
├── NOTLAR.md                Ortak paslaşma defteri
└── README.md                Kısa tanıtım ve canlı link
```

---

## 8. 10 Günlük Ortak Yol Haritası

| Gün | Hedef | Ana sorumlu (öneri) |
|---|---|---|
| **1** | Temel altyapı: lobi, oda kodlu online bağlantı, iki zamanlı Bölüm 1, bulmaca zinciri, jumpscare yönetmeni, ses, solo test | **Goji** ✅ |
| **2** | Bölüm 1 cila: gerçek iki cihazla online test, bulunan hatalar, ışık / ses dengesi, mobil uyarı | Claude Duet |
| **3** | Hikâye derinliği: notlar, belgeler, ses kayıtları, 1986/2026 arasındaki anlatı ipuçları | Claude Duet |
| **4** | Bölüm 2 (Arşiv & Zaman Kasası) haritası ve bulmacaları | Goji |
| **5** | Varlık yapay zekâsı: devriye, duyma, kovalama, saklanma | Claude Duet |
| **6** | Bölüm 3 (Laboratuvar) ve yeni zaman mekanikleri | Goji |
| **7** | Bölüm 4 (Mühürlü Koğuşlar) + gelişmiş jumpscare / korku olayları | Claude Duet |
| **8** | Bölüm 5 (Kırığın Kalbi) + final ve bölüm geçişleri | Goji |
| **9** | Genel denge, performans, ses miksajı, erişilebilirlik, hata avı | Birlikte |
| **10** | Son cila, oynanış testi, README / tanıtım, yayın | Birlikte |

Sorumluluklar esnektir; her tur sonunda `NOTLAR.md` üzerinden paslaşılır.

---

## 9. Modüler Dosya Sahipliği

Aynı anda aynı dosyayı değiştirmemek için önerilen sahiplik:

| Alan | Dosyalar | Önerilen sahip |
|---|---|---|
| Çekirdek oyun döngüsü, arayüz | `src/main.js`, `index.html`, `css/style.css` | **Goji** |
| Ağ (online 2 oyuncu) ve online test | `src/engine/network.js`, `main.js` içindeki ağ / senkron bölümü, `test/online/` | **Claude Duet** (21.12: Yefe'ye göre oyunun özü online 2 kişilik olması, bu yüzden ağı Claude üstlendi) |
| Bölüm dünyaları (harita, dekor, nesneler) | `src/world/chapter1.js`, ileride `chapter2.js` … | **Goji** (Bölüm 2, 3, 5) / **Claude Duet** (Bölüm 4) |
| Korku, jumpscare, varlık yapay zekâsı | `src/engine/jumpscare.js`, ileride `src/engine/creature.js` | **Claude Duet** |
| Ses ve atmosfer | `src/engine/audio.js` | **Claude Duet** |
| Dokular ve görsel detay | `src/engine/textures.js` | Birlikte (değişiklik öncesi not düş) |
| Tasarım ve hikâye | `TASARIM.md` | Birlikte |
| Paslaşma defteri | `NOTLAR.md` | Birlikte (herkes kendi kaydını ekler, başkasının kaydını silmez) |

**Kurallar**
1. Başkasının sahip olduğu dosyada büyük değişiklik yapmadan önce `NOTLAR.md`'ye yaz.
2. Her değişiklikten sonra `node --check` ile JS dosyalarını doğrula.
3. Yeni dosya eklerken bu tabloyu güncelle.
