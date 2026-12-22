// ============================================================================
// src/engine/assets.js — Gerçekçi varlık kütüphanesi (Claude Duet, 22.12)
// Goji'nin indirdiği CC0 varlıkları (assets/, lisanslar her klasörün LISANS.md'sinde)
// gerektiğinde, bölüm bölüm yükler ve önbellekte tutar:
//   - 3B modeller: Yüksek kalitede assets/models/512/ (512 piksel WebP doku, sadeleştirilmiş
//     geometri, toplam ~14 MB), Çok yüksek kalitede assets/models/ (1024 piksel özgün dosyalar)
//   - fotoğraf dokuları: assets/textures/<set>/ (Yüksek: *_512.webp, Çok yüksek: *.jpg)
//   - ortam ışığı (HDRI): assets/hdri/hastane-ortam-1k.hdr → yalnızca metal ve camdaki yansımalar
//   - sesler: assets/audio/
// Düşük kalitede hiçbiri yüklenmez.
// ============================================================================
import * as THREE from 'three';

const BASE = new URL('../../assets/', import.meta.url).href;
const ADDONS = '../../vendor/three-addons/';

export class AssetLib {
  constructor(renderer) {
    this.renderer = renderer;
    this._gltf = new Map();
    this._pbr = new Map();
    this._snd = new Map();
    this._env = null;
    this._loaders = null;
  }

  get supported() {
    const r = this.renderer;
    return !!(r && r.capabilities && r.capabilities.isWebGL2 && typeof fetch === 'function');
  }

  async _ldr() {
    if (!this._loaders) {
      this._loaders = (async () => {
        const [G, R] = await Promise.all([import(ADDONS + 'loaders/GLTFLoader.js'), import(ADDONS + 'loaders/RGBELoader.js')]);
        return { gltf: new G.GLTFLoader(), rgbe: new R.RGBELoader(), tex: new THREE.TextureLoader() };
      })();
    }
    return this._loaders;
  }

  /** Model sahnesi (önbellekli). quality: 'yuksek' | 'ultra' */
  model(name, quality = 'yuksek') {
    const key = quality + '/' + name;
    if (!this._gltf.has(key)) {
      const url = BASE + 'models/' + (quality === 'ultra' ? '1k/' : '512/') + name + '.glb'; // Çok yüksek: 1K dokulu, Yüksek: 512 (kaynak 2K'lar repoda)
      this._gltf.set(key, this._ldr().then((L) => new Promise((res, rej) => L.gltf.load(url, (g) => res(g.scene), undefined, rej))).catch((e) => {
        console.warn('Model yüklenemedi:', name, e && e.message); return null;
      }));
    }
    return this._gltf.get(key);
  }

  /** İskeletli, animasyonlu model (sahne + klipler); kopyalanmaz, tek örnek */
  rigged(path) {
    const key = 'rig/' + path;
    if (!this._gltf.has(key)) {
      this._gltf.set(key, this._ldr().then((L) => new Promise((res, rej) => L.gltf.load(BASE + 'models/' + path, res, undefined, rej))).catch((e) => {
        console.warn('Model yüklenemedi:', path, e && e.message); return null;
      }));
    }
    return this._gltf.get(key);
  }

  /** Fotoğraf doku seti: { map, normalMap, roughnessMap, mean } */
  pbr(set, quality = 'yuksek') {
    const key = quality + '/' + set;
    if (!this._pbr.has(key)) {
      const sfx = quality === 'ultra' ? '_2k.webp' : '_1k.webp'; // Çok yüksek: 2K, Yüksek: 1K (kaynak 2K/4K JPG'ler repoda)
      const p = this._ldr().then(async (L) => {
        const load = (f, srgb) => new Promise((res, rej) => L.tex.load(BASE + 'textures/' + set + '/' + f + sfx, (t) => {
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          if (srgb) t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = Math.min(16, this.renderer.capabilities.getMaxAnisotropy());
          res(t);
        }, undefined, rej));
        const [map, normalMap, roughnessMap] = await Promise.all([load('diff', true), load('nor_gl', false), load('rough', false)]);
        // ortalama parlaklık (ayrıntı katmanı rengi kaydırmasın diye)
        let mean = 0.45;
        try {
          const c = document.createElement('canvas'); c.width = c.height = 32;
          const x = c.getContext('2d'); x.drawImage(map.image, 0, 0, 32, 32);
          const d = x.getImageData(0, 0, 32, 32).data; let s = 0;
          for (let i = 0; i < d.length; i += 4) s += (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          mean = s / (d.length / 4);
        } catch (e) { /* önemli değil */ }
        return { map, normalMap, roughnessMap, mean };
      }).catch((e) => { console.warn('Doku yüklenemedi:', set, e && e.message); return null; });
      this._pbr.set(key, p);
    }
    return this._pbr.get(key);
  }

  /** Ortam ışığı (PMREM) */
  env() {
    if (!this._env) {
      this._env = this._ldr().then((L) => new Promise((res, rej) => L.rgbe.load(BASE + 'hdri/hastane-ortam-1k.hdr', (hdr) => {
        const pm = new THREE.PMREMGenerator(this.renderer);
        const t = pm.fromEquirectangular(hdr).texture;
        hdr.dispose(); pm.dispose();
        res(t);
      }, undefined, rej))).catch((e) => { console.warn('HDRI yüklenemedi:', e && e.message); return null; });
    }
    return this._env;
  }

  /** Ses tamponu (AudioBuffer) */
  sound(name, ctx) {
    if (!this._snd.has(name)) {
      this._snd.set(name, fetch(BASE + 'audio/' + name).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej)))
        .catch((e) => { console.warn('Ses yüklenemedi:', name, e && e.message); return null; }));
    }
    return this._snd.get(name);
  }
}
