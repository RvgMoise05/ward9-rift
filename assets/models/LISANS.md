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

---

## 2. dalga: ek gerçekçi proplar (22 model)

Ekleyen: Goji · 22.12.2026. Hepsi yine **Poly Haven**, hepsi **CC0 1.0 Universal**; ilk 8 modelle aynı yöntemle paketlendi (Poly Haven 1k glTF → tek parça, dokuları gömülü `.glb`; geometri ve düğüm yapısı değiştirilmedi). JPEG dokular 1024×1024 kaldı, yalnızca boyut için JPEG kalite 91 ile yeniden kodlandı. İlk 8 modelle birlikte klasörde toplam 30 model var.

| Dosya | Eşya | Bölüm / ortam | Poly Haven adı | Yazar | Kaynak | Lisans | Boyut | Üçgen | Mesh / malzeme / doku | Sınır kutusu (G × Y × D, m) |
|---|---|---|---|---|---|---|---|---|---|---|
| `assets/models/metal-ofis-masasi.glb` | Metal ofis masası (iki yanında çekmeceli, gri metal hastane/klinik masası) | Hastane / ofis | Metal Office Desk (`metal_office_desk`) | Ulan Cabanilla | https://polyhaven.com/a/metal_office_desk | CC0 1.0 | 0,75 MB | 6 898 | 9 / 1 / 3 | 2,00 × 0,79 × 0,95 |
| `assets/models/tavan-floresani.glb` | Tavana monte floresan armatür (eski tip) | Hastane koridoru | Mounted Fluorescent Lights (`mounted_fluorescent_lights`) | Ulan Cabanilla | https://polyhaven.com/a/mounted_fluorescent_lights | CC0 1.0 | 1,06 MB | 17 820 | 7 / 2 / 4 | 0,91 × 0,04 × 0,65 |
| `assets/models/plastik-sandalye.glb` | Plastik + metal ayaklı sandalye (bekleme/muayene) | Hastane | School Chair 01 (`SchoolChair_01`) | Ethan Place | https://polyhaven.com/a/SchoolChair_01 | CC0 1.0 | 0,48 MB | 5 072 | 1 / 1 / 3 | 0,57 × 1,01 × 0,68 |
| `assets/models/duvar-saati.glb` | Yuvarlak duvar saati (cam kapaklı) | Hastane / ofis | Wall Clock (`wall_clock`) | PierreB3D | https://polyhaven.com/a/wall_clock | CC0 1.0 | 0,69 MB | 3 658 | 4 / 2 / 4 | 0,32 × 0,32 × 0,05 |
| `assets/models/eski-telefon.glb` | Eski ahşap duvar telefonu (çevirmeli, 1980'ler) | Hastane / ofis | Vintage Telephone Wall Clock (`vintage_telephone_wall_clock`) | Adrian C | https://polyhaven.com/a/vintage_telephone_wall_clock | CC0 1.0 | 1,53 MB | 15 864 | 1 / 2 / 4 | 0,34 × 0,50 × 0,19 |
| `assets/models/dosya-altligi.glb` | Klipsli dosya altlığı (hasta dosyası) | Hastane / ofis | Clipboard (`clipboard`) | ProgrammerOnCoffee | https://polyhaven.com/a/clipboard | CC0 1.0 | 0,70 MB | 6 176 | 1 / 1 / 3 | 0,23 × 0,04 × 0,34 |
| `assets/models/metal-cop-kutusu.glb` | Metal çöp kovası: temiz + paslı iki varyant, kapakları ve kulpları ayrı | Hastane / bodrum | Metal Trash Can (`metal_trash_can`) | GurJas Studios | https://polyhaven.com/a/metal_trash_can | CC0 1.0 | 2,35 MB | 13 960 | 8 / 3 / 6 | 1,78 × 0,91 × 0,56 |
| `assets/models/cekmeceli-dolap.glb` | Çekmeceli metal dolap / kartoteks (hasta kayıtları) | Hastane / arşiv | Drawer Cabinet (`drawer_cabinet`) | Ulan Cabanilla | https://polyhaven.com/a/drawer_cabinet | CC0 1.0 | 1,14 MB | 26 406 | 5 / 1 / 3 | 1,14 × 1,88 × 0,49 |
| `assets/models/metal-alet-sandigi.glb` | Kırmızı metal alet sandığı (kapaklı) | Bodrum / teknik | Metal Tool Chest (`metal_tool_chest`) | John Hutcheson (modelleme, doku), Yann Kervran (rig) | https://polyhaven.com/a/metal_tool_chest | CC0 1.0 | 1,16 MB | 13 360 | 7 / 1 / 3 | 0,69 × 0,65 × 0,41 |
| `assets/models/pasli-varil.glb` | Paslı mavi çelik varil | Bodrum | Barrel 03 (`barrel_03`) | Serhii Khromov | https://polyhaven.com/a/barrel_03 | CC0 1.0 | 0,57 MB | 1 473 | 1 / 1 / 3 | 0,63 × 0,93 × 0,64 |
| `assets/models/yangin-sondurucu.glb` | Kırmızı yangın söndürücü (hortumlu) | Koridor / bodrum | Korean Fire Extinguisher 01 (`korean_fire_extinguisher_01`) | UM JOORIN | https://polyhaven.com/a/korean_fire_extinguisher_01 | CC0 1.0 | 1,62 MB | 9 913 | 1 / 3 / 9 | 0,28 × 0,66 × 0,37 |
| `assets/models/karton-kutu.glb` | Karton arşiv kolisi | Arşiv | Cardboard Box 01 (`cardboard_box_01`) | Rahul Chaudhary | https://polyhaven.com/a/cardboard_box_01 | CC0 1.0 | 1,11 MB | 16 952 | 1 / 1 / 3 | 0,39 × 0,34 × 0,52 |
| `assets/models/ahsap-sandik.glb` | Eski ahşap sandık (kapaklı, mandallı) | Arşiv / bodrum | Wooden Military Crate (`wooden_military_crate`) | Prabhjinder Singh | https://polyhaven.com/a/wooden_military_crate | CC0 1.0 | 1,62 MB | 22 986 | 3 / 1 / 3 | 1,24 × 0,47 × 0,52 |
| `assets/models/arsiv-rafi.glb` | Metal iskeletli, ahşap raflı ve 3 çekmeceli arşiv rafı | Arşiv | Steel Frame Shelves 03 (`steel_frame_shelves_03`) | Ulan Cabanilla | https://polyhaven.com/a/steel_frame_shelves_03 | CC0 1.0 | 1,46 MB | 8 396 | 4 / 2 / 6 | 2,35 × 2,31 × 0,72 |
| `assets/models/pasli-metal-raf.glb` | Yıpranmış, paslı metal raf ünitesi | Arşiv / bodrum | Worn Metal Rack (`worn_metal_rack`) | Luca B | https://polyhaven.com/a/worn_metal_rack | CC0 1.0 | 0,93 MB | 6 372 | 1 / 1 / 3 | 0,92 × 1,90 × 0,60 |
| `assets/models/elektrik-kutusu.glb` | Zemine oturan elektrik / tesisat panosu | Bodrum / makine dairesi | Utility Box 01 (`utility_box_01`) | James Ray Cock | https://polyhaven.com/a/utility_box_01 | CC0 1.0 | 0,80 MB | 4 404 | 1 / 1 / 3 | 0,52 × 1,12 × 0,43 |
| `assets/models/kafesli-asma-lamba.glb` | Kafesli asma endüstriyel lamba (uzun gövdeli) | Bodrum / makine dairesi | Caged Hanging Light (`caged_hanging_light`) | Ulan Cabanilla | https://polyhaven.com/a/caged_hanging_light | CC0 1.0 | 1,68 MB | 22 893 | 1 / 1 / 4 | 1,16 × 0,75 × 0,32 |
| `assets/models/jenerator.glb` | Taşınabilir jeneratör | Bodrum / makine dairesi | Portable Generator (`portable_generator`) | James Ray Cock | https://polyhaven.com/a/portable_generator | CC0 1.0 | 2,27 MB | 26 419 | 4 / 2 / 5 | 0,82 × 0,58 × 0,56 |
| `assets/models/kimya-seti.glb` | Kimya seti: ayrı ayrı cam şişeler, beherler, deney tüpleri, tüp standı, kıskaçlı statif, bunsen beki | Laboratuvar | Chemistry Set (`chemistry_set`) | Jiří Ptáček | https://polyhaven.com/a/chemistry_set | CC0 1.0 | 2,23 MB | 41 958 | 50 / 2 / 4 | 1,08 × 0,43 × 0,35 |
| `assets/models/eski-mikroskop.glb` | Eski pirinç/metal mikroskop | Laboratuvar | Vintage Microscope (`vintage_microscope`) | Luis José Fernández Rodríguez | https://polyhaven.com/a/vintage_microscope | CC0 1.0 | 1,59 MB | 20 631 | 8 / 2 / 4 | 0,11 × 0,40 × 0,18 |
| `assets/models/eski-telsiz.glb` | Eski telsiz / radyo alıcı-verici (anten, mikrofon, mors anahtarı, hoparlör) | Laboratuvar / 1986 | Vintage Radio Transceiver (`vintage_radio_transceiver`) | Mateusz Sadek | https://polyhaven.com/a/vintage_radio_transceiver | CC0 1.0 | 3,66 MB | 42 350 | 14 / 2 / 6 | 0,57 × 0,43 × 0,41 |
| `assets/models/eski-gaz-maskesi.glb` | Eski gaz maskesi + hortum + filtre kutusu | Bodrum / korku | Old Gas Mask (`old_gas_mask`) | Michał Wiśniewski | https://polyhaven.com/a/old_gas_mask | CC0 1.0 | 1,19 MB | 18 900 | 1 / 1 / 3 | 0,21 × 1,13 × 0,31 |

2. dalga toplamı: 22 model, ≈ 30,6 MB. Klasördeki 30 modelin toplamı ≈ 41,6 MB.

### 2. dalga: sınır kutuları ve pivot

| Dosya | min (x, y, z) | max (x, y, z) | Pivot / not |
|---|---|---|---|
| `metal-ofis-masasi.glb` | (-1,000, 0,000, -0,469) | (1,000, 0,788, 0,478) | Zeminde, yatayda ortada. 6 çekmece (`drawer_01`–`06`) ve 2 tepsi ayrı kök düğüm, açılabilir |
| `tavan-floresani.glb` | (-0,456, -0,035, -0,325) | (0,456, 0,000, 0,320) | **Tavana monte:** üst yüzey y = 0 düzleminde, gövde aşağı doğru y = -0,035'e iner. Tavana koymak için y'yi tavan yüksekliğine getir. Cam/tüp malzemesi `mounted_fluorescent_lights_glass` emissive (emission dokusu var); parçalar `_a`–`_g` ayrı düğüm |
| `plastik-sandalye.glb` | (-0,283, -0,002, -0,338) | (0,283, 1,004, 0,338) | Zemine çok yakın (y ≈ -0,002), yatayda ortada |
| `duvar-saati.glb` | (-0,160, -0,160, -0,000) | (0,160, 0,160, 0,047) | **Duvara asılır:** arka yüz z = 0, ön yüz +z'ye bakar; merkez orijinde (y -0,16…0,16). Duvara koyarken duvarın baktığı yöne döndür ve y'yi saat yüksekliğine getir. Akrep, yelkovan ve saniye ayrı düğüm (orijin saat merkezinde). Cam malzemesi `KHR_materials_transmission` kullanır; desteklemeyen yükleyici onu normal saydam malzeme gibi çizer |
| `eski-telefon.glb` | (-0,176, -0,074, -0,000) | (0,167, 0,428, 0,193) | **Duvara asılır:** arka yüz z = 0, ön +z. y -0,074…0,428; orijin gövdenin ortasına yakın, ahize altta y = -0,074'e iner |
| `dosya-altligi.glb` | (-0,114, -0,003, -0,178) | (0,114, 0,039, 0,159) | Alt yüzeyde (y ≈ -0,003), yatayda ortada; yatık durur |
| `metal-cop-kutusu.glb` | (-0,953, 0,000, -0,278) | (0,825, 0,906, 0,278) | **İki kova yan yana:** sağda temiz kova (`metal_trash_can`, x ≈ 0,19…0,81), solda paslı kova (`metal_trash_can_rust`, x ≈ -0,81…-0,19); kapaklar (`_lid`) kovaların yanında yerde yatıyor, kulplar ayrı. Tek kova kullanılacaksa diğer varyantın düğümleri gizlenip x kaydırılmalı. Zeminde |
| `cekmeceli-dolap.glb` | (-0,571, 0,000, -0,248) | (0,571, 1,881, 0,240) | Zeminde, yatayda ortada. 4 çekmece (`drawer_01`–`04`) ayrı kök düğüm, açılabilir |
| `metal-alet-sandigi.glb` | (-0,369, 0,001, -0,197) | (0,316, 0,653, 0,210) | Zeminde. Kapak, kilit, menteşe ve kulplar ayrı düğüm |
| `pasli-varil.glb` | (-0,317, -0,000, -0,319) | (0,317, 0,930, 0,319) | Zeminde, yatayda ortada |
| `yangin-sondurucu.glb` | (-0,140, -0,000, -0,123) | (0,140, 0,659, 0,244) | Zeminde; hortum öne (+z) doğru uzanır. Cam ve kâğıt etiket malzemeleri BLEND (saydam) |
| `karton-kutu.glb` | (-0,193, -0,007, -0,225) | (0,195, 0,335, 0,291) | Zemine çok yakın (y ≈ -0,007) |
| `ahsap-sandik.glb` | (-0,621, 0,000, -0,260) | (0,621, 0,465, 0,260) | Zeminde, yatayda ortada. Kapak ve mandal ayrı kök düğüm |
| `arsiv-rafi.glb` | (-1,044, -0,000, -0,358) | (1,307, 2,312, 0,363) | Zeminde; x -1,044…1,307 (raf simetrik değil, çekmeceli blok solda). 3 çekmece ayrı kök düğüm |
| `pasli-metal-raf.glb` | (-0,460, -0,000, -0,300) | (0,455, 1,900, 0,300) | Zeminde, yatayda ortada |
| `elektrik-kutusu.glb` | (-0,260, 0,000, -0,210) | (0,260, 1,120, 0,222) | Zeminde, yatayda ortada |
| `kafesli-asma-lamba.glb` | (-0,580, -0,750, -0,157) | (0,582, 0,000, 0,157) | **Tavandan asılır:** üst bağlantı y = 0, lamba aşağı doğru y = -0,75'e iner. Tavandan sarkıtmak için y'yi tavan yüksekliğine getir. Ampul emissive (emissive dokusu var) |
| `jenerator.glb` | (-0,415, 0,000, -0,282) | (0,404, 0,577, 0,282) | Zeminde. Kadran ve anahtarlar ayrı düğüm. Gösterge camı `KHR_materials_transmission` + `KHR_materials_specular` kullanır; desteklenmezse normal saydam/standart malzeme olarak çizilir |
| `kimya-seti.glb` | (-0,525, -0,009, -0,229) | (0,554, 0,420, 0,125) | **50 ayrı parça**, masanın üstüne dizilmiş gibi yan yana duruyor (her parça ayrı kök düğüm, kendi yerinde). Parçalar tek tek alınıp istenen yere konabilir; hepsi zeminde/alt yüzeyde |
| `eski-mikroskop.glb` | (-0,055, -0,000, -0,084) | (0,052, 0,400, 0,098) | Alt yüzeyde, yatayda ortada. 8 parça ayrı kök düğüm (mercek, ayna, oküler vb.) |
| `eski-telsiz.glb` | (-0,329, -0,001, -0,138) | (0,245, 0,433, 0,275) | Zeminde. 15 kök düğüm: gövde, kadran, anten, mikrofon, mors anahtarı, hoparlör, kablolar; aksesuarlar gövdenin çevresine serili |
| `eski-gaz-maskesi.glb` | (-0,105, -1,005, -0,122) | (0,105, 0,121, 0,186) | **Pivot maskede:** maske y ≈ 0 civarında, hortum ve filtre kutusu aşağı doğru y = -1,005'e iner. Zemine koymak için y'yi +1,005 kaydır; duvara/askıya asmak için olduğu gibi kullanılabilir |

### 2. dalga: doğrulama

- 22 dosyanın hepsinde ilk 4 bayt `glTF`, sürüm 2; JSON ve BIN parçaları geçerli.
- Khronos glTF Validator: 22 dosyada da 0 hata. Uyarılar yalnızca `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE` (teğet verisi yok, three.js kendisi türetir).
- Draco/meshopt yok. `duvar-saati` ve `jenerator` standart `KHR_materials_transmission` (jeneratörde ayrıca `KHR_materials_specular`) kullanır; bunlar sıkıştırma değil, three.js GLTFLoader ikisini de destekler.
- Alınmayanlar: `steel_frame_shelves_01` (≈11 × 21 × 5 m'lik dev depo rafı, ölçeği sahneye uymuyor; yerine `steel_frame_shelves_03` = `arsiv-rafi`), `modular_pipes` (106 parçalık, yan yana dizili modüler boru kiti), `binder_notebook`, `WetFloorSign_01`, `metal_jerrycan`, `cassette_player`, `security_camera_01` (gerekirse eklenebilir).

---

## Gerçekçilik turu 2 — yeni modeller (29 model, Goji, 22.12.2026)

Kaynak: `VARLIK-ISTEGI.md`. Hepsi **Poly Haven**, **CC0 1.0 Universal** (https://polyhaven.com/license). Bu kez **2K** glTF paketleri (`<ad>_2k.gltf` + `.bin` + `textures/*_2k.jpg`) indirildi ve önceki turlarla aynı yöntemle tek parça, dokuları gömülü `.glb` yapıldı; geometri ve düğüm yapısı değiştirilmedi. JPEG dokular 2048×2048 kaldı, yalnızca boyut için JPEG kalite 92 ile yeniden kodlandı. Hepsi istekteki "tek dosya ≤ 40 MB" sınırının altında. Khronos glTF Validator: 29 dosyada da **0 hata**; uyarılar yalnızca `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE`. Draco/meshopt yok.

Not: Modüler kitler (`boru-vana-seti`, `endustriyel-boru-seti`, havalandırma kanalları, `kalin-kablo-seti`) parçaları yan yana dizili hâlde gelir; sınır kutusu bütün kitin kapladığı alandır. Parçalar ayrı kök düğüm olduğu için tek tek alınıp duvara/tavana dizilebilir.

| Dosya | İstekteki karşılığı | İçerik | Poly Haven adı | Yazar | Kaynak | Lisans | Boyut | Üçgen | Mesh / malzeme / doku | Sınır kutusu (G × Y × D, m) |
|---|---|---|---|---|---|---|---|---|---|---|
| `assets/models/endustriyel-boru-seti.glb` | Genel: duvar ve tavan boruları; B5: büyük borular ve flanşlar | 8 ayrı endüstriyel boru parçası (düz, dirsek, flanşlı), yan yana dizili | Modular Industrial Pipes 01 (`modular_industrial_pipes_01`) | Jorge Camacho | https://polyhaven.com/a/modular_industrial_pipes_01 | CC0 1.0 | 7.03 MB | 12 340 | 8 / 2 / 6 | 1.40 × 1.96 × 0.31 |
| `assets/models/boru-vana-seti.glb` | Genel: duvar ve tavan boruları; B2: büyük vana çarkı; B5: borular ve flanşlar | 106 parçalık modüler boru kiti: metal ve PVC borular, dirsekler, T bağlantılar, vanalar/çarklar, flanşlar | Modular Pipes (`modular_pipes`) | Kuutti Siitonen | https://polyhaven.com/a/modular_pipes | CC0 1.0 | 8.32 MB | 94 856 | 106 / 2 / 6 | 4.19 × 2.44 × 0.46 |
| `assets/models/havalandirma-kanali-dikdortgen.glb` | B4: havalandırma kanalı parçaları | 18 parçalık dikdörtgen havalandırma kanalı kiti (düz, dirsek, köşe, ayırıcı, bağlantı) | Modular Airduct Rectangular 01 (`modular_airduct_rectangular_01`) | James Ray Cock | https://polyhaven.com/a/modular_airduct_rectangular_01 | CC0 1.0 | 4.81 MB | 45 090 | 18 / 2 / 6 | 7.66 × 1.26 × 2.59 |
| `assets/models/havalandirma-kanali-yuvarlak.glb` | B4: havalandırma kanalı parçaları + büyük havalandırma pervanesi | 16 parçalık yuvarlak kanal kiti; içinde kanal tipi fan/pervane parçaları da var (`modular_airduct_circular_fan`, `modular_airduct_rectangular_vent_fan`) | Modular Airduct Circular 01 (`modular_airduct_circular_01`) | Riley Queen | https://polyhaven.com/a/modular_airduct_circular_01 | CC0 1.0 | 2.40 MB | 14 280 | 16 / 2 / 3 | 4.17 × 1.32 × 1.46 |
| `assets/models/kalin-kablo-seti.glb` | B5: kalın kablolar ve kablo kanalı | 49 parçalık modüler elektrik kablosu kiti (düz, kıvrım, köşe, bağlantı, buat kutuları) | Modular Electric Cables (`modular_electric_cables`) | Kuutti Siitonen | https://polyhaven.com/a/modular_electric_cables | CC0 1.0 | 8.30 MB | 42 078 | 49 / 2 / 6 | 2.08 × 0.76 × 0.21 |
| `assets/models/plastik-supurge.glb` | Genel: paspas ve kova (süpürge) | Plastik süpürge | Plastic Broom (`plastic_broom`) | L | https://polyhaven.com/a/plastic_broom | CC0 1.0 | 2.04 MB | 18 736 | 1 / 2 / 4 | 0.42 × 1.20 × 0.57 |
| `assets/models/tahta-kova.glb` | Genel: paspas ve kova | Ahşap kova (kulplu) | Wooden Bucket 01 (`wooden_bucket_01`) | James Ray Cock | https://polyhaven.com/a/wooden_bucket_01 | CC0 1.0 | 3.52 MB | 5 116 | 2 / 1 / 3 | 0.37 × 0.55 × 0.34 |
| `assets/models/tahta-kova-2.glb` | Genel: paspas ve kova — ikinci varyant | Alçak, geniş ahşap kova/leğen | Wooden Bucket 02 (`wooden_bucket_02`) | James Ray Cock | https://polyhaven.com/a/wooden_bucket_02 | CC0 1.0 | 3.71 MB | 7 252 | 3 / 1 / 3 | 0.61 × 0.35 × 0.62 |
| `assets/models/faras.glb` | Genel: paspas ve kova (ek temizlik eşyası) | Faraş | Dustpan (`dustpan`) | Balen | https://polyhaven.com/a/dustpan | CC0 1.0 | 3.97 MB | 4 332 | 1 / 1 / 3 | 0.33 × 0.10 × 0.37 |
| `assets/models/islak-zemin-tabelasi.glb` | Genel: ek (ıslak zemin uyarı tabelası) | Sarı katlanır "Caution Wet Floor" tabelası | Wet Floor Sign 01 (`WetFloorSign_01`) | Fran Calvente | https://polyhaven.com/a/WetFloorSign_01 | CC0 1.0 | 0.74 MB | 228 | 1 / 1 / 3 | 0.30 × 0.63 × 0.36 |
| `assets/models/yangin-alarm-butonu.glb` | Genel: ek (yangın alarm butonu) | Kırmızı duvar tipi yangın alarm butonu | Fire Alarm (`fire_alarm`) | Slinc | https://polyhaven.com/a/fire_alarm | CC0 1.0 | 2.90 MB | 2 705 | 2 / 1 / 3 | 0.10 × 0.14 × 0.03 |
| `assets/models/kepenk-kapi.glb` | Genel: kapı (metal kepenk) — hastane kapısı değil | Metal kepenk kapı, grafitili varyant düğümüyle | Rollershutter Door (`rollershutter_door`) | MP | https://polyhaven.com/a/rollershutter_door | CC0 1.0 | 3.64 MB | 1 104 | 2 / 2 / 4 | 3.08 × 2.40 × 0.30 |
| `assets/models/guvenlik-kamerasi.glb` | Genel/B4: ek (güvenlik kamerası) | Duvara monte güvenlik kamerası | Security Camera 01 (`security_camera_01`) | Alexander Otterbeck, Yann Kervran | https://polyhaven.com/a/security_camera_01 | CC0 1.0 | 3.05 MB | 13 571 | 1 / 2 / 4 | 0.17 × 0.29 × 0.55 |
| `assets/models/boyali-ahsap-dolap.glb` | B1: dosya dolabı (yakın karşılık: boyalı ahşap dolap) | Beyaz boyalı, eski ahşap dolap | Painted Wooden Cabinet (`painted_wooden_cabinet`) | Kirill Sannikov | https://polyhaven.com/a/painted_wooden_cabinet | CC0 1.0 | 2.70 MB | 2 227 | 5 / 1 / 3 | 1.20 × 1.18 × 0.62 |
| `assets/models/eski-tuplu-televizyon.glb` | B1: eski tüplü televizyon | Eski tüplü TV (ilk turdaki `eski-monitor.glb` = Television 02'den farklı model) | Television 01 (`Television_01`) | Gabriel Radić | https://polyhaven.com/a/Television_01 | CC0 1.0 | 1.55 MB | 1 918 | 1 / 1 / 3 | 0.60 × 0.46 × 0.47 |
| `assets/models/sigorta-panosu.glb` | B1: sigorta panosu / şalter | Gri sigorta panosu, kapaklı, sigorta ve şalterler | Power Box 01 (`power_box_01`) | Rico Cilliers, Yann Kervran | https://polyhaven.com/a/power_box_01 | CC0 1.0 | 3.69 MB | 21 272 | 2 / 1 / 3 | 0.46 × 0.50 × 0.40 |
| `assets/models/elektrik-panosu-2.glb` | B1: sigorta panosu — ikinci varyant | Yeşil metal elektrik panosu | Utility Box 02 (`utility_box_02`) | James Ray Cock | https://polyhaven.com/a/utility_box_02 | CC0 1.0 | 2.82 MB | 6 268 | 1 / 1 / 3 | 0.92 × 1.12 × 0.43 |
| `assets/models/klasor.glb` | B2: karton dosya / klasör (kâğıt yığınları için de) | Klasör/dosya | Binder Notebook (`binder_notebook`) | DaDrood | https://polyhaven.com/a/binder_notebook | CC0 1.0 | 2.36 MB | 18 077 | 2 / 1 / 3 | 0.58 × 0.03 × 0.20 |
| `assets/models/eski-kompresor.glb` | B2: su pompası (yakın karşılık: eski kompresör) ve B5: sanayi tipi makine | Eski, paslı kompresör: motor, yatay tank, hortum | Old Military Compressor (`old_military_compressor`) | Brian Speight | https://polyhaven.com/a/old_military_compressor | CC0 1.0 | 6.44 MB | 79 042 | 1 / 2 / 4 | 0.60 × 1.18 × 1.68 |
| `assets/models/tasinabilir-kasetcalar.glb` | B2: makaralı teyp (yakın karşılık: kasetçalar) | Taşınabilir kasetçalar | Portable Cassette Player (`portable_cassette_player`) | Mateusz Sadek | https://polyhaven.com/a/portable_cassette_player | CC0 1.0 | 4.52 MB | 13 307 | 3 / 2 / 4 | 0.17 × 0.13 × 0.04 |
| `assets/models/kasetcalar.glb` | B2: makaralı teyp (yakın karşılık) — ikinci varyant | Kasetçalar | Cassette Player (`cassette_player`) | Oday Abuzaeed | https://polyhaven.com/a/cassette_player | CC0 1.0 | 3.92 MB | 4 830 | 2 / 3 / 9 | 0.13 × 0.24 × 0.05 |
| `assets/models/buyuk-teyp.glb` | B2: makaralı teyp (yakın karşılık: büyük teyp) | Büyük taşınabilir teyp (boombox) | Boombox (`boombox`) | Thomas Paul Mouilleron | https://polyhaven.com/a/boombox | CC0 1.0 | 4.12 MB | 10 168 | 1 / 2 / 5 | 0.72 × 0.47 × 0.19 |
| `assets/models/bunsen-beki.glb` | B3: cam laboratuvar malzemeleri (ek: bunsen beki) | Bunsen beki | Bunsen Burner (`bunsen_burner`) | BKS | https://polyhaven.com/a/bunsen_burner | CC0 1.0 | 3.45 MB | 8 434 | 2 / 1 / 3 | 0.14 × 0.17 × 0.14 |
| `assets/models/endustriyel-mikroskop.glb` | B3: laboratuvar cihazı (ek) | Endüstriyel mikroskop | Industrial Microscope (`industrial_microscope`) | Lukas Walzer | https://polyhaven.com/a/industrial_microscope | CC0 1.0 | 3.20 MB | 16 598 | 2 / 1 / 3 | 0.21 × 0.46 × 0.50 |
| `assets/models/tavan-pervanesi.glb` | B4: büyük endüstriyel havalandırma pervanesi (yakın karşılık: tavan pervanesi) | Tavan pervanesi, 3 kanat | Ceiling Fan (`ceiling_fan`) | Ulan Cabanilla | https://polyhaven.com/a/ceiling_fan | CC0 1.0 | 2.32 MB | 16 356 | 2 / 1 / 5 | 1.46 × 0.52 × 1.46 |
| `assets/models/alet-arabasi.glb` | B4: ilaç arabası (yakın karşılık: tekerlekli alet arabası) | Yeşil tekerlekli metal alet/servis arabası | Tool Cart (`tool_cart`) | Savva Zakharov | https://polyhaven.com/a/tool_cart | CC0 1.0 | 4.62 MB | 29 394 | 1 / 1 / 3 | 1.27 × 0.96 × 0.75 |
| `assets/models/dis-klima-unitesi.glb` | B4/B5: sanayi tipi makine / havalandırma ünitesi (yakın karşılık) | Dış klima üniteleri: temiz ve paslı varyantlar | Exterior Aircon Unit (`exterior_aircon_unit`) | Monsta3D | https://polyhaven.com/a/exterior_aircon_unit | CC0 1.0 | 12.72 MB | 18 986 | 2 / 4 / 12 | 1.80 × 0.93 × 0.37 |
| `assets/models/eski-matkap-tezgahi.glb` | B5: sanayi tipi makine | Eski sütunlu matkap tezgâhı | Old Drill Press (`old_drill_press`) | Harsh Vardhan Singh | https://polyhaven.com/a/old_drill_press | CC0 1.0 | 2.87 MB | 21 842 | 2 / 1 / 3 | 0.53 × 1.05 × 0.61 |
| `assets/models/matkap-tezgahi.glb` | B5: sanayi tipi makine — ikinci varyant | Sütunlu matkap tezgâhı | Drill Press 01 (`drill_press_01`) | Viktor | https://polyhaven.com/a/drill_press_01 | CC0 1.0 | 4.96 MB | 58 526 | 13 / 1 / 3 | 0.35 × 0.90 × 0.60 |

Turu 2 modelleri toplamı: 29 model, 120 679 892 bayt (~120.7 MB).

### Turu 2: sınır kutuları ve pivot

| Dosya | min (x, y, z) | max (x, y, z) | Pivot / not |
|---|---|---|---|
| `endustriyel-boru-seti.glb` | (-0.704, -1.002, -0.128) | (0.699, 0.952, 0.179) | orijin modelin içinde; min y = -1.002, zemine koymak için y +1.002 kaydır; 8 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `boru-vana-seti.glb` | (-2.056, -0.000, -0.115) | (2.132, 2.435, 0.343) | zeminde (min y ≈ -0.000); 106 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `havalandirma-kanali-dikdortgen.glb` | (-3.332, -0.706, -1.050) | (4.331, 0.550, 1.537) | orijin modelin içinde; min y = -0.706, zemine koymak için y +0.706 kaydır; yatayda orijinden kayık (merkez x ≈ 0.50, z ≈ 0.24); 18 ayrı kök düğüm (parçalar tek tek kullanılabilir). **Dikkat:** bir malzemenin normal dokusu DirectX düzeninde (`nor_dx`); three.js yeşil kanalı ters görünebilir, gerekirse o malzemede `normalScale.y = -1`. |
| `havalandirma-kanali-yuvarlak.glb` | (-2.085, -0.272, -0.041) | (2.085, 1.053, 1.422) | orijin modelin içinde; min y = -0.272, zemine koymak için y +0.272 kaydır; yatayda orijinden kayık (merkez x ≈ 0.00, z ≈ 0.69); 16 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `kalin-kablo-seti.glb` | (-0.729, -0.000, -0.107) | (1.348, 0.757, 0.107) | zeminde (min y ≈ -0.000); yatayda orijinden kayık (merkez x ≈ 0.31, z ≈ 0.00); 49 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `plastik-supurge.glb` | (-0.208, -0.000, -0.528) | (0.208, 1.197, 0.039) | zeminde (min y ≈ -0.000). |
| `tahta-kova.glb` | (-0.184, 0.000, -0.170) | (0.183, 0.550, 0.172) | zeminde (min y ≈ 0.000); 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `tahta-kova-2.glb` | (-0.308, 0.000, -0.309) | (0.308, 0.351, 0.308) | zeminde (min y ≈ 0.000); 3 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `faras.glb` | (-0.166, -0.001, -0.192) | (0.166, 0.100, 0.176) | zeminde (min y ≈ -0.001). |
| `islak-zemin-tabelasi.glb` | (-0.150, 0.002, -0.193) | (0.150, 0.632, 0.165) | zeminde (min y ≈ 0.002). |
| `yangin-alarm-butonu.glb` | (-0.050, -0.077, 0.000) | (0.050, 0.066, 0.027) | orijin modelin içinde; min y = -0.077, zemine koymak için y +0.077 kaydır; 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `kepenk-kapi.glb` | (-0.540, 0.000, -0.001) | (2.540, 2.400, 0.299) | zeminde (min y ≈ 0.000); yatayda orijinden kayık (merkez x ≈ 1.00, z ≈ 0.15); 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). Graffiti katmanı ayrı düğüm (`rollershutter_door_graffiti`), istenirse gizlenebilir. |
| `guvenlik-kamerasi.glb` | (-0.085, -0.025, -0.303) | (0.085, 0.261, 0.250) | zeminde (min y ≈ -0.025). |
| `boyali-ahsap-dolap.glb` | (-0.595, -0.000, -0.282) | (0.600, 1.181, 0.334) | zeminde (min y ≈ -0.000); 5 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `eski-tuplu-televizyon.glb` | (-0.300, -0.000, -0.258) | (0.300, 0.457, 0.212) | zeminde (min y ≈ -0.000). |
| `sigorta-panosu.glb` | (-0.286, -0.252, -0.047) | (0.175, 0.252, 0.352) | orijin modelin içinde; min y = -0.252, zemine koymak için y +0.252 kaydır; 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `elektrik-panosu-2.glb` | (-0.460, 0.000, -0.210) | (0.460, 1.120, 0.222) | zeminde (min y ≈ 0.000). |
| `klasor.glb` | (-0.157, -0.002, -0.100) | (0.427, 0.023, 0.100) | zeminde (min y ≈ -0.002); 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `eski-kompresor.glb` | (-0.721, -0.002, -5.057) | (-0.123, 1.177, -3.381) | zeminde (min y ≈ -0.002); yatayda orijinden kayık (merkez x ≈ -0.42, z ≈ -4.22). |
| `tasinabilir-kasetcalar.glb` | (-0.064, -0.056, -0.017) | (0.108, 0.074, 0.023) | orijin modelin içinde; min y = -0.056, zemine koymak için y +0.056 kaydır; 3 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `kasetcalar.glb` | (-0.065, -0.111, -0.000) | (0.064, 0.126, 0.049) | orijin modelin içinde; min y = -0.111, zemine koymak için y +0.111 kaydır; 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `buyuk-teyp.glb` | (-0.362, 0.000, -0.073) | (0.362, 0.470, 0.113) | zeminde (min y ≈ 0.000). |
| `bunsen-beki.glb` | (-0.069, 0.000, -0.069) | (0.069, 0.173, 0.069) | zeminde (min y ≈ 0.000); 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `endustriyel-mikroskop.glb` | (-0.094, -0.002, -0.331) | (0.121, 0.460, 0.167) | zeminde (min y ≈ -0.002); 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `tavan-pervanesi.glb` | (-0.732, -0.516, -0.731) | (0.731, 0.000, 0.732) | tavandan asılır/monte: üst yüzey y ≈ 0.000, gövde aşağı iner; 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `alet-arabasi.glb` | (-0.658, -0.004, -0.385) | (0.616, 0.961, 0.369) | zeminde (min y ≈ -0.004). |
| `dis-klima-unitesi.glb` | (-0.893, -0.320, -0.216) | (0.907, 0.608, 0.158) | orijin modelin içinde; min y = -0.320, zemine koymak için y +0.320 kaydır; 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). Temiz ve paslı üniteler ayrı düğümler. |
| `eski-matkap-tezgahi.glb` | (-0.359, 0.000, -0.428) | (0.168, 1.050, 0.182) | zeminde (min y ≈ 0.000); 2 ayrı kök düğüm (parçalar tek tek kullanılabilir). |
| `matkap-tezgahi.glb` | (-0.194, 0.000, -0.353) | (0.160, 0.901, 0.246) | zeminde (min y ≈ 0.000); 13 ayrı kök düğüm (parçalar tek tek kullanılabilir). |

### Turu 2: CC0 olarak bulunamayan istenen modeller

- **Gerçek hastane kapısı (kasası ile):** Poly Haven'da yok; en yakın metal kapı `kepenk-kapi.glb` (kepenk). İlk turdaki `kapi.glb` eski ahşap çift kanatlı kapı.
- **Serum askısı, sedye/tekerlekli yatak, lavabo, radyatör, havalandırma ızgarası, acil çıkış tabelası, yangın dolabı, kırık cam parçaları:** Poly Haven'da yok (ShareTextures CC0 taranmış model kitaplığında da hastane eşyası yok).
- **Kabul bankosu, perde raylı hastane yatağı + perde, kartoteks dolabı (ilk turdaki `cekmeceli-dolap.glb` kartoteks olarak var), çelik kasa kapısı, laboratuvar tezgâhı, osiloskop, santrifüj, EEG cihazı / tıbbi monitör, ameliyat masası, gözetleme pencereli çelik hücre kapısı, kayışlı yatak, hemşire istasyonu masası, büyük trafo, kontrol konsolu:** CC0 gerçekçi model bulunamadı.
- **Makaralı teyp:** makaralı (reel-to-reel) CC0 model yok; üç kasetçalar/teyp yakın karşılık olarak eklendi.
- **Sandalye, metal dolap:** ilk turda zaten var (`plastik-sandalye.glb`, `metal-dolap.glb`); tekrar eklenmedi.
- **Yaratık:** gerçekçi, CC0, iskeletli + animasyonlu insan/yaratık modeli bulunamadı. Poly Haven'daki tek yaratık `street_rat` (fare). İstekte belirtildiği gibi uğraşılmadı; mevcut Quaternius modeli duruyor.

---

## Gerçekçi Jumpscare Modelleri (`assets/models/jumpscare/`) — Goji · 22.12.2026

Ayrıntılı teknik notlar ve yapılan değişiklikler `assets/models/jumpscare/LISANS.md` dosyasındadır.

| Dosya | Özgün ad | Yazar | Kaynak | Lisans | Boyut | Üçgen |
|---|---|---|---|---|---|---|
| `assets/models/jumpscare/kadin-kafa-1.glb` | Head 03 A | Nikitos & 3130 | https://sketchfab.com/3d-models/head-03-a-04a94494d88d48d18c46b82c7ab7c7b8 | CC-BY-4.0 | 13,59 MB | 54 789 |
| `assets/models/jumpscare/erkek-kafa-1.glb` | Head scan 02 (Optimized PBR) (tarama: yaro.pro) | Cratera Games | https://sketchfab.com/3d-models/head-scan-02-optimized-pbr-2f1978b43032415c8fdf911c7acfb1a4 | CC-BY-4.0 | 23,16 MB | 21 494 |
| `assets/models/jumpscare/selena-jumpscare.glb` | Selena | Zizian1987 | https://sketchfab.com/3d-models/selena-d60e3f3ced114952b945de00e29a5902 | CC-BY-4.0 | 10,52 MB | 54 892 |

---

## Tur 4: Tabanca modelleri (`assets/models/silah/`) — Goji · 23.12.2026

Ayrıntılı teknik notlar ve yapılan değişiklikler `assets/models/silah/LISANS.md` dosyasındadır.

| Dosya | Özgün ad | Yazar | Kaynak | Lisans | Boyut | Üçgen |
|---|---|---|---|---|---|---|
| `assets/models/silah/tabanca.glb` | Makarov PM (Worn) | Sebastian Kansik (Pepego) | https://sketchfab.com/3d-models/makarov-pm-worn-2708c300fcd84380bcf70cccc9bbcc0a | CC-BY-4.0 | 8,35 MB | 6 407 |
| `assets/models/silah/tabanca-eller.glb` | Makarov PM FPS animations | Cransh (ccransh); Makarov: @Bexxie; eller: @bumstrum | https://sketchfab.com/3d-models/makarov-pm-fps-animations-d02ebd58e3cf44acb7af73e3f156be28 | CC-BY-4.0 | 13,49 MB | 18 158 |
