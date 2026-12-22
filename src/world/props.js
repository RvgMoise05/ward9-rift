// ============================================================================
// src/world/props.js — Gerçekçi eşyaları bölümlere yerleştirme (Claude Duet, 22.12)
// Goji'nin CC0 Poly Haven modelleri (assets/models/, bkz. LISANS.md) Yüksek ve Çok yüksek
// kalitede, bölüm kurulduktan sonra arka planda yüklenip duvar diplerine yerleşir.
//
// Yer seçimi otomatik ve dikkatli:
//  - yalnızca duvara yaslanabilen, önünde en az 1,8 m boş geçit kalan noktalar
//  - etkileşim noktalarına, kapılara, başlangıç noktasına ve duvardaki yazı/kan izlerine
//    uzak (ipucu kapanmaz, yol tıkanmaz)
//  - zemin ve tavan yüksekliği ışın atılarak bulunur (merdivende, çukurda eşya olmaz)
//  - iki zamanda aynı yerler (aynı koridor, kırk yıl arayla); 2026'da bazı eşyalar devrilmiş,
//    yerinden kaymış ya da yok
// Büyük eşyalar oyuncuya engel olur (prop: true); Nöbetçi onlardan geçer (yol bulma bozulmasın).
// Düşük kalitede hiç yüklenmez; bölüm eskisi gibi kalır.
// ============================================================================
import * as THREE from 'three';

// [model, adet, { top: [...], wall: yükseklik, fall: devrilebilir }]
const SETS = {
  1: [['tekerlekli-sandalye', 2, { fall: true }], ['plastik-sandalye', 4, { fall: true }], ['hastane-yatagi', 1], ['cekmeceli-dolap', 2],
      ['metal-ofis-masasi', 1, { top: ['eski-monitor', 'dosya-altligi'] }], ['yangin-sondurucu', 2], ['koltuk-degnekleri', 1, { fall: true }],
      ['metal-cop-kutusu', 1], ['karton-kutu', 3, { fall: true }], ['tibbi-kutu', 2], ['duvar-saati', 2, { wall: 2.15 }], ['eski-telefon', 1, { wall: 1.25 }]],
  2: [['arsiv-rafi', 4], ['pasli-metal-raf', 3], ['karton-kutu', 6, { fall: true }], ['ahsap-sandik', 3], ['cekmeceli-dolap', 2],
      ['metal-ofis-masasi', 1, { top: ['eski-telsiz', 'dosya-altligi'] }], ['plastik-sandalye', 2, { fall: true }], ['pasli-varil', 3, { fall: true }],
      ['elektrik-kutusu', 2], ['jenerator', 1], ['duvar-saati', 1, { wall: 2.15 }]],
  3: [['metal-ofis-masasi', 3, { top: ['kimya-seti', 'eski-mikroskop', 'eski-monitor'] }], ['metal-dolap', 2], ['cekmeceli-dolap', 2],
      ['plastik-sandalye', 3, { fall: true }], ['yangin-sondurucu', 2], ['metal-alet-sandigi', 1], ['karton-kutu', 3, { fall: true }],
      ['eski-gaz-maskesi', 1, { wall: 1.75 }], ['duvar-saati', 2, { wall: 2.15 }], ['eski-telefon', 1, { wall: 1.25 }], ['tibbi-kutu', 2]],
  4: [['hastane-yatagi', 3], ['tekerlekli-sandalye', 2, { fall: true }], ['koltuk-degnekleri', 2, { fall: true }], ['metal-cop-kutusu', 1],
      ['tibbi-kutu', 3], ['plastik-sandalye', 2, { fall: true }], ['metal-dolap', 1], ['cekmeceli-dolap', 1], ['yangin-sondurucu', 1],
      ['metal-ofis-masasi', 1, { top: ['ameliyat-lambasi', 'dosya-altligi'] }], ['duvar-saati', 1, { wall: 2.15 }]],
  5: [['jenerator', 2], ['elektrik-kutusu', 3], ['pasli-varil', 4, { fall: true }], ['metal-alet-sandigi', 2], ['pasli-metal-raf', 2],
      ['ahsap-sandik', 2], ['karton-kutu', 2, { fall: true }], ['metal-ofis-masasi', 1, { top: ['eski-telsiz', 'eski-monitor'] }], ['yangin-sondurucu', 1]],
};

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/**
 * Bölümü gerçekçi eşyalarla döşer. Bölüm bu arada yeniden kurulursa sessizce vazgeçer.
 * @returns {Promise<number>} yerleşen eşya sayısı
 */
