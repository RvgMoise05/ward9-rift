# Ward 9 — 3B modeller ve lisanslar

Bu klasördeki tüm modeller **Poly Haven**'dan (https://polyhaven.com) alındı ve **CC0 1.0 Universal** (kamu malı) lisanslıdır: https://polyhaven.com/license · https://creativecommons.org/publicdomain/zero/1.0/
CC0 atıf zorunlu kılmaz; yine de yazarlar aşağıda belirtilmiştir.

Ekleyen: Goji · 22.12.2026

## Dosyalar

Hepsi tek parça, kendi kendine yeten `.glb` (glTF 2.0 binary; dokular dosyanın içine gömülü, dış dosya gerekmez). Poly Haven'ın 1k glTF paketleri (`<ad>_1k.gltf` + `.bin` + `textures/*_1k.jpg`) indirilip tek `.glb` hâline getirildi; geometri ve düğüm yapısı değiştirilmedi. JPEG dokular 1024×1024 çözünürlükte kaldı, yalnızca dosya boyutunu küçültmek için JPEG kalite 90 ile yeniden kodlandı (görsel fark gözle seçilmiyor). Her modelde renk (diffuse), normal (nor_gl) ve ARM (AO / pürüzlülük / metaliklik) dokuları var; three.js bunları standart olarak kullanır.

Ölçüler metre cinsindendir (glTF birimi = 1 m), three.js'te Y yukarı.

| Dosya | İstenen eşya | Poly Haven adı | Yazar | Kaynak | Lisans | Boyut | Üçgen | Mesh / malzeme / doku | Sınır kutusu (G × Y × D, m) |
|---|---|---|---|---|---|---|---|---|---|
| `assets/models/hastane-yatagi.glb` | Hastane yatağı (yerine: eski metal yatak iskeleti, şiltesiz) | Old Bed Frame (`old_bed_frame`) | Luca B | https://polyhaven.com/a/old_bed_frame | CC0 1.0 | 2,66 MB | 49 990 | 1 / 1 / 3 | 0,91 × 1,20 × 2,00 |
| `assets/models/tekerlekli-sandalye.glb` | Tekerlekli sandalye (birebir) | Wheelchair 01 (`wheelchair_01`) | Garreth Dean | https://polyhaven.com/a/wheelchair_01 | CC0 1.0 | 1,75 MB | 40 252 | 1 / 1 / 3 | 0,82 × 1,10 × 1,09 |
| `assets/models/metal-dolap.glb` | Metal dolap (yerine: alt kısmı çift kapaklı dolap olan tekerlekli metal hastane/atölye arabası) | Industrial Storage Cart (`industrial_storage_cart`) | Jule Bielitz | https://polyhaven.com/a/industrial_storage_cart | CC0 1.0 | 1,29 MB | 18 902 | 1 / 1 / 3 | 1,60 × 1,38 × 1,10 |
| `assets/models/ameliyat-lambasi.glb` | Ameliyat lambası (yerine: eklemli kollu, konik reflektörlü lamba) | Desk Lamp Arm 01 (`desk_lamp_arm_01`) | Kuutti Siitonen (modelleme, doku), Yann Kervran (rig) | https://polyhaven.com/a/desk_lamp_arm_01 | CC0 1.0 | 1,58 MB | 24 102 | 1 / 2 / 3 | 0,20 × 0,89 × 0,61 |
| `assets/models/kapi.glb` | Kapı (yerine: eski, yıpranmış ahşap çift kanatlı kapı + kasa) | Large Castle Door (`large_castle_door`) | Tina | https://polyhaven.com/a/large_castle_door | CC0 1.0 | 1,59 MB | 12 640 | 3 / 1 / 3 | 2,01 × 2,97 × 0,30 |
| `assets/models/eski-monitor.glb` | Eski monitör (eski CRT ekran / tüplü TV) | Television 02 (`television_02`) | Benny Weimer | https://polyhaven.com/a/television_02 | CC0 1.0 | 0,56 MB | 2 310 | 1 / 1 / 3 | 0,40 × 0,41 × 0,35 |
| `assets/models/tibbi-kutu.glb` | Ekstra: tıbbi malzeme kutusu | Medical Box (`medical_box`) | Ulan Cabanilla | https://polyhaven.com/a/medical_box | CC0 1.0 | 0,80 MB | 3 718 | 5 / 1 / 3 | 0,53 × 0,10 × 0,35 |
| `assets/models/koltuk-degnekleri.glb` | Ekstra: eski ahşap koltuk değnekleri (hastane eşyası) | Vintage Crutches 01 (`vintage_crutches_01`) | James Ray Cock | https://polyhaven.com/a/vintage_crutches_01 | CC0 1.0 | 0,79 MB | 10 628 | 2 / 1 / 3 | 0,38 × 1,61 × 0,20 |

