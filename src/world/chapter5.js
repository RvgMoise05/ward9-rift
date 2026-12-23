// ============================================================================
// src/world/chapter5.js — BÖLÜM 5: KIRIĞIN KALBİ (final) (Claude Duet)
// Çekirdek odası. Ortada iki zamanı birbirine bağlayan rezonatör sütunu. Etrafında üç "çapa".
// 1986: çekirdek yeni açılmış, her şey titriyor, kıvılcımlar, Aral'ın yarım bıraktığı düzenek.
// 2026: oda kırk yıldır aynı saniyede; havada asılı toz, taş kesilmiş kıvılcımlar, mavi sızıntı.
// Tasarım: TASARIM.md §5.4
//
// Yerleşim (üstten, +z güney / merdiven):
//            x=-11              0              11
//   z=-11  ┌───────────────────────────────────┐
//          │   ÇAPA 3 (0,-8)                    │
//          │                                    │
//          │ ÇUBUK 1        ◉ ÇEKİRDEK    ÇUBUK 2│   ◉ rezonatör sütunu (0,0)
//          │ (-9.4,-4)   [DUR] [UYU]   (9.4,-4) │   konsollar (−2.6,−2.4) ve (2.6,−2.4)
//          │ ÇAPA 1 (-7,4)          ÇAPA 2 (7,4)│
//          │         ÇUBUK 3 (-4,9.4)           │
//   z=11   └──────────────┐   ┌─────────────────┘
//                         │ M │  merdiven (z 11..17), başlangıç
//   z=17                  └───┘
//
// Zincir:
//   1) Her çapa iki zamanda birlikte kurulur: 1986 güç kolunu kaldırır (`anchorPower[i]`),
//      2026 odadaki nişlerden bir rezonans çubuğu bulup çapaya takar (`anchorRod[i]`).
//      Bir çapa ikisi tamamlanınca kararlı olur. Her kararlı çapa Orhan'ı biraz daha uyandırır:
//      1. çapa → 1986'ya sızıntı, 2. çapa → 2026'da öfke, 3. çapa → ikisi birden.
//   2) Üç çapa kararlı olunca çekirdek açılır; iki konsol belirir: "DURDUR" ve "UYU, ORHAN".
//   3) İki oyuncu kendi zamanlarında birini seçer. Aynı seçim → o son. Farklı seçim → çekirdek çatlar;
//      ilk seferde seçimler sıfırlanır (bir şans daha), ikincide üçüncü son: "KIRIK".
// ============================================================================
import * as THREE from 'three';
import {
  concreteTexture, floorTileTexture, ceilingTexture, rustedMetalTexture, writingDecalTexture, signTexture, bloodDecalTexture,
} from '../engine/textures.js';
import { buildLore } from './lore.js';


// Çekirdek için kayan enerji şeritleri (emissiveMap) ve 2026 çatlak cam alfa dokusu
function energyStreakTexture(swirl = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 512);
  let seed = swirl ? 77 : 41; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < (swirl ? 26 : 60); i++) {
    const x = r() * 256, w = 2 + r() * (swirl ? 18 : 9), y = r() * 512, h = 60 + r() * 260, a = 0.25 + r() * 0.75;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    if (swirl) { g.save(); g.translate(x, y); g.transform(1, 0, 0.6, 1, 0, 0); g.fillRect(0, 0, w, h); g.restore(); }
    else { g.fillRect(x, y, w, h); g.fillRect(x, y - 512, w, h); }
  }
  g.globalCompositeOperation = 'lighter';
  const base = g.createLinearGradient(0, 0, 256, 0);
  base.addColorStop(0, 'rgba(60,60,60,1)'); base.addColorStop(0.5, 'rgba(110,110,110,1)'); base.addColorStop(1, 'rgba(60,60,60,1)');
  if (!swirl) { g.fillStyle = base; g.globalAlpha = 0.6; g.fillRect(0, 0, 256, 512); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(swirl ? 2 : 3, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function crackAlphaTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 512, 512); // camın genel saydamlığı
  let seed = 2026; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 4; k++) {
    const cx = r() * 512, cy = r() * 512;
    for (let b = 0; b < 9; b++) {
      let x = cx, y = cy, a = r() * Math.PI * 2;
      g.strokeStyle = '#ffffff'; g.lineWidth = 1 + r() * 2;
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 8; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (12 + r() * 22); y += Math.sin(a) * (12 + r() * 22); g.lineTo(x, y); }
      g.stroke();
    }
    // kırık delik
    g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, 6 + r() * 10, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export const WALL_H = 4.2;
export const ANCHORS = [{ x: -7, z: 4 }, { x: 7, z: 4 }, { x: 0, z: -8 }];
export const RODS = [{ x: -9.4, z: -4 }, { x: 9.4, z: -4 }, { x: -4, z: 9.4 }];
export const CORE = { x: 0, z: 0 };

export const ENDINGS = {
  stop: {
    title: 'SON: SABAH',
    text: 'İki zaman aynı anda "DURDUR" dedi.\n\nRezonatör sustu. Kırk yıllık gece bir nefeste bitti.\n\n1986\'da koğuşun pencerelerinden ilk ışık sızdı; hemşire Nermin saatin yeniden ilerlediğini gördü: 03:18.\n2026\'da çökmüş koridorun ucunda, yıllardır kapalı bir kapının ardında sabah vardı.\n\nOrhan\'ın bedeni Hücre 0\'da, yatağının üstünde bulundu. Kırk yıl gecikmiş bir ölüm. Yüzü, ilk kez, dinlenmiş görünüyordu.\n\nTelsiz son bir kez cızırdadı. Sonra sustu. Bir daha hiç açılmadı.',
  },
  sleep: {
    title: 'SON: UYU, ORHAN',
    text: 'İki zaman aynı anda "UYU, ORHAN" dedi.\n\nÇekirdeğin ışığı karardı ama sönmedi. Koridorlarda yürüyen adımlar yavaşladı… ve durdu.\n\nHücre 0\'da uzun, eğri bir gölge yatağına uzandı. On bir gündür, kırk yıldır ilk kez gözlerini kapadı.\n\nGece bitmedi. Saat hâlâ 03:17. Ama koğuş artık sessiz.\n\nVe siz… telsiz her gece 03:17\'de kendiliğinden açılıyor. Karşıda hep aynı ses: "Orada mısın?"\n\nHer seferinde, kırk yıl öteden, cevap veriyorsunuz.',
  },
  broken: {
    title: 'SON: KIRIK',
    text: 'Bir zaman "DURDUR", öbürü "UYU" dedi.\n\nÇekirdek iki emrin arasında yarıldı. Işık iki yöne birden aktı ve geri dönmedi.\n\n1986\'da 9. Koğuş\'ta sabah oldu ama kimse uyanmadı. 2026\'da bina yıkıldı ama enkazın altında hiç kimse bulunamadı.\n\nŞehrin arşivinde, 1986 tarihli bir kayıp ilanında artık üç fotoğraf var: iki genç kâşif, ve aralarında, uzun, eğri bir adam.\n\nAltında: "Gece bitmiyor."',
  },
};

