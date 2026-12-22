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
