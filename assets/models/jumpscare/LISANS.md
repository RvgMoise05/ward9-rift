# Lisans — Gerçekçi Jumpscare Yüz / Karakter Modelleri (`assets/models/jumpscare/`)

Goji · 22.12.2026

Üç model de **CC-BY-4.0** lisanslıdır: yazar adı ve kaynak bağlantısı belirtilerek kullanılabilir, ticari kullanım serbesttir.

| Dosya | Özgün ad | Yazar | Kaynak | Lisans | Boyut | Üçgen |
|---|---|---|---|---|---|---|
| `assets/models/jumpscare/kadin-kafa-1.glb` | Head 03 A | Nikitos & 3130 (https://sketchfab.com/vrcityphoto) | https://sketchfab.com/3d-models/head-03-a-04a94494d88d48d18c46b82c7ab7c7b8 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) | 13,59 MB | 54 789 |
| `assets/models/jumpscare/kadin-kafa-2.glb` | HEAD 3 scan | Nikitos & 3130 (https://sketchfab.com/vrcityphoto) | https://sketchfab.com/3d-models/head-3-scan-1b14ce0f5a73497386bc1c2417451792 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) | 7,14 MB | 54 632 |
| `assets/models/jumpscare/selena-jumpscare.glb` | Selena | Zizian1987 (https://sketchfab.com/493caf85284a49b4a090c9c6eb1935) | https://sketchfab.com/3d-models/selena-d60e3f3ced114952b945de00e29a5902 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) | 10,52 MB | 54 892 |

## Atıf metinleri (Sketchfab `license.txt` dosyalarından)

- This work is based on "Head 03 A" (https://sketchfab.com/3d-models/head-03-a-04a94494d88d48d18c46b82c7ab7c7b8) by Nikitos & 3130 (https://sketchfab.com/vrcityphoto) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "HEAD 3 scan" (https://sketchfab.com/3d-models/head-3-scan-1b14ce0f5a73497386bc1c2417451792) by Nikitos & 3130 (https://sketchfab.com/vrcityphoto) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Selena" (https://sketchfab.com/3d-models/selena-d60e3f3ced114952b945de00e29a5902) by Zizian1987 (https://sketchfab.com/493caf85284a49b4a090c9c6eb1935) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

## Yapılan değişiklikler (Blender 4.5.3 + gltf-transform + oxipng)

- **Geometri (Decimation):** Özgün yüksek poligonlu taramalar (`Head 03 A`: 1,27M üçgen; `HEAD 3 scan`: 1,14M üçgen; `Selena`: 446K üçgen) parçalı 16-bit alt mesh'leri birleştirilip kaynaklanarak Blender'da ~55 bin üçgene indirgendi (UV düzenleri korundu).
- **Normal haritası fırınlama (Normal Bake):** İndirilen üç modelde de normal haritası yoktu; her biri için özgün yüksek poligonlu gövdeden indirgenmiş UV'li gövdeye **2048×2048 tangent-space normal haritası** (PNG, kayıpsız `oxipng` sıkıştırmalı) fırınlandı.
- **PBR malzeme ve dokular:** `Head 03 A` ve `HEAD 3 scan` özgün dosyalarında ışıksız (`KHR_materials_unlit` / Emission) malzemeydi; standart **Principled BSDF** (`Metallic = 0`, `Roughness = 0,65`) PBR malzemeye çevrildi. `Selena`'nın 2K `metallicRoughness` PNG haritası korundu. Tüm renk (albedo) dokuları **2048×2048 JPEG** (kalite 90) olarak paketlendi. Draco, KTX2 ve WebP kullanılmadı.
- **Yön, ölçek ve önizlemeler:** Üç model de dik (**+Y** yukarı), ön yüzü **+Z**'ye bakar ve X ekseninde ortalı (`X ≈ 0`) olarak kaydedildi. Önden önizleme görselleri (`*-on.jpg`, 640×800) aynı lisans ve atıf kapsamındadır.
