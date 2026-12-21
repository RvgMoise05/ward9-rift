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
import { entityFaceTexture } from './textures.js';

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

const SPEED = { patrol: 1.25, investigate: 2.1, search: 1.7, chase: 3.55, rage: 3.95 };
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
    this.nodes = NODES_CH1;
    this.adj = {};
    for (const k of Object.keys(this.nodes)) this.adj[k] = [];
    for (const [a, b] of EDGES_CH1) { this.adj[a].push(b); this.adj[b].push(a); }
    this._build();
    this.reset(null);
  }

  // ---------------------------------------------------------------- görünüm
  _build() {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0x1a1614, roughness: 0.95, metalness: 0 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x3a3a34, roughness: 1 }); // eski hasta önlüğü
    this.mats = [skin, cloth];
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 1.05, 10), cloth);
    torso.position.y = 1.45; torso.rotation.x = 0.22; g.add(torso);
    const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 8), cloth);
    hips.position.y = 0.95; g.add(hips);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.32, 6), skin);
    neck.position.set(0, 2.05, 0.12); neck.rotation.x = 0.6; g.add(neck);
    const head = new THREE.Group(); head.position.set(0, 2.18, 0.26); g.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skin);
    skull.scale.set(0.85, 1.2, 0.9); head.add(skull);
    const faceMat = new THREE.MeshBasicMaterial({ map: entityFaceTexture(), transparent: true });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.36), faceMat);
    face.position.z = 0.135; head.add(face);
    this.mats.push(faceMat);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyeMat);
      eye.position.set(s * 0.05, 0.03, 0.15); head.add(eye);
    }
    this.mats.push(eyeMat);
    this.limbs = [];
    for (const s of [-1, 1]) {
      // çok uzun kollar, yere kadar
      const arm = new THREE.Group(); arm.position.set(s * 0.24, 1.9, 0.08); g.add(arm);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 6), skin);
      upper.position.y = -0.42; arm.add(upper);
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.8, 6), skin);
      fore.position.y = -1.2; arm.add(fore);
      for (let i = 0; i < 4; i++) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.22, 4), skin);
        finger.position.set((i - 1.5) * 0.02, -1.7, 0.02); finger.rotation.x = 0.2; arm.add(finger);
      }
      arm.rotation.z = s * 0.08;
      const leg = new THREE.Group(); leg.position.set(s * 0.1, 0.85, 0); g.add(leg);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 6), skin);
      l.position.y = -0.42; leg.add(l);
      this.limbs.push({ arm, leg, s });
    }
    this.head = head;
    g.visible = false;
    this.mesh = g;
    this.d.scene.add(g);
  }

  _setGhost(on, opacity = 1) {
    for (const m of this.mats) {
      m.transparent = true;
      m.opacity = opacity;
      m.depthWrite = !on;
    }
  }

  // ---------------------------------------------------------------- yaşam döngüsü
  /** Oyun başlarken / lobiye dönerken. era: 'past' | 'future' | null */
  reset(era) {
    this.era = era;
    this.state = 'dormant';
    this.awakeAt = null;
    this.pos = new THREE.Vector2(...this.nodes.P2);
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
  wake(delay = 8) {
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

  // ---------------------------------------------------------------- yardımcılar
  _blocked(x, z, ignoreDoors = true) {
    for (const c of this.d.world.colliders) {
      if (c.disabled) continue;
      if (ignoreDoors && c.doorId && c.doorId !== 'blast') continue; // Nöbetçi kapılardan geçer
      const nx = Math.max(c.minX, Math.min(x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - nx, dz = z - nz;
      if (dx * dx + dz * dz < RADIUS * RADIUS) return true;
    }
    return false;
  }

  // İki nokta arasında görüş var mı (kapılar görüşü keser)
  _los(ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az;
    for (const c of this.d.world.colliders) {
      if (c.disabled) continue;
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
      if (!allowExit && (k === 'E1' || k === 'E2')) continue;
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
      for (const n of this.adj[k]) {
        if (!allowExit && (n === 'E1' || n === 'E2')) continue;
        if (!(n in prev)) { prev[n] = k; q.push(n); }
      }
    }
    if (!(toKey in prev)) return [];
    const out = []; for (let k = toKey; k; k = prev[k]) out.unshift(k);
    return out.map((k) => new THREE.Vector2(...this.nodes[k]));
  }

  _goTo(x, z, allowExit) {
    if (this._los(this.pos.x, this.pos.y, x, z)) { this.path = [new THREE.Vector2(x, z)]; return; }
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

  _pickPatrol() {
    const k = PATROL_POINTS[Math.floor(Math.random() * PATROL_POINTS.length)];
    const [x, z] = this.nodes[k];
    this._goTo(x + (Math.random() - 0.5), z + (Math.random() - 0.5), false);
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
    if (!c.active) return;
    if (c.era === 'past') { this._updateEcho(dt, c); return; }
    this._updateBody(dt, c);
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
      this.d.say('Bir an... koridorda uzun, eğri bir gölge. Burada değil — sanki kırk yıl sonrasında. Arkadaşını uyar!', 6);
    }
    this.soundAcc -= dt;
    if (this.soundAcc < 0) { this.soundAcc = 6 + Math.random() * 8; if (dist < 10) this.d.audio.whisper(); }
  }

  _updateBody(dt, c) {
    const s = c.state || {};
    const px = c.pos.x, pz = c.pos.z;

    // uyanma: kod 1986'ya ulaştıktan bir süre sonra ya da 2,5 dakika sonra
    if (this.state === 'dormant') {
      this.mesh.visible = false;
      if (this.awakeAt === null && s.generatorUnlocked) this.awakeAt = this.t + 25;
      if (this.awakeAt === null && this.t > 150) this.awakeAt = this.t;
      if (this.awakeAt !== null && this.t >= this.awakeAt) {
        this.state = 'patrol';
        this.pos.set(...this.nodes.P2);
        this._pickPatrol();
        this.d.audio.distantBang();
        setTimeout(() => this.d.audio.whisper(), 900);
        this.d.say('Uzakta bir şey yere düştü. Sonra... adım sesleri. Biri yürüyor.', 5);
      }
      this._net(dt);
      return;
    }

    // kapı açılınca son kovalamaca: hızlanır, çıkış holüne kadar gelebilir
    if (s.blastOpen && !this.rage && !(s.escaped && s.escaped.future)) {
      this.rage = true;
      this.state = 'chase';
      this.lastSeen = new THREE.Vector2(px, pz);
      // koridorun dibinden, oyuncunun arkasından gelir
      const spawn = pz > 3 ? this.nodes.R0 : this.nodes.C1;
      if (Math.hypot(this.pos.x - px, this.pos.y - pz) > 8) this.pos.set(...spawn);
      this.d.audio.distantScream();
    }
    if (s.escaped && s.escaped.future) {
      // oyuncu kaçtı: kapının eşiğinde durur
      if (this.state !== 'gone') { this.state = 'gone'; this._goTo(0, 0.6, false); this.d.audio.screech(0.5); }
      this._step(SPEED.patrol, dt);
      this._place(dt, 1);
      this._net(dt);
      return;
    }

    if (this.cooldown > 0) { this.cooldown -= dt; this.mesh.visible = false; this._net(dt); return; }

    const dx = px - this.pos.x, dz = pz - this.pos.y;
    const dist = Math.hypot(dx, dz);
    const los = dist < 16 && this._los(this.pos.x, this.pos.y, px, pz);
    const lit = c.flashOn;
    const sees = los && (dist < 4.5 || (lit && dist < 15) || (c.moving && dist < 8));
    const hears = (c.running && dist < 11) || (c.moving && dist < 3.5);

    if (sees) {
      if (this.state !== 'chase') {
        this.chaseSting = 1;
        this.d.audio.screech(0.35);
        this.d.jumpscare.tension = Math.min(1, this.d.jumpscare.tension + 0.3);
      }
      this.state = 'chase';
      this.lastSeen = new THREE.Vector2(px, pz);
      this.lostTimer = 0;
      this.path = [this.lastSeen.clone()];
    } else if (this.state === 'chase') {
      this.lostTimer += dt;
      if (!this.path.length && this.lastSeen) this._goTo(this.lastSeen.x, this.lastSeen.y, !!s.blastOpen);
      if (this.lostTimer > (this.rage ? 9 : 5)) { this.state = 'search'; this.lookTimer = 4; }
    } else if (hears && this.state !== 'search') {
      this.state = 'investigate';
      this._goTo(px, pz, !!s.blastOpen);
    }

    // hareket
    let speed = SPEED[this.state] || SPEED.patrol;
    if (this.state === 'chase' && this.rage) speed = SPEED.rage;
    const moved = this._step(speed, dt);
    if (!moved) {
      if (this.state === 'investigate' || this.state === 'search') {
        this.lookTimer -= dt;
        this.yaw += Math.sin(this.t * 1.7) * dt * 1.5; // etrafına bakınır
        if (this.lookTimer <= 0) { this.state = 'patrol'; this._pickPatrol(); }
      } else if (this.state === 'patrol') {
        this.lookTimer = 1.5 + Math.random() * 3;
        this.state = 'search';
      } else if (this.state === 'chase' && this.lastSeen) {
        this.state = 'search'; this.lookTimer = 3;
      }
      if (this.state === 'investigate' && this.lookTimer <= 0) this.lookTimer = 3;
    }

    // yakalama
    if (dist < CATCH_DIST && this.state === 'chase') this._catch(c);

    // ses ve gerilim
    const sp = this._spatial(px, pz);
    const stride = this.state === 'chase' ? 1.4 : 1.1;
    if (this.stepAcc > stride) {
      this.stepAcc = 0;
      if (sp.vol > 0.01) this.d.audio.creatureStep?.(sp.vol * (this.state === 'chase' ? 1 : 0.6), sp.pan);
    }
    this.soundAcc -= dt;
    if (this.soundAcc < 0) {
      this.soundAcc = this.state === 'chase' ? 1.6 + Math.random() : 4 + Math.random() * 6;
      if (sp.vol > 0.02) this.d.audio.creatureBreath?.(sp.vol, sp.pan, this.state === 'chase');
    }
    const near = Math.max(0, 1 - dist / 12);
    this.d.jumpscare.tension = Math.max(this.d.jumpscare.tension, near * 0.9);
    this.d.audio.setTension?.(Math.max(this.d.jumpscare.tension, near));

    this._place(dt, 1);
    this._net(dt);
  }

  _catch(c) {
    this.d.jumpscare.trigger({ kind: 'face', intensity: 1, broadcast: false });
    this.d.send({ t: 'creature', caught: true });
    this.state = 'patrol';
    this.lastSeen = null;
    this.cooldown = 18;
    this.mesh.visible = false;
    // en uzak devriye noktasına çekil
    this.pos.set(...this.nodes.P2);
    this.path = [];
    setTimeout(() => this.d.onCatch(), 1100);
  }

  _place(dt, opacity) {
    this.mesh.visible = true;
    this._setGhost(false, opacity);
    // seğiren, insan olmayan hareket
    const jitter = Math.random() < 0.04 ? 0.06 : 0;
    this.mesh.position.set(this.pos.x + (Math.random() - 0.5) * jitter, 0, this.pos.y + (Math.random() - 0.5) * jitter);
    this.mesh.rotation.y = this.yaw;
    this._animate(this.state === 'chase' ? 3.5 : 1.2, dt);
  }

  _animate(rate, dt) {
    const ph = this.t * rate * 2.2;
    for (const { arm, leg, s } of this.limbs) {
      leg.rotation.x = Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 0.45;
      arm.rotation.x = Math.sin(ph + (s > 0 ? Math.PI : 0)) * 0.25 - (rate > 2 ? 0.5 : 0.05);
    }
    // başı yana devrik, ara sıra ani seğirme
    this.head.rotation.z = 0.35 + Math.sin(this.t * 0.7) * 0.1 + (Math.random() < 0.02 ? (Math.random() - 0.5) * 0.8 : 0);
  }

  _net(dt) {
    this.netAcc += dt;
    if (this.netAcc < 1 / NET_HZ) return;
    this.netAcc = 0;
    this.d.send({ t: 'creature', x: +this.pos.x.toFixed(2), z: +this.pos.y.toFixed(2), yaw: +this.yaw.toFixed(2), st: this.cooldown > 0 ? 'dormant' : this.state });
  }
}
