// Claude Duet (23.12): 2026 oyuncusunun tabancası.
// Yunus: "canavar bizi kovalarken ona sıktığımızda 10-15 saniye sersemlesin, sonra kalkabilsin".
// Kıt cephane: tabancada 3 mermiyle başlanır, bölümlerde mermi kutuları bulunur (2'şer). [G] çek/indir, sol tık ateş.
// Vuruş Nöbetçi'yi 12 sn yere yığar; ıska ve atış sesi onu (ve kattaki her şeyi) üstüne çeker.
// Goji'nin gerçek modeli gelince GUN_MODEL'e yolu yazılır; o zamana kadar koddan çizilmiş bir tabanca görünür.
import * as THREE from 'three';

export const GUN_MODEL = null; // örn. 'silah/tabanca.glb' (assets/models altında)

export class Gun {
  constructor({ camera, audio }) {
    this.camera = camera; this.audio = audio;
    this.root = new THREE.Group(); this.root.name = 'tabanca';
    this.root.position.set(0.17, -0.17, -0.5);
    this.root.visible = false;
    camera.add(this.root);
    this.model = this._procedural();
    this.root.add(this.model);
    this.flash = this._muzzleFlash(); this.root.add(this.flash);
    this.drawn = false; this.amt = 0; this.kick = 0; this.flashT = 0; this.cool = 0;
  }

  _procedural() {
    const g = new THREE.Group();
    // Fener kameranın içinde, tabanca 40 cm önünde: ışıklı malzeme bembeyaz yanıyordu. Elde tutulan nesne için
    // ışıktan bağımsız, gölgesi dokuya işlenmiş koyu namlu çeliği (fener kapanınca kararır, ateşte parlar).
    const tex = (top, bot, grain) => {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const c = cv.getContext('2d');
      const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, top); gr.addColorStop(0.45, bot); gr.addColorStop(1, '#050505');
      c.fillStyle = gr; c.fillRect(0, 0, 64, 128);
      for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${grain},${Math.random() * 0.08})`; c.fillRect(Math.random() * 64, Math.random() * 128, 1 + Math.random() * 2, 1); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    const steel = new THREE.MeshBasicMaterial({ map: tex('#4a4e53', '#16181a', '200,205,210') });
    const worn = new THREE.MeshBasicMaterial({ map: tex('#7d8187', '#2c2e31', '230,230,230') });
    const grip = new THREE.MeshBasicMaterial({ map: tex('#2e2a26', '#121010', '90,80,70') });
    this.mats = [steel, worn, grip];
    const box = (w, h, d, m, x, y, z, rx = 0) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.rotation.x = rx; g.add(me); return me; };
    this.slide = box(0.032, 0.034, 0.19, steel, 0, 0.018, -0.02);
    box(0.034, 0.006, 0.17, worn, 0, 0.036, -0.02);            // sürgü üstü aşınmış kenar
    box(0.028, 0.022, 0.15, steel, 0, -0.008, -0.01);           // gövde
    box(0.03, 0.11, 0.046, grip, 0, -0.07, 0.055, 0.22);        // kabza
    const tg = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.003, 6, 12, Math.PI), steel); tg.rotation.set(Math.PI, Math.PI / 2, 0); tg.position.set(0, -0.022, 0.0); g.add(tg);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 10), new THREE.MeshBasicMaterial({ color: 0x050505 }));
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.018, -0.116); g.add(brl);
    box(0.004, 0.006, 0.006, worn, 0, 0.038, -0.105);           // arpacık
    box(0.016, 0.006, 0.006, worn, 0, 0.038, 0.065);            // gez
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    return g;
  }

  _muzzleFlash() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d'); const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.3, 'rgba(255,170,60,0.85)'); gr.addColorStop(1, 'rgba(255,90,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    sp.scale.set(0.08, 0.08, 1); sp.position.set(0, 0.018, -0.14); sp.visible = false;
    return sp;
  }

  // Goji'nin modeli: boyu ~0,2 m olacak biçimde ölçeklenir, namlu -z'ye döner
  useModel(gltf) {
    if (!gltf || !gltf.scene) return;
    const m = gltf.scene;
    const bb = new THREE.Box3().setFromObject(m), size = bb.getSize(new THREE.Vector3());
    const L = Math.max(size.x, size.y, size.z) || 1;
    m.scale.setScalar(0.2 / L);
    const c = bb.getCenter(new THREE.Vector3()).multiplyScalar(0.2 / L);
    m.position.sub(c);
    if (size.x > size.z) m.rotation.y = Math.PI / 2;
    m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    this.root.remove(this.model); this.model = m; this.root.add(m); this.slide = null;
  }

  update(dt, light = 1) {
    // ışık: fener açıkken ~1, kapalıyken loş; namlu alevi anında parlar
    const k = Math.min(1.8, 0.28 + light * 0.72 + (this.flashT > 0 ? 0.9 : 0));
    if (Math.abs(k - (this._k || 0)) > 0.01) { this._k = k; for (const m of this.mats || []) m.color.setScalar(k); }
    this.amt += ((this.drawn ? 1 : 0) - this.amt) * Math.min(1, dt * 10);
    this.root.visible = this.amt > 0.02;
    this.kick = Math.max(0, this.kick - dt * 5);
    this.cool = Math.max(0, this.cool - dt);
    const sway = performance.now() / 1000;
    this.root.position.set(0.17 + Math.sin(sway * 1.3) * 0.003, -0.17 - (1 - this.amt) * 0.25 + Math.sin(sway * 2.1) * 0.002 + this.kick * 0.02, -0.5 + this.kick * 0.05);
    this.root.rotation.set(this.kick * 0.35, 0.05, 0);
    if (this.slide) this.slide.position.z = -0.02 + this.kick * 0.03;
    if (this.flashT > 0) { this.flashT -= dt; this.flash.visible = this.flashT > 0; this.flash.material.rotation = Math.random() * 6; }
  }

  // ateş edildi (görsel); mermi ve vuruş main.js'te
  fire() { this.kick = 1; this.flashT = 0.05; this.flash.visible = true; this.cool = 0.45; }
  muzzleWorld(out) { return this.flash.getWorldPosition(out); }
}
