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