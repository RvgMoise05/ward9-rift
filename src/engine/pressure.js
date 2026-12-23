// Claude Duet (23.12): psikolojik baskı yönetmeni.
// Yunus: "Oyun açıkçası şu an korkunç değil, psikolojik baskı çok az."
// Bu katman, oyuncu bir şey yapmadığı anlarda da tedirginliği diri tutar:
//  - arkanda sönen ışıklar: geçtiğin bir floresan patlayıp söner, bir süre sonra titreyerek geri gelir
//  - sahte alarmlar: duvarın ardından yaklaşan ağır adımlar… durur. Sonra hiçbir şey.
//  - nefes: koşunca, kovalanınca ve dolapta Nöbetçi yaklaşırken oyuncunun kendi soluğu
//  - kapı gürültüsü: 2026'da açıp kapattığın kapıyı Nöbetçi duyar ve bakmaya gelir
// Hepsi seyrek ve rastgele aralıklıdır; aynı anda iki olay olmaz, kovalamaca sırasında susar.
import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);

export class Pressure {
  constructor(d) {
    this.d = d; // { audio, camera, stalker, say, sub(text, pan), getWorld() }
    this.reset(1, 'past');
  }

  reset(chapter, era) {
    this.chapter = chapter; this.era = era;
    this.t = 0;
    this.nextLight = rnd(55, 90);
    this.nextFalse = rnd(70, 120);
    this.dead = [];      // sönmüş ışıklar
    this.fake = null;    // süren sahte alarm
    this.breathAcc = 0;
    this.runT = 0;
  }

  _fwd() { const v = new THREE.Vector3(); this.d.camera.getWorldDirection(v); v.y = 0; return v.normalize(); }

  update(dt, c) {
    if (!c.active) return;
    this.t += dt;
    const S = this.d.stalker;
    const chasing = S.state === 'chase';
    const awake = S.state !== 'dormant' && !(S.cooldown > 0);
    const near = awake ? Math.max(0, 1 - Math.hypot(S.pos.x - this.d.camera.position.x, S.pos.y - this.d.camera.position.z) / 12) : 0;

    // oyuncunun soluğu: koşunca birikir, kovalanırken ve Nöbetçi yakındayken hızlanır
    this.runT = c.running ? Math.min(8, this.runT + dt) : Math.max(0, this.runT - dt * 0.6);
    const pant = Math.max(chasing ? 0.9 : 0, this.runT > 3 ? Math.min(1, (this.runT - 3) / 4) : 0, c.locker ? near : near * 0.5);
    this.breathAcc -= dt;
    if (pant > 0.15 && this.breathAcc <= 0) {
      this.breathAcc = 1.25 - pant * 0.55;
      this.d.audio.playerBreath?.(c.locker ? 0.12 + pant * 0.15 : 0.1 + pant * 0.22, pant, !!c.locker);
    }

    if (chasing) { this.nextLight = Math.max(this.nextLight, 20); this.nextFalse = Math.max(this.nextFalse, 30); }

    // arkanda sönen ışıklar
    this.nextLight -= dt;
    if (this.nextLight <= 0 && !c.locker) { this.nextLight = this._killLightBehind() ? rnd(70, 130) : rnd(15, 25); }
    for (const dl of this.dead) {
      dl.t -= dt;
      if (dl.t <= 0 && !dl.back) { dl.back = true; dl.flick = 1.6; }
    }
    this.dead = this.dead.filter((dl) => !(dl.back && dl.flick <= 0));

    // sahte alarm: duvarın ardından yaklaşan adımlar, sonra sessizlik
    this.nextFalse -= dt;
    if (!this.fake && this.nextFalse <= 0 && !chasing && near < 0.35) { this._startFake(); this.nextFalse = rnd(85, 150); }
    if (this.fake) this._runFake(dt);
  }

  // dünya ışıkları güncellendikten SONRA çağrılır: sönmüş ışıkları karanlıkta tutar
  lateUpdate(dt) {
    for (const dl of this.dead) {
      const f = dl.f;
      if (!dl.back) { f.light.intensity = 0; if (dl.ownTube) f.tube.material.emissiveIntensity = 0.03; continue; }
      dl.flick -= dt;
      const on = Math.random() < 0.45 + (1.6 - dl.flick) * 0.35;
      if (!on) { f.light.intensity *= 0.05; if (dl.ownTube) f.tube.material.emissiveIntensity = 0.05; }
      if (dl.flick <= 0 && dl.ownTube) f.tube.material.emissiveIntensity = dl.tubeK ?? f.tube.material.emissiveIntensity;
    }
  }

