// Claude Duet (23.12): saklanma dolapları.
// Yunus: "bizim de ondan saklanabilmek için bir dolaba ihtiyacımız var", "saklanırsak o uzaklaşabilir".
// 2026'da Nöbetçi'nin dolaştığı her bölüme, duvara yaslı sac personel dolapları konur. [E] ile girilir;
// içerideyken oyuncu görünmez ve duyulmaz. Nöbetçi girdiğini gördüyse kapının önüne gelip koklar,
// kapıya bir kez vurur ve sonra uzaklaşır. Konumlar dünyanın çarpışma kutularından otomatik bulunur.
import * as THREE from 'three';
import { ReachGrid, blockedFn } from './placement.js';

const D = 0.52, WID = 0.62, HGT = 1.92;

// bölüme özel öncelikli noktalar (kovalamanın yoğun olduğu yerler)
const PRIORITY = {
  1: [[0, 6], [-4, 12], [4, 3]],
  2: [[0, 4], [-4, 8], [4, -4]],
  3: [[0, 0], [-6, -4], [6, 4]],
  4: [[-5.5, -6], [-2, -4.5], [5.5, -6], [0, 7]], // kol/kilit odasında 2 dolap (Yunus 23.12)
  5: [[0, 6], [-6, 0], [6, 0]],
};
// Yunus (23.12): "canavardan kaçarken o dolabı bulmak için koşalım" — az dolap, kaçarken aranır
const COUNT = { 1: 3, 2: 3, 3: 3, 4: 4, 5: 3 };

let _tex = null;
function lockerTextures() {
  if (_tex) return _tex;
  const mk = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const paint = (g, w, h) => {
    g.fillStyle = '#323b36'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = Math.random(); g.fillStyle = `rgba(${v < 0.5 ? '20,24,22' : '150,160,150'},${0.03 + Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    for (let i = 0; i < 26; i++) { // pas akıntıları
      const x = Math.random() * w, y = Math.random() * h * 0.8, len = 40 + Math.random() * 180;
      const gr = g.createLinearGradient(x, y, x, y + len); gr.addColorStop(0, 'rgba(110,55,25,0.55)'); gr.addColorStop(1, 'rgba(110,55,25,0)');
      g.fillStyle = gr; g.fillRect(x, y, 2 + Math.random() * 5, len);
    }
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(190,200,190,${0.08 + Math.random() * 0.12})`; g.lineWidth = 1; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 20); g.stroke(); }
  };
  const door = mk(256, 768, (g, w, h) => {
    paint(g, w, h);
    const slats = (y0) => { for (let k = 0; k < 7; k++) { const y = y0 + k * 16; g.fillStyle = '#0c0e0d'; g.fillRect(48, y, w - 96, 8); g.fillStyle = 'rgba(200,210,200,0.25)'; g.fillRect(48, y + 8, w - 96, 2); } };
    slats(60); slats(h - 190);
    g.strokeStyle = 'rgba(15,18,16,0.7)'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = 'rgba(190,180,150,0.55)'; g.font = 'bold 54px monospace'; g.textAlign = 'center'; g.fillText(String(10 + Math.floor(Math.random() * 80)), w / 2, 300);
    g.fillStyle = 'rgba(30,30,28,0.9)'; g.fillRect(w - 64, h / 2 - 40, 18, 80);
  });
  const side = mk(256, 768, (g, w, h) => { paint(g, w, h); g.strokeStyle = 'rgba(15,18,16,0.5)'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); });
  _tex = { door, side };
  return _tex;
}

export class Lockers {
  constructor({ scene, audio }) {
    this.scene = scene; this.audio = audio;
    this.list = [];
    this.group = new THREE.Group(); this.group.name = 'saklanma-dolaplari';
    scene.add(this.group);
    this.world = null;
  }