export function createChapter5State() {
  return {
    anchorPower: [false, false, false], // yalnızca 1986 yazar
    rodTaken: [false, false, false],    // 2026
    anchorRod: [false, false, false],   // 2026
    choice: { past: '', future: '' },   // '' | 'stop' | 'sleep' (her taraf kendininkini yazar)
    splitCount: 0,                      // artan: kaç kez farklı seçildi
    ending: '',                         // '' | 'stop' | 'sleep' | 'broken'
  };
}

export function anchorsStable(c5) {
  if (!c5) return 0;
  let n = 0; for (let i = 0; i < 3; i++) if (c5.anchorPower[i] && c5.anchorRod[i]) n++;
  return n;
}

// İki seçimden sonucu hesaplar (main.js birleşen durumdan da çağırır)
export function resolveChoice(c5) {
  const a = c5.choice.past, b = c5.choice.future;
  if (!a || !b || c5.ending) return null;
  if (a === b) return { ending: a };
  if ((c5.splitCount || 0) >= 1) return { ending: 'broken', splitCount: (c5.splitCount || 0) + 1 };
  return { split: true, splitCount: (c5.splitCount || 0) + 1, choice: { past: '', future: '' } };
}

export const NODES_CH5 = {
  ST: [0, 9], S1: [-6, 8], S2: [6, 8], W1: [-9, 0], E1: [9, 0], N1: [-6, -8], N2: [6, -8], N0: [0, -9.5],
  A0: [-7, 6], A1: [7, 6], A2: [0, -6], R0: [-8.4, -4], R1: [8.4, -4], R2: [-4, 8.4], C0: [-4, -3], C1: [4, -3],
};

function stdMat(tex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex.map, bumpMap: tex.bumpMap || null, bumpScale: opts.bumpScale ?? 0.6,
    roughness: opts.roughness ?? 0.9, metalness: opts.metalness ?? 0, color: opts.color ?? 0xffffff,
  });
}

