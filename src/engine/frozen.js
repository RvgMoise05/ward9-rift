// ============================================================================
// src/engine/frozen.js — Bölüm 3 "bakmayınca yaklaşan" donmuş Orhan (Claude Duet)
//
// 2026'da Uyku Odası 03:11'de donmuş; köşede Orhan'ın donmuş bedeni duruyor (Goji'nin
// `world.orhanMesh` modeli). Oyuncu ona bakmadığı her an, figür bir adım yaklaşır.
// Bakıldığında kıpırdamaz. Fener kapalıyken bakmak yetmez: karanlıkta da yaklaşır
// (çok yakın değilse). Oyuncuya dokunacak kadar yaklaşırsa yüz jumpscare'i, sonra
// figür köşesine geri döner ve bir süre bekler. İlerleme silinmez.
//
// Yalnızca yerel bir korku: ağa bir şey göndermez (1986'da bu figür yok).
// ============================================================================
import * as THREE from 'three';

const STEP_EVERY = 1.05;   // sn: bakılmadığında adım aralığı
const STEP_LEN = 0.5;      // m
const TOUCH = 1.15;        // m: bu kadar yaklaşınca yakalar
const FOV_DOT = 0.57;      // ~55° yarım görüş açısı

export class FrozenWatcher {
  /**
   * @param {object} d
   * @param {THREE.Camera} d.camera
   * @param {object} d.audio
   * @param {object} d.jumpscare
   * @param {(t:string, s?:number)=>void} d.say
   * @param {(x:number,z:number)=>boolean} d.collides
   */
  constructor(d) {
    this.d = d;
    this.mesh = null;
    this._fwd = new THREE.Vector3();
  }

  /** mesh: donmuş figür (yoksa null). zone(p): oyuncu bu bölgedeyken figür canlanır. */
  attach(mesh, zone) {
    this.mesh = mesh || null;
    this.zone = zone || (() => false);
    this.home = mesh ? { x: mesh.position.x, z: mesh.position.z, ry: mesh.rotation.y } : null;
    this.timer = 0;
    this.cooldown = 0;
    this.movedUnseen = 0;
    this.steps = 0;
    this.warned = false;
    this.catches = 0;
  }

  _send(x, z) {
    // figürün kendi gövdesi çarpışma kutusu değil; yalnızca duvarlar ve bariyerler engeller
    if (this.d.collides(x, z)) return false;
    this.mesh.position.x = x; this.mesh.position.z = z;
    return true;
  }

  /**
   * @param {number} dt
   * @param {{active:boolean, era:string, flashOn:boolean}} c
   */
  update(dt, c) {
    const m = this.mesh;
    if (!m || !c.active || c.era !== 'future') return;
    const cam = this.d.camera.position;
    if (!this.zone(cam)) { this.timer = 0; return; }
    if (this.cooldown > 0) { this.cooldown -= dt; return; }

    const dx = cam.x - m.position.x, dz = cam.z - m.position.z;
    const dist = Math.hypot(dx, dz);
    this.d.camera.getWorldDirection(this._fwd); this._fwd.y = 0; this._fwd.normalize();
    const dot = dist > 0.01 ? (-dx / dist) * this._fwd.x + (-dz / dist) * this._fwd.z : 1;
    const seen = dot > FOV_DOT && (c.flashOn || dist < 2.4);

    if (seen) {
      this.timer = 0;
      if (this.movedUnseen >= 2) {
        // döndün ve o daha yakın: kısa bir sarsıntı, ilk seferde bir cümle
        this.d.audio.screech?.(0.28);
        this.d.jumpscare.trigger?.({ kind: 'flicker', intensity: 0.35, broadcast: false });
        if (!this.warned) {
          this.warned = true;
          this.d.say('Donmuş figür… az önce köşedeydi. Şimdi daha yakın. Sırtını ona dönme.', 5);
        }
      }
      this.movedUnseen = 0;
      return;
    }

    this.timer += dt;
    if (this.timer < STEP_EVERY) return;
    this.timer = 0;
    const len = Math.min(STEP_LEN, Math.max(0, dist - 0.6));
    const ux = dx / (dist || 1), uz = dz / (dist || 1);
    const nx = m.position.x + ux * len, nz = m.position.z + uz * len;
    if (!this._send(nx, nz)) { if (!this._send(nx, m.position.z)) this._send(m.position.x, nz); }
    m.rotation.y = Math.atan2(cam.x - m.position.x, cam.z - m.position.z);
    this.movedUnseen++;
    this.steps++;
    const pan = Math.max(-1, Math.min(1, -(ux * this._fwd.z - uz * this._fwd.x)));
    this.d.audio.frozenStep?.(0.18 + Math.min(0.25, 1.5 / Math.max(1, dist)), pan);

    const nd = Math.hypot(cam.x - m.position.x, cam.z - m.position.z);
    if (nd < TOUCH) {
      this.catches++;
      this.d.jumpscare.trigger?.({ kind: 'face', intensity: 1, broadcast: true });
      this.d.say('Buz gibi bir el omzuna dokundu. Döndüğünde figür yine köşesinde… kıpırdamadan duruyor.', 5.5);
      m.position.x = this.home.x; m.position.z = this.home.z; m.rotation.y = this.home.ry;
      this.cooldown = 18;
      this.movedUnseen = 0;
    }
  }
}
