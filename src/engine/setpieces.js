// Claude Duet (23.12): kurgulanmış büyük anlar.
// Yunus: "Kurgulanmış büyük anlar neden az? … gerçekten önemli, yüksek gerçekçilik bekliyorum."
// 2026: Nöbetçi'nin her bölümdeki gelişi ayrı bir sahne: kapıyı yerinden sökmesi, sudan doğrulması, durmuş zamanda
//       ışıkların sırayla sönüp karşında belirmesi, hücre kapılarına vuruşların yaklaşması, çekirdeğin sönmesi.
//       Sahne biter bitmez gerçek bir kovalamaca başlar (koş, saklan ya da sık).
// 1986: kovalayan yok; ama bölüm başına bir kez anons hoparlöründen bozuk bir ses, sırayla sönen lambalar,
//       arkanda çarpan bir kapı ve koridorun ucunda Gözcü.
// Sahneler yalnızca o oyuncunun kendi ekranında oynar (ağ durumu değişmez), her bölüm-zaman için bir kez.
import * as THREE from 'three';

export class SetPieces {
  constructor(d) { this.d = d; this.done = new Set(); this.run = null; this.t = 0; }
  // d: { stalker, audio, camera, getWorld, say, sub, postfx, pressure, watcher, G, setBlackout(sec) }

  reset() { this.run = null; this.t1986 = 0; }

  get active() { return !!this.run; }

  _fwd() { const v = new THREE.Vector3(); this.d.camera.getWorldDirection(v); v.y = 0; return v.normalize(); }

