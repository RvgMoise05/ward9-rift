// ============================================================================
// src/world/chapter1.js — BÖLÜM 1: Kabul & Karantina Koridoru
// Aynı koğuşun iki zamanı: 1986 (Geçmiş) ve 2026 (Gelecek).
//
// Yerleşim (üstten görünüş, +z güney / giriş tarafı):
//
//        x=-9        -3            3          9
//   z=-11 ┌──────────┬────────────┬──────────┐
//         │          │  ÇIKIŞ    │          │      Çıkış holü (karantina kapısının arkası)
//   z=-1  ├──────────┤  HOLÜ     ├──────────┤
//         │ JENERATÖR│═══════════│  HASTA   │      ═══ Karantina Blast Kapısı (z=-1)
//         │  ODASI   │ KARANTİNA │  ODASI   │
//         │ (şalter) │ KORİDORU  │   104    │
//   z=9   ├──────────┼───────────┼──────────┤
//         │          │           │          │
//         │          │   KABUL   │          │      Kabul Salonu (başlangıç)
//         │          │  SALONU   │          │
//   z=21  └──────────┴───────────┴──────────┘
//
// Bulmaca zinciri (zamanlar arası):
//   1) 2026 oyuncusu 104'teki kanlı duvarda 4 haneli kodu bulur ve telsizle 1986'ya söyler.
//   2) 1986 oyuncusu koridordaki tuş takımına kodu girer -> jeneratör odası kilidi açılır.
//   3) 1986 oyuncusu ana şalteri kaldırır -> elektrik gelir, zaman kasası (dolap) açılır.
//   4) 1986 oyuncusu resepsiyondaki ANAHTAR KARTI alır, zaman kasasına bırakır.
//   5) 2026 oyuncusu 40 yıl sonra kasadan paslı kartı alır, okuyucuya okutur -> blast kapı açılır.
//   6) İki oyuncu da çıkış holüne ulaşınca bölüm tamamlanır.
// ============================================================================
import * as THREE from 'three';
import { buildLore } from './lore.js';
import {
  concreteTexture, floorTileTexture, ceilingTexture, rustedMetalTexture, woodTexture,
  fabricTexture, bloodDecalTexture, moldDecalTexture, writingDecalTexture, signTexture, paperTexture,
  puddleTexture, handprintDecalTexture, corkboardTexture,
} from '../engine/textures.js';

export const SECURITY_CODE = '0917';
export const WALL_H = 3.4;

export function createGameState() {
  return {
    generatorUnlocked: false, // tuş takımı doğru girildi (1986)
    powerOn: false,           // ana şalter kaldırıldı (1986)
    cardPlaced: false,        // kart zaman kasasına bırakıldı (1986)
    cardTaken: false,         // paslı kart 2026'da alındı
    blastOpen: false,         // karantina kapısı açıldı (2026)
    escaped: { past: false, future: false },
    keypadFails: 0,
    // Claude Duet eklemeleri (21.12): Bölüm 1'i uzatan zamanlar arası adımlar
    wedgeTaken: false,        // 1986: resepsiyon çekmecesinden kapı takozu alındı
    door104Propped: false,    // 1986: 104'ün kapısı takozla açık sabitlendi -> 2026'da kapı açık kalmış
    levers: [0, 0, 0, 0],     // 1986: sigorta kolları (0 aşağı, 1 yukarı). Yalnızca 1986 yazar.
    leverTarget: randomLeverTarget(), // doğru sıra; kurucunun değeri karşılamada (welcome) gider
    rustRead: false,          // 2026: panodaki pas izleri okundu
  };
}

function randomLeverTarget() {
  const t = [0, 1, 2, 3].map(() => (Math.random() < 0.5 ? 1 : 0));
  if (t.every((v) => v === 0)) t[2] = 1;
  return t;
}

export function leversCorrect(s) {
  return Array.isArray(s.levers) && Array.isArray(s.leverTarget) && s.levers.every((v, i) => v === s.leverTarget[i]);
}

// ---------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------
// Kutu yüzeylerinin UV'lerini dünya boyutuna göre ölçekle: dokular her yüzeyde aynı yoğunlukta görünür,
// büyük duvarlarda gerilmez. (BoxGeometry yüz sırası: +x, -x, +y, -y, +z, -z; her yüz 4 köşe)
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

export class Chapter1 {
  constructor(scene, audio) {
    this.scene = scene;
    this.audio = audio;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.era = 'past';
    this.colliders = [];      // { minX, maxX, minZ, maxZ, doorId? }
    this.interactables = [];  // { id, mesh, radius, label(game), action(game), eras:[..] }
    this.flickerLights = [];
    this.emergencyLights = [];
    this.doors = {};          // id -> { mesh, collider, open, target, axis, ... }
    this.anim = [];           // zamanla güncellenen nesneler
    this.state = createGameState();
    this.blackout = 0;
    this.onEvent = null;      // (type, payload) -> main.js
    this._materials();
  }

