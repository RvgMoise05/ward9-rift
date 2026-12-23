// Claude Duet (23.12): yedek piller. Yunus: "Fener bitince oyun çok kötü oluyor, bölümlerde birkaç pil bulabilmeliyiz".
// Her bölümde, iki zamanda da 4 pil paketi: biri girişin birkaç metre ötesinde (karanlıkta mahsur kalınmasın),
// öbürleri haritaya yayılmış, duvar diplerinde. Alınan pil envantere girer; [R] ile fenere takılır.
import * as THREE from 'three';
import { ReachGrid, blockedFn, clearLine } from './placement.js';

let _lbl = null;
function labelTexture() {
  if (_lbl) return _lbl;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#1b1b1a'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#d8b02a'; g.fillRect(0, 0, 256, 44);
  g.fillStyle = '#111'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('ALKALİN', 128, 34);
  g.fillStyle = '#e8e2d0'; g.font = 'bold 40px sans-serif'; g.fillText('D · 1,5V', 128, 96);
  g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, 108, 256, 6);
  _lbl = new THREE.CanvasTexture(cv); _lbl.colorSpace = THREE.SRGBColorSpace;
  return _lbl;
}

export class Batteries {
  constructor({ scene, kind = 'pil' }) {
    this.scene = scene; this.kind = kind;
    this.group = new THREE.Group(); this.group.name = kind === 'mermi' ? 'mermi-kutulari' : 'piller';
    scene.add(this.group);
    this.list = [];
  }

  clear() {
    this.list = [];
    for (const ch of [...this.group.children]) { this.group.remove(ch); ch.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  }

  build(world, chapter, era, spawn, taken) {
    this.clear();
    if (!world || !world.colliders || !world.colliders.length) return;
    this.key = (this.kind === 'mermi' ? 'm' : '') + chapter + '-' + era;
    if (this.kind === 'mermi') {
      // mermi kutuları: girişten uzak, pillerle aynı yere düşmeyen 2 nokta (yalnızca 2026'da)
      if (era !== 'future') return;
      const spots = this.place(world, spawn, 6).slice(4, 6); // ilk 4 nokta pillerin
      spots.forEach((s, i) => { if (!taken.has(this.key + '-' + i)) this._add(s, i); });
      return;
    }
    const spots = this.place(world, spawn);
    spots.forEach((s, i) => { if (!taken.has(this.key + '-' + i)) this._add(s, i); });
  }

  place(world, spawn, n = 4) {
    const exact = blockedFn(world, { pad: 0.02 });
    const grid = new ReachGrid(world, spawn);
    const wet = (x, z) => typeof world.inWater === 'function' && world.inWater({ x, z });
    const its = (world.interactables || []).map((it) => [it.pos.x, it.pos.z]);
    const cands = [];
    for (let j = 0; j < grid.H; j += 2) for (let i = 0; i < grid.W; i += 2) {
      const c = j * grid.W + i; if (!grid.reach[c]) continue;
      const q = grid.at(i, j);
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let s = null;
        for (let t = 0.05; t <= 0.6; t += 0.05) if (exact(q.x - nx * t, q.z - nz * t)) { s = t; break; }
        if (s === null) continue;
        const x = q.x - nx * (s - 0.12), z = q.z - nz * (s - 0.12);
        if (exact(x, z) || wet(x, z)) continue;
        if (its.some(([ix, iz]) => Math.hypot(ix - x, iz - z) < 0.8)) continue;
        cands.push({ x, z, rot: Math.atan2(nx, nz) + (Math.random() - 0.5) * 0.6, d: Math.hypot(x - spawn.x, z - spawn.z) });
        break;
      }
    }
    const out = [];
    // 1) girişe yakın, girişten düz görüşle ulaşılan bir pil (fener biterse herkes buraya dönebilir)
    const near = cands.filter((c) => c.d > 2.5 && c.d < 8 && clearLine(world, spawn.x, spawn.z, c.x, c.z, 0.25)).sort((a, b) => Math.abs(a.d - 4.5) - Math.abs(b.d - 4.5));
    if (near.length) out.push(near[0]);
    else if (cands.length) out.push([...cands].sort((a, b) => a.d - b.d)[0]);
    // 2) kalanlar: seçilenlerden en uzak noktalar (haritaya yayılsın)
    while (out.length < n && cands.length) {
      let best = null, bd = 0;
      for (const c of cands) { const d = Math.min(...out.map((o) => Math.hypot(o.x - c.x, o.z - c.z))); if (d > bd) { bd = d; best = c; } }
      if (!best || bd < 4) break;
      out.push(best);
    }
    return out;
  }

