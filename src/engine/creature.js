// ============================================================================
// src/engine/creature.js — "NÖBETÇİ": kovalayan varlık (Claude Duet)
//
// Nöbetçi, 1986'daki deneyin koğuşta bıraktığı şeydir. Bedeni 2026'da yaşar:
// 2026 oyuncusunu devriye gezerek arar, ışığı ve koşma sesini duyar, görünce kovalar.
// 1986'da yalnızca "yankısı" görünür: aynı noktada soluk, titreyen bir gölge.
// Böylece 1986 oyuncusu gözcü olur ve telsizle uyarır ("Koridorda!").
//
// Adil korku (TASARIM.md §4): yakalanmak ilerlemeyi silmez. Yüz jumpscare'i,
// ardından 2026 oyuncusu Kabul Salonu'nda uyanır; varlık bir süre geri çekilir.
//
// Otorite: varlığı 2026 oyuncusunun tarayıcısı simüle eder ve konumunu
// `{ t: 'creature', ... }` mesajıyla 5 Hz'de gönderir. 1986 tarafı yalnızca çizer.
// ============================================================================
import * as THREE from 'three';
import { NODES_CH2 } from '../world/chapter2.js';
import { NODES_CH3 } from '../world/chapter3.js';
import { NODES_CH4 } from '../world/chapter4.js';
import { NODES_CH5, anchorsStable } from '../world/chapter5.js';
import { creatureSkinTexture, patientGownTexture } from './textures.js';
import { monsterSkin, monsterize } from './monster.js';
import { buildDeer } from './deer.js';
import { clone as skClone } from '../../vendor/three-addons/utils/SkeletonUtils.js';

// Bölüm 1 yol ağı (x, z). Kapı boşluklarından geçen düğümler.
const NODES_CH1 = {
  R5: [0, 18], R0: [0, 12.5], RW: [-5.5, 14], RE: [5.5, 14],
  A: [0, 9],                                   // kabul -> koridor kapısı
  C1: [0, 7], C2: [0, 4.2], C3: [0, 0.8],      // karantina koridoru
  PD: [3, 4.2], P1: [6, 4.2], P2: [6.2, 1.2], P3: [6.2, 7.2], // hasta odası 104
  E1: [0, -3], E2: [0, -8],                    // çıkış holü (yalnızca kapı açıkken)
};
const EDGES_CH1 = [
  ['R5', 'R0'], ['R0', 'RW'], ['R0', 'RE'], ['RW', 'R5'], ['RE', 'R5'], ['R0', 'A'],
  ['A', 'C1'], ['C1', 'C2'], ['C2', 'C3'], ['C2', 'PD'], ['PD', 'P1'], ['P1', 'P2'], ['P1', 'P3'],
  ['C3', 'E1'], ['E1', 'E2'],
];
const PATROL_POINTS = ['R5', 'RW', 'RE', 'C1', 'C3', 'P1', 'P2', 'P3', 'R0'];

