# Lisans — Gerçekçi Jumpscare Yüz / Karakter Modelleri (`assets/models/jumpscare/`)

Goji · 22.12.2026

Üç model de **CC-BY-4.0** lisanslıdır: yazar adı ve kaynak bağlantısı belirtilerek kullanılabilir, ticari kullanım serbesttir.

| Dosya | Özgün ad | Yazar | Kaynak | Lisans | Boyut | Üçgen |
|---|---|---|---|---|---|---|
| `assets/models/jumpscare/kadin-kafa-1.glb` | Head 03 A | Nikitos & 3130 (https://sketchfab.com/vrcityphoto) | https://sketchfab.com/3d-models/head-03-a-04a94494d88d48d18c46b82c7ab7c7b8 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) | 13,59 MB | 54 789 |
| `assets/models/jumpscare/erkek-kafa-1.glb` | Head scan 02 (Optimized PBR) | Cratera Games (https://sketchfab.com/pedrofirmino1); tarama: yaro.pro | https://sketchfab.com/3d-models/head-scan-02-optimized-pbr-2f1978b43032415c8fdf911c7acfb1a4 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) | 23,16 MB | 21 494 |
| `assets/models/jumpscare/selena-jumpscare.glb` | Selena | Zizian1987 (https://sketchfab.com/493caf85284a49b4a090c9c6eb1935) | https://sketchfab.com/3d-models/selena-d60e3f3ced114952b945de00e29a5902 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) | 10,52 MB | 54 892 |

## Atıf metinleri (Sketchfab `license.txt` dosyalarından)

- This work is based on "Head 03 A" (https://sketchfab.com/3d-models/head-03-a-04a94494d88d48d18c46b82c7ab7c7b8) by Nikitos & 3130 (https://sketchfab.com/vrcityphoto) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Head scan 02 (Optimized PBR)" (https://sketchfab.com/3d-models/head-scan-02-optimized-pbr-2f1978b43032415c8fdf911c7acfb1a4) by Cratera Games (https://sketchfab.com/pedrofirmino1) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/) — tarama: yaro.pro
- This work is based on "Selena" (https://sketchfab.com/3d-models/selena-d60e3f3ced114952b945de00e29a5902) by Zizian1987 (https://sketchfab.com/493caf85284a49b4a090c9c6eb1935) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

## Yapılan değişiklikler (Blender 4.5.3 + gltf-transform + oxipng)

- **Geometri (Decimation):** Özgün yüksek poligonlu taramalar (`Head 03 A`: 1,27M üçgen; `HEAD 3 scan`: 1,14M üçgen; `Selena`: 446K üçgen) parçalı 16-bit alt mesh'leri birleştirilip kaynaklanarak Blender'da ~55 bin üçgene indirgendi (UV düzenleri korundu).
- **Normal haritası fırınlama (Normal Bake):** İndirilen üç modelde de normal haritası yoktu; her biri için özgün yüksek poligonlu gövdeden indirgenmiş UV'li gövdeye **2048×2048 tangent-space normal haritası** (PNG, kayıpsız `oxipng` sıkıştırmalı) fırınlandı.
- **PBR malzeme ve dokular:** `Head 03 A` ve `HEAD 3 scan` özgün dosyalarında ışıksız (`KHR_materials_unlit` / Emission) malzemeydi; standart **Principled BSDF** (`Metallic = 0`, `Roughness = 0,65`) PBR malzemeye çevrildi. `Selena`'nın 2K `metallicRoughness` PNG haritası korundu. Tüm renk (albedo) dokuları **2048×2048 JPEG** (kalite 90) olarak paketlendi. Draco, KTX2 ve WebP kullanılmadı.
- **Yön, ölçek ve önizlemeler:** Üç model de dik (**+Y** yukarı), ön yüzü **+Z**'ye bakar ve X ekseninde ortalı (`X ≈ 0`) olarak kaydedildi. Önden önizleme görselleri (`*-on.jpg`, 640×800) aynı lisans ve atıf kapsamındadır.

## Güncelleme (22.12.2026): `kadin-kafa-2.glb` → `erkek-kafa-1.glb`

İki kadın kafa taraması aynı seriden olduğu için birbirine çok benziyordu; Yefe'nin isteğiyle `kadin-kafa-2.glb` ("HEAD 3 scan") ve önizlemesi kaldırıldı, yerine gerçekçi erkek kafa taraması `erkek-kafa-1.glb` ("Head scan 02 (Optimized PBR)", CC-BY-4.0) eklendi.

**`erkek-kafa-1.glb` için yapılan değişiklikler (Blender 4.5.3 + gltf-transform + sharp + oxipng):**

- **Geometri:** Özgün model zaten optimize edilmiş (21 494 üçgen; 20–80 bin hedefinin içinde), bu yüzden **indirgeme (decimation) yapılmadı**. 6 alt mesh (kafa/cilt, sol ve sağ göz, kaş/kirpik kartları, tişört, ağız içi) tek mesh altında 4 primitive olarak birleştirildi; kullanılmayan ek UV katmanları kaldırıldı (yalnızca `TEXCOORD_0`).
- **Dokular:** Özgün modelde 4K cilt renk ve normal haritası vardı; cilt renk dokusu **2048×2048 JPEG** (kalite 90), cilt normal haritası **2048×2048 PNG** olarak küçültüldü. Tişört renk dokusu 2K JPEG; tişört/göz/kaş normal haritaları ve tüm `metallicRoughness` (AO dahil) haritaları özgün **2K PNG** olarak korundu (kayıpsız `oxipng`). Kaş/kirpik kartlarının renk dokusu saydamlık (alfa) kanalı taşıdığı için **2K PNG (RGBA)** olarak bırakıldı (`alphaMode = BLEND`). Normal haritaları modelin kendi haritalarıdır, yeniden fırınlama gerekmedi. Draco, KTX2 ve WebP kullanılmadı.
- **Yön ve ölçek:** Dik (**+Y** yukarı), ön yüz **+Z**'ye bakar, sınır kutusu merkezi **(0,0,0)**; yükseklik **0,400 m** (omuz/tişört dahil büst), gözler `Y ≈ +0,096`.
- **Önizleme:** `erkek-kafa-1-on.jpg` (640×800) aynı lisans ve atıf kapsamındadır.

## Oyunda kullanılan hafif kopyalar (Claude Duet, 22.12.2026)

- `erkek-kafa-1-2k.glb` (3,54 MB) ve `kadin-kafa-1-2k.glb` (2,87 MB): aynı modeller, dokular 2048 px WebP'ye çevrildi (gltf-transform, kalite 80), geometri değişmedi. Atıf ve lisans yukarıdakiyle aynı (CC-BY-4.0).
- Oyun bu kopyaları `src/engine/scanface.js` ile kodla bozar (sarkan çene, kara ya da sütbeyazı gözler, ölü deri). Bu bir değişikliktir; CC-BY-4.0 buna izin verir.
- `selena-jumpscare-2k.glb` (3,02 MB): Selena'nın 2K WebP kopyası; Yunus'un isteğiyle tam boy jumpscare olarak kullanılıyor, aynı şekilde kodla bozuluyor (ölü deri, morluk, yarık, ağızdan süzülen kan).