  clear() {
    for (const lk of this.list) { if (this.world) { const i = this.world.colliders.indexOf(lk.collider); if (i >= 0) this.world.colliders.splice(i, 1); } }
    this.list = [];
    for (const ch of [...this.group.children]) { this.group.remove(ch); ch.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    this.world = null;
  }

  build(world, chapter, era, spawn, avoid = []) {
    this.clear();
    this.world = world;
    if (era !== 'future' || !world || !world.colliders || !world.colliders.length) return;
    const spots = this.place(world, chapter, spawn, [], avoid);
    for (const s of spots) this._add(s);
  }

  // ---------------------------------------------------------------- yerleştirme
  place(world, chapter, spawn, extraAnchors = [], avoid = []) {
    const exact = blockedFn(world, { pad: 0.01 });
    const grid = new ReachGrid(world, spawn);
    const doors = Object.values(world.doors || {}).map((d) => d.collider ? [(d.collider.minX + d.collider.maxX) / 2, (d.collider.minZ + d.collider.maxZ) / 2] : null).filter(Boolean);
    const its = (world.interactables || []).map((it) => [it.pos.x, it.pos.z]);
    const cands = [];
    const seen = new Set();
    for (let j = 0; j < grid.H; j += 2) for (let i = 0; i < grid.W; i += 2) {
      const c = j * grid.W + i; if (!grid.reach[c]) continue;
      const q = grid.at(i, j);
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let s = null;
        for (let t = 0.05; t <= 1.0; t += 0.05) if (exact(q.x - nx * t, q.z - nz * t)) { s = t; break; }
        if (s === null) continue;
        const cx = q.x - nx * (s - D / 2 - 0.02), cz = q.z - nz * (s - D / 2 - 0.02);
        const key = `${Math.round(cx * 5)},${Math.round(cz * 5)},${nx},${nz}`; if (seen.has(key)) continue; seen.add(key);
        const lx = -nz, lz = nx; // kapıya göre yan eksen
        let ok = true;
        // gövde boş mu
        for (const u of [-0.29, 0, 0.29]) for (const v of [-0.23, 0, 0.23]) if (exact(cx + lx * u + nx * v, cz + lz * u + nz * v)) { ok = false; break; }
        if (!ok) continue;
        // arkası boydan boya duvar
        for (const u of [-0.29, 0, 0.29]) if (!exact(cx + lx * u - nx * (D / 2 + 0.07), cz + lz * u - nz * (D / 2 + 0.07))) { ok = false; break; }
        if (!ok) continue;
        // önü açık (oyuncu çıkınca duracak, Nöbetçi koklayacak yer)
        for (const dd of [0.3, 0.65, 1.0, 1.35]) for (const u of [-0.42, 0, 0.42]) if (exact(cx + nx * (D / 2 + dd) + lx * u, cz + nz * (D / 2 + dd) + lz * u)) { ok = false; break; }
        if (!ok) continue;
        if (!grid.reachable(cx + nx * (D / 2 + 0.55), cz + nz * (D / 2 + 0.55))) continue;
        if (doors.some(([x, z]) => Math.hypot(x - cx, z - cz) < 1.9)) continue;
        if (its.some(([x, z]) => Math.hypot(x - cx, z - cz) < 1.4)) continue;
        if (Math.hypot(spawn.x - cx, spawn.z - cz) < 2.5) continue;
        if (avoid.some(([x, z]) => Math.hypot(x - cx, z - cz) < 1.7)) continue; // Nöbetçi'nin devriye düğümlerini kapatma
        cands.push({ x: cx, z: cz, nx, nz });
      }
    }
    const anchors = [...(PRIORITY[chapter] || []), ...extraAnchors, ...its];
    const chosen = [];
    const want = COUNT[chapter] || 5;
    const tryPick = (ax, az, maxD) => {
      const list = cands.filter((c) => { const d = Math.hypot(c.x - ax, c.z - az); return d < maxD && !chosen.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 5); })
        .sort((a, b) => Math.abs(Math.hypot(a.x - ax, a.z - az) - 2.5) - Math.abs(Math.hypot(b.x - ax, b.z - az) - 2.5));
      for (const c of list.slice(0, 12)) {
        const hw = Math.abs(c.nx) ? D / 2 : WID / 2, hd = Math.abs(c.nx) ? WID / 2 : D / 2;
        if (grid.tryBlock(c.x - hw, c.x + hw, c.z - hd, c.z + hd)) { chosen.push(c); return true; }
      }
      return false;
    };
    for (const [ax, az] of anchors) { if (chosen.length >= want) break; tryPick(ax, az, 7); }
    // hâlâ az ise haritaya yay: seçilmişlerden en uzak adaylar
    for (let k = 0; k < 40 && chosen.length < want; k++) {
      let best = null, bd = 0;
      for (const c of cands) { const d = Math.min(Math.hypot(c.x - spawn.x, c.z - spawn.z), ...chosen.map((o) => Math.hypot(o.x - c.x, o.z - c.z))); if (d > bd) { bd = d; best = c; } }
      if (!best || bd < 5) break;
      if (!tryPick(best.x, best.z, 0.01)) cands.splice(cands.indexOf(best), 1);
    }
    return chosen;
  }

  _add(s) {
    const T = lockerTextures();
    const body = new THREE.MeshStandardMaterial({ map: T.side, roughness: 0.78, metalness: 0.3 });
    const inner = new THREE.MeshStandardMaterial({ color: 0x0b0c0b, roughness: 0.9 });
    const doorMat = new THREE.MeshStandardMaterial({ map: T.door, roughness: 0.74, metalness: 0.3 });
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    g.rotation.y = Math.atan2(s.nx, s.nz); // yerel +z = kapı yönü
    const box = (w, h, d, m, x, y, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
    box(WID, HGT, 0.02, body, 0, HGT / 2 + 0.06, -D / 2 + 0.01);               // arka
    box(0.02, HGT, D, body, -WID / 2 + 0.01, HGT / 2 + 0.06, 0);                // yanlar
    box(0.02, HGT, D, body, WID / 2 - 0.01, HGT / 2 + 0.06, 0);
    box(WID, 0.02, D, body, 0, HGT + 0.06, 0);                                    // üst
    box(WID, 0.06, D, inner, 0, 0.03, 0);                                         // ayak
    box(WID - 0.04, HGT - 0.04, D - 0.04, inner, 0, HGT / 2 + 0.06, -0.01).castShadow = false; // içi karanlık
    const pivot = new THREE.Group(); pivot.position.set(-WID / 2 + 0.01, 0, D / 2); g.add(pivot);
    const door = new THREE.Mesh(new THREE.BoxGeometry(WID - 0.02, HGT - 0.02, 0.022), doorMat);
    door.position.set(WID / 2 - 0.01, HGT / 2 + 0.06, 0.011); door.castShadow = true; door.receiveShadow = true; pivot.add(door);
    // hafif eğik/yamuk dursun
    g.rotation.y += (Math.random() - 0.5) * 0.03;
    this.group.add(g);
    const hw = Math.abs(s.nx) ? D / 2 : WID / 2, hd = Math.abs(s.nx) ? WID / 2 : D / 2;
    const collider = { minX: s.x - hw, maxX: s.x + hw, minZ: s.z - hd, maxZ: s.z + hd, locker: true };
    this.world.colliders.push(collider);
    this.list.push({ id: this.list.length, x: s.x, z: s.z, nx: s.nx, nz: s.nz, group: g, pivot, door, collider, open: 0, openT: 0 });
  }

  // dünya çarpışma listesini yeniden kurarsa (raf kayması vb.) dolaplar kaybolmasın
  ensureColliders() {
    if (!this.world) return;
    for (const lk of this.list) if (!this.world.colliders.includes(lk.collider)) this.world.colliders.push(lk.collider);
  }

  // önünde durulan, bakılan dolap
  target(p, fwd) {
    let best = null, bs = -Infinity;
    for (const lk of this.list) {
      const fx = lk.x + lk.nx * (D / 2 + 0.45), fz = lk.z + lk.nz * (D / 2 + 0.45);
      const dist = Math.hypot(fx - p.x, fz - p.z);
      if (dist > 1.25) continue;
      const side = (p.x - lk.x) * lk.nx + (p.z - lk.z) * lk.nz; if (side < 0.2) continue;
      const dx = lk.x - p.x, dz = lk.z - p.z, dl = Math.hypot(dx, dz) || 1;
      const dot = (dx / dl) * fwd.x + (dz / dl) * fwd.z; if (dot < 0.4) continue;
      const sc = dot * 2 - dist; if (sc > bs) { bs = sc; best = lk; }
    }
    return best;
  }

  inside(lk) { return { x: lk.x + lk.nx * (D / 2 - 0.16), z: lk.z + lk.nz * (D / 2 - 0.16), yaw: Math.atan2(-lk.nx, -lk.nz) }; }
  front(lk, extra = 0) { return { x: lk.x + lk.nx * (D / 2 + 0.5 + extra), z: lk.z + lk.nz * (D / 2 + 0.5 + extra), yaw: Math.atan2(lk.nx, lk.nz) }; }

  swing(lk) { lk.openT = 0.55; }
  rattle(lk) { lk.rattle = 0.5; }

  update(dt) {
    this.ensureColliders();
    for (const lk of this.list) {
      if (lk.openT > 0) lk.openT -= dt;
      const want = lk.openT > 0 ? 1 : 0;
      lk.open += (want - lk.open) * Math.min(1, dt * (want ? 14 : 9));
      let r = -lk.open * 1.45;
      if (lk.rattle > 0) { lk.rattle -= dt; r -= Math.abs(Math.sin(lk.rattle * 60)) * 0.04 * lk.rattle; }
      lk.pivot.rotation.y = r;
    }
  }
}