export class Chapter5 {
  constructor(scene, audio) {
    this.chapter = 5;
    this.scene = scene;
    this.audio = audio;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.era = 'past';
    this.state = { ch5: createChapter5State() };
    this.blackout = 0;
    this.hideSpots = [
      { x: -9.6, z: 6, r: 1.1 }, { x: 9.6, z: 6, r: 1.1 }, { x: -9.6, z: -9.6, r: 1.1 }, { x: 9.6, z: -9.6, r: 1.1 },
    ];
    this.clear();
    this.mats = {};
    for (const era of ['past', 'future']) {
      this.mats[era] = {
        // Claude Duet (22.12): asıl karanlık nedeni yüzey renkleriydi (2026 duvarı B3'ün yaklaşık üçte biri kadar ışık yansıtıyordu);
        // renkler B3 / 2026 düzeyine çekildi. Karanlığı ışıklar ve sis veriyor, yüzeyler değil.
        wall: stdMat(concreteTexture(era), { color: era === 'past' ? 0xdce4e0 : 0xa0a8a4 }),
        floor: stdMat(floorTileTexture(era), { roughness: 0.6, color: era === 'past' ? 0xccd0c8 : 0x737a76 }),
        ceil: stdMat(ceilingTexture(era), { color: era === 'past' ? 0xb4bcb8 : 0x5c6266 }),
        metal: stdMat(rustedMetalTexture(era), { roughness: 0.45, metalness: 0.7 }),
      };
    }
    this.mats.dark = new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.8 });
  }

  clear() {
    while (this.root.children.length) {
      const c = this.root.children.pop();
      c.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    this.colliders = [];
    this.interactables = [];
    this.lights = [];
    this.doors = {};
    this.anim = [];
    this.echo = null;
    this.anchorViz = [];
    this.rodViz = [];
    this.finaleKind = null;
  }

  box(w, h, d, mat, x, y, z, opts = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); this.root.add(m);
    if (opts.collide) this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    return m;
  }

  build(era = 'past') {
    this.clear();
    this.era = era;
    const M = this.mats[era];
    this.M = M;
    const past = era === 'past';
    this.flashSpill = past ? 0.012 : 0.03;
    this.exposure = past ? 1 : 1.45; // 2026: koyu dokular için daha yüksek pozlama (main.js applyExposure)
    const T = 0.3;
    // kabuk
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 28), M.floor);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 3); this.root.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(22, 28), M.ceil);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WALL_H, 3); this.root.add(ceil);
    this.box(T, WALL_H, 22, M.wall, -11 - T / 2, WALL_H / 2, 0, { collide: true });
    this.box(T, WALL_H, 22, M.wall, 11 + T / 2, WALL_H / 2, 0, { collide: true });
    this.box(22, WALL_H, T, M.wall, 0, WALL_H / 2, -11 - T / 2, { collide: true });
    this.box(9.5, WALL_H, T, M.wall, -6.25, WALL_H / 2, 11 + T / 2, { collide: true });
    this.box(9.5, WALL_H, T, M.wall, 6.25, WALL_H / 2, 11 + T / 2, { collide: true });
    // merdiven koridoru
    this.box(T, WALL_H, 6, M.wall, -1.5 - T / 2, WALL_H / 2, 14, { collide: true });
    this.box(T, WALL_H, 6, M.wall, 1.5 + T / 2, WALL_H / 2, 14, { collide: true });
    this.box(3.6, WALL_H, T, M.wall, 0, WALL_H / 2, 17 + T / 2, { collide: true });
    for (let i = 0; i < 6; i++) this.box(3, 0.18, 0.5, M.metal, 0, 0.09 + (5 - i) * 0.02, 16.6 - i * 0.6);
    // köşe sütunları (oda yuvarlak hissi)
    for (const [x, z] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) this.box(2, WALL_H, 2, M.wall, x, WALL_H / 2, z, { collide: true });

    // ÇEKİRDEK (rezonatör sütunu)
    // 22.12 Bölüm 5 kontrolü: düz mavi plastik varil gibi görünüyordu. Artık metal taban ve tavan
    // muhafazası, cam tüp, içinde akan enerji (kayan ışık şeritleri), dönen girdap, kafes dikmeleri,
    // bobinler ve yere dağılan kablolar. 2026'da cam çatlak, enerji kırk yıldır donuk.
    const H = WALL_H;
    const streaks = energyStreakTexture();
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x0a1424, emissive: 0x4477ff, emissiveMap: streaks, emissiveIntensity: past ? 1.4 : 0.8, roughness: 0.4, metalness: 0.0 });
    const col = new THREE.Group(); col.position.set(0, 0, 0); this.root.add(col);
    const plasma = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, H - 1.2, 32, 1, true), coreMat);
    plasma.position.y = H / 2; col.add(plasma);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, H - 1.2, 48, 1, true), new THREE.MeshStandardMaterial({
      color: past ? 0x9ab8d0 : 0x6a7a88, roughness: 0.05, metalness: 0.2, transparent: true, opacity: past ? 0.16 : 0.22,
      side: THREE.DoubleSide, depthWrite: false, alphaMap: past ? null : crackAlphaTexture(), envMapIntensity: 1.2,
    }));
    glass.position.y = H / 2; col.add(glass);
    const swirlTex = energyStreakTexture(true);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, H - 1.3, 32, 1, true), new THREE.MeshBasicMaterial({
      color: 0x9fc4ff, map: swirlTex, transparent: true, opacity: past ? 0.55 : 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    inner.position.set(0, H / 2, 0); this.root.add(inner);
    // taban ve tavan muhafazaları
    const housing = new THREE.MeshStandardMaterial({ map: M.metal.map, color: past ? 0x6c7076 : 0x4a4038, roughness: 0.42, metalness: 0.65 });
    const base0 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.6, 40), housing); base0.position.y = 0.3; this.root.add(base0);
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 0.14, 40), housing); base1.position.y = 0.67; this.root.add(base1);
    const top0 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.55, 0.6, 40), housing); top0.position.y = H - 0.3; this.root.add(top0);
    const top1 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.3, 0.14, 40), housing); top1.position.y = H - 0.67; this.root.add(top1);
    const boltMat = new THREE.MeshStandardMaterial({ color: past ? 0x8a8a84 : 0x4a3a30, roughness: 0.5, metalness: 0.6 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      for (const y of [0.62, H - 0.62]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6), boltMat); b.position.set(Math.cos(a) * 1.5, y, Math.sin(a) * 1.5); this.root.add(b); }
    }
    // kafes dikmeleri
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, H - 1.2, 0.16), housing);
      st.position.set(Math.cos(a) * 1.24, H / 2, Math.sin(a) * 1.24); st.rotation.y = -a; this.root.add(st);
    }
    // bobinler (hafif ışıyan)
    const coilMat = new THREE.MeshStandardMaterial({ color: past ? 0xb07a3a : 0x5a3a22, emissive: 0x3355aa, emissiveIntensity: past ? 0.25 : 0.08, roughness: 0.35, metalness: 0.8 });
    for (const y of [1.1, 1.9, 2.7, 3.4]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 10, 48), coilMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(0, y, 0); this.root.add(ring);
    }
    // yere dağılan kalın kablolar
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.6, metalness: 0.1 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3, L = 2.2 + (i % 3) * 0.7;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 1.55, 0.35, Math.sin(a) * 1.55),
        new THREE.Vector3(Math.cos(a) * 1.9, 0.08, Math.sin(a) * 1.9),
        new THREE.Vector3(Math.cos(a + 0.15) * (1.9 + L * 0.5), 0.05, Math.sin(a + 0.15) * (1.9 + L * 0.5)),
        new THREE.Vector3(Math.cos(a + 0.05) * (1.9 + L), 0.05, Math.sin(a + 0.05) * (1.9 + L)),
      ]);
      const cab = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.06, 8, false), cableMat);
      this.root.add(cab);
    }
    this.colliders.push({ minX: -1.6, maxX: 1.6, minZ: -1.6, maxZ: 1.6 });
    const coreLight = new THREE.PointLight(0x5588ff, past ? 4 : 2.5, 16, 1.4); coreLight.position.set(0, 2, 0); this.root.add(coreLight);
    this.coreStreaks = streaks; this.coreSwirl = swirlTex;
    this.core = { col, inner, coreMat, coreLight };

    // ÇAPALAR
    ANCHORS.forEach((a, i) => {
      const base = this.box(1.2, 1.1, 1.2, M.metal, a.x, 0.55, a.z, { collide: true });
      const pylon = this.box(0.35, 2.2, 0.35, M.metal, a.x, 2.2, a.z);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshStandardMaterial({ color: 0x334455, emissive: 0x000000, roughness: 0.2, metalness: 0.4 }));
      crystal.position.set(a.x, 3.5, a.z); this.root.add(crystal);
      // 1986: güç kolu (çapanın önünde) / 2026: çubuk yuvası
      const lever = new THREE.Group(); lever.position.set(a.x, 1.15, a.z + (a.z > 0 ? -0.62 : 0.62));
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), new THREE.MeshStandardMaterial({ color: past ? 0x992222 : 0x4a2a1a })); arm.position.y = 0.22; lever.add(arm);
      this.root.add(lever);
      const slotRod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x88aacc, emissive: 0x2244aa, emissiveIntensity: 1 }));
      slotRod.position.set(a.x, 1.55, a.z); slotRod.visible = false; this.root.add(slotRod);
      // çapa ile çekirdek arasında enerji ışını
      const dx = -a.x, dz = -a.z, len = Math.hypot(dx, dz);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len, 6), new THREE.MeshBasicMaterial({ color: 0x88bbff, transparent: true, opacity: 0.0 }));
      beam.position.set(a.x / 2, 3.2, a.z / 2); beam.rotation.z = Math.PI / 2; beam.rotation.y = -Math.atan2(dz, dx); this.root.add(beam);
      this.anchorViz[i] = { crystal, lever, slotRod, beam, pylon, base };
      this.interactables.push({
        id: 'anchor' + i, pos: new THREE.Vector3(a.x, 1.2, a.z), radius: 1.9,
        label: (s) => {
          const c = s.ch5;
          const stable = c.anchorPower[i] && c.anchorRod[i];
          if (stable) return `Çapa ${i + 1} — KARARLI`;
          if (this.era === 'past') return c.anchorPower[i] ? `Çapa ${i + 1} — güç verildi, çubuk bekleniyor` : `[E] Çapa ${i + 1}: güç kolunu kaldır`;
          if (c.anchorRod[i]) return `Çapa ${i + 1} — çubuk takılı, güç bekleniyor`;
          return this._heldRods(c) > 0 ? `[E] Çapa ${i + 1}: rezonans çubuğunu tak` : `[E] Çapa ${i + 1} — boş yuva`;
        },
        action: (s, game) => {
          const c = s.ch5;
          if (c.anchorPower[i] && c.anchorRod[i]) { game.say('Çapa titriyor, ışını çekirdeğe kilitli.', 2.5); return; }
          if (this.era === 'past') {
            if (c.anchorPower[i]) { game.say('Güç verildi. Öbür zamanda bu yuvaya bir çubuk takılmalı.', 3.5); return; }
            const p = [...c.anchorPower]; p[i] = true;
            this.audio.breakerClack?.(); this.blackout = 0.6;
            game.patchCh5({ anchorPower: p });
            game.say(`Çapa ${i + 1}'e güç verdin. Kristal bir an parladı… ve söndü. Öbür ucun da tutması gerek.`, 4.5);
            return;
          }
          if (c.anchorRod[i]) { game.say('Çubuk yerinde. 1986\'dan güç bekleniyor.', 3); return; }
          if (this._heldRods(c) <= 0) { this.audio.denied?.(); game.say('Yuva boş. Odanın nişlerinde rezonans çubukları olmalı.', 4); return; }
          const r = [...c.anchorRod]; r[i] = true;
          this.audio.lockerClank?.();
          game.patchCh5({ anchorRod: r });
          game.say(`Çubuğu Çapa ${i + 1}'e taktın. Yuva tık diye kilitlendi.`, 3.5);
        },
      });
    });

    // REZONANS ÇUBUKLARI (yalnızca 2026'da; 1986'da nişler boş, çubuklar henüz yapılmamış)
    RODS.forEach((r, i) => {
      const niche = this.box(1.0, 1.6, 0.4, this.mats.dark, r.x + (r.x < -9 ? -0.5 : r.x > 9 ? 0.5 : 0), 1.0, r.z + (r.z > 9 ? 0.5 : 0));
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x88aacc, emissive: 0x2244aa, emissiveIntensity: 1.2 }));
      rod.position.set(r.x, 1.1, r.z); rod.visible = !past; this.root.add(rod);
      this.rodViz[i] = rod;
      this.interactables.push({
        id: 'rod' + i, pos: new THREE.Vector3(r.x, 1.1, r.z), radius: 1.5,
        label: (s) => (this.era === 'past' ? '[E] Boş niş' : (s.ch5.rodTaken[i] ? 'Niş boş' : '[E] Rezonans çubuğunu al')),
        action: (s, game) => {
          if (this.era === 'past') { game.say('Niş boş. Duvarına Aral\'ın el yazısıyla: "çubuklar 2026\'da hazır olacak".', 4); return; }
          if (s.ch5.rodTaken[i]) return;
          const t = [...s.ch5.rodTaken]; t[i] = true;
          this.audio.pickup?.();
          game.patchCh5({ rodTaken: t });
          game.say('Soğuk, titreşen bir çubuk. Elinde hafifçe uğulduyor.', 3);
        },
      });
    });

    // SEÇİM KONSOLLARI (çapalar kararlı olunca etkin)
    const consoles = [{ id: 'choiceStop', x: -2.6, kind: 'stop', label: 'DURDUR' }, { id: 'choiceSleep', x: 2.6, kind: 'sleep', label: 'UYU, ORHAN' }];
    this.consoleViz = {};
    for (const cdef of consoles) {
      const body = this.box(1.2, 1.0, 0.7, M.metal, cdef.x, 0.5, -2.6, { collide: true });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.35), new THREE.MeshStandardMaterial({ map: signTexture(cdef.label, { bg: cdef.kind === 'stop' ? '#3a0a0a' : '#0a1a3a', fg: '#f0e8d8', fontSize: 64 }), emissive: 0xffffff, emissiveIntensity: 0.0 }));
      scr.position.set(cdef.x, 1.05, -2.24); this.root.add(scr);
      this.consoleViz[cdef.kind] = scr;
      this.interactables.push({
        id: cdef.id, pos: new THREE.Vector3(cdef.x, 1.0, -2.1), radius: 1.4,
        label: (s) => {
          const c = s.ch5;
          if (c.ending) return 'Çekirdek sustu';
          if (anchorsStable(c) < 3) return `${cdef.label} — konsol karanlık (çapalar kararsız)`;
          if (c.choice[this.era] === cdef.kind) return `${cdef.label} — seçtin. Öbür zaman bekleniyor…`;
          return `[E] ${cdef.label}`;
        },
        action: (s, game) => {
          const c = s.ch5;
          if (c.ending) return;
          if (anchorsStable(c) < 3) { this.audio.denied?.(); game.say('Konsol ölü. Üç çapanın üçü de iki zamanda kararlı olmalı.', 4); return; }
          const choice = { ...c.choice, [this.era]: cdef.kind };
          const next = { ...c, choice };
          const res = resolveChoice(next);
          const patch = { choice };
          if (res) Object.assign(patch, res);
          this.audio.keypadBeep?.(true);
          game.patchCh5(patch);
          if (!res) game.say(`"${cdef.label}" seçildi. Kırk yıl öteden cevap bekleniyor… Telsizden konuşun.`, 5);
          else if (res.split) {
            this.blackout = 2.5; this.audio.screech?.(0.8); game.say('İki zaman iki farklı emir verdi. Çekirdek çatırdadı! Bir şansınız daha var — birlikte seçin.', 6);
            const sc = res.splitCount || 0; setTimeout(() => game.triggerCh3Scare?.('ch5Split' + sc, 'face', 1), 1600); // tempo (23.12): öbür tarafla aynı an
          }
        },
      });
    }

    // yazılar ve dekor
    if (past) {
      this.root.add(this._sign('REZONATÖR — DENEY 9\nYETKİSİZ GİRİŞ ÖLÜMCÜLDÜR', 3.2, 0.6, 0, 3.3, 10.8, Math.PI, '#7a1a1a'));
      for (let i = 0; i < 5; i++) this.box(0.6, 0.9, 0.4, M.metal, -9.8 + i * 0.7, 0.45, -10.4);
    } else {
      this.decal(writingDecalTexture('İKİMİZ\nBİRDEN', { color: 'rgba(150,25,20,0.85)', fontSize: 90 }), 3.2, 1.6, 0, 2.2, -10.8, 0);
      for (let i = 0; i < 4; i++) this.decal(bloodDecalTexture(80 + i), 1.2, 1.2, (Math.random() - 0.5) * 14, 0.012, (Math.random() - 0.5) * 14, Math.random() * 6, { flat: true });
      // havada donmuş toz ve taş kesilmiş kıvılcımlar
      const n = 400, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 20; pos[i * 3 + 1] = Math.random() * WALL_H; pos[i * 3 + 2] = (Math.random() - 0.5) * 20; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.root.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x88aaff, size: 0.035, transparent: true, opacity: 0.6 })));
    }

    // ışık ve atmosfer
    // Claude Duet (22.12): Goji'nin ölçümüne göre (2026'da fener açıkken bile ekranın %96'sı koyuydu) taban ışık yükseltildi;
    // B3 / 2026'nın oynanabilir düzeyine yakın, ama hâlâ soğuk ve karanlık.
    this.root.add(new THREE.HemisphereLight(past ? 0x4a5666 : 0x22384a, 0x05070a, past ? 0.3 : 0.2));
    this.root.add(new THREE.AmbientLight(past ? 0x26303a : 0x16222c, past ? 0.16 : 0.15));
    // 2026: çekirdeğin çatlaklarından duvarlara vuran soluk mavi sızıntı (nabız gibi atar, finalde söner)
    // merdiven koridoru: iki yanda titrek, soğuk birer duvar lambası (girişte yolu ve basamakları seçtirir)
    // merdiven ağzında, odaya açılan yerde sallanan çıplak bir ampul (girişin ilk görüntüsünü okunur yapar)
    { const l = new THREE.PointLight(past ? 0xffe6c0 : 0x8fa6c8, past ? 2.6 : 4.4, 12, 1.5); l.position.set(0, WALL_H - 0.9, 10.4); this.root.add(l);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: past ? 0xffe6c0 : 0xa8bcd8 }));
      bulb.position.copy(l.position); this.root.add(bulb);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.9, 4), new THREE.MeshBasicMaterial({ color: 0x111111 }));
      cord.position.set(0, WALL_H - 0.45, 10.4); this.root.add(cord);
      this.anim.push((t) => { const sw = Math.sin(t * 0.9) * 0.12; l.position.x = sw; bulb.position.x = sw; });
      this.lights.push({ l, base: past ? 2.6 : 4.4, ph: Math.random() * 6, steady: true }); }
    for (const [x, z] of [[-1.35, 15.6], [1.35, 12.6]]) {
      const l = new THREE.PointLight(past ? 0xd8e4ff : 0x7894b8, past ? 2 : 1.7, 6, 1.6); l.position.set(x, 2.6, z); this.root.add(l);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.18), new THREE.MeshStandardMaterial({ color: 0x111418, emissive: past ? 0xd8e4ff : 0x5d7aa0, emissiveIntensity: past ? 1 : 0.45 }));
      lamp.position.set(x + Math.sign(x) * 0.1, 2.6, z); this.root.add(lamp);
      this.lights.push({ l, base: past ? 2 : 1.9, ph: Math.random() * 6 });
    }
    if (!past) for (const [x, z] of [[-9.5, 0], [9.5, 0], [0, 9.5], [0, -9.5]]) { const l = new THREE.PointLight(0x3a6cff, 1.6, 9, 1.6); l.position.set(x, 1.2, z); this.root.add(l); this.lights.push({ l, base: 1.6, ph: Math.random() * 6 }); }
    if (!past) for (const [x, z] of [[-8, 8], [8, 8], [0, -10]]) { const l = new THREE.PointLight(0xff2218, 1.8, 9, 1.8); l.position.set(x, WALL_H - 0.4, z); this.root.add(l); this.lights.push({ l, base: 1.8, ph: Math.random() * 6 }); }
    else for (const [x, z] of [[-8, 8], [8, 8], [-8, -8], [8, -8]]) { const l = new THREE.PointLight(0xd8e4ff, 2.4, 10, 1.6); l.position.set(x, WALL_H - 0.3, z); this.root.add(l); this.lights.push({ l, base: 2.4, ph: Math.random() * 6, flicker: true }); }
    this.scene.background = new THREE.Color(past ? 0x05070a : 0x020305);
    this.scene.fog = new THREE.FogExp2(past ? 0x070a0e : 0x03060a, past ? 0.04 : 0.058);

    this._buildDecor(); // Goji: final odası dekoru (çarpışma eklemez)
    buildLore(this, 5);
    this.applyState(this.state);
  }

  // -------------------------------------------------------------------------
  // Goji (22.12): Bölüm 5 çekirdek odası dekoru. Yalnızca görsel; hiçbir parça
  // çarpışma kutusu eklemez, etkileşim noktalarını, saklanma köşelerini, notları
  // ve görüş hatlarını kapatmaz. 1986: yeni kurulmuş, titreyen deney düzeneği.
  // 2026: kırk yıldır aynı saniyede donmuş, parçalanmış çekirdek harabesi.
  // -------------------------------------------------------------------------
  _buildDecor() {
    const past = this.era === 'past';
    const M = this.M;
    const add = (m) => { this.root.add(m); return m; };
    const cableBlack = new THREE.MeshStandardMaterial({ color: past ? 0x141618 : 0x0a0b0c, roughness: 0.85 });
    const cableRed = new THREE.MeshStandardMaterial({ color: past ? 0x5a1414 : 0x2a0e0e, roughness: 0.85 });
    const cableBlue = new THREE.MeshStandardMaterial({ color: past ? 0x16284a : 0x0e1626, roughness: 0.85 });
    const steel = new THREE.MeshStandardMaterial({ color: past ? 0x6a7078 : 0x3a3632, roughness: past ? 0.4 : 0.8, metalness: 0.7 });
    const chairMat = new THREE.MeshStandardMaterial({ color: past ? 0x3a4048 : 0x1e1c1a, roughness: 0.7, metalness: 0.3 });
    const hazard = new THREE.MeshStandardMaterial({ color: past ? 0xb8981e : 0x4a3e16, roughness: 0.9 });
    const hazardDark = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.9 });
    const rubble = new THREE.MeshStandardMaterial({ color: past ? 0x8a8e8a : 0x3c4042, roughness: 1 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fc0d0, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.3, side: THREE.DoubleSide });
    const screen = (hex, k) => new THREE.MeshStandardMaterial({ color: 0x05080a, emissive: hex, emissiveIntensity: k });
    const led = (hex, k) => new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: k });

    const box = (w, h, d, mat, x, y, z, ry = 0, rx = 0, rz = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return add(m);
    };
    // iki nokta arasına silindir (kablo / boru / zincir)
    const tube = (a, b, r, mat, seg = 8) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      const dir = B.clone().sub(A); const len = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
      m.position.copy(A).add(B).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return add(m);
    };
    // sarkan kablo: duvardan duvara, ortası aşağı sarkar
    const sag = (a, b, drop, r, mat, n = 10) => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * drop, a[2] + (b[2] - a[2]) * t]);
      }
      for (let i = 0; i < n; i++) tube(pts[i], pts[i + 1], r, mat, 6);
    };
    const chair = (x, z, ry, overturned) => {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), chairMat); seat.position.y = 0.46; g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.05), chairMat); back.position.set(0, 0.74, -0.2); g.add(back);
      for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), steel); leg.position.set(lx, 0.23, lz); g.add(leg);
      }
      g.position.set(x, 0, z); g.rotation.y = ry;
      if (overturned) { g.rotation.z = Math.PI / 2 - 0.15; g.position.y = 0.24; }
      add(g);
    };
    const rack = (x, z, ry, broken) => {
      const g = new THREE.Group();
      for (const sx of [-0.45, 0.45]) for (const sz of [-0.28, 0.28]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 0.05), M.metal); p.position.set(sx, 1.0, sz); g.add(p);
      }
      for (let i = 0; i < 4; i++) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.6), M.metal); shelf.position.y = 0.2 + i * 0.55; g.add(shelf);
        const unit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.36, 0.5), M.metal); unit.position.set(0, 0.4 + i * 0.55, 0);
        if (broken && i === 2) { unit.rotation.z = 0.35; unit.position.x = 0.12; }
        g.add(unit);
        for (let k = 0; k < 3; k++) {
          const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.01), past ? led(k === 2 && i % 2 ? 0xff3322 : 0x33ff66, 1.6) : led(0x112233, 0.1));
          l.position.set(-0.28 + k * 0.1, 0.42 + i * 0.55, 0.255); g.add(l);
        }
      }
      g.position.set(x, 0, z); g.rotation.y = ry;
      if (broken) g.rotation.z = 0.08;
      add(g);
    };
    const chain = (x, z, len, sway = 0) => {
      const n = Math.max(2, Math.round(len / 0.16));
      for (let i = 0; i < n; i++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 10), steel);
        link.position.set(x + Math.sin(i * 0.3) * sway, WALL_H - 0.1 - i * 0.15, z);
        link.rotation.y = i % 2 ? Math.PI / 2 : 0;
        add(link);
      }
    };

    // --- ortak: çekirdek çevresinde uyarı şeridi (zeminde, düz) ---
    for (let i = 0; i < 32; i++) {
      const a0 = (i / 32) * Math.PI * 2;
      const seg = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.7, 1, 1, a0, (Math.PI * 2) / 32 * 0.92), i % 2 ? hazard : hazardDark);
      seg.rotation.x = -Math.PI / 2; seg.position.y = 0.012; add(seg);
    }
    // çekirdek tabanından çapalara uzanan yer kablo kanalları (düz, ince)
    for (const a of ANCHORS) {
      const len = Math.hypot(a.x, a.z) - 1.6 - 0.7;
      const ux = a.x / Math.hypot(a.x, a.z), uz = a.z / Math.hypot(a.x, a.z);
      const tray = box(0.34, 0.03, len, M.metal, ux * (1.6 + len / 2), 0.015, uz * (1.6 + len / 2));
      tray.rotation.y = Math.atan2(ux, uz);
    }
    // tavanda boru hatları (duvar boyunca)
    for (const x of [-10.6, 10.6]) { tube([x, WALL_H - 0.25, -9.2], [x, WALL_H - 0.25, 9.2], 0.09, steel); tube([x + (x < 0 ? 0.25 : -0.25), WALL_H - 0.2, -9.2], [x + (x < 0 ? 0.25 : -0.25), WALL_H - 0.2, 9.2], 0.06, cableRed); }
    tube([-9.2, WALL_H - 0.25, -10.6], [9.2, WALL_H - 0.25, -10.6], 0.09, steel);

    if (past) {
      // 1986: duvar diplerinde kalın kablo demetleri
      for (const [dx, mat] of [[0, cableBlack], [0.12, cableRed], [-0.12, cableBlue]]) {
        tube([-10.7 + dx * 0.5, 0.06 + Math.abs(dx), -9.0], [-10.7 + dx * 0.5, 0.06 + Math.abs(dx), 9.0], 0.055, mat);
        tube([10.7 + dx * 0.5, 0.06 + Math.abs(dx), -9.0], [10.7 + dx * 0.5, 0.06 + Math.abs(dx), 9.0], 0.055, mat);
      }
      // tavandan çekirdeğe inen sarkan kablo demetleri
      sag([-10.6, WALL_H - 0.3, -3], [-1.3, 3.6, -0.4], 0.55, 0.04, cableBlack);
      sag([-10.6, WALL_H - 0.3, -2.7], [-1.3, 3.5, -0.1], 0.6, 0.035, cableRed);
      sag([10.6, WALL_H - 0.3, 3], [1.3, 3.6, 0.4], 0.55, 0.04, cableBlack);
      sag([10.6, WALL_H - 0.3, 3.3], [1.3, 3.5, 0.1], 0.6, 0.035, cableBlue);
      // kronobiyoloji ekipman rafları (doğu ve batı duvar)
      rack(-10.5, 2.2, Math.PI / 2, false);
      rack(10.5, 2.2, -Math.PI / 2, false);
      // gözlem sandalyeleri (güney duvar önü, girişin iki yanı)
      chair(-3.4, 10.2, Math.PI, false);
      chair(-4.3, 10.1, Math.PI + 0.3, false);
      chair(3.6, 10.0, Math.PI - 0.2, true);
      // duvar monitörleri / ölçüm panelleri
      for (const [x, z, ry] of [[-10.8, -6.5, Math.PI / 2], [10.8, -6.5, -Math.PI / 2], [-6, 10.8, Math.PI], [6, 10.8, Math.PI]]) {
        const frame = box(1.3, 0.9, 0.12, M.metal, x, 2.3, z, ry);
        const scr = box(1.1, 0.7, 0.02, screen(0x33cc88, 0.9), x + Math.sin(ry) * 0.07, 2.3, z + Math.cos(ry) * 0.07, ry);
        // ekranda dalga izi
        for (let k = 0; k < 6; k++) box(0.12, 0.05 + 0.25 * Math.abs(Math.sin(k * 1.3 + x)), 0.01, led(0xaaffcc, 1.2), x + Math.sin(ry) * 0.085 + Math.cos(ry) * (-0.4 + k * 0.16), 2.25, z + Math.cos(ry) * 0.085 - Math.sin(ry) * (-0.4 + k * 0.16), ry);
      }
      // kuzey duvarda uyarı tabelası ve Aral'ın düzenek kasaları (mevcut kasaların üstüne)
      this.root.add(this._sign('DİKKAT\nREZONANS ALANI', 1.4, 0.7, -7.6, 2.6, -10.8, 0, '#8a6a10'));
      this.root.add(this._sign('YÜKSEK GERİLİM', 1.4, 0.5, 7.6, 2.6, -10.8, 0, '#7a1a1a'));
      // kıvılcım saçan açık pano (kuzeydoğu)
      box(1.2, 1.6, 0.3, M.metal, 9.2, 1.6, -10.75);
      const spark = new THREE.PointLight(0xaaccff, 0, 5, 2); spark.position.set(9.2, 1.6, -10.2); add(spark);
      this.anim.push((t) => { spark.intensity = ((Math.sin(t * 31) > 0.85 || Math.sin(t * 17.3) > 0.93) ? 4 : 0) * (this.finaleKind ? (this._lightK ?? 1) : 1); }); // finalde oda ışıklarıyla birlikte söner
      // tavandan sarkan birkaç zincir
      chain(-8.8, -4.5, 1.2); chain(8.8, 5.5, 1.6);
    } else {
      // 2026: kopmuş, yere yığılmış kablolar
      for (const [dx, mat] of [[0, cableBlack], [0.12, cableRed]]) {
        tube([-10.7 + dx * 0.5, 0.06, -9.0], [-10.7 + dx * 0.5, 0.06, 1.0], 0.055, mat);
        tube([10.7 + dx * 0.5, 0.06, -2.0], [10.7 + dx * 0.5, 0.06, 9.0], 0.055, mat);
      }
      sag([-10.6, WALL_H - 0.3, -3], [-6.5, 0.1, -1.2], 0.2, 0.04, cableBlack, 6);
      sag([10.6, WALL_H - 0.3, 3], [1.3, 3.6, 0.4], 0.9, 0.04, cableBlack);
      // devrilmiş / eğilmiş ekipman rafları
      rack(-10.5, 2.2, Math.PI / 2, true);
      const fallen = rack; fallen(9.6, 2.6, -Math.PI / 2 + 0.4, true);
      // devrilmiş gözlem sandalyeleri
      chair(-3.6, 10.0, 2.6, true);
      chair(-4.6, 9.6, 1.2, true);
      chair(3.8, 9.9, -2.2, true);
      chair(6.5, -6.8, 0.8, true);
      // kırık monitörler
      for (const [x, z, ry] of [[-10.8, -6.5, Math.PI / 2], [10.8, -6.5, -Math.PI / 2], [-6, 10.8, Math.PI]]) {
        box(1.3, 0.9, 0.12, M.metal, x, 2.3, z, ry, 0, 0.06);
        box(1.1, 0.7, 0.02, screen(0x0a1520, 0.15), x + Math.sin(ry) * 0.07, 2.3, z + Math.cos(ry) * 0.07, ry, 0, 0.06);
      }
      // çatlak cam parçaları ve beton enkazı (duvar dipleri ve köşeler, düz/alçak)
      const debris = [[-9.2, -8.6], [-8.4, -9.4], [9.0, -8.8], [8.2, 8.9], [-8.6, 8.8], [10.2, -1.5], [-10.2, 5.8], [5.5, -10.2], [-2.8, -10.3]];
      debris.forEach(([x, z], i) => {
        const s = 0.25 + (i % 3) * 0.15;
        box(s, s * 0.6, s * 0.8, rubble, x, s * 0.3, z, i * 0.7, 0.1 * (i % 2), 0.15);
        for (let k = 0; k < 3; k++) {
          const sh = new THREE.Mesh(new THREE.CircleGeometry(0.12 + 0.05 * k, 3), glass);
          sh.rotation.x = -Math.PI / 2; sh.rotation.z = i + k; sh.position.set(x + 0.4 + k * 0.18, 0.014, z + 0.3 - k * 0.12); add(sh);
        }
      });
      // tavandan kopmuş, sarkan boru parçası
      tube([-4.5, WALL_H - 0.1, -9.8], [-3.6, WALL_H - 1.5, -9.3], 0.08, steel);
      tube([4.8, WALL_H - 0.1, 9.9], [5.6, WALL_H - 1.2, 9.4], 0.08, steel);
      // sarkan zincirler
      chain(-8.8, -4.5, 1.8, 0.05); chain(8.8, 5.5, 2.3, 0.04); chain(-8.9, 5.0, 1.3);
      // çekirdek çatlaklarından sızan soluk mavi enerji: sütunun çevresinde ince dikey ışık çizgileri
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3 + 0.4;
        const crack = box(0.03, 1.2 + (i % 3) * 0.5, 0.02, led(0x77aaff, 1.4), Math.sin(a) * 1.33, 1.2 + (i % 2) * 1.2, Math.cos(a) * 1.33, a, 0, 0.2 * (i % 2 ? 1 : -1));
      }
      // duvar lekeleri
      for (let i = 0; i < 3; i++) this.decal(bloodDecalTexture(120 + i), 1.6, 2.0, [-10.85, 10.85, -3.5][i], 1.6, [-2.5, 6.5, -10.85][i], [Math.PI / 2, -Math.PI / 2, 0][i]);
    }
  }

  _sign(text, w, h, x, y, z, ry, bg) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTexture(text, { bg, fg: '#f0e0d0', fontSize: 40 }) }));
    m.position.set(x, y, z); m.rotation.y = ry; return m;
  }

  decal(tex, w, h, x, y, z, ry = 0, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    if (opts.flat) { m.rotation.x = -Math.PI / 2; m.rotation.z = ry; } else m.rotation.y = ry;
    this.root.add(m); return m;
  }

  _heldRods(c) {
    // 2026: alınmış ama henüz takılmamış çubuk sayısı
    return c.rodTaken.filter(Boolean).length - c.anchorRod.filter(Boolean).length;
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

  applyState(s) {
    this.state = s;
    const c = s.ch5 || createChapter5State();
    const past = this.era === 'past';
    ANCHORS.forEach((a, i) => {
      const v = this.anchorViz[i]; if (!v) return;
      const stable = c.anchorPower[i] && c.anchorRod[i];
      v.lever.rotation.x = past ? (c.anchorPower[i] ? -0.8 : 0.8) : 0.8;
      v.slotRod.visible = !!c.anchorRod[i];
      v.crystal.material.emissive.setHex(stable ? 0x88bbff : (c.anchorPower[i] && past) || (c.anchorRod[i] && !past) ? 0x223366 : 0x000000);
      v.crystal.material.emissiveIntensity = stable ? 2 : 0.8;
      v.beam.material.opacity = stable ? 0.65 : 0;
    });
    RODS.forEach((r, i) => { if (this.rodViz[i]) this.rodViz[i].visible = !past && !c.rodTaken[i]; });
    const open = anchorsStable(c) >= 3;
    for (const k of ['stop', 'sleep']) if (this.consoleViz && this.consoleViz[k]) this.consoleViz[k].material.emissiveIntensity = open ? (c.choice[this.era] === k ? 0.9 : 0.35) : 0;
  }

  toggleDoor() { return false; }

  /** Final sahnesi (main.js çağırır): 'stop' sabah ışığı, 'sleep' sönen mavi nabız, 'broken' yarılan kızıl çekirdek. */
  finale(kind) {
    this.finaleKind = kind;
    this.finaleT = 0;
  }

  _updateFinale(dt, t) {
    this.finaleT += dt;
    const k = this.finaleT, co = this.core;
    if (this.finaleKind === 'stop') {
      // çekirdek susar, yerine sıcak, beyaz bir sabah ışığı dolar
      const a = Math.min(1, k / 5);
      co.coreLight.color.setRGB(0.35 + 0.65 * a, 0.53 + 0.42 * a, 1 - 0.18 * a);
      co.coreMat.emissive.setRGB(0.27 + 0.73 * a, 0.47 + 0.45 * a, 1 - 0.3 * a);
      co.coreLight.intensity = 2 + a * a * 30;
      co.coreMat.emissiveIntensity = 1 + a * 4;
      co.inner.rotation.y += dt * Math.max(0, 2 - k * 0.5);
      this._lightK = Math.max(0, 1 - a);
    } else if (this.finaleKind === 'sleep') {
      // nabız yavaşlar ve derin bir maviye söner (ama hiç tamamen sönmez)
      const a = Math.min(1, k / 6);
      const pulse = 0.5 + 0.5 * Math.sin(t * (1.2 - a * 0.9));
      co.coreLight.color.setRGB(0.2, 0.25 + 0.1 * (1 - a), 0.8);
      co.coreLight.intensity = (3 - a * 2.6) * (0.6 + 0.4 * pulse);
      co.coreMat.emissiveIntensity = (1.5 - a * 1.2) * (0.7 + 0.3 * pulse);
      this._lightK = 1 - a * 0.8;
    } else {
      // kırık: kızıl, sarsak, iki yöne birden akan ışık
      co.coreLight.color.setRGB(1, 0.12, 0.06);
      co.coreMat.emissive.setRGB(1, 0.1, 0.05);
      const sp = Math.random() < 0.25 ? 0 : 1;
      co.coreLight.intensity = (4 + Math.random() * 10 + k * 2) * sp;
      co.coreMat.emissiveIntensity = 2 + Math.random() * 3;
      co.inner.rotation.y += dt * (4 + k * 2);
      co.col.scale.set(1 + Math.random() * 0.05 * k, 1, 1 + Math.random() * 0.05 * k);
    }
  }

  update(dt, t) {
    const c = (this.state && this.state.ch5) || createChapter5State();
    const n = anchorsStable(c);
    if (this.core) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (1.5 + n * 1.5));
      this.core.coreMat.emissiveIntensity = (this.era === 'past' ? 1.0 : 0.6) + pulse * (0.4 + n * 0.5);
      this.core.coreLight.intensity = (this.era === 'past' ? 3.4 : 3) + pulse * n * 1.2;
      this.core.inner.rotation.y += dt * (0.5 + n);
      if (this.coreStreaks) this.coreStreaks.offset.y -= dt * (this.era === 'past' ? 0.35 + n * 0.25 : 0.03);
      if (this.coreSwirl) this.coreSwirl.offset.x += dt * (this.era === 'past' ? 0.08 : 0.01);
      if (this.finaleKind) this._updateFinale(dt, t);
      else if (c.ending === 'stop') { this.core.coreMat.emissiveIntensity *= 0.2; this.core.coreLight.intensity *= 0.2; }
      else if (c.ending === 'sleep') { this.core.coreMat.emissiveIntensity = 0.3; this.core.coreLight.intensity = 0.6; }
    }
    for (const v of this.anchorViz) if (v) v.crystal.rotation.y += dt * 1.5;
    const blackout = this.blackout > 0; if (blackout) this.blackout -= dt;
    for (const L of this.lights) {
      let k = L.steady ? 0.85 + 0.15 * Math.sin(t * 2.3 + L.ph) : L.flicker ? (Math.sin(t * 23 + L.ph) > 0.7 ? 0.2 : 1) : 0.5 + 0.5 * Math.max(0, Math.sin(t * 1.7 + L.ph));
      if (blackout) k *= Math.random() < 0.5 ? 0 : 0.05;
      L.l.intensity = L.base * k * (this.finaleKind ? (this._lightK ?? 1) : 1);
    }
    for (const fn of this.anim) fn(t);
    if (this.echo && this.echo.visible) this.echoMat.opacity = 0.16 + Math.sin(t * 5) * 0.06;
  }

  inWater() { return false; }

  spawnPoint() { return { x: 0, z: 15, yaw: 0 }; }
}
