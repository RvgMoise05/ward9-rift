// Claude Duet (23.12): 2026 oyuncusunun tabancası.
// Yunus: "canavar bizi kovalarken ona sıktığımızda 10-15 saniye sersemlesin, sonra kalkabilsin".
// Kıt cephane: tabancada 3 mermiyle başlanır, bölümlerde mermi kutuları bulunur (2'şer). [G] çek/indir, sol tık ateş.
// Vuruş Nöbetçi'yi 12 sn yere yığar; ıska ve atış sesi onu (ve kattaki her şeyi) üstüne çeker.
// Goji'nin gerçek modeli gelince GUN_MODEL'e yolu yazılır; o zamana kadar koddan çizilmiş bir tabanca görünür.
import * as THREE from 'three';

export const GUN_MODEL = null; // tek başına tabanca (kolsuz); kollu model varsa o kullanılır
// Goji (Tur 4): "Makarov PM FPS animations" (Cransh; Makarov @Bexxie, eller @bumstrum; CC BY 4.0), dokular 1K'ya indirildi
export const ARMS_MODEL = 'silah/tabanca-eller-1k.glb';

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

  // birinci şahıs kollar + tabanca, 5 animasyon (bekleme, yürüme, ateş, hızlı/tam şarjör değiştirme)
  useArms(gltf, THREE_) {
    if (!gltf || !gltf.scene || this.arms) return;
    const S = 0.42; // modelin ölçeği (gerçek boy ~2,5 kat)
    const holder = new THREE.Group(); holder.name = 'tabanca-kollar';
    const m = gltf.scene;
    holder.add(m);
    holder.scale.setScalar(S);
    holder.rotation.y = Math.PI;            // model +Z'ye bakıyor, kamera -Z'ye
    holder.position.set(0.045, -0.54 * S - 0.045, 0.02); // modelin "Head_Cam" kemiği kameranın yerine; biraz sağa/aşağı
    // Fener kameranın içinde, kollar 30 cm önünde: doğrudan ışık bembeyaz yakıyordu. Doğrudan ışığa tepkiyi kıs,
    // görünürlüğü dokunun kendisinden (fenerin genel ışığıyla orantılı) ver.
    this.armMats = [];
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
      const mt = o.material; if (!mt) return;
      mt.envMapIntensity = 0.2;
      if (mt.color) mt.color.multiplyScalar(0.09);
      if (mt.map && mt.emissive) { mt.emissive.set(0xffffff); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0.2; }
      this.armMats.push(mt);
    });
    const mixer = new THREE.AnimationMixer(m);
    const act = {};
    for (const c of gltf.animations || []) act[c.name.replace(/^Rig\|MK_/, '').toLowerCase()] = mixer.clipAction(c);
    for (const k of ['shot', 'reloadfast', 'reloadfull']) if (act[k]) { act[k].setLoop(THREE.LoopOnce, 1); act[k].clampWhenFinished = true; }
    this.arms = { holder, mixer, act, cur: null, once: 0 };
    this._play('idle', 0);
    // namlu alevi: tabancanın ağzı (bekleme pozunda)
    this.root.remove(this.flash); holder.add(this.flash);
    this.flash.position.set(-0.085, 0.57, 1.86); this.flash.scale.set(0.2, 0.2, 1);
    this.root.remove(this.model); this.model = holder; this.root.add(holder);
    this.root.position.set(0, 0, 0); this.slide = null;
    this.mats = []; // ışık çarpanı yalnızca geçici modelde
  }

  _play(name, fade = 0.15) {
    const A = this.arms; if (!A) return;
    const a = A.act[name]; if (!a || A.cur === a) return;
    a.reset(); a.play();
    if (A.cur) A.cur.crossFadeTo(a, fade, false); 
    A.cur = a;
  }

  reload() { if (this.arms && this.arms.act.reloadfast) { this._play('reloadfast', 0.1); this.arms.once = this.arms.act.reloadfast.getClip().duration; } }

  update(dt, light = 1, moving = false) {
    if (this.arms) {
      const A = this.arms;
      A.mixer.update(dt);
      const k = 0.06 + light * 0.2 + (this.flashT > 0 ? 0.12 : 0);
      if (Math.abs(k - (this._ak || 0)) > 0.005) { this._ak = k; for (const mt of this.armMats) mt.emissiveIntensity = k; }
      if (A.once > 0) { A.once -= dt; if (A.once <= 0) this._play(moving ? 'walk' : 'idle', 0.2); }
      else this._play(moving ? 'walk' : 'idle', 0.25);
      this.amt += ((this.drawn ? 1 : 0) - this.amt) * Math.min(1, dt * 10);
      this.root.visible = this.amt > 0.02;
      this.root.position.set(0, -(1 - this.amt) * 0.35, 0);
      this.cool = Math.max(0, this.cool - dt);
      if (this.flashT > 0) { this.flashT -= dt; this.flash.visible = this.flashT > 0; this.flash.material.rotation = Math.random() * 6; }
      return;
    }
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
  fire() {
    this.kick = 1; this.flashT = 0.05; this.flash.visible = true; this.cool = 0.45;
    if (this.arms && this.arms.act.shot) { const a = this.arms.act.shot; this.arms.cur = null; this._play('shot', 0.03); this.arms.once = a.getClip().duration; }
  }
  muzzleWorld(out) { return this.flash.getWorldPosition(out); }
}