  _killLightBehind() {
    const w = this.d.getWorld(); const list = (w && w.flickerLights) || [];
    if (!list.length) return false;
    const p = this.d.camera.position, fwd = this._fwd();
    const cands = list.filter((f) => {
      if (!f.light || this.dead.some((dl) => dl.f === f) || f.light.intensity < 0.2) return false;
      const lp = new THREE.Vector3(); f.light.getWorldPosition(lp);
      const dx = lp.x - p.x, dz = lp.z - p.z, dist = Math.hypot(dx, dz);
      if (dist < 2.5 || dist > 11) return false;
      return (dx / dist) * fwd.x + (dz / dist) * fwd.z < -0.25; // arkanda
    });
    if (!cands.length) return false;
    const f = cands[Math.floor(Math.random() * cands.length)];
    const lp = new THREE.Vector3(); f.light.getWorldPosition(lp);
    const pan = this._pan(lp.x, lp.z);
    // tüpün malzemesi başka lambalarla paylaşılıyorsa yalnızca ışık söner (öbür tüpler kararmasın)
    const shared = f.tube && list.some((o) => o !== f && o.tube && o.tube.material === f.tube.material);
    this.dead.push({ f, t: rnd(22, 45), back: false, flick: 0, ownTube: !!(f.tube && f.tube.material && !shared), tubeK: f.tube && f.tube.material ? f.tube.material.emissiveIntensity : 1 });
    this.d.audio.sparkCrackle?.(0.5, pan);
    this.d.audio.glassTink?.(0.35);
    this.d.sub?.('[arkanda bir floresan patlayıp söndü]', pan);
    return true;
  }

  _pan(x, z) {
    const p = this.d.camera.position, fwd = this._fwd();
    const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1;
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x); // kameranın sağı
    return Math.max(-1, Math.min(1, (dx / l) * right.x + (dz / l) * right.z));
  }

  _startFake() {
    // oyuncunun yan/arka tarafında, 7-10 m ötede bir noktadan yaklaşan adımlar
    const side = Math.random() < 0.5 ? -1 : 1;
    const fwd = this._fwd();
    const ang = Math.atan2(fwd.z, fwd.x) + side * rnd(1.9, 2.7);
    const r0 = rnd(7.5, 10);
    this.fake = { ang, r: r0, steps: 5 + Math.floor(Math.random() * 4), acc: 0.4, kind: Math.random() < (this.era === 'future' ? 0.6 : 0.35) ? 'heavy' : 'drag' };
    if (Math.random() < 0.4) this.d.audio.distantBang?.();
  }

  _runFake(dt) {
    const fk = this.fake;
    fk.acc -= dt;
    if (fk.acc > 0) return;
    const p = this.d.camera.position;
    const x = p.x + Math.cos(fk.ang) * fk.r, z = p.z + Math.sin(fk.ang) * fk.r;
    const pan = this._pan(x, z), vol = 0.18 + (10 - fk.r) * 0.06;
    if (fk.steps > 0) {
      if (fk.kind === 'heavy') this.d.audio.creatureStep?.(vol, pan); else this.d.audio.dragSound?.(vol * 0.8, pan);
      fk.steps--; fk.r = Math.max(3.2, fk.r - rnd(0.6, 1.0)); fk.acc = fk.kind === 'heavy' ? rnd(0.75, 1.0) : rnd(1.0, 1.4);
      if (fk.steps === 3) this.d.sub?.(fk.kind === 'heavy' ? '[duvarın ardında ağır adımlar yaklaşıyor]' : '[bir şey yerde sürükleniyor]', pan);
      return;
    }
    // adımlar durur: sessizlik, sonra çok yakından tek bir nefes ya da tıkırtı
    if (!fk.ended) {
      fk.ended = true; fk.acc = rnd(2.2, 3.5);
      this.d.audio.duckAmbience?.(3.2, 0.8);
      return;
    }
    if (Math.random() < 0.55) this.d.audio.creatureBreath?.(0.22, pan, false, this.era === 'future' ? 'nobetci' : 'cuval');
    else this.d.audio.muffledKnock?.(0.35, pan);
    this.fake = null;
  }
}
