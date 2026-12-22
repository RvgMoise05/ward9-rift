# Doku Lisansları (`assets/textures/`)

Tüm dokular **Poly Haven** kaynaklıdır ve **CC0 1.0 Universal (kamu malı)** lisanslıdır: https://polyhaven.com/license — atıf zorunlu değildir, yine de yazarlar aşağıda belirtilmiştir.

Her klasörde 3 dosya var; hepsi Poly Haven API üzerinden indirilen **1024×1024 JPG** dosyalarıdır, yeniden sıkıştırılmadı/değiştirilmedi:

| Dosya | Poly Haven haritası | Three.js karşılığı | Renk uzayı |
|---|---|---|---|
| `diff.jpg` | Diffuse (albedo / renk) | `material.map` | `texture.colorSpace = THREE.SRGBColorSpace` |
| `nor_gl.jpg` | Normal, **OpenGL** düzeni (nor_gl) | `material.normalMap` | varsayılan (lineer, `NoColorSpace`) — sRGB YAPMA |
| `rough.jpg` | Roughness (ayrı gri tonlamalı pürüzlülük haritası; ARM değil) | `material.roughnessMap` | varsayılan (lineer) |

Not: Three.js `normalMap` OpenGL kuralını kullanır; bu yüzden `nor_dx` değil `nor_gl` indirildi.

## `hastane-fayans/`

