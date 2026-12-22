// ============================================================================
// src/world/chapter2.js — BÖLÜM 2: B2 Arşiv & Zaman Kasası (Su Basmış Arşiv)
// Aynı B2 katının iki zamanı: 1986 (Kuru, düzenli arşiv) ve 2026 (Su basmış, çökmüş).
// Tasarım: TASARIM.md §5.1 (Claude Duet) · Uygulama: Goji
//
// Yerleşim (üstten görünüş, +z güney / asansör tarafı, -z kuzey / çekirdek):
//
//        x=-9         -2        2          9
//  z=-16      ┌────────────────────────┐
//             │   ÇEKİRDEK KORİDORU    │   (Bölüm 2 sonu — çelik kapı arkası)
//  z=-11 ┌────┴────════════════────────┴───┐  ═══ Büyük Zaman Kasası Kapısı
//        │    BÜYÜK ZAMAN KASASI HOLÜ      │  (Eşzamanlı kol + 6 haneli kasa)
//  z=-5  ├──────────────┬───┬──────────────┤
//        │ SU POMPASI   │ G │ TEKNİK DEPO  │  (Vana & kapı takozu; 2026'da elektrikli su)
//  z=1   ├──────────────┴───┴──────────────┤
//        │      ARŞİV RAF LABİRENTİ        │  (3 raylı raf + 4 dosya bölmesi A-3/B-2/B-4/C-1)
//  z=11  ├──────────────┬───┬──────────────┤
//        │   B2 HOLÜ    │   │ KAYIT ODASI  │  (Kartoteks; Dr. Aral'ın ofisi & bant kutusu)
//  z=19  ├──────────┬───┴───┴───┬──────────┤
//        │          │  ASANSÖR  │          │  (Başlangıç: 1986 kabin / 2026 sıkışık şaft)
//  z=23  └──────────┴───────────┴──────────┘
// ============================================================================
import * as THREE from 'three';
import { buildLore } from './lore.js';
import {
  concreteTexture, floorTileTexture, ceilingTexture, rustedMetalTexture, woodTexture,
  fabricTexture, bloodDecalTexture, moldDecalTexture, writingDecalTexture, signTexture,
  paperTexture, puddleTexture, handprintDecalTexture,
} from '../engine/textures.js';

export const WALL_H = 3.4;
export const FILE_SHELVES = ['A-3', 'B-2', 'B-4', 'C-1'];
export const RACK_SOLUTION = [1, 0, 1]; // 2026'da enkazları aşan raylı raf dizilimi

function randomTwoDigit() {
  return String(10 + Math.floor(Math.random() * 89));
}

export function createChapter2State() {
  const fileShelf = FILE_SHELVES[Math.floor(Math.random() * FILE_SHELVES.length)];
  const combo = [randomTwoDigit(), randomTwoDigit(), randomTwoDigit()];
  return {
    cardCatalogRead: false,                  // 2026: kartoteksten Denek 0 rafı okundu
    fileShelf,                               // sabit rastgele: 'A-3' | 'B-2' | 'B-4' | 'C-1'
    shelfFileTaken: false,                   // 1986: Denek 0 dosyası alındı (1. parça)
    shelfPos: [0, 1, 0],                     // 1986 yazar: 3 raylı raf konumu (0=batı açık, 1=doğu açık)
    pumpWedgeTaken: false,                   // 1986: teknik depodan demir çubuk alındı
    pumpDoorBlocked: false,                  // 1986: pompa odası kapısı bloke edildi
    valveOpen: false,                        // 1986: tahliye vanası açıldı -> 2026 suyu çekilir
    tapeTaken: false,                        // 1986: Aral'ın makara bandı alındı
    tapeBoxed: false,                        // 1986: bant metal zaman kutusuna kondu
    tapeHeard: false,                        // 2026: bant dinlendi (2. parça)
    combo,                                   // sabit rastgele: ['XX', 'YY', 'ZZ']
    vaultSync: { past: false, future: false }, // iki zaman kolları çekti
    vaultSyncRevealed: false,                // iki taraf da çekince 3. parça görünür
    vaultOpen: false,                        // 6 haneli kombinasyon girildi -> kasa açıldı
    reachedCore: { past: false, future: false },
  };
}

export function racksSolved(ch2) {
  return Array.isArray(ch2?.shelfPos) && RACK_SOLUTION.every((v, i) => ch2.shelfPos[i] === v);
}

// Claude Duet'in creature.js (NODES_CH2) entegrasyonu için hazır yol düğümleri
export const NODES_CH2 = {
  EL: [0, 20.5], H0: [0, 15], HW: [-5, 15],
  OD: [3, 15], O1: [6, 15], O2: [6, 12.5],
  AD: [0, 11],
  A0S: [0, 9.6], A0W: [-4.3, 8.4], A0E: [4.3, 8.4],
  A1M: [0, 7.1], A1W: [-4.3, 5.8], A1E: [4.3, 5.8],
  A2M: [0, 4.5], A2W: [-4.3, 3.2], A2E: [4.3, 3.2],
  AN: [0, 1.8],
  PM: [0, -2], PD: [-2, -2], P1: [-5.5, -2],
  SD: [2, -2], S1: [5.5, -2],
  V0: [0, -6.5], VW: [-4.5, -8.2], VE: [4.5, -8.2],
  C1: [0, -13.5],
};

// ---------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------
function scaleBoxUVs(geo, w, h, d, k) {
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = dims[f];
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, uv.getX(idx) * su * k, uv.getY(idx) * sv * k);
    }
  }
  uv.needsUpdate = true;
}

// Raylı arşiv raflarındaki klasör sırtları (Claude Duet, 22.12 Bölüm 2 kontrolü): düz şerit yerine
// tek tek klasörler, etiketler, 2026'da solmuş, eksik ve küflü. 1 m genişlik x 0,28 m yükseklik.
const _spineCache = {};
function fileSpineTexture(era) {
  if (_spineCache[era]) return _spineCache[era];
  const past = era === 'past';
  const W = 1024, H = 288;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let seed = past ? 1986 : 2026;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = past ? '#1d1a16' : '#0c0b0a'; g.fillRect(0, 0, W, H);
  const cols = past
    ? ['#8b7a5a', '#6f7a5e', '#7d5a46', '#5d6a78', '#a08f68', '#6a5040', '#8a8a7a', '#4f5e4c']
    : ['#4a4234', '#3c4236', '#4a3428', '#353c44', '#544a38', '#3a2c22', '#4a4a42', '#2e3a2c'];
  let x = 0;
  while (x < W) {
    const w = Math.round(28 + rnd() * 46);
    if (!past && rnd() < 0.14) { x += w; continue; } // 2026: çekilip götürülmüş klasör boşluğu
    const top = Math.round((past ? 10 : 20) + rnd() * (past ? 22 : 60));
    const col = cols[Math.floor(rnd() * cols.length)];
    const lean = !past && rnd() < 0.2 ? (rnd() - 0.5) * 0.12 : 0;
    g.save(); g.translate(x + w / 2, H); g.rotate(lean);
    g.fillStyle = col; g.fillRect(-w / 2 + 1, -(H - top), w - 2, H - top);
    // kenar gölgesi ve sırt kabartısı
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-w / 2 + 1, -(H - top), 3, H - top); g.fillRect(w / 2 - 4, -(H - top), 3, H - top);
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(-w / 2 + 5, -(H - top), 2, H - top);
    // etiket
    const ly = -(H - top) + 26 + rnd() * 30, lh = 34 + rnd() * 26;
    g.fillStyle = past ? 'rgba(230,222,200,0.92)' : 'rgba(150,140,120,0.55)';
    g.fillRect(-w / 2 + 6, ly, w - 12, lh);
    g.fillStyle = past ? 'rgba(40,34,28,0.85)' : 'rgba(30,26,22,0.6)';
    g.font = 'bold 15px monospace'; g.textAlign = 'center';
    const n = String(Math.floor(rnd() * 900) + 100);
    for (let i = 0; i < 3; i++) g.fillText(n[i], 0, ly + 14 + i * 12);
    // parmak deliği
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.ellipse(0, -46, Math.min(7, w / 5), 11, 0, 0, Math.PI * 2); g.fill();
    g.restore();
    x += w;
  }
  if (!past) {
    // nem ve küf lekeleri, su çizgisi
    for (let i = 0; i < 26; i++) {
      const rx = rnd() * W, ry = H * (0.45 + rnd() * 0.55), rr = 20 + rnd() * 70;
      const gr = g.createRadialGradient(rx, ry, 0, rx, ry, rr);
      gr.addColorStop(0, 'rgba(20,26,14,0.55)'); gr.addColorStop(1, 'rgba(20,26,14,0)');
      g.fillStyle = gr; g.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
    }
    g.fillStyle = 'rgba(10,8,6,0.35)'; g.fillRect(0, H * 0.82, W, H * 0.18);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(1, 1 / 0.28);
  t.anisotropy = 4;
  _spineCache[era] = t;
  return t;
}

