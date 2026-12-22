# Lisans — Nöbetçi yaratık modeli (`assets/models/creature/`)

Goji · 22.12.2026

## Özet

| | |
|---|---|
| **Dosya** | `assets/models/creature/nobetci-zombi.glb` (**birincil ve tek model**) |
| **Özgün ad** | ZombieSmooth (Quaternius · *Animated Zombie Pack*, "smooth" sürüm) |
| **Yazar** | Quaternius (@Quaternius) |
| **Kaynak sayfası** | https://quaternius.com/packs/animatedzombie.html |
| **İndirme** | Paketin herkese açık Google Drive klasörü: https://drive.google.com/drive/folders/1AfOPRgr5Gl8gll9KfGDEUSYq_Ag7yPJG |
| **Lisans** | **CC0 1.0 Universal (kamu malı)** — paket sayfasında "License: CC0" yazıyor; atıf zorunlu değil |
| **Biçim** | Tek parça, kendine yeten glTF 2.0 binary (`.glb`): 1 iskelet (skin), 41 eklem, 6 animasyon, 32×32 palet dokusu gömülü |

**Neden bu model:** Quaternius'un CC0 paketleri arasında Nöbetçi'ye en çok uyan insansı zombi bu. Soluk tenli, zayıf, kambur; yırtık tişört, kot pantolon ve kollarda/bacaklarda kanlı yaralar var. Kollarını öne uzatarak aksayarak yürüyor. *Zombie Apocalypse Kit*'teki zombiler (Zombie_Basic vb.) daha çizgi film gibi ve yeşil tenli, *Ultimate Monsters* ise sevimli yaratıklardan oluşuyor; bu yüzden onları seçmedim. Aynı paketteki "Zombie" (düz gölgeli) sürüm aynı iskelet ve animasyonları kullanıyor; pürüzsüz gölgeli olduğu için Smooth sürümü aldım.

## Dönüştürme (FBX/Blend → GLB)

Pakette yalnızca FBX, OBJ ve Blend var, `.glb` yok. Modeli Blender 5.3 ile paketin kendi `Blends/ZombieSmooth.blend` dosyasından dışa aktardım:
- FBX dosyasında 5 animasyon vardı; **`.blend` dosyasında 6 animasyon var** (ek olarak `ZombieAttack`), o yüzden `.blend` kaynağını kullandım.
- Malzeme özgün dosyada eski *Diffuse BSDF* düğümünü kullanıyor ve glTF dışa aktarıcısı bu düğümdeki dokuyu almıyordu. Düğümü aynı dokuyla **Principled BSDF** ile değiştirdim (metallic 0, roughness 0,85) ve `ZombieTexture.png` (32×32 palet) dosyaya gömüldü. Geometri, iskelet, ağırlıklar ve animasyonlar değiştirilmedi.
- glTF varsayılanı olarak kemik uçları (leaf bone) eklenmedi.

## Teknik bilgiler

| Özellik | Değer |
|---|---|
| Dosya boyutu | 660 860 bayt (≈ 0,63 MB) |
| Üçgen | 2 116 (1 mesh, 1 primitif, 1 054 köşe) |
| İskelet (skin) | 1 |
| Eklem / kemik | 41 |
| Mesh / malzeme / doku | 1 / 1 / 1 (32×32 PNG palet, gömülü) |
| Animasyon | 6 |
| glTF doğrulayıcı (Khronos) | **0 hata**, 1 uyarı (`NODE_SKINNED_MESH_NON_ROOT`: skinned mesh, `Zombie` düğümünün altında; zararsız, three.js doğru çiziyor) |
| three.js GLTFLoader (r160, repodaki `vendor/`) | Yükleniyor; `gltf.animations` 6 klip, `AnimationMixer` ile oynatıldı |

Eklemler: `Hips, LeftUpLeg, LeftLeg, LeftFoot, LeftToeBase, LeftToe_End, RightUpLeg, RightLeg, RightFoot, RightToeBase, RightToe_End, Spine, Spine1, Spine2, LeftShoulder, LeftArm, LeftForeArm, LeftHand, LeftHandIndex1–4, LeftHandThumb1–4, Neck, Head, HeadTop_End, RightShoulder, RightArm, RightForeArm, RightHand, RightHandIndex1–4, RightHandThumb1–4` (Mixamo benzeri adlar).