  // oyuncudan (yön, uzaklık) kadar ötede, Nöbetçi'nin durabileceği ve oyuncuyu göreceği bir nokta
  _spot(dirSign = 1, dists = [9, 8, 7, 6, 5]) {
    const S = this.d.stalker, p = this.d.camera.position, f = this._fwd();
    for (const dist of dists) for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      const c = Math.cos(a), s = Math.sin(a);
      const dx = (f.x * c - f.z * s) * dirSign, dz = (f.x * s + f.z * c) * dirSign;
      const x = p.x + dx * dist, z = p.z + dz * dist;
      if (S._blocked(x, z) || S._blocked(x + 0.3, z) || S._blocked(x - 0.3, z) || S._blocked(x, z + 0.3) || S._blocked(x, z - 0.3)) continue;
      if (!S._los(x, z, p.x, p.z)) continue;
      return [x, z];
    }
    return null;
  }

  _place(spot) {
    const S = this.d.stalker, p = this.d.camera.position;
    S.state = 'patrol'; S.awakeAt = S.t; S.cooldown = 0; S.path = [];
    S.pos.set(spot[0], spot[1]);
    S.yaw = Math.atan2(p.x - spot[0], p.z - spot[1]);
    S.mesh.visible = true;
  }

  _charge() {
    const S = this.d.stalker, p = this.d.camera.position;
    S.state = 'chase'; S.lastSeen = new THREE.Vector2(p.x, p.z); S.lostTimer = 0; S.path = [S.lastSeen.clone()]; S._chaseRouted = false;
    S.chaseSting = 1;
    this.d.audio.creatureShriek?.(0.8, 0);
    this.d.audio.screech?.(0.5);
    this.d.postfx?.kick(1.2);
  }

  /** Nöbetçi uyanırken çağrılır (creature.js). true dönerse sahne Nöbetçi'yi kendisi yerleştirir. */
  onWake(ch) {
    const G = this.d.G;
    if (G.era !== 'future' || G.mode === undefined) return false;
    const key = 'w' + ch;
    if (this.done.has(key) || this.run) return false;
    const steps = this._wakeScene(ch);
    if (!steps) return false;
    this.done.add(key);
    this.run = { steps, i: 0, t: 0 };
    return true;
  }

  _wakeScene(ch) {
    const A = this.d.audio, say = this.d.say, S = this.d.stalker;
    const blackout = (s) => this.d.setBlackout(s);
    const behind = () => this._spot(-1) || this._spot(1);
    const ahead = () => this._spot(1) || this._spot(-1);
    let spot = null;
    const scenes = {
      // Bölüm 1 — kapıyı yerinden söker: arkadan üç ağır darbe, ışıklar söner, döndüğünde orada
      1: [
        [0, () => { A.heavyDoor?.(); this.d.postfx?.kick(0.6); this.d.sub?.('[arkanda bir kapıya ağır bir şey çarpıyor]', 0); }],
        [1.3, () => { A.heavyDoor?.(); this.d.postfx?.kick(0.8); }],
        [1.1, () => { A.heavyDoor?.(); A.glassTink?.(0.5); blackout(1.8); this.d.postfx?.kick(1.1); say('Metal çığlık atarak koptu. Arkanda… bir şey içeri girdi.', 4); }],
        [1.6, () => { spot = behind(); if (spot) this._place(spot); A.creatureBreath?.(0.9, 0, true); }],
        [1.4, () => { if (spot) this._charge(); say('KOŞ!', 1.6); }],
      ],
      // Bölüm 2 — sudan doğrulur: ilerde su kıpırdar, bir şey yüzeyi yarıp kalkar
      2: [
        [0, () => { for (let i = 0; i < 6; i++) setTimeout(() => A.waterStep?.(0.25 + i * 0.07, (Math.random() - 0.5) * 0.6), i * 380); this.d.sub?.('[ilerde suyun içinde bir şey kıpırdıyor]', 0); }],
        [2.6, () => { A.creatureMoan?.(0.45, 0); this.d.G.flickerT = 1.2; }],
        [1.4, () => { spot = ahead(); if (spot) { this._place(spot); S.fall = 1; S.stunT = 0; } A.waterStep?.(0.9, 0); A.waterStep?.(0.7, 0.2); say('Karanlık suyun içinden uzun, sıska bir beden yavaşça doğruluyor.', 4); }],
        [2.0, () => { if (spot) { S.fall = 0; this._charge(); } }],
      ],
      // Bölüm 3 — durmuş zaman: her ses kesilir, lambalar sana doğru sırayla söner, fener döndüğünde karşında
      3: [
        [0, () => { A.duckAmbience?.(6, 2); this.d.sub?.('[her ses birden kesildi]', 0); }],
        [1.5, () => { A.heartbeat?.(0.7); }],
        [0.9, () => { A.heartbeat?.(0.8); A.whisper?.(); }],
        [0.9, () => { this.d.pressure?._killLightBehind?.(); A.heartbeat?.(0.9); }],
        [0.8, () => { blackout(1.4); this.d.G.flickerT = 1.4; }],
        [0.6, () => { spot = this._spot(1, [6, 5, 7, 4.5]) || ahead(); if (spot) this._place(spot); }],
        [0.9, () => { A.creatureBreath?.(1, 0, true); say('Fener geri yandığında… tam karşında duruyordu.', 3.5); }],
        [0.8, () => { if (spot) this._charge(); }],
      ],
      // Bölüm 4 — hücre kapıları: vuruşlar koridor boyunca sana yaklaşır, susar, bir kapı patlar
      4: [
        [0, () => { this.d.sub?.('[hücre kapılarına sırayla vuruluyor, yaklaşıyor]', 0); }],
        ...[0, 1, 2, 3, 4, 5].map((k) => [0.55, () => A.muffledKnock?.(0.15 + k * 0.08, (k % 2 ? -0.5 : 0.5) * (1 - k / 6))]),
        [1.6, () => { A.duckAmbience?.(2.5, 0.5); }],
        [1.2, () => { A.heavyDoor?.(); A.lockerBang?.(0.8); blackout(0.9); this.d.postfx?.kick(1.2); spot = ahead(); if (spot) this._place(spot); say('Bir hücre kapısı yerinden fırladı.', 3); }],
        [1.0, () => { if (spot) this._charge(); }],
      ],
      // Bölüm 5 — çekirdeğin ışığı söner; sütunun öbür yanında bir şey doğrulur
      5: [
        [0, () => { blackout(2.5); A.duckAmbience?.(4, 1); A.heartbeat?.(0.8); }],
        [1.2, () => { A.heartbeat?.(0.9); }],
        [1.0, () => { spot = ahead(); if (spot) { this._place(spot); S.fall = 1; S.stunT = 0; } A.creatureMoan?.(0.6, 0); }],
        [1.8, () => { if (spot) { S.fall = 0; this._charge(); } say('Sütunun mavi ışığı geri geldiğinde ayaktaydı. Ve sana bakıyordu.', 4); }],
      ],
    };
    return scenes[ch] || null;
  }

  // 1986 sahnesi: anons hoparlöründen bozuk bir ses, sırayla sönen lambalar, arkanda çarpan kapı, ucunda Gözcü
  _scene1986() {
    const A = this.d.audio, say = this.d.say;
    return [
      [0, () => { A.paChime?.(0.12); }],
      [1.2, () => { A.intercomEcho?.(); this.d.sub?.('[hoparlörden bozuk, tanıdık olmayan bir ses]', 0); }],
      [2.5, () => { this.d.pressure?._killLightBehind?.(); }],
      [0.9, () => { this.d.pressure?._killLightBehind?.(); }],
      [1.1, () => { A.heavyDoor?.(); this.d.postfx?.kick(0.7); say('Arkanda bir kapı kendi kendine çarptı.', 3); }],
      [1.5, () => { this.d.watcher?.force?.(); }],
    ];
  }

  update(dt, ctx) {
    const G = this.d.G;
    // 1986: bölümde 2,5-4 dk sonra, kovalamaca/jumpscare yokken bir kez
    if (!this.run && ctx.active && G.era === 'past') {
      this.t1986 = (this.t1986 || 0) + dt;
      const key = 'p' + G.chapter;
      if (!this.done.has(key) && this.t1986 > (this.wait1986 ??= 150 + Math.random() * 90) && ctx.calm) {
        this.done.add(key);
        this.run = { steps: this._scene1986(), i: 0, t: 0 };
      }
    }
    if (!this.run) return;
    const r = this.run;
    r.t += dt;
    while (r.i < r.steps.length && r.t >= r.steps[r.i][0]) {
      r.t -= r.steps[r.i][0];
      try { r.steps[r.i][1](); } catch (e) { console.warn('sahne adımı', e && e.message); }
      r.i++;
    }
    if (r.i >= r.steps.length) this.run = null;
  }
}
