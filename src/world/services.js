// ============================================================================
// src/world/services.js — Tavan tesisatı: borular, havalandırma kanalları, tavan pervanesi
// (Claude Duet, 22.12, kalite turu 3)
//
// Goji'nin CC0 modüler kitlerinden (assets/models/: boru-vana-seti, havalandirma-kanali-*,
// tavan-pervanesi; Poly Haven / Quaternius, bkz. LISANS.md) parça geometrileri alınır ve duvar
// boyunca tavanın hemen altına döşenir. Hepsi oyuncunun başının çok üstünde, çarpışmasız.
//
// Yer seçimi:
//  - her katı çarpışma kutusunun dört yüzü boyunca 0,25 m adımlarla yürünür; o noktada zemin
//    düz, tavan yeterince yüksek ve duvar gerçekten orada olmalı (ışınla ölçülür)
//  - borunun geçeceği hacim başka hiçbir modelle (lamba, tabela, dolap üstü, duvar köşesi)
//    kesişmemeli; kesişirse hat orada biter
//  - bitişik geçerli noktalar bir hat olur; 2,5 m'den kısa hatlar atılır
// 2026'da hatlarda kopuk parçalar, eksik kelepçeler ve hafif sarkmalar olur.
// Parçalar InstancedMesh ile çizilir (bölüm başına birkaç çizim çağrısı).
// ============================================================================
import * as THREE from 'three';

// bölüm başına: boru hattı sayısı, ince boru eşlik etsin mi, kanal türü ve sayısı, pervane sayısı
const PLAN = {
  1: { pipes: 6, thin: true, duct: null, ducts: 0, fans: 2 },
  2: { pipes: 7, thin: true, duct: 'rect', ducts: 3, fans: 0 },
  3: { pipes: 5, thin: true, duct: 'round', ducts: 2, fans: 1 },
  4: { pipes: 5, thin: false, duct: 'round', ducts: 1, fans: 2 },
  5: { pipes: 8, thin: true, duct: 'rect', ducts: 3, fans: 0 },
};

