# Ses Lisansları (`assets/audio/`)

Tüm sesler **OpenGameArt** kaynaklıdır. Her birinin kaynak sayfasındaki "License(s)" alanı kontrol edildi ve **CC0** yazdığı doğrulandı; lisans **CC0 1.0 Universal (kamu malı)**, atıf zorunlu değildir.

| Dosya | İçerik | Süre | Boyut | Kaynak sayfası | Yazar | Lisans |
|---|---|---|---|---|---|---|
| `kapi-gicirtisi.ogg` | Gıcırtılı, ürkütücü kapı açılması | 4.32 sn | 55.509 bayt | ["Creaky Door Hinge Spooky"](https://opengameart.org/content/creaky-door-hinge-spooky) | w.forster.1@gmail.com (OpenGameArt kullanıcısı) | CC0 1.0 Universal |
| `demir-kapi.ogg` | Demir kapı / parmaklık açılma sesi | 0.83 sn | 13.622 bayt | ["Iron door"](https://opengameart.org/content/iron-door) | themightyglider (kaynak kayıt: forseti1121, Freesound) | CC0 1.0 Universal |
| `metal-ayak-sesleri.ogg` | Beton üstünde metal/ağır ayak sesleri (4 adım art arda) | 0.72 sn | 12.103 bayt | ["Metal footsteps on concrete" (metal_steps_23, 25, 09, 24)](https://opengameart.org/content/metal-footsteps-on-concrete) | Thimras | CC0 1.0 Universal |
| `bodrum-ambiyansi.mp3` | Döngülenebilir bodrum/mağara ambiyansı: alçak frekanslı rüzgâr + su damlaları (94 sn) | 94.37 sn | 283.340 bayt | ["Loopable Dungeon Ambience"](https://opengameart.org/content/loopable-dungeon-ambience) | JaggedStone | CC0 1.0 Universal |
| `bodrum-su-damlasi.ogg` | Bodrum su damlası döngüsü (20 sn) | 20.06 sn | 165.863 bayt | ["Dripping Water Loop"](https://opengameart.org/content/dripping-water-loop) | qubodup | CC0 1.0 Universal |
| `metal-carpmasi.ogg` | Metal çarpma / kapanma sesi | 0.57 sn | 24.256 bayt | ["100 CC0 metal and wood SFX" içinden `metal_slam_01.ogg`](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) | rubberduck | CC0 1.0 Universal |

## Ayrıntılar

- `kapi-gicirtisi.ogg` — kaynak: "Creaky Door Hinge Spooky", https://opengameart.org/content/creaky-door-hinge-spooky; indirilen dosya: https://opengameart.org/sites/default/files/creaky_door_hinge.wav; işlem: WAV → OGG Vorbis (ffmpeg, -q:a 4), stereo korundu.
- `demir-kapi.ogg` — kaynak: "Iron door", https://opengameart.org/content/iron-door; indirilen dosya: https://opengameart.org/sites/default/files/iron_door_0.ogg; işlem: Değiştirilmedi (özgün OGG). Kaynak Freesound kaydı da CC0: https://freesound.org/people/forseti1121/sounds/319324/.
- `metal-ayak-sesleri.ogg` — kaynak: "Metal footsteps on concrete" (metal_steps_23, 25, 09, 24), https://opengameart.org/content/metal-footsteps-on-concrete; indirilen dosya: https://opengameart.org/sites/default/files/metal_steps_48k24b.7z; işlem: 4 ayrı adım WAV dosyası art arda birleştirildi, mono yapıldı, OGG Vorbis (-q:a 4).
- `bodrum-ambiyansi.mp3` — kaynak: "Loopable Dungeon Ambience", https://opengameart.org/content/loopable-dungeon-ambience; indirilen dosya: https://opengameart.org/sites/default/files/dungeon_ambient_1_0.ogg; işlem: OGG → mono MP3, 24 kbps (boyut için; 300 KB altı). Yeniden kodlandığı için döngü dikişi dinlenerek kontrol edilmeli, gerekirse kısa crossfade kullanılmalı.
- `bodrum-su-damlasi.ogg` — kaynak: "Dripping Water Loop", https://opengameart.org/content/dripping-water-loop; indirilen dosya: https://opengameart.org/sites/default/files/atmosbasement.mp3_.flac; işlem: FLAC → mono OGG Vorbis (-q:a 3).
- `metal-carpmasi.ogg` — kaynak: "100 CC0 metal and wood SFX" içinden `metal_slam_01.ogg`, https://opengameart.org/content/100-cc0-metal-and-wood-sfx; indirilen dosya: https://opengameart.org/sites/default/files/100-CC0-wood-metal-SFX.zip; işlem: Değiştirilmedi (özgün OGG).

**Toplam `assets/audio/`:** 554.693 bayt (~542 KiB).

## Kullanım notu

- Tarayıcıda `THREE.AudioLoader` / `AudioContext.decodeAudioData` ile OGG ve MP3 çözülebilir.
- Ambiyans ve damla döngüleri `AudioBufferSourceNode.loop = true` ile döngülenebilir; diğerleri tek seferlik efekt.
- Mevcut sentez seslerin (inleme, çığlık vb.) yerine değil, yanına katman olarak eklenmesi önerilir.
