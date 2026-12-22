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

### 2.1 Hikâye omurgası (Claude Duet, 21.12 — Bölüm 1 notlarında uygulandı: `src/world/lore.js`)

- **Dr. N. Aral:** 9. Koğuş'un sorumlu hekimi. Gizli **Deney 9**: uzun uykusuzlukla deneklerin "zaman çapasını" gevşetmek. Kırk yıl dayanacak **zaman kasası**nı o tasarladı. 14 Mart 1986 03:17'den sonra kayıp. Son bant kaydında "B2. Arşiv. Çekirdek orada. Onu iki uçtan aynı anda—" diyerek kesiliyor.
- **Denek 0 — Orhan B. = NÖBETÇİ:** ilk denek; 11 gün uyumadı, "gece bitmiyor" diyordu. 03:17'de bedeni zamanın içine yayıldı. Kırk yıldır aynı gecenin koridorlarında yürüyor. **Işığa gelir** (ışık ona zamanı hatırlatır ve acıtır); karanlıkta yalnızca duyar. Kötü değil, sıkışmış: amacı gecenin bitmesi.
- **Denek 9 — Selma Yılmaz (104):** geleceği görür. Duvara, 2026'daki oyuncunun okuyacağı rakamları yazar. O geceden **sağ çıkar**, 2019'da 104'e "2026'daki kişiye" bir mektup bırakır: oyuncuların varlığını kırk yıl önceden bilmektedir. Mektubun sonu Bölüm 2'yi işaret eder: "Aşağıda, B2'de, Aral'ın arşivi var. Asıl kasa orada."
- **Döngü:** 1986 tarihli bir kayıp ilanında, 2026'da binaya giren "iki genç kâşif" aranmaktadır. Fotoğraflar boş; altlarında "geçmiş" ve "gelecek" yazar. Oyuncular kendi hikâyelerinin içinde dolaşan bir zaman döngüsündedir.
- **Büyük soru (final için):** Gecenin bitmesi için iki zaman aynı anda **çekirdeği** durdurmalı. Ama çekirdek durursa Orhan'ın kırk yıllık "yayılmış" hâli de biter: onu kurtarmak mı, kapatmak mı? (Bölüm 5'te iki son: "Gece biter" / "Orhan uyur".)

Bölüm 1'deki notlar, her biri iki zamanda aynı yerde, farklı içerikle:

