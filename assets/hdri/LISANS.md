# HDRI Lisansı (`assets/hdri/`)

| Alan | Değer |
|---|---|
| Dosya | `hastane-ortam-1k.hdr` |
| Poly Haven kimliği / adı | `creepy_bathroom` — Creepy Bathroom |
| Yazar | Greg Zaal |
| Kaynak | https://polyhaven.com/a/creepy_bathroom |
| Doğrudan dosya | https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/creepy_bathroom_1k.hdr |
| Lisans | CC0 1.0 Universal (https://polyhaven.com/license) |
| Biçim | Radiance HDR / RGBE (`.hdr`), 1024×512 |
| Boyut | 1.639.848 bayt (~1.56 MiB) |

Karanlık, terk edilmiş, fayanslı bir iç mekân (bodrum/banyo); loş, yer yer kırmızımsı ışık ve pencerelerden gelen soluk gün ışığı var. Metal dolap, ıslak zemin ve cam yüzeylerde gerçekçi ortam yansıması için seçildi.

## Three.js kullanımı

`RGBELoader` şu an `vendor/three-addons/` içinde yok; three.js ile aynı sürümden `examples/jsm/loaders/RGBELoader.js` eklenmeli (three.js MIT).

```js
import { RGBELoader } from '../../vendor/three-addons/loaders/RGBELoader.js';

new RGBELoader().load('assets/hdri/hastane-ortam-1k.hdr', (hdr) => {
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(hdr).texture;
  scene.environment = env;          // yalnızca yansımalar; arka plan olarak kullanma (karanlığı bozar)
  hdr.dispose(); pmrem.dispose();
});
scene.environmentIntensity = 0.3;   // ortam çok parlamasın diye düşük tut
```

- Yansıma gücü malzeme bazında `material.envMapIntensity` ile ayarlanabilir (metal/ıslak zemin yüksek, sıva düşük).
- Arka plan (`scene.background`) olarak kullanılması önerilmez; oyun karanlık kalmalı.