  _materials() {
    this.mats = {};
    for (const era of ['past', 'future']) {
      this.mats[era] = {
        wall: stdMat(concreteTexture(era), { bumpScale: 0.8 }),
        floor: stdMat(floorTileTexture(era), { bumpScale: 0.5, roughness: era === 'past' ? 0.55 : 0.85 }),
        ceil: stdMat(ceilingTexture(era)),
        metal: stdMat(rustedMetalTexture(era), { roughness: 0.55, metalness: 0.65, bumpScale: 0.4 }),
        wood: stdMat(woodTexture(era), { roughness: 0.7 }),
        fabric: stdMat(fabricTexture(era), { roughness: 1 }),
      };
    }
    this.mats.dark = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.8 });
    this.mats.glass = new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.35 });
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
    this._buildReception(M);
    this._buildCorridor(M);
    this._buildGeneratorRoom(M);
    this._buildPatientRoom(M);
    this._buildExitHall(M);
    this._buildLights(era);
    this._buildAtmosphere(era);
    this._buildDecor();
    buildLore(this); // hikâye notları ve bant kayıtları (Claude Duet, src/world/lore.js)
    if (era === 'future') this._buildWatcher(); // uzakta duran, yaklaşınca kaybolan figür (Claude Duet)
    this.applyState(this.state);
    return this;
  }

  clear() {
    this.scene.remove(this.root);
    this.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.colliders = [];
    this.interactables = [];
    this.flickerLights = [];
    this.emergencyLights = [];
    this.doors = {};
    this.anim = [];
    this.watcher = null;
    this.rain = null;
    this.dust = null;
    this.card1986 = null; this.card2026 = null; this.breakerLever = null; this.lockerDoor = null;
    this.keypadScreen = null; this.readerLight = null; this.echo = null;
  }

  // Kutu ekle; collide=true ise çarpışma listesine girer
  box(w, h, d, mat, x, y, z, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (opts.uvScale !== false && mat && mat.map) scaleBoxUVs(geo, w, h, d, opts.uvScale ?? 0.5);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    m.castShadow = !!opts.shadow;
    m.receiveShadow = true;
    (opts.parent || this.root).add(m);
    if (opts.collide) {
      const hw = (opts.ry ? d : w) / 2, hd = (opts.ry ? w : d) / 2;
      this.colliders.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, doorId: opts.doorId });
    }
    return m;
  }

  // Duvar: eksen hizalı, çarpışmalı
  wall(x1, z1, x2, z2, mat, h = WALL_H) {
    const w = Math.abs(x2 - x1), d = Math.abs(z2 - z1);
    return this.box(Math.max(w, 0.01), h, Math.max(d, 0.01), mat, (x1 + x2) / 2, h / 2, (z1 + z2) / 2, { collide: true });
  }

  // Zemine/duvara yapıştırılmış şeffaf çıkartma
  decal(tex, w, h, x, y, z, ry = 0, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
      map: tex, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2,
      opacity: opts.opacity ?? 1,
    }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    if (opts.flat) { m.rotation.x = -Math.PI / 2; m.rotation.z = ry; }
    m.renderOrder = 2;
    this.root.add(m);
    return m;
  }

  _buildShell(M) {
    const T = 0.3; // duvar kalınlığı
    // Zemin ve tavanlar
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 32), M.floor);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 5);
    floor.material = M.floor.clone(); floor.material.map = M.floor.map.clone();
    floor.material.map.repeat.set(9, 16); if (M.floor.bumpMap) { floor.material.bumpMap = M.floor.bumpMap.clone(); floor.material.bumpMap.repeat.set(9, 16); }
    floor.receiveShadow = true; this.root.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 32), M.ceil.clone());
    ceil.material.map = M.ceil.map.clone(); ceil.material.map.repeat.set(9, 16);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WALL_H, 5); this.root.add(ceil);

    // Dış duvarlar
    this.wall(-9 - T, -11 - T, -9, 21 + T, M.wall);   // batı
    this.wall(9, -11 - T, 9 + T, 21 + T, M.wall);     // doğu
    this.wall(-9 - T, 21, 9 + T, 21 + T, M.wall);     // güney (giriş)
    this.wall(-9 - T, -11 - T, 9 + T, -11, M.wall);   // kuzey (çıkış)

    // Kabul salonu kuzey duvarı (z=9), ortada koridor kapısı boşluğu x∈[-1.2,1.2]
    this.wall(-9, 9, -1.2, 9 + T, M.wall);
    this.wall(1.2, 9, 9, 9 + T, M.wall);
    // Koridor yan duvarları (x=±3), kapı boşlukları
    // batı: jeneratör kapısı z∈[3.2,4.8]
    this.wall(-3 - T, -1, -3, 3.2, M.wall);
    this.wall(-3 - T, 4.8, -3, 9, M.wall);
    // doğu: 104 kapısı z∈[3.4,5.0]
    this.wall(3, -1, 3 + T, 3.4, M.wall);
    this.wall(3, 5.0, 3 + T, 9, M.wall);
    // Yan odaların güney/kuzey duvarları
    this.wall(-9, -1 - T, -3, -1, M.wall);
    this.wall(3, -1 - T, 9, -1, M.wall);
    // Koridor kuzey duvarı (z=-1): blast kapı boşluğu x∈[-1.5,1.5]
    this.wall(-3 - T, -1 - T, -1.5, -1, M.wall);
    this.wall(1.5, -1 - T, 3 + T, -1, M.wall);
    // Çıkış holü yan duvarları
    this.wall(-3 - T, -11, -3, -1, M.wall);
    this.wall(3, -11, 3 + T, -1, M.wall);

    // Kapı lentoları (boşlukların üstü)
    const lintel = (x1, z1, x2, z2) => {
      const w = Math.abs(x2 - x1), d = Math.abs(z2 - z1);
      this.box(w, WALL_H - 2.5, d, M.wall, (x1 + x2) / 2, 2.5 + (WALL_H - 2.5) / 2, (z1 + z2) / 2);
    };
    lintel(-1.2, 9, 1.2, 9 + T);
    lintel(-3 - T, 3.2, -3, 4.8);
    lintel(3, 3.4, 3 + T, 5.0);
    lintel(-1.5, -1 - T, 1.5, -1);

    // Süpürgelikler
    const baseMat = this.era === 'past' ? new THREE.MeshStandardMaterial({ color: 0x3d3a32, roughness: 0.8 }) : new THREE.MeshStandardMaterial({ color: 0x1c1a17, roughness: 0.9 });
    const base = (w, d, x, z) => this.box(w, 0.14, d, baseMat, x, 0.07, z);
    base(18, 0.04, 0, 20.97); base(0.04, 32, -8.97, 5); base(0.04, 32, 8.97, 5);

    // Tavan boruları (gelecekte bazıları düşmüş)
    const pipeMat = M.metal;
    for (const px of [-6.5, 6.2, -2.4]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 30, 10), pipeMat);
      p.rotation.x = Math.PI / 2; p.position.set(px, WALL_H - 0.18, 5);
      this.root.add(p);
    }
    if (this.era === 'future') {
      const fallen = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 10), pipeMat);
      fallen.position.set(5.2, 1.2, 14); fallen.rotation.set(1.2, 0.4, 0.9); fallen.castShadow = true;
      this.root.add(fallen);
      this.colliders.push({ minX: 4.2, maxX: 6.2, minZ: 13, maxZ: 15 });
    }
  }

  // -------------------------------------------------------------------------
  // Kapılar
  // -------------------------------------------------------------------------
  _makeDoor(id, x, z, axis, w, h, mat, opts = {}) {
    // axis: 'x' -> kapı x boyunca uzanır (z normali), 'z' -> z boyunca
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z);
    const mesh = new THREE.Mesh(axis === 'x' ? new THREE.BoxGeometry(w, h, 0.08) : new THREE.BoxGeometry(0.08, h, w), mat);
    mesh.position.set(axis === 'x' ? w / 2 : 0, h / 2, axis === 'x' ? 0 : w / 2);
    mesh.castShadow = true;
    pivot.add(mesh);
    // kol
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.12), this.M.metal);
    handle.position.set(axis === 'x' ? w - 0.18 : 0.07, 1.05, axis === 'x' ? 0.07 : w - 0.18);
    pivot.add(handle);
    // küçük pencere
    if (opts.window) {
      const win = new THREE.Mesh(axis === 'x' ? new THREE.BoxGeometry(0.35, 0.5, 0.1) : new THREE.BoxGeometry(0.1, 0.5, 0.35), this.mats.glass);
      win.position.set(axis === 'x' ? w / 2 : 0, 1.75, axis === 'x' ? 0 : w / 2);
      pivot.add(win);
    }
    this.root.add(pivot);
    const hw = axis === 'x' ? w / 2 : 0.08, hd = axis === 'x' ? 0.08 : w / 2;
    const cx = axis === 'x' ? x + w / 2 : x, cz = axis === 'x' ? z : z + w / 2;
    const collider = { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, doorId: id, disabled: false };
    this.colliders.push(collider);
    const door = { id, pivot, mesh, collider, open: false, angle: 0, target: 0, locked: !!opts.locked, openAngle: opts.openAngle ?? -Math.PI / 2 * 0.95 };
    this.doors[id] = door;
    return door;
  }

  _buildDoors(M) {
    const doorMat = this.era === 'past' ? M.wood : M.metal;
    // Kabul -> koridor kapısı (başta aralık)
    const d0 = this._makeDoor('corridorDoor', -1.2, 9.15, 'x', 2.4, 2.5, doorMat, { window: true });
    d0.open = true; d0.angle = d0.target = d0.openAngle * 0.6;
    // Jeneratör odası kapısı (kilitli, batı duvarında)
    this._makeDoor('generatorDoor', -3.15, 3.2, 'z', 1.6, 2.5, M.metal, { locked: true, window: true, openAngle: Math.PI / 2 * 0.95 });
    // 104 kapısı
    this._makeDoor('patientDoor', 3.15, 3.4, 'z', 1.6, 2.5, doorMat, { window: true, openAngle: -Math.PI / 2 * 0.9 });
    // 1986: 104'ün kapısını takozla açık sabitle (Claude Duet). 2026'da bu kapı kasaya kaynamış.
    if (this.era === 'past') {
      this.interactables.push({
        id: 'prop104', pos: new THREE.Vector3(2.7, 1.0, 4.2), radius: 1.8,
        label: (g) => g.door104Propped ? '104 — kapı takozla açık' : (g.wedgeTaken ? '[E] Kapıyı takozla açık sabitle' : '[E] 104\'ün kapısını incele'),
        action: (g, game) => {
          if (g.door104Propped) { game.say('Takoz yerinde. Bu kapı artık kapanmayacak.', 3); return; }
          if (!g.wedgeTaken) { game.say('Kapı kendi kendine kapanıyor, menteşeleri bükülmüş. Bir takozla açık tutulabilir… resepsiyonda olabilir.', 5); return; }
          game.patch({ door104Propped: true });
          this.audio.creak(0.6);
          game.say('Takozu kapının altına sıkıca çaktın. Kırk yıl boyunca bu kapı açık kalacak.', 5);
        },
      });
    }

    // Karantina blast kapısı: iki yana kayan ağır çelik kanatlar
    const blast = new THREE.Group();
    const bm = M.metal;
    const left = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.22), bm);
    left.position.set(-0.75, 1.3, -1.15); left.castShadow = true;
    const right = left.clone(); right.position.x = 0.75;
    blast.add(left, right);
    // uyarı şeritleri
    const stripeTex = signTexture('⚠ KARANTİNA ⚠\nYETKİSİZ GİRİŞ YASAK', { bg: '#b89a2a', fg: '#111', fontSize: 40, width: 512, height: 200 });
    for (const leaf of [left, right]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.45), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.7 }));
      s.position.set(0, 0.3, 0.115); leaf.add(s);
      if (this.era === 'future') {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), new THREE.MeshStandardMaterial({ map: bloodDecalTexture(4), transparent: true, depthWrite: false }));
        b.position.set(0, -0.2, 0.116); leaf.add(b);
      }
    }
    this.root.add(blast);
    const blastCol = { minX: -1.5, maxX: 1.5, minZ: -1.3, maxZ: -1.0, doorId: 'blast', disabled: false };
    this.colliders.push(blastCol);
    this.doors.blast = { id: 'blast', left, right, collider: blastCol, open: false, slide: 0, locked: true };

    // Kart okuyucu (blast kapının sağında, koridor tarafı)
    const reader = this.box(0.22, 0.34, 0.08, this.mats.dark, 1.95, 1.35, -0.96);
    const rl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.02), new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2020, emissiveIntensity: 2 }));
    rl.position.set(1.95, 1.46, -0.91); this.root.add(rl);
    this.readerLight = rl;
    this.interactables.push({
      id: 'reader', pos: new THREE.Vector3(1.95, 1.35, -0.9), radius: 2.2, mesh: reader,
      label: (g) => {
        if (g.blastOpen) return 'Karantina kapısı açık';
        if (this.era === 'past') return g.powerOn ? '[E] Kart okuyucu — kart yuvası boş görünüyor' : '[E] Kart okuyucu — elektrik yok';
        return g.cardTaken ? '[E] Paslı anahtar kartı okut' : '[E] Kart okuyucu — kart gerekli';
      },
      action: (g, game) => game.useReader(),
    });
  }

  // -------------------------------------------------------------------------
  // Kabul Salonu
  // -------------------------------------------------------------------------
  _buildReception(M) {
    const past = this.era === 'past';
    // Resepsiyon bankosu
    this.box(4.2, 1.1, 0.9, M.wood, -3.5, 0.55, 15.2, { collide: true, shadow: true });
    this.box(4.4, 0.06, 1.05, past ? M.wood : M.metal, -3.5, 1.13, 15.2);
    // eski CRT monitör
    const mon = this.box(0.55, 0.45, 0.45, this.mats.dark, -4.4, 1.39, 15.2, { shadow: true });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), new THREE.MeshStandardMaterial({
      color: 0x001100, emissive: past ? 0x33aa55 : 0x000000, emissiveIntensity: past ? 0.7 : 0,
    }));
    scr.position.set(-4.4, 1.39, 15.43); this.root.add(scr);
    if (past) this.anim.push((t) => { scr.material.emissiveIntensity = 0.55 + Math.sin(t * 23) * 0.1 + (Math.random() < 0.02 ? -0.4 : 0); });
    // klavye, telefon
    this.box(0.45, 0.03, 0.16, this.mats.dark, -4.4, 1.18, 15.65);
    this.box(0.25, 0.1, 0.2, past ? new THREE.MeshStandardMaterial({ color: 0x8a8470 }) : this.mats.dark, -2.4, 1.21, 15.3);

    // ANAHTAR KART (1986: resepsiyonda durur)
    const cardMat = new THREE.MeshStandardMaterial({ color: 0xe8e2c8, roughness: 0.4, emissive: 0x554422, emissiveIntensity: 0.25 });
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.15), cardMat);
    card.position.set(-3.0, 1.17, 15.35); card.rotation.y = 0.3;
    this.root.add(card);
    const cardGlow = new THREE.PointLight(0xffd27a, past ? 0.25 : 0, 1.2);
    cardGlow.position.set(-3.0, 1.4, 15.35); this.root.add(cardGlow);
    this.card1986 = card;
    // Resepsiyon çekmecesi: 1986'da kapı takozu (Claude Duet)
    const drawer = this.box(0.5, 0.18, 0.06, past ? M.wood : M.metal, -4.9, 0.85, 15.67);
    this.interactables.push({
      id: 'wedge', pos: new THREE.Vector3(-4.9, 0.9, 15.7), radius: 1.7, mesh: drawer,
      label: (g) => {
        if (this.era === 'future') return '[E] Resepsiyon çekmecesi';
        return g.wedgeTaken ? 'Çekmece boş' : '[E] Çekmeceyi aç';
      },
      action: (g, game) => {
        if (this.era === 'future') { game.say('Çekmece paslanıp yapışmış. İçinde çürümüş kâğıtlar ve bir ilaç şişesi var.', 4); return; }
        if (g.wedgeTaken) { game.say('Çekmecede başka işe yarar bir şey yok.', 2.5); return; }
        game.patch({ wedgeTaken: true });
        this.audio.pickup();
        game.say('Tahta bir kapı takozu buldun. Üstüne kurşunkalemle "104 — KAPANMASIN!" yazılmış.', 5);
      },
    });
    this.interactables.push({
      id: 'cardDesk', pos: new THREE.Vector3(-3.0, 1.2, 15.35), radius: 2.0, mesh: card,
      label: (g) => {
        if (this.era === 'future') return g.cardPlaced ? '[E] Resepsiyon — kartın izi kalmış' : '[E] Resepsiyon — boş, tozlu masa';
        if (g.cardPlaced) return 'Anahtar kart zaman kasasında';
        return '[E] Anahtar kartı al';
      },
      action: (g, game) => game.pickCard(),
    });

    // Resepsiyon tabelası
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshStandardMaterial({
      map: signTexture(past ? '9. KOĞUŞ\nKRONOBİYOLOJİ SERVİSİ — KABUL' : '9. KOĞUŞ\nK A B U L', { bg: past ? '#cfd6c8' : '#5a564c', fg: '#1a1a18', fontSize: 56, height: 180 }),
      roughness: 0.7,
    }));
    sign.position.set(-3.5, 2.5, 20.97 - 0.0); sign.rotation.y = Math.PI; this.root.add(sign);

    // Bekleme sandalyeleri
    const chairMat = past ? new THREE.MeshStandardMaterial({ color: 0x5b6b7a, roughness: 0.8 }) : new THREE.MeshStandardMaterial({ color: 0x2e2c28, roughness: 0.95 });
    for (let i = 0; i < 5; i++) {
      const cx = 3.2 + i * 0.75, cz = 19.6;
      const grp = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.55), chairMat); seat.position.y = 0.45;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.06), chairMat); back.position.set(0, 0.75, 0.26);
      grp.add(seat, back);
      for (const [lx, lz] of [[-0.26, -0.24], [0.26, -0.24], [-0.26, 0.24], [0.26, 0.24]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), M.metal); leg.position.set(lx, 0.225, lz); grp.add(leg);
      }
      grp.position.set(cx, 0, cz);
      if (!past && i === 3) { grp.rotation.set(Math.PI / 2 * 0.98, 0.3, 0); grp.position.y = 0.3; grp.position.z = 18.6; }
      if (!past && i === 1) grp.rotation.y = 0.5;
      this.root.add(grp);
    }
    this.colliders.push({ minX: 2.9, maxX: 6.6, minZ: 19.2, maxZ: 20.0 });

    // Giriş kapısı (güney, kilitli — geri dönüş yok)
    const entrance = this.box(2.2, 2.6, 0.12, M.metal, 1.0, 1.3, 20.9);
    const eSign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.35), new THREE.MeshStandardMaterial({ map: signTexture('GİRİŞ — KİLİTLİ', { bg: '#7a1a1a', fg: '#f0e0d0', fontSize: 58 }), roughness: 0.7 }));
    eSign.position.set(1.0, 2.0, 20.83); eSign.rotation.y = Math.PI; this.root.add(eSign);
    this.interactables.push({
      id: 'entrance', pos: new THREE.Vector3(1.0, 1.3, 20.8), radius: 2.0,
      label: () => '[E] Giriş kapısı', action: (g, game) => game.say(past ? 'Giriş kapısı dışarıdan kilitlenmiş. Zincir sesi geliyor.' : 'Giriş kapısı molozla kapanmış. Tek yol ileri.'),
    });

    // Pencereler (doğu duvar) — 1986'da yağmur, 2026'da tahtalar
    for (const wz of [12.5, 16.5]) {
      if (past) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshStandardMaterial({ color: 0x0a1520, emissive: 0x0c1c2e, emissiveIntensity: 0.8, roughness: 0.1 }));
        win.position.set(8.98, 1.9, wz); win.rotation.y = -Math.PI / 2; this.root.add(win);
        const frame = this.box(0.06, 1.5, 0.06, M.metal, 8.95, 1.9, wz);
        this.box(0.06, 0.06, 2.3, M.metal, 8.95, 1.9, wz);
      } else {
        for (let k = 0; k < 3; k++) {
          const b = this.box(0.06, 0.22, 2.4, M.wood, 8.95, 1.45 + k * 0.45, wz);
          b.rotation.x = (k - 1) * 0.08;
        }
      }
    }

    // Duvar saati — 1986'da 03:17'de durmuş, 2026'da düşmüş
    if (past) {
      const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24), new THREE.MeshStandardMaterial({ map: signTexture(' ', { bg: '#e6e0cc' }), roughness: 0.5 }));
      clock.rotation.z = Math.PI / 2; clock.position.set(-8.96, 2.6, 13); this.root.add(clock);
      const h1 = this.box(0.02, 0.14, 0.015, this.mats.dark, -8.92, 2.64, 13.02);
      const h2 = this.box(0.015, 0.2, 0.015, this.mats.dark, -8.92, 2.55, 12.92);
      h2.rotation.x = 0.5;
    }

    // Gelecekte: devrilmiş dolap, moloz, kan izleri, hayatta kalanın notu
    if (!past) {
      const cab = this.box(1.0, 1.9, 0.5, M.metal, -6.8, 0.5, 11.5, { collide: true, shadow: true });
      cab.rotation.z = Math.PI / 2 * 0.97; cab.position.y = 0.5;
      for (let i = 0; i < 7; i++) {
        const r = 0.15 + Math.random() * 0.35;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M.wall);
        rock.position.set(-1 + Math.random() * 4, r * 0.5, 10 + Math.random() * 3); rock.rotation.set(Math.random(), Math.random(), Math.random());
        rock.castShadow = true; this.root.add(rock);
      }
      this.decal(bloodDecalTexture(7), 2.2, 2.2, 2.5, 0.012, 13.5, 0.4, { flat: true });
      this.decal(bloodDecalTexture(8), 1.2, 1.2, -1.0, 0.012, 17.0, 1.1, { flat: true });
      this.decal(moldDecalTexture(3), 3, 3, -8.95, 1.4, 17.5, Math.PI / 2);
      // duvarda kazınmış uyarı
      this.decal(writingDecalTexture('GERİ\nDÖNME', { color: 'rgba(120,20,15,0.8)', fontSize: 90, wear: 120 }), 2.2, 1.2, 0.02 - 8.95 + 0.02, 1.8, 12.5, Math.PI / 2);
      // hayatta kalanın cesedi/eşyası yerine: yerde fener ve kayıt cihazı
      const rec = this.box(0.18, 0.04, 0.1, this.mats.dark, 4.6, 0.03, 12.3);
      this.interactables.push({
        id: 'recorder', pos: new THREE.Vector3(4.6, 0.1, 12.3), radius: 1.8,
        label: () => '[E] Kayıt cihazını dinle',
        action: (g, game) => game.showNote('KAYIT #3 — GÜVENLİK GÖREVLİSİ (2026)',
          'Buraya dönmemeliydim… Kırk yıl önce kilitledikleri şey hâlâ burada.\n\nKart… kart zaman kasasında olmalı. 1986\'da biri onu oraya bıraktıysa tabii. Dolap jeneratörle açılıyordu.\n\nKoridordaki şifreyi bilen tek kişi 104\'teki kadındı. Duvara yazmış derler.\n\n[kayıt cızırtıyla kesilir]'),
      });
    } else {
      // 1986: resepsiyonda görev talimatı
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.005, 0.42), new THREE.MeshStandardMaterial({
        map: paperTexture(['#NÖBET TALİMATI', '9. Koğuş — Gece', '', 'Jeneratör şifresi', 'nöbet defterinde.', '', 'Zaman kasası:', 'yalnızca yetkili', 'personel.']),
      }));
      note.position.set(-2.0, 1.165, 15.1); note.rotation.y = -0.2; this.root.add(note);
      this.interactables.push({
        id: 'dutyNote', pos: new THREE.Vector3(-2.0, 1.2, 15.1), radius: 1.8,
        label: () => '[E] Nöbet talimatını oku',
        action: (g, game) => game.showNote('NÖBET TALİMATI — 9. KOĞUŞ (1986)',
          'Gece nöbeti 03:00\'te başlar.\n\n• Jeneratör odası şifrelidir. Şifre nöbet defterinde yazılıdır — defter ortada yok.\n• Zaman kasası yalnızca jeneratör çalışırken açılır.\n• Deney 9 başlamadan önce tüm hastalar odalarına alınmalıdır.\n\nDr. Aral'),
      });
      this.decal(moldDecalTexture(1), 1.6, 1.6, -8.96, 0.9, 18.5, Math.PI / 2, { opacity: 0.6 });
    }

    // Tekerlekli sandalye (iki zamanda da, 2026'da devrik)
    const wc = new THREE.Group();
    const seatW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.5), M.fabric); seatW.position.y = 0.5;
    const backW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.05), M.fabric); backW.position.set(0, 0.78, -0.24);
    wc.add(seatW, backW);
    for (const s of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 8, 20), M.metal);
      wheel.position.set(s * 0.31, 0.3, 0); wheel.rotation.y = Math.PI / 2; wc.add(wheel);
    }
    wc.position.set(6.5, 0, 10.5);
    if (!past) { wc.rotation.z = 1.4; wc.position.y = 0.3; }
    else wc.rotation.y = -0.6;
    this.root.add(wc);
    this.colliders.push({ minX: 6.0, maxX: 7.0, minZ: 10.0, maxZ: 11.0 });
  }

  // -------------------------------------------------------------------------
  // Karantina Koridoru: tuş takımı + zaman kasası
  // -------------------------------------------------------------------------
  _buildCorridor(M) {
    const past = this.era === 'past';
    // Tuş takımı (doğu duvar, jeneratör kapısının karşısına yakın)
    const pad = this.box(0.06, 0.32, 0.24, this.mats.dark, 2.96, 1.4, 2.2);
    const scrCanvas = document.createElement('canvas'); scrCanvas.width = 128; scrCanvas.height = 48;
    const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.06), new THREE.MeshBasicMaterial({ map: scrTex }));
    screen.position.set(2.925, 1.5, 2.2); screen.rotation.y = -Math.PI / 2; this.root.add(screen);
    this.keypadScreen = { canvas: scrCanvas, tex: scrTex };
    // tuşlar
    for (let i = 0; i < 12; i++) {
      const k = this.box(0.015, 0.035, 0.035, M.metal, 2.925, 1.42 - Math.floor(i / 3) * 0.05, 2.13 + (i % 3) * 0.06);
    }
    const padLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), new THREE.MeshStandardMaterial({ map: signTexture('JENERATÖR', { bg: '#333', fg: '#ccc', fontSize: 70, height: 120 }), roughness: 0.8 }));
    padLabel.position.set(2.97, 1.72, 2.2); padLabel.rotation.y = -Math.PI / 2; this.root.add(padLabel);
    this.interactables.push({
      id: 'keypad', pos: new THREE.Vector3(2.9, 1.4, 2.2), radius: 2.0,
      label: (g) => {
        if (g.generatorUnlocked) return 'Tuş takımı — kilit açık';
        return this.era === 'past' ? '[E] Jeneratör tuş takımı — 4 haneli kod' : '[E] Tuş takımı — ekran kırık, çalışmıyor';
      },
      action: (g, game) => game.useKeypad(),
    });

    // ZAMAN KASASI: koridorun batı duvarında, duvara gömülü küçük çelik dolap
    const locker = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.9), M.metal);
    locker.add(body);
    const ldoor = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.82), M.metal);
    ldoor.position.set(0.26, 0, 0);
    locker.add(ldoor);
    this.lockerDoor = ldoor;
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.8), this.mats.dark);
    inner.position.x = 0.2; locker.add(inner);
    locker.position.set(-2.72, 1.25, 6.6);
    this.root.add(locker);
    this.colliders.push({ minX: -3.0, maxX: -2.45, minZ: 6.15, maxZ: 7.05 });
    const lsign = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.18), new THREE.MeshStandardMaterial({ map: signTexture('ZAMAN KASASI', { bg: past ? '#c9c2a8' : '#4a463c', fg: '#111', fontSize: 64, height: 110 }), roughness: 0.7 }));
    lsign.position.set(-2.97, 1.85, 6.6); lsign.rotation.y = Math.PI / 2; this.root.add(lsign);
    // kasadaki kart (2026'da paslı kart)
    const rusty = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.16), new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.8, metalness: 0.3, emissive: 0x332211, emissiveIntensity: 0.3 }));
    rusty.position.set(-2.6, 0.96, 6.6); this.root.add(rusty);
    this.card2026 = rusty;
    // 1986'da bırakılan kart
    const placed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.16), new THREE.MeshStandardMaterial({ color: 0xe8e2c8, roughness: 0.4 }));
    placed.position.set(-2.6, 0.96, 6.6); this.root.add(placed);
    this.cardPlacedMesh = placed;

    this.interactables.push({
      id: 'locker', pos: new THREE.Vector3(-2.6, 1.25, 6.6), radius: 2.0,
      label: (g) => {
        if (!g.powerOn) return '[E] Zaman kasası — kilit elektriksiz, kapalı';
        if (this.era === 'past') {
          if (g.cardPlaced) return '[E] Zaman kasası — kart içeride';
          return '[E] Zaman kasası — açık';
        }
        if (g.cardTaken) return '[E] Zaman kasası — boş';
        return g.cardPlaced ? '[E] Zaman kasası — içinde paslı bir kart var' : '[E] Zaman kasası — boş';
      },
      action: (g, game) => game.useLocker(),
    });

    // Sedye (koridorda)
    const stretcher = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 1.9), past ? M.fabric : M.metal); top.position.y = 0.8;
    stretcher.add(top);
    for (const [lx, lz] of [[-0.3, -0.85], [0.3, -0.85], [-0.3, 0.85], [0.3, 0.85]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), M.metal); leg.position.set(lx, 0.4, lz); stretcher.add(leg);
    }
    stretcher.position.set(1.9, 0, 7.6); stretcher.rotation.y = past ? 0.05 : 0.35;
    if (!past) { stretcher.rotation.z = 0.15; }
    this.root.add(stretcher);
    this.colliders.push({ minX: 1.45, maxX: 2.4, minZ: 6.6, maxZ: 8.6 });
    if (!past) this.decal(bloodDecalTexture(9), 1.4, 2.0, 1.9, 0.012, 7.6, 0, { flat: true });

    // Kapı tabelaları
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.25), new THREE.MeshStandardMaterial({ map: signTexture('JENERATÖR', { bg: past ? '#d8d2c0' : '#555', fontSize: 70, height: 120 }) }));
    s1.position.set(-2.97, 2.75, 4.0); s1.rotation.y = Math.PI / 2; this.root.add(s1);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.25), new THREE.MeshStandardMaterial({ map: signTexture('104', { bg: past ? '#d8d2c0' : '#555', fontSize: 80, height: 120 }) }));
    s2.position.set(2.97, 2.75, 4.2); s2.rotation.y = -Math.PI / 2; this.root.add(s2);

    // Gelecek: koridorda kanlı sürükleme izi
    if (!past) {
      this.decal(bloodDecalTexture(11), 1.0, 3.5, 0.2, 0.012, 1.2, 0.1, { flat: true, opacity: 0.9 });
      this.decal(moldDecalTexture(5), 2.5, 2.5, -2.97, 0.6, 1.0, Math.PI / 2);
    }
  }

  // -------------------------------------------------------------------------
  // Jeneratör Odası
  // -------------------------------------------------------------------------
  _buildGeneratorRoom(M) {
    const past = this.era === 'past';
    // Jeneratör gövdesi
    const gen = this.box(2.4, 1.6, 1.4, M.metal, -6.8, 0.8, 1.2, { collide: true, shadow: true });
    for (let i = 0; i < 6; i++) this.box(0.05, 1.0, 1.0, this.mats.dark, -7.7 + i * 0.36, 0.9, 1.2);
    const genTop = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 12), M.metal);
    genTop.position.set(-6.8, 1.85, 1.2); this.root.add(genTop);
    this.generator = gen;
    if (past) this.anim.push((t) => { if (this.state.powerOn) gen.position.y = 0.8 + Math.sin(t * 60) * 0.003; });

    // Elektrik panosu ve ANA ŞALTER (kuzey duvar)
    this.box(1.6, 2.0, 0.25, M.metal, -6.0, 1.5, -0.85, { shadow: true });
    for (let i = 0; i < 8; i++) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshStandardMaterial({ color: 0x111, emissive: 0x220000, emissiveIntensity: 1 }));
      lamp.position.set(-6.6 + (i % 4) * 0.4, 2.2 - Math.floor(i / 4) * 0.25, -0.71);
      this.root.add(lamp);
      this.anim.push(() => {
        const on = this.state.powerOn;
        lamp.material.emissive.setHex(on ? (i % 3 === 0 ? 0x22ff44 : 0xffaa22) : 0x220000);
        lamp.material.emissiveIntensity = on ? 1.5 + Math.random() * 0.3 : 0.6;
      });
    }
    const leverBase = this.box(0.3, 0.5, 0.08, this.mats.dark, -6.0, 1.2, -0.7);
    const leverPivot = new THREE.Group(); leverPivot.position.set(-6.0, 1.2, -0.64);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), new THREE.MeshStandardMaterial({ color: 0x992222, roughness: 0.5 }));
    lever.position.y = 0.2; leverPivot.add(lever);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), this.mats.dark); knob.position.y = 0.43; leverPivot.add(knob);
    leverPivot.rotation.x = 0.8; // aşağıda (kapalı)
    this.root.add(leverPivot);
    this.breakerLever = leverPivot;
    this.interactables.push({
      id: 'breaker', pos: new THREE.Vector3(-6.0, 1.2, -0.6), radius: 2.2,
      label: (g) => {
        if (g.powerOn) return 'Ana şalter — AÇIK';
        return this.era === 'past' ? '[E] Ana şalteri kaldır' : '[E] Ana şalter — kol paslanmış, yerinden oynamıyor';
      },
      action: (g, game) => game.useBreaker(),
    });

    // SİGORTA KOLLARI (Claude Duet): ana şalterin solunda 4 küçük kol.
    // 1986'da kurulur; 2026'da pas tutmuş, ama üstlerindeki lambalar 1986'daki konumları "sızdırır".
    this.box(1.9, 1.0, 0.2, M.metal, -8.0, 1.45, -0.86, { shadow: true });
    this.fuseLevers = [];
    const leverX = [-8.7, -8.23, -7.77, -7.3];
    leverX.forEach((x, i) => {
      const pv = new THREE.Group(); pv.position.set(x, 1.35, -0.74);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), new THREE.MeshStandardMaterial({ color: past ? 0x222222 : 0x5a3a22, roughness: past ? 0.5 : 0.9 }));
      arm.position.y = 0.14; pv.add(arm);
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: past ? 0xcccccc : 0x553322 }));
      k.position.y = 0.3; pv.add(k);
      this.root.add(pv);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x000000 }));
      lamp.position.set(x, 1.78, -0.74); this.root.add(lamp);
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshStandardMaterial({ map: signTexture(String(i + 1), { bg: '#1a1a14', fg: '#d8cfa8' }) }));
      lbl.position.set(x, 1.12, -0.745); this.root.add(lbl);
      this.fuseLevers.push(pv);
      this.anim.push((t) => {
        const st = this.state || {};
        const up = st.levers && st.levers[i] ? 1 : 0;
        // 1986: kol konumu anında; 2026: kol paslı ve sabit (yukarıda donmuş), yalnızca lamba titrer
        if (past) pv.rotation.x += ((up ? -0.7 : 0.7) - pv.rotation.x) * 0.25;
        else pv.rotation.x = (st.powerOn && st.leverTarget && st.leverTarget[i]) ? -0.7 : 0.7;
        const on = past ? up : (up && Math.random() > 0.15); // gelecekte titreyen "zaman sızıntısı"
        lamp.material.emissive.setHex(on ? (past ? 0x33ff55 : 0x66ffcc) : 0x000000);
        lamp.material.emissiveIntensity = on ? (past ? 1.4 : 0.6 + Math.sin(t * 9 + i) * 0.4) : 0;
      });
      this.interactables.push({
        id: 'fuse' + i, pos: new THREE.Vector3(x, 1.4, -0.7), radius: 1.1,
        label: (g) => {
          const up = g.levers && g.levers[i];
          if (this.era === 'future') return `[E] ${i + 1}. sigorta kolu — paslı`;
          if (g.powerOn) return `${i + 1}. sigorta kolu — ${up ? 'YUKARI' : 'AŞAĞI'}`;
          return `[E] ${i + 1}. sigorta kolu (${up ? 'YUKARI' : 'AŞAĞI'}) — çevir`;
        },
        action: (g, game) => {
          if (this.era === 'future') {
            game.patch({ rustRead: true });
            const pos = (g.leverTarget || []).map((v, j) => `${j + 1}: ${v ? 'YUKARI' : 'AŞAĞI'}`).join('   ');
            game.showNote('SİGORTA KOLLARI — PAS İZLERİ (2026)',
              'Kollar kırk yıldır aynı konumda paslanmış. Her kolun pas izi, son kez hangi konumda bırakıldığını gösteriyor:\n\n' + pos +
              '\n\nKolların üstündeki lambalar titriyor: bazıları yanıp sönüyor, sanki başka bir zamanda biri onlara dokunuyormuş gibi.\n\n(Lambalar 1986\'daki kolların şu anki konumunu gösteriyor. Arkadaşına doğru sırayı söyle.)');
            return;
          }
          if (g.powerOn) { game.say('Elektrik geldikten sonra kollara dokunmamak en iyisi.', 3); return; }
          const lv = [...(g.levers || [0, 0, 0, 0])];
          lv[i] = lv[i] ? 0 : 1;
          game.patch({ levers: lv });
          this.audio.breakerClack();
        },
      });
    });
    if (!past) {
      // 2026: panonun yanına bir güvenlik görevlisi pas izlerini not etmiş
      this.decal(writingDecalTexture('KOLLARA DOKUNMA\nİZLERE BAK'), 1.1, 0.6, -8.0, 2.25, -0.75, 0, { opacity: 0.85 });
    }

    // Raf ve variller
    this.box(0.5, 2.0, 2.2, M.metal, -8.7, 1.0, 4.6, { collide: true });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 14), past ? M.metal : new THREE.MeshStandardMaterial({ map: rustedMetalTexture('future').map, roughness: 0.8, metalness: 0.4 }));
    barrel.position.set(-4.2, 0.45, 5.8); barrel.castShadow = true; this.root.add(barrel);
    this.colliders.push({ minX: -4.55, maxX: -3.85, minZ: 5.45, maxZ: 6.15 });

    if (past) {
      // nöbet defteri: kodun bir kısmı yırtılmış — ipucu "kod 104'ün duvarında, ama sadece sonra"
      const log = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.44), new THREE.MeshStandardMaterial({
        map: paperTexture(['#NÖBET DEFTERİ', '14.03.1986', '', '104 — Bayan S.', 'sürekli aynı', 'rakamları çiziyor.', '', 'Sayfa yırtılmış.', ''], { stamp: 'GİZLİ' }),
      }));
      log.position.set(-8.4, 1.52, 4.6); this.root.add(log);
      this.box(0.6, 0.04, 2.0, M.wood, -8.65, 1.5, 4.6);
      this.interactables.push({
        id: 'logbook', pos: new THREE.Vector3(-8.4, 1.5, 4.6), radius: 1.8,
        label: () => '[E] Nöbet defterini oku',
        action: (g, game) => game.showNote('NÖBET DEFTERİ — 14.03.1986',
          '104 numaralı hasta, Bayan S., bütün gece duvara aynı rakamları çiziyor.\n\nSayfanın devamı yırtılmış. Rakamlar okunmuyor…\n\n(Belki bu duvar yıllar sonra hâlâ konuşuyordur.)'),
      });
    } else {
      // 2026: jeneratör odası çökmüş — tavan parçası girişi daraltır ama geçilebilir
      const slab = this.box(2.0, 0.25, 1.6, M.wall, -5.2, 0.12, 3.2, { shadow: true });
      slab.rotation.set(0.1, 0.3, 0.05);
      this.decal(bloodDecalTexture(12), 1.8, 1.8, -6.8, 1.0, -0.71, 0, { opacity: 0.8 });
      this.interactables.push({
        id: 'genFuture', pos: new THREE.Vector3(-6.8, 1.0, 1.2), radius: 2.2,
        label: () => '[E] Jeneratörü incele',
        action: (g, game) => game.say(g.powerOn ? 'Jeneratör… 40 yıl sonra bile hafifçe titriyor. Sanki az önce çalıştırılmış.' : 'Jeneratör pas içinde, ölü. Birinin onu geçmişte çalıştırması gerek.'),
      });
    }
  }

  // -------------------------------------------------------------------------
  // Hasta Odası 104
  // -------------------------------------------------------------------------
  _buildPatientRoom(M) {
    const past = this.era === 'past';
    // Yatak
    const bed = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 2.1), M.metal); frame.position.y = 0.5;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 2.0), M.fabric); mattress.position.y = 0.64;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.35), M.fabric); pillow.position.set(0, 0.76, -0.78);
    bed.add(frame, mattress, pillow);
    for (const [lx, lz] of [[-0.45, -1.0], [0.45, -1.0], [-0.45, 1.0], [0.45, 1.0]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), M.metal); leg.position.set(lx, 0.25, lz); bed.add(leg);
    }
    // kısıtlama kayışları
    for (const zz of [-0.3, 0.5]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.02, 0.08), new THREE.MeshStandardMaterial({ color: 0x4a3520, roughness: 0.9 }));
      strap.position.set(0, 0.73, zz); bed.add(strap);
    }
    bed.position.set(6.8, 0, 2.0);
    if (!past) bed.rotation.y = 0.12;
    bed.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.root.add(bed);
    this.colliders.push({ minX: 6.2, maxX: 7.4, minZ: 0.9, maxZ: 3.1 });
    if (!past) this.decal(bloodDecalTexture(13), 1.3, 2.2, 6.8, 0.73, 2.0, 0, { flat: true, opacity: 0.85 });

    // Komodin
    this.box(0.5, 0.6, 0.5, M.wood, 5.6, 0.3, 0.0 + 0.2, { collide: true });

    // KANLI DUVAR: 2026'da kod görünür (1986'da taze ve silik / üstü boyanmış)
    if (!past) {
      this.decal(writingDecalTexture(SECURITY_CODE, { color: 'rgba(95,8,6,0.95)', fontSize: 150, wear: 40 }), 1.8, 0.9, 8.96, 1.7, 4.6, -Math.PI / 2);
      this.decal(bloodDecalTexture(14), 1.4, 1.4, 8.95, 1.2, 4.6, -Math.PI / 2, { opacity: 0.5 });
      // tırnak izleri
      this.decal(writingDecalTexture('| | | |   | | | |', { color: 'rgba(40,20,15,0.6)', fontSize: 70, wear: 80 }), 1.6, 0.5, 8.96, 1.0, 2.2, -Math.PI / 2);
    } else {
      // 1986: duvar yeni boyanmış, sadece belli belirsiz izler
      this.decal(writingDecalTexture('· · · ·', { color: 'rgba(80,70,60,0.35)', fontSize: 120, wear: 150 }), 1.6, 0.8, 8.96, 1.7, 4.6, -Math.PI / 2);
    }
    this.interactables.push({
      id: 'codeWall', pos: new THREE.Vector3(8.6, 1.7, 4.6), radius: 2.2,
      label: () => '[E] Duvardaki izleri incele',
      action: (g, game) => {
        if (this.era === 'future') {
          game.showNote('104 — KANLA YAZILMIŞ RAKAMLAR (2026)', 'Duvara kurumuş kanla dört rakam yazılmış:\n\n        ' + SECURITY_CODE.split('').join('  ') + '\n\nAltında tırnak izleri var. Bunu geçmişteki arkadaşına telsizle söyle! [1]');
        } else {
          game.showNote('104 — DUVAR (1986)', 'Duvar yeni boyanmış. Boyanın altında belli belirsiz çizikler var ama hiçbir şey okunmuyor.\n\nBelki yıllar sonra boya dökülünce ortaya çıkar…');
        }
      },
    });

    // 2026: yerde hasta dosyası (ek ipucu)
    if (!past) {
      const file = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.01, 0.44), new THREE.MeshStandardMaterial({
        map: paperTexture(['#HASTA DOSYASI', 'No: 104', 'Ad: S. Yılmaz', '', 'Kronobiyoloji', 'deneyi — 9. denek', '', 'Hasta sürekli', '"kapı dört rakam', 'sonra açılır" diyor.'], { stamp: 'KAYIP' }),
      }));
      file.position.set(5.0, 0.012, 5.6); file.rotation.y = 0.7; this.root.add(file);
      this.interactables.push({
        id: 'file', pos: new THREE.Vector3(5.0, 0.1, 5.6), radius: 1.7,
        label: () => '[E] Hasta dosyasını oku',
        action: (g, game) => game.showNote('HASTA DOSYASI — 104 (arşivden düşmüş)', 'No: 104 — S. Yılmaz\nKronobiyoloji deneyi, 9. denek.\n\n"Hasta sürekli aynı şeyi tekrarlıyor: kapı dört rakam sonra açılır."\n\nRakamlar duvarda.'),
      });
      // devrilmiş serum askısı
      const iv = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.8, 6), M.metal); iv.add(pole);
      iv.rotation.z = Math.PI / 2 * 0.95; iv.position.set(4.4, 0.05, 1.0); this.root.add(iv);
      this.decal(moldDecalTexture(6), 2.5, 2.5, 6.5, 3.2, 2.0, 0, { flat: false });
    } else {
      // 1986: serum askısı ayakta, ilaç dolabı
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.8, 6), M.metal); pole.position.set(5.7, 0.9, 1.0); this.root.add(pole);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.04), new THREE.MeshStandardMaterial({ color: 0xcfd8c0, transparent: true, opacity: 0.7 }));
      bag.position.set(5.7, 1.65, 1.0); this.root.add(bag);
      this.box(0.8, 0.7, 0.3, M.metal, 4.0, 1.7, -0.8);
    }
  }

  // -------------------------------------------------------------------------
  // Çıkış Holü
  // -------------------------------------------------------------------------
  _buildExitHall(M) {
    const past = this.era === 'past';
    // asansör kapısı (sonraki bölüme geçiş — Gün 1'de kilitli)
    const elev = this.box(2.0, 2.6, 0.1, M.metal, 0, 1.3, -10.92);
    this.box(0.03, 2.6, 0.12, this.mats.dark, 0, 1.3, -10.9);
    const es = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.3), new THREE.MeshStandardMaterial({ map: signTexture('ASANSÖR — B2', { bg: '#333', fg: '#bbb', fontSize: 64, height: 110 }) }));
    es.position.set(0, 2.85, -10.84); this.root.add(es);
    this.interactables.push({
      id: 'elevator', pos: new THREE.Vector3(0, 1.3, -10.6), radius: 2.2,
      label: () => '[E] Asansör (B2 — Arşiv)',
      action: (g, game) => game.say('Asansör kapalı. Bölüm 2 (Arşiv & Zaman Kasası) çok yakında…'),
    });
    // çıkış levhası
    const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.3), new THREE.MeshStandardMaterial({
      map: signTexture('ÇIKIŞ', { bg: '#0d4d1f', fg: '#d8ffd8', fontSize: 80, height: 110 }), emissive: 0x22aa44, emissiveIntensity: past ? 0.8 : 0.25, emissiveMap: null,
    }));
    exitSign.position.set(0, 3.0, -1.31); this.root.add(exitSign);

    if (!past) {
      // çökmüş tavan parçaları
      for (let i = 0; i < 5; i++) {
        const r = 0.2 + Math.random() * 0.4;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M.wall);
        rock.position.set(-2.4 + Math.random() * 1.2, r * 0.5, -8 + Math.random() * 5); this.root.add(rock);
      }
      this.decal(bloodDecalTexture(15), 2.0, 2.0, 1.5, 0.012, -5.0, 0.3, { flat: true });
      // duvarda gelecek ipucu: sonraki bölüm için
      this.decal(writingDecalTexture('9 DENEK\n9 KAPI', { color: 'rgba(180,180,170,0.55)', fontSize: 80, wear: 90 }), 1.8, 1.0, 2.96, 1.8, -6, -Math.PI / 2);
    } else {
      // 1986: güvenlik kulübesi masası
      this.box(1.4, 0.8, 0.7, M.wood, -2.2, 0.4, -6, { collide: true });
    }
  }

  // -------------------------------------------------------------------------
  // Işıklandırma
  // -------------------------------------------------------------------------
  _buildLights(era) {
    const past = era === 'past';
    this.hemi = new THREE.HemisphereLight(past ? 0x3a4a44 : 0x1a0808, 0x030303, past ? 0.16 : 0.06);
    this.root.add(this.hemi);
    this.ambient = new THREE.AmbientLight(past ? 0x2a3330 : 0x120606, past ? 0.1 : 0.045);
    this.root.add(this.ambient);

    const fixture = (x, z, color, intensity, dist, flicker) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.32), this.M.metal);
      housing.position.set(x, WALL_H - 0.04, z); this.root.add(housing);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 1.2 }));
      tube.position.set(x, WALL_H - 0.1, z); this.root.add(tube);
      const l = new THREE.PointLight(color, intensity, dist, 1.6);
      l.position.set(x, WALL_H - 0.2, z);
      this.root.add(l);
      this.flickerLights.push({ light: l, tube, base: intensity, flicker, phase: Math.random() * 10, off: false });
    };

    if (past) {
      // floresanlar: soğuk yeşilimsi, bazıları titrek
      fixture(-3.5, 18, 0xcfe8d8, 8, 10, 'soft');
      fixture(3.5, 13, 0xcfe8d8, 6, 10, 'hard');
      fixture(-4, 11, 0xcfe8d8, 4.5, 8, 'soft');
      fixture(0, 6.5, 0xcfe8d8, 6, 8, 'hard');
      fixture(0, 1.0, 0xcfe8d8, 5, 8, 'soft');
      fixture(6, 3.5, 0xcfe8d8, 4, 7, 'dead');
      fixture(-6, 3.5, 0xd8e0c0, 4, 7, 'soft');
      fixture(0, -6, 0xcfe8d8, 5, 9, 'soft');
    } else {
      // 2026: birkaç kırmızı acil durum lambası
      const emergency = (x, y, z, ry) => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.12), this.mats.dark);
        housing.position.set(x, y, z); housing.rotation.y = ry; this.root.add(housing);
        const l = new THREE.PointLight(0xff1a10, 4.2, 8, 1.9);
        l.position.set(x, y - 0.1, z); this.root.add(l);
        this.emergencyLights.push({ light: l, base: 4.2, phase: Math.random() * 10, deadFor: 0 });
      };
      emergency(-8.9, 2.9, 14, Math.PI / 2);
      emergency(0, 3.0, 8.95, Math.PI);
      emergency(-2.9, 2.9, 1.0, Math.PI / 2);
      emergency(6, 3.0, -0.9, 0);
      emergency(0, 3.0, -10.9, 0);
      // ay ışığı benzeri soluk mavi sızıntı (tahtalı pencereden)
      const moon = new THREE.PointLight(0x4a6a99, 2.5, 7, 2);
      moon.position.set(8.2, 2.0, 16.5); this.root.add(moon);
    }
    // pencere ışığı 1986
    if (past) {
      const wl = new THREE.PointLight(0x335577, 3, 6, 2);
      wl.position.set(8.3, 1.9, 14.5); this.root.add(wl);
    }
  }

  // -------------------------------------------------------------------------
  // Atmosfer: yağmur, toz, sis
  // -------------------------------------------------------------------------
  _buildAtmosphere(era) {
    const fogColor = era === 'past' ? 0x070b0a : 0x050101;
    this.scene.fog = new THREE.FogExp2(fogColor, era === 'past' ? 0.062 : 0.105);
    this.scene.background = new THREE.Color(fogColor);

    // havada uçuşan toz
    const N = era === 'past' ? 800 : 1100;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = -9 + Math.random() * 18;
      pos[i * 3 + 1] = Math.random() * WALL_H;
      pos[i * 3 + 2] = -11 + Math.random() * 32;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: era === 'past' ? 0xaabbaa : 0xaa7766, size: 0.018, transparent: true, opacity: 0.45, depthWrite: false }));
    this.root.add(dust);
    this.dust = dust;

    if (era === 'past') {
      // pencerelerin dışında yağmur
      const R = 500;
      const rp = new Float32Array(R * 3);
      for (let i = 0; i < R; i++) {
        rp[i * 3] = 9.2 + Math.random() * 1.5;
        rp[i * 3 + 1] = Math.random() * 4;
        rp[i * 3 + 2] = 10 + Math.random() * 9;
      }
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
      this.rain = new THREE.Points(rg, new THREE.PointsMaterial({ color: 0x99aabb, size: 0.03, transparent: true, opacity: 0.6 }));
      this.root.add(this.rain);
    }
  }

  // -------------------------------------------------------------------------
  // Goji (21.12): Bölüm 1 dekor ve atmosfer zenginleştirmesi (Claude Duet'in pası, madde 2)
  // Tüm dekor burada; bulmaca nesnelerine ve etkileşimlere dokunmaz.
  // Çarpışma eklenen her nesne duvar dibinde; koridorun ortası ve kapı ağızları boş bırakıldı.
  // -------------------------------------------------------------------------
  _decorMats() {
    if (this._dm) return this._dm;
    const S = (o) => new THREE.MeshStandardMaterial(o);
    this._dm = {
      chrome: S({ color: 0xb8bcc0, roughness: 0.28, metalness: 0.9 }),
      rustChrome: S({ map: rustedMetalTexture('future').map, color: 0x8a6a50, roughness: 0.75, metalness: 0.5 }),
      whiteSheet: S({ color: 0xd8d6cc, roughness: 0.95 }),
      dirtySheet: S({ color: 0x6a6254, roughness: 1 }),
      plastic: S({ color: 0xc9c4b0, roughness: 0.5 }),
      darkPlastic: S({ color: 0x1a1a1c, roughness: 0.6 }),
      red: S({ color: 0x8a1a14, roughness: 0.6 }),
      green: S({ color: 0x2e5a3a, roughness: 0.6 }),
      glassClear: S({ color: 0xaacccc, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35 }),
      cable: S({ color: 0x0d0d0e, roughness: 0.8 }),
      curtain: S({ map: fabricTexture('past').map, color: 0x9fb8b0, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
      curtainOld: S({ map: fabricTexture('future').map, color: 0x4a4438, roughness: 1, side: THREE.DoubleSide }),
      shard: S({ color: 0xcfe0e0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.6 }),
      cardboard: S({ color: 0x7a6244, roughness: 0.95 }),
    };
    return this._dm;
  }

  // Serum askısı
  _ivStand(x, z, fallen = false, ry = 0) {
    const D = this._decorMats(), M = this.M;
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 1.9, 8), fallen ? D.rustChrome : D.chrome);
    pole.position.y = 0.95; g.add(pole);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 5, 10, Math.PI), D.chrome);
    hook.position.set(0.05, 1.88, 0); g.add(hook);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 5), D.chrome);
      leg.position.set(Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15); leg.rotation.z = Math.PI / 2; leg.rotation.y = -a; g.add(leg);
      const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), D.darkPlastic);
      wheel.position.set(Math.cos(a) * 0.3, 0.025, Math.sin(a) * 0.3); g.add(wheel);
    }
    if (!fallen) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.035), new THREE.MeshStandardMaterial({ color: 0xd6dcc4, transparent: true, opacity: 0.65, roughness: 0.3 }));
      bag.position.set(0.1, 1.72, 0); g.add(bag);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.9, 4), D.glassClear);
      tube.position.set(0.1, 1.17, 0); g.add(tube);
    }
    g.position.set(x, 0, z); g.rotation.y = ry;
    if (fallen) { g.rotation.z = Math.PI / 2 * 0.96; g.position.y = 0.04; }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.root.add(g);
    return g;
  }

  // Kapaklı metal çöp kovası
  _bin(x, z, tipped = false) {
    const D = this._decorMats();
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.45, 14), this.era === 'past' ? D.chrome : D.rustChrome);
    body.position.y = 0.225; g.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 14), D.darkPlastic);
    lid.position.y = 0.465; g.add(lid);
    g.position.set(x, 0, z);
    if (tipped) { g.rotation.z = Math.PI / 2 * 0.95; g.position.y = 0.17; lid.position.set(0.35, 0.5, 0.2); lid.rotation.x = 0.6; }
    this.root.add(g);
  }

  // Yerdeki kâğıtlar
  _papers(cx, cz, n, spread = 1.2) {
    const mat = new THREE.MeshStandardMaterial({ map: paperTexture(['', '', '', '', '']), roughness: 0.9, color: this.era === 'past' ? 0xffffff : 0x9a9078 });
    for (let i = 0; i < n; i++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.3), mat);
      const a = i * 2.399;
      p.rotation.set(-Math.PI / 2, 0, a);
      p.position.set(cx + Math.cos(a) * spread * ((i % 5) / 5), 0.006 + i * 0.0008, cz + Math.sin(a) * spread * 0.7 * ((i % 4) / 4));
      this.root.add(p);
    }
  }

  // Kırık cam parçaları
  _shards(cx, cz, n, spread = 0.8) {
    const D = this._decorMats();
    for (let i = 0; i < n; i++) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.02 + ((i * 7) % 5) * 0.012, 3), D.shard);
      s.rotation.set(-Math.PI / 2, 0, i * 1.3);
      s.position.set(cx + Math.sin(i * 3.1) * spread, 0.005, cz + Math.cos(i * 2.3) * spread * 0.8);
      this.root.add(s);
    }
  }

  // Su birikintisi (parlak, ışığı yansıtır)
  _puddle(x, z, s = 1.5, seed = 3, color = 0x0c0e10) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.8), new THREE.MeshStandardMaterial({
      color, alphaMap: puddleTexture(seed), transparent: true, roughness: 0.04, metalness: 0.35, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1,
    }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); m.renderOrder = 1;
    this.root.add(m);
  }

  // Tavandan sarkan kablo
  _hangingCable(x, z, len = 1.2, sway = true) {
    const D = this._decorMats();
    const pivot = new THREE.Group(); pivot.position.set(x, WALL_H - 0.05, z);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 5), D.cable);
    c.position.y = -len / 2; pivot.add(c);
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.04), D.darkPlastic);
    end.position.y = -len; pivot.add(end);
    pivot.rotation.z = 0.1;
    this.root.add(pivot);
    if (sway) { const ph = x * 3 + z; this.anim.push((t) => { pivot.rotation.z = 0.08 + Math.sin(t * 0.8 + ph) * 0.06; pivot.rotation.x = Math.cos(t * 0.6 + ph) * 0.04; }); }
  }

  // Duvarda aplik / acil lamba gövdesi (yalnızca görsel)
  _wallSign(text, w, h, x, y, z, ry, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
      map: signTexture(text, opts), roughness: 0.7, color: this.era === 'past' ? 0xffffff : 0x8a8478,
    }));
    m.position.set(x, y, z); m.rotation.y = ry;
    if (opts.tilt) m.rotation.z = opts.tilt;
    this.root.add(m);
    return m;
  }

  // Nöbetçi'den saklanmak için uzun metal dolap / paravan (görüşü keser)
  _tallCabinet(x, z, w, d, ry = 0, tipped = false) {
    const M = this.M;
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.05, d), M.metal);
    body.position.y = 1.025; body.castShadow = true; body.receiveShadow = true; g.add(body);
    // kapak çizgileri ve kollar
    for (const sx of [-1, 1]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.9, 0.01), this.mats.dark);
      seam.position.set(sx * w * 0.25, 1.02, d / 2 + 0.006); g.add(seam);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.16, 0.03), this._decorMats().chrome);
      handle.position.set(sx * 0.06, 1.1, d / 2 + 0.02); g.add(handle);
    }
    for (const yy of [0.35, 1.75]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.02, 0.01), this.mats.dark);
      vent.position.set(0, yy, d / 2 + 0.006); g.add(vent);
    }
    g.position.set(x, 0, z); g.rotation.y = ry;
    if (tipped) { g.rotation.z = 0.12; }
    this.root.add(g);
    const hw = (Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * d) / 2 + (tipped ? 0.2 : 0);
    const hd = (Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * d) / 2;
    this.colliders.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd });
    return g;
  }

  _buildDecor() {
    const past = this.era === 'past';
    const M = this.M, D = this._decorMats();
    const pm = past ? D.chrome : D.rustChrome;

    // ======================= KABUL SALONU =======================
    // resepsiyon: masa lambası, döner telefon detayı, dosya yığınları, kalemlik
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.025, 12), D.green); lampBase.position.set(-5.25, 1.175, 15.05); this.root.add(lampBase);
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 6), D.green); lampArm.position.set(-5.22, 1.36, 15.05); lampArm.rotation.z = -0.15; this.root.add(lampArm);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.15, 0.12, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x2e5a3a, roughness: 0.4, side: THREE.DoubleSide, emissive: past ? 0x88aa66 : 0x000000, emissiveIntensity: past ? 0.35 : 0 }));
    shade.position.set(-5.17, 1.55, 15.08); shade.rotation.x = 0.5; this.root.add(shade);
    if (past) { const dl = new THREE.PointLight(0xbfe0a0, 1.6, 2.6, 2); dl.position.set(-5.1, 1.45, 15.2); this.root.add(dl); }
    // döner kadranlı telefon: gövde + ahize + kadran
    const phone = new THREE.Group();
    const pb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.19), past ? new THREE.MeshStandardMaterial({ color: 0x8a8470, roughness: 0.5 }) : D.darkPlastic); pb.position.y = 0.045;
    const hs = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.17, 3, 8), pb.material); hs.rotation.z = Math.PI / 2; hs.position.set(0, 0.11, -0.05);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 16), D.plastic); dial.rotation.x = -0.6; dial.position.set(0, 0.085, 0.04);
    phone.add(pb, hs, dial); phone.position.set(-2.4, 1.16, 15.3); phone.rotation.y = past ? 0.2 : 1.1;
    if (!past) { hs.position.set(0.25, 0.03, 0.15); hs.rotation.z = 0.3; }
    this.root.add(phone);
    // dosya yığınları
    for (let k = 0; k < (past ? 4 : 2); k++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.32), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xb59a62 : 0x9a8a68, roughness: 0.9 }));
      f.position.set(-3.65, 1.175 + k * 0.026, 15.0); f.rotation.y = (k - 1.5) * 0.08; this.root.add(f);
    }
    if (!past) { // devrilmiş dosyalar, dağılmış kâğıtlar
      this._papers(-3.6, 16.3, 9, 1.6);
      this._papers(-1.2, 14.2, 6, 1.2);
    } else {
      this._papers(-5.6, 16.2, 2, 0.5);
    }
    // mantar pano (batı duvar)
    const cork = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshStandardMaterial({ map: corkboardTexture(this.era), roughness: 0.9 }));
    cork.position.set(-8.96, 1.85, 15.6); cork.rotation.y = Math.PI / 2; this.root.add(cork);
    // duvar tabelaları
    this._wallSign(past ? 'KARANTİNA BÖLGESİ\nGİRİŞ YASAK' : 'KARANTİNA\nBÖLGESİ', 0.9, 0.5, -1.25, 2.75, 9.31, 0, { bg: '#a88a20', fg: '#111', fontSize: 52, height: 260 });
    this._wallSign('KORİDOR →', 0.6, 0.2, 1.25, 2.75, 9.31, 0, { bg: past ? '#d8d2c0' : '#555', fontSize: 64, height: 120 });
    // bekleme alanı: sehpa, dergiler, su sebili
    this.box(0.6, 0.04, 0.45, M.wood, 5.0, 0.42, 18.3);
    for (const [lx, lz] of [[-0.25, -0.18], [0.25, -0.18], [-0.25, 0.18], [0.25, 0.18]]) this.box(0.03, 0.4, 0.03, M.metal, 5.0 + lx, 0.2, 18.3 + lz);
    this.colliders.push({ minX: 4.7, maxX: 5.3, minZ: 18.07, maxZ: 18.53 });
    for (let k = 0; k < 3; k++) { const mg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.006, 0.27), new THREE.MeshStandardMaterial({ color: [0x7a3030, 0x30506a, 0x8a8a60][k], roughness: 0.8 })); mg.position.set(4.95 + k * 0.03, 0.445 + k * 0.006, 18.3); mg.rotation.y = k * 0.3; this.root.add(mg); }
    const cooler = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.36), past ? D.plastic : D.rustChrome); cb.position.y = 0.5; cooler.add(cb);
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12), D.glassClear); bottle.position.y = 1.21; cooler.add(bottle);
    cooler.position.set(8.6, 0, 19.2); if (!past) { cooler.rotation.z = 0.08; }
    this.root.add(cooler);
    this.colliders.push({ minX: 8.4, maxX: 8.8, minZ: 19.0, maxZ: 19.4 });
    // saksı bitkisi (1986 canlı, 2026 kurumuş ve devrik)
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x7a4a30, roughness: 0.9 }));
    const plant = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.05, past ? 0.7 : 0.45, 4), new THREE.MeshStandardMaterial({ color: past ? 0x2f5a2a : 0x3a3020, roughness: 1 }));
      leaf.position.set(Math.sin(i) * 0.08, 0.3 + (past ? 0.35 : 0.2), Math.cos(i * 1.7) * 0.08);
      leaf.rotation.z = Math.sin(i * 2.1) * (past ? 0.35 : 0.9); leaf.rotation.x = Math.cos(i) * 0.4;
      plant.add(leaf);
    }
    pot.position.y = 0.15; plant.add(pot); plant.position.set(-8.4, 0, 20.4);
    if (!past) { plant.rotation.z = 1.3; plant.position.y = 0.2; }
    this.root.add(plant);
    // saklanma köşesi: Kabul'ün kuzey-batı köşesinde uzun dosya dolabı
    this._tallCabinet(-8.55, 10.0, 0.7, 1.3, 0, !past);

    if (past) {
      // 1986: steril ama huzursuz — yer parlak, düzenli; birkaç ayrıntı
      this._bin(-6.0, 15.9);
      this._ivStand(-7.8, 12.0);
      // duvarda yönlendirme şeridi
      this.box(17.8, 0.08, 0.012, new THREE.MeshStandardMaterial({ color: 0x3d6b5a, roughness: 0.6 }), 0, 1.05, 20.96);
    } else {
      // 2026: çürüme — su birikintileri, kırık cam, kanlı el izleri, sarkan kablolar
      this._puddle(-2.0, 17.5, 2.2, 1);
      this._puddle(3.5, 12.0, 1.8, 2);
      this._shards(6.5, 16.5, 14, 1.0);
      this._bin(-1.6, 19.8, true);
      this.decal(handprintDecalTexture(1), 0.45, 0.45, -8.95, 1.5, 14.2, Math.PI / 2);
      this.decal(handprintDecalTexture(2), 0.4, 0.4, 8.95, 1.3, 11.2, -Math.PI / 2);
      this.decal(handprintDecalTexture(3), 0.5, 0.5, 2.2, 1.2, 20.83, Math.PI);
      this._hangingCable(-4.5, 17.0, 1.4);
      this._hangingCable(2.8, 11.5, 1.0);
      // tavandan dökülmüş asma tavan plakaları
      for (let i = 0; i < 3; i++) {
        const tile = this.box(0.6, 0.02, 0.6, M.ceil, -5.5 + i * 0.9, 0.015 + i * 0.01, 18.2 - i * 0.4);
        tile.rotation.set(0.03 * i, i * 0.7, 0.04);
      }
      // soyulmuş boya / küf
      this.decal(moldDecalTexture(9), 2.4, 1.6, 4.0, 2.6, 20.96, Math.PI, { opacity: 0.8 });
    }

    // ======================= KARANTİNA KORİDORU =======================
    // duvar korkulukları (sedye çarpmasına karşı)
    const railMat = pm;
    for (const sx of [-1, 1]) {
      for (const [z0, z1] of (sx < 0 ? [[-0.9, 3.1], [4.9, 8.9]] : [[-0.9, 3.3], [5.1, 8.9]])) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, z1 - z0, 8), railMat);
        rail.rotation.x = Math.PI / 2; rail.position.set(sx * 2.92, 0.9, (z0 + z1) / 2);
        if (!past && sx > 0 && z0 > 5) { rail.rotation.z = 0.0; rail.position.y = 0.86; }
        this.root.add(rail);
      }
    }
    // saklanma köşeleri: koridor duvar diplerinde uzun dolaplar (orta yol ve kapılar açık kalır)
    this._tallCabinet(-2.62, 8.05, 0.62, 1.1, 0, false);         // batı, zaman kasasının güneyi (kabul kapısına yakın)
    this._tallCabinet(2.62, 0.6, 0.62, 1.2, 0, !past);           // doğu, blast kapıya yakın
    // tavan floresanlarının yanında yönlendirme
    this._wallSign('ODA 104 →', 0.7, 0.22, -2.97, 2.3, 5.0, Math.PI / 2, { bg: past ? '#d8d2c0' : '#555', fontSize: 64, height: 120, tilt: past ? 0 : -0.25 });
    if (past) {
      // 1986: ilaç arabası (doğu duvar, sedyenin güneyi)
      const cart = new THREE.Group();
      for (const yy of [0.35, 0.7, 1.0]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.8), D.chrome); sh.position.y = yy; cart.add(sh); }
      for (const [lx, lz] of [[-0.22, -0.36], [0.22, -0.36], [-0.22, 0.36], [0.22, 0.36]]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 6), D.chrome); lg.position.set(lx, 0.5, lz); cart.add(lg); }
      for (let i = 0; i < 5; i++) { const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), new THREE.MeshStandardMaterial({ color: [0x6a3a1a, 0xc8c0a0, 0x3a5a6a][i % 3], roughness: 0.3 })); btl.position.set(-0.15 + (i % 3) * 0.14, 1.06, -0.2 + Math.floor(i / 3) * 0.3); cart.add(btl); }
      cart.position.set(2.66, 0, 5.75); this.root.add(cart);
      this.colliders.push({ minX: 2.4, maxX: 2.92, minZ: 5.35, maxZ: 6.15 });
      this._ivStand(2.65, 2.9);
    } else {
      // 2026: devrik ilaç arabası, kan izi devamı, su, kablolar, el izleri
      const cart = new THREE.Group();
      for (const yy of [0.35, 0.7, 1.0]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.8), D.rustChrome); sh.position.y = yy; cart.add(sh); }
      cart.rotation.z = Math.PI / 2 * 0.92; cart.rotation.y = 0.4; cart.position.set(2.45, 0.26, 5.75); this.root.add(cart);
      this.colliders.push({ minX: 2.0, maxX: 2.95, minZ: 5.3, maxZ: 6.2 });
      this._shards(1.8, 5.4, 10, 0.6);
      this._puddle(0.3, 3.0, 2.0, 4);
      this._puddle(-0.8, 7.8, 1.4, 5, 0x140808);
      this.decal(bloodDecalTexture(21), 0.9, 2.6, -0.3, 0.012, 4.6, 0.05, { flat: true, opacity: 0.8 });
      this.decal(handprintDecalTexture(4), 0.45, 0.45, -2.96, 1.4, 2.0, Math.PI / 2);
      this.decal(handprintDecalTexture(5), 0.45, 0.45, 2.96, 1.6, 7.9, -Math.PI / 2);
      this._hangingCable(0.9, 5.2, 1.3);
      this._hangingCable(-1.1, 2.4, 0.9);
      // yerde düşmüş tavan lambası
      const fallenLamp = this.box(1.2, 0.06, 0.3, M.metal, -1.6, 0.04, 0.2);
      fallenLamp.rotation.y = 0.5;
      this._shards(-1.6, 0.2, 8, 0.6);
    }

    // ======================= JENERATÖR ODASI =======================
    // duvarda elektrik panoları, borular, uyarı
    this._wallSign(past ? 'YÜKSEK GERİLİM\nTEHLİKE' : 'TEHLİKE', 0.55, 0.4, -4.2, 2.3, -0.97, 0, { bg: '#c8b020', fg: '#111', fontSize: 56, height: 240, tilt: past ? 0 : 0.3 });
    for (let i = 0; i < 3; i++) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.3, 8), pm);
      pipe.position.set(-8.85, 0.6 + i * 0.35, 1.8); this.root.add(pipe);
    }
    // alet dolabı (güney duvar tarafı)
    this._tallCabinet(-3.55, 7.9, 0.9, 0.55, 0, false);
    if (past) {
      this.box(0.6, 0.4, 0.4, D.red, -4.0, 0.2, 8.6);  // yangın tüpü kasası yerine alet kutusu
      this._bin(-3.7, 1.0);
    } else {
      this._puddle(-6.0, 5.5, 2.4, 6);
      this._hangingCable(-6.0, 4.0, 1.6);
      this.decal(handprintDecalTexture(6), 0.5, 0.5, -8.95, 1.4, 2.6, Math.PI / 2);
      // devrilmiş varil
      const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.88, 14), D.rustChrome);
      barrel2.rotation.z = Math.PI / 2; barrel2.rotation.y = 0.6; barrel2.position.set(-5.0, 0.3, 7.4); this.root.add(barrel2);
      this.colliders.push({ minX: -5.5, maxX: -4.5, minZ: 7.0, maxZ: 7.8 });
    }

    // ======================= HASTA ODASI 104 =======================
    // yatak başı paneli, perde rayı
    this.box(1.2, 0.4, 0.06, past ? D.plastic : D.rustChrome, 6.8, 1.5, -0.95);
    const railC = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.012, 5, 16, Math.PI), pm);
    railC.rotation.x = Math.PI / 2; railC.position.set(6.8, 2.3, 2.0); this.root.add(railC);
    if (past) {
      // perde yarı çekili
      const cur = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.7, 14, 1, true, Math.PI * 0.1, Math.PI * 0.55), D.curtain);
      cur.position.set(6.8, 1.42, 2.0); this.root.add(cur);
      // pencere (doğu duvarda yok) — komodinin üstünde sürahi ve bardak
      const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 10), D.glassClear); jug.position.set(5.6, 0.71, 0.2); this.root.add(jug);
      this.box(0.5, 0.03, 0.35, D.chrome, 4.6, 0.85, 2.6);   // yemek tepsisi sehpası
      this.box(0.03, 0.85, 0.03, D.chrome, 4.6, 0.42, 2.6);
    } else {
      // yırtık perde parçası
      const cur = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.1, 10, 1, true, Math.PI * 0.9, Math.PI * 0.35), D.curtainOld);
      cur.position.set(6.8, 1.7, 2.0); cur.rotation.z = 0.1; this.root.add(cur);
      this._papers(4.2, 6.8, 7, 1.4);
      this._puddle(5.0, 3.8, 1.6, 7, 0x120707);
      this.decal(handprintDecalTexture(7), 0.45, 0.45, 8.95, 1.1, 6.2, -Math.PI / 2);
      this.decal(writingDecalTexture('O BURADA\nO BURADA\nO BURADA', { color: 'rgba(60,30,20,0.6)', fontSize: 60, wear: 100 }), 1.2, 1.2, 5.0, 1.6, -0.96, 0);
      this._hangingCable(7.8, 5.0, 1.2);
    }
    // saklanma: 104'ün güney-doğu köşesinde dolap
    this._tallCabinet(8.5, 8.3, 0.8, 0.6, 0, !past);

    // ======================= ÇIKIŞ HOLÜ =======================
    this._wallSign('B2 — ARŞİV', 0.8, 0.25, -2.97, 2.2, -4.0, Math.PI / 2, { bg: past ? '#d8d2c0' : '#555', fontSize: 64, height: 120 });
    if (past) {
      // güvenlik masasının üstü: telefon, kayıt defteri, kupa
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.4 }));
      mug.position.set(-2.6, 0.85, -6.1); this.root.add(mug);
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.4), new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: 0.8 }));
      book.position.set(-2.0, 0.815, -5.9); book.rotation.y = 0.2; this.root.add(book);
      this._bin(-2.7, -7.0);
    } else {
      this._puddle(0.2, -6.5, 2.2, 8);
      this.decal(handprintDecalTexture(8), 0.5, 0.5, -2.96, 1.3, -8.5, Math.PI / 2);
      this._hangingCable(1.2, -7.5, 1.5);
      // asansörün önünde devrilmiş bank
      const bench = this.box(1.6, 0.08, 0.45, M.wood, 1.8, 0.2, -9.6);
      bench.rotation.set(0.2, 0.5, 0.3);
    }
  }

  // Partnerin zaman yankısı (siluet)
  createEcho() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: this.era === 'past' ? 0xff6a55 : 0x66d0ff, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.0, 4, 10), mat); body.position.y = 0.95;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), mat); head.position.y = 1.72;
    g.add(body, head);
    g.visible = false;
    this.root.add(g);
    this.echo = g; this.echoMat = mat;
    return g;
  }

  // -------------------------------------------------------------------------
  // Durum -> dünya
  // -------------------------------------------------------------------------
  applyState(s) {
    this.state = s;
    const past = this.era === 'past';
    // jeneratör kapısı
    const gd = this.doors.generatorDoor;
    if (gd) {
      gd.locked = !s.generatorUnlocked || !past && false;
      if (s.generatorUnlocked && !gd.open) { gd.open = true; /* yeterince açılsın ki geçilebilsin */ gd.target = gd.openAngle * 0.85; }
      if (!s.generatorUnlocked) { gd.open = false; gd.target = 0; }
    }
    // 104 kapısı (Claude Duet): 2026'da kasaya kaynamış; 1986'da takozla açık bırakılırsa 2026'da açık kalmış olur
    const pd = this.doors.patientDoor;
    if (pd) {
      if (s.door104Propped) { pd.locked = true; pd.open = true; pd.target = pd.openAngle * 0.92; pd.collider.disabled = true; }
      else if (!past) { pd.locked = true; pd.open = false; pd.target = 0; pd.collider.disabled = false; }
      else { pd.locked = false; }
    }
    // şalter kolu
    if (this.breakerLever) this.breakerLever.rotation.x = s.powerOn ? -0.8 : 0.8;
    // kart (1986 masada)
    if (this.card1986) this.card1986.visible = past && !s.cardPlaced && !this.cardHeldLocal;
    // kasadaki kartlar
    const lockerOpen = s.powerOn;
    if (this.lockerDoor) this.lockerDoor.position.y = lockerOpen ? 0.0 : 0.0;
    if (this.cardPlacedMesh) this.cardPlacedMesh.visible = past && s.cardPlaced;
    if (this.card2026) this.card2026.visible = !past && s.cardPlaced && !s.cardTaken;
    // blast kapı
    const b = this.doors.blast;
    if (b) { b.locked = !s.blastOpen; }
    if (this.readerLight) {
      const m = this.readerLight.material;
      if (s.blastOpen) { m.emissive.setHex(0x22ff44); }
      else if (s.powerOn) { m.emissive.setHex(0xffaa22); }
      else { m.emissive.setHex(0xff2020); }
    }
    // tuş takımı ekranı
    this._drawKeypad(s.generatorUnlocked ? 'OPEN' : (past ? '----' : 'ERR'));
    // ışıklar: jeneratör odası dışındaki floresanlar elektrik yoksa sönük (1986 başında sadece kısmi enerji)
  }

  _drawKeypad(text) {
    if (!this.keypadScreen) return;
    const { canvas, tex } = this.keypadScreen;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#031a08'; ctx.fillRect(0, 0, 128, 48);
    ctx.fillStyle = text === 'ERR' ? '#aa3322' : '#44ff77';
    ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 26);
    tex.needsUpdate = true;
  }

  setKeypadDisplay(text) { this._drawKeypad(text); }

  // Kapı açma isteği (oyuncu E ile)
  toggleDoor(id) {
    const d = this.doors[id];
    if (!d || id === 'blast') return false;
    if (d.locked) return false;
    d.open = !d.open;
    d.target = d.open ? d.openAngle : 0;
    d.collider.disabled = d.open;
    this.audio.creak(0.45);
    return true;
  }

  // -------------------------------------------------------------------------
  // Güncelleme
  // -------------------------------------------------------------------------
  // -------------------------------------------------------------------------
  // Claude Duet (22.12): 2026'da koğuşun bir köşesinde hareketsiz duran uzun bir figür.
  // Oyuncu yaklaşınca (6,5 m) ışıklar bir an söner ve figür yok olur; bir süre sonra
  // oyuncunun uzağında, başka bir köşede yeniden belirir. Saldırmaz: yalnızca izler.
  // -------------------------------------------------------------------------
  _buildWatcher() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x0b0908, roughness: 1 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 1.75, 8), mat); body.position.y = 0.95; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), mat); head.position.set(0.04, 1.98, 0); head.scale.set(0.9, 1.25, 0.95); head.rotation.z = 0.35; g.add(head);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.25, 6), mat); arm.position.set(s * 0.22, 1.05, 0); arm.rotation.z = s * 0.06; g.add(arm);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0xd8d0c0 }));
      eye.position.set(0.04 + s * 0.05, 2.0, 0.13); g.add(eye);
    }
    this.root.add(g);
    this.watcher = { g, spots: [[-7.6, 20.2], [7.3, 7.6], [-7.0, 5.0], [1.2, 0.3], [7.5, 18.8]], cool: 0, idx: -1 };
    this._placeWatcher(null);
  }

  _placeWatcher(playerPos) {
    const w = this.watcher; if (!w) return;
    const far = w.spots.map((p, i) => [p, i]).filter(([p, i]) => i !== w.idx && (!playerPos || Math.hypot(p[0] - playerPos.x, p[1] - playerPos.z) > 10));
    if (!far.length) { w.g.visible = false; w.cool = 8; return; }
    const [p, i] = far[Math.floor(Math.random() * far.length)];
    w.idx = i; w.g.position.set(p[0], 0, p[1]); w.g.visible = true;
  }

  _updateWatcher(dt, playerPos) {
    const w = this.watcher; if (!w || !playerPos) return;
    if (!w.g.visible) { w.cool -= dt; if (w.cool <= 0) this._placeWatcher(playerPos); return; }
    // oyuncuya dön
    w.g.rotation.y = Math.atan2(playerPos.x - w.g.position.x, playerPos.z - w.g.position.z);
    if (Math.hypot(playerPos.x - w.g.position.x, playerPos.z - w.g.position.z) < 6.5) {
      w.g.visible = false; w.cool = 35 + Math.random() * 40;
      this.blackout = Math.max(this.blackout || 0, 0.45);
      this.audio.creak?.(0.35);
    }
  }

  update(dt, t, playerPos) {
    const past = this.era === 'past';
    // kapı animasyonları
    for (const d of Object.values(this.doors)) {
      if (d.id === 'blast') {
        const target = this.state.blastOpen ? 1 : 0;
        if (Math.abs(d.slide - target) > 0.001) {
          d.slide += Math.sign(target - d.slide) * dt * 0.35;
          d.slide = THREE.MathUtils.clamp(d.slide, 0, 1);
          d.left.position.x = -0.75 - d.slide * 1.45;
          d.right.position.x = 0.75 + d.slide * 1.45;
        }
        d.collider.disabled = d.slide > 0.6;
        continue;
      }
      d.angle += (d.target - d.angle) * Math.min(1, dt * 4);
      d.pivot.rotation.y = d.angle;
      d.collider.disabled = d.open || Math.abs(d.angle) > 0.6;
    }
    // kasa kapağı: elektrik gelince aralanır
    if (this.lockerDoor) {
      const targetY = this.state.powerOn ? 0.75 : 0;
      this.lockerDoor.position.y += (targetY - this.lockerDoor.position.y) * Math.min(1, dt * 2);
      this.lockerDoor.rotation.x = this.lockerDoor.position.y * 0.3;
    }

    // ışık titremesi
    const blackout = this.blackout > 0;
    if (blackout) this.blackout -= dt;
    for (const f of this.flickerLights) {
      let k = 1;
      if (f.flicker === 'hard') {
        const n = Math.sin(t * 31 + f.phase) * Math.sin(t * 7.3 + f.phase * 2);
        k = n > 0.55 ? 0.15 : (Math.random() < 0.03 ? 0.3 : 1);
      } else if (f.flicker === 'soft') {
        k = 0.9 + Math.sin(t * 2.1 + f.phase) * 0.08 + (Math.random() < 0.01 ? -0.5 : 0);
      } else if (f.flicker === 'dead') {
        k = Math.random() < 0.015 ? 0.8 : 0.05;
      }
      // elektrik kesintisi jumpscare sırasında
      if (blackout) k *= Math.random() < 0.5 ? 0.0 : 0.1;
      f.light.intensity = f.base * k;
      f.tube.material.emissiveIntensity = 1.2 * k;
    }
    for (const e of this.emergencyLights) {
      // yavaş dönen alarm hissi
      let k = 0.55 + 0.45 * Math.max(0, Math.sin(t * 1.7 + e.phase));
      // Claude Duet: lambalar ara sıra cızırdayıp birkaç saniye tamamen söner (karanlık cepler)
      if (e.deadFor > 0) { e.deadFor -= dt; k = Math.random() < 0.04 ? 0.6 : 0; }
      else if (Math.random() < dt * 0.035) { e.deadFor = 1 + Math.random() * 3.5; this.audio.sparkCrackle?.(0.18, Math.random() * 2 - 1); }
      if (blackout) k *= Math.random() < 0.5 ? 0 : 0.15;
      e.light.intensity = e.base * k;
    }
    this._updateWatcher(dt, playerPos);

    for (const fn of this.anim) fn(t);

    // toz
    if (this.dust) {
      this.dust.rotation.y += dt * 0.01;
      this.dust.position.y = Math.sin(t * 0.2) * 0.05;
    }
    if (this.rain) {
      const arr = this.rain.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] -= dt * 7;
        if (arr[i] < 0) arr[i] = 4;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    // yankı titreşimi
    if (this.echo && this.echo.visible) {
      this.echoMat.opacity = 0.16 + Math.sin(t * 5) * 0.06 + (Math.random() < 0.05 ? 0.15 : 0);
    }
  }

  // Oyuncunun yakınındaki kapıyı bul (E ile açmak için)
  nearestDoor(pos, maxDist = 2.0) {
    let best = null, bd = maxDist;
    for (const d of Object.values(this.doors)) {
      if (d.id === 'blast') continue;
      const p = d.pivot.position;
      const dist = Math.hypot(p.x - pos.x, p.z - pos.z);
      // kapı genişliği kadar tolerans
      if (dist < bd + 0.8) { if (dist < bd + 0.8 && (!best || dist < best.dist)) best = { door: d, dist }; }
    }
    return best ? best.door : null;
  }

  spawnPoint() {
    return { x: 0.5, z: 18.5, yaw: 0 }; // girişe yakın, koridora (kuzeye, -z) bakar
  }
}
