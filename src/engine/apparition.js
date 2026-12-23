// ============================================================================
// src/engine/apparition.js — Uzakta sürünen figür (Claude Duet, 22.12)
// Goji'nin CC0 iskeletli zombi modeli (Quaternius, ZombieCrawl) yakından düşük poligonlu göründüğü için
// Nöbetçi olarak kullanılmadı. Burada yalnızca uzakta, karanlıkta, fenerin ucunda görünür:
// 2026'da bölüm başına en çok bir kez, koridorun ilerisinde yandan yana sürünerek geçer.
// Fener üstünde bir süre tutulursa durur, başını oyuncuya çevirir ve hızla karanlığa kaçar.
// Oyunu etkilemez (çarpışma, yakalama yok); yalnızca korku anı.
// ============================================================================
import * as THREE from 'three';
import { monsterSkin, monsterize } from './monster.js';
import { buildDeer } from './deer.js';
import { buildBiped } from './biped.js';
import { clone as skClone } from '../../vendor/three-addons/utils/SkeletonUtils.js';

const R = 0.45; // geçiş yolu için boşluk yarıçapı

export class CrawlApparition {
  /**
   * d: { scene, camera, audio, getWorld(), isFlashOn(), canShow(), onSeen(), sub(text, x, z) }
   */
  constructor(d) {
    this.d = d;
    this.root = null; this.mixer = null; this.action = null; this.mats = [];
    this.state = 'off'; // off | cross | look | flee
    this.t = 0; this.seenT = 0; this.shown = new Set();
    this.chapter = 1; this.era = 'past'; this.chapterT = 0;
    this.enabled = true;
  }

