# Silah Modelleri Lisansları (`assets/models/silah/`) — Tur 4

Kaynak: `VARLIK-ISTEGI-4-SILAH.md` (Goji, 23.12.2026). İki model de Sketchfab'den indirilen glTF paketleridir; her paketin içindeki `license.txt` okundu ve lisansın **CC-BY-4.0** olduğu doğrulandı. CC BY 4.0 atıf ister; ticari kullanıma izin verir.

| Dosya | Özgün ad | Yazar(lar) | Kaynak | Lisans | Boyut | Üçgen |
|---|---|---|---|---|---|---|
| `tabanca.glb` | Makarov PM (Worn) | Sebastian Kansik (Sketchfab: Pepego) | https://sketchfab.com/3d-models/makarov-pm-worn-2708c300fcd84380bcf70cccc9bbcc0a | CC-BY-4.0 | 8 345 020 B (8,35 MB) | 6 407 |
| `tabanca-eller.glb` | Makarov PM FPS animations | Cransh (Sketchfab: ccransh); Makarov PM modeli: @Bexxie (Martin Trafas); FPS elleri: @bumstrum | https://sketchfab.com/3d-models/makarov-pm-fps-animations-d02ebd58e3cf44acb7af73e3f156be28 | CC-BY-4.0 | 13 485 036 B (13,49 MB) | 18 158 |

## Atıf metinleri (paketlerdeki `license.txt` dosyalarından aynen)

`tabanca.glb`:

> This work is based on "Makarov PM (Worn)" (https://sketchfab.com/3d-models/makarov-pm-worn-2708c300fcd84380bcf70cccc9bbcc0a) by Sebastian Kansik (https://sketchfab.com/Pepego) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

`tabanca-eller.glb`:

> This work is based on "Makarov PM FPS animations" (https://sketchfab.com/3d-models/makarov-pm-fps-animations-d02ebd58e3cf44acb7af73e3f156be28) by Cransh (https://sketchfab.com/ccransh) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

Ek atıf (model açıklamasından): Makarov PM by @Bexxie (Martin Trafas), FPS hands by @bumstrum.

Lisans: Creative Commons Attribution 4.0 International — http://creativecommons.org/licenses/by/4.0/

## Yapılan değişiklikler

Her iki dosya da tek parça `.glb` olarak paketlendi (geometri + dokular gömülü). Ortak işlemler: kullanılmayan özellikler/veriler temizlendi (prune/dedup), dokular en fazla **2048×2048** olacak şekilde küçültüldü. Geometri sadeleştirilmedi (decimate yok), düğüm adları ve hiyerarşi korundu.

### `tabanca.glb`
- Kaynak dokular: gövde (`pistol`) base/metal-rough/normal 4096², şarjör (`magazine`) base/metal-rough/normal 2048². Gövde dokuları 2048²'ye indirildi.
- 6 dokunun hepsi 2048×2048 JPEG olarak yeniden kodlandı (base color, normal, metallic-roughness; iki malzeme).
- Kök düğümdeki Sketchfab dönüşümü (−90° X dönüşü + ölçek) korundu.

### `tabanca-eller.glb`
- Kaynak dokular: Makarov base/metal-rough/normal 4096² → 2048²; ek parça (attachments) ve kol dokuları zaten 2048² idi.
- Dokular: çoğu 2048² JPEG; alfa içeren attachments base color (PNG), attachments metallic-roughness, attachments emissive ve kol metallic-roughness PNG olarak bırakıldı (daha küçük ya da alfa gerekli).
- İskelet (1 skin, 83 eklem) ve 5 animasyonun tamamı korundu. Kullanılmayan ek UV setleri (TEXCOORD_1/2/3) silindi.
- **Kol ağı düzeltmesi:** İndirilen glTF'de kol/el ağı (`Object_96`, `mesh_Mat_0`) kendi bağ (bind) uzayında değil, binlerce birimlik koordinatlarda ve farklı eksenlerde kayıtlıydı; olduğu gibi yüklenince kollar on binlerce birimlik parçalara dağılıyordu (Blender ve Three.js'te aynı). Kol köşe konumlarına ve normallerine tek bir afin dönüşüm uygulandı (eksen çevirme + eksen başına ~1e-4 ölçek + öteleme). Dönüşüm, her kemiğe baskın bağlı köşelerin ağırlık merkezleri o kemiğin bağ konumuna oturacak şekilde en küçük karelerle bulundu (ortalama artık ~3 cm). Kemik ağırlıkları, iskelet ve animasyonlar değiştirilmedi. Düzeltmeden sonra kollar glTF kurallarına göre skin uygulandığında (Three.js r160) tabancayı tutan iki kol olarak görünüyor.

## Teknik notlar

### `tabanca.glb`
- Sınır kutusu (Three.js, glTF Y-up): min (−0,0191, −0,1173, −0,1466), max (0,0195, 0,1148, 0,1460); boyut 0,0386 × 0,2321 × 0,2926 (X genişlik, Y yükseklik, Z uzunluk).
- Yön: namlu **−Z** yönüne bakar, üst +Y. (Three.js kamerası varsayılan olarak −Z'ye baktığı için birinci şahısta doğrudan kullanılabilir; kontrol edilmeli.)
- Ölçek: gerçek Makarov PM yaklaşık 16,1 cm uzunluğunda; model 29,3 cm, yani yaklaşık **1,8 kat büyük**. Gerekirse `scale ≈ 0.55` uygulanabilir.
- Parçalar ayrı düğümler: sürgü = **`part2_lp`** (üst uzun parça, 1 447 üçgen; adı genel, görsel kontrolle doğrulandı). Şarjör = **`magazine_lp`** (508 üçgen) + `magazine2_lp` (64) + `bullet_lp` (mermiler, 1 648), hepsi `magazine` malzemesinde. Gövde/kabza = `part1_lp`; diğer küçük parçalar `part3_lp` (tetik çevresi), `part4_lp`, `part6_lp`, `part7_lp`, `part8_lp`, `part9_lp`. İskelet/animasyon yok.

### `tabanca-eller.glb`
- 3 skinli ağ: `Object_9` (Makarov gövde, 10 568 üçgen), `Object_10` (namlu ucu eki/susturucu benzeri parça, 2 830), `Object_96` (kollar, 4 760).
- Sürgü (`Slide_016`), tetik (`Trig_017`), horoz (`Hammer_018`) ve şarjör (`Mag_019`) ayrı **kemikler**; animasyonlarla hareket eder. Ayrıca `Head_Cam_014` kamera kemiği var.
- Animasyonlar: `Rig|MK_Idle` 1,982 sn; `Rig|MK_walk` 0,982 sn; `Rig|MK_Shot` 0,315 sn; `Rig|MK_ReloadFast` 2,232 sn; `Rig|MK_ReloadFull` 2,982 sn.
- Sınır kutusu (Three.js r160, skin uygulanmış, dinlenme/Idle): min (−0,699, −0,116, −0,411), max (0,593, 0,618, 1,786); boyut 1,292 × 0,734 × 2,197. Tüm animasyonların birleşimi: min (−0,756, −1,294, −1,335), max (0,961, 0,839, 1,788).
- Ölçek büyük: yalnızca tabanca gövdesi ~0,51 birim uzunluğunda (gerçek ~0,16 m). Birinci şahıs kullanımda ölçek/konum ayarı gerekir.
- Modelde namlu ucunda ek bir parça (susturucu benzeri) var.
- **Blender uyarısı:** Blender 4.5.3 bu dosyanın kol ağını içe aktarırken skin'i farklı uyguluyor ve kolları bozuk gösteriyor (özgün dosyada da öyle). Three.js r160 ve glTF belirtimine göre skin doğru. Bu yüzden önizleme, glTF skin hesabıyla pozlanmış ağ Blender'da dokulu çizilerek üretildi.
- gltf-validator: 0 hata. Uyarılar `ACCESSOR_JOINTS_USED_ZERO_WEIGHT` (sıfır ağırlıklı eklem indeksleri, zararsız) ve birkaç bilgi (`NODE_EMPTY`, `NODE_SKINNED_MESH_NON_ROOT`).

## Doğrulama
- Khronos glTF Validator: `tabanca.glb` 0 hata / 0 uyarı; `tabanca-eller.glb` 0 hata.
- Three.js r160 `GLTFLoader`: iki dosya da hatasız yüklendi.