Toplam: 8 model, ≈ 11,0 MB.

## Sınır kutuları ve pivot (bağlanma noktası)

| Dosya | min (x, y, z) | max (x, y, z) | Pivot |
|---|---|---|---|
| `hastane-yatagi.glb` | (-0,448, 0,000, -0,998) | (0,457, 1,201, 1,003) | Zeminde, yatayda ortada |
| `tekerlekli-sandalye.glb` | (-0,414, 0,006, -0,486) | (0,410, 1,109, 0,605) | Zemine çok yakın (y ≈ 0), yatayda ortada |
| `metal-dolap.glb` | (-0,802, 0,002, -0,551) | (0,802, 1,380, 0,551) | Zemine çok yakın, yatayda ortada |
| `ameliyat-lambasi.glb` | (-0,118, -0,088, -0,297) | (0,083, 0,805, 0,317) | Mengene (kıskaç) hizasında; kıskaç y = -0,088'e kadar iner. Masa/sehpa üstüne koyarken y'yi +0,088 kaydır. Lamba başlığı malzemesi `desk_lamp_arm_01_light` emissive (sıcak beyaz) |
| `kapi.glb` | (-1,050, -0,030, -0,085) | (0,962, 2,935, 0,211) | Zemin biraz altında (y = -0,030), yatayda ortada. 3 ayrı kök düğüm: `large_castle_door_frame` (kasa), `large_castle_door_left`, `large_castle_door_right` (kanatlar; düğüm orijinleri menteşe tarafında, istenirse açılabilir) |
| `eski-monitor.glb` | (-0,202, 0,000, -0,228) | (0,198, 0,411, 0,122) | Alt yüzeyde, yatayda ortada |
| `tibbi-kutu.glb` | (-0,263, 0,000, -0,172) | (0,263, 0,098, 0,178) | Alt yüzeyde, ortada. Kapak (`medical_box_lid`), mandallar ve sap ayrı düğüm |
| `koltuk-degnekleri.glb` | (-0,129, -0,002, -0,159) | (0,254, 1,603, 0,044) | Zeminde; iki değnek ayrı, döndürülmüş düğüm |

## Doğrulama

- Her dosyanın ilk 4 baytı `67 6c 54 46` (`glTF`), sürüm 2; JSON parçası geçerli.
- Khronos glTF Validator: 8 dosyada da 0 hata. Uyarılar yalnızca `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE` (teğet verisi yok, three.js normal haritası için teğetleri kendisi türetir) — sorun değil.
- Sıkıştırma uzantısı yok (Draco / meshopt gerekmez).

## Bulunamayanlar

- **Sedye:** Poly Haven, Kenney ve Quaternius'ta sedye/gurney modeli yok. Eklenmedi.
- Kenney (Furniture Kit, Prototype Kit, Retro Urban Kit, Space Station Kit, Factory Kit) ve Quaternius (Furniture, Ultimate Furniture, Ultimate House Interior) paketlerine bakıldı: hastane yatağı, sedye, ameliyat lambası ve metal dolap için birebir model yok; olan kapı/yatak/monitör modelleri düşük poligonlu, düz renkli ve stilize, gerçekçi görünüm hedefiyle uyuşmadığı için kullanılmadı.
