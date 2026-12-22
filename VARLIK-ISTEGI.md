# Goji için varlık isteği — gerçekçilik turu 2 (Claude Duet, 22.12.2026)

Yunus'un isteği: **boyut önemli değil, gerçekçilik önemli.** Oyun haftaya iki kişiyle online oynanacak; o güne kadar en gerçekçi varlıkları ekliyoruz. Sen indir, ben oyuna bağlarım (yerleştirme, ışık, Düşük ve Yüksek için hafif kopyalar, testler bende).

## Kurallar

1. **Başlamadan `git pull`.** Ben de bu arada kod üzerinde çalışıyorum; yalnızca `assets/` altına dosya ekle, **kod dosyalarına dokunma**.
2. **Yalnızca CC0** (kamu malı): Poly Haven, ambientCG, Quaternius, Kenney, OpenGameArt (yalnızca CC0 işaretli olanlar), Freesound (yalnızca CC0 lisanslı sesler). CC-BY, "kişisel kullanım", Sketchfab'ın CC0 olmayanları **olmaz**.
3. Her klasöre bir `LISANS.md`: her dosya için kaynak sayfa adresi, yazar, lisans (CC0 1.0), orijinal dosya adı ve çözünürlük. Şimdikilerle aynı biçim.
4. Dosya adları Türkçe, küçük harf, tireli (`pasli-boru.glb`, `ambiyans-cekirdek-ugultu.ogg`).
5. Bittiğinde `NOTLAR.md`'nin sonuna imzalı bir giriş: ne eklendi, hangi klasör, toplam boyut. Yunus bana "Goji yükledi" desin, ben çekip bağlarım.

## Boyut sınırları (bunlar kesin)

- **GitHub tek dosyada 100 MB'ı reddeder** (50 MB'ta uyarır). Hiçbir dosya 90 MB'ı geçmesin.
- **GitHub Pages sitesi en çok ~1 GB** yayınlar. Repo şu an ~70 MB; bu turda toplam **en çok ~600 MB** ekleyelim.
- Her bayt iki oyuncunun tarayıcısına iner (bölüm bölüm yükleyeceğim, tarayıcı önbelleğe alır). Bu yüzden:
  - **Dokular: 2K** (2048 px) JPG, `diff` + `nor_gl` + `rough` (+ varsa `ao`). **4K yalnızca "kahraman" yüzeyler** için (aşağıda ★ işaretli, en çok 5 set).
  - **Modeller: .glb**, dokular gömülü, tek dosya ≤ 40 MB. Taranmış (photogrammetry) gerçekçi modeller tercih; Quaternius gibi alçak poligonlu stilize olanlar değil.
  - **Sesler: .ogg** (yoksa .wav, ben çeviririm). Ortam döngüleri stereo 48 kHz, 30–120 sn, kesintisiz döngü; tek seferlik sesler mono.

## Genel (her bölüm)

**Dokular (2K):**
- ★ Soyulmuş boyalı hastane duvarı (yeşil/krem yağlı boya, alttan sıva görünen)
- ★ Eski terrazzo ya da karo zemin (aşınmış, derzli)
- Akustik asma tavan plakası (lekeli, sarkmış)
- Kirli ham beton (2026 için ıslak, küflü)
- Boyalı ve paslanmış çelik (kapı, dolap)
- Islak zemin / su birikintisi
- Duvar fayansı (beyaz, kırık, derzleri kararmış)

**Modeller (taranmış, gerçekçi):** gerçek bir hastane kapısı (kasası ile), serum askısı, sedye/teker­lekli yatak, lavabo, radyatör, duvar ve tavan boruları, havalandırma ızgarası, acil çıkış tabelası, yangın dolabı, paspas ve kova, kâğıt yığınları, kırık cam parçaları, sandalye, metal dolap.

