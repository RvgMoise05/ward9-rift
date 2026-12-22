// ============================================================================
// src/engine/soundscape.js — Yönlü ortam sesleri ve "sessizlik" korkusu (Claude Duet, 22.12)
//
// 1) Ses manzarası: oyuncunun çevresinde, çoğu zaman bir duvarın ARDINDA, gerçek 3B
//    konumlu sesler çalar (Web Audio HRTF). Ses ile oyuncu arasında kaç duvar varsa
//    o kadar boğuk ve kısık duyulur. 1986: hemşire topuk sesleri, borular, uzak bir radyo,
//    sedye tekerleği. 2026: ağır ıslak adımlar, inleyen borular, duvar ardında fısıltı,
//    tırmalama, üç kez vurulan duvar.
// 2) Sessizlik korkusu: her bölümde ve her zamanda bir kez. Ortam sesi çekilir, kalp atışı
//    duyulur, arkadan yaklaşan adımlar ve kulağının dibinde bir fısıltı… Oyuncu arkasını
//    dönerse yüzle karşılaşır; dönmezse omzunun arkasından bir vuruş ve gölge.
// ============================================================================

const TAU = Math.PI * 2;

export class SoundScape {
  /** d: { audio, camera, getWorld(), jumpscare, say(text, sec), canScare() } */
  constructor(d) {
    this.d = d;
    this.next = 6;
    this.era = 'past'; this.chapter = 1;
    this.timeInChapter = 0;
    this.build = null;           // sessizlik korkusu (devam eden)
    this.buildDone = new Set();  // "bölüm-zaman" anahtarları
    this.moving = [];            // hareket eden kaynaklar (adımlar, sedye)
    this.enabled = true;
    this.samples = {};           // Goji'nin CC0 kayıtları (assets/audio): ad → AudioBuffer
    this._loops = [];
  }

  /** Gerçek kayıtlı sesler gelince (main.js yükler) */
  setSamples(map) { Object.assign(this.samples, map); this._startLoops(); }

  _play(out, name, t, rate = 1, vol = 1) {
    if (!this.samples[name]) { // ön ekle rastgele seçim (ör. 'boru-tikirtisi-')
      const keys = Object.keys(this.samples).filter((k) => k.startsWith(name));
      if (!keys.length) return false;
      name = keys[Math.floor(Math.random() * keys.length)];
    }
    const buf = this.samples[name]; if (!buf) return false;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(out); src.start(t);
    return true;
  }