// Modeldeki bir düğümden parça geometrisi: ekseni +Y'ye çevrilmiş, kesit merkezi orijinde.
// axis: düğümün modeldeki uzun ekseni; along: o eksendeki merkez (uzunluğun ortası)
function partGeo(node, axis, origin) {
  const mesh = node.isMesh ? node : node.getObjectByProperty('isMesh', true);
  if (!mesh) return null;
  mesh.updateWorldMatrix(true, false);
  const g = mesh.geometry.clone();
  g.applyMatrix4(mesh.matrixWorld);
  g.computeBoundingBox();
  const b = g.boundingBox, c = origin || b.getCenter(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  if (axis === 'x') g.rotateZ(Math.PI / 2);      // X → Y
  else if (axis === 'z') g.rotateX(-Math.PI / 2); // Z → Y
  g.computeBoundingBox();
  const s = g.boundingBox.getSize(new THREE.Vector3());
  return { geo: g, mat: mesh.material, len: s.y, size: s };
}

export async function dressServices(ctx) {
  const { world, chapter, era, lib, quality, group, solid, inSolid, floorAt, ceilAt, rand, env, opts = {} } = ctx;
  const plan = PLAN[chapter];
  if (!plan) return 0;
  // zamana özgü küçük farklar (kopuk boru, eksik kelepçe): iki zamanda yerler aynı, ayrıntı farklı
  let _e = (chapter * 2654435761 + (era === 'past' ? 11 : 23)) >>> 0;
  const er = () => { _e = (_e * 1664525 + 1013904223) >>> 0; return _e / 4294967296; };
  const past = era === 'past';
  const need = ['boru-vana-seti'];
  if (plan.duct === 'rect') need.push('havalandirma-kanali-dikdortgen');
  if (plan.duct === 'round') need.push('havalandirma-kanali-yuvarlak');
  if (plan.fans) need.push('tavan-pervanesi');
  const scenes = await Promise.all(need.map((n) => lib.model(n, quality)));
  if (ctx.stale && ctx.stale()) return 0;
  const S = {}; need.forEach((n, i) => { S[n] = scenes[i]; });
  const kit = S['boru-vana-seti'];
  if (!kit) return 0;
  kit.updateMatrixWorld(true);
  const P = {
    pipe: partGeo(kit.getObjectByName('pipe_200cm_metal'), 'y'),
    thin: partGeo(kit.getObjectByName('pipe_thin_200cm_metal'), 'x'),
    clamp: partGeo(kit.getObjectByName('pipe_support_metal'), 'y'),
    valve: partGeo(kit.getObjectByName('pipe_chamber_small_metal'), 'y'),
  };
  if (!P.pipe || !P.clamp) return 0;
  // kelepçenin merkezi borunun ekseninde olmalı: modelde boru x=0,10, z=0; kelepçe kolu -z'ye (duvara) uzanır
  {
    const n = kit.getObjectByName('pipe_support_metal');
    const yc = new THREE.Box3().setFromObject(n).getCenter(new THREE.Vector3()).y;
    P.clamp = partGeo(n, 'y', new THREE.Vector3(0.10, yc, 0));
  }
  if (plan.duct === 'rect' && S['havalandirma-kanali-dikdortgen']) {
    const k = S['havalandirma-kanali-dikdortgen']; k.updateMatrixWorld(true);
    P.duct = partGeo(k.getObjectByName('modular_airduct_rectangular_01_tripple_01'), 'z');
    P.hanger = partGeo(k.getObjectByName('modular_airduct_rectangular_01_brace_wire_01'), 'y');
  }
  if (plan.duct === 'round' && S['havalandirma-kanali-yuvarlak']) {
    const k = S['havalandirma-kanali-yuvarlak']; k.updateMatrixWorld(true);
    P.duct = partGeo(k.getObjectByName('modular_airduct_circular_triple'), 'z');
    // halka kanalın eksenine otursun (modelde halka merkezi y=0; kol yukarı uzanır)
    const br = k.getObjectByName('modular_airduct_circular_brace');
    const bb = new THREE.Box3().setFromObject(br).getCenter(new THREE.Vector3());
    P.hanger = partGeo(br, 'z', new THREE.Vector3(bb.x, 0, bb.z));
  }

  // --- engel kutuları: oyundaki bütün modeller + yerleşmiş eşyalar (dev zemin/tavan/duvar birleşimleri hariç) ---
  const root = world.root;
  root.updateMatrixWorld(true);
  const boxes = [], big = [];
  const tmp = new THREE.Box3();
  const scan = (o) => {
    if (!o.isMesh || !o.visible) return;
    tmp.setFromObject(o);
    if (tmp.isEmpty()) return;
    const sx = tmp.max.x - tmp.min.x, sz = tmp.max.z - tmp.min.z;
    if (Math.max(sx, sz) <= 4.2) boxes.push(tmp.clone());
    else big.push(o);
  };
  root.traverse((o) => { if (o !== group && !(o.parent && o.parent.name === 'tesisat')) scan(o); });
  group.traverse(scan);
  const ray = new THREE.Raycaster();
  const targets = [...new Set([...big, ...ctx.meshes])];
  const fC = new Map(), cC = new Map();
  const floorC = (x, z) => { const k = Math.round(x * 2) + ',' + Math.round(z * 2); if (!fC.has(k)) fC.set(k, floorAt(x, z)); return fC.get(k); };
  const ceilC = (x, y, z) => { const k = Math.round(x * 2) + ',' + Math.round(z * 2); if (!cC.has(k)) cC.set(k, ceilAt(x, y, z)); return cC.get(k); };
  const hitsBox = (b, pad = 0.02) => {
    for (const q of boxes) if (b.min.x < q.max.x + pad && b.max.x > q.min.x - pad && b.min.y < q.max.y + pad && b.max.y > q.min.y - pad && b.min.z < q.max.z + pad && b.max.z > q.min.z - pad) return true;
    return false;
  };
  // --- duvar yüzleri boyunca aday hatlar ---
  const STEP = 0.25;
  const used = new Set(); // aynı yüzü iki kez kullanma (üst üste binen çarpışma kutuları)
  const key = (x, z, lvl) => Math.round(x * 4) + ',' + Math.round(z * 4) + ',' + lvl;
  const faces = [];
  for (const c of solid) {
    if (c.doorId || c.disabled || c.prop) continue;
    const w = c.maxX - c.minX, d = c.maxZ - c.minZ;
    if (w >= 2.5) { faces.push({ ax: 1, az: 0, nx: 0, nz: 1, x0: c.minX, x1: c.maxX, z: c.maxZ }); faces.push({ ax: 1, az: 0, nx: 0, nz: -1, x0: c.minX, x1: c.maxX, z: c.minZ }); }
    if (d >= 2.5) { faces.push({ ax: 0, az: 1, nx: 1, nz: 0, z0: c.minZ, z1: c.maxZ, x: c.maxX }); faces.push({ ax: 0, az: 1, nx: -1, nz: 0, z0: c.minZ, z1: c.maxZ, x: c.minX }); }
  }
  // karıştır (iki zamanda aynı sıra: rand bölüme bağlı)
  for (let i = faces.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [faces[i], faces[j]] = [faces[j], faces[i]]; }

  // Bir yüz boyunca, duvardan "off" uzakta, tavandan "drop" aşağıda, kesiti (w, h) olan bir hattın
  // geçerli parçalarını bul. Dönen: [{ x0,z0, len, y, ax, az, nx, nz }]
  const why = { used: 0, solid: 0, floor: 0, ceil: 0, box: 0, wall: 0, line: 0, short: 0 };
  const wallAt = (x, y, z, f, far) => {
    ray.set(new THREE.Vector3(x, y, z), new THREE.Vector3(-f.nx, 0, -f.nz)); ray.far = far;
    const hit = ray.intersectObjects(targets, false)[0];
    return hit ? hit.distance : null;
  };
  // Noktalar ucuz denetimlerle (çarpışma kutusu, önbellekli zemin/tavan, model kutuları) süzülür;
  // pahalı ışınlar yalnızca bulunan hattın başında, ortasında ve sonunda atılır.
  const sweep = (f, off, drop, w, h, minCeil, lvl) => {
    const runs = [];
    let cur = null;
    const len = f.ax ? f.x1 - f.x0 : f.z1 - f.z0;
    const half = STEP / 2 + 0.01;
    for (let s = 0.15; s <= len - 0.15 + 1e-6; s += STEP) {
      const fx = f.ax ? f.x0 + s : f.x, fz = f.ax ? f.z : f.z0 + s;
      let ok = true, y = 0;
      const px = fx + f.nx * off, pz = fz + f.nz * off;
      if (used.has(key(px, pz, lvl))) { ok = false; why.used++; }
      else if (inSolid(fx + f.nx * 0.06, fz + f.nz * 0.06) || inSolid(px + f.nx * w / 2, pz + f.nz * w / 2)) { ok = false; why.solid++; }
      let fy = null;
      if (ok) { fy = floorC(px, pz); if (fy === null || Math.abs(fy) > 0.7) { ok = false; why.floor++; } }
      if (ok) { const ch = ceilC(px, fy, pz); if (ch < minCeil) { ok = false; why.ceil++; } y = fy + ch - drop; }
      if (ok) {
        const b = new THREE.Box3(
          new THREE.Vector3(px - f.ax * half - Math.abs(f.nx) * (w / 2), y - h / 2, pz - f.az * half - Math.abs(f.nz) * (w / 2)),
          new THREE.Vector3(px + f.ax * half + Math.abs(f.nx) * (w / 2), y + h / 2, pz + f.az * half + Math.abs(f.nz) * (w / 2)));
        // duvara en yakın 2 cm'yi kutu denetiminden çıkar: duvarın kendi modeli çarpışma kutusundan biraz taşabilir
        if (f.nx > 0) b.min.x += 0.03; else if (f.nx < 0) b.max.x -= 0.03;
        if (f.nz > 0) b.min.z += 0.03; else if (f.nz < 0) b.max.z -= 0.03;
        if (hitsBox(b, 0.01)) { ok = false; why.box++; }
      }
      if (ok && cur && Math.abs(y - cur.y) > 0.04) ok = false;
      if (ok) {
        if (!cur) cur = { sx: px, sz: pz, ex: px, ez: pz, y, n: 1 };
        else { cur.ex = px; cur.ez = pz; cur.n++; }
      } else if (cur) { runs.push(cur); cur = null; }
    }
    if (cur) runs.push(cur);
    const out = [];
    for (const r of runs) {
      if ((r.n - 1) * STEP < 2.4) { why.short++; continue; }
      // duvar gerçekten orada mı: başta, ortada, sonda ölç
      const L = (r.n - 1) * STEP;
      const ds = [0, 0.5, 1].map((t) => wallAt(r.sx + f.ax * L * t, r.y, r.sz + f.az * L * t, f, off + 0.35));
      if (ds.some((d) => d === null || d < off - 0.09) || Math.max(...ds) - Math.min(...ds) > 0.06) { why.wall++; continue; }
      const wd = ds.slice().sort((a, b) => a - b)[1];
      const corr = off - wd; // ölçülen duvar yüzüne göre (çarpışma kutusu görselden farklı olabilir)
      const x0 = r.sx - f.ax * 0.1 + f.nx * corr, z0 = r.sz - f.az * 0.1 + f.nz * corr;
      let len2 = L + 0.2;
      // hat boyunca büyük bir modele (köşe, birleşik duvar) çarpıyorsa orada kes
      ray.set(new THREE.Vector3(x0, r.y, z0), new THREE.Vector3(f.ax, 0, f.az)); ray.far = len2;
      const hit = ray.intersectObjects(big, false)[0];
      if (hit) { len2 = hit.distance - 0.08; why.line++; }
      if (len2 < 2.4) { why.short++; continue; }
      out.push({ x0, z0, len: len2, y: r.y, ax: f.ax, az: f.az, nx: f.nx, nz: f.nz });
    }
    return out;
  };
  // döşenen hat engel olur: sonraki borular ve kanallar içinden geçmesin, yan yana çift boru olmasın
  const claim = (r, lvl, w = 0.14, h = 0.14) => {
    for (let s = 0; s <= r.len; s += STEP) used.add(key(r.x0 + r.ax * s, r.z0 + r.az * s, lvl));
    const ex = r.x0 + r.ax * r.len, ez = r.z0 + r.az * r.len;
    const b = new THREE.Box3(new THREE.Vector3(Math.min(r.x0, ex) - Math.abs(r.nx) * w / 2, r.y - h / 2, Math.min(r.z0, ez) - Math.abs(r.nz) * w / 2),
      new THREE.Vector3(Math.max(r.x0, ex) + Math.abs(r.nx) * w / 2, r.y + h / 2, Math.max(r.z0, ez) + Math.abs(r.nz) * w / 2));
    boxes.push(b.expandByScalar(0.04));
  };

  // --- örnek listeleri ---
  const inst = {}; // ad → [Matrix4]
  const put = (name, m) => { (inst[name] = inst[name] || []).push(m); };
  const up = new THREE.Vector3(0, 1, 0);
  // parça: yerel +Y → hat yönü, yerel -Z → duvar (borular); kanallarda yerel +Y → hat, yerel +X yatay
  const frame = (r, sideToWall = true) => {
    const A = new THREE.Vector3(r.ax, 0, r.az), Z = sideToWall ? new THREE.Vector3(r.nx, 0, r.nz) : up.clone();
    const X = new THREE.Vector3().crossVectors(A, Z).normalize();
    return new THREE.Matrix4().makeBasis(X, A, Z);
  };

  let pipeRuns = 0, ductRuns = 0;
  const dbg = []; // test ve görüntü kontrolü için hatlar
  const OFF = 0.11;
  const t0 = performance.now();
  let lastYield = t0;
  const breathe = async () => { if (performance.now() - lastYield > 12) { await new Promise((r) => setTimeout(r, 0)); lastYield = performance.now(); } return !(ctx.stale && ctx.stale()) && performance.now() - t0 < 6000; };
  for (const f of faces) {
    if (pipeRuns >= plan.pipes || !(await breathe())) break;
    const runs = sweep(f, OFF, 0.24, 0.14, 0.14, 2.7, 'p');
    if (!runs.length) continue;
    const r = runs.sort((a, b) => b.len - a.len)[0];
    claim(r, 'p'); dbg.push({ k: 'boru', ...r });
    pipeRuns++;
    const B = frame(r);
    // ana boru: 2 m'lik parçalar, son parça kısaltılmış
    for (let s = 0; s < r.len - 0.05; s += 2) {
      const L = Math.min(2, r.len - s);
      if (!past && er() < 0.07 && L > 1) continue; // 2026: kopmuş, düşmüş bir parça
      const sag = !past && er() < 0.18 ? (er() - 0.5) * 0.05 : 0;
      const m = new THREE.Matrix4().makeTranslation(r.x0 + r.ax * (s + L / 2), r.y - Math.abs(sag) * 0.5, r.z0 + r.az * (s + L / 2));
      const rot = B.clone(); if (sag) rot.multiply(new THREE.Matrix4().makeRotationZ(sag));
      m.multiply(rot).multiply(new THREE.Matrix4().makeScale(1, L / P.pipe.len, 1));
      put('pipe', m);
    }
    // kelepçeler: ~1,5 m arayla, duvara
    const nC = Math.max(2, Math.round(r.len / 1.5) + 1);
    for (let i = 0; i < nC; i++) {
      if (!past && er() < 0.2) continue;
      const s = 0.15 + (r.len - 0.3) * (i / (nC - 1));
      const m = new THREE.Matrix4().makeTranslation(r.x0 + r.ax * s, r.y, r.z0 + r.az * s).multiply(B);
      put('clamp', m);
    }
    // ara sıra bir vana/rakor gövdesi
    if (P.valve && r.len > 3.5 && er() < 0.6) {
      const s = 1 + Math.floor(er() * (r.len - 2));
      put('valve', new THREE.Matrix4().makeTranslation(r.x0 + r.ax * s, r.y, r.z0 + r.az * s).multiply(B));
    }
    // ince boru: aynı duvarda, ana borunun 16 cm altında
    if (plan.thin && P.thin) {
      const tr = sweep(f, 0.09, 0.42, 0.08, 0.08, 2.7, 't').filter((t) => Math.abs(t.y - (r.y - 0.18)) < 0.06);
      for (const t of tr.slice(0, 1)) {
        claim(t, 't', 0.08, 0.08);
        const Bt = frame(t);
        for (let s = 0; s < t.len - 0.05; s += 2) {
          const L = Math.min(2, t.len - s);
          put('thin', new THREE.Matrix4().makeTranslation(t.x0 + t.ax * (s + L / 2), t.y, t.z0 + t.az * (s + L / 2)).multiply(Bt).multiply(new THREE.Matrix4().makeScale(1, L / P.thin.len, 1)));
        }
      }
    }
  }
  // kanallar: daha yüksek tavanlı yerlerde, duvardan biraz açıkta
  if (P.duct) {
    const round = plan.duct === 'round';
    const W = P.duct.size.x, H = P.duct.size.z;
    const off = W / 2 + 0.18;
    for (const f of faces) {
      if (ductRuns >= plan.ducts || !(await breathe())) break;
      const runs = sweep(f, off, H / 2 + 0.1, W, H, 3.05, 'd');
      if (!runs.length) continue;
      const r = runs.sort((a, b) => b.len - a.len)[0];
      if (r.len < 3) continue;
      claim(r, 'd', W, H); dbg.push({ k: 'kanal', ...r });
      ductRuns++;
      // partGeo kanalı z→y çevirdi: yerel +Y hat yönü, yerel -Z modelin yukarısı
      const A = new THREE.Vector3(r.ax, 0, r.az), dn = up.clone().negate();
      const B = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(A, dn).normalize(), A, dn);
      // dikdörtgen kanal askısı: tel modelde dik (yerel +Y yukarı), kanal ekseni yerel Z
      const Bh = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, A).normalize(), up, A);
      const segL = P.duct.len;
      const nSeg = Math.max(1, Math.floor((r.len + 0.1) / segL));
      const start = (r.len - nSeg * segL) / 2;
      for (let i = 0; i < nSeg; i++) {
        const s = start + segL * (i + 0.5);
        const m = new THREE.Matrix4().makeTranslation(r.x0 + r.ax * s, r.y, r.z0 + r.az * s).multiply(B);
        if (!past && er() < 0.12 && nSeg > 2 && i > 0 && i < nSeg - 1) {
          // 2026: bir parça askısından kopmuş, ucu sarkıyor
          m.multiply(new THREE.Matrix4().makeRotationX(0.12));
        }
        put('duct', m);
        if (P.hanger) {
          const hs = start + segL * i + 0.05;
          const hm = round
            ? new THREE.Matrix4().makeTranslation(r.x0 + r.ax * hs, r.y, r.z0 + r.az * hs).multiply(B)
            : new THREE.Matrix4().makeTranslation(r.x0 + r.ax * hs, r.y + (P.hanger.size.y / 2 - H / 2), r.z0 + r.az * hs).multiply(Bh);
          put('hanger', hm);
        }
      }
    }
  }

  // --- tavan pervaneleri: geniş odaların ortasında ---
  let fans = 0;
  const fanObjs = [];
  if (plan.fans && S['tavan-pervanesi']) {
    const F = S['tavan-pervanesi'];
    const body = F.getObjectByName('ceiling_fan'), blades = F.getObjectByName('ceiling_fan_blades');
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const c of solid) { minX = Math.min(minX, c.minX); maxX = Math.max(maxX, c.maxX); minZ = Math.min(minZ, c.minZ); maxZ = Math.max(maxZ, c.maxZ); }
    const spots = [];
    for (let x = minX + 1; x < maxX - 1; x += 0.5) for (let z = minZ + 1; z < maxZ - 1; z += 0.5) {
      if (inSolid(x, z, 1.6)) continue; // her yönde en az 1,6 m boş: koridor değil, oda
      spots.push([x, z]);
    }
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    const placedFans = [];
    for (const [x, z] of spots) {
      if (fans >= plan.fans) break;
      if (placedFans.some(([a, b]) => Math.hypot(a - x, b - z) < 6)) continue;
      const fy = floorAt(x, z); if (fy === null || Math.abs(fy) > 0.7) continue;
      const ch = ceilAt(x, fy, z); if (ch < 3.0 || ch > 4.5) continue;
      const top = fy + ch;
      const b = new THREE.Box3(new THREE.Vector3(x - 0.85, top - 0.6, z - 0.85), new THREE.Vector3(x + 0.85, top - 0.02, z + 0.85));
      if (hitsBox(b, 0.05)) continue;
      // tavan gerçekten düz bir tavan mı (ışınla, yana kayınca aynı yükseklik)
      if (Math.abs(ceilAt(x + 0.6, fy, z) - ch) > 0.05 || Math.abs(ceilAt(x, fy, z + 0.6) - ch) > 0.05) continue;
      const g = new THREE.Group(); g.name = 'tavan-pervanesi';
      const bc = body.clone(true), bl = blades.clone(true);
      g.add(bc, bl);
      g.position.set(x, top, z);
      g.rotation.y = rand() * Math.PI;
      if (past) {
        // 1986: elektrik var, ağır ağır döner (oyun döngüsüne bağlanmadan, çizimden hemen önce)
        const spd = 1.6 + rand() * 0.6;
        bl.traverse((m) => { if (m.isMesh) m.onBeforeRender = () => { bl.rotation.y = (performance.now() / 1000) * spd; bl.updateMatrixWorld(true); }; });
      } else {
        bl.rotation.y = rand() * 3; bl.rotation.z = 0.08; // 2026: durmuş, kanadı eğrilmiş
      }
      fanObjs.push(g);
      placedFans.push([x, z]); fans++; dbg.push({ k: 'pervane', x0: x, z0: z, y: top });
    }
  }

  // --- çizim ---
  // Kitlerin malzemesi temiz stüdyo metali; fenerde parlayıp bembeyaz kesiliyordu (Bölüm 2 kontrolü).
  // Pürüzlülük haritası, düz değerle birlikte parlak lekeler bıraktığı için kaldırılır.
  const tone = (mat, rust, sheet) => {
    const m = mat.clone();
    if (m.isMeshStandardMaterial) {
      if (env) { m.envMap = env; m.envMapIntensity = past ? 0.18 : 0.08; }
      m.roughnessMap = null; m.metalnessMap = null;
      m.metalness = past ? 0.4 : 0.3;
      m.roughness = past ? 0.55 : 0.82;
      if (past) m.color.multiplyScalar(0.7);
      else {
        // 2026: kırk yıllık pas ve kir
        m.color.multiplyScalar(0.5);
        if (rust) m.color.lerp(new THREE.Color(0x4a2e1a), 0.55);
      }
      if (sheet) { m.roughness = past ? 0.66 : 0.88; m.metalness = 0.3; m.color.multiplyScalar(past ? 0.85 : 0.75); }
      m.needsUpdate = true;
    }
    return m;
  };
  const tg = new THREE.Group(); tg.name = 'tesisat';
  let n = 0;
  for (const [name, list] of Object.entries(inst)) {
    const part = P[name]; if (!part || !list.length) continue;
    const im = new THREE.InstancedMesh(part.geo, tone(part.mat, name !== 'hanger', name === 'duct' || name === 'hanger'), list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere(); im.computeBoundingBox && im.computeBoundingBox();
    im.castShadow = false; im.receiveShadow = true;
    im.userData.prop = 'tesisat-' + name;
    tg.add(im); n += list.length;
  }
  for (const g of fanObjs) {
    g.traverse((m) => { if (m.isMesh) { m.material = tone(m.material, false); m.receiveShadow = true; m.castShadow = !!opts.shadows; } });
    g.userData.prop = 'tavan-pervanesi';
    tg.add(g); n++;
  }
  group.add(tg);
  world._serviceRuns = dbg;
  world._serviceStats = { pipeRuns, ductRuns, fans, parts: n, faces: faces.length, why, ms: Math.round(performance.now() - t0) };
  return n;
}
