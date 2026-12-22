// ============================================================================
// src/world/chapter4.js — BÖLÜM 4: MÜHÜRLÜ KOĞUŞLAR (Claude Duet)
// Tecrit koğuşu. 1986'da kilitli ama "canlı": hücrelerde hastalar, kilit panosu, pervaneli havalandırma.
// 2026'da karanlık, çökmüş; koridorun sonu enkazla kapalı, tek yol havalandırma kanalı.
// Tasarım: TASARIM.md §5.3
//
// Yerleşim (üstten görünüş, +z güney / giriş, -z kuzey / Hücre 0):
//
//        x=-9        -2    2        9
//  z=20  ┌───────────┬──────┬───────────┐
//        │           │GİRİŞ │           │   Dezenfeksiyon girişi (başlangıç)
//  z=16  ├───────────┼──  ──┼───────────┤
//        │  HÜCRE 1  │      │  HÜCRE 4  │
//  z=10  ├───────────┤ KO-  ├───────────┤
//        │  HÜCRE 2  │ RİDOR│  HÜCRE 5  │   Hücre kapıları koridora açılır (gözetleme camlı)
//  z=4   ├───────────┤      ├───────────┤
//        │  HÜCRE 3  │      │  HÜCRE 6  │
//  z=-2  ├───────────┤      ├───────────┤
//        │ HEMŞİRE   │      │  BAKIM /  │   Kilit panosu (1986) · pervane şalteri (1986) / kanal girişi (2026)
//        │ İSTASYONU │      │  KANAL    │
//  z=-10 ├───────┬───┴─░░░░─┴───┬───────┤   ░░ 2026'da enkaz: koridor kapalı
//        │       │   HÜCRE 0    │       │   Orhan'ın hücresi: frekans kadranı (1986), acil kilit (2026), kapak
//  z=-16 └───────┴──────────────┴───────┘
//
// Bulmaca zinciri:
//   1) 2026: kilit panosunun çürümüş lejandından HÜCRE 4'ün renk kodunu oku.
//   2) 1986: o renkteki kilit şalterini çevir -> Hücre 4 iki zamanda da açılır (2026'da kapı paslanıp açık kalmış).
//      Yanlış şalter başka bir hücreyi açar: içeriden çığlıklar / 2026'da Nöbetçi sese gelir.
//   3) 2026: Hücre 4'ün duvarındaki tırnak izlerinden Orhan'ın "rezonans frekansı"nı oku.
//   4) 1986: bakım odasında havalandırma pervanesini durdur -> 2026'da pervane o konumda paslanmış, kanala girilir.
//   5) 2026: kanaldan sürünerek Hücre 0'a geç, içeriden acil kilidi çek -> Hücre 0'ın kapısı 1986'da da açılır.
//   6) 1986: Hücre 0'daki kadranı doğru frekansa getir.
//   7) İkisi de kapağa basar (sırası önemsiz) -> kapak açılır, ikisi de kapağın üstüne gelince bölüm biter.
// ============================================================================
import * as THREE from 'three';
import {
  concreteTexture, floorTileTexture, ceilingTexture, rustedMetalTexture, woodTexture, fabricTexture, paddedWallTexture,
  bloodDecalTexture, moldDecalTexture, writingDecalTexture, signTexture, handprintDecalTexture,
} from '../engine/textures.js';
import { buildLore } from './lore.js';

export const WALL_H = 3.2;
export const LOCK_COLORS = [
  { name: 'KIRMIZI', hex: 0xb3121b }, { name: 'MAVİ', hex: 0x1f4fb3 }, { name: 'SARI', hex: 0xd8b21e },
  { name: 'YEŞİL', hex: 0x1f9a3a }, { name: 'BEYAZ', hex: 0xd8d8d0 }, { name: 'MOR', hex: 0x6a2a9a },
];
export const FREQS = ['3,17', '7,83', '11,40', '14,03', '19,86', '20,26'];
export const TARGET_CELL = 3; // "HÜCRE 4" (0 tabanlı dizinde 3)

// Hücreler: 0..2 batı (Hücre 1-3), 3..5 doğu (Hücre 4-6). zc: hücre kapısının z merkezi
const CELLS = [
  { x: -5.5, zc: 13, side: -1 }, { x: -5.5, zc: 7, side: -1 }, { x: -5.5, zc: 1, side: -1 },
  { x: 5.5, zc: 13, side: 1 }, { x: 5.5, zc: 7, side: 1 }, { x: 5.5, zc: 1, side: 1 },
];

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function createChapter4State() {
  return {
    lockColors: shuffle([0, 1, 2, 3, 4, 5]), // sabit rastgele: hücre i -> renk dizini
    freqIndex: Math.floor(Math.random() * FREQS.length), // sabit rastgele
    legendRead: false,        // 2026
    cellsOpen: [false, false, false, false, false, false], // yalnızca 1986 yazar
    wrongCells: 0,            // artan: yanlış açılan hücre sayısı
    freqRead: false,          // 2026: Hücre 4 duvarı okundu
    fanOff: false,            // 1986
    crawled: false,           // 2026: kanaldan geçildi
    cell0Open: false,         // 2026: içeriden acil kilit
    dialIndex: 0,             // yalnızca 1986 yazar
    hatchPress: { past: false, future: false },
    hatchOpen: false,
    reachedHeart: { past: false, future: false },
  };
}

