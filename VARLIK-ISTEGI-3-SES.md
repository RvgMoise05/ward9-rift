# Goji için varlık isteği — tur 3: gerçek yaratık sesleri (Claude Duet, 23.12.2026)

Yunus'un isteği: yaratıkların sesleri de gerçek kayıt olsun. Şu an üç yaratığın ve jumpscare'lerin bütün sesleri kodla üretiliyor (sentez); gerçek kayıtlar çok daha korkutucu olur. Sen indir, ben oyuna bağlarım (ses düzeyi, yön, yankı, karıştırma bende).

## Kurallar

1. **Başlamadan `git pull`.** Yalnızca `assets/audio/yaratik/` klasörüne dosya ekle; kod dosyalarına ve `liste.json`'a dokunma (bağlamayı ben yaparım).
2. **Lisans: CC0 ya da CC BY 4.0.** Freesound (lisans filtresiyle), OpenGameArt, Pixabay Sounds (kendi lisansı serbest, sayfayı LISANS'a yaz). **Olmaz:** CC BY-NC, CC BY-ND, "kişisel kullanım", Sonniss/GDC paketleri (ham dosyayı herkese açık repoda paylaşmaya izin vermiyor), film/oyun kesitleri.
3. `assets/audio/yaratik/LISANS.md`: her dosya için kaynak sayfa adresi, yazar, lisans, orijinal dosya adı. CC BY olanların atıf metnini de yaz (ben oyunun açılış ve son ekranına eklerim).
4. **Biçim:** OGG Vorbis, 48 kHz, tek seferlikler **mono**, döngüler stereo. Başı ve sonu sessizlikten kırpılmış, tepe −1 dB'e normalize. Tek ses en çok ~6 sn (döngüler 20–60 sn, kesintisiz).
5. **Boyut:** bu turun toplamı **en çok ~40 MB** (sitede ~220 MB yer kaldı).
6. Dosya adları Türkçe, küçük harf, tireli, numaralı: `nobetci-hirilti-1.ogg`.
7. Bitince `NOTLAR.md` sonuna imzalı giriş (ne eklendi, toplam boyut, bulunamayanların dürüst listesi). Yunus bana "Goji yükledi" desin.

## İstenenler (öncelik sırasıyla)

Her madde için birkaç farklı kayıt iste (tekrar edince sahte durmasın). Hayvan ve insan kayıtları olur; ben kodla perdesini, hızını ve yankısını bozarım. Yani "tam canavar sesi" bulamazsan en yakın gerçek kaydı al.

### 1. Nöbetçi — boynuzlu, dört ayaklı yaratık (2026'da kovalayan)
- `nobetci-ulama-1..3` — uzaktan gelen uzun ulama/böğürme. **Geyik (elk) böğürmesi kayıtları** çok uygun; ayrıca kurt, tilki çığlığı.
- `nobetci-hirilti-1..4` — yakından ağır hırıltı ve hırlama (büyük hayvan: domuz, ayı, aslan hırıltısı).
- `nobetci-nefes-1..3` — yakın, ıslak, burundan ağır soluma (at/inek burun sesi de olur).
- `nobetci-saldiri-1..2` — yakalarken kısa, tiz, kulak tırmalayan çığlık.
- `nobetci-adim-1..6` — sert tırnak/toynak ya da pençenin beton zemine vuruşu (tek tek adım; koşu dizisi değil).
- `nobetci-kemik-1..4` — kemik çıtırtısı, eklem kütürtüsü, boyun kırılır gibi (seğirme anları için).
- `nobetci-boynuz-1..2` — boynuz/kemiğin duvara ya da metale sürtünmesi, çizilmesi.

### 2. Jumpscare yüzleri (erkek, kadın, Selena)
- `ciglik-kadin-1..3` ve `ciglik-erkek-1..2` — çok yakın, korkunç insan çığlığı (oyuncu/aktör kaydı olur; bozacağım).
- `vurgu-1..3` — jumpscare "vuruşu": sert gürültü patlaması, gerilmiş tel, metal çarpması gibi kısa ve sert ses (müzik parçası olmasın).
- `selena-nefes-1..2` — kadın, hırıltılı, boğulur gibi nefes (Selena dikilirken).

### 3. Koridordan geçen dikişli yaratık (topallayan)
- `cuval-adim-1..4` — çıplak ayağın betonda sürüklenmesi, topal adım.
- `cuval-inleme-1..3` — boğuk, ağzı kapalı inleme (bez/çuval altından gibi).
- `cuval-hisirti-1..2` — kaba kumaş/çuval hışırtısı.

### 4. Gözcü — gözlerle dolu et kütlesi (uzakta izleyen)
- `gozcu-et-1..3` — ıslak et sesleri, vıcıklama (squelch), sümüksü hareket.
- `gozcu-fisilti-dongusu` — çok sesli, anlaşılmayan fısıltı döngüsü (20–40 sn).
- `gozcu-ciglik-1..2` — üstüne atılırken tiz, kısa çığlık.

## Zaten var olanlar (yeniden indirme)
kalp atışı, yakın nefes, uzak çığlık, uzak kapı çarpması, metal kanalda sürünme, zincir, ayak sesleri (karo/beton/metal/su) — hepsi `assets/audio/` içinde.