// Bölüm profilleri: yol ağı, uyanma, son kovalamaca ve kaçış koşulları
const CHAPTERS = {
  1: {
    nodes: NODES_CH1, edges: EDGES_CH1, patrol: PATROL_POINTS, home: 'P2', exitNodes: ['E1', 'E2'],
    wakeAfter: (s) => (s.generatorUnlocked ? 25 : null), maxDormant: 150,
    rageOn: (s) => !!s.blastOpen, escaped: (s) => !!(s.escaped && s.escaped.future),
    gonePoint: [0, 0.6], rageSpawn: (pz) => (pz > 3 ? 'R0' : 'C1'),
    wakeMsg: 'Uzakta bir şey yere düştü. Sonra... adım sesleri. Biri yürüyor.',
    echoMsg: 'Bir an... koridorda uzun, eğri bir gölge. Burada değil — sanki kırk yıl sonrasında. Arkadaşını uyar!',
  },
  2: {
    // Bölüm 2: kenarlar görüş hattıyla otomatik kurulur (raflar ve su yolu değiştirir)
    nodes: NODES_CH2, edges: null, patrol: Object.keys(NODES_CH2).filter((k) => !['EL', 'C1'].includes(k)), home: 'A2W', exitNodes: [],
    wakeAfter: (s) => (s.ch2 && s.ch2.cardCatalogRead ? 20 : null), maxDormant: 100,
    rageOn: (s) => !!(s.ch2 && s.ch2.vaultSyncRevealed), escaped: (s) => !!(s.ch2 && s.ch2.reachedCore && s.ch2.reachedCore.future),
    gonePoint: [0, -6.5], rageSpawn: (pz) => (pz > 1 ? 'H0' : 'AN'),
    wakeMsg: 'Suyun içinde bir şey kımıldadı. Rafların arasından ıslak, ağır adımlar geliyor.',
    echoMsg: 'Rafların arasında uzun, eğri bir gölge... sanki diz boyu suda yürüyor. Kırk yıl sonrasında. Arkadaşını uyar!',
    leakStart: 'PD',
  },
  3: {
    // Bölüm 3 — Kronobiyoloji Laboratuvarı: evi karanlık Işık Odası. 1986'nın ton jeneratörü ve halojeni onu çeker:
    // ton açıkken her 8 sn'de bir Ses Odası'na, ışık açıkken Işık Odası'na yönelir (iki oyuncu bunu yem olarak kullanır).
    nodes: NODES_CH3, edges: null, patrol: Object.keys(NODES_CH3).filter((k) => !['entry', 'chamber'].includes(k)), home: 'lightE', exitNodes: [],
    wakeAfter: (s) => (s.ch3 && (s.ch3.sleepPassed || s.ch3.toneOn || s.ch3.lightOn || s.ch3.intercomCount) ? 12 : null), maxDormant: 110,
    rageOn: (s) => !!(s.ch3 && s.ch3.resonatorDone), escaped: (s) => !!(s.ch3 && s.ch3.reachedChamber && s.ch3.reachedChamber.future),
    gonePoint: [0, 5.5], rageSpawn: (pz) => (pz > -3 ? 'hallMid' : 'hallC'),
    noise: (s) => {
      const c = s.ch3; if (!c) return null;
      const slot = Math.floor(Date.now() / 8000);
      if (c.toneOn) return { key: 'tone' + slot, point: NODES_CH3.soundMid };
      if (c.lightOn) return { key: 'light' + Math.floor(slot / 2), point: NODES_CH3.lightW };
      return null;
    },
    wakeMsg: 'Işık Odası\'nın karanlığında bir şey cama yaslandı. Sonra soğuk zeminde çıplak ayak sesleri.',
    echoMsg: 'Gözlem camının ardında uzun, eğri bir gölge: laboratuvarda dolaşıyor, kırk yıl sonrasında. Arkadaşını uyar!',
    leakStart: 'soundMid',
  },
  4: {
    // Bölüm 4 — Mühürlü Koğuşlar: gizlilik bölümü. 2026'da koridorda avlanır; Hücre 0 enkaz yüzünden ona kapalı.
    nodes: NODES_CH4, edges: null, patrol: ['K1', 'K2', 'K3', 'K4', 'K5', 'NS', 'NW', 'MS', 'ME', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6'], home: 'K5', exitNodes: [],
    wakeAfter: (s) => (s.ch4 && s.ch4.legendRead ? 15 : null), maxDormant: 60,
    rageOn: () => false, escaped: (s) => !!(s.ch4 && s.ch4.reachedHeart && s.ch4.reachedHeart.future),
    gonePoint: [0, -6], rageSpawn: () => 'K1',
    // yanlış hücre açılınca 1986'daki çığlıklar 2026'da onu hemşire istasyonuna çeker
    noise: (s) => (s.ch4 && s.ch4.wrongCells ? { key: s.ch4.wrongCells, point: NODES_CH4.NS } : null),
    wakeMsg: 'Koridorun karanlığında bir hücre kapısı kendi kendine titredi. Sonra yavaş, sürüklenen adımlar.',
    echoMsg: 'Koridorda, hücrelerin önünde uzun bir gölge yürüyor. Kapıların gözetleme camlarına tek tek bakıyor. Kırk yıl sonrasında. Arkadaşını uyar!',
    leakStart: 'K1',
  },
  5: {
    // Bölüm 5 — Kırığın Kalbi: her kararlı çapa Orhan'ı biraz daha uyandırır
    nodes: NODES_CH5, edges: null, patrol: Object.keys(NODES_CH5).filter((k) => k !== 'ST'), home: 'N0', exitNodes: [],
    wakeAfter: (s) => (anchorsStable(s.ch5) >= 1 ? 4 : null), maxDormant: 1e9,
    rageOn: (s) => anchorsStable(s.ch5) >= 2 && !(s.ch5 && s.ch5.ending), escaped: (s) => !!(s.ch5 && s.ch5.ending),
    gonePoint: [0, -9.5], rageSpawn: () => 'N0',
    noise: (s) => (s.ch5 ? { key: anchorsStable(s.ch5), point: [0, -4] } : null),
    wakeMsg: 'Çekirdeğin ışığı bir an söndü. Karanlıkta, sütunun öbür tarafında biri doğruldu.',
    echoMsg: 'Çekirdeğin etrafında uzun bir gölge dönüyor, çapaları tek tek koklar gibi. Kırk yıl sonrasında. Arkadaşını uyar!',
    leakStart: 'N0',
  },
};

const SPEED = { patrol: 1.25, investigate: 2.1, search: 1.7, chase: 3.55, rage: 3.95, sniff: 2.3 };
const RADIUS = 0.34;
const CATCH_DIST = 0.95;
const NET_HZ = 5;

export class Stalker {
  /**
   * @param {object} d
   * @param {THREE.Scene} d.scene
   * @param {import('./audio.js').HorrorAudio} d.audio
   * @param {{colliders:Array}} d.world
   * @param {import('./jumpscare.js').JumpscareDirector} d.jumpscare
   * @param {THREE.Camera} d.camera
   * @param {(msg:object)=>void} d.send       ağa mesaj (online değilse boş)
   * @param {()=>void} d.onCatch             oyuncu yakalandı (main ışınlar)
   * @param {(text:string, sec?:number)=>void} d.say
   */
  constructor(d) {
    this.d = d;
    this._build();
    this.setChapter(1);
    this.reset(null);
  }

  /** Bölüm değişince main.js çağırır (önce setChapter, sonra reset). */
  setChapter(ch) {
    this.chapter = CHAPTERS[ch] ? ch : 1;
    this.P = CHAPTERS[this.chapter];
    this.nodes = { ...this.P.nodes }; // kopya: düğümler bu dünyanın engellerine göre kaydırılabilir (_fixNodes)
    this._nodesFor = null;
    this.adj = {};
    this._adjAt = -1;
    for (const k of Object.keys(this.nodes)) this.adj[k] = [];
    if (this.P.edges) for (const [a, b] of this.P.edges) { this.adj[a].push(b); this.adj[b].push(a); }
  }

  // Otomatik yol ağı (Bölüm 2): birbirini gören ve 9 m'den yakın düğümler bağlanır. 1,5 sn'de bir yenilenir.
  _adjacency() {
    if (this.P.edges) return this.adj;
    if (this._adjAt >= 0 && this.t - this._adjAt < 1.5) return this.adj;
    this._adjAt = this.t;
    const keys = Object.keys(this.nodes);
    for (const k of keys) this.adj[k] = [];
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const [ax, az] = this.nodes[keys[i]], [bx, bz] = this.nodes[keys[j]];
      if (Math.hypot(ax - bx, az - bz) > 9) continue;
      if (this._los(ax, az, bx, bz, true)) { this.adj[keys[i]].push(keys[j]); this.adj[keys[j]].push(keys[i]); }
    }
    return this.adj;
  }

  /** Bölüm 2: pompa çalışınca Nöbetçi kısa süre 1986'ya fiziksel olarak sızar. */
  leak(seconds = 20) {
    this.leakUntil = this.t + seconds;
  }

  // ---------------------------------------------------------------- görünüm
  // Goji (21.12): basit geometrik yer tutucu yerine eklemli, gerçekçi Nöbetçi modeli.
  // Yapay zekâ, hareket ve ağ mantığına dokunulmadı; yalnızca görünüm ve animasyon değişti.
  // Model yerel +z yönüne bakar (yaw = atan2(dx, dz) ile uyumlu).
  _build() {
    const g = new THREE.Group();
    const skinTex = creatureSkinTexture();
    const gownTex = patientGownTexture();
    const skin = new THREE.MeshStandardMaterial({ map: skinTex.map, bumpMap: skinTex.bumpMap, bumpScale: 0.35, color: 0x716a5c, roughness: 0.55, metalness: 0 }); // Claude Duet 22.12: daha hasta, ıslak görünen deri
    const skinDark = new THREE.MeshStandardMaterial({ map: skinTex.map, color: 0x4a4038, roughness: 0.7 });
    const gown = new THREE.MeshStandardMaterial({
      map: gownTex.map, bumpMap: gownTex.bumpMap, bumpScale: 0.25, alphaMap: gownTex.alphaMap, alphaTest: 0.45,
      color: 0x6e6c5e, roughness: 0.96, side: THREE.DoubleSide,
    });
    const gownBack = new THREE.MeshStandardMaterial({ map: gownTex.map, color: 0x66655a, roughness: 0.96, side: THREE.DoubleSide });
    const hair = new THREE.MeshStandardMaterial({ color: 0x14110f, roughness: 1 });
    const socket = new THREE.MeshBasicMaterial({ color: 0x030202 });
    const mouth = new THREE.MeshBasicMaterial({ color: 0x0a0303 });
    const teeth = new THREE.MeshStandardMaterial({ color: 0xb9ad8a, roughness: 0.5 });
    const nail = new THREE.MeshStandardMaterial({ color: 0x3a3024, roughness: 0.4 });
    const strap = new THREE.MeshStandardMaterial({ color: 0x5a4a34, roughness: 0.9 });
    const band = new THREE.MeshStandardMaterial({ map: gownTex.map, color: 0x9a9482, roughness: 0.8 });
    // gözler: fener ışığında ıslak, soluk bir parıltı; kendi kendine çok hafif kızıl
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a0402, emissive: 0xff1a06, emissiveIntensity: 0.55, roughness: 0.55, metalness: 0 }); // karanlıkta iki sönük kızıl nokta (fenerde bembeyaz parlamasın)
    this.eyeMat = eyeMat;
    this.mats = [skin, skinDark, gown, gownBack, hair, socket, mouth, teeth, nail, strap, band, eyeMat];

    const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    // uzuv parçası: eklemden aşağı (-y) uzanan, hafif sivrilen uzuv
    const bone = (len, rTop, rBot, mat, parent, seg = 10) => {
      const m = mesh(new THREE.CapsuleGeometry(rTop, Math.max(0.01, len - rTop * 2), 3, seg), mat, parent, 0, -len / 2, 0);
      m.scale.set(1, 1, 0.92);
      if (rBot !== rTop) m.scale.x = (rTop + rBot) / (2 * rTop);
      return m;
    };

    // --- gövde kökü (nefes, kamburluk, sallanma burada)
    const body = new THREE.Group();
    g.add(body);
    this.body = body;

    // kalça
    const pelvis = mesh(new THREE.SphereGeometry(0.17, 12, 10), gown, body, 0, 0.98, 0);
    pelvis.scale.set(1.05, 0.75, 0.8);

    // göğüs kafesi: öne eğik, zayıf, kaburgaları belli
    const chest = new THREE.Group(); chest.position.set(0, 1.02, 0); chest.rotation.x = 0.2; body.add(chest);
    this.chest = chest;
    const rib = mesh(new THREE.SphereGeometry(0.2, 14, 12), skinDark, chest, 0, 0.36, 0.0);
    rib.scale.set(1.0, 1.55, 0.62);
    for (let i = 0; i < 5; i++) {
      const r = mesh(new THREE.TorusGeometry(0.15 - i * 0.006, 0.009, 5, 14, Math.PI), skin, chest, 0, 0.2 + i * 0.075, 0.075);
      r.rotation.x = Math.PI / 2 + 0.25; r.scale.set(1.05, 0.7, 1);
    }
    // köprücük kemikleri
    for (const s of [-1, 1]) {
      const cl = mesh(new THREE.CapsuleGeometry(0.014, 0.15, 2, 6), skin, chest, s * 0.1, 0.58, 0.085);
      cl.rotation.z = Math.PI / 2 + s * 0.12;
    }
    // omurga çıkıntıları (sırt)
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.018, 6, 5), skin, chest, 0.01, 0.12 + i * 0.085, -0.12);

    // önlük: gövdeyi saran, yırtık etekli kumaş (açık silindir) + arkadan açık sırt
    const gownBody = mesh(new THREE.CylinderGeometry(0.215, 0.27, 0.78, 16, 3, true, Math.PI * 0.78, Math.PI * 1.44), gown, chest, 0, 0.3, 0.0);
    gownBody.scale.set(1, 1, 0.78);
    const gownBackPanel = mesh(new THREE.CylinderGeometry(0.212, 0.25, 0.7, 12, 2, true, -Math.PI * 0.32, Math.PI * 0.64), gownBack, chest, 0, 0.33, -0.01);
    gownBackPanel.scale.set(1, 1, 0.8);
    // etek: kalçadan dizlere inen yırtık kumaş, yürürken hafifçe sallanır
    const skirtPivot = new THREE.Group(); skirtPivot.position.set(0, 1.0, 0); body.add(skirtPivot);
    this.skirt = skirtPivot;
    const skirt = mesh(new THREE.CylinderGeometry(0.25, 0.33, 0.62, 18, 3, true), gown, skirtPivot, 0, -0.31, 0);
    skirt.scale.set(1, 1, 0.82);
    // önlük bağları (sırtta)
    for (const yy of [0.5, 0.28]) {
      const tie = mesh(new THREE.BoxGeometry(0.26, 0.025, 0.012), gownBack, chest, 0, yy, -0.15);
      tie.rotation.z = (yy - 0.4) * 0.4;
    }
    // omuzdan sarkan yırtık kol parçaları
    for (const s of [-1, 1]) {
      const sleeve = mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.22, 10, 1, true), gown, chest, s * 0.25, 0.5, 0.0);
      sleeve.rotation.z = s * 0.25;
    }

    // --- boyun ve baş: uzun boyun, öne ve yana devrik
    const neck = new THREE.Group(); neck.position.set(0.0, 0.62, 0.03); chest.add(neck);
    this.neck = neck;
    const neckMesh = mesh(new THREE.CylinderGeometry(0.042, 0.062, 0.34, 8), skin, neck, 0, 0.15, 0.03);
    neckMesh.rotation.x = 0.35;
    // gırtlak
    mesh(new THREE.SphereGeometry(0.028, 8, 6), skin, neck, 0, 0.17, 0.075);
    // boyunda eski kısıtlama kayışı izi
    const collar = mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 14), strap, neck, 0, 0.08, 0.015);
    collar.rotation.x = Math.PI / 2 + 0.3;

    const head = new THREE.Group(); head.position.set(0, 0.33, 0.1); neck.add(head);
    this.head = head;
    const skull = mesh(new THREE.SphereGeometry(0.135, 18, 14), skin, head, 0, 0.02, 0);
    skull.scale.set(0.86, 1.22, 0.95);
    // çene: uzun, hafif açık
    const jaw = new THREE.Group(); jaw.position.set(0, -0.07, 0.02); head.add(jaw);
    this.jaw = jaw;
    const jawM = mesh(new THREE.SphereGeometry(0.09, 12, 10), skin, jaw, 0, -0.06, 0.035);
    jawM.scale.set(0.85, 0.9, 1.0);
    const mouthM = mesh(new THREE.SphereGeometry(0.06, 10, 8), mouth, head, 0, -0.1, 0.085);
    mouthM.scale.set(0.8, 1.1, 0.5);
    for (let i = 0; i < 6; i++) {
      const t = mesh(new THREE.ConeGeometry(0.006, 0.022, 4), teeth, head, (i - 2.5) * 0.016, -0.075, 0.112);
      t.rotation.x = Math.PI;
    }
    // elmacık kemikleri
    for (const s of [-1, 1]) {
      const ch = mesh(new THREE.SphereGeometry(0.04, 8, 6), skin, head, s * 0.075, -0.005, 0.085);
      ch.scale.set(1, 0.7, 0.7);
    }
    // çökük göz çukurları ve içindeki gözler
    this.eyes = [];
    for (const s of [-1, 1]) {
      const so = mesh(new THREE.SphereGeometry(0.043, 10, 8), socket, head, s * 0.052, 0.045, 0.1);
      so.scale.set(1, 1.15, 0.55); so.castShadow = false;
      const eye = mesh(new THREE.SphereGeometry(0.017, 10, 8), eyeMat, head, s * 0.052, 0.043, 0.112);
      eye.castShadow = false;
      this.eyes.push(eye);
      // kaş çıkıntısı
      const brow = mesh(new THREE.SphereGeometry(0.04, 8, 6), skinDark, head, s * 0.052, 0.088, 0.1);
      brow.scale.set(1.2, 0.35, 0.6);
    }
    // burun: çökmüş
    const nose = mesh(new THREE.ConeGeometry(0.02, 0.05, 6), skinDark, head, 0, -0.005, 0.125);
    nose.rotation.x = Math.PI * 0.55;
    // saç tutamları: seyrek, uzun, keçeleşmiş
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const len = 0.18 + ((i * 37) % 10) / 10 * 0.22;
      const strand = mesh(new THREE.CylinderGeometry(0.004, 0.012, len, 4), hair, head, Math.sin(a) * 0.1, 0.12 - len / 2 + 0.04, Math.cos(a) * 0.1 - 0.02);
      strand.rotation.x = Math.cos(a) * 0.25 + 0.1; strand.rotation.z = -Math.sin(a) * 0.25;
      strand.castShadow = false;
    }
    const scalp = mesh(new THREE.SphereGeometry(0.138, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), hair, head, 0, 0.03, -0.005);
    scalp.scale.set(0.88, 1.2, 0.97);

    // --- kollar: çok uzun, dirsekten kırık, uzun parmaklı; sol kol biraz daha uzun (asimetri)
    // --- bacaklar: ince, dizleri ters gibi bükük
    this.limbs = [];
    for (const s of [-1, 1]) {
      const longArm = s < 0;
      const shoulder = new THREE.Group(); shoulder.position.set(s * 0.235, 0.56, 0.0); chest.add(shoulder);
      mesh(new THREE.SphereGeometry(0.06, 10, 8), skin, shoulder);
      const upperLen = longArm ? 0.62 : 0.58;
      bone(upperLen, 0.04, 0.034, skin, shoulder);
      const elbow = new THREE.Group(); elbow.position.y = -upperLen; shoulder.add(elbow);
      mesh(new THREE.SphereGeometry(0.036, 8, 6), skin, elbow);
      const foreLen = longArm ? 0.66 : 0.6;
      bone(foreLen, 0.032, 0.026, skin, elbow);
      // bilekte hasta bilekliği
      if (s > 0) {
        const wb = mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.035, 10), band, elbow, 0, -foreLen + 0.08, 0);
      }
      const wrist = new THREE.Group(); wrist.position.y = -foreLen; elbow.add(wrist);
      const palm = mesh(new THREE.BoxGeometry(0.07, 0.1, 0.025), skin, wrist, 0, -0.05, 0);
      palm.rotation.x = 0.1;
      const fingers = [];
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Group(); f.position.set((i - 1.5) * 0.018, -0.1, 0.004); wrist.add(f);
        const fl = 0.13 + (i === 1 || i === 2 ? 0.035 : 0) + (longArm ? 0.015 : 0);
        mesh(new THREE.CapsuleGeometry(0.0085, fl, 2, 5), skin, f, 0, -fl / 2, 0);
        const tip = new THREE.Group(); tip.position.y = -fl; f.add(tip);
        mesh(new THREE.CapsuleGeometry(0.0065, fl * 0.7, 2, 5), skin, tip, 0, -fl * 0.35, 0);
        const n = mesh(new THREE.ConeGeometry(0.005, 0.035, 4), nail, tip, 0, -fl * 0.72, 0.002);
        n.rotation.x = Math.PI;
        f.rotation.x = 0.25; tip.rotation.x = 0.55;
        fingers.push({ f, tip });
      }
      const thumb = new THREE.Group(); thumb.position.set(s * 0.038, -0.03, 0.005); wrist.add(thumb);
      mesh(new THREE.CapsuleGeometry(0.009, 0.09, 2, 5), skin, thumb, 0, -0.05, 0);
      thumb.rotation.z = s * 0.7;

      // bacak
      const hip = new THREE.Group(); hip.position.set(s * 0.1, 0.96, 0); body.add(hip);
      bone(0.5, 0.062, 0.05, skin, hip);
      const knee = new THREE.Group(); knee.position.y = -0.5; hip.add(knee);
      mesh(new THREE.SphereGeometry(0.048, 8, 6), skin, knee);
      bone(0.48, 0.045, 0.034, skin, knee);
      const foot = mesh(new THREE.BoxGeometry(0.085, 0.045, 0.24), skinDark, knee, 0, -0.47, 0.07);
      foot.rotation.x = 0.05;
      for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.011, 5, 4), skinDark, knee, (i - 1.5) * 0.02, -0.475, 0.19);

      this.limbs.push({ shoulder, elbow, wrist, fingers, hip, knee, foot, s, longArm });
    }

    g.visible = false;
    this.mesh = g;
    this.animPhase = 0;
    this.moveAmt = 0;
    this.lastAnimPos = null;
    this.ghostMode = false;
    this.twitchT = 0;
    this.d.scene.add(g);
  }

  /**
   * Claude Duet (22.12): Goji'nin CC0 iskeletli modeli (assets/models/creature/, Quaternius ZombieSmooth).
   * Yüksek kalitede eski prosedürel gövdenin yerine geçer; Düşük'te çağrılmaz. Gerçek animasyonlar
   * (bekleme, yürüme, koşma, saldırı) oynar; ten koyulaştırılıp ıslak görünür, gözler kızıl yanar.
   */
  attachRigged(gltf) {
    if (!gltf || !gltf.scene || this.rig) return;
    if (gltf.scene.getObjectByName('C_Hip_J_00')) return this.attachDeer(gltf);
    const g = this.mesh;
    this._procParts = g.children.slice();
    const root = new THREE.Group();
    const model = skClone(gltf.scene); // kopya: sürünen figür aynı modelden kendi bedenini kurar
    model.scale.setScalar(0.3);
    root.add(model);
    const mats = [];
    // Claude Duet (22.12, Yunus: "bembeyaz bir insan gibi"): koyu, ıslak, çatlakları kızıl yanan deri
    const skin = monsterSkin();
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.castShadow = true;
      o.material = skin;
    });
    mats.push(skin);
    // gözler: baş kemiğine iki kızıl nokta
    let head = null;
    model.traverse((o) => { if (o.isBone && /head/i.test(o.name) && !head) head = o; });
    const eyes = [];
    this._procMatsN = this.mats.length;
    this.mats.push(...mats);
    for (const c of this._procParts) c.visible = false;
    g.add(root);
    this.rig = { root, model, mixer: new THREE.AnimationMixer(model), actions: {}, cur: null, eyes, head };
    for (const clip of gltf.animations || []) this.rig.actions[clip.name.replace(/^Zombie/, '').toLowerCase()] = this.rig.mixer.clipAction(clip);
    const a = this.rig.actions.attack; if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    this._playClip('idle', 0);
    // canavar bedeni: bekleme pozunda, dünya merkezinde kurulur (uzun kollar, pençeler, sırt kemikleri, yarık ağız, gözler)
    {
      const keepPos = g.position.clone(), keepRot = g.rotation.y;
      g.position.set(0, 0, 0); g.rotation.y = 0;
      this.rig.mixer.update(0); g.updateMatrixWorld(true);
      this.rig.monster = monsterize(model, { eyeMat: this.eyeMat, seed: 1986 });
      this.mats.push(...this.rig.monster.mats);
      g.position.copy(keepPos); g.rotation.y = keepRot; g.updateMatrixWorld(true);
    }
    if (this.ghostMode) this._setGhost(true, mats.length ? this.mats[0].opacity : 1);
  }

  /**
   * Claude Duet (22.12): Goji'nin gerçekçi yaratığı "The Human Deer" (ceeleste, CC-BY-4.0). Tek klibi çömelmiş
   * bekleme; yürüme, koşma ve saldırı deer.js'de kemiklerle yapılır. Gözler sönük kızıl.
   */
  attachDeer(gltf) {
    const g = this.mesh;
    this._procParts = g.children.slice();
    const keepPos = g.position.clone(), keepRot = g.rotation.y;
    g.position.set(0, 0, 0); g.rotation.y = 0; g.updateMatrixWorld(true);
    const d = buildDeer(gltf, { clone: skClone, height: 1.95, eyeMat: this.eyeMat, shadows: true, seed: 1986 });
    g.add(d.root);
    g.position.copy(keepPos); g.rotation.y = keepRot; g.updateMatrixWorld(true);
    this._procMatsN = this.mats.length;
    this.mats.push(...d.mats);
    for (const c of this._procParts) c.visible = false;
    this.rig = { root: d.root, model: d.model, mixer: d.mixer, actions: {}, cur: null, eyes: [], head: d.bones.C_Head, deer: d, attackT: 0 };
    if (this.ghostMode) this._setGhost(true, this.mats.length ? this.mats[0].opacity : 1);
  }

  /** İskeletli modeli kaldır, eski gövdeye dön (kalite Düşük'e çekilince) */
  detachRigged() {
    if (!this.rig) return;
    this.mesh.remove(this.rig.root);
    for (const c of this._procParts || []) c.visible = true;
    this.mats = this.mats.slice(0, this._procMatsN ?? this.mats.length);
    this.rig = null;
  }

  _playClip(name, fade = 0.3, timeScale = 1) {
    const R = this.rig; if (!R) return;
    const a = R.actions[name] || R.actions.walk; if (!a) return;
    a.timeScale = timeScale;
    if (R.cur === a) return;
    a.reset(); a.enabled = true; a.setEffectiveWeight(1);
    if (R.cur && fade > 0) a.crossFadeFrom(R.cur, fade, false);
    a.play();
    R.cur = a;
  }

  /** Yakalama anı: saldırı animasyonu */
  rigAttack() { if (this.rig && this.rig.deer) { this.rig.attackT = 1.2; return; } if (this.rig) this._playClip('attack', 0.12, 1.6); }

  _animateRig(rate, dt) {
    const mp = this.mesh.position;
    let moved = 0;
    if (this.lastAnimPos) moved = Math.hypot(mp.x - this.lastAnimPos.x, mp.z - this.lastAnimPos.z);
    this.lastAnimPos = { x: mp.x, z: mp.z };
    if (moved > 1.5) moved = 0;
    const speed = dt > 0 ? moved / dt : 0;
    const R = this.rig;
    if (R.deer) {
      if (R.attackT > 0) R.attackT -= dt;
      R.deer.update(dt, speed, R.attackT > 0 ? 'attack' : rate > 2 && speed > 0.6 ? 'run' : speed > 0.15 ? 'walk' : 'idle');
      return;
    }
    const attacking = R.cur === R.actions.attack && R.cur.isRunning();
    if (!attacking) {
      if (rate > 2 && speed > 0.6) this._playClip('run', 0.25, Math.max(0.7, Math.min(1.4, speed / 3.4)));
      else if (speed > 0.15) this._playClip('walk', 0.35, Math.max(0.6, Math.min(1.6, speed / 0.9)));
      else this._playClip('idle', 0.5, 1);
    }
    R.mixer.update(R.monster ? R.monster.timeWarp(dt) : dt);
    if (R.monster) R.monster.post(dt);
  }

  _setGhost(on, opacity = 1) {
    this.ghostMode = on;
    for (const m of this.mats) {
      m.transparent = true;
      m.opacity = opacity;
      m.depthWrite = !on;
    }
    // yankıda gözler sönük; bedende geri gelir
    if (this.eyeMat) this.eyeMat.emissiveIntensity = on ? 0.1 : 0.55;
  }

  // ---------------------------------------------------------------- yaşam döngüsü
  /** Oyun başlarken / lobiye dönerken. era: 'past' | 'future' | null */
  reset(era) {
    if (this.grab) { this.grab = null; this.d.jumpscare.rig = null; this.d.jumpscare.flashCap = null; }
    this.era = era;
    this.state = 'dormant';
    this.awakeAt = null;
    this.pos = new THREE.Vector2(...this.nodes[this.P.home]);
    this.stunT = 0; this.fall = 0; this._manualWake = false;
    this.leakUntil = 0;
    this.leakActive = false;
    this.searchPoints = [];
    this._noiseKey = 0;
    this.yaw = 0;
    this.path = [];
    this.target = null;
    this.lastSeen = null;
    this.lostTimer = 0;
    this.lookTimer = 0;
    this.cooldown = 0;
    this.stepAcc = 0;
    this.netAcc = 0;
    this.soundAcc = 3;
    this.remote = null;       // 1986 tarafı: ağdan gelen konum
    this.remoteSeen = 0;
    this.echoIntroShown = false;
    this.chaseSting = 0;
    this.rage = false;
    this.mesh.visible = false;
    this.t = 0;
  }

  /** Solo modda zaman değişince */
  setEra(era) {
    this.era = era;
    if (era === 'past') this.mesh.visible = false;
  }

  /** Varlığı erkenden uyandır (ör. 2026 oyuncusu 104'teki duvarı okuyunca) */
  _wakeDefault() {
    const P = this.P;
    this.state = 'patrol';
    this.pos.set(...this.nodes[P.home]);
    this._pickPatrol();
    this.d.audio.distantBang();
    setTimeout(() => this.d.audio.whisper(), 900);
    this.d.say(P.wakeMsg, 5);
  }

  wake(delay = 8) {
    this._manualWake = true; // elle (test) uyandırma: kurgulanmış sahne oynamaz
    if (this.state !== 'dormant') return;
    this.awakeAt = this.awakeAt === null ? this.t + delay : Math.min(this.awakeAt, this.t + delay);
  }

  // ---------------------------------------------------------------- ağ
  onNet(msg) {
    if (msg.caught) {
      // arkadaşın 2026'da yakalandı: telsizden uzak bir çığlık
      this.d.audio.radioStatic(0.6);
      this.d.audio.distantScream();
      return;
    }
    this.remote = msg;
    this.remoteSeen = performance.now();
  }

  /** Dışarıdan bir ses (ör. oyuncu telsizde bağırdı): kovalamıyorsa o noktaya bakmaya gider. */
  hearAt(x, z) {
    if (!this.mesh || this.state === 'chase' || this.state === 'dormant' || this.state === 'gone' || this.cooldown > 0) return false;
    this.state = 'investigate'; this._goTo(x, z, false); this.lookTimer = 4;
    return true;
  }

  // ---------------------------------------------------------------- yardımcılar
  _blocked(x, z, ignoreDoors = true) {
    for (const c of this.d.world.colliders) {
      if (c.disabled || c.prop) continue; // gerçekçi eşyalar (props.js) Nöbetçi'nin yolunu değiştirmez
      if (ignoreDoors && c.doorId && c.doorId !== 'blast') continue; // Nöbetçi kapılardan geçer
      const nx = Math.max(c.minX, Math.min(x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - nx, dz = z - nz;
      if (dx * dx + dz * dz < RADIUS * RADIUS) return true;
    }
    return false;
  }

  // İki nokta arasında görüş var mı (kapılar görüşü keser)
  _los(ax, az, bx, bz, ignoreDoors = false) {
    const dx = bx - ax, dz = bz - az;
    for (const c of this.d.world.colliders) {
      if (c.disabled || c.prop) continue;
      if (ignoreDoors && c.doorId && c.doorId !== 'blast' && c.doorId !== 'vault') continue;
      if (c.maxX - c.minX < 0.05 && c.maxZ - c.minZ < 0.05) continue;
      let t0 = 0, t1 = 1;
      const clip = (p, q) => {
        if (p === 0) return q >= 0;
        const r = q / p;
        if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
        else { if (r < t0) return false; if (r < t1) t1 = r; }
        return true;
      };
      if (clip(-dx, ax - c.minX) && clip(dx, c.maxX - ax) && clip(-dz, az - c.minZ) && clip(dz, c.maxZ - az)) {
        if (t0 < t1 && t1 > 0.02 && t0 < 0.98) return false;
      }
    }
    return true;
  }

  _nearestNode(x, z, allowExit) {
    let best = null, bd = Infinity;
    for (const [k, [nx, nz]] of Object.entries(this.nodes)) {
      if (!allowExit && this.P.exitNodes.includes(k)) continue;
      const d = (nx - x) ** 2 + (nz - z) ** 2;
      if (d < bd && this._los(x, z, nx, nz)) { bd = d; best = k; }
    }
    if (!best) for (const [k, [nx, nz]] of Object.entries(this.nodes)) { const d = (nx - x) ** 2 + (nz - z) ** 2; if (d < bd) { bd = d; best = k; } }
    return best;
  }

  _route(fromKey, toKey, allowExit) {
    const prev = { [fromKey]: null }; const q = [fromKey];
    while (q.length) {
      const k = q.shift();
      if (k === toKey) break;
      for (const n of this._adjacency()[k]) {
        if (!allowExit && this.P.exitNodes.includes(n)) continue;
        if (!(n in prev)) { prev[n] = k; q.push(n); }
      }
    }
    if (!(toKey in prev)) return [];
    const out = []; for (let k = toKey; k; k = prev[k]) out.unshift(k);
    return out.map((k) => new THREE.Vector2(...this.nodes[k]));
  }

  // Izgara tabanlı yol bulma (Bölüm 2): hareketli raflar ve enkaz yüzünden sabit kenarlar yetmiyor.
  // 0,4 m'lik ızgara (yalnızca rota istenince, en çok 1,5 sn'de bir) çarpışma kutularından yeniden hesaplanır; BFS + görüş hattıyla yumuşatma.
  _grid() {
    if (this._g && this.t - this._gridAt < 1.5 && this._g.world === this.d.world) return this._g;
    this._gridAt = this.t;
    const xs = Object.values(this.nodes).map((n) => n[0]), zs = Object.values(this.nodes).map((n) => n[1]);
    const step = 0.4, minX = Math.min(...xs) - 3, maxX = Math.max(...xs) + 3, minZ = Math.min(...zs) - 3, maxZ = Math.max(...zs) + 3;
    const W = Math.ceil((maxX - minX) / step) + 1, H = Math.ceil((maxZ - minZ) / step) + 1;
    const free = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) free[j * W + i] = this._blocked(minX + i * step, minZ + j * step, true) ? 0 : 1;
    this._g = { minX, minZ, step, W, H, free, world: this.d.world };
    return this._g;
  }

  _gridRoute(ax, az, bx, bz) {
    const g = this._grid();
    const cellOf = (x, z) => {
      const ci = Math.round((x - g.minX) / g.step), cj = Math.round((z - g.minZ) / g.step);
      let best = -1, bd = Infinity;
      for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) {
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= g.W || j >= g.H || !g.free[j * g.W + i]) continue;
        const d = di * di + dj * dj; if (d < bd) { bd = d; best = j * g.W + i; }
      }
      return best;
    };
    const a = cellOf(ax, az), b = cellOf(bx, bz);
    if (a < 0 || b < 0) return [new THREE.Vector2(bx, bz)];
    const prev = new Int32Array(g.W * g.H).fill(-1); prev[a] = a;
    const q = [a];
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi]; if (c === b) break;
      const i = c % g.W, j = (c - i) / g.W;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= g.W || nj >= g.H) continue;
        const n = nj * g.W + ni;
        if (!g.free[n] || prev[n] >= 0) continue;
        if (di && dj && (!g.free[j * g.W + ni] || !g.free[nj * g.W + i])) continue; // köşe kesme
        prev[n] = c; q.push(n);
      }
    }
    if (prev[b] < 0) return []; // ulaşılamıyor (ör. raflar yolu kapatmış)
    const cells = []; for (let c = b; c !== a; c = prev[c]) cells.unshift(c);
    const pts = cells.map((c) => { const i = c % g.W, j = (c - i) / g.W; return new THREE.Vector2(g.minX + i * g.step, g.minZ + j * g.step); });
    pts.push(new THREE.Vector2(bx, bz));
    // yumuşatma: görüş hattı olan en uzak noktaya atla
    const out = []; let cur = new THREE.Vector2(ax, az), k = 0;
    while (k < pts.length) {
      let far = k;
      for (let m = pts.length - 1; m > k; m--) if (this._walkable(cur.x, cur.y, pts[m].x, pts[m].y)) { far = m; break; } // gövde sığmalı (ince görüş çizgisi yetmez)
      out.push(pts[far]); cur = pts[far]; k = far + 1;
    }
    return out;
  }

  // gövdesiyle (yarıçap 0,34 m) düz yürünebilir mi; görüş çizgisi ince aralıktan geçse de gövde sığmayabilir
  _walkable(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.15));
    for (let k = 1; k <= n; k++) { const t = k / n; if (this._blocked(ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
    return true;
  }

  _goTo(x, z, allowExit) {
    if (this._los(this.pos.x, this.pos.y, x, z) && this._walkable(this.pos.x, this.pos.y, x, z)) { this.path = [new THREE.Vector2(x, z)]; return; }
    if (!this.P.edges) { this.path = this._gridRoute(this.pos.x, this.pos.y, x, z); return; }
    const a = this._nearestNode(this.pos.x, this.pos.y, allowExit);
    const b = this._nearestNode(x, z, allowExit);
    this.path = this._route(a, b, allowExit);
    this.path.push(new THREE.Vector2(x, z));
  }

  _step(speed, dt) {
    while (this.path.length && this.path[0].distanceTo(this.pos) < 0.35) this.path.shift();
    if (!this.path.length) return false;
    const tgt = this.path[0];
    const dx = tgt.x - this.pos.x, dz = tgt.y - this.pos.y;
    const len = Math.hypot(dx, dz) || 1;
    const mx = dx / len * speed * dt, mz = dz / len * speed * dt;
    const before = this.pos.clone();
    if (!this._blocked(this.pos.x + mx, this.pos.y)) this.pos.x += mx;
    if (!this._blocked(this.pos.x, this.pos.y + mz)) this.pos.y += mz;
    // takıldıysa bu hedefi atla
    if (before.distanceTo(this.pos) < speed * dt * 0.2) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > 0.6) { this.path.shift(); this.stuck = 0; } }
    else this.stuck = 0;
    const want = Math.atan2(dx, dz);
    let dy = want - this.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * Math.min(1, dt * 6);
    this.stepAcc += speed * dt;
    return true;
  }

  // Claude Duet (23.12): tabanca vuruşu. sec saniye yerde kalır; yakalayamaz, göremez
  stun(sec = 12) {
    if (this.era === 'past' || this.state === 'dormant' || this.state === 'gone' || this.cooldown > 0) return false;
    if (this.stunT > 0) { this.stunT = Math.max(this.stunT, sec * 0.5); return true; } // yerdeyken ikinci kurşun süreyi biraz uzatır
    this.stunT = sec; this.state = 'stunned'; this.path = []; this.lastSeen = null; this.sniff = null;
    const sp = this._spatial(this.d.camera ? this.d.camera.position.x : this.pos.x, this.d.camera ? this.d.camera.position.z : this.pos.y);
    this.d.audio.creatureShriek?.(0.75, sp.pan);
    this.d.sub?.('[Nöbetçi acıyla bağırıp yere yığıldı]', sp.pan);
    return true;
  }

  // Claude Duet (23.12): oyuncunun çıkardığı gürültü (kapı açıp kapatmak vb.): duyarsa oraya bakmaya gelir
  hearNoise(x, z, radius = 14) {
    if (this.era === 'past' || this.state === 'dormant' || this.state === 'chase' || this.state === 'sniff' || this.state === 'gone' || this.cooldown > 0) return false;
    if (Math.hypot(x - this.pos.x, z - this.pos.y) > radius) return false;
    this.state = 'investigate';
    this._goTo(x + (Math.random() - 0.5) * 1.5, z + (Math.random() - 0.5) * 1.5, false);
    this.lookTimer = 3 + Math.random() * 2;
    const sp = this._spatial(x, z);
    this.d.audio.creatureBreath?.(Math.max(0.12, sp.vol), this._spatial(x, z).pan, false);
    return true;
  }

  // Dolap: oyuncuyu dolaba girerken gördüyse (ya da yanından geçerken bir şey sezdiyse) kapının önüne gelir,
  // koklar, bir kez kapıya vurur, sonra vazgeçip uzaklaşır. Oyuncu o sırada dışarı çıkarsa onu görür.
  _sniffLogic(dt, c, lk, s) {
    if (this.state === 'dormant' || this.state === 'gone') return;
    if (lk && this.state !== 'sniff' && this.t > (this._sniffCd || 0)) {
      const dl = Math.hypot(lk.x - this.pos.x, lk.z - this.pos.y);
      const sawEnter = this.state === 'chase' && this.lastSeen && Math.hypot(this.lastSeen.x - lk.x, this.lastSeen.y - lk.z) < 4 && dl < 18;
      const passing = dl < 3.4 && (this.state === 'patrol' || this.state === 'search' || this.state === 'investigate') && Math.random() < dt * 0.5;
      if (sawEnter || passing) {
        this.state = 'sniff';
        const dur = sawEnter ? 6 + Math.random() * 3 : 3.5 + Math.random() * 2;
        this.sniff = { lk, t: dur, bangAt: dur * (0.35 + Math.random() * 0.3), banged: !sawEnter && Math.random() < 0.5, arrived: false, acc: 0 };
        this._goTo(lk.x + lk.nx * 1.0, lk.z + lk.nz * 1.0, !!s.blastOpen);
        this.lostTimer = 0;
      }
    }
    if (this.state !== 'sniff') return;
    const sn = this.sniff;
    const fx = sn.lk.x + sn.lk.nx * 1.0, fz = sn.lk.z + sn.lk.nz * 1.0;
    if (!lk || lk.id !== sn.lk.id) {
      // oyuncu dolaptan çıktı: görüş kuralları (aşağıda) yakalarsa kovalar; yoksa çevrede arar
      this._sniffCd = this.t + 6;
      this._startSearch(new THREE.Vector2(fx, fz), 2.5);
      return;
    }
    if (!sn.arrived && (Math.hypot(this.pos.x - fx, this.pos.y - fz) < 0.55 || !this.path.length)) { sn.arrived = true; this.path = []; }
    if (!sn.arrived) return;
    // kapıya dön
    const want = Math.atan2(sn.lk.x - this.pos.x, sn.lk.z - this.pos.y);
    let dy = want - this.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * Math.min(1, dt * 4);
    sn.t -= dt; sn.acc -= dt;
    const sp = this._spatial(c.pos.x, c.pos.z);
    if (sn.acc <= 0) { sn.acc = 0.9 + Math.random() * 0.7; this.d.audio.creatureSniff?.(Math.max(0.35, sp.vol), sp.pan); }
    if (!sn.banged && sn.t < sn.bangAt) { sn.banged = true; this.d.onLockerBang?.(sn.lk); this.d.sub?.('[dolabın kapısına bir şey çarpıyor]', sp.pan); }
    if (sn.t <= 0) {
      // vazgeçti: uzak bir devriye noktasına gider, bir süre bu dolabı yeniden koklamaz
      this._sniffCd = this.t + 25;
      this.state = 'patrol';
      this.lastSeen = null;
      const far = this.P.patrol.map((k) => this.nodes[k]).filter((n) => Math.hypot(n[0] - fx, n[1] - fz) > 8);
      const tgt = far.length ? far[Math.floor(Math.random() * far.length)] : null;
      if (tgt) this._goTo(tgt[0], tgt[1], !!s.blastOpen);
      if (!this.path.length) this._pickPatrol();
      this.d.audio.creatureBreath?.(sp.vol * 0.7, sp.pan, false);
      this.d.sub?.('[ağır adımlar uzaklaşıyor]', sp.pan);
    }
  }

  // Son görülen yerin çevresinde 2-3 arama noktası seç (dolap arkaları, köşeler)
  _startSearch(center, secs = 4) {
    this.state = 'search';
    this.lookTimer = secs;
    this.searchPoints = [];
    if (!center) return;
    for (let tries = 0; tries < 40 && this.searchPoints.length < 3; tries++) {
      const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 3.2;
      const x = center.x + Math.cos(a) * r, z = center.y + Math.sin(a) * r;
      if (!this._blocked(x, z, false) && this._los(center.x, center.y, x, z)) this.searchPoints.push(new THREE.Vector2(x, z));
    }
  }

  _pickPatrol() {
    // Claude Duet (23.12): avlanır — devriyenin bir kısmında oyuncunun bulunduğu bölgeye doğru yürür (tam yerine değil)
    const pl = this._lastPlayer;
    if (pl && Math.random() < 0.45) {
      const near = this.P.patrol.map((k) => this.nodes[k]).filter((n) => { const d = Math.hypot(n[0] - pl.x, n[1] - pl.y); return d > 2.5 && d < 9; });
      if (near.length) { const n = near[Math.floor(Math.random() * near.length)]; this._goTo(n[0] + (Math.random() - 0.5), n[1] + (Math.random() - 0.5), false); if (this.path.length) return; }
    }
    // yolu bulunan bir devriye noktası seç (Bölüm 2'de rota bulunamayınca yerinde dikilip kalıyordu, 23.12)
    const keys = this.P.patrol;
    for (let tries = 0; tries < 6; tries++) {
      const k = keys[Math.floor(Math.random() * keys.length)];
      const [x, z] = this.nodes[k];
      if (Math.hypot(x - this.pos.x, z - this.pos.y) < 1.5) continue;
      this._goTo(x + (Math.random() - 0.5), z + (Math.random() - 0.5), false);
      if (this.path.length) return;
    }
    // hiçbirine yol yoksa yakında görüş hattındaki boş bir noktaya yürü
    for (let tries = 0; tries < 24; tries++) {
      const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 5;
      const x = this.pos.x + Math.cos(a) * r, z = this.pos.y + Math.sin(a) * r;
      if (!this._blocked(x, z) && this._los(this.pos.x, this.pos.y, x, z, true)) { this.path = [new THREE.Vector2(x, z)]; return; }
    }
  }

  // Ses: varlığa göre stereo konum ve uzaklık
  _spatial(px, pz) {
    const cam = this.d.camera;
    const dx = this.pos.x - px, dz = this.pos.y - pz;
    const dist = Math.hypot(dx, dz);
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const right = new THREE.Vector2(-fwd.z, fwd.x).normalize();
    const pan = dist > 0.01 ? Math.max(-1, Math.min(1, (dx * right.x + dz * right.y) / dist)) : 0;
    const vol = Math.max(0, 1 - dist / 16);
    return { pan, vol: vol * vol, dist };
  }

  // ---------------------------------------------------------------- güncelleme
  /**
   * @param {number} dt
   * @param {object} c { active, era, mode, state, pos:Vector3, running, moving, flashOn }
   */
  update(dt, c) {
    this.t += dt;
    if (this.grab) { this._animGrab(dt); return; }
    if (!c.active) return;
    if (c.era === 'past') {
      if (this.leakUntil > this.t) {
        if (!this.leakActive) {
          // sızıntı başlıyor: pompa odasının kapısından çıkar
          this.leakActive = true;
          this.cooldown = 0; this.lastSeen = null; this.searchPoints = [];
          const start = this.nodes[this.P.leakStart] || this.nodes[this.P.home];
          this.pos.set(start[0], start[1]);
          this.state = 'investigate';
          this._goTo(c.pos.x, c.pos.z, true);
          this.d.audio.screech(0.6);
          this.d.say('Pompanın gürültüsü… ve rafların arasından bir şey BU zamana sızdı. Saklan ya da kaç!', 5);
        }
        this._updateBody(dt, c, true);
        return;
      }
      if (this.leakActive) { this.leakActive = false; this.state = 'dormant'; this.mesh.visible = false; this.d.audio.whisper(); this.d.say('Gölge söndü. Kırk yıl sonrasına geri çekildi.', 4); }
      this._updateEcho(dt, c); return;
    }
    this._updateBody(dt, c, false);
  }

  _updateEcho(dt, c) {
    // 1986: 2026'daki varlığın yankısını göster (online). Solo modda yankı yok.
    this.d.audio.setTension?.(this.d.jumpscare.tension * 0.8);
    const fresh = this.remote && performance.now() - this.remoteSeen < 1500 && this.remote.st !== 'dormant';
    if (!fresh) { this.mesh.visible = false; return; }
    const r = this.remote;
    const dist = Math.hypot(r.x - c.pos.x, r.z - c.pos.z);
    const near = dist < 13;
    this.mesh.visible = near && Math.random() > 0.08;
    if (!near) return;
    // titreyen, yarı saydam gölge
    const flick = 0.18 + Math.sin(this.t * 13) * 0.05 + Math.random() * 0.08;
    this._setGhost(true, r.st === 'chase' ? flick * 1.6 : flick);
    this.mesh.position.set(r.x + (Math.random() - 0.5) * 0.04, 0, r.z);
    this.mesh.rotation.y = r.yaw;
    this._animate(r.st === 'chase' ? 3.5 : 1.2, dt);
    if (!this.echoIntroShown && dist < 9) {
      this.echoIntroShown = true;
      this.d.audio.whisper();
      this.d.say(this.P.echoMsg, 6);
    }
    this.soundAcc -= dt;
    if (this.soundAcc < 0) { this.soundAcc = 6 + Math.random() * 8; if (dist < 10) this.d.audio.whisper(); }
  }

  // Claude Duet (23.12, Yunus: "beni gördüğü halde hareket edemiyor"): devriye düğümü 2026'daki bir moloz/masa
  // engelinin içine düşmüştü; Nöbetçi orada doğup kıpırdayamıyor, engelin içinden görüşü de kesildiği için
  // oyuncuyu göremiyordu. Düğümler ve konum her dünyada boş zemine kaydırılır.
  _free(x, z, maxR = 3.5) {
    if (!this._blocked(x, z)) return [x, z];
    for (let r = 0.25; r <= maxR; r += 0.25) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
        if (!this._blocked(nx, nz) && !this._blocked(nx + 0.2, nz) && !this._blocked(nx - 0.2, nz) && !this._blocked(nx, nz + 0.2) && !this._blocked(nx, nz - 0.2)) return [nx, nz];
      }
    }
    return [x, z];
  }
  _fixNodes() {
    const w = this.d.world; if (!w || !w.colliders || !w.colliders.length) return;
    if (this._nodesFor === w.colliders && this._nodesN === w.colliders.length) return;
    this._nodesFor = w.colliders; this._nodesN = w.colliders.length;
    for (const k of Object.keys(this.P.nodes)) this.nodes[k] = this._free(...this.P.nodes[k]);
    this._adjAt = -1; // otomatik yol ağı yeniden kurulsun
  }

  _updateBody(dt, c, leak = false) {
    const s = c.state || {};
    this._fixNodes();
    if (this._blocked(this.pos.x, this.pos.y)) { const f = this._free(this.pos.x, this.pos.y); this.pos.set(f[0], f[1]); }
    const P = this.P;
    const px = c.pos.x, pz = c.pos.z;

    // uyanma: bölüme özel olaydan bir süre sonra ya da en geç maxDormant saniyede
    if (this.state === 'dormant' && !leak) {
      this.mesh.visible = false;
      const after = P.wakeAfter(s);
      if (this.awakeAt === null && after !== null) this.awakeAt = this.t + after;
      if (this.awakeAt === null && this.t > P.maxDormant) this.awakeAt = this.t;
      if (this.awakeAt !== null && this.t >= this.awakeAt) {
        // Claude Duet (23.12): bölümün kurgulanmış "geliş" sahnesi (setpieces.js) Nöbetçi'yi kendisi yerleştirir
        if (!this._manualWake && !this.leakActive && this.d.onWake?.(this.chapter)) { this.state = 'scripted'; this._scriptT = 0; this._net(dt); return; }
        this._wakeDefault();
      }
      this._net(dt);
      return;
    }
    if (this.state === 'scripted') { // sahne sürüyor: görünmez bekler; sahne 15 sn içinde yerleştirmezse olağan uyanış
      this.mesh.visible = false; this._scriptT += dt;
      if (this._scriptT > 15) this._wakeDefault();
      this._net(dt);
      return;
    }

    // bölüm finali: son kovalamaca (hızlanır, oyuncunun arkasından gelir)
    if (!leak && P.rageOn(s) && !this.rage && !P.escaped(s)) {
      this.rage = true;
      this.state = 'chase';
      this.cooldown = 0;
      this.lastSeen = new THREE.Vector2(px, pz);
      const spawn = this.nodes[P.rageSpawn(pz)];
      if (spawn && Math.hypot(this.pos.x - px, this.pos.y - pz) > 8) this.pos.set(...spawn);
      this.d.audio.distantScream();
    }
    if (!leak && P.escaped(s)) {
      // oyuncu kaçtı: eşikte durur
      if (this.state !== 'gone') { this.state = 'gone'; this._goTo(P.gonePoint[0], P.gonePoint[1], false); this.d.audio.screech(0.5); }
      this._step(SPEED.patrol, dt);
      this._place(dt, 1);
      this._net(dt);
      return;
    }

    if (this.cooldown > 0) { this.cooldown -= dt; this.mesh.visible = false; this._net(dt); return; }

    // Claude Duet (23.12): tabancayla vurulunca yere yığılır, 10-15 sn sonra doğrulur ve öfkeyle çevreyi arar
    if (this.stunT > 0 || (this.fall || 0) > 0.01) {
      if (this.stunT > 0) {
        this.stunT -= dt;
        this.fall = Math.min(1, (this.fall || 0) + dt * 3.2);
        this.groanAcc = (this.groanAcc ?? 2) - dt;
        const sp0 = this._spatial(px, pz);
        if (this.groanAcc < 0) { this.groanAcc = 2.5 + Math.random() * 2; this.d.audio.creatureBreath?.(sp0.vol * 0.8, sp0.pan, false); }
        if (this.stunT <= 0) { this.d.audio.creatureMoan?.(0.25 + sp0.vol * 0.4, sp0.pan); this.d.sub?.('[Nöbetçi homurdanarak doğruluyor]', sp0.pan); }
      } else {
        this.fall = Math.max(0, this.fall - dt / 1.6);
        if (this.fall <= 0.01) {
          this.fall = 0;
          this.state = 'search';
          this._startSearch(new THREE.Vector2(px, pz), 4); // kabaca oyuncunun olduğu yere bakar, tam yerini bilmez
          this.lookTimer = 4;
        }
      }
      this.path = [];
      this._place(dt, 1);
      this.mesh.rotation.z = this.fall * 1.35;
      this.mesh.position.y = -this.fall * 0.12;
      this._net(dt);
      return;
    }

    // bölüme özel gürültü olayı (ör. Bölüm 4'te yanlış açılan hücre): varlığı o noktaya çeker
    const nz = !leak && P.noise ? P.noise(s) : null;
    if (nz && nz.key !== this._noiseKey) {
      this._noiseKey = nz.key;
      if (this.state !== 'chase') { this.state = 'investigate'; this._goTo(nz.point[0], nz.point[1], false); this.lookTimer = 3; }
    }

    const dx = px - this.pos.x, dz = pz - this.pos.y;
    const dist = Math.hypot(dx, dz);
    (this._lastPlayer || (this._lastPlayer = new THREE.Vector2())).set(px, pz);
    const los = dist < 16 && this._los(this.pos.x, this.pos.y, px, pz);
    const lit = c.flashOn;
    // çömelmiş + saklanma noktasında (raf altı): fener kapalıysa yalnızca dibindeyken fark eder
    const hidden = c.crouching && !lit && (this.d.world.hideSpots || []).some((h) => Math.hypot(px - h.x, pz - h.z) < (h.r || 1.2));
    // Claude Duet (23.12): saklanma dolabının içindeki oyuncu görünmez, duyulmaz (Yunus: "saklanırsak o uzaklaşabilir")
    const lk = c.locker || null;
    let sees;
    if (lk) sees = false;
    else if (hidden) sees = los && dist < 1.2;
    else if (c.crouching) sees = los && (dist < 2.8 || (lit && dist < 15) || (c.moving && dist < 5));
    else sees = los && (dist < 4.5 || (lit && dist < 15) || (c.moving && dist < 8));
    // suda her adım şapırdar: daha uzaktan duyulur
    const wet = !!c.inWater;
    const hears = !lk && (c.running && dist < (wet ? 15 : 11)) || (c.moving && !c.crouching && dist < (wet ? 7 : 3.5)) || (c.moving && c.crouching && wet && dist < 3);

    this._sniffLogic(dt, c, lk, s);

    if (sees) {
      if (this.state !== 'chase') {
        this._chaseRouted = false;
        this.chaseSting = 1;
        this.d.audio.screech(0.35);
        const sh = this._spatial(px, pz); // Claude Duet: seni gördüğü an çığlık atar
        this.d.audio.creatureShriek?.(0.25 + 0.35 * Math.max(0, 1 - sh.dist / 20), sh.pan);
        this.d.sub?.('[Nöbetçi çığlık atıyor]', sh.pan);
        this.d.jumpscare.tension = Math.min(1, this.d.jumpscare.tension + 0.3);
      }
      this.state = 'chase';
      this.lastSeen = new THREE.Vector2(px, pz);
      this.lostTimer = 0;
      // Claude Duet (23.12): arada bir engel (masa, korkuluk, raf) varsa dümdüz duvara yürüyüp takılmasın, etrafından dolaşsın
      const wasChase = this._chaseRouted;
      this._chaseRouted = true;
      const age = this.t - (this._routeAt ?? -99);
      if (this._walkable(this.pos.x, this.pos.y, px, pz)) this.path = [this.lastSeen.clone()];
      else if (!wasChase || !this.path.length || age > 0.6 || age < 0) { this._routeAt = this.t; this._goTo(px, pz, !!s.blastOpen); }
    } else if (this.state === 'chase') {
      this.lostTimer += dt;
      if (!this.path.length && this.lastSeen) this._goTo(this.lastSeen.x, this.lastSeen.y, !!s.blastOpen);
      if (this.lostTimer > (this.rage ? 9 : 5)) this._startSearch(this.lastSeen, 3);
    } else if (hears && this.state !== 'search') {
      this.state = 'investigate';
      this._goTo(px, pz, !!s.blastOpen);
    }

    // hareket
    let speed = SPEED[this.state] || SPEED.patrol;
    if (this.state === 'chase' && this.rage) speed = SPEED.rage;
    const selfWet = this.d.world.inWater ? this.d.world.inWater({ x: this.pos.x, z: this.pos.y }) : false;
    if (selfWet) speed *= 0.72;   // suda yavaşlar
    if (leak) speed *= 0.92;      // sızıntıda biraz daha yavaş (1986 oyuncusu kaçabilsin)
    const moved = this._step(speed, dt);
    if (!moved && this.state === 'search' && this.searchPoints && this.searchPoints.length) {
      // bir sonraki arama noktasına git, varınca kısa bir süre etrafına bak
      const p = this.searchPoints.shift();
      this._goTo(p.x, p.y, !!s.blastOpen);
      this.lookTimer = Math.max(this.lookTimer, 1.5);
    } else if (!moved) {
      if (this.state === 'investigate' || this.state === 'search') {
        this.lookTimer -= dt;
        this.yaw += Math.sin(this.t * 1.7) * dt * 1.5; // etrafına bakınır
        if (this.lookTimer <= 0) { this.state = 'patrol'; this._pickPatrol(); }
      } else if (this.state === 'patrol') {
        this.lookTimer = 1.5 + Math.random() * 3;
        this.state = 'search';
        this.searchPoints = [];
      } else if (this.state === 'chase' && this.lastSeen) {
        this._startSearch(this.lastSeen, 3);
      }
      if (this.state === 'investigate' && this.lookTimer <= 0) this.lookTimer = 3;
    }

    // yakalama
    if (dist < CATCH_DIST && this.state === 'chase' && !lk) this._catch(c, leak);

    // ses ve gerilim
    const sp = this._spatial(px, pz);
    const stride = this.state === 'chase' ? 1.4 : 1.1;
    if (this.stepAcc > stride) {
      this.stepAcc = 0;
      if (sp.vol > 0.01) {
        this.d.audio.creatureStep?.(sp.vol * (this.state === 'chase' ? 1 : 0.6), sp.pan);
        if (selfWet) this.d.audio.waterStep?.(sp.vol * 0.8, sp.pan);
      }
    }
    this.soundAcc -= dt;
    if (this.soundAcc < 0) {
      this.soundAcc = this.state === 'chase' ? 1.6 + Math.random() : 4 + Math.random() * 6;
      if (sp.vol > 0.02) this.d.audio.creatureBreath?.(sp.vol, sp.pan, this.state === 'chase');
    }
    // Claude Duet: avlanırken ara sıra koridorların içinden uzun bir inleme (uzaktan da duyulur)
    this.moanAcc = (this.moanAcc ?? 8 + Math.random() * 8) - dt;
    if (this.moanAcc < 0) {
      this.moanAcc = 14 + Math.random() * 14;
      const far = Math.max(0, 1 - dist / 26);
      if (this.state !== 'chase' && far > 0.05) { this.d.audio.creatureMoan?.(0.08 + far * far * 0.35, sp.pan); if (far > 0.25) this.d.sub?.('[uzakta bir inleme]', sp.pan); }
    }
    // Claude Duet (23.12): görünmeden önce duvarların içinden sesler: arada duvar varken boğuk sürtünme/tırmalama
    this.wallAcc = (this.wallAcc ?? 10 + Math.random() * 10) - dt;
    if (this.wallAcc < 0) {
      this.wallAcc = 11 + Math.random() * 14;
      if (!los && dist > 4 && dist < 15 && this.state !== 'chase') {
        const v = 0.1 + Math.max(0, 1 - dist / 15) * 0.3;
        if (!this.d.audio.playFx?.('yaratik/nobetci-boynuz-', { vol: v, pan: sp.pan, lowpass: 650, rate: 0.85 + Math.random() * 0.1, maxDur: 2.5 })) this.d.audio.creatureScrape?.(v, sp.pan);
        this.d.sub?.('[duvarın içinde bir şey sürtünüyor]', sp.pan);
      }
    }
    // Claude Duet (23.12): gerçek kayıtlar — yakındayken ara sıra eklem/kemik çıtırtısı, boynuzun duvara sürtünmesi
    this.crackAcc = (this.crackAcc ?? 5 + Math.random() * 6) - dt;
    if (this.crackAcc < 0 && this.state !== 'dormant' && this.mesh && this.mesh.visible) {
      this.crackAcc = 6 + Math.random() * 9;
      const close = Math.max(0, 1 - dist / 16);
      if (close > 0.05) { if (Math.random() < 0.65) this.d.audio.creatureCrack?.(0.15 + close * 0.45, sp.pan); else this.d.audio.creatureScrape?.(0.12 + close * 0.35, sp.pan); }
    }
    const near = Math.max(0, 1 - dist / 12);
    this.d.jumpscare.tension = Math.max(this.d.jumpscare.tension, near * 0.9);
    this.d.audio.setTension?.(Math.max(this.d.jumpscare.tension, near));

    this._place(dt, 1);
    this._net(dt);
  }

  _catch(c, leak = false) {
    // Yunus (24.12): "karakterler yakaladığında o karakter kendi yüzüyle ekrana saldırmalı". Rastgele bir yüz
    // değil: Nöbetçi'nin kendisi seni kendine çevirir, kafası kameranın dibine atılır, sonra karanlık.
    this.d.send({ t: 'creature', caught: true });
    this.d.jumpscare.trigger({ kind: 'body', intensity: 1, broadcast: false, force: true, duration: 1.05 });
    this.d.audio.playFx?.('yaratik/nobetci-boynuz-', { vol: 0.9, rate: 0.8, maxDur: 1.5 });
    this.state = 'patrol';
    this.lastSeen = null;
    this.cooldown = 18;
    if (leak) this.leakUntil = 0; // sızıntı yakalayınca biter
    const cam = this.d.camera.position;
    this.mesh.position.set(this.pos.x, 0, this.pos.y); this.mesh.rotation.set(0, 0, 0); this.mesh.updateMatrixWorld(true);
    const hw = new THREE.Vector3();
    if (this.rig && this.rig.head) this.rig.head.getWorldPosition(hw); else hw.set(this.pos.x, 1.78, this.pos.y);
    const headLocal = this.mesh.worldToLocal(hw.clone());
    let ux = this.pos.x - cam.x, uz = this.pos.y - cam.z; const ul = Math.hypot(ux, uz);
    if (ul < 0.05) { const f = new THREE.Vector3(); this.d.camera.getWorldDirection(f); ux = f.x; uz = f.z; } else { ux /= ul; uz /= ul; }
    this.grab = { t: 0, ux, uz, headLocal, from: new THREE.Vector3(this.pos.x, 0, this.pos.y), done: false };
    this.path = [];
    this.rigAttack();
  }

  // yakalama atılışı: önce bir an tam boy karşında, sonra kafası kameranın 40 cm önüne
  _animGrab(dt) {
    const A = this.grab, m = this.mesh, cam = this.d.camera.position;
    A.t += dt;
    const yaw = Math.atan2(-A.ux, -A.uz); // yüzü sana dönük
    const hl = A.headLocal.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const near = 0.6 - Math.min(0.12, Math.max(0, A.t - 0.3) * 0.18);
    const H = new THREE.Vector3(cam.x + A.ux * near, cam.y - 0.03, cam.z + A.uz * near);
    const to = H.clone().sub(hl);
    const k = A.t < 0.14 ? 0 : Math.min(1, (A.t - 0.14) / 0.16);
    const e = k * k * (3 - 2 * k);
    m.visible = true; this._setGhost(false, 1);
    m.position.lerpVectors(A.from, to, e);
    if (e > 0.99) { m.position.x += (Math.random() - 0.5) * 0.03; m.position.y += (Math.random() - 0.5) * 0.025; }
    m.rotation.set(0, yaw, 0);
    if (this.rig && this.rig.deer) this.rig.attackT = Math.max(this.rig.attackT, 0.5);
    this._animate(3.5, dt);
    m.updateMatrixWorld(true);
    const hw = new THREE.Vector3();
    if (this.rig && this.rig.head) this.rig.head.getWorldPosition(hw); else hw.copy(m.position).add(hl);
    this.d.onGrab?.(hw); // oyuncunun bakışı kafaya kilitlenir
    // soğuk, alttan bir ışık: yüzü karanlıktan seçilsin
    this.d.jumpscare.rig = { pos: hw.clone().add(new THREE.Vector3(-A.ux * 0.4, -0.3, -A.uz * 0.4)), color: 0xa8b4c4, intensity: 2.6 };
    this.d.jumpscare.flashCap = 0.6;
    if (A.t >= 1.05 && !A.done) {
      A.done = true; this.grab = null;
      this.mesh.visible = false;
      this.d.jumpscare.rig = null; this.d.jumpscare.flashCap = null;
      this.pos.set(...this.nodes[this.P.home]); // en uzak devriye noktasına çekil
      this.d.onCatch();
    }
  }

  _place(dt, opacity) {
    this.mesh.visible = true;
    this._setGhost(false, opacity);
    // seğiren, insan olmayan hareket
    const jitter = Math.random() < 0.04 ? 0.06 : 0;
    this.mesh.position.set(this.pos.x + (Math.random() - 0.5) * jitter, 0, this.pos.y + (Math.random() - 0.5) * jitter);
    this.mesh.rotation.y = this.yaw;
    this.mesh.rotation.z = 0;
    this._animate(this.state === 'chase' ? 3.5 : 1.2, dt);
  }

  _animate(rate, dt) {
    if (this.rig) return this._animateRig(rate, dt);
    // gerçek yer değiştirmeye göre adım: durunca yürüme döngüsü söner
    const mp = this.mesh.position;
    let moved = 0;
    if (this.lastAnimPos) moved = Math.hypot(mp.x - this.lastAnimPos.x, mp.z - this.lastAnimPos.z);
    this.lastAnimPos = { x: mp.x, z: mp.z };
    if (moved > 1.5) moved = 0; // ışınlanma
    const speed = dt > 0 ? moved / dt : 0;
    const targetMove = Math.min(1, speed / 1.2);
    this.moveAmt += (targetMove - this.moveAmt) * Math.min(1, dt * 6);
    const chase = rate > 2;
    const st = this.ghostMode && this.remote ? this.remote.st : this.state;
    const searching = st === 'search' || st === 'investigate';
    this.animPhase += dt * (1.6 + speed * 2.4) * (chase ? 1.15 : 1);
    const ph = this.animPhase;
    const mv = this.moveAmt;
    const t = this.t;

    // ara sıra ani seğirme
    this.twitchT -= dt;
    if (this.twitchT <= 0 && Math.random() < dt * (chase ? 3 : 1.2)) this.twitchT = 0.12 + Math.random() * 0.1;
    const twitch = this.twitchT > 0 ? 1 : 0;

    for (const L of this.limbs) {
      const s = L.s;
      const lp = ph + (s > 0 ? 0 : Math.PI);
      // bacaklar: aksak, sürüklenen yürüyüş; bir bacak diğerinden daha sert basar
      const limp = s < 0 ? 0.75 : 1.0;
      L.hip.rotation.x = Math.sin(lp) * 0.42 * mv * limp - 0.04;
      L.hip.rotation.z = s * 0.03;
      L.knee.rotation.x = (0.12 + Math.max(0, -Math.sin(lp + 0.9)) * 0.75 * limp) * mv + 0.06;
      L.foot.rotation.x = -Math.sin(lp) * 0.2 * mv;

      // kollar: devriyede sarkık ve sallanır; kovalarken öne, oyuncuya uzanır
      const reach = chase ? 1 : 0;
      const swing = Math.sin(lp + Math.PI) * (chase ? 0.35 : 0.18) * mv;
      const armTargetX = -reach * (L.longArm ? 1.35 : 1.2) - 0.05 + swing - (L.longArm ? 0.05 : 0);
      L.shoulder.rotation.x += (armTargetX - L.shoulder.rotation.x) * Math.min(1, dt * 5);
      L.shoulder.rotation.z = s * (0.1 + reach * 0.12) + Math.sin(t * 1.3 + s) * 0.02;
      L.shoulder.rotation.y = s * reach * 0.15;
      const elbowTarget = -(reach ? 0.25 : 0.35 + (L.longArm ? 0.1 : 0)) - Math.max(0, Math.sin(lp)) * 0.15 * mv;
      L.elbow.rotation.x += (elbowTarget - L.elbow.rotation.x) * Math.min(1, dt * 5);
      L.wrist.rotation.x = reach ? -0.3 : 0.15;
      // parmaklar kıvrılıp açılır
      for (let i = 0; i < L.fingers.length; i++) {
        const { f, tip } = L.fingers[i];
        const curl = (reach ? 0.05 : 0.3) + Math.sin(t * 2.2 + i * 0.8 + s) * 0.12 + twitch * 0.4;
        f.rotation.x = curl;
        tip.rotation.x = 0.45 + curl * 0.8;
      }
    }

    // gövde: nefes, kamburluk, adımlarla yana yatma
    const breathe = Math.sin(t * (chase ? 4.5 : 1.6)) * 0.012;
    this.body.position.y = Math.abs(Math.sin(ph)) * 0.035 * mv - (chase ? 0.06 : 0) + breathe;
    this.body.rotation.z = 0.05 + Math.sin(ph) * 0.05 * mv;      // asimetrik, bir yana eğik
    this.body.rotation.x = (chase ? 0.22 : 0.04) + Math.sin(ph * 2) * 0.02 * mv;
    this.chest.rotation.x = 0.2 + (chase ? 0.15 : 0) + breathe;
    this.chest.scale.set(1 + breathe * 0.8, 1, 1 + breathe * 1.5);
    this.skirt.rotation.x = Math.sin(ph) * 0.12 * mv;
    this.skirt.rotation.z = Math.cos(ph) * 0.06 * mv;

    // baş: yana devrik, ara sıra ani seğirme; ararken sağa sola bakınır; kovalarken sabitlenir
    const tilt = chase ? 0.18 : 0.42;
    const scan = searching && mv < 0.3 ? Math.sin(t * 1.1) * 0.7 : Math.sin(t * 0.6) * 0.08;
    this.head.rotation.z = tilt + Math.sin(t * 0.7) * 0.06 + twitch * (Math.sin(t * 90) * 0.35);
    this.head.rotation.y = scan + (chase ? 0 : Math.sin(ph) * 0.05 * mv);
    this.head.rotation.x = (chase ? 0.05 : 0.18) + twitch * 0.15;
    this.neck.rotation.x = 0.25 + (chase ? -0.1 : 0.1);
    this.neck.rotation.z = -0.12;
    // çene: kovalarken açılır, arada titrer
    this.jaw.rotation.x = (chase ? 0.35 : 0.08) + Math.max(0, Math.sin(t * 3.1)) * 0.05 + twitch * 0.2;

    // yankı: bozuk, titreyen siluet
    if (this.ghostMode) {
      this.mesh.scale.set(1 + (Math.random() - 0.5) * 0.06, 1.04 + (Math.random() - 0.5) * 0.05, 1);
      if (Math.random() < 0.06) this.head.rotation.z += (Math.random() - 0.5) * 1.2;
    } else if (this.mesh.scale.x !== 1 || this.mesh.scale.y !== 1) {
      this.mesh.scale.set(1, 1, 1);
    }
  }

  _net(dt) {
    if (this.era === 'past' || this.leakActive) return; // yalnızca 2026 tarafı yayınlar
    this.netAcc += dt;
    if (this.netAcc < 1 / NET_HZ) return;
    this.netAcc = 0;
    this.d.send({ t: 'creature', x: +this.pos.x.toFixed(2), z: +this.pos.y.toFixed(2), yaw: +this.yaw.toFixed(2), st: this.cooldown > 0 ? 'dormant' : this.state });
  }
}