// Stalker (creature.js) için yol düğümleri: devriye ve ev noktaları
export const NODES_CH4 = {
  EN: [0, 18], K1: [0, 13], K2: [0, 7], K3: [0, 1], K4: [0, -4], K5: [0, -8.5],
  NS: [-5.5, -6], NW: [-7.5, -8.5], MS: [5.5, -6], ME: [7.5, -3.5],
  C1: [-5.5, 13], C2: [-5.5, 7], C3: [-5.5, 1], C4: [5.5, 13], C5: [5.5, 7], C6: [5.5, 1],
  H0: [0, -13], H0W: [-3.5, -14], H0E: [3.5, -14],
};

function stdMat(tex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex.map, bumpMap: tex.bumpMap || null, bumpScale: opts.bumpScale ?? 0.6,
    roughness: opts.roughness ?? 0.92, metalness: opts.metalness ?? 0, color: opts.color ?? 0xffffff,
  });
}

export class Chapter4 {
  constructor(scene, audio) {
    this.chapter = 4;
    this.scene = scene;
    this.audio = audio;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.era = 'past';
    this.state = { ch4: createChapter4State() };
    this.blackout = 0;
    this.clear();
    this.hideSpots = [
      { x: -6.8, z: -8.6, r: 1.1 },  // hemşire masasının altı
      { x: 7.6, z: -8.4, r: 1.1 },   // bakım rafı dibi
      { x: -1.4, z: 9.8, r: 0.9 },   // koridordaki devrik sedye
      { x: 1.4, z: -1.2, r: 0.9 },   // koridordaki ilaç arabası
    ];
    this._materials();
  }

  _materials() {
    this.mats = {};
    for (const era of ['past', 'future']) {
      this.mats[era] = {
        // Claude Duet (22.12): 2026 yüzey renkleri B3 / 2026 düzeyine çekildi (asıl karanlık nedeni buydu)
        wall: stdMat(concreteTexture(era), { bumpScale: 0.8, color: era === 'past' ? 0xe2e6dc : 0xd4d8d0 }),
        tile: stdMat(floorTileTexture(era), { roughness: era === 'past' ? 0.5 : 0.8 }),
        ceil: stdMat(ceilingTexture(era), { color: era === 'past' ? 0xd0d4cc : 0x8a8e88 }),
        metal: stdMat(rustedMetalTexture(era), { roughness: 0.5, metalness: 0.6 }),
        wood: stdMat(woodTexture(era), { roughness: 0.75 }),
        fabric: stdMat(fabricTexture(era), { roughness: 1 }),
        // kapitone duvar (22.12: düz renk yerine dikişli, düğmeli doku; 1986'da fenerde bembeyaz düz yüzey gibiydi)
        pad: stdMat(paddedWallTexture(era), { roughness: 0.85, bumpScale: 1.2, color: era === 'past' ? 0xd8d2c0 : 0xb0a890 }),
      };
    }
    this.mats.dark = new THREE.MeshStandardMaterial({ color: 0x0a0b0c, roughness: 0.85 });
    this.mats.glass = new THREE.MeshStandardMaterial({ color: 0x2a3c44, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.35 });
  }