  load(gltf) {
    if (!gltf || this.root) return;
    let isBiped = false; gltf.scene.traverse((o) => { if (o.isBone && /^mixamorig:?Hips/.test(o.name)) isBiped = true; });
    if (isBiped) {
      // Claude Duet (22.12): Goji'nin "creature ( rigged)" modeli (aziz, CC-BY-4.0): dikişli, kambur, topallayarak yürüyen beden
      this.deer = buildBiped(gltf, { clone: skClone, height: 1.95, transparent: true, seed: 2026 });
      this.biped = true;
      this.root = this.deer.root;
      this.mats.push(...this.deer.mats);
      this.mixer = this.deer.mixer;
      this.root.visible = false;
      this.d.scene.add(this.root);
      return;
    }
    if (gltf.scene.getObjectByName('C_Hip_J_00')) {
      // Claude Duet (22.12): Goji'nin gerçekçi yaratığı ("The Human Deer", ceeleste, CC-BY-4.0); Nöbetçi'yle aynı beden,
      // burada daha alçak ve dört ayak üstünde sinsice ilerler (hareket deer.js'de kemiklerle)
      this.deer = buildDeer(gltf, { clone: skClone, height: 1.45, transparent: true, seed: 2026 });
      this.root = this.deer.root;
      this.mats.push(...this.deer.mats);
      this.mixer = this.deer.mixer;
      this.root.visible = false;
      this.d.scene.add(this.root);
      return;
    }
    const model = skClone(gltf.scene);
    model.scale.setScalar(0.3);
    // Claude Duet (22.12, Yunus: "bembeyaz bir insan gibi, böyle canavar olmaz"): Nöbetçi'yle aynı
    // canavar bedeni (koyu ıslak deri, uzun kollar ve pençeler, sırt kemikleri, yarık ağız, kızıl gözler)
    const skin = monsterSkin({ transparent: true, glow: 0.8 });
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
      o.material = skin;
    });
    this.mats.push(skin);
    this.root = new THREE.Group();
    this.root.add(model);
    this.root.visible = false;
    this.d.scene.add(this.root);
    this.mixer = new THREE.AnimationMixer(model);
    const clip = (gltf.animations || []).find((c) => /crawl/i.test(c.name));
    if (clip) { this.action = this.mixer.clipAction(clip); this.action.play(); }
    this.mixer.update(0); this.root.updateMatrixWorld(true);
    this.monster = monsterize(model, { transparent: true, seed: 2026, lean: 0.1, tilt: 0.9, stutter: 0.6 });
    this.mats.push(...this.monster.mats);
  }

  reset(chapter, era) {
    this.chapter = chapter; this.era = era; this.chapterT = 0; this.t = 0; this.leapT = 55 + Math.random() * 40;
    this._hide();
  }

  _hide() { this.state = 'off'; if (this.root) this.root.visible = false; }

  _setOpacity(a) { for (const m of this.mats) { m.opacity = a; m.depthWrite = a > 0.98; } }

  // 2D: (x,z) noktası bir engelin içinde ya da R'den yakın mı
  _blocked(x, z) {
    const w = this.d.getWorld(); if (!w) return true;
    for (const c of w.colliders) {
      if (c.disabled) continue;
      const nx = Math.max(c.minX, Math.min(x, c.maxX)), nz = Math.max(c.minZ, Math.min(z, c.maxZ));
      if ((x - nx) ** 2 + (z - nz) ** 2 < R * R) return true;
    }
    return false;
  }

  // gerçek görüş: kameradan noktaya giden ışın arada bir yüzeye (açık kapı kanadı, raf, eşya) çarpıyor mu
  _visible(x, y, z) {
    const w = this.d.getWorld(); if (!w || !w.root) return false;
    const cam = this.d.camera.position;
    const to = new THREE.Vector3(x - cam.x, y - cam.y, z - cam.z), L = to.length();
    this._ray = this._ray || new THREE.Raycaster();
    this._ray.set(cam, to.normalize()); this._ray.far = L - 0.4;
    const hits = this._ray.intersectObject(w.root, true);
    for (const h of hits) {
      let vis = true; for (let q = h.object; q; q = q.parent) if (!q.visible) { vis = false; break; }
      if (!vis || h.object.isPoints || h.object.isSprite) continue;
      const m = h.object.material; if (m && m.transparent && m.opacity < 0.5) continue;
      return false;
    }
    return true;
  }

  // geçiş yolunda çarpışma kutusu olmayan süs nesneleri (enkaz, devrik sandalye) var mı
  _clearMeshLine(ax, az, bx, bz) {
    const w = this.d.getWorld(); if (!w || !w.root) return false;
    this._ray = this._ray || new THREE.Raycaster();
    const L = Math.hypot(bx - ax, bz - az), dir = new THREE.Vector3((bx - ax) / L, 0, (bz - az) / L);
    for (const y of [0.2, 0.5]) {
      for (const off of [-0.3, 0, 0.3]) {
        const o = new THREE.Vector3(ax - dir.z * off - dir.x * 0.3, y, az + dir.x * off - dir.z * 0.3);
        this._ray.set(o, dir); this._ray.far = L + 0.6;
        for (const h of this._ray.intersectObject(w.root, true)) {
          if (h.object.isPoints || h.object.isSprite) continue;
          let vis = true; for (let q = h.object; q; q = q.parent) if (!q.visible) { vis = false; break; }
          if (!vis) continue;
          const m = h.object.material; if (m && m.transparent && m.opacity < 0.5) continue;
          return false;
        }
      }
    }
    return true;
  }

  _clearLine(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.25);
    for (let i = 1; i < n; i++) { const f = i / n; if (this._blocked(ax + (bx - ax) * f, az + (bz - az) * f)) return false; }
    return true;
  }

  /** Oyuncunun önünde, ışığın ucunda, yandan yana geçilecek boş bir şerit ara */
  _findPath() {
    const cam = this.d.camera, p = cam.position;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0;
    if (fwd.lengthSq() < 0.01) return null; fwd.normalize();
    const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
    for (let tries = 0; tries < 24; tries++) {
      const dist = 7 + Math.random() * 7;
      const x = p.x + fwd.x * dist, z = p.z + fwd.z * dist;
      if (this._blocked(x, z)) continue; // kameradan görünürlüğü aşağıda gerçek ışınla bakılıyor
      const half = 1.6 + Math.random() * 0.8, dir = Math.random() < 0.5 ? 1 : -1;
      const ax = x - side.x * half * dir, az = z - side.z * half * dir, bx = x + side.x * half * dir, bz = z + side.z * half * dir;
      if (this._blocked(ax, az) || this._blocked(bx, bz) || !this._clearLine(ax, az, bx, bz)) continue;
      if (!this._visible(x, 0.45, z) || !this._visible(ax, 0.45, az) || !this._visible(bx, 0.45, bz)) continue;
      if (!this._clearMeshLine(ax, az, bx, bz)) continue;
      return { ax, az, bx, bz, len: half * 2 };
    }
    // dar koridor: yandan geçecek yer yoksa ilerde belirip oyuncudan uzağa, karanlığa doğru sürünsün
    for (let tries = 0; tries < 12; tries++) {
      const dist = 5.5 + Math.random() * 6;
      const jx = (Math.random() - 0.5) * 0.8;
      const ax = p.x + fwd.x * dist + side.x * jx, az = p.z + fwd.z * dist + side.z * jx;
      if (this._blocked(ax, az)) continue;
      let run = 0; // önündeki boşluk kadar (en çok 2,4 m) sürünür
      for (let d = 0.25; d <= 2.4; d += 0.25) { if (this._blocked(ax + fwd.x * d, az + fwd.z * d)) break; run = d; }
      if (run < 1.2) continue;
      const bx = ax + fwd.x * run, bz = az + fwd.z * run;
      if (!this._visible(ax, 0.45, az) || !this._clearMeshLine(ax, az, bx, bz)) continue;
      return { ax, az, bx, bz, len: run, away: true };
    }
    return null;
  }

  // Claude Duet (23.12, Yunus: "Nöbetçi'nin ana tehdit olduğu yerde anlık ortaya çıkıp aşırı hızlı şekilde karakterin
  // üstüne atlayabilir, jumpscare vermeden, hayalet gibi; üstüne atladığı an bir sesle kaybolur"):
  // önünde 6-8 m ötede, ışığın ucunda belirir, bir an durur, sonra 10 m/sn hızla üstüne koşar ve değdiği anda yok olur.
  _startLeap() {
    if (!this.root) return false;
    const cam = this.d.camera, p = cam.position;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 0.01) return false; fwd.normalize();
    for (const dist of [8, 7, 6, 5, 4.5]) for (const ang of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) {
      const c = Math.cos(ang), sn = Math.sin(ang);
      const dx = fwd.x * c - fwd.z * sn, dz = fwd.x * sn + fwd.z * c;
      const x = p.x + dx * dist, z = p.z + dz * dist;
      if (this._blocked(x, z) || !this._clearLine(p.x, p.z, x, z) || !this._visible(x, 1.2, z)) continue;
      this.state = 'leapwait'; this.t = 0;
      this.pos = new THREE.Vector3(x, 0, z);
      this.root.position.copy(this.pos);
      this.root.rotation.y = Math.atan2(p.x - x, p.z - z);
      this.root.visible = true; this._setOpacity(0);
      this.leaps = (this.leaps || 0) + 1;
      this.d.audio.creatureBreath?.(0.5, this._pan(), true, 'cuval');
      return true;
    }
    return false;
  }

  /** Test için: hemen dene (koşulları atla) */
  force() { this.chapterT = 999; this.t = 999; return this._start(true); }

  _start(force = false) {
    if (!this.root) return false;
    const path = this._findPath(); if (!path) return false;
    this.path = path; this.state = 'cross'; this.t = 0; this.seenT = 0;
    this.shown.add(this.chapter + '-' + this.era);
    this.pos = new THREE.Vector3(path.ax, 0, path.az);
    const dx = path.bx - path.ax, dz = path.bz - path.az;
    this.dir = new THREE.Vector3(dx, 0, dz).normalize();
    this.root.position.copy(this.pos);
    this.root.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    this.root.visible = true; this._setOpacity(0);
    if (this.action) { this.action.timeScale = 0.9; this.action.time = Math.random() * 3; }
    const pan = this._pan();
    this.d.audio.dragSound?.(0.22, pan);
    this.d.sub?.(this.biped ? '[ilerde biri ayağını sürüyerek yürüyor]' : '[ilerde bir şey yerde sürünüyor]', this.pos.x, this.pos.z);
    return true;
  }

  _pan() {
    const cam = this.d.camera, p = cam.position;
    const right = new THREE.Vector3(); cam.getWorldDirection(right); right.set(-right.z, 0, right.x);
    const v = new THREE.Vector3(this.pos.x - p.x, 0, this.pos.z - p.z).normalize();
    return Math.max(-1, Math.min(1, v.dot(right)));
  }

  update(dt, ctx = {}) {
    if (!this.root || !this.mixer) return;
    this.chapterT += dt;
    if (this.state === 'off') {
      // hayalet atlayış: yalnızca Nöbetçi'nin ana tehdit olduğu (uyandığı) 2026 bölümlerinde, bölüm başına en çok 2 kez
      if (this.enabled && this.era === 'future' && ctx.active && ctx.leapOk) {
        this.leapT = (this.leapT ?? (55 + Math.random() * 40)) - dt;
        if (this.leapT <= 0) {
          this.leapT = 6;
          const key = 'L' + this.chapter;
          const n = (this.leapCount || {})[key] || 0;
          if (n < 2 && (!this.d.canShow || this.d.canShow()) && this._startLeap()) {
            this.leapCount = { ...(this.leapCount || {}), [key]: n + 1 };
            this.leapT = 90 + Math.random() * 60;
            return;
          }
        }
      }
      if (!this.enabled || this.era !== 'future' || ctx.chasing || !ctx.active) return;
      if (this.shown.has(this.chapter + '-' + this.era)) return;
      if (this.chapterT < 80) return;
      this.t += dt;
      if (this.t < 6) return; // birkaç saniyede bir dene
      this.t = 0;
      if (!this.d.canShow || this.d.canShow()) this._start();
      return;
    }
    this.t += dt;
    if (this.deer) {
      const mode = { cross: ['walk', 0.55], look: ['idle', 0], flee: ['run', 3.2], fade: ['walk', 0.55], leapwait: ['idle', 0], leap: ['run', 6] }[this.state] || ['idle', 0];
      this.deer.update(dt, mode[1], mode[0]);
    } else {
      this.mixer.update((this.monster ? this.monster.timeWarp(dt) : dt) * (this.action ? this.action.timeScale : 1));
      if (this.monster) this.monster.post(dt);
    }
    const cam = this.d.camera, p = cam.position;
    const to = new THREE.Vector3(this.pos.x - p.x, 0.5 - p.y, this.pos.z - p.z);
    const dist = to.length();
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    let inBeam = this.d.isFlashOn() && fwd.dot(to.clone().normalize()) > Math.cos(0.2) && dist < 18;
    if (inBeam) { this._visT = (this._visT || 0) - dt; if (this._visT <= 0) { this._visT = 0.15; this._visOk = this._visible(this.pos.x, 0.45, this.pos.z); } inBeam = this._visOk; }

    if (this.state === 'leapwait') {
      this._setOpacity(Math.min(0.92, this.t / 0.1));
      if (this.t > 0.45) { this.state = 'leap'; this.t = 0; this.d.audio.creatureShriek?.(0.55, this._pan()); }
      return;
    }
    if (this.state === 'leap') {
      const dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz);
      this.root.rotation.y = Math.atan2(dx, dz);
      const step = Math.min(d, 10.5 * dt);
      this.pos.x += dx / (d || 1) * step; this.pos.z += dz / (d || 1) * step;
      this.root.position.copy(this.pos);
      // son metrede kameraya doğru sıçrar
      this.root.position.y = d < 1.8 ? (1.8 - d) * 0.5 : 0;
      if (d < 0.9 || this.t > 2.5) {
        this._setOpacity(0); this._hide();
        this.d.audio.apparitionSting?.();
        this.d.audio.screech?.(0.45);
        this.d.onLeap?.();
      }
      return;
    }
    if (this.state === 'cross') {
      this._setOpacity(Math.min(1, this.t / 0.8));
      const speed = 0.55;
      this.pos.addScaledVector(this.dir, speed * dt);
      this.root.position.copy(this.pos);
      if (inBeam) this.seenT += dt; else this.seenT = Math.max(0, this.seenT - dt * 0.5);
      if (this.seenT > 0.9) {
        // fark edildi: durur, oyuncuya döner
        this.state = 'look'; this.t = 0;
        if (this.action) this.action.timeScale = 0.08;
        this.d.audio.creatureBreath?.(0.45, this._pan(), false, this.biped ? 'cuval' : 'nobetci');
      }
      const done = this.pos.distanceTo(new THREE.Vector3(this.path.bx, 0, this.path.bz)) < 0.15;
      if (done) { this.state = 'fade'; this.t = 0; }
    } else if (this.state === 'look') {
      const target = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
      let dy = target - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      this.root.rotation.y += dy * Math.min(1, dt * 3);
      if (this.t > 1.1) {
        // karanlığa kaç: oyuncudan uzağa
        this.state = 'flee'; this.t = 0;
        const away = new THREE.Vector3(this.pos.x - p.x, 0, this.pos.z - p.z).normalize();
        this.dir.copy(away);
        this.root.rotation.y = Math.atan2(away.x, away.z);
        if (this.action) this.action.timeScale = 2.6;
        this.d.audio.apparitionSting?.();
        this.d.onSeen?.();
      }
    } else if (this.state === 'flee') {
      const nx = this.pos.x + this.dir.x * 3.2 * dt, nz = this.pos.z + this.dir.z * 3.2 * dt;
      if (!this._blocked(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
      this.root.position.copy(this.pos);
      this._setOpacity(Math.max(0, 1 - this.t / 0.9));
      if (this.t > 0.9) this._hide();
    } else if (this.state === 'fade') {
      this.pos.addScaledVector(this.dir, 0.55 * dt); this.root.position.copy(this.pos);
      this._setOpacity(Math.max(0, 1 - this.t / 1.0));
      if (this.t > 1.0) this._hide();
    }
  }
}