  _add(s, i) {
    if (this.kind === 'mermi') return this._addAmmo(s, i);
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z); g.rotation.y = s.rot;
    const lbl = labelTexture();
    const cellMat = new THREE.MeshStandardMaterial({ map: lbl, roughness: 0.45, metalness: 0.2, emissive: 0x2a2208, emissiveIntensity: 0.6 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.3, metalness: 0.9 });
    // iki D pil, yan yana yatık + karton tabla
    for (const off of [-0.036, 0.036]) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 20), cellMat);
      cyl.rotation.z = Math.PI / 2; cyl.position.set(0, 0.036, off); cyl.castShadow = true; g.add(cyl);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 12), capMat);
      cap.rotation.z = Math.PI / 2; cap.position.set(0.056, 0.036, off); g.add(cap);
    }
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.008, 0.17), new THREE.MeshStandardMaterial({ color: 0x6e5a3a, roughness: 0.9 }));
    card.position.y = 0.004; card.receiveShadow = true; g.add(card);
    this.group.add(g);
    this.list.push({ id: this.key + '-' + i, pos: new THREE.Vector3(s.x, 0.05, s.z), group: g });
  }

  // 9 mm mermi kutusu: karton kutu, kapağı açık, içinde pirinç kovanlar
  _addAmmo(s, i) {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z); g.rotation.y = s.rot;
    const card = new THREE.MeshStandardMaterial({ color: 0x5b4a2c, roughness: 0.85, emissive: 0x140e04, emissiveIntensity: 0.5 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.07), card); box.position.y = 0.02; box.castShadow = true; g.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.004, 0.07), card); lid.position.set(0, 0.06, -0.05); lid.rotation.x = -1.1; g.add(lid);
    const brass = new THREE.MeshStandardMaterial({ color: 0xb08d3c, metalness: 0.9, roughness: 0.3, emissive: 0x2a1c05, emissiveIntensity: 0.6 });
    for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.02, 8), brass);
      c.position.set(-0.03 + a * 0.02, 0.046, -0.018 + b * 0.018); g.add(c);
    }
    const loose = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.02, 8), brass); loose.rotation.z = Math.PI / 2; loose.position.set(0.08, 0.005, 0.03); g.add(loose);
    this.group.add(g);
    this.list.push({ id: this.key + '-' + i, pos: new THREE.Vector3(s.x, 0.05, s.z), group: g });
  }

  target(p, fwd) {
    let best = null, bs = -Infinity;
    for (const b of this.list) {
      const dx = b.pos.x - p.x, dz = b.pos.z - p.z, dist = Math.hypot(dx, dz);
      if (dist > 1.6) continue;
      const dot = dist > 0.01 ? (dx / dist) * fwd.x + (dz / dist) * fwd.z : 1;
      if (dot < 0.55) continue;
      const sc = dot * 2 - dist; if (sc > bs) { bs = sc; best = b; }
    }
    return best;
  }

  take(b) {
    const i = this.list.indexOf(b); if (i < 0) return;
    this.list.splice(i, 1);
    this.group.remove(b.group); b.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }

  // fener bitmiş, yedek yok, haritada pil kalmamışsa: girişteki pili geri koy (asla karanlıkta mahsur kalınmasın)
  restoreNearest(world, spawn, taken) {
    const spots = this.place(world, spawn);
    if (!spots.length) return false;
    const id = this.key + '-0';
    taken.delete(id);
    if (!this.list.some((b) => b.id === id)) this._add(spots[0], 0);
    return true;
  }
}

// Claude Duet (23.12, Yunus: "yakalanınca envanterimizdekiler yere düşebilir, öldüğümüz yerden alabilmeliyiz"):
// yakalanınca yedek piller ve mermiler yakalandığın yere saçılır; geri dönüp [E] ile toplanır.
export class DropBags {
  constructor({ scene }) {
    this.group = new THREE.Group(); this.group.name = 'dusen-esyalar';
    scene.add(this.group);
    this.list = [];
    this.helper = new Batteries({ scene: new THREE.Group() });
    this.ammoHelper = new Batteries({ scene: new THREE.Group(), kind: 'mermi' });
  }
  clear() { this.list = []; for (const c of [...this.group.children]) this.group.remove(c); }
  drop(x, z, bat, ammo) {
    if (bat <= 0 && ammo <= 0) return null;
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const put = (h, dx, dz, rot) => { h.clear(); h.key = 'dusen'; h._add({ x: dx, z: dz, rot }, 0); const m = h.list[0].group; h.group.remove(m); g.add(m); };
    if (bat > 0) put(this.helper, 0.12, 0.05, Math.random() * 6);
    if (ammo > 0) put(this.ammoHelper, -0.14, -0.08, Math.random() * 6);
    // devrik fener ışığı gibi soluk bir parıltı: karanlıkta yerini bulabilsin
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,150,0.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(0.5, 0.5, 1); glow.position.y = 0.06; g.add(glow);
    this.group.add(g);
    const bag = { pos: new THREE.Vector3(x, 0.05, z), group: g, glow, bat, ammo, t: Math.random() * 6 };
    this.list.push(bag);
    return bag;
  }
  update(dt) { for (const b of this.list) { b.t += dt; b.glow.material.opacity = 0.5 + Math.sin(b.t * 2.2) * 0.3; } }
  target(p, fwd) {
    let best = null, bs = -Infinity;
    for (const b of this.list) {
      const dx = b.pos.x - p.x, dz = b.pos.z - p.z, dist = Math.hypot(dx, dz);
      if (dist > 1.7) continue;
      const dot = dist > 0.01 ? (dx / dist) * fwd.x + (dz / dist) * fwd.z : 1;
      if (dot < 0.45) continue;
      const sc = dot * 2 - dist; if (sc > bs) { bs = sc; best = b; }
    }
    return best;
  }
  take(b) { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); this.group.remove(b.group); }
}