export async function furnish(world, chapter, era, lib, quality, opts = {}) {
  const set = SETS[chapter];
  if (!set || !lib || !lib.supported) return 0;
  const cols = world.colliders, root = world.root;
  const token = {}; world._propToken = token;
  const names = [...new Set(set.flatMap(([n, , o]) => [n, ...((o && o.top) || [])]))];
  const scenes = await Promise.all(names.map((n) => lib.model(n, quality)));
  const env = await lib.env();
  if (world._propToken !== token || world.colliders !== cols || world.root !== root) return 0;
  const tpl = {}; names.forEach((n, i) => { tpl[n] = scenes[i]; });
  const past = era === 'past';
  const rand = rng(chapter * 7919 + 17);         // yerler iki zamanda aynı
  const erand = rng(chapter * 104729 + (past ? 1 : 2)); // zamana özgü küçük farklar

  // --- engeller ve kaçınılacak noktalar ---
  const solid = cols.filter((c) => !c.prop);
  // Kapalı ya da şu an devre dışı olan (açılır kapı, kayan raf, su bariyeri) engeller de dolu sayılır:
  // eşya, sonradan kapanacak bir geçidin önüne ya da kayacak bir rafın yoluna konmaz.
  const inSolid = (x, z, m = 0) => solid.some((c) => x >= c.minX - m && x <= c.maxX + m && z >= c.minZ - m && z <= c.maxZ + m);
  const rectHits = (a) => cols.some((c) => a.minX < c.maxX && a.maxX > c.minX && a.minZ < c.maxZ && a.maxZ > c.minZ);
  const avoid = [];
  for (const it of world.interactables || []) {
    const p = it.pos || (it.mesh && it.mesh.getWorldPosition(new THREE.Vector3()));
    if (p) avoid.push([p.x, p.z, 1.8]);
  }
  for (const c of cols) if (c.doorId) avoid.push([(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2, 1.9]);
  const sp = world.spawnPoint ? world.spawnPoint() : null;
  if (sp) avoid.push([sp.x, sp.z, 2.4]);
  const meshes = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.transparent || m.alphaTest > 0) { const p = o.getWorldPosition(new THREE.Vector3()); avoid.push([p.x, p.z, 1.4]); } // yazılar, kan izleri, notlar
    else meshes.push(o);
  });
  for (const extra of opts.avoid || []) avoid.push(extra);
  const clearOf = (x, z, pad = 0) => avoid.every(([ax, az, r]) => Math.hypot(x - ax, z - az) >= r + pad);

  // --- aday noktalar: duvara yaslanan, önü açık ---
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const c of solid) { minX = Math.min(minX, c.minX); maxX = Math.max(maxX, c.maxX); minZ = Math.min(minZ, c.minZ); maxZ = Math.max(maxZ, c.maxZ); }
  if (!isFinite(minX)) return 0;
  const ray = new THREE.Raycaster(); const down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0);
  const floorAt = (x, z) => {
    ray.set(new THREE.Vector3(x, 2.6, z), down); ray.far = 4;
    const h = ray.intersectObjects(meshes, false).find((i) => i.face && Math.abs(i.face.normal.clone().transformDirection(i.object.matrixWorld).y) > 0.5);
    return h ? h.point.y : null;
  };
  const ceilAt = (x, y, z) => {
    ray.set(new THREE.Vector3(x, y + 0.05, z), up); ray.far = 6;
    const h = ray.intersectObjects(meshes, false)[0];
    return h ? h.distance : 6;
  };
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const cands = [];
  for (let x = minX + 0.25; x < maxX; x += 0.5) for (let z = minZ + 0.25; z < maxZ; z += 0.5) {
    if (inSolid(x, z, 0.12)) continue;
    let best = null;
    for (const [dx, dz] of DIRS) {
      for (let d = 0.05; d <= 0.7; d += 0.05) if (inSolid(x + dx * d, z + dz * d)) { if (!best || d < best.d) best = { dx, dz, d }; break; }
    }
    if (!best) continue;
    let open = 0; // duvarın tersine doğru boşluk
    for (let d = 0.1; d <= 2.4; d += 0.1) { if (inSolid(x - best.dx * d, z - best.dz * d)) break; open = d; }
    if (open < 1.9) continue;
    cands.push({ x, z, ...best, wx: x + best.dx * best.d, wz: z + best.dz * best.d });
  }
  world._propStats = { cands: cands.length, avoid: avoid.length, meshes: meshes.length, clear: cands.filter((c) => clearOf(c.x, c.z)).length };
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }

  // --- yerleştirme ---
  const group = new THREE.Group(); group.name = 'gercekci-esyalar';
  const placed = [];
  const box = new THREE.Box3();
  const prep = (o) => {
    o.traverse((m) => {
      if (!m.isMesh) return;
      m.castShadow = !!opts.shadows; m.receiveShadow = true;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mt of mats) if (mt && mt.isMeshStandardMaterial && env && mt.envMap !== env) { mt.envMap = env; mt.envMapIntensity = past ? 0.22 : 0.12; mt.needsUpdate = true; }
    });
  };
  const used = new Set();
  const entries = []; // { col, objs: [] } — erişim denetimi gerekirse eşyayı geri almak için
  let lastCol = null;
  let count = 0;
  for (const [name, n, o = {}] of set) {
    const T = tpl[name]; if (!T) continue;
    for (let k = 0; k < n; k++) {
      // 2026: eşyaların bir kısmı yok olmuş (çalınmış, çürümüş); 1986'da hepsi yerinde
      const gone = !past && erand() < 0.12;
      for (let ci = 0; ci < cands.length; ci++) {
        if (used.has(ci)) continue;
        const c = cands[ci];
        if (!clearOf(c.x, c.z)) continue;
        if (opts.player) { const pp = opts.player(); if (pp && Math.hypot(pp.x - c.x, pp.z - c.z) < 1.6) continue; }
        if (placed.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < (o.wall ? 1.2 : 0.9))) continue;
        const fy = floorAt(c.x, c.z);
        if (fy === null || Math.abs(fy) > 0.7) continue;
        if (o.wall && Math.abs(c.dx) + Math.abs(c.dz) !== 1) continue;
        const obj = T.clone(true);
        lastCol = null;
        const yaw = Math.atan2(-c.dx, -c.dz); // +Z odaya baksın
        const fallen = !past && o.fall && erand() < 0.45;
        obj.rotation.set(0, yaw + (past ? (erand() - 0.5) * 0.1 : (erand() - 0.5) * 0.5), 0);
        if (fallen) { obj.rotation.order = 'YXZ'; obj.rotation.z = (erand() < 0.5 ? 1 : -1) * Math.PI / 2; }
        obj.updateMatrixWorld(true);
        box.setFromObject(obj);
        const sx = box.max.x - box.min.x, sz = box.max.z - box.min.z, sy = box.max.y - box.min.y;
        // duvara yasla
        let px, pz, py;
        if (o.wall) {
          // asılı eşyanın arka yüzü (modelde z=0) duvara gelir
          px = c.wx - c.dx * 0.015; pz = c.wz - c.dz * 0.015; py = fy + o.wall;
          if (ceilAt(c.x, fy, c.z) < o.wall + 0.4) continue;
          // asılacak yükseklikte gerçekten duvar var mı (alçak bir yatak başlığı ya da tezgâh değil)
          ray.set(new THREE.Vector3(c.x, fy + o.wall, c.z), new THREE.Vector3(c.dx, 0, c.dz)); ray.far = c.d + 0.4;
          const wh = ray.intersectObjects(meshes, false)[0];
          if (!wh || Math.abs(wh.distance - c.d) > 0.12) continue;
          // önünde mobilya (yatak, dolap, masa) olan duvara asma: telefon yatağın üstünde duruyormuş gibi görünmesin
          const fr = { minX: Math.min(c.wx, c.wx - c.dx * 1.0) - Math.abs(c.dz) * 0.4 - 0.02, maxX: Math.max(c.wx, c.wx - c.dx * 1.0) + Math.abs(c.dz) * 0.4 + 0.02,
            minZ: Math.min(c.wz, c.wz - c.dz * 1.0) - Math.abs(c.dx) * 0.4 - 0.02, maxZ: Math.max(c.wz, c.wz - c.dz * 1.0) + Math.abs(c.dx) * 0.4 + 0.02 };
          // duvarın kendisi hariç tutulsun diye 5 cm içeriden başla
          if (c.dx) { if (c.dx > 0) fr.maxX = c.wx - 0.05; else fr.minX = c.wx + 0.05; }
          if (c.dz) { if (c.dz > 0) fr.maxZ = c.wz - 0.05; else fr.minZ = c.wz + 0.05; }
          if (rectHits(fr) || placed.some((q) => q.x >= fr.minX && q.x <= fr.maxX && q.z >= fr.minZ && q.z <= fr.maxZ)) continue;
        } else {
          const depth = Math.abs(c.dx) * sx + Math.abs(c.dz) * sz;
          const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
          px = c.wx - c.dx * (depth / 2 + 0.04) - cx; pz = c.wz - c.dz * (depth / 2 + 0.04) - cz;
          py = fy - box.min.y;
          const rect = { minX: px + box.min.x - 0.02, maxX: px + box.max.x + 0.02, minZ: pz + box.min.z - 0.02, maxZ: pz + box.max.z + 0.02 };
          if (rectHits(rect)) continue;
          if (ceilAt(c.x, fy, c.z) < sy + 0.15) continue;
          if (!clearOf((rect.minX + rect.maxX) / 2, (rect.minZ + rect.maxZ) / 2, Math.max(sx, sz) / 2)) continue;
          // önündeki geçit hâlâ açık mı
          const frontD = depth + 0.04;
          let ok = true;
          for (let d = frontD; d <= frontD + 1.4; d += 0.15) if (inSolid(c.wx - c.dx * d, c.wz - c.dz * d)) { ok = false; break; }
          if (!ok) continue;
          if (!gone && Math.min(sx, sz) > 0.22 && sy > 0.3) { lastCol = { ...rect, prop: true }; cols.push(lastCol); }
        }
        used.add(ci);
        placed.push({ x: c.x, z: c.z });
        if (gone) break; // yer ayrıldı ama 2026'da eşya yok
        obj.position.set(px, py, pz);
        prep(obj);
        group.add(obj);
        count++;
        const entry = { col: lastCol, objs: [obj] };
        if (lastCol) entries.push(entry);
        // masanın üstündekiler
        if (o.top && !fallen) {
          obj.updateMatrixWorld(true); box.setFromObject(obj);
          const topY = box.max.y;
          const along = [c.dz, -c.dx]; // duvar boyunca
          o.top.forEach((tn, ti) => {
            const TT = tpl[tn]; if (!TT || (!past && erand() < 0.3)) return;
            const t = TT.clone(true);
            t.rotation.y = yaw + (erand() - 0.5) * (past ? 0.3 : 1.2);
            t.updateMatrixWorld(true);
            const tb = new THREE.Box3().setFromObject(t);
            const off = (ti - (o.top.length - 1) / 2) * 0.62;
            const cx = (box.min.x + box.max.x) / 2 + along[0] * off, cz = (box.min.z + box.max.z) / 2 + along[1] * off;
            t.position.set(cx - (tb.min.x + tb.max.x) / 2, topY - tb.min.y + 0.002, cz - (tb.min.z + tb.max.z) / 2);
            prep(t); group.add(t); count++; entry.objs.push(t);
          });
        }
        break;
      }
    }
  }
  count -= keepReachable(world, entries, group);
  root.add(group);
  return count;
}