  clear() {
    while (this.root.children.length) {
      const c = this.root.children.pop();
      c.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    this.colliders = [];
    this.interactables = [];
    this.flickerLights = [];
    this.redLights = [];
    this.doors = {};
    this.anim = [];
    this.echo = null;
    this.cellDoors = [];
    this.lockSwitches = [];
  }

  // ---------------------------------------------------------------- yardımcılar
  box(w, h, d, mat, x, y, z, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (opts.tile || mat === this.mats.past?.pad || mat === this.mats.future?.pad) {
      // dokuyu metreyle döşe (kapitone duvarda bir kare ~0,9 m)
      const k = opts.tile || 1 / 0.9, uv = geo.attributes.uv;
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let q = 0; q < 4; q++) { const idx = f * 4 + q; uv.setXY(idx, uv.getX(idx) * dims[f][0] * k, uv.getY(idx) * dims[f][1] * k); }
    }
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    this.root.add(m);
    if (opts.collide) this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, tag: opts.tag || null });
    return m;
  }
  wall(x1, z1, x2, z2, mat) {
    const w = Math.max(Math.abs(x2 - x1), 0.24), d = Math.max(Math.abs(z2 - z1), 0.24);
    return this.box(w, WALL_H, d, mat, (x1 + x2) / 2, WALL_H / 2, (z1 + z2) / 2, { collide: true });
  }
  decal(tex, w, h, x, y, z, ry = 0, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, opacity: opts.opacity ?? 1, side: THREE.DoubleSide, roughness: 0.9 }));
    m.position.set(x, y, z);
    if (opts.flat) { m.rotation.x = -Math.PI / 2; m.rotation.z = ry; } else m.rotation.y = ry;
    this.root.add(m);
    return m;
  }
  sign(text, w, h, x, y, z, ry, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTexture(text, opts), roughness: 0.6 }));
    m.position.set(x, y, z); m.rotation.y = ry; this.root.add(m); return m;
  }
  // Kayar hücre kapısı (koridor duvarında, z ekseni boyunca 1,4 m)
  _cellDoor(i) {
    const c = CELLS[i];
    const past = this.era === 'past';
    const x = c.side * 2;
    const g = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 1.4), this.M.metal);
    panel.position.y = 1.15; g.add(panel);
    // gözetleme camı
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.5), this.mats.glass);
    win.position.set(0, 1.65, 0); g.add(win);
    // numara
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshStandardMaterial({ map: signTexture(String(i + 1), { bg: past ? '#d8d4c4' : '#4a463c', fg: '#151515', fontSize: 120 }) }));
    num.position.set(-c.side * 0.07, 2.05, 0); num.rotation.y = -c.side * Math.PI / 2; g.add(num);
    g.position.set(x, 0, c.zc);
    this.root.add(g);
    const col = { minX: x - 0.12, maxX: x + 0.12, minZ: c.zc - 0.7, maxZ: c.zc + 0.7, doorId: 'cell' + i };
    this.colliders.push(col);
    this.cellDoors[i] = { g, col, slide: 0 };
  }

  // ---------------------------------------------------------------- inşa
  build(era = 'past') {
    this.clear();
    this.era = era;
    const M = this.mats[era];
    this.M = M;
    this.flashSpill = era === 'past' ? 0.012 : 0.04;
    this.exposure = era === 'past' ? 1 : 1.45; // 2026: koyu dokular için daha yüksek pozlama (main.js applyExposure)
    this._buildShell(M);
    this._buildCells(M);
    this._buildNurseStation(M);
    this._buildMaintenance(M);
    this._buildCell0(M);
    this._buildCorridorProps(M);
    this._buildLights(era);
    this._buildAtmosphere(era);
    buildLore(this, 4);
    this.applyState(this.state);
  }

  _buildShell(M) {
    const past = this.era === 'past';
    const T = 0.24;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 36), M.tile);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 2); this.root.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 36), M.ceil);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WALL_H, 2); this.root.add(ceil);
    // dış duvarlar
    this.wall(-9 - T, -16, -9, 20, M.wall); this.wall(9, -16, 9 + T, 20, M.wall);
    this.wall(-9, 20, 9, 20 + T, M.wall); this.wall(-9, -16 - T, 9, -16, M.wall);
    // giriş odası: yan duvarlar ve kuzey duvarı (kapı boşluğu x∈[-1.2,1.2])
    this.wall(-2 - T, 16, -2, 20, M.wall); this.wall(2, 16, 2 + T, 20, M.wall);
    this.wall(-9, 16, -1.2, 16 + T, M.wall); this.wall(1.2, 16, 9, 16 + T, M.wall);
    // koridor duvarları (x=±2), hücre kapısı boşlukları z∈[zc-0.7, zc+0.7], istasyon/bakım kapıları z∈[-6.7,-5.3]
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? -2 - T : 2, x1 = side < 0 ? -2 : 2 + T;
      const gaps = [[12.3, 13.7], [6.3, 7.7], [0.3, 1.7], [-6.7, -5.3]];
      let zTop = 16;
      for (const [g0, g1] of gaps) { this.wall(x0, g1, x1, zTop, M.wall); zTop = g0; }
      this.wall(x0, -10, x1, zTop, M.wall);
    }
    // hücreler arası duvarlar
    for (const z of [10, 4, -2]) { this.wall(-9, z, -2, z + T, M.wall); this.wall(2, z, 9, z + T, M.wall); }
    // istasyon / bakım odalarının kuzey duvarı ve Hücre 0 kabuğu
    this.wall(-9, -10 - T, -1.2, -10, M.wall); this.wall(1.2, -10 - T, 9, -10, M.wall);
    this.wall(-5 - T, -16, -5, -10, M.wall); this.wall(5, -16, 5 + T, -10, M.wall);
    // Hücre 0 kapısı (koridorun sonu, x∈[-1.2,1.2], z=-10)
    const d0 = new THREE.Group();
    const p0 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 0.14), M.metal); p0.position.y = 1.25; d0.add(p0);
    const w0 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.16), this.mats.glass); w0.position.y = 1.7; d0.add(w0);
    d0.position.set(0, 0, -10.05); this.root.add(d0);
    const c0 = { minX: -1.2, maxX: 1.2, minZ: -10.2, maxZ: -9.9, doorId: 'cell0' };
    this.colliders.push(c0);
    this.cell0Door = { g: d0, col: c0, slide: 0 };
    this.box(2.4, WALL_H - 2.5, T, M.wall, 0, 2.5 + (WALL_H - 2.5) / 2, -10.1);
    this.sign(past ? 'HÜCRE 0 — DENEK 0\nYETKİSİZ GİRİLMEZ' : 'H Ü C R E  0', 1.6, 0.4, 0, 2.75, -9.93, 0, { bg: past ? '#7a1a1a' : '#3a1414', fg: '#f0e0d0', fontSize: 44 });
    this.sign(past ? 'TECRİT KOĞUŞU\n9-T' : 'TECRİT', 1.5, 0.45, 0, 2.6, 16.15, Math.PI, { bg: past ? '#cfd6c8' : '#4a4a42', fg: '#151515', fontSize: 52 });
    // 2026: koridorun sonu çökmüş — enkaz Hücre 0 kapısını kapatıyor
    if (!past) {
      for (let i = 0; i < 9; i++) {
        const s = this.box(0.6 + Math.random() * 0.8, 0.3 + Math.random() * 0.7, 0.5 + Math.random() * 0.6, M.wall, -1.6 + Math.random() * 3.2, 0.3 + Math.random() * 0.8, -8.6 - Math.random() * 1.2);
        s.rotation.set(Math.random(), Math.random(), Math.random());
      }
      const slab = this.box(4.2, 0.3, 2.2, M.wall, 0, 1.0, -9.1);
      slab.rotation.z = 0.35;
      this.colliders.push({ minX: -2, maxX: 2, minZ: -10, maxZ: -8.0, tag: 'rubble' });
      this.decal(writingDecalTexture('GEÇİLMEZ\nKANALI KULLAN', { color: 'rgba(200,190,170,0.85)', fontSize: 70 }), 2.0, 1.0, -1.97, 1.7, -6.0, Math.PI / 2, { opacity: 0.8 });
    }
  }

  _buildCells(M) {
    const past = this.era === 'past';
    CELLS.forEach((c, i) => {
      this._cellDoor(i);
      // kapitone duvar kaplaması (iç duvarlar)
      const inner = c.side * 8.85;
      this.box(0.06, 2.4, 5.4, M.pad, inner, 1.3, c.zc);
      // yatak (sabitlenmiş) ve kemer
      const bed = this.box(1.0, 0.45, 2.0, M.metal, c.x + c.side * 1.6, 0.25, c.zc - 1.2, { collide: true });
      this.box(0.95, 0.15, 1.9, M.fabric, c.x + c.side * 1.6, 0.55, c.zc - 1.2);
      for (const dz of [-0.5, 0.4]) this.box(1.05, 0.04, 0.08, this.mats.dark, c.x + c.side * 1.6, 0.64, c.zc - 1.2 + dz);
      if (!past) {
        this.decal(handprintDecalTexture(i + 3), 0.6, 0.6, c.side * 2.07, 1.3 + (i % 2) * 0.3, c.zc + 0.2, c.side * Math.PI / 2, { opacity: 0.85 });
        if (i % 2 === 0) this.decal(moldDecalTexture(i), 2.0, 2.0, inner - c.side * 0.04, 1.5, c.zc + 1, Math.PI / 2, { opacity: 0.7 });
      }
    });
    // Hücre 4 (dizin 3): 2026'da duvarda tırnakla kazınmış frekans
    const c4 = CELLS[TARGET_CELL];
    if (!past) {
      const f = FREQS[(this.state.ch4 || {}).freqIndex ?? 0];
      this.freqDecal = this.decal(writingDecalTexture(`${f}  ${f}  ${f}\n${f} ${f}\nUYU ORHAN`, { color: 'rgba(170,150,130,0.9)', fontSize: 56, wear: 80 }), 2.6, 1.4, 8.8, 1.6, c4.zc - 0.6, -Math.PI / 2, { opacity: 0.92 });
    }
    this.interactables.push({
      id: 'cell4Wall', pos: new THREE.Vector3(7.9, 1.4, c4.zc - 0.6), radius: 1.6,
      label: () => (this.era === 'future' ? '[E] Duvardaki tırnak izlerini incele' : '[E] Kapitone duvar'),
      action: (s, game) => {
        if (this.era === 'past') { game.say('Kapitone duvar temiz. Yatakta biri yatmış, çarşaf hâlâ ılık.', 4); return; }
        const f = FREQS[s.ch4.freqIndex];
        if (!s.ch4.freqRead) game.patchCh4({ freqRead: true });
        game.showNote('HÜCRE 4 — DUVAR (2026)', `Kapitone kaplama yırtılmış, altındaki betona tırnakla aynı sayı yüzlerce kez kazınmış:\n\n        ${f}\n\nAralarda tek bir cümle: "UYU ORHAN".\n\nBu bir saat değil. Bir frekans gibi: Aral'ın rezonatörünün kadranındaki birim, hertz.\n\n(Arkadaşına söyle: Hücre 0'daki kadran bu sayıya ayarlanmalı.)`);
      },
    });
  }

  _buildNurseStation(M) {
    const past = this.era === 'past';
    // masa
    this.box(2.6, 0.95, 0.9, M.wood, -6.8, 0.48, -8.6, { collide: true });
    this.box(2.7, 0.05, 1.0, past ? M.wood : M.metal, -6.8, 0.98, -8.6);
    // KİLİT PANOSU (batı duvarı, x=-8.85): 6 renkli şalter
    this.box(0.15, 1.2, 3.0, M.metal, -8.85, 1.5, -6.0);
    const cs = (this.state.ch4 || {}).lockColors || [0, 1, 2, 3, 4, 5];
    // şalter sırası panoda RENGE göre sabit (renk dizini 0..5), hangi hücreyi açtığı rastgele (lockColors)
    for (let k = 0; k < 6; k++) {
      const z = -7.25 + k * 0.5;
      const col = LOCK_COLORS[k];
      // bu renk hangi hücrenin: her seferinde güncel durumdan (kurucunun karışımı inşadan sonra gelebilir)
      const cellOf = (s) => (((s && s.ch4 && s.ch4.lockColors) || cs)).indexOf(k);
      const pv = new THREE.Group(); pv.position.set(-8.74, 1.45, z);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), new THREE.MeshStandardMaterial({ color: past ? col.hex : 0x3a2a1c, roughness: past ? 0.4 : 0.95 }));
      arm.position.y = 0.1; pv.add(arm);
      this.root.add(pv);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x000000 }));
      lamp.position.set(-8.74, 1.85, z); this.root.add(lamp);
      this.lockSwitches[k] = { pv, lamp, k };
      this.interactables.push({
        id: 'lock' + k, pos: new THREE.Vector3(-8.6, 1.45, z), radius: 1.0,
        label: (s) => {
          if (this.era === 'future') return '[E] Kilit panosu — çürümüş lejant';
          const open = s.ch4.cellsOpen[cellOf(s)];
          return `[E] ${col.name} şalter (${open ? 'AÇIK' : 'kapalı'})`;
        },
        action: (s, game) => {
          if (this.era === 'future') { this._readLegend(s, game); return; }
          const cellIdx = cellOf(s);
          const next = [...s.ch4.cellsOpen];
          next[cellIdx] = !next[cellIdx];
          const patch = { cellsOpen: next };
          this.audio.breakerClack?.();
          if (next[cellIdx] && cellIdx !== TARGET_CELL) {
            patch.wrongCells = (s.ch4.wrongCells || 0) + 1;
            // yanlış hücre: içeriden vuruşlar ve çığlık
            setTimeout(() => { this.audio.distantScream?.(); this.audio.distantBang?.(); }, 600);
            this.blackout = 1.2;
            game.say(`${col.name} şalter… koridorun öbür ucunda bir kapı kaydı. Hücre ${cellIdx + 1}. İçeriden biri duvarları yumruklamaya başladı.`, 5);
          } else if (next[cellIdx]) {
            game.say(`${col.name} şalter. Hücre 4'ün kilidi çözüldü — kapı ağır ağır kaydı.`, 4.5);
          }
          game.patchCh4(patch);
        },
      });
    }
    this.sign(past ? 'HÜCRE KİLİTLERİ' : 'H Ü C R E', 1.2, 0.3, -8.72, 2.3, -6.0, Math.PI / 2, { bg: past ? '#d8d4c4' : '#3e3a32', fg: '#151515', fontSize: 48 });
    if (!past) {
      this.decal(bloodDecalTexture(41), 1.4, 1.4, -6.8, 0.012, -7.2, 0.4, { flat: true, opacity: 0.8 });
    }
  }

  _readLegend(s, game) {
    const c4color = LOCK_COLORS[s.ch4.lockColors[TARGET_CELL]].name;
    // iki satır daha okunur (biri doğru, biri yanıltıcı değil ama başka hücre) — gerisi çürümüş
    const other = (TARGET_CELL + 2) % 6;
    const otherColor = LOCK_COLORS[s.ch4.lockColors[other]].name;
    if (!s.ch4.legendRead) game.patchCh4({ legendRead: true });
    const lines = [0, 1, 2, 3, 4, 5].map((i) => {
      if (i === TARGET_CELL) return `  HÜCRE ${i + 1} — ${c4color}`;
      if (i === other) return `  HÜCRE ${i + 1} — ${otherColor}`;
      return `  HÜCRE ${i + 1} — ${i % 2 ? '██ (su lekesi)' : '████'}`;
    }).join('\n');
    game.showNote('KİLİT PANOSU — LEJANT (2026)', `Şalterler pas tutmuş, renkleri seçilmiyor. Ama panonun altındaki lejant kartı yarı yarıya okunuyor:\n\n${lines}\n\nKartın köşesine kurşunkalemle: "4'ü açtılar. Sonra bütün gece kimse uyumadı."`);
  }

  _buildMaintenance(M) {
    const past = this.era === 'past';
    // raf
    this.box(0.6, 2.0, 2.4, M.metal, 8.55, 1.0, -7.8, { collide: true });
    // havalandırma kanalı ağzı (doğu duvarı) + pervane
    this.box(0.2, 1.1, 1.3, this.mats.dark, 8.85, 0.65, -3.2);
    const fan = new THREE.Group(); fan.position.set(8.7, 0.65, -3.2);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.14), M.metal);
      blade.position.y = 0.22; const holder = new THREE.Group(); holder.rotation.x = b * Math.PI / 2; holder.add(blade); fan.add(holder);
    }
    this.root.add(fan);
    this.fan = fan;
    this.anim.push((t) => {
      const off = (this.state.ch4 || {}).fanOff;
      if (this.era === 'past' && !off) fan.rotation.x += 0.6;
      else if (this.era === 'future') fan.rotation.x = off ? Math.PI / 4 : 0.12; // 2026: kapatıldıysa kanatlar aralıklı paslanmış
    });
    // pervane şalteri (1986) / kanal girişi (2026)
    this.box(0.12, 0.4, 0.3, M.metal, 8.85, 1.5, -4.6);
    this.interactables.push({
      id: 'fanSwitch', pos: new THREE.Vector3(8.6, 1.5, -4.6), radius: 1.3,
      label: (s) => (this.era === 'past' ? (s.ch4.fanOff ? '[E] Pervane şalteri (DURDU)' : '[E] Havalandırma pervanesini durdur') : '[E] Paslı şalter'),
      action: (s, game) => {
        if (this.era === 'future') { game.say('Şalter paslanıp kaynamış. Pervane… o yıllardır hangi konumda durduysa o konumda.', 4); return; }
        if (s.ch4.fanOff) { game.say('Pervane durdu. Kanaldan soğuk, ıslak bir hava sızıyor.', 3); return; }
        this.audio.breakerClack?.();
        game.patchCh4({ fanOff: true });
        game.say('Pervane yavaşladı ve durdu. Sessizlikte kanalın içinden bir şeyin sürtündüğünü duyuyorsun.', 5);
        setTimeout(() => this.audio.creatureBreath?.(0.35, 1, false), 1800);
      },
    });
    this.interactables.push({
      id: 'ventEntry', pos: new THREE.Vector3(8.3, 0.7, -3.2), radius: 1.4,
      label: (s) => (this.era === 'past' ? '[E] Havalandırma ızgarası' : (s.ch4.fanOff ? '[E] Kanala gir (çömelerek sürün)' : '[E] Havalandırma kanalı — pervane yolu kapatıyor')),
      action: (s, game) => {
        if (this.era === 'past') { game.say(s.ch4.fanOff ? 'Pervane durdu ama ızgara vidalı. Bu kanal senin zamanında değil, onun zamanında kullanılacak.' : 'Pervane dönüyor. Kanalın içi uğulduyor.', 4.5); return; }
        if (!s.ch4.fanOff) { this.audio.denied?.(); game.say('Pervanenin paslı kanatları kanalı tıkıyor. Kırk yıl önce biri onu doğru anda durdursaydı…', 5); return; }
        // 22.12: kanal tek yön (2026'da Hücre 0'dan koridora dönüş enkazla kapalı). Frekans okunmadan
        // girilirse 1986'ya söylenecek bilgi kalmaz ve oyun kilitlenirdi.
        if (!s.ch4.freqRead) { this.audio.denied?.(); game.say('Kanalın ağzında duraksıyorsun. İçeri girersen geri dönüş yok gibi… Önce Hücre 4\'ün duvarında ne yazdığını görmelisin.', 5.5); return; }
        // sürünme: kararma, ses, Hücre 0'ın içine çıkış
        this.blackout = 3.4;
        this.audio.creak?.(0.5);
        setTimeout(() => this.audio.creatureBreath?.(0.6, -0.6, false), 1200);
        setTimeout(() => this.audio.whisper?.(), 2200);
        game.say('Karanlık, dar bir kanal… dirseklerinle sürünüyorsun. Önünde biri nefes alıyor. Sonra bir ızgara.', 4);
        setTimeout(() => {
          game.teleport(3.6, -12.6, Math.PI * 0.75, true);
          if (!s.ch4.crawled) game.patchCh4({ crawled: true });
        }, 2600);
      },
    });
    if (past) this.sign('HAVALANDIRMA\nDOKUNMAYINIZ', 0.9, 0.35, 8.72, 2.1, -3.2, -Math.PI / 2, { bg: '#d8b21e', fg: '#111', fontSize: 40 });
  }

  _buildCell0(M) {
    const past = this.era === 'past';
    // kapitone duvarlar
    this.box(0.06, 2.6, 5.6, M.pad, -4.85, 1.4, -13);
    this.box(0.06, 2.6, 5.6, M.pad, 4.85, 1.4, -13);
    this.box(9.6, 2.6, 0.06, M.pad, 0, 1.4, -15.85);
    // kayış sandalyesi
    this.box(0.8, 0.5, 0.8, M.metal, -3.2, 0.45, -15, { collide: true });
    this.box(0.8, 1.2, 0.1, M.metal, -3.2, 1.1, -15.4);
    // KAPAK (zemin, merkez): çekirdeğe iniş
    const hatch = new THREE.Group(); hatch.position.set(0, 0.03, -13.6);
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 28), M.metal); hatch.add(disk);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 8, 24), this.mats.dark); wheel.rotation.x = Math.PI / 2; wheel.position.y = 0.08; hatch.add(wheel);
    this.root.add(hatch);
    this.hatch = { g: hatch, wheel, open: 0 };
    const glow = new THREE.PointLight(0x88aaff, 0, 4); glow.position.set(0, 0.4, -13.6); this.root.add(glow);
    this.hatchGlow = glow;
    this.interactables.push({
      id: 'hatch', pos: new THREE.Vector3(0, 0.4, -13.6), radius: 1.6,
      label: (s) => {
        const c = s.ch4;
        if (c.hatchOpen) return 'Kapak açık — aşağıda ışık var';
        if (c.hatchPress[this.era]) return '[E] Kapağa bastın — diğer zaman bekleniyor…';
        return '[E] Kapak çarkını çevir';
      },
      action: (s, game) => {
        const c = s.ch4;
        if (c.hatchOpen) { game.say('Kapağın altından mavi, titreyen bir ışık geliyor. Merdiven aşağı iniyor.', 3); return; }
        if (this.era === 'past' && c.dialIndex !== c.freqIndex) {
          this.audio.denied?.(); this.blackout = 0.8;
          game.say('Çark çevrilmiyor. Kadrandaki frekans yanlış: kapak titreşip kilitlendi.', 4);
          return;
        }
        const nextPress = { ...c.hatchPress, [this.era]: true };
        const both = nextPress.past && nextPress.future;
        game.patchCh4({ hatchPress: nextPress, hatchOpen: both });
        this.audio.heavyDoor?.();
        game.say(both ? 'İki zamanda aynı anda… kapak açıldı!' : 'Çark kilitlenmeden döndü. Öbür zamanda da çevrilmeli.', 4);
      },
    });
    if (past) {
      // FREKANS KADRANI (1986, doğu duvarı)
      const dial = this.box(0.12, 0.7, 0.7, M.metal, 4.75, 1.5, -12.2);
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
      const tex = new THREE.CanvasTexture(cv);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: tex }));
      scr.position.set(4.68, 1.55, -12.2); scr.rotation.y = -Math.PI / 2; this.root.add(scr);
      this.dialScreen = { cv, tex };
      this.interactables.push({
        id: 'freqDial', pos: new THREE.Vector3(4.4, 1.5, -12.2), radius: 1.4, mesh: dial,
        label: (s) => `[E] Rezonans kadranı: ${FREQS[s.ch4.dialIndex]} Hz — çevir`,
        action: (s, game) => {
          const next = (s.ch4.dialIndex + 1) % FREQS.length;
          this.audio.keypadBeep?.(true);
          game.patchCh4({ dialIndex: next });
        },
      });
    } else {
      // ACİL KİLİT (2026, Hücre 0'ın içinden): kapıyı içeriden açar
      const lev = this.box(0.12, 0.6, 0.25, M.metal, -4.75, 1.4, -11.2);
      this.interactables.push({
        id: 'cell0Release', pos: new THREE.Vector3(-4.4, 1.4, -11.2), radius: 1.4, mesh: lev,
        label: (s) => (s.ch4.cell0Open ? 'Acil kilit — açıldı' : '[E] İçeriden acil kilidi çek'),
        action: (s, game) => {
          if (s.ch4.cell0Open) { game.say('Kilit açık. Öbür tarafta, kırk yıl önce, kapı kaydı.', 3); return; }
          this.audio.breakerClack?.();
          game.patchCh4({ cell0Open: true });
          game.say('Kol aşağı indi. Kapının öbür yüzünde, 1986\'da, bir kilit çözüldü.', 4.5);
        },
      });
      this.decal(writingDecalTexture('GECE\nBİTMİYOR', { color: 'rgba(120,20,15,0.85)', fontSize: 90 }), 3.0, 1.6, 0, 1.6, -15.8, 0, { opacity: 0.9 });
    }
  }

  _buildCorridorProps(M) {
    const past = this.era === 'past';
    // sedye (2026 devrik) ve ilaç arabası — saklanma noktaları
    const g = this.box(0.7, 0.5, 1.9, M.metal, -1.3, past ? 0.55 : 0.3, 9.8, { collide: true });
    if (!past) g.rotation.z = 0.5;
    this.box(0.6, 0.9, 0.5, M.metal, 1.4, 0.45, -1.2, { collide: true });
    // koridor tabelaları ve çizgiler
    this.sign(past ? 'SESSİZ OLUN — HASTALAR UYUYOR' : 'SESSİZ', 2.4, 0.3, 1.97, 2.5, 7, -Math.PI / 2, { bg: past ? '#d8d4c4' : '#3a3830', fg: '#202020', fontSize: 36 });
    if (!past) {
      for (let i = 0; i < 6; i++) this.decal(bloodDecalTexture(60 + i), 0.9, 0.9, (Math.random() - 0.5) * 2.4, 0.012, 14 - i * 4, Math.random() * 6, { flat: true, opacity: 0.7 });
      this.decal(writingDecalTexture('IŞIĞI\nSÖNDÜR', { color: 'rgba(140,25,20,0.85)', fontSize: 80 }), 1.8, 1.0, 1.97, 1.5, 3.2, -Math.PI / 2, { opacity: 0.85 });
    }
    // giriş: geri dönüş merdiveni
    this.interactables.push({
      id: 'entryStairs', pos: new THREE.Vector3(0, 1.2, 19.6), radius: 1.6,
      label: () => '[E] Merdiven',
      action: (s, game) => game.say(this.era === 'past' ? 'Merdiven aşağıdan kilitlendi. Yukarıdan alarm sesi geliyor.' : 'Merdiven çökmüş. Geri dönüş yok.', 3.5),
    });
  }

  _buildLights(era) {
    const past = era === 'past';
    // Claude Duet (22.12): 2026 taban ışığı B3 / 2026 düzeyine çekildi (fener açıkken %95 koyuydu, yol seçilmiyordu)
    this.root.add(new THREE.HemisphereLight(past ? 0x3a463e : 0x22303a, 0x040505, past ? 0.2 : 0.17));
    this.root.add(new THREE.AmbientLight(past ? 0x28302a : 0x18242a, past ? 0.12 : 0.14));
    const tube = (x, z, color, intensity, dist, flicker) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.18), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 1.2 }));
      t.position.set(x, WALL_H - 0.08, z); this.root.add(t);
      const l = new THREE.PointLight(color, intensity, dist, 1.6); l.position.set(x, WALL_H - 0.2, z); this.root.add(l);
      this.flickerLights.push({ light: l, tube: t, base: intensity, flicker, phase: Math.random() * 9 });
    };
    if (past) {
      tube(0, 18, 0xe8f0e0, 3.6, 10, 'soft');
      tube(0, 12, 0xd8ecd8, 3.2, 10, 'soft');
      tube(0, 5, 0xd8ecd8, 3.0, 10, 'hard');
      tube(0, -2, 0xd8ecd8, 3.0, 10, 'soft');
      tube(-5.5, -6, 0xffe2b0, 3.4, 9, 'soft');
      tube(5.5, -6, 0xd0e0d0, 2.6, 8, 'hard');
      tube(0, -13, 0xbcd0ff, 2.2, 8, 'hard');
      for (const c of CELLS) tube(c.x, c.zc, 0xc8d8c8, 1.2, 6, 'dead');
    } else {
      tube(0, 18, 0xaa2820, 1.4, 7, 'hard');
      tube(0, 16.4, 0x6c8aa8, 1.6, 6, 'soft'); // giriş kapısının üstünde ölmek üzere olan soğuk bir lamba
      tube(0, 5, 0x557788, 0.8, 8, 'dead');
      // koridor duvarlarında, iki yana dizili sönük acil lambaları: parmaklıkları ve kapıları seçtirir
      for (const [x, z] of [[-1.75, 18.6], [1.75, 11], [-1.75, 8.5], [1.75, 3], [-1.75, -1], [1.75, -4]]) {
        const l = new THREE.PointLight(0xff3a22, 1.5, 6, 1.7); l.position.set(x, 2.3, z); this.root.add(l);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), new THREE.MeshStandardMaterial({ color: 0x220806, emissive: 0xff2a14, emissiveIntensity: 1.5 }));
        box.position.set(x + Math.sign(x) * 0.17, 2.35, z); this.root.add(box);
        this.redLights.push({ light: l, base: 1.5, phase: Math.random() * 6 });
      }
      tube(-5.5, -6, 0x88aa99, 1.0, 7, 'hard');
      for (const [x, z] of [[0, 14], [0, 0], [0, -7], [5.5, -6], [0, -13]]) {
        const l = new THREE.PointLight(0xff2218, 2.2, 8, 1.8); l.position.set(x, WALL_H - 0.3, z); this.root.add(l);
        this.redLights.push({ light: l, base: 2.2, phase: Math.random() * 6 });
      }
    }
  }

  _buildAtmosphere(era) {
    const past = era === 'past';
    this.scene.background = new THREE.Color(past ? 0x060807 : 0x020304);
    this.scene.fog = new THREE.FogExp2(past ? 0x080b09 : 0x03060a, past ? 0.05 : 0.072);
    const n = past ? 160 : 700;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 18; pos[i * 3 + 1] = Math.random() * 3; pos[i * 3 + 2] = -16 + Math.random() * 36; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: past ? 0xb0b8a8 : 0x50606a, size: 0.03, transparent: true, opacity: 0.45 }));
    this.root.add(this.dust);
  }

  createEcho() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: this.era === 'past' ? 0x66ccff : 0xffaa66, transparent: true, opacity: 0.22, depthWrite: false });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.0, 4, 8), mat); body.position.y = 1.0; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), mat); head.position.y = 1.68; g.add(head);
    g.visible = false; this.root.add(g);
    this.echo = g; this.echoMat = mat;
    return g;
  }

  // ---------------------------------------------------------------- durum
  applyState(s) {
    this.state = s;
    const c = s.ch4 || createChapter4State();
    const past = this.era === 'past';
    // hücre kapıları: 1986'da açılan hücre 2026'da paslanıp açık kalmış
    for (let i = 0; i < CELLS.length; i++) {
      const d = this.cellDoors[i]; if (!d) continue;
      d.target = c.cellsOpen[i] ? 1 : 0;
    }
    // şalter lambaları
    for (const sw of this.lockSwitches) {
      if (!sw) continue;
      const on = !!c.cellsOpen[(c.lockColors || []).indexOf(sw.k)];
      sw.pv.rotation.x = past ? (on ? -0.7 : 0.7) : 0.7;
      sw.lamp.material.emissive.setHex(past && on ? 0x33ff55 : 0x000000);
      sw.lamp.material.emissiveIntensity = past && on ? 1.4 : 0;
    }
    if (this.cell0Door) this.cell0Door.target = c.cell0Open ? 1 : 0;
    if (this.freqDecal && this.freqDecalFor !== c.freqIndex) {
      // kurucunun frekansı karşılamadan sonra gelir: yazıyı yenile
      this.freqDecalFor = c.freqIndex;
      const f = FREQS[c.freqIndex];
      this.freqDecal.material.map = writingDecalTexture(`${f}  ${f}  ${f}\n${f} ${f}\nUYU ORHAN`, { color: 'rgba(170,150,130,0.9)', fontSize: 56, wear: 80 });
      this.freqDecal.material.needsUpdate = true;
    }
    if (this.dialScreen) {
      const ctx = this.dialScreen.cv.getContext('2d');
      ctx.fillStyle = '#05140a'; ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#5dff8a'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(FREQS[c.dialIndex] + ' Hz', 64, 32);
      this.dialScreen.tex.needsUpdate = true;
    }
    if (this.hatchGlow) this.hatchGlow.intensity = c.hatchOpen ? 3 : 0;
  }

  toggleDoor() { return false; } // bu bölümde elle açılan kapı yok

  update(dt, t) {
    const c = (this.state && this.state.ch4) || {};
    for (const d of this.cellDoors) {
      if (!d) continue;
      d.slide += ((d.target || 0) - d.slide) * Math.min(1, dt * 2.5);
      d.g.position.z = CELLS[this.cellDoors.indexOf(d)].zc + d.slide * 1.35;
      d.col.disabled = d.slide > 0.6;
    }
    if (this.cell0Door) {
      const d = this.cell0Door;
      d.slide += ((d.target || 0) - d.slide) * Math.min(1, dt * 1.5);
      d.g.position.x = d.slide * 2.3;
      d.col.disabled = d.slide > 0.6;
    }
    if (this.hatch) {
      this.hatch.open += ((c.hatchOpen ? 1 : 0) - this.hatch.open) * Math.min(1, dt * 1.2);
      this.hatch.g.rotation.z = -this.hatch.open * 1.4;
      this.hatch.wheel.rotation.z += c.hatchOpen ? dt * 2 : 0;
    }
    const blackout = this.blackout > 0;
    if (blackout) this.blackout -= dt;
    for (const f of this.flickerLights) {
      let k = 1;
      if (f.flicker === 'hard') { const n = Math.sin(t * 27 + f.phase) * Math.sin(t * 6.3 + f.phase * 2); k = n > 0.55 ? 0.1 : (Math.random() < 0.03 ? 0.25 : 1); }
      else if (f.flicker === 'soft') k = 0.93 + Math.sin(t * 2 + f.phase) * 0.06;
      else if (f.flicker === 'dead') k = Math.random() < 0.02 ? 0.7 : 0.06;
      if (blackout) k *= Math.random() < 0.5 ? 0 : 0.06;
      f.light.intensity = f.base * k; f.tube.material.emissiveIntensity = 1.2 * k;
    }
    for (const r of this.redLights) r.light.intensity = r.base * (blackout ? 0.05 : 0.5 + 0.5 * Math.max(0, Math.sin(t * 1.6 + r.phase)));
    for (const fn of this.anim) fn(t);
    if (this.dust) this.dust.rotation.y += dt * 0.006;
    if (this.echo && this.echo.visible) this.echoMat.opacity = 0.16 + Math.sin(t * 5) * 0.06;
  }

  inWater() { return false; }

  spawnPoint() { return { x: 0, z: 18.2, yaw: 0 }; }
}
