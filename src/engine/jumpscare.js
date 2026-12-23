// ============================================================================
// src/engine/jumpscare.js — Jumpscare Yönetmeni
// Gerilim eğrisini takip eder: uzun sessizlik -> ani varlık + çığlık + kamera
// sarsıntısı + ışık kesilmesi. Senaryolu anlar ve rastgele aralıklar.
// Kurallar TASARIM.md > "Jumpscare Yönetmeni" bölümünde.
// ============================================================================
import * as THREE from 'three';
import { entityFaceTexture, horrorFaceTexture, horrorFaceCanvas, FACE_VARIANTS } from './textures.js';
import { buildScanHead, applyScanVariant, SCAN_VARIANTS } from './scanface.js';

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
    this.minGap = 35;            // iki jumpscare arası en az saniye
    this.nextRandomAt = 50 + Math.random() * 50;
    this.active = null;          // aktif jumpscare durumu
    this.scriptedDone = new Set();
    this.shake = 0;
    this.count = 0;
    this._buildEntity();
    // Claude Duet (22.12): gerçek taranmış kafalar yüklenince yüz jumpscare'i onlarla yapılır (scanface.js)
    this.scan = {};
    this.scanVariants = [];
    this._scanLast = -1;
    this.rig = null;       // jumpscare ışığı (main.js bounceLight'ı buraya taşır)
    this.flashCap = null;  // yüz kameranın dibindeyken fener bembeyaz yakmasın
    // Claude Duet (22.12): tam ekran yüz flaşı — 3B yüzün yanında 2-3 karelik bilinçaltı görüntü
    this._variant = -1;
    this._faceUrls = [];
    if (this.d.overlay && this.d.overlay.ownerDocument) {
      const img = this.d.overlay.ownerDocument.createElement('img');
      img.className = 'js-face'; img.alt = '';
      this.d.overlay.appendChild(img);
      this.faceImg = img;
    }
  }

  /** Goji'nin taranmış kafalarından birini ekler (key: 'erkek' | 'kadin'). */
  addScanHead(key, gltf) {
    if (!gltf || this.scan[key]) return;
    try {
      const head = buildScanHead(gltf, key);
      this.d.scene.add(head.group);
      this.scan[key] = head;
      this.scanVariants = SCAN_VARIANTS.map((v, i) => ({ ...v, i })).filter((v) => this.scan[v.head] && (v.head === 'selena' || v.head === 'erkek'));
      // shader'ı şimdi derle: jumpscare anında takılma olmasın
      if (this.d.compile) { head.group.visible = true; try { this.d.compile(head.group); } catch (e) { /* önemli değil */ } head.group.visible = false; }
    } catch (e) { console.warn('Taranmış kafa kurulamadı:', key, e && e.message); }
  }

  /** Kafaların shader'larını bu bölümün ışıklarıyla önceden derle (ilk jumpscare'de takılma olmasın) */
  precompile() {
    if (!this.d.compile) return;
    for (const k in this.scan) {
      const g = this.scan[k].group; if (this.active && this.active.scan && this.active.scan.head === this.scan[k]) continue;
      g.visible = true; try { this.d.compile(g); } catch (e) { /* önemli değil */ } g.visible = false;
    }
  }

  _faceUrl(v) {
    if (this._faceUrls[v] !== undefined) return this._faceUrls[v];
    let url = '';
    try { const c = horrorFaceCanvas(v); url = c && c.toDataURL ? c.toDataURL('image/png') : ''; } catch (e) { url = ''; }
    this._faceUrls[v] = typeof url === 'string' ? url : '';
    return this._faceUrls[v];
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
    this.nextRandomAt = 50 + Math.random() * 50;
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
    // Claude Duet (22.12): sahte korku — kulağının dibinde bir nefes, arkanda bir gıcırtı… ve hiçbir şey.
    // Beklentiyi kurar, bir sonraki gerçek jumpscare'i daha etkili yapar. Işık ve ekran efekti yok.
    if (kind === 'tease') {
      const pan = Math.random() < 0.5 ? -0.95 : 0.95;
      this.d.audio.creatureBreath?.(0.45, pan, false, 'selena');
      setTimeout(() => this.d.audio.creak?.(0.35), 1100);
      this.timeSinceLast = this.minGap * 0.4; // gerçek bir jumpscare'i çok geciktirmesin
      this.tension = Math.min(1, this.tension + 0.25);
      return;
    }
    const dur = { flicker: 1.2, apparition: 1.5, face: 1.35 + intensity * 0.35, shadow: 1.5 + intensity * 0.4 };
    this.active = { t: 0, intensity, kind, duration: dur[kind] ?? 1.6, rollSeed: Math.random() * 10 };
    this.timeSinceLast = 0;
    this.count++;
    const audio = this.d.audio;
    this.entity.scale.set(1, 1, 1);
    // Yunus (23.12): "çizim olan çok daha profesyonel, aniden çıkıyor; oyunda çizim olan ve Selena kalsın".
    // Sonra: "aniden çıkan erkek jumpscare'i de iyi". Yarı yarıya çizim yüz; öbür yarıda ani erkek yüzü ya da Selena.
    const wantScan = kind === 'face' && this.scanVariants.length && !opts.drawn && (opts.variant != null || Math.random() < 0.5);
    if (wantScan) {
      const list = this.scanVariants;
      let v = list[Math.floor(Math.random() * list.length)];
      if (list.length > 1) while (v.i === this._scanLast) v = list[Math.floor(Math.random() * list.length)];
      if (opts.variant != null && list.find((x) => x.i === opts.variant)) v = list.find((x) => x.i === opts.variant);
      this._scanLast = v.i;
      const head = this.scan[v.head];
      applyScanVariant(head, v);
      this.active.scan = { head, v, jerkT: 0, yaw: 0, pitch: 0, roll: 0, snap: 0, full: !!head.cfg.full, voice: head.key === 'erkek' ? 'erkek' : 'kadin' };
      // tam boy (Selena): önce karşında durur, ağzı yavaşça açılır, sonra üstüne atılır — daha uzun sürer
      // Yunus (23.12): "yavaş gelen jumpscare olmamalı" — her yüz anında, sert vuruşla gelir (eski jumpscare sesi)
      if (head.cfg.full) this.active.duration = 1.9 + intensity * 0.3;
      if (audio.faceStinger) audio.faceStinger(intensity); else audio.screech(0.7 + intensity * 0.3);
      this.shake = 1.25 * intensity;
      this.entity.visible = false;
    } else if (kind === 'face') {
      // her seferinde farklı bir yüz (aynısı arka arkaya gelmez)
      const v = (this._variant + 1 + Math.floor(Math.random() * (FACE_VARIANTS - 1))) % FACE_VARIANTS;
      this._variant = v;
      this.faceMat.map = horrorFaceTexture(v); this.faceMat.needsUpdate = true;
      if (this.faceImg) { const u = this._faceUrl(v); if (u) this.faceImg.src = u; }
      if (audio.faceStinger) audio.faceStinger(intensity); else audio.screech(0.7 + intensity * 0.3);
      this.shake = 1.25 * intensity;
      this.entity.visible = true;
    } else if (kind === 'apparition') {
      // uzakta, karanlığın içinde duran biri: ses yok denecek kadar az, sonra ışıklar söner
      this.faceMat.map = horrorFaceTexture(0); this.faceMat.needsUpdate = true;
      audio.apparitionSting?.();
      this.shake = 0.05;
      this.entity.visible = true;
    } else if (kind === 'shadow') {
      this.faceMat.map = this._oldFace || (this._oldFace = entityFaceTexture()); this.faceMat.needsUpdate = true;
      audio.screech(0.7 + intensity * 0.3);
      this.shake = 1 * intensity;
      this.entity.visible = true;
    } else {
      audio.distantBang();
      this.shake = 0.3;
    }
    audio.duckAmbience(kind === 'apparition' ? 2.5 : 3.5);
    this.d.blackoutLights(kind === 'flicker' ? 1.0 : kind === 'apparition' ? 0.15 : 1.8);
    if (this.d.overlay) {
      this.d.overlay.classList.remove('hidden');
      this.d.overlay.dataset.kind = kind;
    }
    if (opts.broadcast !== false && this.d.onTrigger) this.d.onTrigger({ id: opts.id || null, kind, intensity });
  }

  _end() {
    const was = this.active;
    this.active = null;
    this.entity.visible = false;
    this.faceMat.opacity = 0;
    this.bodyMat.opacity = 0;
    this.entity.scale.set(1, 1, 1);
    for (const k in this.scan) { this.scan[k].group.visible = false; this.scan[k].U.uOpen.value = 0; }
    this.rig = null; this.flashCap = null;
    if (this.d.overlay) { this.d.overlay.classList.add('hidden'); this.d.overlay.style.setProperty('--face', '0'); }
    if (was && was.kind === 'apparition') this.d.blackoutLights(0.7); // görüntü kaybolurken ışıklar bir an söner
  }

  // Yüz saldırısı: önce bir kare zifiri karanlık, sonra yüz bir anda kameranın dibinde.
  // Kafa titreyerek yana yatar, ağız çığlıkla gerilir, ara karelerde tam ekran yüz flaşı.
  _animFace(a, cam) {
    const dark = 0.07;
    const dir = new THREE.Vector3(); cam.getWorldDirection(dir);
    if (a.t < dark) {
      this.faceMat.opacity = 0; this.bodyMat.opacity = 0;
      if (this.d.overlay) this.d.overlay.style.setProperty('--face', '0');
      return;
    }
    const k = Math.min(1, (a.t - dark) / 0.14);
    const ease = 1 - Math.pow(1 - k, 3);
    const dist = THREE.MathUtils.lerp(0.95, 0.43, ease);
    this.entity.position.copy(cam.position).addScaledVector(dir, dist);
    this.entity.position.y -= 0.03;
    this.entity.quaternion.copy(cam.quaternion);
    // sarsak kafa: yüksek frekanslı titreme + ağır bir yana yatış
    const tw = Math.sin(a.t * 47 + a.rollSeed) * 0.07 + (Math.random() - 0.5) * 0.09;
    this.entity.rotateZ(tw + Math.sin(a.t * 3.1) * 0.12);
    this.entity.position.x += (Math.random() - 0.5) * 0.035;
    this.entity.position.y += (Math.random() - 0.5) * 0.035;
    // çığlıkla gerilen yüz
    const scream = 1 + 0.16 * Math.max(0, Math.sin(a.t * 9)) * ease;
    this.entity.scale.set(1 - (scream - 1) * 0.35, scream, 1);
    const p = a.t / a.duration;
    const fadeOut = p > 0.8 ? Math.max(0, 1 - (p - 0.8) / 0.2) : 1;
    const strobe = !this.reduceFlash && Math.random() < 0.1 ? 0 : 1;
    this.faceMat.opacity = fadeOut * strobe;
    this.bodyMat.opacity = fadeOut * 0.95;
    // tam ekran flaş: ilk vuruşta ve birkaç rastgele karede
    let f = 0;
    if (this.reduceFlash) f = 0; // ışığa duyarlı mod: tam ekran flaş yok
    else if (a.t < dark + 0.09) f = 0.85;
    else if (Math.random() < 0.06 && p < 0.7) f = 0.55;
    if (this.d.overlay) this.d.overlay.style.setProperty('--face', f.toFixed(2));
  }

  // Gerçek kafa: bir kare zifiri karanlık, sonra kafa kameranın dibinde. Sarsak, kesik kesik titreyerek
  // seğirir; çene insanın açamayacağı kadar sarkar. Alttan soğuk bir ışık, fener ise sönük ve kesik kesik.
  _animScan(a, cam) {
    const S = a.scan, head = S.head, g = head.group, U = head.U;
    const dark = 0; // Yunus (23.12): önce ekran kararmasın, yüz ilk karede gelsin
    const p = a.t / a.duration;
    if (this.d.overlay) this.d.overlay.style.setProperty('--face', '0');
    this.flashCap = 0.9;
    const k = Math.min(1, (a.t - dark) / 0.04);
    const ease = 1 - Math.pow(1 - k, 3);
    let dist = THREE.MathUtils.lerp(0.34, 0.24, ease) - Math.min(0.04, Math.max(0, a.t - 0.25) * 0.035);
    // tam boy: 0,85 m önde dikilir (baştan bele görünür), STAND saniye sonra yüzü kameranın dibine atılır
    const STAND = 0.38; // kısa: anında belirir, hemen üstüne atılır
    let lift = 0, stand = 0;
    if (S.full) {
      const lj = Math.min(1, Math.max(0, (a.t - STAND) / 0.12)); // atılış
      if (a.t >= STAND && !S.screamed) { S.screamed = true; this.shake = 1.3 * a.intensity; }
      const le = lj * lj * (3 - 2 * lj);
      stand = 1 - le;
      dist = THREE.MathUtils.lerp(0.62, 0.24, le);
      lift = 0.15 * stand; // kadraj: yüz üstte, göğüs ve kollar görünsün
    }
    // kaçarken geri çekilip karanlığa gömülür
    const out = p > 0.84 ? (p - 0.84) / 0.16 : 0;
    dist += out * out * 0.9;
    // ara karelerde gözler ekranı doldurur (eski tam ekran flaşın yerine)
    S.snap = Math.max(0, S.snap - 1);
    if (!this.reduceFlash && S.snap === 0 && p > 0.15 && p < 0.7 && Math.random() < 0.05) S.snap = 2;
    if (S.snap > 0) dist = 0.16;
    // kesik kesik seğirme: ara ara yeni bir duruşa sertçe atlar
    S.jerkT -= Math.max(0, a.t - (S.lastT ?? a.t)); S.lastT = a.t;
    if (S.jerkT <= 0) {
      S.jerkT = 0.035 + Math.random() * 0.06;
      const j = a.intensity;
      const amp = 1 - 0.65 * stand; // dikilirken daha küçük, ürkütücü seğirmeler
      S.yaw = (Math.random() - 0.5) * 0.24 * j * amp; S.pitch = (Math.random() - 0.5) * 0.16 * j * amp; S.roll = (Math.random() - 0.5) * 0.3 * j * amp;
    }
    const vib = Math.sin(a.t * 61 + a.rollSeed) * 0.045;
    const dir = new THREE.Vector3(); cam.getWorldDirection(dir);
    g.position.copy(cam.position).addScaledVector(dir, dist);
    g.quaternion.copy(cam.quaternion);
    if (lift) g.translateY(lift); // yüz kadrajın üstünde, gövde altında
    g.rotateY(S.yaw + vib * (1 - 0.7 * stand)); g.rotateX(S.pitch - 0.05); g.rotateZ(S.roll + S.v.tilt + Math.sin(a.t * 2.3) * 0.05);
    g.scale.setScalar(1.06);
    // ağız: hızla sonuna kadar açılır, çığlıkla atar
    let open = 0.55 + 0.45 * Math.min(1, a.t / 0.08); // ağız ilk karede açık, hemen sonuna kadar
    if (S.full) open = stand > 0.01 ? 0.7 : 1;
    U.uOpen.value = open * (0.86 + 0.14 * Math.max(0, Math.sin(a.t * 12))) * (1 - out * 0.5);
    U.uTime.value = a.t; U.uFlutter.value = 1;
    const strobe = !this.reduceFlash && p > 0.2 && Math.random() < 0.06;
    g.visible = !strobe;
    // ışık: yüzün altından ve biraz önünden soğuk, çiğ bir ışık
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const pos = g.position.clone().addScaledVector(up, -0.17 - 0.12 * stand).addScaledVector(dir, -0.17 - 0.3 * stand);
    const flick = this.reduceFlash ? 1 : (Math.random() < 0.12 ? 0.35 : 1);
    this.rig = { pos, color: 0xb8c8d8, intensity: (0.55 + 0.6 * stand) * flick * (1 - out) };
    if (S.full) this.flashCap = 0.9 + 1.6 * stand;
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
      const r = Math.random();
      const kind = r < 0.45 ? 'face' : r < 0.7 ? 'tease' : r < 0.85 ? 'shadow' : 'flicker';
      this.trigger({ kind, intensity: 0.6 + Math.random() * 0.4, id: 'random' });
      // sahte korkudan sonra gerçeği daha yakında gelir
      this.nextRandomAt = kind === 'tease' ? this.minGap * 0.4 + 20 + Math.random() * 25 : this.minGap + 30 + Math.random() * 70;
      this.tension = kind === 'tease' ? 0.5 : 0.1;
    }

    // aktif jumpscare animasyonu
    if (this.active) {
      const a = this.active;
      a.t += dt;
      const p = a.t / a.duration;
      const cam = this.d.camera;
      if (a.kind === 'face' && a.scan) {
        this._animScan(a, cam);
      } else if (a.kind === 'face') {
        this._animFace(a, cam);
      } else if (a.kind === 'apparition') {
        // koridorun ucunda, fenerin menzilinin hemen dışında duran uzun bir figür
        const dir = new THREE.Vector3(); cam.getWorldDirection(dir); dir.y = 0; dir.normalize();
        this.entity.position.copy(cam.position).addScaledVector(dir, 5.2);
        this.entity.position.y = cam.position.y + 0.15;
        this.entity.quaternion.copy(cam.quaternion);
        const vis = p < 0.85 ? Math.min(1, a.t / 0.25) : 0;
        this.faceMat.opacity = vis * 0.55 * (Math.random() < 0.08 ? 0.2 : 1);
        this.bodyMat.opacity = vis * 0.95;
        this.entity.scale.set(1, 1.15, 1);
      } else if (a.kind !== 'flicker') {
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
      if (this.d.overlay && a.kind !== 'apparition') {
        let flash = a.kind === 'face' ? (a.scan ? (a.t < 0.05 ? 0.55 * (1 - a.t / 0.05) : 0) : (a.t > 0.07 && a.t < 0.16 ? 1 - (a.t - 0.07) / 0.09 : 0)) : (p < 0.12 ? 1 - p / 0.12 : 0);
        if (this.reduceFlash) flash *= 0.15;
        this.d.overlay.style.setProperty('--flash', flash.toFixed(3));
        const dk = a.kind === 'face' ? (a.scan ? (p < 0.8 ? 0.12 : 0) : (a.t < 0.07 ? 1 : (p < 0.8 ? 0.18 : 0))) : (p > 0.1 && p < 0.8 ? 0.55 : 0);
        this.d.overlay.style.setProperty('--dark', dk.toFixed(2));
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
