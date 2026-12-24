// ============================================================================
// src/world/chapter3.js — BÖLÜM 3: B3 KRONOBİYOLOJİ LABORATUVARI
// 1986: Deney gecesi, 03:04’ten 03:17’ye 13 dakikalık gerçek geri sayım (döngü).
// 2026: 03:17’de donmuş laboratuvar — havada asılı damlalar, yarım düşmüş
//       sandalyeler, donmuş kıvılcımlar, zifiri karanlık Işık Odası / Morg.
// Gözlem holünden 3 deney odası (Uyku, Ses, Işık) -> Rezonatör -> Çekirdek Ön Odası.
// ============================================================================
import * as THREE from 'three';
import { buildLore } from './lore.js';
import {
  concreteTexture, floorTileTexture, ceilingTexture, rustedMetalTexture,
  woodTexture, signTexture, bloodDecalTexture, fabricTexture,
} from '../engine/textures.js';

export const CH3_COUNTDOWN_SEC = 13 * 60; // 03:04 -> 03:17 (780 sn)

// Rastgele 3’lü rezonatör kolu sırası (0, 1, 2 permütasyonu)
export function randomResonatorOrder() {
  const arr = [0, 1, 2];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // [0, 1, 2] çok basit olmasın diye düz sıradan kaçın
  if (arr[0] === 0 && arr[1] === 1 && arr[2] === 2) return [2, 0, 1];
  return arr;
}

export function createChapter3State() {
  return {
    clockStartAt: 0,              // 1986 başlatır (epoch ms)
    loopCount: 0,                 // 03:17 döngü sayacı (artan)
    alarm0313Fired: false,        // 03:13 alarmı çaldı mı (döngü içi)
    intercomCount: 0,             // 1986 interkom çağrısı (artan)
    sleepFactor: 1,               // yalnızca 1986 yazar: 0.5 | 1 | 2
    sleepPassed: false,           // 2026 Uyku Odası rölesini açtı
    toneOn: false,                // yalnızca 1986 yazar (Ses Odası ton jeneratörü)
    soundPassed: false,           // 2026 Ses Odası akustik mührünü açtı
    lightOn: false,               // yalnızca 1986 yazar (Işık Odası halojen şalteri)
    lightPassed: false,           // 2026 Işık Odası optik kilidini açtı
    resonatorOrder: randomResonatorOrder(), // sabit permütasyon
    resonatorInput: { past: [], future: [] }, // her zaman kendi dizisini yazar
    resonatorDone: false,         // iki zaman da sırayı tamamladı
    reachedChamber: { past: false, future: false }, // Çekirdek Ön Odası
  };
}

export function allSealsPassed(c3) {
  return !!(c3 && c3.sleepPassed && c3.soundPassed && c3.lightPassed);
}

export function orderMatches(input, target) {
  if (!Array.isArray(input) || !Array.isArray(target) || input.length !== target.length) return false;
  return target.every((v, i) => input[i] === v);
}

// Claude Duet’in Nöbetçi / donmuş varlık yapay zekâsı için Bölüm 3 yol düğümleri
export const NODES_CH3 = {
  entry:     [0, 18.2],
  hallS:     [0, 12.2],
  hallMid:   [0, 5.5],
  hallC:     [0, 0.0],
  hallN:     [0, -4.5],
  sleepDoor: [-5.4, 5.8],
  sleepMid:  [-7.4, 7.6],
  sleepBack: [-8.4, 12.4],
  soundDoor: [-5.4, -4.0],
  soundMid:  [-6.8, -1.2],
  soundBack: [-9.8, 2.0],
  lightS:    [5.8, 10.8],
  lightW:    [6.2, 6.0],
  lightE:    [10.4, 6.0],
  lightN:    [5.8, 1.0],
  resEntry:  [0, -7.8],
  resW:      [-5.2, -10.5],
  resE:      [5.2, -10.5],
  resN:      [0, -13.2],
  chamber:   [0, -17.5],
};

function tileBoxUV(geo, w, h, d, k = 0.5) {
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

function stdMat(tex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex.map,
    bumpMap: tex.bumpMap || null,
    bumpScale: opts.bumpScale ?? 0.55,
    roughness: opts.roughness ?? 0.88,
    metalness: opts.metalness ?? 0.0,
    color: opts.color ?? 0xffffff,
    side: opts.side ?? THREE.FrontSide,
  });
}

function formatClock(secElapsed) {
  const totalSec = Math.min(13 * 60, Math.max(0, Math.floor(secElapsed)));
  const min = 4 + Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return '03:' + String(min).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
}

export class Chapter3 {
  constructor(scene, audio) {
    this.chapter = 3;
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
    this.state = { ch3: createChapter3State() };
    this.blackout = 0;
    this.alarmMode = false;
    this.orhanMesh = null; // Claude’un "bakmayınca hareket eden" varlık kancası
    this.toneEmitterPos = new THREE.Vector3(-8.2, 1.4, 0.0);
    this.lightRoomCenter = new THREE.Vector3(8.2, 1.6, 5.5);

    // Çömelerek saklanma noktaları (C + fener kapalı -> Nöbetçi görmez)
    this.hideSpots = [
      { x: -10.8, z: 5.6, r: 1.25 },   // Uyku Odası köşe masası altı
      { x: -10.8, z: -4.2, r: 1.25 },  // Ses Odası akustik bölme arkası
      { x: 10.6, z: 11.2, r: 1.3 },    // Işık Odası / Morg güney dolap girintisi
      { x: 10.6, z: -2.0, r: 1.3 },    // Işık Odası / Morg kuzey dolap girintisi
    ];

    this.clockCanvases = [];
    this.clockElapsedSec = 0;
    this._lastClockText = '';
    this.mats = null;
  }

