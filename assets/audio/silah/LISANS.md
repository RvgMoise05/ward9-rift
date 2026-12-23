# Ses Lisansları (`assets/audio/silah/`) — Tur 4: tabanca ve silah sesleri

Kaynak: `VARLIK-ISTEGI-4-SILAH.md` (Goji, 23.12.2026). Bu klasördeki **10 ses dosyasının hepsi Freesound** kaynaklıdır ve gerçek kayıtlardır. Her kaynak sayfasındaki lisans bağlantısı tek tek kontrol edildi; hepsinde **Creative Commons 0 (CC0 1.0 Universal, kamu malı)** yazdığı doğrulandı. Atıf zorunlu değildir, yine de kaynak ve yazar aşağıda verilmiştir. NC, ND, Sonniss/GDC ya da film/oyun kesiti kullanılmadı.

**İndirme biçimi:** Freesound'daki özgün WAV/FLAC dosyaları yalnızca giriş yaparak indirilebiliyor. Bu yüzden her sesin herkese açık **yüksek kaliteli önizlemesi** (HQ preview, MP3) indirildi ve **OGG Vorbis, 48 kHz, mono** olarak dönüştürüldü.

**Ortak işlemler:** 48 kHz'e yeniden örnekleme, mono'ya indirme (stereo kaynaklarda L+R ortalaması), baştaki/sondaki boşluğun kırpılması, kısa giriş (2 ms) ve çıkış (fade) yumuşatması, DC ofset temizliği, hafif yüksek geçiren filtre (tabloda), tepe seviyesi yaklaşık **-1 dBTP** olacak şekilde normalizasyon (kırpılma yok). Sesler kulakla dinlenmedi; seçim ve kırpma dalga biçimi, spektrum ve seviye analiziyle yapıldı. Oyunda bir kez dinleyip onaylamak iyi olur.

**Atış seslerinde yankı:** Üç atışa da kapalı mekân / koridor hissini güçlendirmek için hafif, sentetik bir oda yankısı eklendi (üretilmiş üstel sönen gürültü + erken yansımalardan oluşan dürtü yanıtı, evrişim/convolution ile; ıslak seviye kuru sese göre yaklaşık -10…-16 dB, RT60 yaklaşık 0,9–1,3 sn). Yankı kuyruğu doğal sönümle bırakıldı.

| Dosya | İçerik | Süre | Boyut | Kaynak (sayfa + başlık) | Yazar | Lisans | Yapılan düzenlemeler |
|---|---|---|---|---|---|---|---|
| `ates-1.ogg` | Küçük odada 9 mm PAK tabanca atışı | 0,94 sn | 12,4 KB | ["Small pistol gunshot indoors"](https://freesound.org/people/acidsnowflake/sounds/402789/) | acidsnowflake | CC0 1.0 | 1,235–2,25 sn arası kesildi; 35 Hz HP; hafif oda yankısı (-12 dB, RT60 ~0,9 sn); normalize |
| `ates-2.ogg` | 9 mm tabanca atışı, yankılı kuyruk | 1,71 sn | 19,2 KB | ["9mm pistol shot"](https://freesound.org/people/michorvath/sounds/427592/) | michorvath | CC0 1.0 | 0,105–1,62 sn arası; 35 Hz HP; koridor yankısı (-10 dB, RT60 ~1,3 sn); normalize. Kaynak açıklaması mekânı belirtmiyor, kuyruğu yankılı |
| `ates-3.ogg` | Garajda (kapalı) küçük tabanca atışı | 1,54 sn | 17,7 KB | ["Pocket Pistol gunshot 2 (indoor)"](https://freesound.org/people/mahecic/sounds/803495/) | mahecic | CC0 1.0 | 0,115–2,30 sn arası; stereo → mono; 40 Hz HP; hafif oda yankısı (-16 dB, RT60 ~1,1 sn); normalize |
| `bos-tetik.ogg` | Boş tetik (9 mm Taurus G2c kuru tetik) | 0,45 sn | 9,1 KB | ["Taurus G2c Dry Trigger Pull"](https://freesound.org/people/NoonerBear/sounds/589848/) | NoonerBear | CC0 1.0 | İlk deneme 0,025–0,47 sn (tetik çekme + düşüş + bırakma tıkı); 80 Hz HP; normalize |
| `sarjor-cikar.ogg` | Şarjör çıkarma (S&W 9 mm) | 0,72 sn | 11,5 KB | ["Magazine Removal"](https://freesound.org/people/brianhanson2nd/sounds/171208/) | brianhanson2nd | CC0 1.0 | 0,485–1,20 sn arası; 60 Hz HP; normalize |
| `sarjor-tak.ogg` | Şarjör takma (S&W 9 mm) | 0,73 sn | 11,8 KB | ["Magazine Insert"](https://freesound.org/people/brianhanson2nd/sounds/171209/) | brianhanson2nd | CC0 1.0 | 0,735–1,46 sn arası; 60 Hz HP; normalize |
| `surgu-cek.ogg` | Sürgü çekme (Sig Sauer P229) | 0,68 sn | 13,0 KB | ["Sig Sauer P229 Handgun slide rack.wav"](https://freesound.org/people/nikkolaus/sounds/442560/) | nikkolaus | CC0 1.0 | 0,905–1,58 sn arası (sürgüyü geri çekme + bırakma); 60 Hz HP; normalize |
| `kovan-1.ogg` | Yere (karo) düşüp seken boş kovan | 1,05 sn | 13,5 KB | ["Bouncing Shell Casings (Various Sizes)"](https://freesound.org/people/GryffDavid/sounds/318964/) | GryffDavid | CC0 1.0 | İlk düşüş 0,075–1,12 sn; 150 Hz HP; normalize |
| `kovan-2.ogg` | Yere (karo) düşüp seken boş kovan, farklı deneme | 0,76 sn | 13,0 KB | ["Bouncing Shell Casings (Various Sizes)"](https://freesound.org/people/GryffDavid/sounds/318964/) | GryffDavid | CC0 1.0 | İkinci düşüş 2,455–3,21 sn; 150 Hz HP; normalize |
| `mermi-al.ogg` | Kutudan mermi alma / mermi kutusu karıştırma | 1,39 sn | 22,8 KB | ["Box of Ammo"](https://freesound.org/people/UnplugTheFridge/sounds/531074/) | UnplugTheFridge | CC0 1.0 | 0,335–1,72 sn arası; 60 Hz HP; normalize |

Toplam boyut: yaklaşık 144 KB.

Tabanca modellerinin (`assets/models/silah/tabanca.glb`, `tabanca-eller.glb`) lisansları `assets/models/silah/LISANS.md` dosyasındadır.