// ---------------------------------------------------------------------------
// Erişim güvencesi (22.12, Bölüm 4 kontrolü): eşyalar rastgele yerleştiği için bazen dar bir odanın
// girişini kapatıp bulmaca için gereken bir şaltere ulaşmayı engelleyebiliyordu. Yerleştirmeden sonra
// başlangıçtan yürüyerek ulaşılabilen her etkileşim ve kapı eşyalarla da ulaşılabilir olmalı; değilse
// yolu kapatan eşyalar (en yakından başlayarak) kaldırılır.
// ---------------------------------------------------------------------------
function keepReachable(world, entries, group) {
  if (!entries.length || !world.spawnPoint) return 0;
  const R = 0.32, step = 0.2;
  const targets = [];
  for (const it of world.interactables || []) {
    const p = it.pos || (it.mesh && it.mesh.getWorldPosition(new THREE.Vector3()));
    if (p) targets.push({ x: p.x, z: p.z, r: Math.max(0.6, (it.radius || 1.5) * 0.9) });
  }
  for (const d of Object.values(world.doors || {})) {
    const c = d && (d.collider || d.col);
    if (c) targets.push({ x: (c.minX + c.maxX) / 2, z: (c.minZ + c.maxZ) / 2, r: 1.0 });
  }
  if (!targets.length) return 0;
  const all = world.colliders;
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const c of all) { minX = Math.min(minX, c.minX); maxX = Math.max(maxX, c.maxX); minZ = Math.min(minZ, c.minZ); maxZ = Math.max(maxZ, c.maxZ); }
  const W = Math.ceil((maxX - minX) / step) + 1, H = Math.ceil((maxZ - minZ) / step) + 1;
  if (W * H > 400000) return 0;
  const sp = world.spawnPoint();
  const bfs = (useProps) => {
    const cs = all.filter((c) => !c.doorId && !c.disabled && (useProps ? !c.removed : !c.prop));
    const blocked = (x, z) => { for (const c of cs) { const nx = x < c.minX ? c.minX : x > c.maxX ? c.maxX : x, nz = z < c.minZ ? c.minZ : z > c.maxZ ? c.maxZ : z; if ((x - nx) ** 2 + (z - nz) ** 2 < R * R) return true; } return false; };
    const seen = new Uint8Array(W * H), q = [];
    const si = Math.round((sp.x - minX) / step), sj = Math.round((sp.z - minZ) / step);
    if (si < 0 || sj < 0 || si >= W || sj >= H) return null;
    seen[sj * W + si] = 1; q.push(si, sj);
    for (let k = 0; k < q.length; k += 2) {
      const i = q[k], j = q[k + 1];
      for (let n = 0; n < 4; n++) {
        const ni = i + (n === 0 ? 1 : n === 1 ? -1 : 0), nj = j + (n === 2 ? 1 : n === 3 ? -1 : 0);
        if (ni < 0 || nj < 0 || ni >= W || nj >= H || seen[nj * W + ni]) continue;
        if (blocked(minX + ni * step, minZ + nj * step)) continue;
        seen[nj * W + ni] = 1; q.push(ni, nj);
      }
    }
    return (t) => {
      const ri = Math.ceil(t.r / step);
      const ci = Math.round((t.x - minX) / step), cj = Math.round((t.z - minZ) / step);
      for (let j = cj - ri; j <= cj + ri; j++) for (let i = ci - ri; i <= ci + ri; i++) {
        if (i < 0 || j < 0 || i >= W || j >= H || !seen[j * W + i]) continue;
        if (Math.hypot(minX + i * step - t.x, minZ + j * step - t.z) < t.r) return true;
      }
      return false;
    };
  };
  const base = bfs(false);
  if (!base) return 0;
  const want = targets.filter(base);
  let removed = 0;
  for (let guard = 0; guard < 12; guard++) {
    const now = bfs(true);
    const lost = want.filter((t) => !now(t));
    if (!lost.length) break;
    const t = lost[0];
    const live = entries.filter((e) => !e.col.removed);
    const dist = (e) => Math.hypot((e.col.minX + e.col.maxX) / 2 - t.x, (e.col.minZ + e.col.maxZ) / 2 - t.z);
    live.sort((a, b) => dist(a) - dist(b));
    // önce tek başına kaldırılınca yolu açan eşyayı ara (gereksiz yere eşya silinmesin)
    let best = null;
    for (const e of live) {
      e.col.removed = true;
      const ok = bfs(true)(t);
      e.col.removed = false;
      if (ok) { best = e; break; }
    }
    if (!best) best = live[0]; // birkaç eşya birlikte kapatıyor: en yakından başlayarak kaldır
    if (!best) break;
    best.col.removed = true;
    for (const o of best.objs) { group.remove(o); removed++; }
  }
  // kaldırılan engelleri çarpışma listesinden çıkar
  for (let i = all.length - 1; i >= 0; i--) if (all[i].removed) all.splice(i, 1);
  world._propStats = { ...(world._propStats || {}), removedForAccess: removed };
  return removed;
}