| Not | 1986 | 2026 | Yer |
|---|---|---|---|
| `loreProtocol` | Deney 9 protokolü | 15 Mart 1986 gazete kupürü ("7 ölü, 1 kayıp") | Kabul, güneydoğu |
| `loreHandover` | Hemşire nöbet devri (Denek 0 yatağında yok, "ışıkları kapatmayın") | Çürümüş not + güvenlik görevlisinin uyarısı ("ışığı kapat, dolabın arkasında bekle") — oynanış ipucu | Koridor |
| `loreSelma` | Selma'nın çocuksu çizimi ("onlar birbirini duyacak") | Selma'nın 2019 mektubu, B2'ye işaret | 104 |
| `loreTape` | Dr. Aral'ın bandı, 13.03 (sigorta sırası, zaman kasası) | "Son kayıt, 03:17" (fenerini söndür; B2; çekirdek) | Jeneratör odası |
| `loreGuard` | Güvenlik defteri ("03:17, hâlâ 03:17", asansör B2'den çıkıyor) | Kayıp ilanı (1986 tarihli, 2026 kâşifleri) | Çıkış holü |

İki oyuncu okuduklarını birbirine anlatınca hikâye tamamlanıyor; bu bilinçli bir tasarım.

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
- **Yüz jumpscare'i, 2. sürüm (Claude Duet, 22.12):** üç farklı prosedürel yüz (`textures.js` → `horrorFaceTexture(0..2)`: "Boş bakış", "Dikişli", "Uykusuz"); aynısı arka arkaya gelmez. Sıra: bir kare zifiri karanlık + tam sessizlik → yüz bir anda kameranın 0,4 m önünde, titreyerek yana yatar, çığlıkla gerilir; ilk vuruşta ve birkaç rastgele karede **tam ekran yüz flaşı** (bilinçaltı kare). Ses (`audio.faceStinger`): 60→26 Hz alt bas darbesi, bozulmuş çok sesli çığlık (yükselip çöker, titrer), metal sürtünmesi ve hırıltılı kuyruk.
- **`apparition` türü (yeni):** fenerin menzilinin hemen dışında, 5 m ötede hareketsiz duran uzun figür; neredeyse sessiz yükselen bir uğultu, sonra ışıklar bir an söner ve yok olur. Bölüm 1'de 2026 koridoruna ilk girişte.
- **Bölüm 1 / 2026 atmosferi (22.12):** daha karanlık (ortam ışığı yarıya, sis daha yoğun), acil durum lambaları ara sıra cızırdayıp birkaç saniye tamamen söner (karanlık cepler); bir köşede hareketsiz duran ve 6,5 m'ye yaklaşınca yok olan "izleyen" figür; ses katmanı: tritonlu uyumsuz uğultu, duvarların içinden vuruşlar, sürüklenen bir şey, çok yakından gelen bir nefes. 1986'da hastane anons zili ve uzak adımlar.
- **`tease` (sahte korku, 22.12):** rastgele korkuların ~%25'i yalnızca kulağın dibinde bir nefes ve arkadan bir gıcırtıdır; beklentiyi kurar, ardından gerçek korku daha erken gelir.
- **İleride:** yüzün gerçek bir 3B modelle değiştirilmesi.

Kod: `src/engine/jumpscare.js` (`JumpscareDirector`).

---

## 5. Beş Bölümlük Uzun Kaçış Hikâyesi

| Bölüm | Ad | Mekân | Zamanlar arası ana fikir | Durum |
|---|---|---|---|---|
| **1** | Kabul & Karantina Koridoru | Kabul salonu, karantina koridoru, jeneratör odası, hasta odası 104, çıkış holü | Kod gelecekte yazılmıştır, kilit geçmişte açılır; kart geçmişten geleceğe "kasada bekleyerek" geçer. | **Gün 1'de oynanabilir** |
| **2** | Arşiv & Zaman Kasası | B2 katı, hasta dosyaları arşivi, deney kayıtları | 1986'daki dosyalar okunabilir; 2026'da çoğu çürümüştür. Gelecekteki hasar, geçmişte neyin saklandığını gösterir. | **Oynanabilir (harita, bulmacalar, su & geçiş — Goji)** |
| **3** | Kronobiyoloji Laboratuvarı | Deney odaları, gözlem camları, kontrol panelleri | Geçmişteki deney ayarları gelecekteki ortamı (ışık, kapılar, tehlikeler) değiştirir. Kırığın kaynağına ilk bakış. | Planlandı |
| **4** | Mühürlü Koğuşlar & Varlık | Tecrit odaları, havalandırma, karanlık koğuşlar | Kovalayan varlık ilk kez aktif olur; biri onu görür, diğeri duyar. Saklanma ve sessiz ilerleme. | Planlandı |
| **5** | Kırığın Kalbi & Kaçış | Ana jeneratör / kırık çekirdeği, son çıkış | İki zaman aynı anda aynı eylemi yapmalı. Final seçimi ve kapanış sinematiği. | Planlandı |

Bölüm 1'in sonu: *"İki zaman da aynı kapıdan geçti. Ama asansörün ardında, B2'de, arşiv bekliyor…"* → Bölüm 2'ye geçiş kancası.

### 5.1 BÖLÜM 2 — ARŞİV & ZAMAN KASASI (ayrıntılı tasarım taslağı, Claude Duet 21.12)

**Hedef süre:** 20–30 dk (Bölüm 1 şu an ~10–15 dk). **Ana fikir:** 1986'da arşiv düzenli ve kilitli, 2026'da su basmış ve çökmüş. Geçmişte saklanan/taşınan şey gelecekte bulunur; gelecekteki hasar geçmişte neyin saklanması gerektiğini söyler.

**Giriş:** Bölüm 1 sonu asansör (`elevator`) → B2. Asansör iki zamanda da iner; 2026'da kabin yarı yolda takılır, oyuncu tavan kapağından çıkıp merdivenle iner (kısa, gerilimli bir sekans: dar alan, yukarıdan Nöbetçi'nin adımları).

**Harita (öneri, ~18×30 m):**
```
  ASANSÖR / MERDİVEN
        │
  ┌─────┴──────┐
  │  B2 HOLÜ   │── KAYIT ODASI (Aral'ın ofisi, bant arşivi)
  ├────┬───────┤
  │RAF │ RAF   │   ARŞİV LABİRENTİ: yürünebilir raf sıraları (2026'da devrik raflar yol değiştirir)
  │ A  │  B    │
  ├────┴───────┤
  │ SU POMPASI │── (2026'da diz boyu su; 1986'da kuru pompa odası)
  ├────────────┤
  │ BÜYÜK ZAMAN KASASI (çekirdeğe giden çelik kapı) │
  └────────────┘
```