- **Poly Haven kimliği / adı:** `worn_tile_floor` — Worn Tile Floor
- **Yazar:** Dimitrios Savva
- **Kaynak:** https://polyhaven.com/a/worn_tile_floor
- **Doğrudan dosyalar:** https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/worn_tile_floor/worn_tile_floor_diff_1k.jpg (aynı yolda `_nor_gl_1k` ve `_rough_1k`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük / biçim:** 1024×1024 JPG (diff ve nor_gl RGB, rough gri tonlama)
- **Boyutlar:** diff.jpg 847.890 bayt · nor_gl.jpg 555.083 bayt · rough.jpg 735.655 bayt · toplam 2.138.628 bayt
- **Kullanım önerisi:** Kirli, aşınmış, koyu gri kare fayans; derzleri belirgin. Koridor ve morg duvar/zeminleri.

Three.js eşlemesi: `diff.jpg` → `map`, `nor_gl.jpg` → `normalMap`, `rough.jpg` → `roughnessMap`.

## `catlak-beton/`

- **Poly Haven kimliği / adı:** `cracked_concrete` — Cracked Concrete
- **Yazar:** Dimitrios Savva
- **Kaynak:** https://polyhaven.com/a/cracked_concrete
- **Doğrudan dosyalar:** https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/cracked_concrete/cracked_concrete_diff_1k.jpg (aynı yolda `_nor_gl_1k` ve `_rough_1k`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük / biçim:** 1024×1024 JPG (diff ve nor_gl RGB, rough gri tonlama)
- **Boyutlar:** diff.jpg 849.369 bayt · nor_gl.jpg 828.538 bayt · rough.jpg 637.187 bayt · toplam 2.315.094 bayt
- **Kullanım önerisi:** Geniş çatlaklı, lekeli beton. B2–B5 bodrum duvar ve zeminleri.

Three.js eşlemesi: `diff.jpg` → `map`, `nor_gl.jpg` → `normalMap`, `rough.jpg` → `roughnessMap`.

## `dokulmus-siva/`

- **Poly Haven kimliği / adı:** `worn_plaster_wall` — Worn Plaster Wall
- **Yazar:** Dimitrios Savva
- **Kaynak:** https://polyhaven.com/a/worn_plaster_wall
- **Doğrudan dosyalar:** https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/worn_plaster_wall/worn_plaster_wall_diff_1k.jpg (aynı yolda `_nor_gl_1k` ve `_rough_1k`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük / biçim:** 1024×1024 JPG (diff ve nor_gl RGB, rough gri tonlama)
- **Boyutlar:** diff.jpg 750.361 bayt · nor_gl.jpg 680.164 bayt · rough.jpg 242.497 bayt · toplam 1.673.022 bayt
- **Kullanım önerisi:** Boyası/sıvası yer yer dökülmüş, altı görünen eski duvar. 2026 yıkık hastane duvarları.

Three.js eşlemesi: `diff.jpg` → `map`, `nor_gl.jpg` → `normalMap`, `rough.jpg` → `roughnessMap`.

## `pasli-metal/`

- **Poly Haven kimliği / adı:** `rusty_metal_sheet` — Rusty Metal Sheet
- **Yazar:** Amal Kumar
- **Kaynak:** https://polyhaven.com/a/rusty_metal_sheet
- **Doğrudan dosyalar:** https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rusty_metal_sheet/rusty_metal_sheet_diff_1k.jpg (aynı yolda `_nor_gl_1k` ve `_rough_1k`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük / biçim:** 1024×1024 JPG (diff ve nor_gl RGB, rough gri tonlama)
- **Boyutlar:** diff.jpg 793.031 bayt · nor_gl.jpg 409.291 bayt · rough.jpg 626.838 bayt · toplam 1.829.160 bayt
- **Kullanım önerisi:** Soluk mavi-gri boyası aşınmış, pas lekeli metal sac. Kapılar, dolaplar, borular, B5 makineleri.

Three.js eşlemesi: `diff.jpg` → `map`, `nor_gl.jpg` → `normalMap`, `rough.jpg` → `roughnessMap`.

## `eski-linolyum/`

- **Poly Haven kimliği / adı:** `old_linoleum_flooring_01` — Old Linoleum Flooring 01
- **Yazar:** Charlotte Baglioni
- **Kaynak:** https://polyhaven.com/a/old_linoleum_flooring_01
- **Doğrudan dosyalar:** https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/old_linoleum_flooring_01/old_linoleum_flooring_01_diff_1k.jpg (aynı yolda `_nor_gl_1k` ve `_rough_1k`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük / biçim:** 1024×1024 JPG (diff ve nor_gl RGB, rough gri tonlama)
- **Boyutlar:** diff.jpg 677.917 bayt · nor_gl.jpg 387.519 bayt · rough.jpg 461.548 bayt · toplam 1.526.984 bayt
- **Kullanım önerisi:** Sararmış, eski desenli linolyum zemin. 1986 klinik koridorları.

Three.js eşlemesi: `diff.jpg` → `map`, `nor_gl.jpg` → `normalMap`, `rough.jpg` → `roughnessMap`.

## `kuflu-siva/`

- **Poly Haven kimliği / adı:** `worn_mossy_plasterwall` — Worn Mossy Plasterwall
- **Yazar:** Amal Kumar
- **Kaynak:** https://polyhaven.com/a/worn_mossy_plasterwall
- **Doğrudan dosyalar:** https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/worn_mossy_plasterwall/worn_mossy_plasterwall_diff_1k.jpg (aynı yolda `_nor_gl_1k` ve `_rough_1k`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük / biçim:** 1024×1024 JPG (diff ve nor_gl RGB, rough gri tonlama)
- **Boyutlar:** diff.jpg 964.249 bayt · nor_gl.jpg 870.753 bayt · rough.jpg 635.042 bayt · toplam 2.470.044 bayt
- **Kullanım önerisi:** Küf/nem lekeli, kirli sıva duvar. 2026 nemli bodrum ve rutubetli odalar.

Three.js eşlemesi: `diff.jpg` → `map`, `nor_gl.jpg` → `normalMap`, `rough.jpg` → `roughnessMap`.

**Toplam `assets/textures/` (dokular):** 11.952.932 bayt (~11.4 MiB).

## Three.js kullanım örneği

```js
const tl = new THREE.TextureLoader();
function pbr(dir, repeat = 2) {
  const load = (f, srgb) => {
    const t = tl.load(`assets/textures/${dir}/${f}`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: load("diff.jpg", true), normalMap: load("nor_gl.jpg", false), roughnessMap: load("rough.jpg", false) };
}
const mats = new THREE.MeshStandardMaterial({ ...pbr("hastane-fayans"), roughness: 1 });
```

- Üç haritanın `repeat`/`offset`/`wrap` değerleri aynı olmalı.
- `roughnessMap` malzemenin `roughness` değeriyle çarpılır; `roughness: 1` bırakmak haritayı olduğu gibi kullanır.
- Paslı metalde `metalness` için ayrı harita yok; metalness sabit bir değerle (ör. 0.6–0.9) verilebilir. İstenirse ARM haritası ayrıca indirilebilir.
- Mevcut `upgradeSurfaces` / `surfaceMaps` (textures.js) prosedürel normal+pürüzlülük üretiyor; bu dosyalar onun yerine geçecek gerçek fotoğraf tabanlı haritalardır. Düşük kalitede bellek için yalnızca `diff.jpg` yüklenebilir.
---

## Gerçekçilik turu 2 — yeni doku setleri (Goji, 22.12.2026)

Kaynak: `VARLIK-ISTEGI.md`. ★ işaretli kahraman yüzeyler **4096×4096 (4K)**, diğerleri **2048×2048 (2K)**, hepsi JPG. Kaynaklar **ambientCG** (https://ambientcg.com) ve **Poly Haven** (https://polyhaven.com); ikisi de tüm varlıklarını **CC0 1.0 Universal** ile yayınlar (https://ambientcg.com/license · https://polyhaven.com/license). Dosyalar kaynaktan geldiği gibi, yeniden sıkıştırılmadan kondu. İlk turdaki 1K setler (`hastane-fayans`, `catlak-beton`, `dokulmus-siva`, `pasli-metal`, `eski-linolyum`, `kuflu-siva`) olduğu gibi duruyor.

Dosya adları ilk turla aynı: `diff.jpg`, `nor_gl.jpg`, `rough.jpg`; ek olarak kaynakta varsa `ao.jpg`, `disp.jpg` ve (yalnızca metal yüzeyde anlamlıysa) `metal.jpg`. `nor_gl` OpenGL düzenidir, `texture.colorSpace` varsayılan (lineer) kalmalı; yalnızca `diff.jpg` sRGB. `ao.jpg` için geometri ikinci UV (`uv1`) ister; kullanılmazsa atlanabilir. `disp.jpg` istenirse `displacementMap` olarak kullanılabilir.

### `soyulmus-boyali-hastane-duvari/` ★

- **İstekteki karşılığı:** ★ Soyulmuş boyalı hastane duvarı (yeşil/krem yağlı boya, alttan sıva görünen)
- **Kaynak:** ambientCG — Painted Plaster 011 (`PaintedPlaster011`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=PaintedPlaster011
- **Orijinal paket:** https://ambientcg.com/get?file=PaintedPlaster011_4K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 4096×4096 JPG
- **Dosyalar:** `ao.jpg` 11 586 324 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 14 503 065 bayt (renk (albedo) → `map`) · `disp.jpg` 5 334 993 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 37 616 521 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 7 622 612 bayt (pürüzlülük → `roughnessMap`) · toplam 76 663 515 bayt
- **Görünüm / kullanım önerisi:** Soluk yeşil yağlı boyası yer yer soyulmuş, altından kızıl/bej sıva görünen duvar. 1986 koridor ve koğuş duvarları.

### `eski-terrazzo-zemin/` ★

- **İstekteki karşılığı:** ★ Eski terrazzo ya da karo zemin (aşınmış, derzli)
- **Kaynak:** ambientCG — Terrazzo 019 M (`Terrazzo019M`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=Terrazzo019M
- **Orijinal paket:** https://ambientcg.com/get?file=Terrazzo019M_4K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 4096×4096 JPG
- **Dosyalar:** `diff.jpg` 17 517 836 bayt (renk (albedo) → `map`) · `disp.jpg` 11 702 768 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 15 117 680 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 7 373 593 bayt (pürüzlülük → `roughnessMap`) · toplam 51 711 877 bayt
- **Görünüm / kullanım önerisi:** Bej, iri taş parçalı eski terrazzo. Hastane koridor zeminleri.

### `eski-karo-zemin/`

- **İstekteki karşılığı:** ★ Eski terrazzo ya da karo zemin (aşınmış, derzli) — ikinci seçenek
- **Kaynak:** Poly Haven — Dirty Tiles (`dirty_tiles`)
- **Yazar:** Matterfield, Jenelle van Heerden
- **Kaynak sayfası:** https://polyhaven.com/a/dirty_tiles
- **Orijinal dosyalar:** `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2K/dirty_tiles/dirty_tiles_<harita>_2K.jpg` (harita: `diff`, `nor_gl`, `rough`, `ao`, `disp`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `ao.jpg` 1 021 945 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 2 480 535 bayt (renk (albedo) → `map`) · `disp.jpg` 540 234 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 2 687 646 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 2 291 811 bayt (pürüzlülük → `roughnessMap`) · toplam 9 022 171 bayt
- **Görünüm / kullanım önerisi:** Aşınmış, kirli derzli kare karo zemin. Terrazzoya alternatif karo seçeneği.

### `islak-yosunlu-beton/` ★

- **İstekteki karşılığı:** B2 ★ Islak, yosunlu beton zemin
- **Kaynak:** Poly Haven — Concrete Moss (`concrete_moss`)
- **Yazar:** Rob Tuytel
- **Kaynak sayfası:** https://polyhaven.com/a/concrete_moss
- **Orijinal dosyalar:** `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4K/concrete_moss/concrete_moss_<harita>_4K.jpg` (harita: `diff`, `nor_gl`, `rough`, `ao`, `disp`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 4096×4096 JPG
- **Dosyalar:** `ao.jpg` 1 707 736 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 10 793 558 bayt (renk (albedo) → `map`) · `disp.jpg` 1 923 220 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 13 809 866 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 5 284 384 bayt (pürüzlülük → `roughnessMap`) · toplam 33 518 764 bayt
- **Görünüm / kullanım önerisi:** Yeşil yosun/alg tutmuş nemli beton. B2 su basmış arşiv zemini, 2026 nemli zeminler.

### `akustik-kopuk/` ★

- **İstekteki karşılığı:** B3 ★ Akustik köpük / ses yalıtım paneli
- **Kaynak:** ambientCG — Acoustic Foam 002 (`AcousticFoam002`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=AcousticFoam002
- **Orijinal paket:** https://ambientcg.com/get?file=AcousticFoam002_4K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 4096×4096 JPG
- **Dosyalar:** `diff.jpg` 8 706 154 bayt (renk (albedo) → `map`) · `disp.jpg` 4 965 304 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 38 346 647 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 9 249 073 bayt (pürüzlülük → `roughnessMap`) · toplam 61 267 178 bayt
- **Görünüm / kullanım önerisi:** Siyah, kabartmalı (dalgalı) akustik köpük panel.

### `kapitone-duvar/` ★

- **İstekteki karşılığı:** B4 ★ Gerçek kapitone (dikişli, düğmeli vinil ya da deri) duvar dokusu
- **Kaynak:** ambientCG — Leather 009 (`Leather009`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=Leather009
- **Orijinal paket:** https://ambientcg.com/get?file=Leather009_4K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 4096×4096 JPG
- **Dosyalar:** `diff.jpg` 4 305 871 bayt (renk (albedo) → `map`) · `disp.jpg` 2 672 776 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 23 645 086 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 7 305 746 bayt (pürüzlülük → `roughnessMap`) · toplam 37 929 479 bayt
- **Görünüm / kullanım önerisi:** Siyah, düğmeli/dikişli kapitone deri. Tecrit hücresi duvarları (prosedürel kapitone dokunun yerine geçebilir).

### `akustik-asma-tavan/`

- **İstekteki karşılığı:** Akustik asma tavan plakası (lekeli, sarkmış)
- **Kaynak:** ambientCG — Office Ceiling 001 (`OfficeCeiling001`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=OfficeCeiling001
- **Orijinal paket:** https://ambientcg.com/get?file=OfficeCeiling001_2K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `ao.jpg` 3 545 410 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 405 322 bayt (renk (albedo) → `map`) · `disp.jpg` 2 963 236 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 8 380 590 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 1 048 224 bayt (pürüzlülük → `roughnessMap`) · toplam 16 342 782 bayt
- **Görünüm / kullanım önerisi:** Beyaz, delikli akustik asma tavan karoları ve taşıyıcı ızgara. Lekeler belirgin değil; leke için üstüne renk katmanı eklenebilir.

### `kirli-ham-beton/`

- **İstekteki karşılığı:** Kirli ham beton (2026 için ıslak, küflü)
- **Kaynak:** Poly Haven — Concrete Floor 02 (`concrete_floor_02`)
- **Yazar:** Rob Tuytel
- **Kaynak sayfası:** https://polyhaven.com/a/concrete_floor_02
- **Orijinal dosyalar:** `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2K/concrete_floor_02/concrete_floor_02_<harita>_2K.jpg` (harita: `diff`, `nor_gl`, `rough`, `ao`, `disp`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `ao.jpg` 1 692 305 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 3 310 792 bayt (renk (albedo) → `map`) · `disp.jpg` 438 795 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 935 810 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 1 417 673 bayt (pürüzlülük → `roughnessMap`) · toplam 7 795 375 bayt
- **Görünüm / kullanım önerisi:** Kirli, lekeli ham beton zemin.

### `boyali-paslanmis-celik/`

- **İstekteki karşılığı:** Boyalı ve paslanmış çelik (kapı, dolap)
- **Kaynak:** Poly Haven — Green Metal Rust (`green_metal_rust`)
- **Yazar:** Rob Tuytel
- **Kaynak sayfası:** https://polyhaven.com/a/green_metal_rust
- **Orijinal dosyalar:** `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2K/green_metal_rust/green_metal_rust_<harita>_2K.jpg` (harita: `diff`, `nor_gl`, `rough`, `ao`, `disp`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `ao.jpg` 1 488 796 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 787 402 bayt (renk (albedo) → `map`) · `disp.jpg` 1 013 126 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 357 436 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 690 649 bayt (pürüzlülük → `roughnessMap`) · toplam 4 337 409 bayt
- **Görünüm / kullanım önerisi:** Yeşil boyalı, yer yer paslanmış çelik.

### `boyali-paslanmis-celik-krem/`

- **İstekteki karşılığı:** Boyalı ve paslanmış çelik (kapı, dolap) — ikinci renk
- **Kaynak:** ambientCG — Painted Metal 010 (`PaintedMetal010`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=PaintedMetal010
- **Orijinal paket:** https://ambientcg.com/get?file=PaintedMetal010_2K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `ao.jpg` 2 475 544 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 4 133 418 bayt (renk (albedo) → `map`) · `disp.jpg` 1 306 845 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 6 385 222 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 1 867 473 bayt (pürüzlülük → `roughnessMap`) · toplam 16 168 502 bayt
- **Görünüm / kullanım önerisi:** Kirli beyaz/krem boyalı, pas lekeli metal.

### `duvar-fayansi/`

- **İstekteki karşılığı:** Duvar fayansı (beyaz, kırık, derzleri kararmış)
- **Kaynak:** ambientCG — Tiles 141 (`Tiles141`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=Tiles141
- **Orijinal paket:** https://ambientcg.com/get?file=Tiles141_2K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `diff.jpg` 4 702 545 bayt (renk (albedo) → `map`) · `disp.jpg` 898 608 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 3 616 167 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 2 415 771 bayt (pürüzlülük → `roughnessMap`) · toplam 11 633 091 bayt
- **Görünüm / kullanım önerisi:** Kirli, lekeli, derzleri kararmış beyaz/bej kare fayans. Kırık fayans görünümü yok.

### `curumus-karton/`

- **İstekteki karşılığı:** B2 Suda çürümüş karton
- **Kaynak:** ambientCG — Cardboard 001 (`Cardboard001`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=Cardboard001
- **Orijinal paket:** https://ambientcg.com/get?file=Cardboard001_2K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `diff.jpg` 5 168 213 bayt (renk (albedo) → `map`) · `disp.jpg` 1 992 911 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 6 890 267 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 2 335 319 bayt (pürüzlülük → `roughnessMap`) · toplam 16 386 710 bayt
- **Görünüm / kullanım önerisi:** Yırtılmış, üst katmanı soyulmuş, oluklu iç katmanı görünen karton.

### `laboratuvar-tezgahi/`

- **İstekteki karşılığı:** B3 Laboratuvar tezgâhı yüzeyi (fenolik/epoksi)
- **Kaynak:** ambientCG — Plastic 012 A (`Plastic012A`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=Plastic012A
- **Orijinal paket:** https://ambientcg.com/get?file=Plastic012A_2K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `diff.jpg` 2 165 397 bayt (renk (albedo) → `map`) · `disp.jpg` 3 519 641 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 8 382 954 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 2 816 264 bayt (pürüzlülük → `roughnessMap`) · toplam 16 884 256 bayt
- **Görünüm / kullanım önerisi:** Koyu gri-siyah mat yüzey (siyah plastik). Fenolik tezgâh için yakın karşılık.

### `celik-hucre-kapisi/`

- **İstekteki karşılığı:** B4 Çelik hücre kapısı
- **Kaynak:** ambientCG — Metal Plates 006 (`MetalPlates006`, Height field photogrammetry)
- **Yazar:** ambientCG (Lennart Demes ve ambientCG ekibi)
- **Kaynak sayfası:** https://ambientcg.com/view?id=MetalPlates006
- **Orijinal paket:** https://ambientcg.com/get?file=MetalPlates006_2K-JPG.zip (içinden `*_Color.jpg` → `diff.jpg`, `*_NormalGL.jpg` → `nor_gl.jpg`, `*_Roughness.jpg` → `rough.jpg`, `*_AmbientOcclusion.jpg` → `ao.jpg`, `*_Displacement.jpg` → `disp.jpg`, `*_Metalness.jpg` → `metal.jpg`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `diff.jpg` 2 132 182 bayt (renk (albedo) → `map`) · `disp.jpg` 738 703 bayt (yükseklik / displacement → `displacementMap`) · `metal.jpg` 171 958 bayt (metaliklik → `metalnessMap`) · `nor_gl.jpg` 3 505 435 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 1 742 286 bayt (pürüzlülük → `roughnessMap`) · toplam 8 290 564 bayt
- **Görünüm / kullanım önerisi:** Perçinli, baklava desenli koyu çelik levha.

### `endustriyel-boyali-zemin/`

- **İstekteki karşılığı:** B5 Endüstriyel boyalı zemin (sarı-siyah uyarı şeritli)
- **Kaynak:** Poly Haven — Painted Concrete (`painted_concrete`)
- **Yazar:** Dario Barresi, Dimitrios Savva
- **Kaynak sayfası:** https://polyhaven.com/a/painted_concrete
- **Orijinal dosyalar:** `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2K/painted_concrete/painted_concrete_<harita>_2K.jpg` (harita: `diff`, `nor_gl`, `rough`, `ao`, `disp`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `ao.jpg` 4 119 785 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 4 055 196 bayt (renk (albedo) → `map`) · `disp.jpg` 1 146 722 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 2 786 551 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 1 926 276 bayt (pürüzlülük → `roughnessMap`) · toplam 14 034 530 bayt
- **Görünüm / kullanım önerisi:** Yeşil boyalı, aşınmış endüstriyel beton zemin. Sarı-siyah uyarı şeridi YOK (CC0 kaynaklarda şeritli zemin bulunamadı).

### `pasli-sac/`

- **İstekteki karşılığı:** B5 Paslı sac
- **Kaynak:** Poly Haven — Rusty Metal 02 (`rusty_metal_02`)
- **Yazar:** Rob Tuytel
- **Kaynak sayfası:** https://polyhaven.com/a/rusty_metal_02
- **Orijinal dosyalar:** `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2K/rusty_metal_02/rusty_metal_02_<harita>_2K.jpg` (harita: `diff`, `nor_gl`, `rough`, `ao`, `disp`)
- **Lisans:** CC0 1.0 Universal
- **Çözünürlük:** 2048×2048 JPG
- **Dosyalar:** `ao.jpg` 2 103 272 bayt (ortam kapanması (AO) → `aoMap`) · `diff.jpg` 1 952 454 bayt (renk (albedo) → `map`) · `disp.jpg` 704 302 bayt (yükseklik / displacement → `displacementMap`) · `nor_gl.jpg` 1 307 478 bayt (normal (OpenGL) → `normalMap`) · `rough.jpg` 411 581 bayt (pürüzlülük → `roughnessMap`) · toplam 6 479 087 bayt
- **Görünüm / kullanım önerisi:** Paslı, yer yer boya kalıntılı sac.

**Bu turda eklenen 16 doku setinin toplamı:** 388 465 290 bayt (~388.5 MB).

**Bulunamayanlar (CC0):** ıslak zemin / su birikintisi için ayrı bir doku seti yok (Poly Haven ve ambientCG'de "ıslak zemin" malzemesi bulunamadı; ıslaklık, mevcut zemin dokularında pürüzlülüğü düşürüp ortam yansımasıyla yapılabilir). B5 için sarı-siyah uyarı şeritli zemin dokusu da bulunamadı; `endustriyel-boyali-zemin` şeritsiz boyalı zemindir.