  _initMaterials(era) {
    const past = era === 'past';
    return {
      wall: stdMat(concreteTexture(era), { roughness: past ? 0.84 : 0.96, color: past ? 0xe6ecec : 0xa0a8a4 }),
      labTile: stdMat(floorTileTexture(era), { roughness: past ? 0.58 : 0.92, metalness: past ? 0.08 : 0.0, color: past ? 0xdbe5e8 : 0x7b8684 }),
      floor: stdMat(floorTileTexture(era), { roughness: past ? 0.72 : 0.95, color: past ? 0xcad3d6 : 0x6f7673 }),
      ceil: stdMat(ceilingTexture(era), { roughness: 0.95 }),
      metal: stdMat(rustedMetalTexture(era), { roughness: past ? 0.42 : 0.78, metalness: past ? 0.68 : 0.36 }),
      steel: new THREE.MeshStandardMaterial({
        color: past ? 0xb8c4c8 : 0x5c6466,
        roughness: past ? 0.3 : 0.72,
        metalness: past ? 0.8 : 0.48,
      }),
      wood: stdMat(woodTexture(era), { roughness: past ? 0.74 : 0.95 }),
      acoustic: new THREE.MeshStandardMaterial({
        color: past ? 0x2a2f34 : 0x1b1e20,
        roughness: 0.97,
        metalness: 0.02,
      }),
      darkMetal: new THREE.MeshStandardMaterial({
        color: past ? 0x23292d : 0x161819,
        roughness: past ? 0.52 : 0.84,
        metalness: 0.52,
      }),
      glass: new THREE.MeshStandardMaterial({
        color: past ? 0xaad8e6 : 0x526e75,
        roughness: past ? 0.14 : 0.45,
        metalness: 0.12,
        transparent: true,
        opacity: past ? 0.24 : 0.36,
      }),
      frozenGlow: new THREE.MeshStandardMaterial({
        color: 0x8be4ff,
        emissive: 0x2ea8d8,
        emissiveIntensity: 0.75,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.78,
      }),
      shardMat: new THREE.MeshStandardMaterial({
        color: 0xd8f4ff,
        emissive: 0x5bc6ee,
        emissiveIntensity: 0.5,
        roughness: 0.1,
        metalness: 0.25,
        transparent: true,
        opacity: 0.82,
      }),
      blood: new THREE.MeshBasicMaterial({ map: bloodDecalTexture(), transparent: true, depthWrite: false, opacity: 0.84 }),
      redEmissive: new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff2211, emissiveIntensity: 1.5 }),
      greenEmissive: new THREE.MeshStandardMaterial({ color: 0x004411, emissive: 0x22ee66, emissiveIntensity: 1.2 }),
      amberEmissive: new THREE.MeshStandardMaterial({ color: 0x553300, emissive: 0xffaa22, emissiveIntensity: 1.3 }),
      cyanEmissive: new THREE.MeshStandardMaterial({ color: 0x004455, emissive: 0x33ddff, emissiveIntensity: 1.25 }),
    };
  }

  clear() {
    while (this.root.children.length) {
      const obj = this.root.children[0];
      this.root.remove(obj);
      obj.traverse?.((c) => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) {
          const ms = Array.isArray(c.material) ? c.material : [c.material];
          ms.forEach((m) => m.dispose?.());
        }
      });
    }
    this.colliders = [];
    this.interactables = [];
    this.flickerLights = [];
    this.emergencyLights = [];
    this.doors = {};
    this.anim = [];
    this.clockCanvases = [];
    this._lastClockText = '';
    this.orhanMesh = null;
    this.sleepBarrier1 = null;
    this.sleepBarrierHalf = null;
    this.sleepVisual1 = null;
    this.sleepVisualHalf = null;
    this.sleepVisual2 = null;
    this.sleepPanelCanvas = null;
    this.toneRings = [];
    this.toneLight = null;
    this.toneScreen = null;
    this.lightRoomLamps = [];
    this.lightSwitchArm = null;
    this.resonatorPanelCanvas = null;
    this.resLevers = [];
    this.sealLamps = {};
    this.echo = null;
  }

  addBox(w, h, d, x, y, z, mat, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (opts.tile !== false) tileBoxUV(geo, w, h, d, opts.tileScale || 0.45);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.rz) m.rotation.z = opts.rz;
    this.root.add(m);
    if (opts.collide) {
      const c = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, disabled: false, tag: opts.tag };
      this.colliders.push(c);
      m.userData.collider = c;
    }
    return m;
  }

  addWall(x1, z1, x2, z2, H = 3.5, T = 0.28, mat = this.mats.wall, yBase = 0) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const horiz = Math.abs(dx) >= Math.abs(dz);
    const w = horiz ? len : T;
    const d = horiz ? T : len;
    return this.addBox(w, H, d, cx, yBase + H / 2, cz, mat, { collide: true });
  }

  addGlassWindowWall(x, z1, z2, H = 3.5, T = 0.24) {
    const len = Math.abs(z2 - z1);
    const cz = (z1 + z2) / 2;
    // Alt duvar (y: 0..1.05) + çarpıştırıcı (tüm cam boyunca geçilmez)
    this.addBox(T, 1.05, len, x, 0.525, cz, this.mats.wall, { collide: true });
    // Pencere çerçevesi + cam (y: 1.05..2.55)
    this.addBox(0.06, 1.5, len, x, 1.8, cz, this.mats.glass, { tile: false });
    this.addBox(T + 0.04, 0.08, len, x, 1.06, cz, this.mats.darkMetal, { tile: false });
    this.addBox(T + 0.04, 0.08, len, x, 2.54, cz, this.mats.darkMetal, { tile: false });
    // Orta dikey kayıt
    this.addBox(T + 0.02, 1.5, 0.07, x, 1.8, cz, this.mats.darkMetal, { tile: false });
    // Üst duvar (y: 2.55..H)
    this.addBox(T, H - 2.55, len, x, 2.55 + (H - 2.55) / 2, cz, this.mats.wall);
  }

  addFluorescent(x, z, H = 3.5, opts = {}) {
    const past = this.era === 'past';
    const g = new THREE.Group();
    g.position.set(x, H - 0.05, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.24), this.mats.darkMetal);
    g.add(body);
    const col = opts.color ?? (past ? 0xe0f3ff : 0x8bb6b0);
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: opts.emissive ?? (past ? 1.25 : 0.6) });
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.03, 0.08), tubeMat);
    tube.position.y = -0.04;
    g.add(tube);
    if (opts.ry) g.rotation.y = opts.ry;
    this.root.add(g);

    const base = opts.intensity ?? (past ? 4.4 : 1.7);
    const light = new THREE.PointLight(col, base, opts.dist ?? 12, 1.65);
    light.position.set(x, H - 0.32, z);
    this.root.add(light);
    this.flickerLights.push({ light, tube, base, flicker: opts.flicker || (past ? 'soft' : 'hard'), phase: Math.random() * 10 });
    return light;
  }

  addEmergencyLight(x, y, z, col = 0xff2211, base = 2.6) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.14), this.mats.redEmissive.clone());
    m.position.set(x, y, z);
    this.root.add(m);
    const l = new THREE.PointLight(col, base, 9, 1.8);
    l.position.set(x, y - 0.1, z);
    this.root.add(l);
    this.emergencyLights.push({ light: l, base, phase: Math.random() * 6 });
    return l;
  }

  addHingedDoor(id, x, z, width, rotY, openAngle, opts = {}) {
    const H = 2.5;
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z);
    pivot.rotation.y = rotY;
    this.root.add(pivot);

    const mat = opts.metal ? this.mats.metal : this.mats.wood;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(width, H, 0.08), mat);
    panel.position.set(width / 2, H / 2, 0);
    pivot.add(panel);

    // Kapı cam penceresi
    const win = new THREE.Mesh(new THREE.BoxGeometry(width * 0.45, 0.55, 0.09), this.mats.glass);
    win.position.set(width / 2, 1.65, 0);
    pivot.add(win);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.14), this.mats.steel);
    handle.position.set(width - 0.16, 1.05, 0);
    pivot.add(handle);

    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const cx = x + (width / 2) * cos;
    const cz = z - (width / 2) * sin;
    const horiz = Math.abs(cos) > Math.abs(sin);
    const collider = {
      minX: cx - (horiz ? width / 2 : 0.12),
      maxX: cx + (horiz ? width / 2 : 0.12),
      minZ: cz - (horiz ? 0.12 : width / 2),
      maxZ: cz + (horiz ? 0.12 : width / 2),
      disabled: false,
      doorId: id, // Nöbetçi kapalı kapılardan geçebilir (creature.js _blocked), zırhlı rezonatör kapısından geçemez
    };
    this.colliders.push(collider);

    const door = { id, pivot, baseRotY: rotY, angle: 0, target: 0, open: false, openAngle, locked: !!opts.locked, collider };
    this.doors[id] = door;


    return door;
  }

  addSign(x, y, z, ry, w, h, title, body, opts = {}) {
    const tex = signTexture(body ? title + ' · ' + body : title, { fontSize: 34, ...opts });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 })
    );
    m.position.set(x, y, z);
    m.rotation.y = ry;
    this.root.add(m);
    return m;
  }

  addWallClock(x, y, z, ry) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.52, 0.12), this.mats.darkMetal));

    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 112;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.42),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    screen.position.z = 0.065;
    g.add(screen);
    this.root.add(g);

    const entry = { canvas, tex };
    this.clockCanvases.push(entry);
    this._drawClock(entry, this.clockElapsedSec);
    return entry;
  }

  _drawClock(entry, elapsedSec) {
    const { canvas, tex } = entry;
    const ctx = canvas.getContext('2d');
    const past = this.era === 'past';
    const urgent = past && elapsedSec >= 9 * 60; // 03:13+

    ctx.fillStyle = past ? (urgent ? '#220404' : '#081214') : '#120506';
    ctx.fillRect(0, 0, 320, 112);
    ctx.strokeStyle = past ? (urgent ? '#ff3322' : '#3a7a88') : '#6b2525';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 312, 104);

    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = past ? (urgent ? '#ff8877' : '#85c4d0') : '#cc5555';
    ctx.fillText(past ? (urgent ? '⚠ KRİTİK — 03:17 YAKLAŞIYOR' : 'B3 LABORATUVAR SAATİ · 1986') : 'DONMUŞ SAAT · 2026', 160, 28);

    ctx.font = 'bold 52px monospace';
    ctx.fillStyle = past ? (urgent ? '#ff3a2a' : '#f2c85b') : '#ff2e2e';
    ctx.fillText(past ? formatClock(elapsedSec) : '03:17:00', 160, 86);

    if (!past) {
      // Çatlak çizgisi
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, 10); ctx.lineTo(135, 58); ctx.lineTo(118, 104);
      ctx.moveTo(135, 58); ctx.lineTo(230, 84);
      ctx.stroke();
    }
    tex.needsUpdate = true;
  }

  setClockElapsed(sec) {
    this.clockElapsedSec = sec;
    const key = this.era + ':' + Math.floor(sec);
    if (key === this._lastClockText) return;
    this._lastClockText = key;
    for (const c of this.clockCanvases) this._drawClock(c, sec);
  }

  // -------------------------------------------------------------------------
  // Bölüm 3 Dünyasını Kur
  // -------------------------------------------------------------------------
  build(era) {
    this.clear();
    this.era = era;
    const past = era === 'past';
    this.mats = this._initMaterials(era);
    const H = 3.5;

    // Atmosfer & Sis
    this.scene.background = new THREE.Color(past ? 0x0b1114 : 0x030507);
    this.scene.fog = new THREE.FogExp2(past ? 0x0d1519 : 0x04070a, past ? 0.042 : 0.075);

    const amb = new THREE.AmbientLight(past ? 0x8ea8b5 : 0x2a3b42, past ? 0.56 : 0.14);
    this.root.add(amb);
    const hemi = new THREE.HemisphereLight(past ? 0xb5d0db : 0x2a4552, past ? 0x2b3035 : 0x0a0d10, past ? 0.42 : 0.16);
    this.root.add(hemi);

    // ===== ZEMİN & TAVAN =====
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 48), this.mats.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 0.25);
    this.root.add(floor);

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(28, 48), this.mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, H, 0.25);
    this.root.add(ceil);

    // ===== 1. B3 GİRİŞ & SAAT HOLÜ (x: -4.5..4.5, z: 15..22) =====
    this.addWall(-4.5, 22, 4.5, 22, H);
    this.addWall(-4.5, 15, -4.5, 22, H);
    this.addWall(4.5, 15, 4.5, 22, H);
    // Kuzey geçiş duvarı (z = 15, boşluk x: -1.4..1.4)
    this.addWall(-4.5, 15, -1.4, 15, H);
    this.addWall(1.4, 15, 4.5, 15, H);
    this.addBox(2.8, H - 2.55, 0.28, 0, 2.55 + (H - 2.55) / 2, 15, this.mats.wall);

    // İki taraflı büyük laboratuvar saati (giriş kapısı üstünde)
    this.addWallClock(0, 2.98, 15.16, 0);
    this.addWallClock(0, 2.98, 14.84, Math.PI);

    this.addSign(-3.0, 2.0, 15.16, 0, 1.8, 0.72, 'B3 · KRONOBİYOLOJİ', past ? 'DENEY GECESİ · SESSİZLİK' : '03:17 · ZAMAN DONDU', {
      bg: past ? '#d8e4e8' : '#261414', fg: past ? '#10242c' : '#e05848',
    });
    this.addFluorescent(0, 18.5, H, { intensity: past ? 4.8 : 1.8, flicker: past ? 'soft' : 'hard' });
    this.addEmergencyLight(3.8, 2.9, 15.2, 0xff2211, 2.4);

    // Giriş metal dolapları (dekor)
    this.addBox(0.65, 2.1, 1.4, -4.05, 1.05, 18.8, this.mats.metal, { collide: true });
    this.addBox(0.65, 2.1, 1.4, 4.05, 1.05, 18.8, this.mats.metal, { collide: true });

    // ===== 2. GÖZLEM HOLÜ (x: -4.5..4.5, z: -6..15) =====
    // Batı duvarı (Uyku Odası + Ses Odası)
    this.addWall(-4.5, 12.0, -4.5, 15.0, H);
    this.addGlassWindowWall(-4.5, 7.0, 12.0, H); // Uyku Odası gözlem camı
    this.addWall(-4.5, 6.6, -4.5, 7.0, H);
    this.addBox(0.28, H - 2.5, 1.6, -4.5, 2.5 + (H - 2.5) / 2, 5.8, this.mats.wall);
    this.addHingedDoor('sleepDoor', -4.5, 6.6, 1.6, Math.PI / 2, -1.45, { metal: true, label: 'Uyku Odası kapısını aç' });
    this.addWall(-4.5, 2.5, -4.5, 5.0, H);
    this.addGlassWindowWall(-4.5, -2.5, 2.5, H); // Ses Odası gözlem camı
    this.addWall(-4.5, -3.2, -4.5, -2.5, H);
    this.addBox(0.28, H - 2.5, 1.6, -4.5, 2.5 + (H - 2.5) / 2, -4.0, this.mats.wall);
    this.addHingedDoor('soundDoor', -4.5, -3.2, 1.6, Math.PI / 2, -1.45, { metal: true, label: 'Ses Odası kapısını aç' });
    this.addWall(-4.5, -6.0, -4.5, -4.8, H);

    // Doğu duvarı (Işık Odası / Soğuk Morg)
    this.addWall(4.5, 11.8, 4.5, 15.0, H);
    this.addBox(0.28, H - 2.5, 1.6, 4.5, 2.5 + (H - 2.5) / 2, 11.0, this.mats.wall);
    this.addHingedDoor('lightDoorS', 4.5, 11.8, 1.6, Math.PI / 2, 1.45, { metal: true, label: 'Işık Odası güney kapısını aç' });
    this.addWall(4.5, 9.5, 4.5, 10.2, H);
    this.addGlassWindowWall(4.5, 3.0, 9.5, H); // Işık Odası gözlem camı
    this.addWall(4.5, 1.8, 4.5, 3.0, H);
    this.addBox(0.28, H - 2.5, 1.6, 4.5, 2.5 + (H - 2.5) / 2, 1.0, this.mats.wall);
    this.addHingedDoor('lightDoorN', 4.5, 1.8, 1.6, Math.PI / 2, 1.45, { metal: true, label: 'Işık Odası kuzey kapısını aç' });
    this.addWall(4.5, -6.0, 4.5, 0.2, H);

    // Kuzey geçiş duvarı (Rezonatör Kontrol Odası’na açık kemer, x: -1.6..1.6)
    this.addWall(-4.5, -6.0, -1.6, -6.0, H);
    this.addWall(1.6, -6.0, 4.5, -6.0, H);
    this.addBox(3.2, H - 2.6, 0.28, 0, 2.6 + (H - 2.6) / 2, -6.0, this.mats.wall);

    // Gözlem holü ışıkları
    this.addFluorescent(0, 10.5, H, { intensity: past ? 4.4 : 1.5 });
    this.addFluorescent(0, 3.5, H, { intensity: past ? 4.4 : 1.4, flicker: 'hard' });
    this.addFluorescent(0, -3.0, H, { intensity: past ? 4.2 : 1.3 });

    // Gözlem holü tabelaları
    this.addSign(-4.34, 2.72, 9.5, Math.PI / 2, 1.9, 0.42, '3A · UYKU ODASI', 'ZAMAN ÇARPANI GÖZLEMİ', { bg: '#16242a', fg: '#9be0f0' });
    this.addSign(-4.34, 2.72, 0.0, Math.PI / 2, 1.9, 0.42, '3B · SES ODASI', 'YANSIMASIZ TON ODASI', { bg: '#16242a', fg: '#f0cc80' });
    this.addSign(4.34, 2.72, 6.2, -Math.PI / 2, 1.9, 0.42, '3C · IŞIK ODASI', 'SOĞUK MORG & OPTİK TEST', { bg: '#16242a', fg: '#e8a090' });

    // ===== 3. ODA 3A: UYKU ODASI (x: -12..-4.5, z: 4.5..14.5) =====
    this.addWall(-12.0, 4.5, -12.0, 14.5, H);
    this.addWall(-12.0, 14.5, -4.5, 14.5, H);
    this.addWall(-12.0, 4.5, -4.5, 4.5, H);
    this._buildSleepRoom(past, H);

    // ===== 4. ODA 3B: SES ODASI (x: -12..-4.5, z: -5.5..4.5) =====
    this.addWall(-12.0, -5.5, -12.0, 4.5, H);
    this.addWall(-12.0, -5.5, -4.5, -5.5, H);
    this._buildSoundRoom(past, H);

    // ===== 5. ODA 3C: IŞIK ODASI / SOĞUK MORG (x: 4.5..12, z: -3.5..12.5) =====
    this.addWall(12.0, -3.5, 12.0, 12.5, H);
    this.addWall(4.5, 12.5, 12.0, 12.5, H);
    this.addWall(4.5, -3.5, 12.0, -3.5, H);
    this._buildLightRoom(past, H);

    // ===== 6. REZONATÖR KONTROL ODASI (x: -7.5..7.5, z: -14.5..-6) =====
    this.addWall(-7.5, -14.5, -7.5, -6.0, H);
    this.addWall(7.5, -14.5, 7.5, -6.0, H);
    this.addWall(-7.5, -6.0, -4.5, -6.0, H);
    this.addWall(4.5, -6.0, 7.5, -6.0, H);
    this.addWall(-7.5, -14.5, -1.6, -14.5, H);
    this.addWall(1.6, -14.5, 7.5, -14.5, H);
    this.addBox(3.2, H - 2.6, 0.34, 0, 2.6 + (H - 2.6) / 2, -14.5, this.mats.darkMetal);
    this._buildResonatorRoom(past, H);

    // ===== 7. KIRIK ÇEKİRDEĞİN ÖN ODASI (x: -5.5..5.5, z: -21.5..-14.5) =====
    this.addWall(-5.5, -21.5, -5.5, -14.5, H);
    this.addWall(5.5, -21.5, 5.5, -14.5, H);
    this.addWall(-5.5, -21.5, 5.5, -21.5, H);
    this._buildCoreAntechamber(past, H);

    // Havada asılı toz / donmuş zaman parçacıkları
    this._buildDustParticles(past);
    buildLore(this, 3); // Bölüm 3 hikâye notları (Claude Duet, src/world/lore.js)

    // Durumu uygula
    this.applyState(this.state);
  }

  // -------------------------------------------------------------------------
  // Oda 3A: Uyku Odası (Donmuş An + Zaman Çarpanı + İnterkom + Donmuş Orhan)
  // -------------------------------------------------------------------------
  _buildSleepRoom(past, H) {
    this.addFluorescent(-8.2, 9.5, H, { intensity: past ? 4.2 : 1.5, color: past ? 0xdff5ff : 0x6ac8e0, flicker: past ? 'soft' : 'hard' });

    // Gözlem holü tarafında: Zaman Çarpanı Kontrol Paneli (1986 kontrol eder)
    const panel = this.addBox(0.32, 0.62, 0.72, -4.18, 1.32, 9.5, this.mats.darkMetal);
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 256; pCanvas.height = 160;
    const pTex = new THREE.CanvasTexture(pCanvas);
    pTex.colorSpace = THREE.SRGBColorSpace;
    const pScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.42), new THREE.MeshBasicMaterial({ map: pTex }));
    pScreen.position.set(-4.01, 1.36, 9.5);
    pScreen.rotation.y = Math.PI / 2;
    this.root.add(pScreen);
    this.sleepPanelCanvas = { canvas: pCanvas, tex: pTex };
    this._drawSleepPanel(this.state.ch3 || createChapter3State());

    this.interactables.push({
      id: 'sleepPanel',
      pos: new THREE.Vector3(-4.0, 1.32, 9.5),
      radius: 2.3,
      label: () => {
        const f = this.state.ch3?.sleepFactor ?? 1;
        return this.era === 'past'
          ? 'Zaman çarpanını değiştir (şu an ×' + f + ')'
          : 'Kırık zaman çarpanı paneli (1986’dan ayarlanır)';
      },
      action: (_s, game) => {
        if (this.era !== 'past') {
          this.audio.denied();
          game.say('Panelin tuşları erimiş. Uyku Odası’nın zaman çarpanı yalnızca 1986’da değiştirilebilir.', 4.5);
          return;
        }
        const cur = this.state.ch3?.sleepFactor ?? 1;
        const next = cur === 1 ? 2 : (cur === 2 ? 0.5 : 1);
        this.audio.breakerClack();
        game.patchCh3({ sleepFactor: next });
        game.say(
          next === 2 ? 'Uyku Odası zaman çarpanı ×2 (03:13). Camdan bak: 2026’daki donmuş an ileri kaydı!'
          : next === 0.5 ? 'Uyku Odası zaman çarpanı ×0,5 (03:09). Dikkat: kırık camlar havaya kalkabilir!'
          : 'Uyku Odası zaman çarpanı ×1 (03:11 — donmuş an).',
          4.5
        );
      },
    });

    // Gözlem holünde: İnterkom Konsolu (1986 -> 2026 ses kanalı)
    this.addBox(0.28, 0.36, 0.44, -4.2, 1.25, 11.2, this.mats.darkMetal);
    const micLed = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), this.mats.amberEmissive);
    micLed.position.set(-4.04, 1.36, 11.2);
    this.root.add(micLed);
    this.interactables.push({
      id: 'intercom',
      pos: new THREE.Vector3(-4.0, 1.25, 11.2),
      radius: 2.2,
      label: () => this.era === 'past' ? 'İnterkomdan 2026’ya ses ver' : 'İnterkom hoparlörünü dinle',
      action: (_s, game) => {
        if (this.era === 'past') {
          this.audio.radioStatic(0.45);
          const cnt = (this.state.ch3?.intercomCount || 0) + 1;
          game.patchCh3({ intercomCount: cnt });
          game.say('İnterkom cızırdadı… sesin kırk yıl ileriye, deney odalarına yankılandı.', 4);
        } else {
          this.audio.radioStatic(0.35);
          game.say('Hoparlörden gecikmeli bir nefes sesi… sanki kendi sesin 3 saniye önceden dönüyor.', 4.5);
        }
      },
    });

    // Uyku Odası içi: çelik deney yatağı + serum askısı
    // (22.12 Bölüm 3 kontrolü: dolu çelik blok + düz beyaz şilte yerine açık çerçeveli deney yatağı,
    // kumaş dokulu şilte, yastık ve kayış bağlar; çarpışma kutusu aynı)
    {
      const bx = -9.4, bz = 7.6;
      this.colliders.push({ minX: bx - 0.6, maxX: bx + 0.6, minZ: bz - 1.1, maxZ: bz + 1.1, disabled: false });
      this.addBox(1.2, 0.06, 2.2, bx, 0.69, bz, this.mats.steel);              // yatak tablası
      this.addBox(1.1, 0.04, 2.0, bx, 0.22, bz, this.mats.steel);              // alt raf
      for (const [lx, lz] of [[-0.55, -1.05], [0.55, -1.05], [-0.55, 1.05], [0.55, 1.05]]) {
        this.addBox(0.05, 0.69, 0.05, bx + lx, 0.345, bz + lz, this.mats.darkMetal);
      }
      this.addBox(1.2, 0.5, 0.05, bx, 0.97, bz - 1.08, this.mats.steel);       // başlık
      const fab = fabricTexture(this.era).map || fabricTexture(this.era);
      const sheet = new THREE.MeshStandardMaterial({ map: fab, color: past ? 0xd6dcd8 : 0x6a5e52, roughness: 0.95 });
      this.addBox(1.1, 0.14, 2.06, bx, 0.79, bz, sheet, { tileScale: 1.2 });
      this.addBox(0.6, 0.1, 0.34, bx, 0.91, bz - 0.8, sheet, { rx: -0.12, tileScale: 1.2 });  // yastık
      const strap = new THREE.MeshStandardMaterial({ color: past ? 0x3a2a1c : 0x1e1712, roughness: 0.7 });
      for (const sz of [-0.15, 0.55]) this.addBox(1.16, 0.02, 0.09, bx, 0.865, bz + sz, strap); // kayışlar
      if (!past) this.addBox(0.5, 0.004, 0.6, bx + 0.15, 0.862, bz + 0.2, new THREE.MeshStandardMaterial({ color: 0x2a1410, roughness: 0.4, transparent: true, opacity: 0.75 })); // eski leke
    }
    // Köşe masası (saklanma noktası: -10.8, 5.6)
    this.addBox(1.6, 0.08, 0.9, -10.8, 0.88, 5.5, this.mats.steel);
    this.addBox(0.08, 0.88, 0.08, -11.5, 0.44, 5.1, this.mats.darkMetal);
    this.addBox(0.08, 0.88, 0.08, -10.1, 0.44, 5.1, this.mats.darkMetal);

    // 2026 Donmuş An görselleri (havada asılı damlalar, 45° yarım düşmüş sandalye, donmuş kıvılcımlar)
    if (!past) {
      // Yarım düşmüş sandalye (45° havada donmuş)
      const chair = new THREE.Group();
      chair.position.set(-6.4, 0.65, 8.2);
      chair.rotation.set(0.72, 0.4, -0.55);
      chair.add(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.48), this.mats.steel));
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.55, 0.05), this.mats.steel);
      back.position.set(0, 0.28, -0.22);
      chair.add(back);
      this.root.add(chair);

      // Havada asılı su/serum damlaları
      const drops = [];
      // Claude Duet (22.12 Bölüm 3 kontrolü): düz mavi lekeler gibi görünüyordu; artık camsı su damlası,
      // oyuncu içinden geçerken yüzüne yapışmasın diye yakında küçülüp kayboluyor.
      const dropMat = new THREE.MeshStandardMaterial({
        color: 0xcff2ff, emissive: 0x0e3a4a, emissiveIntensity: 0.55,
        roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.4, depthWrite: false,
      });
      const dropGeo = new THREE.SphereGeometry(1, 16, 12);
      for (let i = 0; i < 22; i++) {
        const drop = new THREE.Mesh(dropGeo, dropMat);
        const r = 0.022 + (i % 3) * 0.01;
        drop.scale.set(r, r * 1.25, r); // hafif gözyaşı biçimi
        drop.userData.r = r;
        const bx = -10.8 + (i * 1.37 % 5.6);
        const by = 0.7 + (i * 0.61 % 1.9);
        const bz = 6.2 + (i * 1.91 % 6.8);
        drop.position.set(bx, by, bz);
        this.root.add(drop);
        drops.push({ mesh: drop, by, ph: i * 0.7 });
      }
      this.anim.push((t, pp) => {
        for (const d of drops) {
          d.mesh.position.y = d.by + Math.sin(t * 1.4 + d.ph) * 0.035;
          let k = 1;
          if (pp) {
            const dd = Math.hypot(d.mesh.position.x - pp.x, d.mesh.position.y - (pp.y ?? 1.66), d.mesh.position.z - pp.z);
            k = THREE.MathUtils.smoothstep(dd, 0.35, 1.0);
          }
          const r = d.mesh.userData.r * Math.max(0.001, k);
          d.mesh.scale.set(r, r * 1.25, r);
          d.mesh.visible = k > 0.01;
        }
      });

      // --- Donmuş Bariyerler (z = 10.6, x: -11.8..-4.7) ---
      // 1) sleepFactor === 1 (03:11): Havada asılı serum şişeleri + devrilmiş askı + zaman perdesi
      this.sleepBarrier1 = { minX: -11.8, maxX: -4.7, minZ: 10.25, maxZ: 10.95, disabled: false, tag: 'sleepBarrier1' };
      this.colliders.push(this.sleepBarrier1);
      const vis1 = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10), this.mats.frozenGlow);
        bottle.position.set(-11.1 + i * 1.0, 1.15 + (i % 3) * 0.35, 10.6);
        bottle.rotation.set(0.5 + i * 0.3, 0, 0.8 - i * 0.2);
        vis1.add(bottle);
      }
      const veil1 = new THREE.Mesh(
        new THREE.BoxGeometry(7.0, 2.2, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x55b8dd, emissive: 0x1a6688, emissiveIntensity: 0.55, transparent: true, opacity: 0.26 })
      );
      veil1.position.set(-8.25, 1.2, 10.6);
      vis1.add(veil1);
      this.root.add(vis1);
      this.sleepVisual1 = vis1;

      // 2) sleepFactor === 0.5 (03:09): Yerdeki kırık camlar havaya kalkıp jilet duvarı olur
      this.sleepBarrierHalf = { minX: -11.8, maxX: -4.7, minZ: 10.25, maxZ: 10.95, disabled: true, tag: 'sleepBarrierHalf' };
      this.colliders.push(this.sleepBarrierHalf);
      const visHalf = new THREE.Group();
      for (let i = 0; i < 16; i++) {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.72, 4), this.mats.shardMat);
        shard.position.set(-11.4 + i * 0.44, 0.7 + (i % 4) * 0.42, 10.6 + ((i % 2) - 0.5) * 0.22);
        shard.rotation.set((i % 3) * 0.25, i * 0.5, (i % 2 ? 0.3 : -0.3));
        visHalf.add(shard);
      }
      visHalf.visible = false;
      this.root.add(visHalf);
      this.sleepVisualHalf = visHalf;

      // 3) sleepFactor === 2 (03:13): Şişeler yere düşüp parçalanmış — yol AÇIK!
      const vis2 = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const broken = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.18), this.mats.shardMat);
        broken.position.set(-11.0 + i * 0.85, 0.02, 10.6 + ((i % 3) - 1) * 0.25);
        broken.rotation.y = i * 0.8;
        vis2.add(broken);
      }
      vis2.visible = false;
      this.root.add(vis2);
      this.sleepVisual2 = vis2;

      // Donmuş Figür (Orhan) — Claude’un "bakmayınca hareket eden" varlık kancası
      this.orhanMesh = this._buildFrozenOrhan();
      this.orhanMesh.position.set(-10.8, 0, 12.6);
      this.orhanMesh.rotation.y = 0.65;
      this.root.add(this.orhanMesh);
    }

    // Arka duvar: Uyku Odası Veri Rölesi (sleepRelay) — 2026 aktive eder
    this.addBox(0.75, 0.9, 0.24, -8.5, 1.35, 14.25, this.mats.darkMetal);
    this.sleepRelayLamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), this.mats.redEmissive.clone());
    this.sleepRelayLamp.position.set(-8.5, 1.62, 14.1);
    this.root.add(this.sleepRelayLamp);

    this.interactables.push({
      id: 'sleepRelay',
      pos: new THREE.Vector3(-8.5, 1.35, 14.1),
      radius: 2.3,
      label: () => this.state.ch3?.sleepPassed
        ? 'Uyku Odası mührü aktif'
        : (this.era === 'future' ? 'Uyku Odası zaman rölesini etkinleştir' : 'Uyku Odası rölesi (2026’da kilitli)'),
      action: (_s, game) => {
        if (this.state.ch3?.sleepPassed) { game.say('Uyku Odası mührü zaten rezonatöre bağlı.', 3); return; }
        if (this.era !== 'future') {
          this.audio.denied();
          game.say('1986’da bu röle zaten devrede. Kırığı açmak için 2026’daki donmuş rölenin etkinleştirilmesi gerek.', 4.5);
          return;
        }
        this.audio.breakerClack();
        game.patchCh3({ sleepPassed: true });
        game.triggerCh3Scare?.('ch3SleepRelay', 'shadow', 0.8);
        game.say('Uyku Odası rölesi kilitlendi! Köşedeki donmuş figür… az önce bir adım mı yaklaştı?!', 5);
      },
    });
  }

  _buildFrozenOrhan() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x6f8590,
      emissive: 0x162b34,
      emissiveIntensity: 0.45,
      roughness: 0.72,
      metalness: 0.15,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.95, 10), mat);
    torso.position.y = 1.12;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), mat);
    head.position.set(0, 1.74, 0.04);
    g.add(head);
    // Claude Duet (24.12, Yunus: "o karakter kendi yüzüyle ekrana saldırmalı"): Orhan'ın donmuş yüzü — buz tutmuş
    // deri, kapkara göz çukurları, çığlıkta donmuş ağız, çatlaklar. Yakalayınca bu yüz kameranın dibine gelir.
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = cv.height = 512;
      const c = cv.getContext('2d');
      if (c) {
        const R = (a, b) => a + Math.random() * (b - a);
        let gr = c.createRadialGradient(256, 230, 40, 256, 256, 300);
        gr.addColorStop(0, '#c9d6dc'); gr.addColorStop(0.55, '#8ea3ad'); gr.addColorStop(1, '#3d4f58');
        c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
        // elmacık ve şakak gölgeleri
        for (const [x, y, r, a] of [[150, 300, 90, 0.35], [362, 300, 90, 0.35], [256, 470, 160, 0.45], [70, 200, 90, 0.4], [442, 200, 90, 0.4]]) {
          gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(20,32,40,${a})`); gr.addColorStop(1, 'rgba(20,32,40,0)'); c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
        }
        // göz çukurları: derin, kapkara; içinde soluk buz parıltısı
        for (const x of [182, 330]) {
          gr = c.createRadialGradient(x, 228, 8, x, 228, 70); gr.addColorStop(0, '#000'); gr.addColorStop(0.55, 'rgba(0,0,0,0.92)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = gr; c.beginPath(); c.ellipse(x, 228, 70, 56, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(210,235,245,0.85)'; c.beginPath(); c.arc(x + R(-4, 4), 232, 5, 0, Math.PI * 2); c.fill();
        }
        // burun gölgesi
        for (const sx of [-1, 1]) { const ng = c.createLinearGradient(256, 0, 256 + sx * 26, 0); ng.addColorStop(0, 'rgba(15,25,32,0)'); ng.addColorStop(1, 'rgba(15,25,32,0.4)'); c.fillStyle = ng; c.beginPath(); c.moveTo(256, 255); c.lineTo(256 + sx * 22, 325); c.lineTo(256, 338); c.closePath(); c.fill(); }
        c.fillStyle = 'rgba(0,0,0,0.8)'; c.beginPath(); c.ellipse(240, 334, 9, 6, 0.3, 0, Math.PI * 2); c.ellipse(272, 334, 9, 6, -0.3, 0, Math.PI * 2); c.fill();
        // çığlıkta donmuş ağız
        gr = c.createRadialGradient(256, 405, 10, 256, 405, 95); gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#050606'); gr.addColorStop(1, 'rgba(10,16,20,0)');
        c.fillStyle = gr; c.beginPath(); c.ellipse(256, 405, 62, 78, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(200,215,220,0.8)';
        for (let k = 0; k < 7; k++) { const x = 214 + k * 12; c.beginPath(); c.moveTo(x, 336); c.lineTo(x + 6, 336); c.lineTo(x + 3, 336 + R(10, 20)); c.fill(); }
        // buz sarkıtları ağzın kenarından
        for (let k = 0; k < 5; k++) { const x = R(210, 300); c.beginPath(); c.moveTo(x - 3, 470); c.lineTo(x + 3, 470); c.lineTo(x, 470 + R(20, 40)); c.fill(); }
        // çatlaklar ve kırağı
        c.strokeStyle = 'rgba(20,30,36,0.7)'; c.lineWidth = 1.6;
        for (let k = 0; k < 14; k++) { let x = R(60, 450), y = R(60, 460); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += R(-26, 26); y += R(-26, 26); c.lineTo(x, y); } c.stroke(); }
        for (let k = 0; k < 1400; k++) { c.fillStyle = `rgba(235,245,250,${R(0.05, 0.4)})`; c.fillRect(R(0, 512), R(0, 512), R(1, 3), R(1, 3)); }
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
        const fmat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.05, emissive: 0x0d1a20, emissiveIntensity: 0.4 });
        // başın önünü saran yüz kabuğu (+z'ye bakar)
        const face = new THREE.Mesh(new THREE.SphereGeometry(0.153, 24, 18, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.12, Math.PI * 0.72), fmat);
        // phi 0,2π–0,8π aralığı zaten +z'ye bakar
        face.position.copy(head.position);
        g.add(face);
        g.userData.face = face;
      }
    }
    for (const sx of [-0.11, 0.11]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.82, 8), mat);
      leg.position.set(sx, 0.41, 0);
      g.add(leg);
    }
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.72, 8), mat);
    armL.position.set(-0.26, 1.28, 0.14);
    armL.rotation.set(-0.6, 0, 0.15);
    g.add(armL);
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.72, 8), mat);
    armR.position.set(0.26, 1.24, 0.22);
    armR.rotation.set(-0.95, 0, -0.15);
    g.add(armR);
    return g;
  }

  _drawSleepPanel(c3) {
    if (!this.sleepPanelCanvas) return;
    const { canvas, tex } = this.sleepPanelCanvas;
    const ctx = canvas.getContext('2d');
    const f = c3.sleepFactor ?? 1;
    ctx.fillStyle = '#06141a';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = f === 2 ? '#33ff88' : (f === 0.5 ? '#ff5544' : '#44aacc');
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 152);
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#9bd4e6';
    ctx.textAlign = 'center';
    ctx.fillText('UYKU ODASI · ÇARPAN', 128, 34);
    ctx.font = 'bold 54px monospace';
    ctx.fillStyle = f === 2 ? '#44ff88' : (f === 0.5 ? '#ff6655' : '#f2c85b');
    ctx.fillText('×' + f, 128, 102);
    ctx.font = '15px monospace';
    ctx.fillStyle = '#b4c8d0';
    ctx.fillText(f === 2 ? '03:13 · ŞİŞE DÜŞTÜ (AÇIK)' : (f === 0.5 ? '03:09 · CAM DUVARI' : '03:11 · DONMUŞ AN'), 128, 140);
    tex.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // Oda 3B: Ses Odası (Yansımasız Oda + Ton Jeneratörü + Akustik Mühür)
  // -------------------------------------------------------------------------
  _buildSoundRoom(past, H) {
    this.addFluorescent(-8.2, -0.5, H, { intensity: past ? 3.6 : 1.1, color: past ? 0xffeacc : 0x5c7c85, flicker: 'hard' });

    // Akustik yalıtım takozları (batı ve kuzey duvarında)
    for (let z = -4.5; z <= 3.5; z += 1.0) {
      this.addBox(0.22, 2.4, 0.72, -11.78, 1.4, z, this.mats.acoustic, { tile: false });
    }
    // Saklanma bölmesi (-10.8, -4.2)
    this.addBox(1.5, 1.5, 0.14, -10.8, 0.75, -3.4, this.mats.acoustic, { collide: true });

    // Ortada hoparlör kulesi
    this.addBox(0.7, 1.75, 0.7, -8.2, 0.875, 0.0, this.mats.darkMetal, { collide: true });
    this.toneLight = new THREE.PointLight(0xffaa22, 0, 8, 1.8);
    this.toneLight.position.set(-8.2, 1.95, 0.0);
    this.root.add(this.toneLight);

    // Ton aktifken yayılan ses halkaları
    this.toneRings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.56, 24),
        new THREE.MeshBasicMaterial({ color: 0xffbb44, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(-8.2, 1.1 + i * 0.25, 0.0);
      ring.visible = false;
      this.root.add(ring);
      this.toneRings.push(ring);
    }

    // Gözlem holü tarafında: Ton Jeneratörü (1986 kontrol eder)
    this.addBox(0.32, 0.62, 0.72, -4.18, 1.32, 0.0, this.mats.darkMetal);
    this.toneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34), this.mats.redEmissive.clone());
    this.toneScreen.position.set(-4.01, 1.36, 0.0);
    this.toneScreen.rotation.y = Math.PI / 2;
    this.root.add(this.toneScreen);

    this.interactables.push({
      id: 'toneGen',
      pos: new THREE.Vector3(-4.0, 1.32, 0.0),
      radius: 2.3,
      label: () => {
        const on = !!this.state.ch3?.toneOn;
        return this.era === 'past'
          ? (on ? 'Ton jeneratörünü KAPAT (sızıntı riski!)' : 'Ton jeneratörünü AÇ (2026’ya ses ver)')
          : (on ? 'Hoparlörlerden yüksek ton yankılanıyor…' : 'Ton jeneratörü kapalı (1986’dan açılır)');
      },
      action: (_s, game) => {
        if (this.era !== 'past') {
          this.audio.denied();
          game.say('Ton jeneratörü 2026’da parçalanmış. Sesi yalnızca 1986 açıp kapatabilir.', 4);
          return;
        }
        const next = !this.state.ch3?.toneOn;
        this.audio.breakerClack();
        game.patchCh3({ toneOn: next });
        game.say(next
          ? 'Ton jeneratörü AÇIK! 440 Hz yankı 2026’daki Ses Odası’na ulaşıyor — çok uzun açık bırakma!'
          : 'Ton jeneratörü kapatıldı. Sessizlik geri döndü.', 4.5);
      },
    });

    // Ses Odası içi: Akustik Mühür / Ses Rölesi (2026, ton açıkken aktive eder)
    this.addBox(0.24, 0.85, 0.72, -11.72, 1.32, 2.2, this.mats.darkMetal);
    this.soundRelayLamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), this.mats.redEmissive.clone());
    this.soundRelayLamp.position.set(-11.55, 1.58, 2.2);
    this.root.add(this.soundRelayLamp);

    this.interactables.push({
      id: 'soundRelay',
      pos: new THREE.Vector3(-11.5, 1.32, 2.2),
      radius: 2.3,
      label: () => this.state.ch3?.soundPassed
        ? 'Ses Odası akustik mührü aktif'
        : (this.era === 'future' ? 'Akustik mührü kilitle (ton gerekir)' : 'Akustik mühür (2026’da kilitlenir)'),
      action: (_s, game) => {
        if (this.state.ch3?.soundPassed) { game.say('Ses Odası mührü zaten rezonatöre bağlı.', 3); return; }
        if (this.era !== 'future') {
          this.audio.denied();
          game.say('Bu akustik sensör 2026’daki yankıyı bekliyor.', 4);
          return;
        }
        if (!this.state.ch3?.toneOn) {
          this.audio.denied();
          game.say('Sensör sessiz! 1986’nın Gözlem Holü’ndeki ton jeneratörünü açması gerekiyor.', 4.5);
          return;
        }
        this.audio.breakerClack();
        game.patchCh3({ soundPassed: true });
        game.say('Akustik mühür rezonansa girdi! 1986 tonu kapatabilir.', 4.5);
      },
    });
  }

  // -------------------------------------------------------------------------
  // Oda 3C: Işık Odası / Soğuk Morg Eki (Zifiri Karanlık + Halojen Yemi)
  // -------------------------------------------------------------------------
  _buildLightRoom(past, H) {
    // 1986’da soğuk klinik ışık; 2026’da ZİFİRİ KARANLIK (yalnızca lightOn açılınca halojenler yanar!)
    if (past) {
      this.addFluorescent(8.2, 8.8, H, { intensity: 4.5, color: 0xe6f8ff });
      this.addFluorescent(8.2, 2.5, H, { intensity: 4.5, color: 0xe6f8ff });
    } else {
      for (const lz of [8.8, 2.5]) {
        const l = new THREE.PointLight(0xfff4d6, 0, 14, 1.4);
        l.position.set(8.2, H - 0.3, lz);
        this.root.add(l);
        this.lightRoomLamps.push(l);
      }
    }

    // Morg / deney masaları (iki yanından geniş geçiş var: x: 5.0..7.2 ve x: 9.6..11.5)
    for (const tz of [8.2, 3.6]) {
      this.addBox(1.4, 0.85, 2.2, 8.4, 0.425, tz, this.mats.steel, { collide: true });
      if (!past) {
        const stain = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), this.mats.blood);
        stain.rotation.x = -Math.PI / 2;
        stain.position.set(8.4, 0.86, tz);
        this.root.add(stain);
      }
    }

    // Doğu duvarı soğuk morg dolapları (çekmeceler)
    for (const mz of [10.4, 8.6, 3.4, 1.6]) {
      this.addBox(0.5, 2.2, 1.3, 11.65, 1.1, mz, this.mats.metal, { collide: true });
    }

    // Gözlem holü tarafında: Işık Odası Halojen Şalteri (yalnızca 1986)
    this.addBox(0.32, 0.62, 0.56, 4.18, 1.35, 6.2, this.mats.darkMetal);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), this.mats.amberEmissive);
    arm.position.set(3.98, 1.38, 6.2);
    this.root.add(arm);
    this.lightSwitchArm = arm;

    this.interactables.push({
      id: 'lightSwitch',
      pos: new THREE.Vector3(4.0, 1.35, 6.2),
      radius: 2.3,
      label: () => {
        const on = !!this.state.ch3?.lightOn;
        return this.era === 'past'
          ? (on ? 'Işık Odası halojenini KAPAT' : 'Işık Odası halojenini AÇ (2026’yı aydınlat)')
          : 'Şalter paslanmış (yalnızca 1986 açabilir)';
      },
      action: (_s, game) => {
        if (this.era !== 'past') {
          this.audio.denied();
          game.say('Şalter kutusu küle dönmüş. Işık Odası’nı yalnızca 1986 aydınlatabilir.', 4);
          return;
        }
        const next = !this.state.ch3?.lightOn;
        this.audio.breakerClack();
        game.patchCh3({ lightOn: next });
        game.say(next
          ? 'Halojenler yandı! 2026’daki Işık Odası aydınlandı — ama ışık Nöbetçi’yi de çeker!'
          : 'Işık Odası tekrar zifiri karanlığa gömüldü.', 4.5);
      },
    });

    // Işık Odası içi: Optik Kilit (2026, halojen açıkken aktive eder)
    this.addBox(0.24, 0.85, 0.72, 11.72, 1.32, 6.0, this.mats.darkMetal);
    this.lightRelayLamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), this.mats.redEmissive.clone());
    this.lightRelayLamp.position.set(11.55, 1.58, 6.0);
    this.root.add(this.lightRelayLamp);

    this.interactables.push({
      id: 'lightRelay',
      pos: new THREE.Vector3(11.5, 1.32, 6.0),
      radius: 2.3,
      label: () => this.state.ch3?.lightPassed
        ? 'Işık Odası optik kilidi aktif'
        : (this.era === 'future' ? 'Optik kilidi etkinleştir (ışık gerekir)' : 'Optik kilit (2026’da açılır)'),
      action: (_s, game) => {
        if (this.state.ch3?.lightPassed) { game.say('Işık Odası kilidi zaten rezonatöre bağlı.', 3); return; }
        if (this.era !== 'future') {
          this.audio.denied();
          game.say('Optik sensör 2026 tarafındaki kırık mührünü bekliyor.', 4);
          return;
        }
        if (!this.state.ch3?.lightOn) {
          this.audio.denied();
          game.say('Oda zifiri karanlık! Sensör için 1986’nın halojen şalterini açması gerekiyor.', 4.5);
          return;
        }
        this.audio.breakerClack();
        game.patchCh3({ lightPassed: true });
        game.triggerCh3Scare?.('ch3LightRelay', 'flicker', 0.9);
        game.say('Optik kilit açıldı! Üç deney odasının mühürleri Rezonatör Kontrol Odası’na akıyor.', 4.5);
      },
    });
  }

  // -------------------------------------------------------------------------
  // Rezonatör Kontrol Odası (3 Kol + İletişim Testi + Zırhlı Kapı)
  // -------------------------------------------------------------------------
  _buildResonatorRoom(past, H) {
    this.addFluorescent(0, -10.2, H, { intensity: past ? 5.0 : 1.9, color: past ? 0xd8f0ff : 0x7aa4b0 });
    this.addEmergencyLight(-6.8, 2.9, -14.2, 0xff2211, 2.5);
    this.addEmergencyLight(6.8, 2.9, -14.2, 0xff2211, 2.5);

    // İkinci duvar saati (Rezonatör kapısı üstünde)
    this.addWallClock(0, 2.98, -14.3, 0);

    // Merkezi Rezonatör Konsolu (x: -3.2..3.2, z: -10.9..-10.1)
    this.addBox(6.2, 1.08, 0.85, 0, 0.54, -10.5, this.mats.darkMetal, { collide: true });

    // 3 Mühür Durum Lambası (UYKU / SES / IŞIK)
    const sealNames = ['sleepPassed', 'soundPassed', 'lightPassed'];
    sealNames.forEach((key, idx) => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), this.mats.redEmissive.clone());
      lamp.position.set(-1.6 + idx * 1.6, 1.2, -10.15);
      this.root.add(lamp);
      this.sealLamps[key] = lamp;
    });

    // 3 Büyük Rezonatör Kolu (x = -2.2, 0, +2.2)
    this.resLevers = [];
    for (let i = 0; i < 3; i++) {
      const lx = (i - 1) * 2.2;
      const base = this.addBox(0.42, 0.42, 0.32, lx, 1.28, -10.5, this.mats.metal);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.65, 0.09), this.mats.amberEmissive.clone());
      arm.position.set(lx, 1.48, -10.42);
      this.root.add(arm);

      // Kol etiketi (1986’da 1-2-3; 2026’da paslı ters etiketler)
      this.addSign(lx, 1.12, -10.05, 0, 0.55, 0.28, 'KOL ' + (i + 1), past ? '1986' : 'TERS?', {
        bg: past ? '#122228' : '#261515', fg: past ? '#f2c85b' : '#e06655',
      });

      this.resLevers.push({ arm, base });
      this.interactables.push({
        id: 'resLever_' + i,
        pos: new THREE.Vector3(lx, 1.35, -10.1),
        radius: 2.2,
        label: () => 'Rezonatör Kolu ' + (i + 1) + '’i çek',
        action: (_s, game) => this._pullResonatorLever(i, game),
      });
    }

    // Batı duvarında büyük Rezonatör Sıra & Durum Paneli
    this.addBox(0.24, 1.45, 2.2, -7.26, 1.65, -10.5, this.mats.darkMetal);
    const rCanvas = document.createElement('canvas');
    rCanvas.width = 384; rCanvas.height = 256;
    const rTex = new THREE.CanvasTexture(rCanvas);
    rTex.colorSpace = THREE.SRGBColorSpace;
    const rScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.28), new THREE.MeshBasicMaterial({ map: rTex }));
    rScreen.position.set(-7.12, 1.65, -10.5);
    rScreen.rotation.y = Math.PI / 2;
    this.root.add(rScreen);
    this.resonatorPanelCanvas = { canvas: rCanvas, tex: rTex };

    // Rezonatör Zırhlı Kapısı (z = -14.5, x: -1.6..1.6)
    const left = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.6, 0.28), this.mats.metal);
    left.position.set(-0.81, 1.3, -14.5);
    const right = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.6, 0.28), this.mats.metal);
    right.position.set(0.81, 1.3, -14.5);
    this.root.add(left);
    this.root.add(right);
    const col = { minX: -1.65, maxX: 1.65, minZ: -14.72, maxZ: -14.28, disabled: false, tag: 'resonatorDoor' };
    this.colliders.push(col);
    this.doors.resonator = { id: 'resonator', left, right, slide: 0, locked: true, collider: col };
  }

  _pullResonatorLever(idx, game) {
    const c3 = this.state.ch3 || createChapter3State();
    if (c3.resonatorDone) { game.say('Rezonatör zaten kilitlendi, kapı açık!', 3); return; }
    if (!allSealsPassed(c3)) {
      this.audio.denied();
      game.say('Önce üç deney odasının (Uyku, Ses, Işık) mühürleri etkinleştirilmeli!', 4.5);
      return;
    }
    const order = c3.resonatorOrder || [2, 0, 1];
    const eraKey = this.era;
    const cur = Array.isArray(c3.resonatorInput?.[eraKey]) ? [...c3.resonatorInput[eraKey]] : [];
    if (orderMatches(cur, order)) {
      game.say('Senin zamanındaki rezonatör sırası tamam. Diğer zamanın da aynı sırayı çekmesi gerek!', 4);
      return;
    }
    const expected = order[cur.length];
    if (idx === expected) {
      cur.push(idx);
      this.audio.breakerClack();
      const nextInput = { ...c3.resonatorInput, [eraKey]: cur };
      const otherKey = eraKey === 'past' ? 'future' : 'past';
      const bothDone = orderMatches(cur, order) && orderMatches(nextInput[otherKey], order);
      game.patchCh3({ resonatorInput: nextInput, resonatorDone: bothDone });
      if (bothDone) {
        game.say('İKİ ZAMAN AYNI SIRADA REZONANSA GİRDİ! Çekirdek Ön Odası açılıyor!', 5.5);
      } else if (orderMatches(cur, order)) {
        game.say('Sıra tamam (' + cur.map((n) => n + 1).join('→') + ')! Şimdi diğer zamanın da aynı sırayı girmesi gerek.', 5);
      } else {
        game.say('Kol ' + (idx + 1) + ' kilitlendi (' + cur.length + '/3).', 2.5);
      }
    } else {
      this.audio.denied();
      const nextInput = { ...c3.resonatorInput, [eraKey]: [] };
      game.patchCh3({ resonatorInput: nextInput });
      game.say('Kıvılcım! Yanlış kol — sıra sıfırlandı. 1986’daki panelden doğru sırayı oku!', 4.5);
    }
  }

  _drawResonatorPanel(c3) {
    if (!this.resonatorPanelCanvas) return;
    const { canvas, tex } = this.resonatorPanelCanvas;
    const ctx = canvas.getContext('2d');
    const past = this.era === 'past';
    const order = (c3.resonatorOrder || [2, 0, 1]).map((n) => n + 1);
    const revOrder = [...order].reverse();
    const ready = allSealsPassed(c3);

    ctx.fillStyle = '#071216';
    ctx.fillRect(0, 0, 384, 256);
    ctx.strokeStyle = c3.resonatorDone ? '#33ff88' : (ready ? '#f2c85b' : '#4a6670');
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 376, 248);

    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9ad8e8';
    ctx.fillText('REZONATÖR KONTROL PANELİ', 192, 34);

    // 3 mühür durumu
    ctx.font = 'bold 16px monospace';
    const seals = [
      ['UYKU', c3.sleepPassed, 74],
      ['SES', c3.soundPassed, 192],
      ['IŞIK', c3.lightPassed, 310],
    ];
    for (const [name, ok, sx] of seals) {
      ctx.fillStyle = ok ? '#33ff88' : '#ff5544';
      ctx.fillText((ok ? '✓ ' : '✗ ') + name, sx, 68);
    }

    // Sıra göstergesi (1986 doğru sıra, 2026 ters sıra + ipucu)
    ctx.font = 'bold 34px monospace';
    ctx.fillStyle = past ? '#f2c85b' : '#ff6655';
    ctx.fillText(past ? ('SIRA: ' + order.join(' → ')) : ('TERS: ' + revOrder.join(' → ')), 192, 134);

    ctx.font = '15px monospace';
    ctx.fillStyle = '#b4ccd4';
    ctx.fillText(
      past ? '2026’ya bu sırayı söyle — ikiniz de çekin' : '2026 etiketi TERS! 1986’nın sırasını çek',
      192, 172
    );

    const pLen = (c3.resonatorInput?.past || []).length;
    const fLen = (c3.resonatorInput?.future || []).length;
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = c3.resonatorDone ? '#44ff88' : '#d8e8ec';
    ctx.fillText(
      c3.resonatorDone ? '✓ REZONANS TAMAM — KAPI AÇIK' : ('1986: ' + pLen + '/3   ·   2026: ' + fLen + '/3'),
      192, 222
    );
    tex.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // Kırık Çekirdeğin Ön Odası (Bölüm 3 Çıkış & Bölüm 4/5 Kancası)
  // -------------------------------------------------------------------------
  _buildCoreAntechamber(past, H) {
    this.addEmergencyLight(0, 3.0, -18.2, past ? 0xffaa22 : 0x33ccff, 3.4);

    // Kırık Çekirdek Penceresi / B4 Kapısı
    const coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.09, 12, 32),
      past ? this.mats.amberEmissive : this.mats.cyanEmissive
    );
    coreRing.position.set(0, 1.75, -21.2);
    this.root.add(coreRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.06, 10, 28),
      this.mats.redEmissive
    );
    innerRing.position.set(0, 1.75, -21.15);
    this.root.add(innerRing);

    this.anim.push((t) => {
      coreRing.rotation.z = t * 0.45;
      innerRing.rotation.z = -t * 0.78;
    });

    this.addSign(0, 3.05, -21.3, 0, 2.8, 0.55, 'B4 · MÜHÜRLÜ KOĞUŞLAR', 'ZAMAN KIRIĞININ ÖN ODASI', {
      bg: '#140c10', fg: '#f2b866',
    });
  }

  _buildDustParticles(past) {
    const count = 160;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 23;
      pos[i * 3 + 1] = 0.25 + Math.random() * 3.0;
      pos[i * 3 + 2] = -20 + Math.random() * 41;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: past ? 0xcce4ee : 0x77c8e0,
      size: past ? 0.032 : 0.044,
      transparent: true,
      opacity: past ? 0.35 : 0.5,
    });
    this.dust = new THREE.Points(geo, mat);
    this.root.add(this.dust);
  }

  createEcho() {
    if (this.echo) return this.echo;
    const g = new THREE.Group();
    this.echoMat = new THREE.MeshBasicMaterial({ color: 0x77ddff, transparent: true, opacity: 0.22 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.35, 10), this.echoMat);
    body.position.y = 0.85;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), this.echoMat);
    head.position.y = 1.66;
    g.add(body, head);
    g.visible = false;
    this.root.add(g);
    this.echo = g;
    return g;
  }

  // -------------------------------------------------------------------------
  // Durum Uygulama
  // -------------------------------------------------------------------------
  applyState(state) {
    this.state = state;
    const c3 = state.ch3 || createChapter3State();
    const past = this.era === 'past';

    // 1) Uyku Odası: zaman çarpanı bariyerleri
    this._drawSleepPanel(c3);
    if (!past) {
      const f = c3.sleepFactor ?? 1;
      if (this.sleepBarrier1) this.sleepBarrier1.disabled = (f !== 1);
      if (this.sleepVisual1) this.sleepVisual1.visible = (f === 1);
      if (this.sleepBarrierHalf) this.sleepBarrierHalf.disabled = (f !== 0.5);
      if (this.sleepVisualHalf) this.sleepVisualHalf.visible = (f === 0.5);
      if (this.sleepVisual2) this.sleepVisual2.visible = (f === 2);
    }
    if (this.sleepRelayLamp) {
      this.sleepRelayLamp.material.emissive.setHex(c3.sleepPassed ? 0x22ff66 : 0xff2211);
    }

    // 2) Ses Odası: ton jeneratörü
    const toneOn = !!c3.toneOn;
    if (this.toneLight) this.toneLight.intensity = toneOn ? 3.5 : 0;
    if (this.toneScreen) this.toneScreen.material.emissive.setHex(toneOn ? 0x22ff66 : 0xff2211);
    for (const r of this.toneRings) r.visible = toneOn;
    if (this.soundRelayLamp) {
      this.soundRelayLamp.material.emissive.setHex(c3.soundPassed ? 0x22ff66 : (toneOn ? 0xffaa22 : 0xff2211));
    }

    // 3) Işık Odası: halojen şalteri
    const lightOn = !!c3.lightOn;
    if (this.lightSwitchArm) this.lightSwitchArm.rotation.z = lightOn ? 0.55 : -0.55;
    for (const l of this.lightRoomLamps) l.intensity = lightOn ? 6.5 : 0;
    if (this.lightRelayLamp) {
      this.lightRelayLamp.material.emissive.setHex(c3.lightPassed ? 0x22ff66 : (lightOn ? 0xffcc44 : 0xff2211));
    }

    // 4) Rezonatör odası: mühür lambaları, kollar, panel, kapı
    for (const [k, lamp] of Object.entries(this.sealLamps)) {
      lamp.material.emissive.setHex(c3[k] ? 0x22ff66 : 0xff2211);
    }
    const myInput = c3.resonatorInput?.[this.era] || [];
    this.resLevers.forEach((lv, i) => {
      const pulled = myInput.includes(i) || c3.resonatorDone;
      lv.arm.rotation.x = pulled ? 0.65 : -0.45;
      lv.arm.material.emissive.setHex(c3.resonatorDone ? 0x22ff66 : (pulled ? 0x33ddff : 0xffaa22));
    });
    if (this.doors.resonator) this.doors.resonator.locked = !c3.resonatorDone;
    this._drawResonatorPanel(c3);
  }

  toggleDoor(id) {
    const d = this.doors[id];
    if (!d || id === 'resonator') return false;
    if (d.locked) return false;
    d.open = !d.open;
    d.target = d.open ? d.openAngle : 0;
    d.collider.disabled = d.open;
    this.audio.creak(0.42);
    return true;
  }

  inWater() { return false; }

  // -------------------------------------------------------------------------
  // Güncelleme
  // -------------------------------------------------------------------------
  update(dt, t, playerPos) {
    const c3 = this.state.ch3 || {};

    // Kapılar
    for (const d of Object.values(this.doors)) {
      if (d.id === 'resonator') {
        const target = c3.resonatorDone ? 1 : 0;
        if (Math.abs(d.slide - target) > 0.001) {
          d.slide += Math.sign(target - d.slide) * dt * 0.35;
          d.slide = THREE.MathUtils.clamp(d.slide, 0, 1);
          d.left.position.x = -0.81 - d.slide * 1.48;
          d.right.position.x = 0.81 + d.slide * 1.48;
        }
        d.collider.disabled = d.slide > 0.6;
        continue;
      }
      d.angle += (d.target - d.angle) * Math.min(1, dt * 4.5);
      d.pivot.rotation.y = d.baseRotY + d.angle;
      d.collider.disabled = d.open || Math.abs(d.angle) > 0.6;
    }

    // Ses Odası ton halkaları animasyonu
    if (c3.toneOn && this.toneRings.length) {
      this.toneRings.forEach((ring, i) => {
        const p = ((t * 1.3 + i * 0.33) % 1);
        const sc = 0.6 + p * 3.8;
        ring.scale.set(sc, sc, 1);
        ring.material.opacity = (1 - p) * 0.55;
      });
    }

    // Işıklar & kararma & 03:13 alarmı
    const blackout = this.blackout > 0;
    if (blackout) this.blackout -= dt;
    for (const f of this.flickerLights) {
      let k = 1;
      if (f.flicker === 'hard' || this.alarmMode) {
        const n = Math.sin(t * 27 + f.phase) * Math.sin(t * 6.8 + f.phase * 2);
        k = n > 0.52 ? 0.14 : (Math.random() < 0.03 ? 0.25 : 1);
      } else {
        k = 0.92 + Math.sin(t * 2.1 + f.phase) * 0.06;
      }
      if (blackout) k *= Math.random() < 0.5 ? 0 : 0.08;
      f.light.intensity = f.base * k;
      f.tube.material.emissiveIntensity = 1.2 * k;
    }
    const alarmSpeed = this.alarmMode ? 7.5 : 1.9;
    for (const e of this.emergencyLights) {
      let k = 0.4 + 0.6 * Math.max(0, Math.sin(t * alarmSpeed + e.phase));
      if (blackout) k *= 0.1;
      e.light.intensity = e.base * (this.alarmMode ? 1.7 : 1.0) * k;
    }

    for (const fn of this.anim) fn(t, playerPos);
    if (this.dust) this.dust.rotation.y += dt * (this.era === 'past' ? 0.008 : 0.0015);
    if (this.echo && this.echo.visible) this.echoMat.opacity = 0.16 + Math.sin(t * 5) * 0.06;
  }

  spawnPoint() {
    return { x: 0, z: 20.0, yaw: 0 };
  }
}
