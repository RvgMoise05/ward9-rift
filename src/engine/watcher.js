// ============================================================================
// src/engine/watcher.js — "Gözcü": uzakta belirip oyuncuyu izleyen yaratık (Claude Duet, 22.12)
//
// Model: "Horror Creature Character", Evie Kirkland, CC-BY-4.0 (assets/models/creature/LISANS.md;
// atıf oyunun açılışında ve sonunda). Goji indirdi. İskeleti yok; hareketi kodla:
//  - iki zamanda da (1986 ve 2026), bölüm başına bir kez, oyuncu bir süre oynadıktan sonra
//  - fenerin hemen dışında, 8–14 m ötede, açık görüş hattında, karanlıkta belirir
//  - yavaşça oyuncuya döner, gövdesi nefes alır gibi kabarıp iner, ara ara sarsılır
//  - fener üzerine tutulursa bir an durur, sonra oyuncuya doğru atılır ve yok olur (keskin bir ses)
//  - oyuncu yaklaşırsa ya da uzun süre fark edilmezse sessizce silinir
// Yalnızca o oyuncunun ekranında olur (arkadaşı görmez); telsizle anlatılacak bir şey.
// ============================================================================
import * as THREE from 'three';
import { CrawlApparition } from './apparition.js';

export class Watcher extends CrawlApparition {
  load(gltf) {
    if (!gltf || this.root) return;
    const model = gltf.scene;
    const holder = new THREE.Group(); holder.add(model);
    this.root = new THREE.Group(); this.root.add(holder);
    this.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    holder.scale.setScalar(2.35 / Math.max(0.01, box.max.y - box.min.y)); // insandan uzun
    this.root.updateMatrixWorld(true);
    box.setFromObject(model);
    const c = box.getCenter(new THREE.Vector3());
    holder.position.set(-c.x, -box.min.y, -c.z);
    this.holder = holder;
    const seen = new Map();
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false;
      const m = o.material;
      if (!seen.has(m)) {
        const k = m.clone();
        if (k.color) k.color.multiplyScalar(0.3);
        k.envMapIntensity = 0.06; k.metalness = 0; k.roughness = Math.max(k.roughness ?? 0.6, 0.45);
        k.transparent = true; seen.set(m, k); this.mats.push(k);
      }
      o.material = seen.get(m);
    });
    this.root.visible = false;
    this.d.scene.add(this.root);
    this.mixer = { update() {} }; // iskelet yok; temel sınıfın denetimleri için
  }

  update(dt, ctx = {}) {
    if (!this.root) return;
    this.chapterT += dt;
    if (this.state === 'off') {
      if (!this.enabled || ctx.chasing || !ctx.active) return;
      if (this.shown.has(this.chapter + '-' + this.era)) return;
      if (this.chapterT < (this.era === 'past' ? 150 : 110)) return;
      this.t += dt;
      if (this.t < 7) return;
      this.t = 0;
      if (!this.d.canShow || this.d.canShow()) this._start();
      return;
    }
    this.t += dt;
    const cam = this.d.camera, p = cam.position;
    const to = new THREE.Vector3(this.pos.x - p.x, 1.4 - p.y, this.pos.z - p.z);
    const dist = Math.hypot(to.x, to.z);
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    let inBeam = this.d.isFlashOn() && fwd.dot(to.clone().normalize()) > Math.cos(0.2) && dist < 18;
    if (inBeam) { this._visT = (this._visT || 0) - dt; if (this._visT <= 0) { this._visT = 0.15; this._visOk = this._visible(this.pos.x, 1.4, this.pos.z); } inBeam = this._visOk; }
    // yavaşça oyuncuya dön; nefes; ara ara sarsıntı
    const target = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
    let dy = target - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.root.rotation.y += dy * Math.min(1, dt * (this.state === 'lunge' ? 8 : 0.8));
    const br = 1 + Math.sin(this.t * 2.1) * 0.015;
    this.holder.scale.y = this.holder.scale.x * br;
    if (Math.random() < dt * 0.6) this.root.rotation.z = (Math.random() - 0.5) * 0.12; else this.root.rotation.z *= Math.pow(0.05, dt);

    if (this.state === 'watch') {
      this._setOpacity(Math.min(1, this.t / 1.4));
      if (inBeam) this.seenT += dt; else this.seenT = Math.max(0, this.seenT - dt * 0.3);
      if (this.seenT > 0.5) {
        this.state = 'lunge'; this.t = 0;
        const dir = new THREE.Vector3(p.x - this.pos.x, 0, p.z - this.pos.z).normalize();
        this.dir = dir;
        this.d.audio.apparitionSting?.();
        this.d.audio.watcherCry?.(0.55, this._pan());
        this.d.onSeen?.();
      } else if (dist < 4.5 || this.t > 14) { this.state = 'fade'; this.t = 0; }
    } else if (this.state === 'lunge') {
      // oyuncuya doğru iki hızlı sıçrama, sonra yok olur
      const step = (this.t < 0.18 || (this.t > 0.32 && this.t < 0.48)) ? 9 : 0;
      const nx = this.pos.x + this.dir.x * step * dt, nz = this.pos.z + this.dir.z * step * dt;
      if (!this._blocked(nx, nz) && dist > 1.6) { this.pos.x = nx; this.pos.z = nz; }
      this.root.position.set(this.pos.x, 0, this.pos.z);
      if (this.t > 0.5) this._setOpacity(Math.max(0, 1 - (this.t - 0.5) / 0.2));
      if (this.t > 0.72) this._hide();
    } else if (this.state === 'fade') {
      this._setOpacity(Math.max(0, 1 - this.t / 1.2));
      if (this.t > 1.2) this._hide();
    }
  }

  /** Fenerin hemen dışında, ilerde, açık görüş hattında bir yer */
  _start(force = false) {
    if (!this.root) return false;
    const cam = this.d.camera, p = cam.position;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0;
    if (fwd.lengthSq() < 0.01) return false; fwd.normalize();
    for (let tries = 0; tries < 30; tries++) {
      const ang = (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.25) * (force && tries < 5 ? 0 : 1);
      const dir = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      const dist = 8 + Math.random() * 6;
      const x = p.x + dir.x * dist, z = p.z + dir.z * dist;
      if (this._blocked(x, z) || this._blocked(x + 0.5, z) || this._blocked(x - 0.5, z) || this._blocked(x, z + 0.5) || this._blocked(x, z - 0.5)) continue;
      if (!this._visible(x, 1.4, z) || !this._visible(x, 0.3, z)) continue;
      this.pos = new THREE.Vector3(x, 0, z);
      this.root.position.copy(this.pos);
      this.root.rotation.set(0, Math.atan2(p.x - x, p.z - z) + (Math.random() - 0.5) * 1.2, 0);
      this.state = 'watch'; this.t = 0; this.seenT = 0;
      this.shown.add(this.chapter + '-' + this.era);
      this.root.visible = true; this._setOpacity(0);
      this.d.audio.creatureBreath?.(0.25, this._pan(), false, 'gozcu');
      this.d.audio.watcherWhisper?.(0.2, this._pan(), 10); // çok sesli, anlaşılmayan fısıltı
      this.d.sub?.('[karanlıkta bir şey nefes alıyor, fısıldıyor]', x, z);
      return true;
    }
    return false;
  }

  /** Test için: hemen dene */
  force() { this.chapterT = 999; this.t = 999; return this._start(true); }
}