  // arka planda sürekli dönen kayıtlar: 2026'da bodrum rüzgârı, B2'de su damlaları
  _startLoops() {
    const ctx = this.ctx; if (!ctx) return;
    for (const l of this._loops) { try { l.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); l.src.stop(ctx.currentTime + 2); } catch (e) {} }
    this._loops = [];
    const want = [];
    const fut = this.era === 'future', ch = this.chapter;
    const pick = (pre) => { const ks = Object.keys(this.samples).filter((k) => k.startsWith(pre)); return ks.length ? ks[Math.floor(Math.random() * ks.length)] : null; };
    // gerçek kayıt döngüleri (Goji'nin CC0 sesleri, 22.12): bölüm ve zamana göre katmanlar
    if (fut) { want.push(['bodrum-ambiyansi.mp3', 0.16]); want.push(['havalandirma-ruzgari-dongusu.ogg', 0.09]); }
    else if (ch !== 5) want.push(['floresan-vizilti-dongusu.ogg', 0.035]);
    if (ch === 1 && !fut) want.push(['jenerator-dongusu.ogg', 0.03]);
    if (ch === 2) { want.push([pick('damlama-dongusu-') || 'bodrum-su-damlasi.ogg', fut ? 0.22 : 0.07]); if (fut) want.push(['akan-su-dongusu.ogg', 0.05]); else want.push(['pompa-motoru-dongusu.ogg', 0.03]); }
    if (ch === 3 && !fut) { want.push(['duvar-saati-tikirtisi-dongusu.ogg', 0.06]); want.push(['elektrik-viziltisi-dongusu.ogg', 0.04]); } // 2026'da saat donmuş: tıkırtı yok
    if (ch === 4 && fut) want.push([pick('damlama-dongusu-'), 0.06]);
    if (ch === 5) { want.push(['reaktor-ugultu-dongusu.ogg', fut ? 0.07 : 0.13]); if (fut) want.push(['kivilcim-citirtisi-dongusu.ogg', 0.04]); else want.push(['elektrik-viziltisi-dongusu.ogg', 0.05]); }
    if (!this.bed) { this.bed = ctx.createGain(); this.bed.connect(this.d.audio.master); }
    for (const [n, v] of want) {
      const buf = n && this.samples[n]; if (!buf) continue;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.linearRampToValueAtTime(v, ctx.currentTime + 3);
      src.connect(g); g.connect(this.bed); src.start(ctx.currentTime, Math.random() * buf.duration);
      this._loops.push({ src, g });
    }
  }

  get ctx() { return this.d.audio.ctx; }

  reset(chapter, era) {
    this.chapter = chapter; this.era = era;
    this.timeInChapter = 0;
    this.next = 8 + Math.random() * 6;
    this.moving.length = 0;
    if (this.build) this._endBuild();
    if (this.ctx && this.d.audio.started) this._startLoops();
  }

  // -------------------------------------------------------------------------
  // Konum, duvar sayımı, 3B çıkış
  // -------------------------------------------------------------------------
  _wallsBetween(ax, az, bx, bz) {
    const w = this.d.getWorld();
    if (!w || !w.colliders) return 0;
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 0.35));
    let walls = 0, inside = null;
    for (let i = 1; i < n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      let hit = null;
      for (const c of w.colliders) {
        if (c.disabled || c.prop) continue;
        if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) { hit = c; break; }
      }
      if (hit && hit !== inside) walls++;
      inside = hit;
    }
    return walls;
  }

  /** 3B konumlu, duvar sayısına göre boğulmuş bir çıkış düğümü döndürür. */
  _out(x, y, z, vol = 1, walls = null) {
    const ctx = this.ctx;
    const cam = this.d.camera.position;
    if (walls === null) walls = this._wallsBetween(cam.x, cam.z, x, z);
    const g = ctx.createGain(); g.gain.value = vol * Math.pow(0.62, walls);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = walls === 0 ? 14000 : 1500 / walls; lp.Q.value = 0.5;
    let p = null;
    if (ctx.createPanner) {
      p = ctx.createPanner();
      p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.5; p.rolloffFactor = 1.1; p.maxDistance = 60;
      if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
    }
    g.connect(lp);
    if (p) { lp.connect(p); p.connect(this.d.audio.master); } else lp.connect(this.d.audio.master);
    return { node: g, panner: p, walls };
  }

  /** altyazı: sesin yönü ile birlikte */
  _sub(text, x, z) {
    if (!this.d.sub) return;
    const cam = this.d.camera, p = cam.position;
    const fx = -Math.sin(cam.rotation.y), fz = -Math.cos(cam.rotation.y);
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1;
    const fwd = (dx * fx + dz * fz) / d, right = (dx * -fz + dz * fx) / d;
    this.d.sub(text, fwd < -0.5 ? 'arkanda' : right, d);
  }

  _updateListener() {
    const ctx = this.ctx, L = ctx.listener, cam = this.d.camera;
    const p = cam.position;
    const fx = -Math.sin(cam.rotation.y), fz = -Math.cos(cam.rotation.y);
    if (L.positionX) {
      const t = ctx.currentTime;
      L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02);
      L.forwardX.setTargetAtTime(fx, t, 0.02); L.forwardY.setTargetAtTime(0, t, 0.02); L.forwardZ.setTargetAtTime(fz, t, 0.02);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else if (L.setPosition) { L.setPosition(p.x, p.y, p.z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
  }

  /** Oyuncudan dist uzaklıkta, mümkünse bir duvarın ardında rastgele bir nokta */
  _pickPoint(dMin, dMax, wantWall = true) {
    const cam = this.d.camera.position;
    let best = null;
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * TAU, d = dMin + Math.random() * (dMax - dMin);
      const x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d;
      const walls = this._wallsBetween(cam.x, cam.z, x, z);
      if (!wantWall || (walls >= 1 && walls <= 2)) return { x, z, walls, a };
      if (!best) best = { x, z, walls, a };
    }
    return best;
  }

  // -------------------------------------------------------------------------
  // Ses sentezleri (hepsi verilen çıkışa bağlanır)
  // -------------------------------------------------------------------------
  _pipeKnock(out, t) {
    const ctx = this.ctx, hits = 1 + Math.floor(Math.random() * 4);
    for (let h = 0; h < hits; h++) {
      const t0 = t + h * (0.18 + Math.random() * 0.5), f = 280 + Math.random() * 420;
      for (const [m, a] of [[1, 0.5], [2.76, 0.28], [5.4, 0.14]]) {
        const o = ctx.createOscillator(); o.frequency.value = f * m;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(a * 0.5, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5 + Math.random() * 0.5);
        o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 1.1);
      }
    }
  }

  _pipeGroan(out, t) {
    const ctx = this.ctx, dur = 2.4 + Math.random() * 2;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(48 + Math.random() * 20, t); o.frequency.linearRampToValueAtTime(70 + Math.random() * 30, t + dur);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 9;
    bp.frequency.setValueAtTime(220, t); bp.frequency.linearRampToValueAtTime(520 + Math.random() * 300, t + dur * 0.6); bp.frequency.linearRampToValueAtTime(260, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); bp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1);
  }

  _step(out, t, heavy) {
    const ctx = this.ctx;
    const n = this.d.audio._noiseSource();
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = heavy ? 380 + Math.random() * 120 : 1700 + Math.random() * 700; bp.Q.value = heavy ? 1.4 : 3;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(heavy ? 0.7 : 0.5, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + (heavy ? 0.28 : 0.09));
    n.connect(bp); bp.connect(g); g.connect(out); n.start(t, Math.random() * 2); n.stop(t + 0.35);
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(heavy ? 70 : 140, t); o.frequency.exponentialRampToValueAtTime(heavy ? 32 : 70, t + 0.12);
    const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(heavy ? 0.6 : 0.22, t + 0.008); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.25);
    if (heavy) { // ıslak sürtünme
      const n2 = this.d.audio._noiseSource(); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, t + 0.05); g2.gain.linearRampToValueAtTime(0.12, t + 0.1); g2.gain.linearRampToValueAtTime(0.0001, t + 0.32);
      n2.connect(hp); hp.connect(g2); g2.connect(out); n2.start(t + 0.05, Math.random() * 2); n2.stop(t + 0.35);
    }
  }

  _whisper(out, t, syll = 0) {
    const ctx = this.ctx, count = syll || (4 + Math.floor(Math.random() * 5));
    const vow = [[300, 2300], [700, 1200], [400, 800], [600, 1800], [350, 1900]];
    for (let s = 0; s < count; s++) {
      const t0 = t + s * (0.16 + Math.random() * 0.14), dur = 0.12 + Math.random() * 0.16;
      const [f1, f2] = vow[Math.floor(Math.random() * vow.length)];
      const n = this.d.audio._noiseSource();
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.6, t0 + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      for (const f of [f1, f2]) {
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * (0.9 + Math.random() * 0.2); bp.Q.value = 7;
        n.connect(bp); bp.connect(g);
      }
      // "s" ve "ş" sesleri
      if (Math.random() < 0.35) {
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4500;
        const sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, t0); sg.gain.linearRampToValueAtTime(0.12, t0 + 0.03); sg.gain.linearRampToValueAtTime(0.0001, t0 + dur * 0.7);
        n.connect(hp); hp.connect(sg); sg.connect(out);
      }
      g.connect(out); n.start(t0, Math.random() * 3); n.stop(t0 + dur + 0.05);
    }
    return count * 0.25;
  }

  _knock3(out, t) {
    const ctx = this.ctx;
    for (let i = 0; i < 3; i++) {
      const t0 = t + i * 0.42 + (i === 2 ? 0.25 : 0);
      const o = ctx.createOscillator(); o.frequency.setValueAtTime(130, t0); o.frequency.exponentialRampToValueAtTime(70, t0 + 0.1);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.9, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 0.2);
      const n = this.d.audio._noiseSource(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(0.5, t0 + 0.004); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
      n.connect(lp); lp.connect(ng); ng.connect(out); n.start(t0, Math.random()); n.stop(t0 + 0.1);
    }
  }

  _scratch(out, t) {
    const ctx = this.ctx, dur = 1.2 + Math.random() * 1.4;
    const n = this.d.audio._noiseSource(true);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 14;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    for (let k = 0; k < dur / 0.09; k++) {
      const tk = t + k * 0.09;
      bp.frequency.setValueAtTime(2400 + Math.random() * 2600, tk);
      g.gain.setValueAtTime(Math.random() < 0.25 ? 0.05 : 0.5 + Math.random() * 0.4, tk);
    }
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    n.connect(bp); bp.connect(g); g.connect(out); n.start(t, Math.random() * 2); n.stop(t + dur + 0.05);
  }

  _radio(out, t) {
    // 1986: kapalı bir kapının ardında hafif çalan eski bir radyo (akor + cızırtı)
    const ctx = this.ctx, dur = 5 + Math.random() * 3;
    const chords = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 294]];
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.8); g.gain.setValueAtTime(0.18, t + dur - 1); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8;
    g.connect(bp); bp.connect(out);
    const step = dur / chords.length;
    chords.forEach((ch, i) => ch.forEach((f) => {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t + i * step); og.gain.linearRampToValueAtTime(0.3, t + i * step + 0.15); og.gain.linearRampToValueAtTime(0.0001, t + (i + 1) * step);
      o.connect(og); og.connect(g); o.start(t + i * step); o.stop(t + (i + 1) * step + 0.05);
    }));
    const n = this.d.audio._noiseSource(true); const ng = ctx.createGain(); ng.gain.value = 0.25;
    n.connect(ng); ng.connect(g); n.start(t, Math.random() * 3); n.stop(t + dur);
  }

  _squeak(out, t) {
    const ctx = this.ctx, dur = 0.22 + Math.random() * 0.15;
    const o = ctx.createOscillator(); o.type = 'square'; const f = 1100 + Math.random() * 500;
    o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.12, t + dur);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.04); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); bp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }

  // -------------------------------------------------------------------------
  // Olaylar
  // -------------------------------------------------------------------------
  _event() {
    const past = this.era === 'past';
    const table = past
      ? [['pipes', 3], ['heels', 3], ['radio', 1.5], ['gurney', 1], ['whisper', 0.6], ['knock', 0.6], ['creakdoor', 1], ['irondoor', 0.8]]
      : [['groan', 2.5], ['pipes', 1.5], ['heavy', 3], ['whisper', 2], ['scratch', 1.5], ['knock', 1], ['gurney', 1], ['slam', 1.5], ['creakdoor', 1.5], ['run', 0.8], ['scream', 0.35]];
    // bölüme özgü gerçek kayıtlar (22.12)
    if (this.chapter === 4) table.push(['chains', past ? 0.8 : 1.6], ['knock', 1.2]);
    if (this.chapter === 5) table.push(['resonance', 2], ['arc', past ? 2 : 0.8], ...(past ? [] : [['quake', 1]]));
    if (this.chapter === 2 && !past) table.push(['chains', 0.4]);
    let r = Math.random() * table.reduce((a, [, w]) => a + w, 0), kind = table[0][0];
    for (const [k, w] of table) { r -= w; if (r <= 0) { kind = k; break; } }
    const t = this.ctx.currentTime + 0.05;
    if (kind === 'heels' || kind === 'heavy' || kind === 'gurney') {
      const p = this._pickPoint(6, 13, true); if (!p) return;
      const dir = Math.random() * TAU;
      this._sub({ heels: '[duvarın ardında topuk sesleri]', heavy: '[duvarın ardında ağır, ıslak adımlar]', gurney: '[uzakta bir sedye tekerleği gıcırdıyor]' }[kind], p.x, p.z);
      this.moving.push({ kind, x: p.x, z: p.z, dx: Math.cos(dir), dz: Math.sin(dir), left: kind === 'gurney' ? 10 : 6 + Math.floor(Math.random() * 6), t: 0, gap: kind === 'heels' ? 0.52 : kind === 'heavy' ? 0.85 : 0.6, speed: kind === 'heavy' ? 0.7 : 0.75 });
      return;
    }
    const near = kind === 'knock' || kind === 'scratch';
    const p = this._pickPoint(near ? 2.5 : 5, near ? 5 : 14, true); if (!p) return;
    const vol = { chains: 0.6, resonance: 0.55, arc: 0.5, quake: 0.7, scream: 0.5, pipes: 0.55, groan: 0.5, radio: 0.9, whisper: 0.55, knock: 0.7, scratch: 0.45, slam: 0.9, irondoor: 0.8, creakdoor: 0.7, run: 0.8 }[kind] ?? 0.5;
    const o = this._out(p.x, kind === 'pipes' || kind === 'groan' ? 2.7 : 1.5, p.z, vol, p.walls);
    const SUB = { pipes: '[borular tıkırdıyor]', groan: '[borular inliyor]', radio: '[kapalı bir kapının ardında radyo çalıyor]', whisper: '[duvarın içinden fısıltı]',
      knock: '[duvara üç kez vuruldu]', scratch: '[duvarın ardında tırmalama]', slam: '[metal bir şey çarptı]', irondoor: '[demir bir kapı açıldı]',
      creakdoor: '[bir kapı gıcırdıyor]', run: '[biri metal zeminde koşuyor]', chains: '[duvarın ardında zincir şıngırdıyor]',
      resonance: '[metal derinden inliyor]', arc: '[elektrik çatırdıyor]', quake: '[zemin titriyor]', scream: '[çok uzakta biri çığlık atıyor]' };
    this._sub(SUB[kind] || '', p.x, p.z);
    // gerçek kayıtlı sesler (yoksa yakın bir sentez sesine düşer)
    const rec = { slam: ['metal-carpmasi.ogg', 0.8 + Math.random() * 0.3], irondoor: ['demir-kapi.ogg', 0.85 + Math.random() * 0.25],
      creakdoor: ['kapi-gicirtisi', 0.8 + Math.random() * 0.35], run: ['metal-ayak-sesleri.ogg', 0.75 + Math.random() * 0.2],
      chains: ['zincir-singirtisi-', 0.9 + Math.random() * 0.2], resonance: ['metal-rezonans-', 0.85 + Math.random() * 0.25], arc: ['elektrik-arki-', 0.9 + Math.random() * 0.2],
      quake: ['yer-sarsintisi-', 0.9 + Math.random() * 0.15], scream: [Math.random() < 0.5 ? 'uzak-ciglik-01' : 'ciglik-02', 0.9 + Math.random() * 0.1],
      pipes: ['boru-tikirtisi-', 0.9 + Math.random() * 0.2], knock: [this.chapter === 4 ? 'metal-kapiya-vurma-' : '__yok', 0.95] }[kind];
    if (rec) {
      if (this._play(o.node, rec[0], t, rec[1])) return;
      if (kind === 'pipes') { this._pipeKnock(o.node, t); return; }
      if (kind === 'knock') { this._knock3(o.node, t); return; }
      if (kind === 'scream' || kind === 'quake' || kind === 'chains' || kind === 'resonance' || kind === 'arc') return;
      this._knock3(o.node, t); return;
    }
    ({ pipes: () => this._pipeKnock(o.node, t), groan: () => this._pipeGroan(o.node, t), radio: () => this._radio(o.node, t),
      whisper: () => this._whisper(o.node, t), knock: () => this._knock3(o.node, t), scratch: () => this._scratch(o.node, t) })[kind]();
  }

  _updateMoving(dt) {
    for (let i = this.moving.length - 1; i >= 0; i--) {
      const m = this.moving[i];
      m.t -= dt;
      m.x += m.dx * m.speed * dt; m.z += m.dz * m.speed * dt;
      if (m.t > 0) continue;
      m.t = m.gap * (0.9 + Math.random() * 0.2);
      const o = this._out(m.x, m.kind === 'gurney' ? 0.6 : 0.1, m.z, m.kind === 'heavy' ? 0.8 : 0.6);
      const t = this.ctx.currentTime + 0.02;
      if (m.kind === 'gurney') { if (Math.random() < 0.7) this._squeak(o.node, t); }
      else this._step(o.node, t, m.kind === 'heavy');
      if (--m.left <= 0) this.moving.splice(i, 1);
    }
  }

  // -------------------------------------------------------------------------
  // Sessizlik korkusu
  // -------------------------------------------------------------------------
  _startBuild() {
    const a = this.d.audio, cam = this.d.camera;
    this.buildDone.add(this.chapter + '-' + this.era);
    a.duckAmbience?.(4, 9); // 9 sn neredeyse tam sessizlik, sonra yavaşça geri gelir
    if (this.bed) { const t = this.ctx.currentTime; this.bed.gain.cancelScheduledValues(t); this.bed.gain.setValueAtTime(this.bed.gain.value, t); this.bed.gain.linearRampToValueAtTime(0.03, t + 0.8); this.bed.gain.setValueAtTime(0.03, t + 9); this.bed.gain.linearRampToValueAtTime(1, t + 13); }
    a.setTension?.(0.7);
    const yaw = cam.rotation.y;
    const bx = Math.sin(yaw), bz = Math.cos(yaw); // arkası (kameranın baktığı yönün tersi)
    this.build = { t: 0, phase: 0, bx, bz, steps: 0, yaw0: yaw };
  }

  _endBuild() { this.build = null; this.next = 18 + Math.random() * 10; }

  _updateBuild(dt) {
    const B = this.build, cam = this.d.camera, p = cam.position;
    B.t += dt;
    const behind = (d) => ({ x: p.x + B.bx * d, z: p.z + B.bz * d });
    // 3,5 sn: arkadan yaklaşan dört adım
    if (B.t > 3.5 && B.steps < 4 && B.t > 3.5 + B.steps * 0.75) {
      const q = behind(4.2 - B.steps * 0.85);
      this._step(this._out(q.x, 0.1, q.z, 0.75, 0).node, this.ctx.currentTime + 0.02, this.era === 'future');
      if (B.steps === 0) this.d.sub?.('[arkandan adımlar yaklaşıyor]', 'arkanda', 4);
      B.steps++;
    }
    // 7 sn: kulağının dibinde fısıltı
    if (B.phase === 0 && B.t > 7) {
      B.phase = 1;
      const q = behind(0.8);
      const side = { x: q.x + B.bz * 0.5, z: q.z - B.bx * 0.5 };
      const ear = this._out(side.x, 1.65, side.z, 1.1, 0).node;
      this._play(ear, 'yakin-nefes-', this.ctx.currentTime + 0.02, 0.95, 0.8); // gerçek nefes kaydı, fısıltının altında
      this._whisper(ear, this.ctx.currentTime + 0.35, 6);
      this.d.sub?.('[kulağının dibinde biri fısıldıyor]', 'arkanda', 0.8);
      B.lookFrom = B.t;
    }
    if (B.phase === 1) {
      // oyuncu arkasını döndü mü? (kameranın baktığı yön ile "arkası" arasındaki açı)
      const fx = -Math.sin(cam.rotation.y), fz = -Math.cos(cam.rotation.y);
      const turned = fx * B.bx + fz * B.bz > 0.55;
      if (turned && B.t > 7.4) {
        B.phase = 2;
        this.d.jumpscare.trigger({ kind: 'face', intensity: 1, broadcast: false });
        this._endBuild();
      } else if (B.t > 11.5) {
        B.phase = 2;
        const q = behind(0.9);
        this._knock3(this._out(q.x, 1.4, q.z, 1.0, 0).node, this.ctx.currentTime + 0.02);
        setTimeout(() => this.d.jumpscare.trigger({ kind: 'shadow', intensity: 0.9, broadcast: false }), 1150);
        this._endBuild();
      }
    }
  }

  // -------------------------------------------------------------------------
  update(dt, s) {
    if (!this.ctx || !this.d.audio.started || !this.enabled) return;
    this._updateListener();
    if (!s.active) return;
    this.timeInChapter += dt;
    this._updateMoving(dt);
    if (this.build) {
      if (s.chasing) { this._endBuild(); return; }
      this._updateBuild(dt);
      return;
    }
    const busy = s.chasing || (this.d.jumpscare && this.d.jumpscare.active);
    // sessizlik korkusu: bölümde 75 sn geçtikten, son korkudan 35 sn sonra, rastgele bir an
    const key = this.chapter + '-' + this.era;
    if (!busy && !this.buildDone.has(key) && this.timeInChapter > 75 && (this.d.jumpscare?.timeSinceLast ?? 99) > 35 &&
        (this.d.canScare ? this.d.canScare() : true) && Math.random() < dt * 0.04) {
      this._startBuild();
      return;
    }
    this.next -= dt * (1 + (s.tension || 0) * 0.5);
    if (this.next <= 0) {
      this.next = 9 + Math.random() * 13;
      if (!busy) this._event();
    }
  }
}