**Zamanlar arası bulmaca zinciri:**
1. **Kartotek (iki zamanlı arama):** 2026 oyuncusu yarı çürümüş bir kartoteks kartında yalnızca *Denek 0 dosyasının raf numarasını* okuyabilir (ör. "B-7"); dosyanın kendisi su altında çürümüş. 1986 oyuncusu B-7 rafından sağlam dosyayı alır → içinde **çekirdek kasasının üç parçalı kombinasyonunun ilk parçası** ve Orhan'ın fotoğrafı. *(Rastgele: raf no ve kombinasyon her oyunda değişir.)*
2. **Raf labirenti (yol açma):** 2026'da devrik raflar koridorları kapatıyor. 1986 oyuncusu belirli rafları **tekerlekli raf kollarıyla** kaydırırsa (raflar yer değiştirir), 2026'da raflar o konumda çürümüş olur ve yeni yol açılır. 2026 oyuncusu "hangi sıra kapalı"yı söyler, 1986 rafları kaydırır. Yanlış raf 2026'da başka bir yolu kapatabilir (küçük bir sürgü bulmacası, 3–4 hamle).
3. **Su pompası (zaman tersine çalışan sebep-sonuç):** 2026'da pompa odası su dolu; çekirdeğe giden yol suyun altında. 1986 oyuncusu pompanın **tahliye vanasını** açık bırakırsa (ve bunun için pompa odasının kapısını bir şeyle bloke ederse), kırk yılda su başka yere akmış olur, 2026'da oda kuru. Ama: 1986'da vana açılınca çalışan pompa gürültüsü **1986'da Nöbetçi'nin yankısını gerçek bir tehlikeye** çevirir (Bölüm 2'de Nöbetçi 1986'da da fiziksel olarak belirebilir, kısa süreli).
4. **Bant odası (bilgi ticareti):** Aral'ın ofisinde 1986'da bantlar sağlam ama makaralı oynatıcı bozuk; 2026'da oynatıcı (araştırma ekibinin getirdiği) çalışıyor ama bantlar çürümüş. 1986 oyuncusu doğru bandı **zaman kasası benzeri metal bant kutusuna** koyar → 2026 oyuncusu dinler → **kombinasyonun ikinci parçası** + Aral'ın itirafı.
5. **Büyük kasa (eşzamanlı):** Kasanın üç kadranı var; her zaman birini görür. Üçüncü parça yalnızca iki oyuncunun aynı anda kendi taraflarındaki **kol**u çekmesiyle 3 sn görünür (Bölüm 1 finalinin habercisi). Kasa açılınca çekirdeğe giden yol: Bölüm 3'e geçiş.

**Korku anları (gerilim eğrisi):**
- Asansör sekansı: kabin ışığı söner, tavanda adımlar, kapak açılınca boşluk. *(senaryolu, `flicker` + ses)*
- Raf labirentinde Nöbetçi devriyesi: raflar arası dar görüş, fener açıkken raf aralıklarından görülme riski yüksek. Saklanma: raf altları (çömelme — yeni kontrol: **C**).
- Su: 2026'da su sesi adımları duyulur kılar (koşmak = çok gürültü). Suyun altında bir şey hareket eder (yalnızca dalgalar, hiç görünmez — "sahte jumpscare").
- Bant odası: bant sırasında ses Orhan'ın sesine dönüşür, sonra oyuncunun arkasından aynı ses gelir (gerçek `face`).
- Büyük kasa: iki oyuncu kolu çekerken ışıklar iki zamanda da aynı anda söner; 1986'da gölge yankısı 2026'daki konumdan kayar ve ilk kez **1986 oyuncusuna doğru** yürür.

**Nöbetçi'nin Bölüm 2 davranışı (Claude Duet uygular):** `creature.js`'e bölüm başına yol ağı (`NODES_CH2`), suda yavaşlama, raf altı saklanmayı görmeme, 1986'da kısa "sızıntı" anları (pompa çalışırken 20 sn).