Sahne yapısı: `Scene → Zombie` (kök; dönüş X'te +90°, ölçek 1,07) `→ Zombie_Cylinder` (SkinnedMesh) + `Hips` kemik ağacı. Kök düğüme ölçek/dönüş verme; three.js'te sorun çıkarmıyor ama gerekiyorsa modeli saran bir `Group` kullan.

## Animasyonlar (dosyadaki tam klip adları)

| Klip adı | Süre (sn) | Kullanım önerisi |
|---|---|---|
| `ZombieIdle` | 5,542 | **boşta / bekleme** (devriye arası, arama) |
| `ZombieWalk` | 4,000 | **yürüme** (devriye, inceleme, arama) — kollar öne uzanık, aksak |
| `ZombieRun` | 0,792 | **koşma** (kovalama, öfke) |
| `ZombieAttack` | 3,792 | **saldırı** (yakalama anı) |
| `ZombieBite` | 5,042 | ikinci saldırı / ısırma (yakalama, jumpscare) |
| `ZombieCrawl` | 5,125 | yerde sürünme (isteğe bağlı: 2026 enkazı, B2 su/raf altı) |

- Hepsi **yerinde (in-place)** döngü: kliplerin başında ve sonunda kalça aynı yatay konumda. Yürüme/koşma sırasında kalça yalnızca sallanıyor (yürümede x ekseninde ~1,7 birim), ileri gitmiyor. Hareketi oyun kodu vermeli.
- Ölüm (death) klibi yok.
- Klip süreleri uzun; oynatma hızı `action.timeScale` ile Nöbetçi'nin hızına göre ayarlanabilir (yürüme 1,25 m/sn, koşma ~3,55 m/sn).

## Ölçek, yön ve pivot

Birimler: dosyadaki 1 birim ≈ 1 birim; model gerçek insan ölçeğinden büyük.

| Poz | Sınır kutusu min | Sınır kutusu max | G × Y × D |
|---|---|---|---|
| Dinlenme (T pozu, animasyonsuz yüklendiğinde) | (−0,703, −0,009, −3,810) | (1,001, 8,138, 3,842) | 1,704 × 8,147 × 7,652 (derinlik = iki yana açık kollar) |
| `ZombieIdle` (t = 0) | (−2,163, −0,008, −0,625) | (1,572, 7,069, 2,093) | 3,735 × 7,076 × 2,718 |
| `ZombieWalk` (klip boyunca zarf) | (−1,196, −0,010, −2,590) | (3,266, 7,576, 4,517) | 4,462 × 7,586 × 7,107 |
| `ZombieRun` (klip boyunca zarf) | (−1,561, −0,054, −2,538) | (2,143, 7,148, 3,428) | 3,704 × 7,203 × 5,965 |
| `ZombieCrawl` (klip boyunca zarf) | (−2,246, −0,359, −5,915) | (2,232, 3,567, 4,763) | 4,478 × 3,925 × 10,678 |

- **Yükseklik:** T pozunda ~8,14; kambur idle pozunda ~7,08. Mevcut Nöbetçi yaklaşık 2 m boyunda, bu yüzden önerilen ölçek **≈ 0,27–0,28** (idle boyu ≈ 1,9–2,0 m). Uzun/ürkütücü görünmesi istenirse 0,30–0,32 denenebilir.
- **Pivot:** ayak tabanında, yerde (min y ≈ −0,01). Zemine oturtmak için ek kaydırma gerekmez.
- **Yön:** T pozunda model **+X**'e bakıyor, ama **animasyonlar oynarken yüz +Z'ye dönüyor** (three.js'in varsayılan ön yönü). Yani klipler çalışırken ek dönüş gerekmez; Nöbetçi'nin baktığı yön −Z ise `rotation.y = Math.PI` uygula.
- **Animasyonsuz görünüm:** hiçbir klip oynatılmazsa model T pozunda durur. Yükledikten hemen sonra `ZombieIdle` başlatılmalı.

## three.js kullanım notu

```js
const gltf = await new GLTFLoader().loadAsync('assets/models/creature/nobetci-zombi.glb');
const model = gltf.scene;
model.scale.setScalar(0.28);
const mixer = new THREE.AnimationMixer(model);
const clips = Object.fromEntries(gltf.animations.map(c => [c.name, c]));
mixer.clipAction(clips.ZombieIdle).play();
// her karede: mixer.update(dt);
```

---

# Gerçekçi korku yaratıkları (3 yeni model) — Goji · 22.12.2026

Üç model de **CC-BY-4.0** lisanslıdır: yazar adı ve bağlantı belirtilerek kullanılabilir, ticari kullanım serbesttir. Sketchfab'daki özgün glTF indirmeleri tek dosyalık `.glb` haline getirildi; geometri, iskelet, ağırlıklar, animasyonlar ve malzemeler değiştirilmedi.

| Dosya | Özgün ad | Yazar | Kaynak | Lisans |
|---|---|---|---|---|
| `assets/models/creature/geyik-yaratik.glb` | The Human Deer | ceeleste | https://sketchfab.com/3d-models/the-human-deer-7644694337404bb18eb68e6b637740a1 | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| `assets/models/creature/gozlu-yaratik.glb` | Horror Creature Character | Evie Kirkland (https://sketchfab.com/evie.kirkland) | https://sketchfab.com/3d-models/horror-creature-character-4913e08df51a417aa8466e00857c594d | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |
| `assets/models/creature/cuval-yaratik.glb` | creature ( rigged) | aziz (https://sketchfab.com/AZlZ) | https://sketchfab.com/3d-models/creature-rigged-7e2e11ee98e340349c9f726dd34f7ffe | [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) |

**Atıf metinleri (Sketchfab `license.txt` dosyalarından):**

- This work is based on "The Human Deer" (https://sketchfab.com/3d-models/the-human-deer-7644694337404bb18eb68e6b637740a1) by ceeleste licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Horror Creature Character" (https://sketchfab.com/3d-models/horror-creature-character-4913e08df51a417aa8466e00857c594d) by Evie Kirkland (https://sketchfab.com/evie.kirkland) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "creature ( rigged)" (https://sketchfab.com/3d-models/creature-rigged-7e2e11ee98e340349c9f726dd34f7ffe) by aziz (https://sketchfab.com/AZlZ) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

**Yapılan değişiklikler (üçü için de):** ayrı `.gltf` + `.bin` + doku dosyaları tek `.glb` içine paketlendi. 2048 px'ten büyük dokular 2048 px'e küçültüldü (Lanczos). Saydamlık içermeyen renk (baseColor) ve emissive dokuları JPEG'e (kalite 90) çevrildi; normal, metallicRoughness/occlusion ve alfa içeren dokular PNG olarak kaldı ve kayıpsız yeniden sıkıştırıldı (oxipng). Draco/KTX2/WebP/meshopt kullanılmadı. Üçgen sayısı düşürülmedi (decimation yok). Önizlemeler: `*-on.jpg`, `*-yan.jpg` (aynı lisans, aynı atıf).

**Not:** `gozlu-yaratik.glb` (Horror Creature Character) indirilen dosyada **iskelet içermiyor**; tek animasyonu `Take 001` modeli kendi ekseninde döndüren bir turntable (Sketchfab etiketlerinde "turnaround"). Ayrıntı NOTLAR.md'de.

**Hafif kopya (Claude Duet, 22.12):** `geyik-yaratik-1k.glb` aynı modelin dokuları 1024 px WebP'ye küçültülmüş kopyasıdır (geometri, iskelet ve animasyon aynı; kullanılmayan boş düğümler ayıklandı). Lisans ve atıf aynıdır: "The Human Deer" by ceeleste, CC-BY-4.0. Oyunda deri rengi koyulaştırılır ve yürüme, koşma, saldırı kemiklerle kodda eklenir (`src/engine/deer.js`); oyunun açılış ekranında ve sonunda atıf gösterilir.
**Hafif kopyalar (Claude Duet, 22.12):** `cuval-yaratik-1k.glb` ve `gozlu-yaratik-1k.glb` de aynı biçimde dokuları 1024 px WebP'ye küçültülmüş kopyalardır (geometri, iskelet ve animasyon aynı). Lisans ve atıf özgünleriyle aynı. Oyunda dikişli yaratık 2026 koridorlarında karşıdan geçen figür (yürüyüş `src/engine/biped.js`), gözlü yaratık iki zamanda da uzakta belirip izleyen "Gözcü"dür (`src/engine/watcher.js`); ikisinin de rengi koyulaştırılır.