function stdMat(tex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex.map,
    bumpMap: tex.bumpMap || null,
    bumpScale: opts.bumpScale ?? 0.6,
    roughness: opts.roughness ?? 0.92,
    metalness: opts.metalness ?? 0.0,
    color: opts.color ?? 0xffffff,
    side: opts.side ?? THREE.FrontSide,
  });
}

function floodWaterTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#091214';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const x = (i * 73) % 256, y = (i * 137) % 256;
    const r = 8 + (i % 24);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(32,54,58,0.16)' : 'rgba(6,10,12,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Chapter2 {
  constructor(scene, audio) {
    this.chapter = 2;
    this.scene = scene;
    this.audio = audio;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.era = 'past';
    this.colliders = [];
    this.interactables = [];
    this.flickerLights = [];
    this.emergencyLights = [];
    this.doors = {};
    this.anim = [];
    this.state = { ch2: createChapter2State() };
    this.blackout = 0;
    this.waterMeshes = [];
    this.rackRows = [];
    this.hideSpots = [
      { x: -7.2, z: 9.6, r: 1.2 },
      { x: 7.2, z: 7.1, r: 1.2 },
      { x: -7.2, z: 4.5, r: 1.2 },
      { x: 7.2, z: 2.0, r: 1.2 },
    ];
    this._materials();
  }

  _materials() {
    this.mats = {};
    for (const era of ['past', 'future']) {
      this.mats[era] = {
        wall: stdMat(concreteTexture(era), { bumpScale: 0.85, color: era === 'past' ? 0xd8ddd6 : 0x8a928e }),
        floor: stdMat(floorTileTexture(era), { bumpScale: 0.55, roughness: era === 'past' ? 0.55 : 0.75 }),
        ceil: stdMat(ceilingTexture(era), { color: era === 'past' ? 0xc8cec8 : 0x707674 }),
        metal: stdMat(rustedMetalTexture(era), { roughness: 0.5, metalness: 0.65, bumpScale: 0.45, color: era === 'past' ? 0xa6a298 : 0x9a9088 }),
        wood: stdMat(woodTexture(era), { roughness: 0.72 }),
        fabric: stdMat(fabricTexture(era), { roughness: 1 }),
      };
    }
    this.mats.dark = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.82 });
    this.mats.glass = new THREE.MeshStandardMaterial({ color: 0x223844, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.35 });
    this.mats.waterTex = floodWaterTexture();
    this.mats.water = new THREE.MeshStandardMaterial({
      map: this.mats.waterTex,
      color: 0x16262a,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.86,
    });
  }

  clear() {
    while (this.root.children.length) {
      const ch = this.root.children.pop();
      ch.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    this.colliders = [];
    this.interactables = [];
    this.flickerLights = [];
    this.emergencyLights = [];
    this.doors = {};
    this.anim = [];
    this.waterMeshes = [];
    this.rackRows = [];
    this.echo = null;
    this.waterBarrierCollider = null;
    this.sparkGroup = null;
    this.rippleRing = null;
    this.vaultDialCanvas = null;
  }

  box(w, h, d, mat, x, y, z, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (opts.tile) scaleBoxUVs(geo, w, h, d, opts.tile);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    this.root.add(m);
    if (opts.collide) {
      this.colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minZ: z - d / 2, maxZ: z + d / 2,
        tag: opts.tag || null,
      });
    }
    return m;
  }

  wall(x1, z1, x2, z2, mat, h = WALL_H) {
    const dx = x2 - x1, dz = z2 - z1;
    const w = Math.abs(dx) > Math.abs(dz) ? Math.abs(dx) : 0.24;
    const d = Math.abs(dx) > Math.abs(dz) ? 0.24 : Math.abs(dz);
    return this.box(w, h, d, mat, (x1 + x2) / 2, h / 2, (z1 + z2) / 2, { collide: true, tile: 0.45 });
  }

  decal(tex, w, h, x, y, z, ry = 0, opts = {}) {
    const mat = new THREE.MeshStandardMaterial({
      map: tex, transparent: true, roughness: 0.9, depthWrite: false,
      opacity: opts.opacity ?? 1, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    if (opts.flat) { m.rotation.x = -Math.PI / 2; m.rotation.z = ry; }
    else m.rotation.y = ry;
    this.root.add(m);
    return m;
  }

  _wallSign(text, w, h, x, y, z, ry, opts = {}) {
    const tex = signTexture(text, opts);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    m.position.set(x, y, z); m.rotation.y = ry;
    if (opts.tilt) m.rotation.z = opts.tilt;
    this.root.add(m);
    return m;
  }

  _hangingCable(x, z, len = 1.2, spark = false) {
    const g = new THREE.Group();
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, len, 6),
      new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 })
    );
    wire.position.y = -len / 2;
    g.add(wire);
    let spk = null;
    if (spark) {
      spk = new THREE.PointLight(0x66ccff, 0, 5, 2);
      spk.position.y = -len;
      g.add(spk);
    }
    g.position.set(x, WALL_H, z);
    this.root.add(g);
    const ph = Math.random() * 6;
    this.anim.push((t) => {
      g.rotation.z = Math.sin(t * 1.1 + ph) * 0.06;
      if (spk) {
        const active = !(this.state.ch2 && this.state.ch2.valveOpen);
        spk.intensity = active && Math.sin(t * 19 + ph) > 0.86 ? 5.5 : 0;
      }
    });
    return g;
  }

  // -------------------------------------------------------------------------
  // İnşa
  // -------------------------------------------------------------------------
  build(era = 'past') {
    this.clear();
    this.era = era;
    const M = this.mats[era];
    this.M = M;

    this._buildShell(M);
    this._buildDoors(M);
    this._buildElevator(M);
    this._buildB2Hall(M);
    this._buildRecordOffice(M);
    this._buildArchiveLabyrinth(M);
    this._buildPumpAndStorage(M);
    this._buildVaultAndCore(M);
    this._buildFloodwater(era);
    this._buildLights(era);
    this._buildAtmosphere(era);
    buildLore(this, 2); // Bölüm 2 hikâye notları (Claude Duet, src/world/lore.js)
    this.applyState(this.state);
  }

  // -------------------------------------------------------------------------
  // Mimari kabuk
  // -------------------------------------------------------------------------
  _buildShell(M) {
    // Ana zemin & tavan (z = -16..23, x = -9..9)
    this.box(18, 0.2, 39, M.floor, 0, -0.1, 3.5, { tile: 0.48 });
    this.box(18, 0.2, 39, M.ceil, 0, WALL_H + 0.1, 3.5, { tile: 0.4 });

    // Asansör şaftı (x=-2.5..2.5, z=19..23)
    this.wall(-2.5, 23, 2.5, 23, M.metal);
    this.wall(-2.5, 19, -2.5, 23, M.metal);
    this.wall(2.5, 19, 2.5, 23, M.metal);

    // Güney duvarı (z=19), asansör kapısı boşluğu x=-1.3..1.3
    this.wall(-9, 19, -1.3, 19, M.wall);
    this.wall(1.3, 19, 9, 19, M.wall);

    // Doğu ve batı ana dış duvarlar (z=-11..19)
    this.wall(-9, -11, -9, 19, M.wall);
    this.wall(9, -11, 9, 19, M.wall);

    // B2 Holü ile Kayıt Odası (Dr. Aral ofisi) arası (x=3, z=11..19), kapı z=14.2..15.8
    this.wall(3, 11, 3, 14.2, M.wall);
    this.wall(3, 15.8, 3, 19, M.wall);

    // B2 Holü/Ofis ile Arşiv Labirenti arası (z=11), kapı x=-1.4..1.4
    this.wall(-9, 11, -1.4, 11, M.wall);
    this.wall(1.4, 11, 9, 11, M.wall);

    // Arşiv Labirenti ile Pompa/Geçit arası (z=1), geçit x=-1.5..1.5
    this.wall(-9, 1, -1.5, 1, M.wall);
    this.wall(1.5, 1, 9, 1, M.wall);

    // Su Pompası Odası (x=-9..-2, z=-5..1) doğu duvarı (x=-2), kapı z=-2.8..-1.2
    this.wall(-2, -5, -2, -2.8, M.wall);
    this.wall(-2, -1.2, -2, 1, M.wall);

    // Teknik Depo (x=2..9, z=-5..1) batı duvarı (x=2), kapı z=-2.8..-1.2
    this.wall(2, -5, 2, -2.8, M.wall);
    this.wall(2, -1.2, 2, 1, M.wall);

    // Pompa/Geçit ile Büyük Zaman Kasası Holü arası (z=-5), geçit x=-1.5..1.5
    this.wall(-9, -5, -1.5, -5, M.wall);
    this.wall(1.5, -5, 9, -5, M.wall);

    // Büyük Zaman Kasası duvarı (z=-11), kasa kapısı x=-1.6..1.6
    this.wall(-9, -11, -1.6, -11, M.metal);
    this.wall(1.6, -11, 9, -11, M.metal);

    // Çekirdek Koridoru (x=-5..5, z=-16..-11)
    this.wall(-5, -16, -5, -11, M.metal);
    this.wall(5, -16, 5, -11, M.metal);
    this.wall(-5, -16, 5, -16, M.metal);

    // Tavan boruları (B2 bodrum hissi)
    const pipeMat = new THREE.MeshStandardMaterial({ color: this.era === 'past' ? 0x506058 : 0x3b2c24, roughness: 0.55, metalness: 0.65 });
    for (const px of [-6.5, -2.2, 2.2, 6.5]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 28, 8), pipeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(px, WALL_H - 0.16, 4);
      this.root.add(pipe);
    }
    // Kapı üstü lentolar
    this.box(2.6, 0.8, 0.28, M.metal, 0, WALL_H - 0.4, 19);
    this.box(2.8, 0.8, 0.28, M.wall, 0, WALL_H - 0.4, 11);
    this.box(3.0, 0.8, 0.28, M.wall, 0, WALL_H - 0.4, 1);
    this.box(3.0, 0.8, 0.28, M.wall, 0, WALL_H - 0.4, -5);
    this.box(3.2, 0.7, 0.34, M.metal, 0, WALL_H - 0.35, -11);
  }

  // -------------------------------------------------------------------------
  // Kapılar
  // -------------------------------------------------------------------------
  _makeDoor(id, x, z, axis, w, h, mat, opts = {}) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'x' ? w : 0.08, h, axis === 'x' ? 0.08 : w),
      mat
    );
    panel.position.set(axis === 'x' ? w / 2 : 0, h / 2, axis === 'x' ? 0 : w / 2);
    pivot.add(panel);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.18), this.mats[this.era].metal);
    handle.position.set(axis === 'x' ? w - 0.16 : 0, 1.05, axis === 'x' ? 0 : w - 0.16);
    pivot.add(handle);
    this.root.add(pivot);

    const collider = axis === 'x'
      ? { minX: x, maxX: x + w, minZ: z - 0.14, maxZ: z + 0.14, doorId: id }
      : { minX: x - 0.14, maxX: x + 0.14, minZ: z, maxZ: z + w, doorId: id };
    this.colliders.push(collider);

    const openAngle = opts.openAngle ?? (axis === 'x' ? -Math.PI * 0.48 : Math.PI * 0.48);
    const door = { id, pivot, collider, open: !!opts.open, locked: !!opts.locked, angle: opts.open ? openAngle : 0, target: opts.open ? openAngle : 0, openAngle };
    pivot.rotation.y = door.angle;
    collider.disabled = door.open;
    this.doors[id] = door;
    return door;
  }

  _buildDoors(M) {
    const past = this.era === 'past';
    this._makeDoor('officeDoor', 3, 14.2, 'z', 1.56, 2.35, M.wood, { open: !past });
    this._makeDoor('archiveDoor', -1.35, 11, 'x', 2.7, 2.45, M.metal, { open: true, openAngle: -Math.PI * 0.42 });
    this._makeDoor('pumpDoor', -2, -2.8, 'z', 1.56, 2.35, M.metal, { open: false, openAngle: -Math.PI * 0.48 });
    this._makeDoor('storageDoor', 2, -2.8, 'z', 1.56, 2.35, M.metal, { open: !past, openAngle: Math.PI * 0.48 });

    // Büyük Zaman Kasası Çelik Kapısı (z=-11, x=-1.6..1.6) — iki kanatlı ağır sürgülü çelik kapı
    const left = this.box(1.6, 2.7, 0.28, M.metal, -0.8, 1.35, -11);
    const right = this.box(1.6, 2.7, 0.28, M.metal, 0.8, 1.35, -11);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 8, 20), M.metal);
    wheel.position.set(0.55, 0, 0.2); // kapı kanadının merkezine göre (kanat zaten y=1,35'te); eskiden 2,7 m'de tabelanın üstündeydi
    left.add(wheel);
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.05), M.metal);
      sp.rotation.z = (i * Math.PI) / 4;
      wheel.add(sp);
    }
    const vaultCol = { minX: -1.6, maxX: 1.6, minZ: -11.2, maxZ: -10.8, doorId: 'vault' };
    this.colliders.push(vaultCol);
    this.doors.vault = { id: 'vault', left, right, wheel, collider: vaultCol, locked: true, slide: 0 };
  }

  // -------------------------------------------------------------------------
  // Asansör Şaftı / Kabin (Başlangıç)
  // -------------------------------------------------------------------------
  _buildElevator(M) {
    const past = this.era === 'past';
    this._wallSign('KAT: B2 — ARŞİV & ZAMAN KASASI', 2.0, 0.42, 0, 2.55, 22.84, Math.PI, {
      bg: past ? '#1c2420' : '#1a0c0c', fg: past ? '#d8e0c8' : '#cc4433', fontSize: 38, height: 110,
    });
    // yan korkuluklar
    for (const sx of [-2.3, 2.3]) {
      this.box(0.08, 0.08, 3.6, M.metal, sx, 1.0, 21);
    }
    if (!past) {
      // 2026: yarı açık sıkışık tavan kapağı ve bakım merdiveni
      this.box(1.1, 0.08, 1.1, M.metal, -0.6, WALL_H - 0.15, 21.8).rotation.z = 0.28;
      for (let i = 0; i < 7; i++) {
        this.box(0.55, 0.035, 0.04, M.metal, -1.9, 0.45 + i * 0.42, 22.75);
      }
      this.decal(bloodDecalTexture(31), 1.4, 1.2, 0.6, 0.014, 20.6, 0.2, { flat: true, opacity: 0.7 });
      this.decal(handprintDecalTexture(9), 0.45, 0.45, 2.36, 1.5, 20.4, -Math.PI / 2);
      this._hangingCable(-1.0, 20.2, 1.1);
    } else {
      // 1986: asansör kontrol paneli
      this.box(0.3, 0.7, 0.08, M.metal, 1.8, 1.35, 19.16);
    }
  }

  // -------------------------------------------------------------------------
  // B2 Holü & Kartoteks
  // -------------------------------------------------------------------------
  _buildB2Hall(M) {
    const past = this.era === 'past';
    // Yönlendirme tabelaları
    this._wallSign('B2 ARŞİV LABİRENTİ ↑', 1.8, 0.38, 0, 2.82, 11.15, 0, { bg: past ? '#1c2622' : '#261414', fg: '#e2dcd0', fontSize: 44, height: 110 });
    this._wallSign('DR. N. ARAL — KAYIT ODASI →', 1.6, 0.32, 2.85, 2.3, 15.0, -Math.PI / 2, { bg: past ? '#d4cec0' : '#4a4640', fg: '#161616', fontSize: 38, height: 100 });
    this._wallSign('← KARTOTEKS', 1.1, 0.26, -3.2, 2.3, 11.15, 0, { bg: past ? '#d4cec0' : '#4a4640', fg: '#161616', fontSize: 42, height: 100 });

    // Kartoteks dolabı (batı duvar, x=-6.4, z=15.0)
    this.box(1.1, 1.35, 2.8, M.metal, -7.8, 0.675, 15.0, { collide: true });
    // çekmece çizgileri
    const drawerMat = new THREE.MeshStandardMaterial({ color: past ? 0x5c665c : 0x3b302a, roughness: 0.65, metalness: 0.45 });
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const pull = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.56), drawerMat);
        pull.position.set(-7.22, 0.28 + r * 0.38, 13.95 + c * 0.68);
        this.root.add(pull);
      }
    }
    // 2026'da bir çekmece dışarı fırlamış ve üzerinde okunabilir kart var
    if (!past) {
      this.box(0.55, 0.24, 0.56, M.metal, -6.95, 0.66, 15.3);
      const card = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.22),
        new THREE.MeshStandardMaterial({ map: paperTexture(['DENEK 0', 'ORHAN B.', 'KONUM: ...'], { aged: true }), roughness: 0.9 })
      );
      card.rotation.x = -Math.PI / 2;
      card.position.set(-6.9, 0.8, 15.3);
      this.root.add(card);
      const glow = new THREE.PointLight(0x88bbaa, 0.9, 2.4, 2);
      glow.position.set(-6.8, 1.15, 15.3);
      this.root.add(glow);
    }

    this.interactables.push({
      id: 'cardCatalog',
      pos: new THREE.Vector3(-6.8, 1.0, 15.3),
      radius: 2.2,
      label: () => (past ? '[E] Kartoteks dolabını incele' : '[E] Çürümüş kartoteks kartını oku'),
      action: (s, game) => {
        const c2 = s.ch2;
        if (past) {
          game.showNote(
            'KARTOTEKS — B2 ARŞİV (1986)',
            'Yüzlerce hasta dosyası düzenli olarak sıralanmış.\n\nAma "DENEK 0 — ORHAN B." kartının yeri boş; biri kartı 1986\'da koparıp çıkarmış.\n\nRaf numarasını bilmeden tüm arşivi taramak zor. 2026\'daki arkadaşın kartoteks çekmecesinde bir iz bulabilir.'
          );
        } else {
          game.patchCh2({ cardCatalogRead: true });
          game.showNote(
            'SU HASARLI KARTOTEKS KARTI (2026)',
            'Çekmecenin dibinde küflenmiş ama hâlâ okunabilen tek bir indeks kartı:\n\n' +
            '  DENEK 0 — ORHAN B.\n' +
            '  DOSYA KONUMU: RAF ' + c2.fileShelf + '\n' +
            '  NOT: "Zaman Kasası 1. Kadran kodu dosyanın içindedir."\n\n' +
            'Bu raf numarasını 1986\'daki arkadaşına bildir!'
          );
        }
      },
    });

    // Hol dekoru: bank, evrak masası, 2026'da su birikintileri & enkaz
    this.box(0.55, 0.45, 2.2, M.wood, -8.4, 0.225, 12.6, { collide: true });
    if (!past) {
      this.decal(puddleTexture(11), 3.6, 2.8, -2.0, 0.012, 14.5, 0.2, { flat: true, opacity: 0.78 });
      this.decal(moldDecalTexture(14), 2.5, 1.8, -8.86, 1.6, 17.0, Math.PI / 2, { opacity: 0.8 });
      this.decal(writingDecalTexture('SU YÜKSELİYOR\nVANAYI AÇ', { color: 'rgba(180,35,30,0.78)', fontSize: 64, wear: 40 }), 2.2, 1.1, -3.5, 1.7, 11.14, 0);
      this._hangingCable(-1.8, 16.5, 1.3);
    }
  }

  // -------------------------------------------------------------------------
  // Kayıt Odası (Dr. Aral'ın Ofisi & Bant Bulmacası)
  // -------------------------------------------------------------------------
  _buildRecordOffice(M) {
    const past = this.era === 'past';
    // Dr. Aral'ın çalışma masası (x=6.4, z=16.5)
    this.box(2.2, 0.78, 1.0, M.wood, 6.4, 0.39, 16.5, { collide: true });

    // Makaralı bant oynatıcı (masa üstü, x=6.2, z=16.5)
    const deck = this.box(0.68, 0.24, 0.44, past ? M.dark : M.metal, 6.2, 0.9, 16.5);
    const reelMat = new THREE.MeshStandardMaterial({ color: past ? 0x222628 : 0x557766, metalness: 0.6, roughness: 0.35 });
    for (const rx of [-0.18, 0.18]) {
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16), reelMat);
      reel.position.set(rx, 0.14, 0);
      deck.add(reel);
    }
    const deckLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x111111, emissive: past ? 0x441111 : 0x22ee66, emissiveIntensity: past ? 0.4 : 2.2 })
    );
    deckLed.position.set(0.26, 0.13, 0.16);
    deck.add(deckLed);

    this.interactables.push({
      id: 'tapePlayer',
      pos: new THREE.Vector3(6.2, 0.95, 16.5),
      radius: 2.2,
      label: (s) => {
        if (past) return '[E] Makaralı bant oynatıcıyı incele';
        if (s.ch2.tapeHeard) return '[E] Aral\'ın bandını tekrar dinle';
        return s.ch2.tapeBoxed ? '[E] Zaman kutusundaki bandı oynat' : '[E] Taşınabilir bant oynatıcıyı incele';
      },
      action: (s, game) => {
        const c2 = s.ch2;
        if (past) {
          this.audio.denied();
          game.say('Oynatıcının motoru yanmış, makara dönmüyor. Ama bandı metal zaman kutusuna koyarsan gelecekte dinlenebilir.', 5.5);
          return;
        }
        if (!c2.tapeBoxed) {
          this.audio.denied();
          game.say('Araştırma ekibinin getirdiği oynatıcı çalışıyor ama odadaki tüm bantlar nemden çürümüş. 1986\'dan sağlam bir bant gerek.', 5.5);
          return;
        }
        this.audio.radioStatic(1.1);
        this.audio.tapeReel?.(4); // makara sesi (Claude Duet)
        setTimeout(() => this.audio.whisper(), 450);
        const firstTime = !c2.tapeHeard;
        if (firstTime) game.patchCh2({ tapeHeard: true });
        game.showNote(
          'DR. N. ARAL — BANT KAYDI #09 (DİNLENDİ)',
          '[Cızırtı… makara yavaşça dönüyor]\n\n' +
          '"…Deney 9 kontrolden çıktı. Orhan artık tek bir saatte değil, kırk yılın tamamında yürüyor. Çekirdeği durdurmak için Büyük Kasa\'yı açmak şart."\n\n' +
          '"Kombinasyonun İKİNCİ PARÇASI:  [ ' + c2.combo[1] + ' ]"\n\n' +
          '[Ses bozuluyor. Aral\'ın sesi kesiliyor; yerini boğuk bir fısıltı alıyor:]\n' +
          '"…arkandayım… gece bitmiyor…"'
        );
        if (firstTime && game.triggerCh2Scare) {
          setTimeout(() => game.triggerCh2Scare('ch2TapeFace', 'face', 0.92), 1800);
        }
      },
    });

    // Bant rafı (doğu duvar, x=8.2, z=13.5)
    this.box(0.65, 2.2, 2.2, M.metal, 8.5, 1.1, 13.5, { collide: true });
    this.tapeReelMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0xc8a44a, metalness: 0.5, roughness: 0.4, emissive: 0x332200, emissiveIntensity: 0.5 })
    );
    this.tapeReelMesh.position.set(8.05, 1.28, 13.5);
    this.root.add(this.tapeReelMesh);

    this.interactables.push({
      id: 'tapeShelf',
      pos: new THREE.Vector3(7.9, 1.2, 13.5),
      radius: 2.1,
      label: (s) => (past ? (s.ch2.tapeTaken ? '[E] Bant rafı (Aral\'ın bandı alındı)' : '[E] Dr. Aral\'ın makara bandını al') : '[E] Çürümüş bant rafını incele'),
      action: (s, game) => {
        if (!past) { game.say('Raftaki bütün manyetik şeritler su ve küften erimiş.', 4); return; }
        if (s.ch2.tapeTaken) { game.say('Aral\'ın bandını zaten aldın. Kuzey duvarındaki metal zaman kutusuna koy.', 4); return; }
        this.audio.pickup();
        game.patchCh2({ tapeTaken: true });
        game.say('Makara bandı aldın: "DR. ARAL — BANT #09". Metal zaman kutusuna bırakabilirsin.', 4.5);
      },
    });

    // Metal Bant Zaman Kutusu (kuzey duvarı, x=5.5, z=11.45)
    this.box(0.7, 0.55, 0.5, M.metal, 5.5, 1.15, 11.45, { collide: true });
    this.tapeBoxLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffaa22, emissiveIntensity: 1.5 })
    );
    this.tapeBoxLed.position.set(5.5, 1.48, 11.72);
    this.root.add(this.tapeBoxLed);
    this._wallSign('ZAMAN KUTUSU', 0.65, 0.16, 5.5, 1.72, 11.16, 0, { bg: '#222', fg: '#e5b84b', fontSize: 34, height: 70 });

    this.interactables.push({
      id: 'tapeBox',
      pos: new THREE.Vector3(5.5, 1.15, 11.75),
      radius: 2.0,
      label: (s) => {
        if (past) return s.ch2.tapeBoxed ? '[E] Metal bant kutusu (bant içeride)' : '[E] Bandı metal zaman kutusuna koy';
        return s.ch2.tapeBoxed ? '[E] Metal bant kutusu (sağlam bant var — masada oynat)' : '[E] Metal bant kutusu (boş)';
      },
      action: (s, game) => {
        const c2 = s.ch2;
        if (past) {
          if (c2.tapeBoxed) { game.say('Bant hava geçirmez kutunun içinde. 2026\'da sağlam kalacak.', 3.5); return; }
          if (!c2.tapeTaken) { this.audio.denied(); game.say('Önce doğu duvarındaki raftan Dr. Aral\'ın bandını almalısın.', 4); return; }
          this.audio.lockerClank();
          game.patchCh2({ tapeBoxed: true });
          game.say('Bandı metal zaman kutusuna mühürledin. 2026\'daki arkadaşın masadaki oynatıcıda dinleyebilir.', 5);
        } else {
          if (!c2.tapeBoxed) { game.say('Kutu boş. 1986\'da biri buraya bir bant koymalı.', 4); return; }
          game.say('Kutu içinde kuru kalmış bir makara bant var! Masadaki oynatıcıda [E] ile dinle.', 4.5);
        }
      },
    });
  }

  // -------------------------------------------------------------------------
  // Arşiv Raf Labirenti (3 Raylı Raf + 4 Dosya Bölmesi + 2026 Enkazları)
  // -------------------------------------------------------------------------
  _buildArchiveLabyrinth(M) {
    const past = this.era === 'past';
    const rowZs = [8.4, 5.8, 3.2];
    // 2026'da her sırada bir taraf tavan enkazıyla kapalı:
    // Sıra 0 (z=8.4): batı (-4.3) kapalı -> çözüm pos=1 (doğu açık)
    // Sıra 1 (z=5.8): doğu (+4.3) kapalı -> çözüm pos=0 (batı açık)
    // Sıra 2 (z=3.2): batı (-4.3) kapalı -> çözüm pos=1 (doğu açık)
    const rubbleXs = [-4.3, 4.3, -4.3];

    for (let i = 0; i < 3; i++) {
      const rz = rowZs[i];
      // Zemin rayları
      for (const tz of [rz - 0.35, rz + 0.35]) {
        this.box(17.6, 0.03, 0.06, M.metal, 0, 0.015, tz);
      }

      // Sol ve sağ raf kanatları (pos=0 -> batı boşluk [-5.6..-3.0]; pos=1 -> doğu boşluk [3.0..5.6])
      const leftGroup = new THREE.Group();
      const rightGroup = new THREE.Group();
      this.root.add(leftGroup, rightGroup);

      // Raf gövdesi oluşturucu
      this._spineMats = this._spineMats || {};
      const fMat = this._spineMats[this.era] || (this._spineMats[this.era] = new THREE.MeshStandardMaterial({ map: fileSpineTexture(this.era), roughness: 0.88 }));
      const populateRack = (grp, len) => {
        const bodyGeo = new THREE.BoxGeometry(len, 2.55, 0.72);
        scaleBoxUVs(bodyGeo, len, 2.55, 0.72, 0.5);
        const body = new THREE.Mesh(bodyGeo, M.metal);
        body.position.set(0, 1.28, 0);
        grp.add(body);
        // Dosya sırtları: tek tek klasörler (fileSpineTexture)
        for (let yy of [0.55, 1.15, 1.75, 2.25]) {
          const sg = new THREE.BoxGeometry(len - 0.16, 0.28, 0.76);
          scaleBoxUVs(sg, len - 0.16, 0.28, 0.76, 1);
          const off = sg.attributes.uv; for (let q = 0; q < off.count; q++) off.setX(q, off.getX(q) + yy * 0.37 + i * 0.21);
          const strip = new THREE.Mesh(sg, fMat);
          strip.position.set(0, yy, 0);
          grp.add(strip);
        }
        if (!past) {
          // 2026'da hafif eğilme / pas hissi
          body.rotation.x = (i % 2 === 0 ? 0.04 : -0.04);
        }
      };

      // Kısa kanat (3.4m) ve uzun kanat (12.0m): pos'a göre hangi tarafta uzun olacağı değişir.
      // Daha temiz yaklaşım: iki ayrı durum grubu (grpPos0, grpPos1) + iki collider çifti; aktif olan görünür & çarpışır!
      const g0 = new THREE.Group(); // pos=0: [-9..-5.6] ve [-3..9]
      const g1 = new THREE.Group(); // pos=1: [-9..3] ve [5.6..9]
      const p0L = new THREE.Group(); p0L.position.set(-7.3, 0, rz); populateRack(p0L, 3.4); g0.add(p0L);
      const p0R = new THREE.Group(); p0R.position.set(3.0, 0, rz); populateRack(p0R, 12.0); g0.add(p0R);
      const p1L = new THREE.Group(); p1L.position.set(-3.0, 0, rz); populateRack(p1L, 12.0); g1.add(p1L);
      const p1R = new THREE.Group(); p1R.position.set(7.3, 0, rz); populateRack(p1R, 3.4); g1.add(p1R);
      this.root.add(g0, g1);

      const c0L = { minX: -9, maxX: -5.6, minZ: rz - 0.4, maxZ: rz + 0.4 };
      const c0R = { minX: -3.0, maxX: 9, minZ: rz - 0.4, maxZ: rz + 0.4 };
      const c1L = { minX: -9, maxX: 3.0, minZ: rz - 0.4, maxZ: rz + 0.4 };
      const c1R = { minX: 5.6, maxX: 9, minZ: rz - 0.4, maxZ: rz + 0.4 };
      this.colliders.push(c0L, c0R, c1L, c1R);

      // 1986 tekerlekli kaydırma kolu (her sıranın güney orta noktasında)
      const standX = 0, standZ = rz + 0.72;
      this.box(0.24, 1.05, 0.24, M.metal, standX, 0.525, standZ, { collide: true });
      const crank = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.03, 8, 16),
        new THREE.MeshStandardMaterial({ color: past ? 0xccaa33 : 0x4a3a2a, metalness: 0.6, roughness: 0.4 })
      );
      crank.position.set(standX, 1.08, standZ + 0.15);
      this.root.add(crank);

      const rowIndex = i;
      this.rackRows.push({ g0, g1, c0L, c0R, c1L, c1R, crank });

      this.interactables.push({
        id: 'shelfCrank' + i,
        pos: new THREE.Vector3(standX, 1.05, standZ + 0.15),
        radius: 1.9,
        label: (s) => {
          const cur = (s.ch2.shelfPos && s.ch2.shelfPos[rowIndex]) || 0;
          if (!past) return '[E] Paslı raf kolu (2026\'da kaynamış — ' + (cur === 0 ? 'Batı açık' : 'Doğu açık') + ')';
          return '[E] ' + (rowIndex + 1) + '. Raf sırasını kaydır (şu an: ' + (cur === 0 ? 'Batı açık → Doğu aç' : 'Doğu açık → Batı aç') + ')';
        },
        action: (s, game) => {
          if (!past) {
            this.audio.denied();
            game.say('Raf kolu 40 yıllık pasla kilitlenmiş. Hangi tarafın enkazla kapalı olduğunu 1986\'ya söyle, rafları oradan kaydırsın.', 5);
            return;
          }
          const next = [...(s.ch2.shelfPos || [0, 1, 0])];
          next[rowIndex] = next[rowIndex] ? 0 : 1;
          this.audio.heavyDoor();
          game.patchCh2({ shelfPos: next });
          game.say((rowIndex + 1) + '. raf sırası rayda kaydı (' + (next[rowIndex] === 0 ? 'Batı geçidi açık' : 'Doğu geçidi açık') + ').', 3.5);
        },
      });

      // 2026'da bir tarafı kapatan çökmüş tavan & devrik raf enkazı
      if (!past) {
        const rx = rubbleXs[i];
        this.box(2.7, 1.35, 1.15, M.wall, rx, 0.68, rz, { collide: true });
        for (let k = 0; k < 4; k++) {
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + (k % 2) * 0.14, 0), M.wall);
          rock.position.set(rx - 0.9 + k * 0.6, 1.2 + (k % 2) * 0.2, rz + (k % 2 ? 0.3 : -0.3));
          this.root.add(rock);
        }
        this._wallSign('ENKAZ — KAPALI', 1.2, 0.26, rx, 1.55, rz + 0.62, 0, { bg: '#3a1010', fg: '#ff8877', fontSize: 40, height: 90, tilt: 0.08 });
      }
    }

    // 4 Etiketli Dosya Bölmesi (Denek 0 dosyası bunlardan birinde: A-3, B-2, B-4, C-1)
    const shelfCoords = [
      { id: 'A-3', x: -8.35, z: 9.7, ry: Math.PI / 2 },
      { id: 'B-2', x: 8.35, z: 7.1, ry: -Math.PI / 2 },
      { id: 'B-4', x: -8.35, z: 4.5, ry: Math.PI / 2 },
      { id: 'C-1', x: 8.35, z: 2.0, ry: -Math.PI / 2 },
    ];
    for (const sc of shelfCoords) {
      const wx = sc.x > 0 ? 8.65 : -8.65;
      this.box(0.55, 2.2, 1.1, M.metal, wx, 1.1, sc.z, { collide: true });
      this._wallSign('RAF ' + sc.id, 0.56, 0.2, wx + (sc.x > 0 ? -0.3 : 0.3), 2.38, sc.z, sc.ry, {
        bg: past ? '#ded8c6' : '#3a3834', fg: '#151515', fontSize: 48, height: 90,
      });
      this.interactables.push({
        id: 'shelf_' + sc.id,
        pos: new THREE.Vector3(sc.x, 1.2, sc.z),
        radius: 2.0,
        label: () => '[E] Raf ' + sc.id + ' dosyalarını kontrol et',
        action: (s, game) => {
          const c2 = s.ch2;
          if (!past) {
            game.say('Raf ' + sc.id + ' tamamen su çekmiş, kâğıtlar hamura dönmüş. Dosya ancak 1986\'da okunabilir.', 4.5);
            return;
          }
          if (sc.id !== c2.fileShelf) {
            game.say('Raf ' + sc.id + ': sıradan hasta dosyaları var. Denek 0 burada değil.', 3.5);
            return;
          }
          this.audio.pickup();
          if (!c2.shelfFileTaken) game.patchCh2({ shelfFileTaken: true });
          game.showNote(
            'DENEK 0 — ORHAN B. (RAF ' + sc.id + ')',
            'Klinik Dosya #000 — 9. Koğuş, 1986\n\n' +
            'Hasta: Orhan B. (34). 11 gün kesintisiz uykusuzluk deneyi.\n' +
            'Son gözlem (14.03.1986 03:12): "Saat durdu, koridor ikiye bölündü" diye fısıldadı.\n\n' +
            'Dosyanın arkasına Dr. Aral\'ın el yazısıyla iliştirilmiş not:\n' +
            '  BÜYÜK ZAMAN KASASI — 1. PARÇA:  [ ' + c2.combo[0] + ' ]\n\n' +
            'Not: Diğer iki parça Bant Odası ve Büyük Kasa\'daki eşzamanlı kollardadır.'
          );
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // Su Pompası Odası & Teknik Depo
  // -------------------------------------------------------------------------
  _buildPumpAndStorage(M) {
    const past = this.era === 'past';
    this._wallSign('← SU POMPASI', 1.1, 0.24, -2.14, 2.52, -2.0, Math.PI / 2, { bg: past ? '#1c2620' : '#2a1212', fg: '#e5e0d4', fontSize: 40, height: 90 });
    this._wallSign('TEKNİK DEPO →', 1.1, 0.24, 2.14, 2.52, -2.0, -Math.PI / 2, { bg: past ? '#1c2620' : '#2a1212', fg: '#e5e0d4', fontSize: 40, height: 90 });

    // TEKNİK DEPO (x=2..9, z=-5..1): Demir çubuk / kapı takozu
    this.box(0.8, 1.0, 2.4, M.metal, 7.6, 0.5, -2.0, { collide: true });
    this.pumpWedgeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: 0xb55a2a, metalness: 0.7, roughness: 0.4 })
    );
    this.pumpWedgeMesh.rotation.z = Math.PI / 2;
    this.pumpWedgeMesh.position.set(7.45, 1.06, -2.0);
    this.root.add(this.pumpWedgeMesh);

    this.interactables.push({
      id: 'pumpWedge',
      pos: new THREE.Vector3(7.3, 1.05, -2.0),
      radius: 2.0,
      label: (s) => (past ? (s.ch2.pumpWedgeTaken ? '[E] Tezgâh (demir çubuk alındı)' : '[E] Ağır demir çubuğu al (kapı takozu)') : '[E] Paslı bakım tezgâhı'),
      action: (s, game) => {
        if (!past) { game.say('Tezgâhın üstü pas ve su dolu. Aletler çoktan çürümüş.', 3.5); return; }
        if (s.ch2.pumpWedgeTaken) { game.say('Demir çubuğu zaten aldın. Pompa odasının tahliye kapısını bloke edebilirsin.', 4); return; }
        this.audio.pickup();
        game.patchCh2({ pumpWedgeTaken: true });
        game.say('Ağır demir çubuğu aldın. Pompa odasının kapısını açık kilitleyebilirsin.', 4.5);
      },
    });

    // SU POMPASI ODASI (x=-9..-2, z=-5..1)
    // Büyük dökme demir pompa gövdesi
    this.box(1.8, 1.25, 1.4, M.metal, -6.5, 0.625, -2.0, { collide: true });
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 14), M.metal);
    motor.rotation.z = Math.PI / 2;
    motor.position.set(-6.5, 1.45, -2.0);
    this.root.add(motor);

    // Kırmızı Tahliye Vanası (x=-5.4, z=-2.0)
    this.valveWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.04, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xbb2222, roughness: 0.45, metalness: 0.4 })
    );
    this.valveWheel.position.set(-5.45, 1.25, -2.0);
    this.valveWheel.rotation.y = Math.PI / 2;
    this.root.add(this.valveWheel);

    // Pompa odası kapı kilitleme/takoz noktası (x=-2.2, z=-2.0)
    this.pumpBlockMesh = this.box(0.18, 0.08, 0.55, M.metal, -2.15, 0.05, -2.55);
    this.interactables.push({
      id: 'pumpDoorProp',
      pos: new THREE.Vector3(-2.35, 0.9, -2.0),
      radius: 1.9,
      label: (s) => {
        if (s.ch2.pumpDoorBlocked) return '[E] Pompa kapısı demir çubukla açık sabitlenmiş';
        return past ? '[E] Pompa odası kapısını demir çubukla bloke et' : '[E] Pompa odası kapı eşiği';
      },
      action: (s, game) => {
        const c2 = s.ch2;
        if (c2.pumpDoorBlocked) { game.say('Kapı sıkıca sabitlenmiş; tahliye kanalı 40 yıl boyunca açık kalacak.', 3.5); return; }
        if (!past) { game.say('Kapı eşiği suyun altında. 1986\'da biri bu kapıyı açık bırakmalıydı.', 4); return; }
        if (!c2.pumpWedgeTaken) { this.audio.denied(); game.say('Kapı yaylı, kendi kendine kapanıyor. Teknik depodan ağır bir demir çubuk bul.', 4.5); return; }
        this.audio.lockerClank();
        game.patchCh2({ pumpDoorBlocked: true });
        game.say('Demir çubuğu kapı menteşesine sıkıştırdın! Şimdi tahliye vanasını açabilirsin.', 4.5);
      },
    });

    this.interactables.push({
      id: 'pumpValve',
      pos: new THREE.Vector3(-5.3, 1.25, -2.0),
      radius: 2.1,
      label: (s) => (s.ch2.valveOpen ? '[E] Tahliye vanası (AÇIK — pompa çalışıyor)' : '[E] Tahliye vanasını aç'),
      action: (s, game) => {
        const c2 = s.ch2;
        if (c2.valveOpen) { game.say('Vana sonuna kadar açık; su tahliye kanalına akıyor.', 3); return; }
        if (!past) { this.audio.denied(); game.say('Vana 40 yıllık kireç ve pasla kaynamış. 1986\'da açılmalı.', 4.5); return; }
        if (!c2.pumpDoorBlocked) {
          this.audio.denied();
          game.say('Önce pompa odasının kapısını demir çubukla açık sabitlemelisin; yoksa tahliye basıncı kapıyı kapatır!', 5);
          return;
        }
        this.audio.heavyDoor();
        this.audio.breakerClack();
        game.patchCh2({ valveOpen: true });
        game.say('Vana döndü! Pompa gürleyerek çalışmaya başladı — 2026\'daki su kırk yılda tamamen çekilecek… ama bu gürültü bir şeyi uyandırdı!', 6);
        if (game.triggerCh2Scare) {
          setTimeout(() => game.triggerCh2Scare('ch2PumpNoise', 'shadow', 0.85), 1600);
        }
      },
    });

    // 2026'da Büyük Kasa girişindeki elektrikli su bariyeri (z=-5, x=-1.5..1.5)
    if (!past) {
      this.waterBarrierCollider = { minX: -1.6, maxX: 1.6, minZ: -5.15, maxZ: -4.65 };
      this.colliders.push(this.waterBarrierCollider);
      this.sparkGroup = new THREE.Group();
      this.sparkGroup.add(this._hangingCable(-0.6, -4.85, 2.7, true));
      this.sparkGroup.add(this._hangingCable(0.6, -4.85, 2.65, true));
      this.root.add(this.sparkGroup);

      this.interactables.push({
        id: 'waterHazard',
        pos: new THREE.Vector3(0, 1.0, -4.55),
        radius: 2.0,
        label: (s) => (s.ch2.valveOpen ? '[E] Su çekilmiş — geçit açık' : '[E] Elektrikli su bariyerini incele'),
        action: (s, game) => {
          if (s.ch2.valveOpen) { game.say('Su tamamen çekilmiş, Büyük Kasa\'ya geçebilirsin.', 3); return; }
          this.audio.denied();
          game.say('Sarkan kablolar diz boyu suya kıvılcım saçıyor! 1986\'daki arkadaşın Su Pompası odasındaki tahliye vanasını açmalı.', 5.5);
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // Büyük Zaman Kasası Holü & Çekirdek Koridoru
  // -------------------------------------------------------------------------
  _buildVaultAndCore(M) {
    const past = this.era === 'past';
    this._wallSign('BÜYÜK ZAMAN KASASI — ÇEKİRDEK GEÇİDİ', 2.8, 0.44, 0, 2.88, -10.8, 0, {
      bg: past ? '#192420' : '#260d0d', fg: '#f0e6d2', fontSize: 38, height: 100,
    });

    // Eşzamanlı Zaman Kolu (batı duvarı, x=-4.8, z=-8.2)
    this.box(0.55, 1.45, 0.45, M.metal, -4.8, 0.725, -8.2, { collide: true });
    this.vaultLeverArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.62, 0.08),
      new THREE.MeshStandardMaterial({ color: past ? 0xddaa33 : 0xdd3333, metalness: 0.5, roughness: 0.4 })
    );
    this.vaultLeverArm.position.set(-4.5, 1.15, -8.2);
    this.vaultLeverArm.rotation.z = 0.55;
    this.root.add(this.vaultLeverArm);
    this.vaultLeverLight = new THREE.PointLight(past ? 0xffbb44 : 0xff3333, 1.6, 5, 2);
    this.vaultLeverLight.position.set(-4.3, 1.55, -8.2);
    this.root.add(this.vaultLeverLight);
    this._wallSign('EŞZAMANLI KOL', 0.9, 0.22, -4.8, 1.75, -7.95, 0, { bg: '#1a1a1a', fg: '#f0c850', fontSize: 38, height: 80 });

    this.interactables.push({
      id: 'vaultLever',
      pos: new THREE.Vector3(-4.4, 1.15, -8.2),
      radius: 2.2,
      label: (s) => {
        const c2 = s.ch2;
        if (c2.vaultSyncRevealed) return '[E] Eşzamanlı kol (3. parça açıklandı: ' + c2.combo[2] + ')';
        return c2.vaultSync[this.era] ? '[E] Kolu çektin — diğer zaman bekleniyor…' : '[E] Eşzamanlı Zaman Kolunu çek';
      },
      action: (s, game) => {
        const c2 = s.ch2;
        if (c2.vaultSyncRevealed) {
          game.say('Kasa kadranında 3. parça yanıyor: [ ' + c2.combo[2] + ' ]', 4);
          return;
        }
        this.audio.breakerClack();
        const nextSync = { ...c2.vaultSync, [this.era]: true };
        const both = nextSync.past && nextSync.future;
        game.patchCh2({ vaultSync: nextSync, vaultSyncRevealed: both });
        if (both) {
          game.say('İKİ ZAMAN AYNI ANDA KİLİTLENDİ! Işıklar sönüyor… Kasa kadranında 3. parça belirdi: [ ' + c2.combo[2] + ' ]!', 6.5);
          if (game.triggerCh2Scare) game.triggerCh2Scare('ch2VaultBlackout', 'shadow', 0.95);
        } else {
          game.say('Kolu çektin! Şimdi ' + (this.era === 'past' ? '2026' : '1986') + ' tarafındaki kol da çekilmeli.', 4.5);
        }
      },
    });

    // Kasa Kombinasyon Ekranı / Kadranı (x=2.4, z=-10.65)
    this.box(0.75, 1.35, 0.35, M.metal, 2.4, 0.675, -10.65, { collide: true });
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.vaultDialCanvas = { canvas: cv, tex };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.28), new THREE.MeshBasicMaterial({ map: tex }));
    scr.position.set(2.4, 1.12, -10.46);
    this.root.add(scr);

    this.interactables.push({
      id: 'vaultKeypad',
      pos: new THREE.Vector3(2.4, 1.1, -10.35),
      radius: 2.2,
      label: (s) => (s.ch2.vaultOpen ? '[E] Büyük Zaman Kasası (AÇIK)' : '[E] Kasa kombinasyonunu gir (6 hane)'),
      action: (s, game) => {
        if (s.ch2.vaultOpen) { game.say('Büyük Zaman Kasası açık. Çekirdek koridoruna ilerle.', 3); return; }
        game.openVaultKeypad();
      },
    });

    // Çekirdek Koridoru sonu: mavi-beyaz zamansal kırık parıltısı (z=-15.6)
    const coreGlow = new THREE.PointLight(0x55aaff, 3.2, 12, 1.5);
    coreGlow.position.set(0, 1.8, -15.2);
    this.root.add(coreGlow);
    const rift = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.06, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0x88ccff })
    );
    rift.position.set(0, 1.75, -15.65);
    this.root.add(rift);
    this._wallSign('B3 — KRONOBİYOLOJİ LABORATUVARI', 2.4, 0.36, 0, 2.8, -15.82, 0, {
      bg: '#0c1824', fg: '#99ddff', fontSize: 38, height: 95,
    });
    this.anim.push((t) => {
      rift.rotation.z = t * 0.6;
      coreGlow.intensity = 2.6 + Math.sin(t * 2.4) * 0.7;
    });
  }

  // -------------------------------------------------------------------------
  // 2026 Su Basmış Zemin & Su Altı Hareketi (Sahte Jumpscare)
  // -------------------------------------------------------------------------
  _buildFloodwater(era) {
    if (era !== 'future') return;
    // Arşiv Labirenti (z=1..11): her zaman sığ su (y=0.22), vana açılınca 0.03'e iner
    const wArchive = new THREE.Mesh(new THREE.PlaneGeometry(17.9, 10.2), this.mats.water);
    wArchive.rotation.x = -Math.PI / 2;
    wArchive.position.set(0, 0.22, 6.0);
    this.root.add(wArchive);
    this.waterMeshes.push({ mesh: wArchive, dryY: 0.03, wetY: 0.22 });

    // Pompa Odası + Geçit + Depo + Büyük Kasa Holü (z=-11..1): diz boyu derin su (y=0.42), vana açılınca 0.01'e çekilir!
    const wDeep = new THREE.Mesh(new THREE.PlaneGeometry(17.9, 12.2), this.mats.water);
    wDeep.rotation.x = -Math.PI / 2;
    wDeep.position.set(0, 0.42, -5.0);
    this.root.add(wDeep);
    this.waterMeshes.push({ mesh: wDeep, dryY: 0.01, wetY: 0.42 });

    // Su altında görünmeden hareket eden şeyin halkası (sahte jumpscare — TASARIM.md §5.1)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x3b5a60, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    this.rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.34, 24), ringMat);
    this.rippleRing.rotation.x = -Math.PI / 2;
    this.rippleRing.position.set(0, 0.24, 7.0);
    this.root.add(this.rippleRing);
  }

  // -------------------------------------------------------------------------
  // Işıklandırma & Atmosfer
  // -------------------------------------------------------------------------
  _buildLights(era) {
    const past = era === 'past';
    this.hemi = new THREE.HemisphereLight(past ? 0x36463e : 0x101c22, 0x040606, past ? 0.18 : 0.12);
    this.root.add(this.hemi);
    this.ambient = new THREE.AmbientLight(past ? 0x26302a : 0x0c161a, past ? 0.12 : 0.10);
    this.root.add(this.ambient);

    const fixture = (x, z, color, intensity, dist, flicker) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.26), this.M.metal);
      housing.position.set(x, WALL_H - 0.04, z); this.root.add(housing);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.18), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 1.2 }));
      tube.position.set(x, WALL_H - 0.1, z); this.root.add(tube);
      const l = new THREE.PointLight(color, intensity, dist, 1.6);
      l.position.set(x, WALL_H - 0.2, z);
      this.root.add(l);
      this.flickerLights.push({ light: l, tube, base: intensity, flicker, phase: Math.random() * 10 });
    };

    if (past) {
      fixture(0, 21, 0xffe4b5, 3.0, 8, 'hard');
      fixture(-2, 15, 0xd8f0d8, 4.2, 12, 'soft');
      fixture(6, 15, 0xffe2b0, 3.8, 10, 'soft');
      fixture(0, 9.6, 0xcce8cc, 3.4, 11, 'soft');
      fixture(0, 4.5, 0xcce8cc, 3.0, 11, 'hard');
      fixture(-5.5, -2, 0xffe0a8, 3.6, 10, 'soft');
      fixture(5.5, -2, 0xd0e4d0, 3.0, 9, 'hard');
      fixture(0, -8, 0xcce0e8, 3.8, 12, 'soft');
    } else {
      fixture(0, 21, 0xaa2820, 1.8, 7, 'hard');
      fixture(-2, 15, 0x7799aa, 1.3, 9, 'dead');
      fixture(6, 15, 0x66aa88, 1.5, 8, 'hard');
      fixture(0, 7.0, 0x668899, 1.0, 9, 'dead');
      fixture(-5.5, -2, 0xaa3322, 1.4, 8, 'hard');
      fixture(0, -8, 0xaa2222, 1.8, 11, 'hard');

      const redBeacon = (x, z) => {
        const l = new THREE.PointLight(0xff2218, 2.8, 9, 1.8);
        l.position.set(x, WALL_H - 0.35, z);
        this.root.add(l);
        this.emergencyLights.push({ light: l, base: 2.8, phase: Math.random() * 6 });
      };
      redBeacon(0, 11.4);
      redBeacon(0, -4.6);
      redBeacon(0, -10.5);
    }
  }

  _buildAtmosphere(era) {
    const past = era === 'past';
    this.scene.background = new THREE.Color(past ? 0x050807 : 0x020506);
    this.scene.fog = new THREE.FogExp2(past ? 0x080d0b : 0x030709, past ? 0.052 : 0.088);

    const n = 220;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = Math.random() * 3.2;
      pos[i * 3 + 2] = -14 + Math.random() * 35;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: past ? 0xaab8aa : 0x557780, size: 0.03, transparent: true, opacity: 0.45 }));
    this.root.add(this.dust);
  }

  createEcho() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: this.era === 'past' ? 0x66ccff : 0xffaa66, transparent: true, opacity: 0.22, depthWrite: false });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.0, 4, 8), mat);
    body.position.y = 1.0; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), mat);
    head.position.y = 1.68; g.add(head);
    g.visible = false;
    this.root.add(g);
    this.echo = g;
    this.echoMat = mat;
    return g;
  }

  // -------------------------------------------------------------------------
  // Durum uygulama
  // -------------------------------------------------------------------------
  applyState(s) {
    this.state = s;
    const c2 = s.ch2 || createChapter2State();
    const past = this.era === 'past';

    // 1) Raylı raflar (shelfPos)
    const pos = Array.isArray(c2.shelfPos) ? c2.shelfPos : [0, 1, 0];
    for (let i = 0; i < this.rackRows.length; i++) {
      const r = this.rackRows[i];
      const eastOpen = !!pos[i];
      r.g0.visible = !eastOpen;
      r.g1.visible = eastOpen;
      r.c0L.disabled = eastOpen;
      r.c0R.disabled = eastOpen;
      r.c1L.disabled = !eastOpen;
      r.c1R.disabled = !eastOpen;
      r.crank.rotation.z = eastOpen ? Math.PI * 0.75 : 0;
    }

    // 2) Bant & zaman kutusu
    if (this.tapeReelMesh) this.tapeReelMesh.visible = past && !c2.tapeTaken;
    if (this.tapeBoxLed) this.tapeBoxLed.material.emissive.setHex(c2.tapeBoxed ? 0x22ff66 : 0xffaa22);

    // 3) Pompa takozu, kapı ve su bariyeri
    if (this.pumpWedgeMesh) this.pumpWedgeMesh.visible = past && !c2.pumpWedgeTaken;
    if (this.pumpBlockMesh) this.pumpBlockMesh.visible = !!c2.pumpDoorBlocked;
    if (this.doors.pumpDoor && c2.pumpDoorBlocked) {
      this.doors.pumpDoor.open = true;
      this.doors.pumpDoor.target = this.doors.pumpDoor.openAngle;
      this.doors.pumpDoor.collider.disabled = true;
    }
    if (this.valveWheel) this.valveWheel.rotation.x = c2.valveOpen ? Math.PI : 0;
    if (this.waterBarrierCollider) this.waterBarrierCollider.disabled = !!c2.valveOpen;
    if (this.sparkGroup) this.sparkGroup.visible = !c2.valveOpen;

    // 4) Eşzamanlı kol & Büyük Kasa
    if (this.vaultLeverArm) this.vaultLeverArm.rotation.z = c2.vaultSync[this.era] ? -0.55 : 0.55;
    if (this.vaultLeverLight) this.vaultLeverLight.color.setHex(c2.vaultSyncRevealed ? 0x33ff77 : (past ? 0xffbb44 : 0xff3333));
    if (this.doors.vault) this.doors.vault.locked = !c2.vaultOpen;
    this._drawVaultDial(c2);
  }

  _drawVaultDial(c2) {
    if (!this.vaultDialCanvas) return;
    const { canvas, tex } = this.vaultDialCanvas;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#041410';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = c2.vaultOpen ? '#33ff77' : '#3a6658';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#88b8a8';
    ctx.textAlign = 'center';
    ctx.fillText(c2.vaultOpen ? 'KASA AÇIK — ÇEKİRDEK' : 'BÜYÜK ZAMAN KASASI', 128, 28);
    ctx.font = 'bold 30px monospace';
    ctx.fillStyle = c2.vaultOpen ? '#44ff88' : '#e8c455';
    const p1 = c2.shelfFileTaken ? c2.combo[0] : '??';
    const p2 = c2.tapeHeard ? c2.combo[1] : '??';
    const p3 = c2.vaultSyncRevealed ? c2.combo[2] : '??';
    ctx.fillText(c2.vaultOpen ? 'OPEN' : p1 + ' - ' + p2 + ' - ' + p3, 128, 68);
    tex.needsUpdate = true;
  }

  toggleDoor(id) {
    const d = this.doors[id];
    if (!d || id === 'vault') return false;
    if (d.locked) return false;
    if (id === 'pumpDoor' && this.state.ch2 && this.state.ch2.pumpDoorBlocked) return false;
    d.open = !d.open;
    d.target = d.open ? d.openAngle : 0;
    d.collider.disabled = d.open;
    this.audio.creak(0.45);
    return true;
  }

  // 2026'da oyuncu suda mı? (ayak sesi & yürüyüş hızı için)
  inWater(pos) {
    if (this.era !== 'future') return false;
    const c2 = this.state.ch2;
    if (pos.z < 11 && pos.z > -11) return !c2?.valveOpen;
    return false;
  }

  // -------------------------------------------------------------------------
  // Güncelleme
  // -------------------------------------------------------------------------
  update(dt, t, playerPos) {
    const c2 = this.state.ch2 || {};
    for (const d of Object.values(this.doors)) {
      if (d.id === 'vault') {
        const target = c2.vaultOpen ? 1 : 0;
        if (Math.abs(d.slide - target) > 0.001) {
          d.slide += Math.sign(target - d.slide) * dt * 0.3;
          d.slide = THREE.MathUtils.clamp(d.slide, 0, 1);
          d.left.position.x = -0.8 - d.slide * 1.5;
          d.right.position.x = 0.8 + d.slide * 1.5;
          if (d.wheel) d.wheel.rotation.z = d.slide * Math.PI * 2;
        }
        d.collider.disabled = d.slide > 0.6;
        continue;
      }
      d.angle += (d.target - d.angle) * Math.min(1, dt * 4);
      d.pivot.rotation.y = d.angle;
      d.collider.disabled = d.open || Math.abs(d.angle) > 0.6;
    }

    if (this.waterMeshes.length) {
      const drained = !!c2.valveOpen;
      this.mats.waterTex.offset.x = (t * 0.018) % 1;
      this.mats.waterTex.offset.y = (t * 0.012) % 1;
      for (const wm of this.waterMeshes) {
        const ty = drained ? wm.dryY : wm.wetY;
        wm.mesh.position.y += (ty - wm.mesh.position.y) * Math.min(1, dt * 1.2);
      }
      if (this.rippleRing) {
        this.rippleRing.visible = !drained;
        if (!drained) {
          const rx = Math.sin(t * 0.35) * 4.5;
          const rz = 4.5 + Math.cos(t * 0.25) * 3.5;
          this.rippleRing.position.set(rx, 0.24, rz);
          const sc = 1 + ((t * 1.1) % 2.2);
          this.rippleRing.scale.set(sc, sc, 1);
          this.rippleRing.material.opacity = Math.max(0, 0.4 - ((t * 1.1) % 2.2) * 0.18);
        }
      }
    }

    const blackout = this.blackout > 0;
    if (blackout) this.blackout -= dt;
    for (const f of this.flickerLights) {
      let k = 1;
      if (f.flicker === 'hard') {
        const n = Math.sin(t * 29 + f.phase) * Math.sin(t * 7.1 + f.phase * 2);
        k = n > 0.55 ? 0.12 : (Math.random() < 0.03 ? 0.25 : 1);
      } else if (f.flicker === 'soft') {
        k = 0.92 + Math.sin(t * 2.0 + f.phase) * 0.07;
      } else if (f.flicker === 'dead') {
        k = Math.random() < 0.015 ? 0.75 : 0.05;
      }
      if (blackout) k *= Math.random() < 0.5 ? 0 : 0.08;
      f.light.intensity = f.base * k;
      f.tube.material.emissiveIntensity = 1.2 * k;
    }
    for (const e of this.emergencyLights) {
      let k = 0.5 + 0.5 * Math.max(0, Math.sin(t * 1.8 + e.phase));
      if (blackout) k *= 0.1;
      e.light.intensity = e.base * k;
    }

    for (const fn of this.anim) fn(t);
    if (this.dust) this.dust.rotation.y += dt * 0.008;
    if (this.echo && this.echo.visible) this.echoMat.opacity = 0.16 + Math.sin(t * 5) * 0.06;
  }

  spawnPoint() {
    return { x: 0, z: 21.2, yaw: 0 };
  }
}