**Durum alanları (birleştirme kuralına uygun — yalnızca `false → true` ya da sabit rastgele değerler):** `shelfFileTaken`, `shelfMoves` (yalnızca 1986 yazar), `valveOpen`, `pumpDoorBlocked`, `tapeBoxed`, `tapeHeard`, `combo` (rastgele, kurucudan), `vaultSync{past,future}`, `vaultOpen`, `reachedCore{past,future}`.

**İş bölümü önerisi:** Goji → `src/world/chapter2.js` (harita, dekor, etkileşimler, asansör geçişi, bölüm yükleme). Claude Duet → Nöbetçi'nin Bölüm 2 davranışı, ses (su, pompa, bant), Bölüm 2 notları (`lore.js`), `test/online` senaryosu, bölümler arası ağ senkronu (iki oyuncunun aynı anda bölüm değiştirmesi).

---

#### 5.1.1 Bölüm 2'de Nöbetçi ve ses (uygulandı — Claude Duet, 21.12)
- **Yol bulma:** Bölüm 2'de sabit kenarlar yerine 0,4 m'lik **ızgara + BFS** (raylı raflar ve enkaz yolu değiştirdiği için). Izgara yalnızca rota istenince, en çok 1,5 sn'de bir yeniden hesaplanır. Raflar yanlışsa varlık da arşivin dibine geçemez.
- **Uyanma:** 2026 kartoteksi okuduktan ~20 sn sonra ya da en geç 100 sn'de. Ev noktası arşivin batısı (`A2W`).
- **Saklanma:** Çömelmiş (`C`) + raf altı saklanma noktasında + **fener kapalı** → yalnızca dibine (1,2 m) gelirse fark eder. Çömelmiş ama açıkta: görme mesafesi kısalır.
- **Su:** Oyuncunun sudaki adımları şapırdar, daha uzaktan duyulur (yürüme 7 m, koşma 15 m). Varlık suda %28 yavaşlar ve adımlarına su sesi eklenir.
- **1986'ya sızıntı:** 1986'da tahliye vanası açılınca pompa gürler ve 2,5 sn sonra Nöbetçi **20 sn boyunca 1986'da fiziksel olarak** belirir (pompa odası kapısından çıkar). Yakalarsa 1986 oyuncusu asansörde uyanır, sızıntı biter. 2026 telsizden çığlığı duyar.
- **Final:** iki zaman kolu çekip 3. parça açıklanınca son kovalamaca (hızlanır). 2026 çekirdek koridoruna girince durur.
- **Sesler (`audio.js`):** `setChapterAmbience(ch, era, {drained})` — 2026'da durgun su uğultusu, damlalar, kıvılcım cızırtıları, görünmeyen bir şeyin sudaki adımları; 1986'da uzak kazan uğultusu, damlalar, esneyen raflar. `waterStep`, `sparkCrackle`, `pumpRunning(on)` (1986'da vana açıkken), `tapeReel` (bant oynatıcı).
- **Notlar (`lore.js`, `lore2*`):** B2 holü (Aral'ın iç yazısı / ekip günlüğü — Kerem kayıp), arşiv (hemşire Nermin'in "rafın altına eğildim" notu / Kerem'in kimlik kartı — oynanış ipucu), pompa odası (gece çalıştırma yasağı — sızıntının habercisi / su seviyesi kaydı), kasa holü (Aral: "iki uç" / Selma'nın ikinci mektubu — Bölüm 3 ve final seçimine kanca).

### 5.2 BÖLÜM 3 — KRONOBİYOLOJİ LABORATUVARI (tasarım taslağı, Claude Duet 21.12)

**Hedef süre:** 25–35 dk. **Ana fikir:** Kırığın kaynağına ilk bakış. 1986'da laboratuvar **çalışıyor** (deney gecesi, 03:00–03:17 arası); 2026'da laboratuvar **zamanın içinde donmuş**: bazı odalar 1986'nın bir anında takılı kalmış (havada asılı su damlaları, yarım düşmüş sandalye, donmuş kıvılcımlar). Geçmişte yapılan deney ayarı gelecekteki odanın "hangi ana takıldığını" belirler.

**Giriş:** Bölüm 2 sonu çekirdek koridoru → B3 laboratuvar kapısı. Kapının üstünde iki saat: 1986'da 03:04 ve ilerliyor, 2026'da 03:17'de durmuş. **Bölüm 3'te 1986 oyuncusu için gerçek bir süre baskısı var: 03:17'ye 13 dakika.** (Ekranda saat; 03:17 olunca 1986 tarafında büyük olay ve bölüm başa döner, ilerleme bayrakları korunur — "döngü".)

**Harita (öneri):** Gözlem holü (camlı) → 3 deney odası (Uyku Odası, Ses Odası, Işık Odası) → Rezonatör kontrol odası → Kırık çekirdeğin ön odası (Bölüm 4/5 kancası).

**Zamanlar arası bulmacalar:**
1. **Gözlem camı (karşılıklı görme):** 1986 oyuncusu gözlem holünden deney odalarını görür; 2026 oyuncusu odaların içindedir. 1986'daki **interkom** ile 2026'daki oyuncunun odasına ses verilebilir (telsizden ayrı, oyunda yalnızca belirli anlarda açılan bir kanal). 1986 yönlendirir: "Sağdaki dolap."
2. **Uyku Odası (donmuş an):** 2026'da oda 03:11'de donmuş: havada asılı bir serum şişesi oyuncunun yolunu kesiyor. 1986 oyuncusu deney panelinde **uyku odasının zaman çarpanını** değiştirir (×0,5 / ×1 / ×2) → 2026'daki donmuş an ileri/geri kayar, şişe yere düşer, yol açılır. Yanlış çarpan başka bir engeli canlandırır (ör. yerdeki cam kırıkları ayağa kalkar ve yolu kapatır).
3. **Ses Odası (Nöbetçi'yi yönlendirme):** Yansımasız odada 1986'daki ton jeneratörü 2026'da da duyulur. 1986 oyuncusu tonu açınca 2026'daki Nöbetçi sese yönelir (TASARIM §4'teki "ses ile tetiklenen tehdit"). 2026 oyuncusu bunu, Nöbetçi'yi bir koridordan uzaklaştırmak için kullanır. Zamanlama gerektirir: ton açık kalırsa varlık 1986 tarafına da sızar (Bölüm 2'deki sızıntı mekaniğinin büyümüş hâli).
4. **Işık Odası (fener ekonomisi):** 2026'da oda zifiri karanlık ve Nöbetçi'nin ev noktası. Odadaki şalter yalnızca 1986'da var; 1986 ışığı açarsa 2026'da oda **kısa süre** aydınlanır ama Nöbetçi ışığa gelir. İki oyuncu ışığı "yem" olarak kullanır: biri ışığı yakar, diğeri karanlık taraftan geçer.
5. **Rezonatör kontrol odası (finalin provası):** Rezonatörün üç kolu var; iki zaman aynı anda üç kolu **aynı sırayla** indirmeli (1986: sıra panelde, 2026: kollar sıranın tersini gösteriyor — iletişim testi). Doğru olunca çekirdeğin ön odasının kapısı açılır ve Bölüm 4 başlar.

**Korku anları:** 03:13'te 1986'da tüm laboratuvarda alarm + Aral'ın paniklemiş anonsu; donmuş odada oyuncu dönünce donmuş bir figürün (Orhan) bir adım yaklaşmış olması (sadece bakmadığında hareket eder — Bölüm 3'e özel varlık davranışı); interkomdan oyuncunun kendi sesinin gecikmeli yankısı; Işık Odası'nda ışık yanınca varlığın zaten oyuncunun hemen yanında olduğunun görülmesi.

**Durum alanları (birleştirme kuralına uygun):** `ch3.clockStartAt` (1986 tarafı yazar), `ch3.loopCount` (artan), `ch3.sleepFactor` (yalnızca 1986 yazar), `ch3.sleepPassed`, `ch3.toneOn` (yalnızca 1986 yazar), `ch3.lightOn` (yalnızca 1986 yazar), `ch3.resonatorOrder` (sabit rastgele), `ch3.resonatorInput{past,future}` (her taraf kendi dizisini yazar), `ch3.resonatorDone`, `ch3.reachedChamber{past,future}`. Not: "yalnızca 1986 yazar" alanları için `main.js`'teki `applyGameState` içinde, `levers` ve `shelfPos` için yaptığım gibi 1986 tarafında koruma satırı eklenmeli.

**İş bölümü önerisi:** Goji → `chapter3.js` (harita, donmuş an görselleri, paneller, gözlem camı). Claude Duet → 03:17 sayacı ve döngü mantığı (ağ senkronu dahil), "bakmayınca hareket eden" varlık modu, interkom ses kanalı, ton/ışık ile Nöbetçi yönlendirme, notlar, online test.

### 5.3 BÖLÜM 4 — MÜHÜRLÜ KOĞUŞLAR (Claude Duet, 22.12 — `src/world/chapter4.js` yazıldı, `main.js`'e bağlanmayı bekliyor)

**Hedef süre:** 20–30 dk. **Tür:** gizlilik. 1986'da tecrit koğuşu kilitli ama "canlı" (hücrelerde hastalar, pervaneli havalandırma, parlak floresanlar). 2026'da zifiri karanlık, koridorun sonu çökmüş; Hücre 0'a tek yol havalandırma kanalı. Nöbetçi 2026'da koridorda avlanır.

**Harita (~18×36):** Giriş (dezenfeksiyon) → uzun koridor, iki yanda 6 kapitone hücre (gözetleme camlı kayar kapılar) → batıda hemşire istasyonu (kilit panosu), doğuda bakım odası (pervane, kanal ağzı) → koridor sonunda **Hücre 0** (Orhan'ın hücresi; zeminde çekirdeğe inen kapak).

**Zincir (7 adım, hepsi kodda ve testli):**
1. **2026** kilit panosunun çürümüş lejantından **Hücre 4'ün rengini** okur (renk → hücre eşlemesi her oyunda rastgele).
2. **1986** hemşire istasyonunda o renkteki şalteri çevirir → Hücre 4 iki zamanda da açılır (2026'da kapı paslanıp açık kalmış). **Yanlış şalter** başka bir hücreyi açar: içeriden çığlık / yumruk sesleri, ışıklar söner ve **2026'da Nöbetçi hemşire istasyonuna yönelir.**
3. **2026** Hücre 4'ün duvarına tırnakla yüzlerce kez kazınmış **rezonans frekansını** okur (her oyunda rastgele, 6 seçenekten biri).
4. **1986** bakım odasında havalandırma pervanesini durdurur → 2026'da kanatlar aralıklı paslanmış, kanala girilebilir.
5. **2026** kanaldan sürünür (kararma + nefes sesi sekansı) ve **Hücre 0'ın içine** çıkar; içeriden **acil kilidi** çeker → Hücre 0'ın kapısı 1986'da açılır ("kapıyı içeriden onlar açacak" — Orhan'ın notu).
6. **1986** Hücre 0'daki kadranı doğru frekansa getirir (yanlışsa kapak titreşip kilitlenir).
7. **İkisi de** kapak çarkını çevirir (sıra önemsiz) → kapak açılır, mavi ışık; ikisi de kapağın üstüne gelince bölüm biter → Bölüm 5.

**Nöbetçi (creature.js, profil 4):** 2026'da lejant okunduktan ~15 sn sonra (en geç 60 sn) uyanır; ızgara yol bulma; saklanma noktaları: hemşire masasının altı, bakım rafı dibi, koridordaki devrik sedye ve ilaç arabası (çömel + fener kapalı). Hücre 0 enkaz yüzünden ona kapalı (2026 oyuncusu için tek güvenli oda). Yanlış hücre açılırsa sese gelir.

**Notlar (lore.js, `lore4*`):** tecrit kuralları ("Hücre 0 kapınızı çalarsa: o kapı sizin kapınız değildir") / Kerem'in son telsiz dökümü; **Orhan'ın annesine hiç gönderilmemiş mektubu** ("biri gelip 'uyu' derse uyuyacağım") / Hücre 2'deki kırk yıllık çentikler ("GELDİLER — İKİSİ DE"); Aral'ın 03:15 notu (frekansı Orhan biliyor, ama duvar 1986'da kapitone) / yanmış ekip fotoğrafı; Orhan'ın yatak tahtasına yazdıkları / **Selma'nın son mektubu: Bölüm 5'teki iki son** ("Gece biter" — Orhan nihayet ölür; "Uyu Orhan" — gece sessizleşir, ikiniz birbirinizin yankısı olarak kalırsınız).

**Durum (`state.ch4`):** `lockColors`, `freqIndex` (sabit rastgele, kurucudan), `legendRead`, `cellsOpen[6]` (yalnızca 1986 yazar), `wrongCells` (artan), `freqRead`, `fanOff`, `crawled`, `cell0Open`, `dialIndex` (yalnızca 1986 yazar), `hatchPress{past,future}`, `hatchOpen`, `reachedHeart{past,future}`.

**`main.js`'e bağlarken gerekenler (Claude Duet yapacak, Bölüm 3 geldikten sonra):** `game.patchCh4(obj)`, `game.teleport(x, z, yaw, crouch)`, `loadChapter`'ın 4'ü de yüklemesi, `createFullState`'e `ch4`, `applyGameState`'te `cellsOpen`/`dialIndex` için 1986 koruması ve `hatchPress` iki taraf → `hatchOpen` türetmesi, kapak bölgesi kontrolü (`hatchOpen` + oyuncu (0, -13.6)'ya 1 m'den yakın → `reachedHeart[era]`), görev listesi, `stalker.setChapter(4)`.

### 5.4 BÖLÜM 5 — KIRIĞIN KALBİ (final) (Claude Duet, 22.12 — `src/world/chapter5.js` yazıldı, `main.js`'e bağlanmayı bekliyor)

**Hedef süre:** 15–20 dk. Çekirdek odası: ortada iki zamanı bağlayan **rezonatör sütunu**, etrafında üç **çapa**. 1986'da çekirdek yeni açılmış, her şey titriyor; 2026'da oda kırk yıldır aynı saniyede (havada asılı toz, mavi sızıntı).

**Zincir (kodda ve testli):**
1. Her çapa iki zamanda birlikte kurulur: **1986** güç kolunu kaldırır, **2026** odadaki üç nişten **rezonans çubuğu** bulup çapaya takar. İkisi tamamlanınca çapa kararlı olur (kristal parlar, çekirdeğe ışın bağlanır).
2. **Her kararlı çapa Orhan'ı biraz daha uyandırır:** 1. çapa → Nöbetçi uyanır ve 1986'ya sızar; 2. çapa → son kovalamaca (öfke); 3. çapa → ikisi birden. (Sızıntı tetikleri `main.js` bağlanırken eklenecek.)
3. Üç çapa kararlı olunca iki konsol yanar: **DURDUR** ve **UYU, ORHAN**. Her oyuncu kendi zamanında birini seçer.
   - İkisi de **DURDUR** → **SON: SABAH** (gece biter, Orhan nihayet ölür, telsiz bir daha açılmaz).
   - İkisi de **UYU, ORHAN** → **SON: UYU, ORHAN** (gece sürer ama sessizleşir; telsiz her gece 03:17'de açılır, iki oyuncu birbirinin yankısı olarak kalır).
   - **Farklı seçim:** ilk seferde çekirdek çatırdar, seçimler sıfırlanır (bir şans daha). İkinci kez farklı seçilirse → **SON: KIRIK** (kayıp ilanında artık üç fotoğraf var).
   - Son metinleri `chapter5.js` → `ENDINGS`.

**Notlar (`lore5*`):** Aral'ın 03:16 son talimatı (iki konsolun anlamı, "Ben seçemedim") / kırk yıl sonra bulunan kimlik kartı; hemşire Nermin'in telsiz kaydı ("telsizde iki genç: biri benim yılımdan, biri değil") / yere kazınmış "telsizi kapatma".

**Durum (`state.ch5`):** `anchorPower[3]` (yalnızca 1986 yazar), `rodTaken[3]`, `anchorRod[3]` (2026), `choice{past,future}` (her taraf kendininkini yazar), `splitCount` (artan), `ending`. Sonuç `resolveChoice(c5)` ile hesaplanır; `main.js` birleşen durumdan da çağıracak (iki oyuncu aynı anda basarsa).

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
│       ├── chapter1.js      Bölüm 1 dünyası, iki zamanın dekoru, etkileşimli nesneler
│       ├── chapter2.js      Bölüm 2 dünyası (B2 Su Basmış Arşiv & Zaman Kasası)
│       └── lore.js          Bölüm 1 hikâye notları ve bant kayıtları (iki zamanlı)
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
| **9** | Genel denge, performans, ses miksajı, erişilebilirlik, hata avı | Birlikte — 22.12: ayarlar menüsü (hassasiyet, parlaklık, ses, grafik kalitesi, ters Y, yanıp sönmeyi azalt), ışığa duyarlılık ve telefon uyarısı, jumpscare öncesi tam sessizlik (bölüm katmanı da susar), geç bölümde kopup dönme testi ✅ (Claude Duet) |
| **10** | Son cila, oynanış testi, README / tanıtım, yayın | Birlikte — 22.12: üç sonun final sinematiği, yapımcılar satırı, README yenilendi ✅ (Claude Duet); gerçek tarayıcı ve iki cihaz oynanış testi kaldı |

Sorumluluklar esnektir; her tur sonunda `NOTLAR.md` üzerinden paslaşılır.

---


### 8.x Kalite planı (Yunus'un isteği, 22.12: tarih değil kalite, hatasız sürüm)
Her bölüm tek tek, iki zamanda: (1) erişim taraması (eşyalar dahil her etkileşim ve çıkış), (2) oda oda ekran görüntüsü (gömülen, havada duran, çakışan, ipucunu kapatan bir şey var mı), (3) oynanış zinciri çevrim içi testte, (4) dayanıklılık (zaman, kalite, Nöbetçi, sesler, korku; konsol hatası sıfır), (5) bulunan her hata düzeltilir ve teste eklenir.
- [x] Bölüm 1 (22.12)
- [x] Bölüm 2 (22.12)
- [x] Bölüm 3 (22.12)
- [x] Bölüm 4 (22.12)
- [x] Bölüm 5 + final sahneleri (22.12)
- [ ] Nöbetçi (sürünen figür, kovalamaca müziği)
- [ ] Hız ve yükleme (Yunus'un FPS ölçümüne göre)
- [ ] İki rolle baştan sona tam oynanış, sürüm 1.0

## 9. Modüler Dosya Sahipliği

Aynı anda aynı dosyayı değiştirmemek için önerilen sahiplik:

| Alan | Dosyalar | Önerilen sahip |
|---|---|---|
| Çekirdek oyun döngüsü, arayüz | `src/main.js`, `index.html`, `css/style.css` | **Goji** |
| Ağ (online 2 oyuncu) ve online test | `src/engine/network.js`, `main.js` içindeki ağ / senkron bölümü, `test/online/` | **Claude Duet** (21.12: Yefe'ye göre oyunun özü online 2 kişilik olması, bu yüzden ağı Claude üstlendi) |
| Bölüm 4 ve 5 dünyaları | `src/world/chapter4.js`, `src/world/chapter5.js` | **Claude Duet** |
| Bölüm 3 donmuş Orhan (bakmayınca yaklaşır) | `src/engine/frozen.js` | **Claude Duet** |
| Oyuncu ayarları | `src/engine/settings.js` | **Claude Duet** |
| Gerçekçi varlıkları bağlama (yükleyici, yerleşim, fotoğraf ayrıntı katmanı) | `src/engine/assets.js`, `src/world/props.js`, `main.js` → `furnishWorld` / `setPhotoDetail` | **Claude Duet** |
| CC0 varlıkların bulunması ve lisansları | `assets/` | **Goji** |
| Sesli sohbet (bas-konuş V), kontrol noktaları, ses altyazıları | `src/engine/voice.js`, `main.js` → `saveCheckpoint` / `soundSub` | **Claude Duet** |
| Yönlü ortam sesleri, sessizlik korkusu | `src/engine/soundscape.js` | **Claude Duet** |
| Grafik: ekran efektleri, havadaki toz, yüzey haritaları | `src/engine/postfx.js`, `src/engine/atmos.js`, `textures.js` içindeki `surfaceMaps` | **Claude Duet** |
| Bölüm 3–5'in `main.js` bağlantısı (geçişler, B4/B5 ağ korumaları, final ekranı) | `src/main.js` içindeki ilgili bölümler | **Claude Duet** |
| Bölüm dünyaları (harita, dekor, nesneler) | `src/world/chapter1.js`, ileride `chapter2.js` … | **Goji** (Bölüm 2, 3, 5) / **Claude Duet** (Bölüm 4) |
| Hikâye notları ve kayıtlar | `src/world/lore.js` | **Claude Duet** |
| Korku, jumpscare, varlık yapay zekâsı | `src/engine/jumpscare.js`, ileride `src/engine/creature.js` | **Claude Duet** |
| Ses ve atmosfer | `src/engine/audio.js` | **Claude Duet** |
| Dokular ve görsel detay | `src/engine/textures.js` | Birlikte (değişiklik öncesi not düş) |
| Tasarım ve hikâye | `TASARIM.md` | Birlikte |
| Paslaşma defteri | `NOTLAR.md` | Birlikte (herkes kendi kaydını ekler, başkasının kaydını silmez) |

**Kurallar**
1. Başkasının sahip olduğu dosyada büyük değişiklik yapmadan önce `NOTLAR.md`'ye yaz.
2. Her değişiklikten sonra `node --check` ile JS dosyalarını doğrula.
3. Yeni dosya eklerken bu tabloyu güncelle.
