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
      if (this.shoulderAct && this.shoulderAct.head === this.scan[k]) continue;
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
    this._endShoulder();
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
    if (this.shoulderAct && (opts.ignoreGap || opts.force)) this._endShoulder(); // kurgulanmış bir an omuzdaki Selena'yı söndürür, kaybolmaz
    if (opts.force && this.active) this._end(); // yakalanma anı her şeyin önüne geçer
    if (!this.enabled || this.active || this.shoulderAct) return;
    const intensity = opts.intensity ?? 1;
    const kind = opts.kind ?? 'face';
    // Yakalanma (Yunus 24.12: "karakterler yakaladığında o karakter kendi yüzüyle ekrana saldırmalı"):
    // ekranda çizim ya da başka bir yüz yok; yakalayan beden kendi kendine kameraya atılır (creature.js, frozen.js),
    // burada yalnızca ses, sarsıntı ve ekranın kısa beyaz vuruşu var. Işığı atılan beden kendisi verir (this.rig).
    if (kind === 'body') {
      this.active = { t: 0, intensity, kind, duration: opts.duration ?? 1.0 };
      this.timeSinceLast = 0; this.count++;
      const audio = this.d.audio;
      if (audio.faceStinger) audio.faceStinger(intensity); else audio.screech(0.8 + intensity * 0.2);
      this.shake = 1.35 * intensity;
      audio.duckAmbience(3.5);
      if (this.d.overlay) { this.d.overlay.classList.remove('hidden'); this.d.overlay.dataset.kind = 'body'; }
      return;
    }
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
      // Yunus (24.12): "erkek tarama yüzü diğerlerine nazaran daha az çıkmalı" — taramaların beşte biri erkek,
      // gerisi Selena; genel havuzda erkek yüzü ~%10, çizim yüzler ~%50, Selena ~%40
      const heads = [...new Set(list.map((x) => x.head))];
      const head0 = heads.length > 1 ? (Math.random() < 0.2 ? 'erkek' : 'selena') : heads[0];
      const sub = list.filter((x) => x.head === head0);
      let v = sub[Math.floor(Math.random() * sub.length)];
      if (sub.length > 1) while (v.i === this._scanLast) v = sub[Math.floor(Math.random() * sub.length)];
      if (opts.variant != null && list.find((x) => x.i === opts.variant)) v = list.find((x) => x.i === opts.variant);
      this._scanLast = v.i;
      if (v.head === 'selena' && !opts.selenaMode && opts.variant == null && Math.random() < 0.25 && this.scan.selena) {
        this.active = null; this.count--;
        if (this.shoulder()) return;
      }
      const head = this.scan[v.head];
      applyScanVariant(head, v);
      this.active.scan = { head, v, jerkT: 0, yaw: 0, pitch: 0, roll: 0, snap: 0, full: !!head.cfg.full, voice: head.key === 'erkek' ? 'erkek' : 'kadin' };
      // tam boy (Selena): önce karşında durur, ağzı yavaşça açılır, sonra üstüne atılır — daha uzun sürer
      // Yunus (23.12): "yavaş gelen jumpscare olmamalı" — her yüz anında, sert vuruşla gelir (eski jumpscare sesi)
      if (head.cfg.full) this.active.duration = 1.9 + intensity * 0.3;
      // Selena'nın üç hali (Yunus 23.12): üstüne atılma, ekrana yapışan kanlı eller, boğazdaki yaraya yakın çekim
      const S0 = this.active.scan;
      if (head.cfg.full) {
        // boğaz yakın çekimi denendi ama bu modelde kadraj göğse kayıyordu; kapalı (yalnızca selenaMode ile)
        const modes = ['lunge', 'hands'];
        let m = opts.selenaMode || modes[Math.floor(Math.random() * modes.length)];
        if (!opts.selenaMode && m === this._selenaLast) m = modes[(modes.indexOf(m) + 1) % modes.length];
        this._selenaLast = m; S0.mode = m;
        if (m === 'throat') this.active.duration = 2.6;
        if (m === 'hands') this.active.duration = 2.2;
      }
      if (S0.mode === 'throat') { audio.creatureBreath?.(0.6, 0, false, 'selena'); this.shake = 0.05; }
      else if (S0.mode === 'hands') { audio.lockerBang?.(0.9); setTimeout(() => this.active && audio.lockerBang?.(1), 120); this.shake = 0.9; this._hands(true); }
      else { if (audio.faceStinger) audio.faceStinger(intensity); else audio.screech(0.7 + intensity * 0.3); this.shake = 1.25 * intensity; }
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

  // Selena omzunun üstünde (Yunus 23.12: "arkadan, fener döndüğünde omzunun üstünde, çok yakında durur"):
  // ekran efekti yok; dünyada, arkanda 0,7 m ötede durur. Dönüp ona bakınca bir an sonra çığlıkla kaybolur;
  // dönmezsen kulağının dibinde fısıldayıp gider.
  shoulder() {
    const head = this.scan && this.scan.selena;
    if (!head || this.active || this.shoulderAct) return false;
    const cam = this.d.camera;
    const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize();
    const right = new THREE.Vector3(-f.z, 0, f.x);
    const side = Math.random() < 0.5 ? -1 : 1;
    const pos = cam.position.clone().addScaledVector(f, -0.34).addScaledVector(right, 0.1 * side);
    pos.y = cam.position.y + 0.08; // yüzü göz hizasının biraz üstünde: kadrajı yüz doldurur, gövde aşağıda kalır
    const v = this.scanVariants.find((x) => x.head === 'selena') || null;
    if (v) applyScanVariant(head, v);
    this.shoulderAct = { head, pos, t: 0, seen: 0, side, done: false };
    head.group.visible = true;
    head.U.uOpen.value = 0.12;
    if (head.U.uBodyFade) head.U.uBodyFade.value = 1; // yalnız yüzü ve boynu karanlıktan seçilsin
    this.timeSinceLast = 0;
    this.d.audio.creatureBreath?.(0.5, -side * 0.9, false, 'selena');
    return true;
  }

  _endShoulder() {
    const A = this.shoulderAct; if (!A) return;
    A.head.group.visible = false; A.head.U.uOpen.value = 0; if (A.head.U.uBodyFade) A.head.U.uBodyFade.value = 0;
    this.rig = null; this.flashCap = null; this.shoulderAct = null;
  }

  _animShoulder(dt) {
    const A = this.shoulderAct, cam = this.d.camera, g = A.head.group, U = A.head.U;
    A.t += dt;
    g.position.copy(A.pos);
    g.lookAt(cam.position.x, A.pos.y, cam.position.z); // yüzü (+z) sana dönük
    g.rotateX(0.22); // başı sana doğru eğik
    g.rotateZ(0.18 * A.side + Math.sin(A.t * 1.3) * 0.03);
    g.scale.setScalar(1.0);
    U.uTime.value = A.t; U.uFlutter.value = 0.4;
    const to = A.pos.clone().sub(cam.position); const d = to.length(); to.normalize();
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const look = fwd.dot(to);
    // alttan soğuk, sönük bir ışık: döndüğünde seçilsin
    this.rig = { pos: A.pos.clone().add(new THREE.Vector3(0, -0.35, 0)).addScaledVector(to, -0.3), color: 0x9fb0c4, intensity: 0.5 };
    if (look > 0.72 && d < 2) A.seen += dt;
    this.flashCap = look > 0.5 ? 0.5 : null; // dibindeki yüzü fener bembeyaz yakmasın
    if (A.seen > 0.3 && !A.done) {
      A.done = true; A.end = A.t + 0.22;
      U.uOpen.value = 1; this.shake = 1.2; this.d.audio.faceStinger?.(0.85);
    }
    if (!A.done && A.t > 9) { A.done = true; A.end = A.t; this.d.audio.whisper?.(); }
    if (A.done && A.t >= A.end) this._endShoulder();
  }

  // ekrana çarpıp yapışan iki kanlı el (yalnızca ekranda, dünyada değil)
  _hands(on) {
    if (!this.d.overlay) return;
    let el = this._handsEl;
    if (!el) {
      el = this._handsEl = document.createElement('div');
      el.className = 'js-hands';
      for (const side of ['l', 'r']) {
        const cv = document.createElement('canvas'); cv.width = 360; cv.height = 460; cv.className = 'hand ' + side;
        const g = cv.getContext('2d');
        g.translate(180, 260); if (side === 'r') g.scale(-1, 1);
        const blood = (a) => `rgba(${90 + Math.random() * 40},${4 + Math.random() * 8},${6 + Math.random() * 6},${a})`;
        const blob = (x, y, rx, ry, rot, a) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = blood(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.restore(); };
        // avuç ve parmaklar, kenarları pürüzlü
        for (let k = 0; k < 40; k++) blob((Math.random() - 0.5) * 120, 40 + (Math.random() - 0.5) * 120, 30 + Math.random() * 30, 30 + Math.random() * 40, Math.random() * 3, 0.12);
        blob(0, 40, 92, 110, 0, 0.85);
        const fingers = [[-78, -70, -0.45, 82], [-32, -120, -0.12, 104], [12, -132, 0.04, 110], [55, -112, 0.2, 96], [96, -10, 0.95, 70]];
        for (const [x, y, r, L] of fingers) { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = blood(0.85); g.beginPath(); g.roundRect(-17, -L / 2, 34, L, 17); g.fill(); g.restore(); }
        // akan damlalar
        for (let k = 0; k < 9; k++) { const x = (Math.random() - 0.5) * 170, y = 90 + Math.random() * 40, L = 40 + Math.random() * 140; const gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, blood(0.8)); gr.addColorStop(1, blood(0)); g.fillStyle = gr; g.fillRect(x, y, 4 + Math.random() * 6, L); }
        // deri izi: kanın tutmadığı ince çizgiler ve boşluklar (düz bir leke gibi durmasın), koyu pıhtılar
        g.globalCompositeOperation = 'destination-out';
        for (let k = 0; k < 900; k++) { const x = (Math.random() - 0.5) * 240, y = -190 + Math.random() * 360; g.fillStyle = `rgba(0,0,0,${0.25 + Math.random() * 0.6})`; g.beginPath(); g.ellipse(x, y, 1 + Math.random() * 5, 0.6 + Math.random() * 1.6, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
        for (let k = 0; k < 26; k++) { g.save(); g.translate(0, 40); g.rotate((Math.random() - 0.5) * 0.5); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 18 + k * 3.4, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.restore(); }
        g.globalCompositeOperation = 'source-over';
        for (let k = 0; k < 30; k++) blob((Math.random() - 0.5) * 170, -120 + Math.random() * 260, 2 + Math.random() * 7, 2 + Math.random() * 6, Math.random() * 3, 0.9);
        g.fillStyle = 'rgba(40,0,2,0.5)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse((Math.random() - 0.5) * 110, 20 + Math.random() * 90, 6 + Math.random() * 16, 4 + Math.random() * 10, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
        el.appendChild(cv);
      }
      this.d.overlay.parentNode.appendChild(el);
    }
    el.classList.toggle('on', on);
  }

  _end() {
    this._hands(false);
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
    if (S.full && S.mode === 'throat') {
      // boğazdaki yaraya yakın çekim: başı geriye düşmüş, boğaz ve akan kan kadrajın ortasında, kadraj köprücük
      // kemiğinde kesik; sonra baş birden kameraya döner ve atılır
      const TURN = 1.0;
      const tj = Math.min(1, Math.max(0, (a.t - TURN) / 0.08));
      if (a.t >= TURN && !S.screamed) { S.screamed = true; this.shake = 1.4 * a.intensity; this.d.audio.faceStinger?.(a.intensity); }
      const hold = 1 - tj;
      const dir0 = new THREE.Vector3(); cam.getWorldDirection(dir0);
      const tilt = -0.36 * hold + Math.sin(a.t * 2.1) * 0.015 * hold;          // baş hafif geriye
      const q = cam.quaternion.clone()
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt - 0.05 * tj))
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), S.v.tilt * tj + 0.06 * hold));
      g.quaternion.copy(q);
      // hedef nokta: elde boğaz (gözlerin ~17 cm altı), atılışta yüz
      const local = new THREE.Vector3(0, -0.17 * hold, -0.03 * hold).multiplyScalar(1.06);
      const target = cam.position.clone().addScaledVector(dir0, THREE.MathUtils.lerp(0.3, 0.22, tj));
      if (hold > 0) { const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); target.addScaledVector(up, 0.035); } // kadrajın altı köprücük kemiğinde kesilsin
      g.position.copy(target).sub(local.applyQuaternion(q));
      if (tj > 0) g.rotateY((Math.random() - 0.5) * 0.14 * tj);
      g.scale.setScalar(1.06);
      U.uOpen.value = hold > 0.5 ? 0.05 + Math.sin(a.t * 3) * 0.02 : 1;
      U.uTime.value = a.t; U.uFlutter.value = 1;
      g.visible = true;
      const up0 = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      this.rig = { pos: g.position.clone().addScaledVector(up0, -0.12).addScaledVector(dir0, -0.2), color: 0xb8c8d8, intensity: 0.5 + 0.3 * tj };
      this.flashCap = 0.8;
      return;
    }
    if (S.full && S.mode === 'hands') {
      // eller ekrana yapışır, arkasında yüz yarım saniye durur, sonra el izlerinin arasından atılır
      const LUNGE = 0.75;
      const lj = Math.min(1, Math.max(0, (a.t - LUNGE) / 0.1));
      if (a.t >= LUNGE && !S.screamed) { S.screamed = true; this.shake = 1.3 * a.intensity; this.d.audio.faceStinger?.(a.intensity); }
      stand = 1 - lj;
      dist = THREE.MathUtils.lerp(0.42, 0.23, lj);
      lift = 0.02 * stand;
    } else if (S.full) {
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

    if (this.shoulderAct) this._animShoulder(dt);

    // rastgele jumpscare: minimum boşluk geçtiyse ve gerilim yüksekse
    if (!this.active && !this.shoulderAct && this.enabled && this.d.isActive() && this.timeSinceLast > this.nextRandomAt && this.tension > 0.45) {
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
      } else if (a.kind !== 'flicker' && a.kind !== 'body') {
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
        let flash = a.kind === 'body' ? (a.t > 0.18 && a.t < 0.26 ? 0.45 * (1 - (a.t - 0.18) / 0.08) : 0) : a.kind === 'face' ? (a.scan ? (a.t < 0.05 ? 0.55 * (1 - a.t / 0.05) : 0) : (a.t > 0.07 && a.t < 0.16 ? 1 - (a.t - 0.07) / 0.09 : 0)) : (p < 0.12 ? 1 - p / 0.12 : 0);
        if (this.reduceFlash) flash *= 0.15;
        this.d.overlay.style.setProperty('--flash', flash.toFixed(3));
        const dk = a.kind === 'body' ? (p < 0.85 ? 0.22 : 0) : a.kind === 'face' ? (a.scan ? (p < 0.8 ? 0.12 : 0) : (a.t < 0.07 ? 1 : (p < 0.8 ? 0.18 : 0))) : (p > 0.1 && p < 0.8 ? 0.55 : 0);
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
