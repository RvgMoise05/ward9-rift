// ============================================================================
// src/engine/jumpscare.js — Jumpscare Yönetmeni
// Gerilim eğrisini takip eder: uzun sessizlik -> ani varlık + çığlık + kamera
// sarsıntısı + ışık kesilmesi. Senaryolu anlar ve rastgele aralıklar.
// Kurallar TASARIM.md > "Jumpscare Yönetmeni" bölümünde.
// ============================================================================
import * as THREE from 'three';
import { entityFaceTexture } from './textures.js';

export class JumpscareDirector {
  /**
   * @param {object} deps
   * @param {THREE.Scene} deps.scene
   * @param {THREE.PerspectiveCamera} deps.camera
   * @param {import('./audio.js').HorrorAudio} deps.audio
   * @param {HTMLElement} deps.overlay  tam ekran jumpscare katmanı
   * @param {(seconds:number)=>void} deps.blackoutLights ışıkları kes
   * @param {()=>boolean} deps.isActive oyun oynanıyor mu / menü açık mı
   * @param {(evt:object)=>void} [deps.onTrigger] ağ senkronu için
   */
  constructor(deps) {
    this.d = deps;
    this.enabled = true;
    this.tension = 0;            // 0..1
    this.timeSinceLast = 0;
    this.minGap = 45;            // iki jumpscare arası en az saniye
    this.nextRandomAt = 70 + Math.random() * 60;
    this.active = null;          // aktif jumpscare durumu
    this.scriptedDone = new Set();
    this.shake = 0;
    this.count = 0;
    this._buildEntity();
  }

  _buildEntity() {
    // Kameranın önüne aniden fırlayan 3B varlık: yüz düzlemi + karanlık gövde
    const g = new THREE.Group();
    const faceMat = new THREE.MeshBasicMaterial({ map: entityFaceTexture(), transparent: true, opacity: 0 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), faceMat);
    g.add(face);
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.5, 10), bodyMat);
    body.position.set(0, -0.95, -0.05);
    g.add(body);
    // uzun kollar
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.1, 6), bodyMat);
      arm.position.set(s * 0.3, -0.75, 0.05);
      arm.rotation.z = s * 0.35;
      g.add(arm);
    }
    g.visible = false;
    this.entity = g;
    this.faceMat = faceMat;
    this.bodyMat = bodyMat;
    this.d.scene.add(g);
  }

  reset() {
    this.tension = 0; this.timeSinceLast = 0; this.count = 0;
    this.nextRandomAt = 70 + Math.random() * 60;
    this.scriptedDone.clear();
    this._end();
  }

  // Senaryolu jumpscare: aynı id yalnızca bir kez tetiklenir
  scripted(id, opts = {}) {
    if (this.scriptedDone.has(id)) return false;
    this.scriptedDone.add(id);
    if (this.timeSinceLast < (opts.ignoreGap ? 0 : 12)) return false;
    this.trigger({ ...opts, id, scripted: true });
    return true;
  }

  /**
   * @param {object} opts { intensity: 0..1, kind: 'face'|'shadow'|'flicker', broadcast: bool }
   */
  trigger(opts = {}) {
    if (!this.enabled || this.active) return;
    const intensity = opts.intensity ?? 1;
    const kind = opts.kind ?? 'face';
    this.active = { t: 0, intensity, kind, duration: kind === 'flicker' ? 1.2 : 1.5 + intensity * 0.4 };
    this.timeSinceLast = 0;
    this.count++;
    const audio = this.d.audio;
    if (kind !== 'flicker') {
      audio.screech(0.7 + intensity * 0.3);
      this.shake = 1 * intensity;
      this.entity.visible = true;
    } else {
      audio.distantBang();
      this.shake = 0.3;
    }
    audio.duckAmbience(3.5);
    this.d.blackoutLights(kind === 'flicker' ? 1.0 : 1.8);
    if (this.d.overlay) {
      this.d.overlay.classList.remove('hidden');
      this.d.overlay.dataset.kind = kind;
    }
    if (opts.broadcast !== false && this.d.onTrigger) this.d.onTrigger({ id: opts.id || null, kind, intensity });
  }

  _end() {
    this.active = null;
    this.entity.visible = false;
    this.faceMat.opacity = 0;
    this.bodyMat.opacity = 0;
    if (this.d.overlay) this.d.overlay.classList.add('hidden');
  }

  /**
   * @param {number} dt
   * @param {object} ctx { danger: 0..1 (bölge tehlikesi), moving: bool }
   * @returns {{shakeX:number, shakeY:number, shakeRoll:number}}
   */
  update(dt, ctx = {}) {
    this.timeSinceLast += dt;
    // gerilim: zamanla yavaşça artar, tehlike bölgesinde hızlı
    const danger = ctx.danger ?? 0.2;
    this.tension = Math.min(1, this.tension + dt * (0.004 + danger * 0.012));
    this.d.audio.setTension(Math.max(this.tension * 0.6, danger * 0.5));

    // rastgele jumpscare: minimum boşluk geçtiyse ve gerilim yüksekse
    if (!this.active && this.enabled && this.d.isActive() && this.timeSinceLast > this.nextRandomAt && this.tension > 0.45) {
      const kind = Math.random() < 0.6 ? 'face' : (Math.random() < 0.5 ? 'shadow' : 'flicker');
      this.trigger({ kind, intensity: 0.6 + Math.random() * 0.4, id: 'random' });
      this.nextRandomAt = this.minGap + 30 + Math.random() * 70;
      this.tension = 0.1;
    }

    // aktif jumpscare animasyonu
    if (this.active) {
      const a = this.active;
      a.t += dt;
      const p = a.t / a.duration;
      const cam = this.d.camera;
      if (a.kind !== 'flicker') {
        // varlığı kameranın önüne yerleştir, hızla yaklaşsın
        const dir = new THREE.Vector3();
        cam.getWorldDirection(dir);
        const dist = THREE.MathUtils.lerp(1.9, 0.62, Math.min(1, p * 2.2));
        const side = a.kind === 'shadow' ? 0.5 : 0;
        const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
        this.entity.position.copy(cam.position).addScaledVector(dir, dist).addScaledVector(right, side * (1 - p));
        this.entity.position.y -= 0.05;
        this.entity.quaternion.copy(cam.quaternion);
        // titreme
        this.entity.position.x += (Math.random() - 0.5) * 0.04;
        this.entity.position.y += (Math.random() - 0.5) * 0.04;
        const fadeIn = Math.min(1, a.t / 0.05);
        const fadeOut = p > 0.75 ? Math.max(0, 1 - (p - 0.75) / 0.25) : 1;
        const strobe = Math.random() > 0.15 ? 1 : 0.3;
        this.faceMat.opacity = fadeIn * fadeOut * strobe;
        this.bodyMat.opacity = fadeIn * fadeOut * 0.95;
      }
      if (this.d.overlay) {
        const flash = p < 0.12 ? 1 - p / 0.12 : 0;
        this.d.overlay.style.setProperty('--flash', flash.toFixed(3));
        this.d.overlay.style.setProperty('--dark', (p > 0.1 && p < 0.8 ? 0.55 : 0).toFixed(2));
      }
      if (p >= 1) this._end();
    }

    // kamera sarsıntısı sönümü
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const s = this.shake;
    return {
      shakeX: (Math.random() - 0.5) * 0.12 * s,
      shakeY: (Math.random() - 0.5) * 0.12 * s,
      shakeRoll: (Math.random() - 0.5) * 0.18 * s,
    };
  }
}