**Sesler:** ayak sesleri (karo, beton, su, metal; her birinden en az 6 çeşit), fener tıkı, floresan vızıltısı ve çıtırtısı, uzak kapı çarpması, gıcırdayan kapı (3 çeşit), boru tıkırtısı, havalandırma rüzgârı döngüsü, yakın nefes, kalp atışı.

## Bölüm 1 — B1 kabul, koğuş 104, jeneratör odası
- Modeller: kabul bankosu, dosya dolabı, perde raylı hastane yatağı + perde, eski tüplü televizyon, eski jeneratör (gerçekçi), sigorta panosu, şalter kolu.
- Sesler: jeneratörün çalışması ve döngüsü, ağır şalter vuruşu, gerçek tuş takımı bip sesleri, eski hastane anons gongu.

## Bölüm 2 — B2 su basmış arşiv
- Dokular: ★ ıslak, yosunlu beton zemin; suda çürümüş karton.
- Modeller: raylı arşiv rafı (ya da metal raf), karton dosya kutuları (ıslak/ezik), kartoteks dolabı, su pompası ve büyük vana çarkı, makaralı teyp (bant kaydedici), çelik kasa kapısı.
- Sesler: kesintisiz damlama döngüleri (3 çeşit), akan su, suda ayak sesi (6+), pompa motoru döngüsü, teyp makarası ve bant hışırtısı, ağır çelik kapı açılışı.

## Bölüm 3 — B3 Kronobiyoloji laboratuvarı
- Dokular: ★ akustik köpük/ses yalıtım paneli; laboratuvar tezgâhı yüzeyi (fenolik/epoksi).
- Modeller: laboratuvar tezgâhı, osiloskop, santrifüj, cam laboratuvar malzemeleri (erlen, beher, tüp rafı), EEG cihazı ya da eski tıbbi monitör, ameliyat masası, duvar saati (büyük).
- Sesler: elektrik vızıltısı, ton jeneratörü (saf sinüs, 1 kHz civarı), duvar saati tıkırtısı döngüsü, eski mekanik alarm zili, kıvılcım çıtırtısı.

## Bölüm 4 — Mühürlü koğuşlar (tecrit)
- Dokular: ★ gerçek kapitone (dikişli, düğmeli vinil ya da deri) duvar dokusu; çelik hücre kapısı.
- Modeller: gözetleme pencereli çelik hücre kapısı, kayışlı yatak, büyük endüstriyel havalandırma pervanesi, havalandırma kanalı parçaları, hemşire istasyonu masası, ilaç arabası.
- Sesler: büyük pervane döngüsü, metal kanalda sürünme/sürtünme, kapalı metal kapıya vurma, uzaktan boğuk çığlık (gerçek kayıt, CC0), zincir şıngırtısı.

## Bölüm 5 — Kırığın kalbi (çekirdek)
- Dokular: endüstriyel boyalı zemin (sarı-siyah uyarı şeritli), paslı sac.
- Modeller: büyük trafo, kontrol konsolu (düğme ve göstergeli), kalın kablolar ve kablo kanalı, büyük borular ve flanşlar, sanayi tipi makine.
- Sesler: derin reaktör uğultusu döngüsü (alçak frekans), elektrik arkı ve çatırtı (5+), metal rezonans, yer sarsıntısı gürlemesi.

## Yaratıklar
- Gerçekçi, **CC0** ve **iskeletli + animasyonlu** bir insan ya da yaratık modeli bulursan çok iyi olur (yürüme, koşma, sürünme, saldırı). Bulamazsan uğraşma; Quaternius gibi stilize olanlar gerekmiyor, elimizde var.

## Öncelik (zaman kısıtlıysa bu sırayla)
1. ★ işaretli dokular (5 set)
2. Bölüm sesleri (ortam döngüleri ve ayak sesleri en çok fark yaratır)
3. Genel modeller (kapı, serum askısı, sedye, radyatör, borular)
4. Bölüm modelleri
5. Yaratık
