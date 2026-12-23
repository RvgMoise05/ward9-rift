// ============================================================================
// src/engine/audio.js — Prosedürel korku ses motoru (Web Audio API)
// Hiçbir ses dosyası yok: tüm sesler osilatör + gürültü + filtre ile üretilir.
// ============================================================================

export class HorrorAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambientGain = null;
    this.started = false;
    this.heartbeatTimer = null;
    this.randomTimer = null;
    this.tension = 0; // 0..1 kalp atışı hızını etkiler
    this.era = 'past';
    this.muted = false;
    // Gerçek kayıtlar (Goji'nin CC0 sesleri, assets/audio): ad → AudioBuffer. Yoksa sentez sesleri çalar.
    this.samples = {};
    this.stepSurface = 'ayak-karo-';
    this._lastPick = {};
  }

  setSamples(map) { Object.assign(this.samples, map); }

  /** ön ekle eşleşen kayıtlardan birini seç (aynısı art arda gelmesin) */
  _pick(prefix) {
    if (this.samples[prefix]) return prefix;
    const keys = Object.keys(this.samples).filter((k) => k.startsWith(prefix));
    if (!keys.length) return null;
    let k = keys[Math.floor(Math.random() * keys.length)];
    if (keys.length > 1 && k === this._lastPick[prefix]) k = keys[(keys.indexOf(k) + 1) % keys.length];
    this._lastPick[prefix] = k;
    return k;
  }

  /** kayıt çal: vol 0..1, pan -1..1, rate oynatma hızı; çalındıysa true */
  playSample(prefix, vol = 0.5, pan = 0, rate = 1, delay = 0, maxDur = 0) {
    if (!this.ctx || vol <= 0.002) return false;
    const k = this._pick(prefix); if (!k) return false;
    const t = this.t + delay;
    const src = this.ctx.createBufferSource(); src.buffer = this.samples[k]; src.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(g); this._panned(g, pan);
    src.start(t);
    if (maxDur) { g.gain.setValueAtTime(vol, t + Math.max(0, maxDur - 0.4)); g.gain.linearRampToValueAtTime(0.0001, t + maxDur); src.stop(t + maxDur + 0.05); }
    return true;
  }
  _var() { return 0.94 + Math.random() * 0.12; }

  /** Gerçek kaydı bozarak çal (Claude Duet, 23.12): perde (rate), alçak/yüksek geçiren, distorsiyon, yankı.
   *  o: { vol, pan, rate, lowpass, highpass, drive, echo, delay, maxDur } — çalındıysa true */
  playFx(prefix, o = {}) {
    const vol = o.vol ?? 0.5;
    if (!this.ctx || vol <= 0.002) return false;
    const k = this._pick(prefix); if (!k) return false;
    const t = this.t + (o.delay || 0);
    const src = this.ctx.createBufferSource(); src.buffer = this.samples[k]; src.playbackRate.value = o.rate || 1;
    let node = src;
    if (o.highpass) { const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.highpass; node.connect(f); node = f; }
    if (o.lowpass) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass; node.connect(f); node = f; }
    if (o.drive) { const w = this._shaper(o.drive); node.connect(w); node = w; }
    const g = this.ctx.createGain(); g.gain.value = vol * (o.drive ? 0.7 : 1);
    node.connect(g); this._panned(g, o.pan || 0);
    if (o.echo) { // koridor yankısı: geri beslemeli gecikme
      const d = this.ctx.createDelay(1.5); d.delayTime.value = 0.23 + Math.random() * 0.1;
      const fb = this.ctx.createGain(); fb.gain.value = Math.min(0.6, o.echo);
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
      const eg = this.ctx.createGain(); eg.gain.value = o.echo * 0.8;
      g.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(eg); this._panned(eg, -(o.pan || 0) * 0.5);
      if (o.maxDur) setTimeout(() => { try { fb.gain.value = 0; } catch (e) {} }, (o.maxDur + 2) * 1000);
    }
    src.start(t);
    if (o.maxDur) { g.gain.setValueAtTime(g.gain.value, t + Math.max(0, o.maxDur - 0.35)); g.gain.linearRampToValueAtTime(0.0001, t + o.maxDur); src.stop(t + o.maxDur + 0.05); }
    return true;
  }
  /** gerçek yaratık kayıtları yüklü mü (yoksa sentez sesleri çalar) */
  get hasCreatureRec() { return !!this._pick('yaratik/'); }

  // Kullanıcı etkileşimiyle (tıklama) çağrılmalı
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : (this.userVolume ?? 0.9);
    // hafif kompresör: ani seslerin patlamasını yumuşatır ama darbeyi korur
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14;
    this.comp.ratio.value = 4;
    this.master.connect(this.comp);
    this.comp.connect(this.ctx.destination);
    this.noiseBuffer = this._makeNoise(4);
  }

  _makeNoise(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; // kahverengiye yakın
      d[i] = w * 0.6 + last * 3.5;
    }
    return buf;
  }

  _noiseSource(loop = false) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuffer;
    s.loop = loop;
    return s;
  }

  get t() { return this.ctx.currentTime; }

  // -------------------------------------------------------------------------
  // Ortam: sub-bas drone + floresan vızıltısı (1986) / rüzgâr (2026)
  // -------------------------------------------------------------------------
  startAmbience(era = 'past') {
    if (!this.ctx) return;
    this.stopAmbience();
    this.era = era;
    const t = this.t;
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0, t);
    this.ambientGain.gain.linearRampToValueAtTime(1, t + 3);
    this.ambientGain.connect(this.master);
    this.ambientNodes = [];

    // Sub-bas drone (iki detune osilatör)
    for (const [f, det, g] of [[41, 0, 0.22], [41.7, 7, 0.18], [82.4, -5, 0.05]]) {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f; o.detune.value = det;
      const og = this.ctx.createGain(); og.gain.value = g;
      // yavaş nefes alan LFO
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.05 + Math.random() * 0.07;
      const lfoG = this.ctx.createGain(); lfoG.gain.value = g * 0.5;
      lfo.connect(lfoG); lfoG.connect(og.gain);
      o.connect(og); og.connect(this.ambientGain);
      o.start(); lfo.start();
      this.ambientNodes.push(o, lfo);
    }

    if (era === 'past') {
      // floresan vızıltısı: 100 Hz + harmonikler, bant geçiren
      const hum = this.ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 100;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 700; hp.Q.value = 2;
      const hg = this.ctx.createGain(); hg.gain.value = 0.025;
      hum.connect(hp); hp.connect(hg); hg.connect(this.ambientGain);
      hum.start(); this.ambientNodes.push(hum);
      // yağmur: filtrelenmiş gürültü
      const rain = this._noiseSource(true);
      const rf = this.ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 3500; rf.Q.value = 0.4;
      const rg = this.ctx.createGain(); rg.gain.value = 0.06;
      rain.connect(rf); rf.connect(rg); rg.connect(this.ambientGain);
      rain.start(); this.ambientNodes.push(rain);
    } else {
      // rüzgâr: alçak geçiren gürültü, LFO ile uğultu
      const wind = this._noiseSource(true);
      const wf = this.ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420; wf.Q.value = 3;
      const wg = this.ctx.createGain(); wg.gain.value = 0.16;
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.08;
      const lg = this.ctx.createGain(); lg.gain.value = 220;
      lfo.connect(lg); lg.connect(wf.frequency);
      const lfo2 = this.ctx.createOscillator(); lfo2.frequency.value = 0.13;
      const lg2 = this.ctx.createGain(); lg2.gain.value = 0.08;
      lfo2.connect(lg2); lg2.connect(wg.gain);
      wind.connect(wf); wf.connect(wg); wg.connect(this.ambientGain);
      wind.start(); lfo.start(); lfo2.start();
      this.ambientNodes.push(wind, lfo, lfo2);
    }

    this.started = true;
    this._scheduleRandom();
    this._scheduleHeartbeat();
  }

  stopAmbience() {
    if (this.ambientNodes) { for (const n of this.ambientNodes) { try { n.stop(); } catch (e) {} } }
    this.ambientNodes = null;
    if (this.ambientGain) { try { this.ambientGain.disconnect(); } catch (e) {} }
    this.ambientGain = null;
    clearTimeout(this.randomTimer);
    clearTimeout(this.heartbeatTimer);
    this._clearLayer();
  }

  // -------------------------------------------------------------------------
  // Bölüm ortam katmanı (Claude Duet): startAmbience'tan SONRA çağrılır.
  // ch 2 / 2026: akan su, damlalar, kıvılcım cızırtıları. ch 2 / 1986: uzak kazan uğultusu, seyrek damla.
  // opts.drained: 2026'da su çekildiyse yalnızca damlalar kalır.
  // -------------------------------------------------------------------------
  _clearLayer() {
    this.toneHum(false);
    this.fanRunning(false);
    for (const t of this._layerTimers || []) clearTimeout(t);
    this._layerTimers = [];
    for (const n of this._layerNodes || []) { try { n.stop(); } catch (e) {} }
    this._layerNodes = [];
    if (this._layerGain) { try { this._layerGain.disconnect(); } catch (e) {} }
    this._layerGain = null;
    this.pumpRunning(false);
  }

  setChapterAmbience(ch, era, opts = {}) {
    if (!this.ctx) return;
    this._clearLayer();
    if (![1, 2, 3, 4, 5].includes(ch)) return;
    const g = this.ctx.createGain(); g.gain.value = 1; g.connect(this.master);
    this._layerGain = g;
    const loop = (fn, min, max) => {
      const tick = () => { if (!this._layerGain || this._layerGain !== g) return; fn(); this._layerTimers.push(setTimeout(tick, (min + Math.random() * (max - min)) * 1000)); };
      this._layerTimers.push(setTimeout(tick, (min + Math.random() * (max - min)) * 500));
    };
    if (ch === 1) { this._ambWard1(era, g, loop, opts); return; }
    if (ch === 3) { this._ambLab(era, g, loop, opts); return; }
    if (ch === 4) { this._ambWard(era, g, loop, opts); return; }
    if (ch === 5) { this._ambCore(era, g, loop, opts); return; }
    if (era === 'future') {
      if (!opts.drained) {
        // durgun ama hareketli su: alçak geçiren gürültü + yavaş dalgalanma
        const w = this._noiseSource(true);
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 1.5;
        const wg = this.ctx.createGain(); wg.gain.value = 0.07;
        const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.21;
        const lg = this.ctx.createGain(); lg.gain.value = 0.035;
        lfo.connect(lg); lg.connect(wg.gain);
        w.connect(f); f.connect(wg); wg.connect(g); w.start(); lfo.start();
        this._layerNodes.push(w, lfo);
        loop(() => this.sparkCrackle(0.25 + Math.random() * 0.25, Math.random() * 2 - 1), 6, 15);
        loop(() => this.waterStep(0.12, Math.random() * 2 - 1), 9, 20); // görünmeyen bir şey suyun içinde
      }
      loop(() => this._drip(0.15 + Math.random() * 0.15), 1.2, 4);
    } else {
      // 1986: kazan dairesinin uzak uğultusu
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 41;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
      const og = this.ctx.createGain(); og.gain.value = 0.035;
      o.connect(lp); lp.connect(og); og.connect(g); o.start();
      this._layerNodes.push(o);
      loop(() => this._drip(0.08), 5, 12);
      loop(() => this.creak(0.18), 14, 28); // raflar esniyor
      if (opts.drained) this.pumpRunning(true); // vana açıksa pompa 1986'da hâlâ çalışıyor
    }
  }

  // -------------------------------------------------------------------------
  // Bölüm 3–5 ortam katmanları ve olay sesleri (Claude Duet, 22.12)
  // -------------------------------------------------------------------------
  // Sürekli bir osilatör/gürültü kaynağını katmana bağlar
  _hum(g, freq, type, vol, lpHz = 0) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const og = this.ctx.createGain(); og.gain.value = vol;
    if (lpHz) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lpHz; o.connect(f); f.connect(og); } else o.connect(og);
    og.connect(g); o.start(); this._layerNodes.push(o);
    return og;
  }

  // Cam gibi ince, çınlayan tek bir nota (donmuş zaman, kristal)
  glassTink(vol = 0.12, pan = 0) {
    if (!this.ctx) return;
    const t = this.t;
    const f0 = 2400 + Math.random() * 2200;
    const out = this.ctx.createGain(); out.gain.value = 1;
    this._panned(out, pan);
    for (const m of [1, 2.76]) {
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * m;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol / m, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6 / m);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.7);
    }
  }

  // Kapitone bir duvara boğuk yumruk (Bölüm 4 hücreleri)
  muffledKnock(vol = 0.3, pan = 0) {
    if (!this.ctx) return;
    if (this.playSample('metal-kapiya-vurma-', vol * 1.3, pan, 0.9)) return;
    const out = this.ctx.createGain(); out.gain.value = 1; this._panned(out, pan);
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = this.t + i * (0.22 + Math.random() * 0.12);
      const o = this.ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.25);
    }
  }

  // B3: 1986'da çalışan laboratuvar (şebeke uğultusu, cihaz bip'leri, uzaktan adımlar);
  // 2026'da donmuş laboratuvar (neredeyse sessizlik, havada asılı kristallerin çınlaması)
  _ambLab(era, g, loop) {
    if (era === 'past') {
      this._hum(g, 50, 'sawtooth', 0.018, 180);
      this._hum(g, 100, 'sine', 0.012);
      loop(() => this.keypadBeep?.(true), 7, 16);       // uzak bir cihazın onay bip'i
      loop(() => this.footstep(false), 18, 40);          // koridorda biri yürüyor (gece vardiyası)
      loop(() => this.creak(0.12), 12, 26);
    } else {
      const n = this._noiseSource(true);
      const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3800;
      const ng = this.ctx.createGain(); ng.gain.value = 0.012;
      n.connect(f); f.connect(ng); ng.connect(g); n.start(); this._layerNodes.push(n);
      this._hum(g, 31, 'sine', 0.03);
      loop(() => this.glassTink(0.05 + Math.random() * 0.07, Math.random() * 2 - 1), 3, 9);
      loop(() => this.whisper?.(), 35, 70);
    }
  }

  // B4: 1986'da floresan ve havalandırma pervanesi, hücrelerden boğuk vuruşlar;
  // 2026'da ölü sessizlik, kanaldan esen rüzgâr, ara sıra bir hücreden tek bir vuruş
  _ambWard(era, g, loop, opts = {}) {
    if (era === 'past') {
      this._hum(g, 120, 'square', 0.006, 900);
      if (!opts.fanOff) this.fanRunning(true);
      loop(() => this.muffledKnock(0.12 + Math.random() * 0.12, Math.random() * 2 - 1), 8, 20);
      loop(() => this.whisper?.(), 30, 60);
    } else {
      const n = this._noiseSource(true);
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = 0.6;
      const ng = this.ctx.createGain(); ng.gain.value = 0.045;
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.09; const lg = this.ctx.createGain(); lg.gain.value = 0.03;
      lfo.connect(lg); lg.connect(ng.gain);
      n.connect(f); f.connect(ng); ng.connect(g); n.start(); lfo.start(); this._layerNodes.push(n, lfo);
      loop(() => this._drip(0.1), 3, 9);
      loop(() => this.muffledKnock(0.22, Math.random() * 2 - 1), 22, 50);
      loop(() => this.creak(0.2), 15, 30);
    }
  }

  // B5: çekirdeğin nabzı (iki zamanda da), 2026'da üstüne titreyen yüksek bir ton
  _ambCore(era, g, loop) {
    const pulse = this._hum(g, 36, 'sine', 0.0);
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.85;
    const lg = this.ctx.createGain(); lg.gain.value = 0.06;
    lfo.connect(lg); lg.connect(pulse.gain); lfo.start(); this._layerNodes.push(lfo);
    this._hum(g, 72, 'triangle', 0.012);
    if (era === 'future') {
      const hi = this._hum(g, 1760, 'sine', 0.004);
      const v = this.ctx.createOscillator(); v.frequency.value = 5.3; const vg = this.ctx.createGain(); vg.gain.value = 0.003;
      v.connect(vg); vg.connect(hi.gain); v.start(); this._layerNodes.push(v);
      loop(() => this.glassTink(0.06, Math.random() * 2 - 1), 4, 11);
    } else {
      loop(() => this.sparkCrackle(0.18, Math.random() * 2 - 1), 5, 12);
    }
    loop(() => this.whisper?.(), 25, 55);
  }

  // B3 ton jeneratörü: 440 Hz ve hafif kayık ikizi (vuru). 2026'da kırk yılın ardından boğuk duyulur.
  toneHum(on, era = 'past') {
    if (!this.ctx) return;
    if (!on) {
      if (this._tone) { const { nodes, g } = this._tone; const t = this.t; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 0.6); setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), 800); }
      this._tone = null; return;
    }
    if (this._tone) return;
    const t = this.t;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(era === 'past' ? 0.05 : 0.025, t + 0.8);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = era === 'past' ? 6000 : 700;
    g.connect(f); f.connect(this.master);
    const nodes = [];
    for (const fq of [440, 441.7, 880]) {
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fq;
      const og = this.ctx.createGain(); og.gain.value = fq === 880 ? 0.15 : 0.5;
      o.connect(og); og.connect(g); o.start(t); nodes.push(o);
    }
    this._tone = { nodes, g };
  }

  // B4 1986 havalandırma pervanesi: dönen kanatların zonklayan uğultusu
  fanRunning(on) {
    if (!this.ctx) return;
    if (!on) {
      if (this._fan) { const { nodes, g } = this._fan; const t = this.t; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 2.2); setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), 2400); }
      this._fan = null; return;
    }
    if (this._fan) return;
    const t = this.t;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 1.5); g.connect(this.master);
    const n = this._noiseSource(true);
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 220; f.Q.value = 1.2;
    const am = this.ctx.createOscillator(); am.frequency.value = 7.5; const ag = this.ctx.createGain(); ag.gain.value = 0.025;
    am.connect(ag); ag.connect(g.gain);
    n.connect(f); f.connect(g); n.start(t); am.start(t);
    const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 58; const og = this.ctx.createGain(); og.gain.value = 0.12;
    o.connect(og); og.connect(g); o.start(t);
    this._fan = { nodes: [n, am, o], g };
  }

  // B3 03:13 laboratuvar alarmı: iki tonlu siren
  labAlarm(seconds = 5) {
    if (!this.ctx) return;
    if (this.playSample('alarm-zili', 0.45, 0, 1, 0, seconds)) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'square';
    for (let i = 0; i < seconds * 2; i++) o.frequency.setValueAtTime(i % 2 ? 620 : 830, t + i * 0.5);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.1);
    g.gain.setValueAtTime(0.07, t + seconds - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + seconds);
    o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + seconds + 0.1);
  }

  // B3 interkom: cızırtı ve kendi kendini tekrarlayan gecikmeli yankı (kırk yıl öteden gelen ses)
  intercomEcho() {
    if (!this.ctx) return;
    this.radioStatic(0.35);
    for (let i = 0; i < 4; i++) {
      const t = this.t + 0.4 + i * 0.55;
      const n = this._noiseSource(false);
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 500; f.Q.value = 6;
      const g = this.ctx.createGain(); const v = 0.22 * Math.pow(0.55, i);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      n.connect(f); f.connect(g); g.connect(this.master); n.start(t, Math.random() * 3); n.stop(t + 0.4);
    }
  }

  // Donmuş figür bir adım attı: taş üstünde sürtünen ayak
  frozenStep(vol = 0.25, pan = 0) {
    if (!this.ctx) return;
    const t = this.t;
    const n = this._noiseSource(false);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(250, t + 0.35);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    const out = this.ctx.createGain(); out.gain.value = 1; this._panned(out, pan);
    n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random() * 3); n.stop(t + 0.45);
  }

  // -------------------------------------------------------------------------
  // Claude Duet (22.12): daha korkutucu jumpscare ve Bölüm 1 ortamı
  // -------------------------------------------------------------------------
  _shaper(amount = 60) {
    const n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = ((3 + amount) * x * 20 * Math.PI / 180) / (Math.PI + amount * Math.abs(x)); }
    const w = this.ctx.createWaveShaper(); w.curve = curve; w.oversample = '2x';
    return w;
  }

  // Yüz jumpscare'i: alt bas darbesi + bozuk, çok sesli bir çığlık + metal sürtünmesi + hırıltılı kuyruk
  faceStinger(intensity = 1, voice = 'kadin') {
    if (!this.ctx) return;
    const t = this.t; // anında (Yunus, 23.12)
    const out = this.ctx.createGain(); out.gain.value = 0.85 * intensity; out.connect(this.master);
    // (23.12) Yunus kayıtlı çığlığı "saçma" buldu: yüz jumpscare'i eski sentez sesiyle, gecikmesiz

    // 1) darbe: 60 Hz'den 26 Hz'e çöken sinüs ve kısa bir gümleme
    const sub = this.ctx.createOscillator(); sub.type = 'sine';
    sub.frequency.setValueAtTime(62, t); sub.frequency.exponentialRampToValueAtTime(26, t + 0.7);
    const sg = this.ctx.createGain(); sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(1.0, t + 0.01); sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    sub.connect(sg); sg.connect(out); sub.start(t); sub.stop(t + 1.4);
    const thud = this._noiseSource(false); const tf = this.ctx.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 180;
    const tg = this.ctx.createGain(); tg.gain.setValueAtTime(0.9, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    thud.connect(tf); tf.connect(tg); tg.connect(out); thud.start(t); thud.stop(t + 0.4);
    // 2) çığlık: birbirine sürtünen testere dalgaları, önce yukarı fırlar sonra çöker; titrek ve bozuk
    const sh = this._shaper(80);
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.6;
    const scg = this.ctx.createGain(); scg.gain.setValueAtTime(0.0001, t); scg.gain.exponentialRampToValueAtTime(0.55, t + 0.015);
    scg.gain.setValueAtTime(0.5, t + 0.5); scg.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    sh.connect(bp); bp.connect(scg);
    for (const [f0, pan] of [[510, -0.6], [547, 0.6], [733, -0.25], [1109, 0.3], [1480, 0]]) {
      const o = this.ctx.createOscillator(); o.type = 'sawtooth';
      const f = f0 * (0.97 + Math.random() * 0.06);
      o.frequency.setValueAtTime(f * 0.7, t); o.frequency.exponentialRampToValueAtTime(f * 1.55, t + 0.12); o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 1.5);
      const vib = this.ctx.createOscillator(); vib.frequency.value = 9 + Math.random() * 6; const vg = this.ctx.createGain(); vg.gain.value = f * 0.06;
      vib.connect(vg); vg.connect(o.frequency);
      const og = this.ctx.createGain(); og.gain.value = 0.22;
      o.connect(og); og.connect(sh); o.start(t); o.stop(t + 1.7); vib.start(t); vib.stop(t + 1.7);
    }
    if (this.ctx.createStereoPanner) { const pn = this.ctx.createStereoPanner(); pn.pan.value = 0; scg.connect(pn); pn.connect(out); } else scg.connect(out);
    // 3) metal sürtünmesi: dar bantlı gürültü, frekansları kayar
    for (const [f0, f1] of [[2100, 3400], [3300, 2200], [4700, 6100]]) {
      const n = this._noiseSource(false); const nf = this.ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 18;
      nf.frequency.setValueAtTime(f0, t); nf.frequency.exponentialRampToValueAtTime(f1, t + 0.9);
      const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.5, t + 0.02); ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t, Math.random() * 3); n.stop(t + 1.2);
    }
    // 4) kuyruk: gırtlaktan gelen, nefesli bir hırıltı
    const gr = this._noiseSource(false); const gf = this.ctx.createBiquadFilter(); gf.type = 'lowpass'; gf.frequency.value = 340;
    const gg = this.ctx.createGain(); gg.gain.setValueAtTime(0.0001, t + 0.9); gg.gain.linearRampToValueAtTime(0.35, t + 1.2); gg.gain.linearRampToValueAtTime(0.0001, t + 2.6);
    const am = this.ctx.createOscillator(); am.frequency.value = 27; const ag = this.ctx.createGain(); ag.gain.value = 0.25;
    am.connect(ag); ag.connect(gg.gain);
    gr.connect(gf); gf.connect(gg); gg.connect(out); gr.start(t + 0.9, Math.random() * 2); gr.stop(t + 2.7); am.start(t + 0.9); am.stop(t + 2.7);
  }

  // Uzakta duran figür: neredeyse duyulmayan, yükselen bir uğultu ve ani kesilme
  apparitionSting() {
    if (!this.ctx) return;
    const t = this.t;
    const out = this.ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.35, t + 1.1); out.gain.setValueAtTime(0.35, t + 1.25); out.gain.exponentialRampToValueAtTime(0.0001, t + 1.32);
    out.connect(this.master);
    for (const f of [92, 130.8, 184.9]) {
      const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.06, t + 1.3);
      const og = this.ctx.createGain(); og.gain.value = 0.3; o.connect(og); og.connect(out); o.start(t); o.stop(t + 1.4);
    }
    const n = this._noiseSource(false); const nf = this.ctx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 5000;
    const ng = this.ctx.createGain(); ng.gain.value = 0.25; n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t); n.stop(t + 1.4);
  }

  // Bir şey yerde sürükleniyor (ağır, ıslak bir çuval gibi)
  dragSound(vol = 0.25, pan = 0) {
    if (!this.ctx) return;
    // gerçek kayıt: topal, sürüklenen çıplak ayak + kumaş hışırtısı, ara sıra boğuk inleme
    if (this.playFx('yaratik/cuval-adim-', { vol: vol * 1.4, pan, rate: 0.9, lowpass: 2400 })) {
      this.playFx('yaratik/cuval-adim-', { vol: vol * 0.8, pan, rate: 0.82, lowpass: 2000, delay: 0.95 });
      this.playFx('yaratik/cuval-adim-', { vol: vol * 1.3, pan, rate: 0.9, lowpass: 2400, delay: 1.7 });
      this.playFx('yaratik/cuval-hisirti-', { vol: vol * 0.6, pan, maxDur: 3 });
      if (Math.random() < 0.6) this.playFx('yaratik/cuval-inleme-', { vol: vol * 1.1, pan, rate: 0.88, lowpass: 1800, delay: 1.2, maxDur: 4 });
      return;
    }
    const t = this.t, dur = 1.6 + Math.random() * 1.4;
    const n = this._noiseSource(false); const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 2;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    // düzensiz çekişler
    let tt = t;
    while (tt < t + dur) { const pulse = 0.25 + Math.random() * 0.35; g.gain.linearRampToValueAtTime(vol, tt + pulse * 0.3); g.gain.linearRampToValueAtTime(vol * 0.15, tt + pulse); tt += pulse; }
    g.gain.linearRampToValueAtTime(0.0001, tt + 0.2);
    const out = this.ctx.createGain(); out.gain.value = 1; this._panned(out, pan);
    n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random() * 2); n.stop(tt + 0.3);
  }

  // 1986 hastane anons sistemi: iki tonlu zil ve cızırtı
  paChime(vol = 0.08) {
    if (!this.ctx) return;
    if (this.playSample('anons-gongu-', Math.min(0.5, vol * 3.5), 0, 1)) return;
    const t = this.t;
    [[659, 0], [523, 0.45]].forEach(([f, d]) => {
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(vol, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.9);
      const lp = this.ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 900; lp.Q.value = 1.2;
      o.connect(lp); lp.connect(g); g.connect(this.master); o.start(t + d); o.stop(t + d + 1);
    });
    setTimeout(() => this.radioStatic(0.4), 1100);
  }

  // B1 (Kabul & Karantina): 1986'da hastane gecesi; 2026'da çürümüş koğuşun uyumsuz uğultusu,
  // duvarların içinden vuruşlar, sürüklenen bir şey ve çok yakından bir nefes
  _ambWard1(era, g, loop) {
    if (era === 'past') {
      loop(() => this.paChime(0.05), 50, 110);
      loop(() => this.footstep(false), 20, 45);
      loop(() => this.creak(0.12), 15, 30);
    } else {
      // tritonlu (uyumsuz) alçak uğultu, yavaşça nefes alır
      for (const [f, v] of [[55, 0.03], [77.8, 0.022], [116.5, 0.008]]) {
        const og = this._hum(g, f, 'sawtooth', v, 260);
        const l = this.ctx.createOscillator(); l.frequency.value = 0.03 + Math.random() * 0.05; const lg = this.ctx.createGain(); lg.gain.value = v * 0.8;
        l.connect(lg); lg.connect(og.gain); l.start(); this._layerNodes.push(l);
      }
      loop(() => this.muffledKnock(0.2 + Math.random() * 0.15, Math.random() * 2 - 1), 18, 40);
      loop(() => this.dragSound(0.18 + Math.random() * 0.1, Math.random() * 2 - 1), 28, 60);
      loop(() => this.creatureBreath?.(0.12, Math.random() < 0.5 ? -0.9 : 0.9, false), 45, 90);
      loop(() => this._drip(0.1), 4, 10);
      loop(() => this.glassTink(0.04, Math.random() * 2 - 1), 25, 50);
    }
  }

  // -------------------------------------------------------------------------
  // Final sahneleri (Claude Duet, 22.12)
  // -------------------------------------------------------------------------
  /** Ortamı ve bölüm katmanını yavaşça susturur (final). */
  fadeAll(seconds = 3) {
    if (!this.ctx) return;
    const t = this.t;
    for (const g of [this.ambientGain, this._layerGain]) {
      if (!g) continue;
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + seconds);
    }
    clearTimeout(this.randomTimer); clearTimeout(this.heartbeatTimer);
    for (const tm of this._layerTimers || []) clearTimeout(tm);
    this.toneHum(false); this.fanRunning(false); this.pumpRunning(false);
  }

  // SON: SABAH — sıcak, yavaşça açılan bir akor ve uzakta tek tük çınlayan çan sesleri
  finaleDawn() {
    if (!this.ctx) return;
    this.fadeAll(3);
    const t = this.t + 1.2;
    const out = this.ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.18, t + 4); out.gain.setValueAtTime(0.18, t + 9); out.gain.linearRampToValueAtTime(0.0001, t + 14);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(2600, t + 6);
    out.connect(lp); lp.connect(this.master);
    for (const [f, d] of [[130.8, 0], [196, 3], [261.6, -4], [329.6, 5], [392, -2], [493.9, 6]]) {
      const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d;
      const og = this.ctx.createGain(); og.gain.value = 0.2; o.connect(og); og.connect(out); o.start(t); o.stop(t + 14.2);
    }
    [[1046.5, 3], [1318.5, 4.6], [1568, 6.1], [2093, 8.2]].forEach(([f, d]) => {
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.05, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 3);
      o.connect(g); g.connect(this.master); o.start(t + d); o.stop(t + d + 3.1);
    });
  }

  // SON: UYU, ORHAN — ağırlaşan, hafif akordu bozuk bir müzik kutusu ninnisi; sonunda telsiz cızırtısı
  finaleSleep() {
    if (!this.ctx) return;
    this.fadeAll(2.5);
    const notes = [659.3, 587.3, 523.3, 440, 392, 440, 523.3, 493.9, 440, 392, 329.6, 392];
    let tt = this.t + 1.0, step = 0.55;
    notes.forEach((f) => {
      const det = (Math.random() - 0.5) * 18;
      for (const [m, v] of [[1, 0.09], [3.01, 0.025], [5.4, 0.01]]) {
        const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; o.detune.value = det;
        const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(v, tt + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, tt + 1.6);
        o.connect(g); g.connect(this.master); o.start(tt); o.stop(tt + 1.7);
      }
      tt += step; step *= 1.07; // kutunun yayı boşalıyor
    });
    setTimeout(() => this.radioStatic(1.4), (tt - this.t + 0.5) * 1000);
  }

  // SON: KIRIK — derinden yükselen, yarılan bir gürleme
  finaleBroken() {
    if (!this.ctx) return;
    this.fadeAll(1.5);
    const t = this.t;
    const out = this.ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.6, t + 2.5); out.gain.setValueAtTime(0.6, t + 4.5); out.gain.linearRampToValueAtTime(0.0001, t + 7);
    out.connect(this.master);
    const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(28, t); o.frequency.linearRampToValueAtTime(55, t + 4);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
    o.connect(lp); lp.connect(out); o.start(t); o.stop(t + 7.1);
    const n = this._noiseSource(true); const nf = this.ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 2;
    nf.frequency.setValueAtTime(200, t); nf.frequency.exponentialRampToValueAtTime(3000, t + 4);
    const ng = this.ctx.createGain(); ng.gain.value = 0.3; n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t); n.stop(t + 7.1);
  }

  // -------------------------------------------------------------------------
  // Nöbetçi'nin sesi (Claude Duet, 22.12): formant sentezi. Gırtlak (testere dalga) + gırtlak titremesi,
  // üç bant geçiren filtre ünlüleri biçimlendirir ("oo" → "aa"). Uzaklık için kısa yankı. Kayıt dosyası yok.
  // -------------------------------------------------------------------------
  _voice({ f0 = 100, f0End = 80, dur = 2.4, vol = 0.3, pan = 0, vowels = [[350, 800, 2500], [700, 1100, 2600]], breath = 0.35, drive = 0, echo = 0.3 }) {
    if (!this.ctx) return;
    const t = this.t;
    const out = this.ctx.createGain(); out.gain.value = 1;
    // uzaklık yankısı
    const dl = this.ctx.createDelay(1); dl.delayTime.value = 0.19;
    const fb = this.ctx.createGain(); fb.gain.value = echo;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    out.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl);
    const wet = this.ctx.createGain(); wet.gain.value = echo * 0.8; lp.connect(wet);
    const mix = this.ctx.createGain(); mix.gain.value = 1; out.connect(mix); wet.connect(mix);
    this._panned(mix, pan);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
    env.gain.setValueAtTime(vol, t + dur * 0.6); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let src = env;
    if (drive) { const sh = this._shaper(drive); env.connect(sh); src = sh; }
    // gırtlak kaynağı
    const glottis = this.ctx.createOscillator(); glottis.type = 'sawtooth';
    glottis.frequency.setValueAtTime(f0, t); glottis.frequency.exponentialRampToValueAtTime(f0End, t + dur);
    const jit = this.ctx.createOscillator(); jit.frequency.value = 6 + Math.random() * 5; const jg = this.ctx.createGain(); jg.gain.value = f0 * 0.04;
    jit.connect(jg); jg.connect(glottis.frequency);
    const gsrc = this.ctx.createGain(); gsrc.gain.value = 3.2; glottis.connect(gsrc); // formant filtreleri enerjinin çoğunu keser
    const nz = this._noiseSource(false); const ng = this.ctx.createGain(); ng.gain.value = breath * 2.5; nz.connect(ng);
    // formantlar
    const [a, b] = [vowels[0], vowels[vowels.length - 1]];
    for (let i = 0; i < 3; i++) {
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = i === 0 ? 6 : 9;
      f.frequency.setValueAtTime(a[i], t); f.frequency.linearRampToValueAtTime(b[i], t + dur * 0.7);
      const fg = this.ctx.createGain(); fg.gain.value = [1, 0.55, 0.25][i];
      gsrc.connect(f); ng.connect(f); f.connect(fg); fg.connect(env);
    }
    src.connect(out);
    glottis.start(t); glottis.stop(t + dur + 0.05); jit.start(t); jit.stop(t + dur + 0.05);
    nz.start(t, Math.random() * 2); nz.stop(t + dur + 0.05);
  }

  // Uzaktan, koridorların içinden gelen uzun, yorgun bir inleme
  creatureMoan(vol = 0.3, pan = 0) {
    // uzaktan böğürme/ulama: perdesi düşük, koridor yankılı
    if (this.playFx('yaratik/nobetci-ulama-', { vol: vol * 1.2, pan, rate: 0.68 + Math.random() * 0.1, lowpass: 1600, echo: 0.42, maxDur: 7 })) return;
    const f0 = 82 + Math.random() * 30;
    this._voice({ f0, f0End: f0 * 0.72, dur: 2.2 + Math.random() * 1.4, vol, pan, vowels: [[320, 700, 2400], [620, 1000, 2500]], breath: 0.5, echo: 0.42 });
  }

  // Seni gördüğü an: yükselip kırılan, bozuk bir insan çığlığı
  creatureShriek(vol = 0.5, pan = 0) {
    if (this.playFx('yaratik/nobetci-saldiri-', { vol: Math.min(1, vol * 2.2), pan, rate: 0.78 + Math.random() * 0.08, drive: 18, echo: 0.25, maxDur: 3 })) return;
    this._voice({ f0: 380, f0End: 240, dur: 1.3, vol, pan, vowels: [[300, 2300, 3000], [850, 1250, 2700]], breath: 0.3, drive: 50, echo: 0.3 });
  }

  // Nöbetçi: eklem/kemik çıtırtısı (seğirme anları) ve boynuzun duvara sürtünmesi
  creatureCrack(vol = 0.4, pan = 0) { return this.playFx('yaratik/nobetci-kemik-', { vol, pan, rate: 0.85 + Math.random() * 0.2, echo: 0.2, maxDur: 2.5 }); }
  creatureScrape(vol = 0.35, pan = 0) { return this.playFx('yaratik/nobetci-boynuz-', { vol, pan, rate: 0.8 + Math.random() * 0.1, echo: 0.3 }); }
  // Gözcü: üstüne atılırken tiz çığlık; görünürken çok sesli fısıltı
  watcherCry(vol = 0.6, pan = 0) { return this.playFx('yaratik/gozcu-ciglik-', { vol: Math.min(1, vol * 2), pan, rate: 0.9, drive: 10, echo: 0.3, maxDur: 2.5 }); }
  watcherWhisper(vol = 0.22, pan = 0, dur = 8) { return this.playFx('yaratik/gozcu-fisilti-dongusu', { vol, pan, rate: 0.92, maxDur: dur }); }

  _drip(vol = 0.2) {
    if (!this.ctx) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'sine';
    const f0 = 900 + Math.random() * 900;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.45, t + 0.09);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    const d = this.ctx.createDelay(); d.delayTime.value = 0.18 + Math.random() * 0.1;
    const dg = this.ctx.createGain(); dg.gain.value = 0.3;
    o.connect(g); this._panned(g, Math.random() * 2 - 1); g.connect(d); d.connect(dg); dg.connect(this.master);
    o.start(t); o.stop(t + 0.2);
  }

  // suda adım: şapırtı + alçak çalkantı
  waterStep(vol = 0.4, pan = 0) {
    if (!this.ctx || vol <= 0.005) return;
    if (this.playSample('ayak-su-', vol * 0.9, pan, this._var())) return;
    const t = this.t;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.3); f.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    n.connect(f); f.connect(g); this._panned(g, pan); n.start(t, Math.random() * 3); n.stop(t + 0.5);
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(180, t + 0.05); o.frequency.exponentialRampToValueAtTime(70, t + 0.35);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.0001, t + 0.05); og.gain.exponentialRampToValueAtTime(0.18 * vol, t + 0.08); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(og); this._panned(og, pan); o.start(t + 0.05); o.stop(t + 0.42);
  }

  // elektrikli su / sarkan kablo cızırtısı
  sparkCrackle(vol = 0.4, pan = 0) {
    if (!this.ctx) return;
    if (this.playSample('kivilcim-citirtisi-0', vol, pan, this._var())) return;
    const t = this.t;
    const count = 3 + Math.floor(Math.random() * 6);
    for (let i = 0; i < count; i++) {
      const t0 = t + Math.random() * 0.35;
      const n = this._noiseSource();
      const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500 + Math.random() * 3000;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol * (0.3 + Math.random() * 0.7), t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03 + Math.random() * 0.04);
      n.connect(f); f.connect(g); this._panned(g, pan); n.start(t0, Math.random() * 3); n.stop(t0 + 0.08);
    }
    const hum = this.ctx.createOscillator(); hum.type = 'square'; hum.frequency.value = 100;
    const hg = this.ctx.createGain(); hg.gain.setValueAtTime(0.012 * vol, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    hum.connect(hg); this._panned(hg, pan); hum.start(t); hum.stop(t + 0.5);
  }

  // makaralı bant: motor uğultusu + tıslama, sonunda klik
  tapeReel(seconds = 3) {
    if (!this.ctx) return;
    const t = this.t;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.3); g.gain.setValueAtTime(0.05, t + seconds - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + seconds);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + seconds + 0.1);
    const m = this.ctx.createOscillator(); m.type = 'triangle'; m.frequency.setValueAtTime(55, t); m.frequency.linearRampToValueAtTime(62, t + 0.5);
    const wow = this.ctx.createOscillator(); wow.frequency.value = 0.7; const wg = this.ctx.createGain(); wg.gain.value = 2.5;
    wow.connect(wg); wg.connect(m.frequency);
    const mg = this.ctx.createGain(); mg.gain.setValueAtTime(0.0001, t); mg.gain.linearRampToValueAtTime(0.03, t + 0.3); mg.gain.linearRampToValueAtTime(0.0001, t + seconds);
    m.connect(mg); mg.connect(this.master); m.start(t); wow.start(t); m.stop(t + seconds + 0.1); wow.stop(t + seconds + 0.1);
    setTimeout(() => this.flashlightClick(false), seconds * 1000);
  }

  // 1986 tahliye pompası çalışırken: ağır, titreşimli makine uğultusu
  pumpRunning(on) {
    if (!this.ctx) return;
    if (!on) {
      if (this._pump) { const { nodes, g } = this._pump; const t = this.t; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 1.5); setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), 1700); }
      this._pump = null; return;
    }
    if (this._pump) return;
    const t = this.t;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 2.5); g.connect(this.master);
    const nodes = [];
    for (const fq of [47, 94, 141]) {
      const o = this.ctx.createOscillator(); o.type = fq === 47 ? 'sawtooth' : 'sine'; o.frequency.value = fq;
      const og = this.ctx.createGain(); og.gain.value = fq === 47 ? 0.5 : 0.25;
      o.connect(og); og.connect(g); o.start(t); nodes.push(o);
    }
    const am = this.ctx.createOscillator(); am.frequency.value = 3.1; const ag = this.ctx.createGain(); ag.gain.value = 0.03;
    am.connect(ag); ag.connect(g.gain); am.start(t); nodes.push(am);
    const n = this._noiseSource(true); const nf = this.ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 300; nf.Q.value = 0.8;
    const ng = this.ctx.createGain(); ng.gain.value = 0.25; n.connect(nf); nf.connect(ng); ng.connect(g); n.start(t); nodes.push(n);
    this._pump = { nodes, g };
  }

  setTension(v) { this.tension = Math.max(0, Math.min(1, v)); }

  // Uzak metalik darbeler, fısıltı, gıcırtı — rastgele aralıklarla
  _scheduleRandom() {
    clearTimeout(this.randomTimer);
    const delay = 6000 + Math.random() * 14000;
    this.randomTimer = setTimeout(() => {
      if (!this.started) return;
      const r = Math.random();
      if (r < 0.35) this.distantBang();
      else if (r < 0.6) this.whisper();
      else if (r < 0.8) this.creak(0.25);
      else this.distantScream();
      this._scheduleRandom();
    }, delay);
  }

  _scheduleHeartbeat() {
    clearTimeout(this.heartbeatTimer);
    const bpm = 58 + this.tension * 70;
    const interval = 60000 / bpm;
    this.heartbeatTimer = setTimeout(() => {
      if (!this.started) return;
      if (this.tension > 0.05) this.heartbeat(0.25 + this.tension * 0.6);
      this._scheduleHeartbeat();
    }, interval);
  }

  // -------------------------------------------------------------------------
  // Tekil efektler
  // -------------------------------------------------------------------------
  heartbeat(vol = 0.5) {
    if (!this.ctx) return;
    const t = this.t;
    const thump = (dt, v) => {
      const o = this.ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(70, t + dt); o.frequency.exponentialRampToValueAtTime(32, t + dt + 0.18);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(v, t + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.25);
      o.connect(g); g.connect(this.master); o.start(t + dt); o.stop(t + dt + 0.3);
    };
    thump(0, vol); thump(0.28, vol * 0.6);
  }

  distantBang() {
    if (!this.ctx) return;
    if (this.playSample('uzak-kapi-carpmasi-', 0.4, (Math.random() - 0.5) * 1.6, this._var())) return;
    const t = this.t;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300 + Math.random() * 400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 + Math.random() * 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    // yankı benzeri gecikme
    const d = this.ctx.createDelay(); d.delayTime.value = 0.23;
    const dg = this.ctx.createGain(); dg.gain.value = 0.35;
    n.connect(f); f.connect(g); g.connect(this.master); g.connect(d); d.connect(dg); dg.connect(this.master);
    const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = Math.random() * 2 - 1; }
    n.start(t); n.stop(t + 1.5);
    // metalik rezonans
    const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 90 + Math.random() * 120;
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.08, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(og); og.connect(this.master); o.start(t); o.stop(t + 1);
  }

  whisper() {
    if (!this.ctx) return;
    const t = this.t;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 6;
    const g = this.ctx.createGain();
    const dur = 1.5 + Math.random() * 2;
    g.gain.setValueAtTime(0.0001, t);
    // hece benzeri genlik modülasyonu
    let tt = t;
    while (tt < t + dur) {
      g.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.06, tt + 0.08);
      g.gain.linearRampToValueAtTime(0.005, tt + 0.16 + Math.random() * 0.1);
      tt += 0.2 + Math.random() * 0.15;
      f.frequency.setValueAtTime(1200 + Math.random() * 1800, tt);
    }
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
    const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    n.connect(f); f.connect(g);
    if (pan) { pan.pan.value = Math.random() * 2 - 1; g.connect(pan); pan.connect(this.master); } else g.connect(this.master);
    n.start(t); n.stop(t + dur + 0.5);
  }

  distantScream() {
    if (!this.ctx) return;
    if (this.playSample(Math.random() < 0.5 ? 'uzak-ciglik-01' : 'ciglik-02', 0.16, (Math.random() - 0.5) * 1.4, 0.92 + Math.random() * 0.1)) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(420, t); o.frequency.linearRampToValueAtTime(600, t + 0.6); o.frequency.linearRampToValueAtTime(380, t + 1.8);
    const vib = this.ctx.createOscillator(); vib.frequency.value = 6;
    const vg = this.ctx.createGain(); vg.gain.value = 18;
    vib.connect(vg); vg.connect(o.frequency);
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.5); g.gain.linearRampToValueAtTime(0.0001, t + 2.2);
    o.connect(f); f.connect(g); g.connect(this.master);
    o.start(t); vib.start(t); o.stop(t + 2.4); vib.stop(t + 2.4);
  }

  footstep(running = false) {
    if (!this.ctx) return;
    if (this.playSample(this.stepSurface, running ? 0.5 : 0.32, (Math.random() - 0.5) * 0.15, this._var())) return;
    const t = this.t;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + Math.random() * 300;
    const g = this.ctx.createGain();
    const v = running ? 0.35 : 0.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    n.connect(f); f.connect(g); g.connect(this.master);
    n.start(t, Math.random() * 2); n.stop(t + 0.2);
    // topuk tıkırtısı
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(120 + Math.random() * 40, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.08);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(v * 0.6, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(og); og.connect(this.master); o.start(t); o.stop(t + 0.12);
  }

  flashlightClick(on = true) {
    if (!this.ctx) return;
    if (this.playSample('fener-tik-', 0.45, 0, on ? 1.05 : 0.9)) return;
    const t = this.t;
    for (const [dt, f] of [[0, on ? 3200 : 2400], [0.045, on ? 2200 : 3000]]) {
      const n = this._noiseSource();
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 4;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.25, t + dt); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.03);
      n.connect(bp); bp.connect(g); g.connect(this.master); n.start(t + dt, Math.random()); n.stop(t + dt + 0.05);
    }
  }

  creak(vol = 0.4) {
    if (!this.ctx) return;
    if (this.playSample('kapi-gicirtisi-0', vol * 1.2, 0, this._var())) return;
    const t = this.t;
    const dur = 0.8 + Math.random() * 0.8;
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(180 + Math.random() * 80, t);
    o.frequency.linearRampToValueAtTime(120 + Math.random() * 60, t + dur);
    // gıcırtı darbeleri
    const am = this.ctx.createOscillator(); am.type = 'square'; am.frequency.value = 14 + Math.random() * 10;
    const amg = this.ctx.createGain(); amg.gain.value = 0.5;
    const g = this.ctx.createGain(); g.gain.value = 0.5;
    am.connect(amg); amg.connect(g.gain);
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 5;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(vol * 0.25, t + 0.1); env.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(f); f.connect(env); env.connect(this.master);
    o.start(t); am.start(t); o.stop(t + dur + 0.05); am.stop(t + dur + 0.05);
  }

  doorUnlock() {
    if (!this.ctx) return;
    const t = this.t;
    // ağır kilit "klak"
    const n = this._noiseSource();
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 2;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    n.connect(bp); bp.connect(g); g.connect(this.master); n.start(t, 1); n.stop(t + 0.15);
    const o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(80, t + 0.15);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.12, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(og); og.connect(this.master); o.start(t); o.stop(t + 0.22);
    setTimeout(() => this.creak(0.5), 250);
  }

  heavyDoor() {
    if (!this.ctx) return;
    if (this.playSample('agir-celik-kapi-', 0.6, 0, this._var())) return;
    const t = this.t;
    // hidrolik tıslama + metal sürtünme
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(250, t + 3); f.Q.value = 1.5;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + 3.2);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + 3.4);
    const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.linearRampToValueAtTime(40, t + 3);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.12, t + 0.4); og.gain.linearRampToValueAtTime(0.0001, t + 3);
    const of = this.ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 200;
    o.connect(of); of.connect(og); og.connect(this.master); o.start(t); o.stop(t + 3.2);
    setTimeout(() => this.distantBang(), 3100);
  }

  breakerClack() {
    if (!this.ctx) return;
    if (this.playSample('salter-vurusu-', 0.6, 0, this._var())) return;
    const t = this.t;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t, 0.5); n.stop(t + 0.2);
    // elektrik vızıltısı yükselir
    const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 50;
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.0001, t + 0.2); og.gain.linearRampToValueAtTime(0.08, t + 0.6); og.gain.linearRampToValueAtTime(0.0001, t + 2.5);
    const of = this.ctx.createBiquadFilter(); of.type = 'bandpass'; of.frequency.value = 150; of.Q.value = 3;
    o.connect(of); of.connect(og); og.connect(this.master); o.start(t + 0.2); o.stop(t + 2.6);
    // floresanların yanma çıtırtısı
    for (let i = 0; i < 6; i++) {
      const dt = 0.4 + Math.random() * 1.2;
      const c = this._noiseSource();
      const cf = this.ctx.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 2500;
      const cg = this.ctx.createGain(); cg.gain.setValueAtTime(0.12, t + dt); cg.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.04);
      c.connect(cf); cf.connect(cg); cg.connect(this.master); c.start(t + dt, Math.random() * 2); c.stop(t + dt + 0.05);
    }
  }

  keypadBeep(ok = true) {
    if (!this.ctx) return;
    if (ok && this.playSample('tus-takimi-bip-', 0.35, 0, 1)) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.value = ok ? 1250 : 300;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.1);
  }

  keypadResult(ok) {
    if (!this.ctx) return;
    const t = this.t;
    const seq = ok ? [880, 1320] : [300, 220, 160];
    seq.forEach((f, i) => {
      const o = this.ctx.createOscillator(); o.type = ok ? 'sine' : 'square'; o.frequency.value = f;
      const g = this.ctx.createGain(); const st = t + i * 0.16;
      g.gain.setValueAtTime(0.0001, st); g.gain.linearRampToValueAtTime(0.1, st + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.15);
      o.connect(g); g.connect(this.master); o.start(st); o.stop(st + 0.17);
    });
  }

  pickup() {
    if (!this.ctx) return;
    const t = this.t;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 1;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t, 0.3); n.stop(t + 0.3);
  }

  lockerClank() {
    if (!this.ctx) return;
    const t = this.t;
    for (const f of [430, 910, 1570]) {
      const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.55);
    }
    this.creak(0.3);
  }

  radioStatic(dur = 0.6) {
    if (!this.ctx) return;
    const t = this.t;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.8;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.setValueAtTime(0.12, t + dur - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t, Math.random()); n.stop(t + dur + 0.05);
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 1600;
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.05, t + dur); og.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    o.connect(og); og.connect(this.master); o.start(t + dur); o.stop(t + dur + 0.15);
  }

  timeShift() {
    if (!this.ctx) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(1400, t + 0.5); o.frequency.exponentialRampToValueAtTime(60, t + 1.2);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.15, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + 1.3);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 1.4);
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.6); f.frequency.exponentialRampToValueAtTime(200, t + 1.2);
    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.25, t + 0.5); ng.gain.linearRampToValueAtTime(0.0001, t + 1.3);
    n.connect(f); f.connect(ng); ng.connect(this.master); n.start(t); n.stop(t + 1.4);
  }

  denied() {
    if (!this.ctx) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.value = 180;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.07, t); g.gain.setValueAtTime(0.07, t + 0.25); g.gain.linearRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.32);
  }

  // JUMPSCARE: tiz çığlık + distorsiyon + sub darbe
  screech(intensity = 1) {
    if (!this.ctx) return;
    const t = this.t;
    // (23.12) jumpscare çığlığı eski sentez sesinde kalır; gerçek kayıtlar yalnızca yaratıklarda

    const dur = 1.6;
    const shaper = this.ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1024) * 2 - 1; curve[i] = Math.tanh(x * 6); }
    shaper.curve = curve;
    const out = this.ctx.createGain(); out.gain.value = 0.55 * intensity;
    shaper.connect(out); out.connect(this.master);

    // çığlık osilatörleri
    for (const [f0, f1, type, v] of [[900, 1700, 'sawtooth', 0.35], [1350, 2300, 'square', 0.18], [620, 1100, 'sawtooth', 0.25]]) {
      const o = this.ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.12); o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + dur);
      const vib = this.ctx.createOscillator(); vib.frequency.value = 22 + Math.random() * 15;
      const vg = this.ctx.createGain(); vg.gain.value = 90;
      vib.connect(vg); vg.connect(o.frequency);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.setValueAtTime(v, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(shaper);
      o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
    }
    // nefes/çığlık gürültüsü
    const n = this._noiseSource();
    const nf = this.ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.setValueAtTime(3000, t); nf.frequency.exponentialRampToValueAtTime(1200, t + dur); nf.Q.value = 1.2;
    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.6, t + 0.02); ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(nf); nf.connect(ng); ng.connect(shaper); n.start(t); n.stop(t + dur + 0.1);
    // sub darbe
    const s = this.ctx.createOscillator(); s.type = 'sine'; s.frequency.setValueAtTime(90, t); s.frequency.exponentialRampToValueAtTime(25, t + 0.8);
    const sg = this.ctx.createGain(); sg.gain.setValueAtTime(0.9 * intensity, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    s.connect(sg); sg.connect(this.master); s.start(t); s.stop(t + 1.2);
  }

  // ortamı kısa süre sustur (jumpscare öncesi/sonrası sessizlik)
  // -------------------------------------------------------------------------
  // Nöbetçi (kovalayan varlık) sesleri — Claude Duet. vol 0..1, pan -1..1
  // -------------------------------------------------------------------------
  _panned(node, pan) {
    if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(this.master); }
    else node.connect(this.master);
  }

  // ağır, ıslak, düzensiz adım: çıplak ayak + yere sürtünen tırnaklar
  creatureStep(vol = 0.5, pan = 0) {
    if (!this.ctx || vol <= 0.005) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(65, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); this._panned(g, pan); o.start(t); o.stop(t + 0.32);
    // gerçek kayıt: betona vuran sert toynak, biraz kalın (ağırlık için alt darbe yukarıda kalır)
    if (this.playFx('yaratik/nobetci-adim-', { vol: vol * 0.95, pan, rate: 0.74 + Math.random() * 0.12, lowpass: 3200 })) return;
    const n = this._noiseSource();
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600 + Math.random() * 1500; f.Q.value = 8;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t + 0.05); ng.gain.exponentialRampToValueAtTime(0.12 * vol, t + 0.07); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    n.connect(f); f.connect(ng); this._panned(ng, pan); n.start(t, Math.random() * 3); n.stop(t + 0.3);
  }

  // hırıltılı nefes; kovalarken hızlı ve yüksek
  creatureBreath(vol = 0.5, pan = 0, chasing = false, who = 'nobetci') {
    if (!this.ctx || vol <= 0.005) return;
    // gerçek kayıtlar (Goji, CC0): Nöbetçi'de büyük hayvan hırıltısı/soluması, perdesi düşürülmüş
    const rec = {
      nobetci: chasing ? ['yaratik/nobetci-hirilti-', { rate: 0.8 + Math.random() * 0.08, maxDur: 2.2, lowpass: 2600 }] : ['yaratik/nobetci-nefes-', { rate: 0.78, maxDur: 4, lowpass: 2200 }],
      cuval: ['yaratik/cuval-inleme-', { rate: 0.9, maxDur: 4, lowpass: 1800 }],
      gozcu: ['yaratik/gozcu-et-', { rate: 0.85, maxDur: 3.5 }],
      selena: ['yaratik/selena-nefes-', { rate: 0.94, maxDur: 4.5, highpass: 120 }],
    }[who];
    if (rec && this.playFx(rec[0], { vol: vol * (chasing ? 1.05 : 0.95), pan, ...rec[1] })) return;
    const t = this.t;
    const count = chasing ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const t0 = t + i * (chasing ? 0.42 : 0);
      const dur = chasing ? 0.35 : 1.4;
      const n = this._noiseSource();
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(chasing ? 700 : 420, t0); f.frequency.linearRampToValueAtTime(chasing ? 1100 : 260, t0 + dur); f.Q.value = 2.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime((chasing ? 0.5 : 0.28) * vol, t0 + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      n.connect(f); f.connect(g); this._panned(g, pan); n.start(t0, Math.random() * 3); n.stop(t0 + dur + 0.05);
      // boğazdan gelen titreşim
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = chasing ? 62 : 48;
      const og = this.ctx.createGain(); const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
      og.gain.setValueAtTime(0.0001, t0); og.gain.linearRampToValueAtTime(0.07 * vol, t0 + dur * 0.4); og.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      o.connect(lp); lp.connect(og); this._panned(og, pan); o.start(t0); o.stop(t0 + dur + 0.05);
    }
  }

  // Claude Duet (23.12): saklanma dolabı ve pil sesleri ------------------------------------------
  // Nöbetçi dolabın önünde koklar: kısa, sert soluk çekişler
  creatureSniff(vol = 0.5, pan = 0) {
    if (!this.ctx || vol <= 0.005) return;
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const delay = i * (0.2 + Math.random() * 0.06);
      if (this.playFx('yaratik/nobetci-nefes-', { vol: vol * (1 - i * 0.18), pan, rate: 1.3 + Math.random() * 0.15, maxDur: 0.32, highpass: 380, delay })) continue;
      const t = this.t + delay; const src = this._noiseSource();
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 600; f.Q.value = 1.4;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.45 * vol, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      src.connect(f); f.connect(g); this._panned(g, pan); src.start(t, Math.random() * 3); src.stop(t + 0.25);
    }
  }

  // dolabın sac kapısına çarpan bir pençe: alçak gümleme + metal tını
  lockerBang(vol = 1) {
    if (!this.ctx) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.25);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.9 * vol, t + 0.008); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(og); og.connect(this.master); o.start(t); o.stop(t + 0.45);
    const src = this._noiseSource();
    for (const [fr, q, v, d] of [[380, 6, 0.9, 0.55], [910, 9, 0.6, 0.8], [1650, 12, 0.35, 1.1], [3100, 14, 0.18, 0.7]]) {
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr * (0.95 + Math.random() * 0.1); f.Q.value = q;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(f); f.connect(g); g.connect(this.master);
    }
    src.start(t, Math.random() * 3); src.stop(t + 1.2);
    for (const [fr, v, d] of [[417, 0.05, 1.3], [1033, 0.035, 1.0], [1779, 0.02, 0.8]]) {
      const r = this.ctx.createOscillator(); r.type = 'sine'; r.frequency.value = fr * (0.97 + Math.random() * 0.06);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      r.connect(g); g.connect(this.master); r.start(t); r.stop(t + d + 0.05);
    }
  }

  // sac dolap kapısı: menteşe gıcırtısı + mandal
  lockerDoor(open = true, vol = 0.5) {
    if (!this.ctx) return;
    const t = this.t;
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(open ? 170 : 120, t); o.frequency.linearRampToValueAtTime(open ? 110 : 165, t + 0.32);
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 6;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * vol, t + 0.06); g.gain.linearRampToValueAtTime(0.0001, t + 0.34);
    o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.36);
    const tc = t + (open ? 0.02 : 0.3);
    const n = this._noiseSource(); const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2400; hp.Q.value = 3;
    const cg = this.ctx.createGain(); cg.gain.setValueAtTime(0.0001, tc); cg.gain.exponentialRampToValueAtTime(0.5 * vol, tc + 0.004); cg.gain.exponentialRampToValueAtTime(0.0001, tc + 0.07);
    n.connect(hp); hp.connect(cg); cg.connect(this.master); n.start(tc, Math.random() * 3); n.stop(tc + 0.09);
    if (!open) this.lockerBang(0.18);
  }

  // oyuncunun kendi soluğu (sentez): nefes al-ver; dolapta boğuk ve titrek
  playerBreath(vol = 0.2, pant = 0.5, muffled = false) {
    if (!this.ctx || vol <= 0.005) return;
    const t = this.t;
    const inDur = 0.32 - pant * 0.1, outDur = 0.42 - pant * 0.12;
    const seg = (t0, dur, f0, f1, v) => {
      const n = this._noiseSource(); const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f0, t0); bp.frequency.linearRampToValueAtTime(f1, t0 + dur); bp.Q.value = 0.9;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = muffled ? 900 : 3800;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      if (muffled) { // tutulan, titreyen nefes
        const trem = this.ctx.createOscillator(); trem.frequency.value = 11 + Math.random() * 5; const tg = this.ctx.createGain(); tg.gain.value = v * 0.5;
        trem.connect(tg); tg.connect(g.gain); trem.start(t0); trem.stop(t0 + dur + 0.05);
      }
      n.connect(bp); bp.connect(lp); lp.connect(g); g.connect(this.master); n.start(t0, Math.random() * 3); n.stop(t0 + dur + 0.05);
    };
    seg(t, inDur, 900, 1500, vol * 0.8);
    seg(t + inDur + 0.06, outDur, 1300, 700, vol);
  }

  // tabanca (Claude Duet 23.12): Goji'nin kaydı varsa o, yoksa sentez — sert patlama + koridor yankısı
  gunshot() {
    if (!this.ctx) return;
    if (this.playFx('silah/ates-', { vol: 0.95, rate: 0.96 + Math.random() * 0.08, echo: 0.35, maxDur: 2.5 })) { this.playFx('silah/kovan-', { vol: 0.35, delay: 0.45 + Math.random() * 0.2, rate: 0.95 + Math.random() * 0.1 }); this.duckAmbience(1.2, 0.2); return; }
    const t = this.t;
    const n = this._noiseSource();
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.6, t + 0.002); g.gain.exponentialRampToValueAtTime(0.25, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    n.connect(hp); hp.connect(g); g.connect(this.master); n.start(t, Math.random() * 3); n.stop(t + 0.5);
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(1.3, t + 0.004); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(og); og.connect(this.master); o.start(t); o.stop(t + 0.32);
    // koridor yankısı
    for (const [d, v] of [[0.11, 0.3], [0.27, 0.16], [0.5, 0.08], [0.8, 0.04]]) {
      const e = this._noiseSource(); const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800 - d * 1400;
      const eg = this.ctx.createGain(); eg.gain.setValueAtTime(0.0001, t + d); eg.gain.exponentialRampToValueAtTime(v, t + d + 0.01); eg.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.35);
      e.connect(lp); lp.connect(eg); eg.connect(this.master); e.start(t + d, Math.random() * 3); e.stop(t + d + 0.4);
    }
    // yere düşen kovan
    const tc = t + 0.55 + Math.random() * 0.15;
    for (const k of [0, 0.09, 0.15]) {
      const r = this.ctx.createOscillator(); r.type = 'triangle'; r.frequency.value = 4200 + Math.random() * 900;
      const rg = this.ctx.createGain(); rg.gain.setValueAtTime(0.0001, tc + k); rg.gain.exponentialRampToValueAtTime(0.05 / (1 + k * 8), tc + k + 0.003); rg.gain.exponentialRampToValueAtTime(0.0001, tc + k + 0.12);
      r.connect(rg); rg.connect(this.master); r.start(tc + k); r.stop(tc + k + 0.14);
    }
    this.duckAmbience(1.2, 0.2);
  }
  dryFire() {
    if (!this.ctx) return;
    if (this.playFx('silah/bos-tetik', { vol: 0.5 })) return;
    const t = this.t; const n = this._noiseSource(); const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3600; f.Q.value = 4;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t, Math.random() * 3); n.stop(t + 0.05);
  }
  ammoPick() { if (!this.playFx('silah/mermi-al', { vol: 0.5 })) this.batteryClick(false); }
  gunDraw(up = true) { if (!this.playFx(up ? 'silah/surgu-cek' : 'silah/sarjor-tak', { vol: 0.45 })) this.batteryClick(up); }

  // pil: alınırken plastik tıkırtı, takılırken yuva + fener düğmesi
  batteryClick(swap = false) {
    if (!this.ctx) return;
    const t = this.t;
    const hits = swap ? [0, 0.16, 0.42] : [0, 0.07];
    for (const dt of hits) {
      const n = this._noiseSource(); const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = swap ? 3200 : 4200; f.Q.value = 2.5;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.35, t + dt + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.05);
      n.connect(f); f.connect(g); g.connect(this.master); n.start(t + dt, Math.random() * 3); n.stop(t + dt + 0.07);
    }
  }

  duckAmbience(seconds = 2, hold = 0) {
    if (!this.ambientGain) return;
    const t = this.t;
    // Claude Duet: bölüm katmanı da susar, böylece jumpscare'den önce gerçek bir sessizlik olur
    for (const g of [this.ambientGain, this._layerGain]) {
      if (!g) continue;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(0.05, t);
      if (hold > 0) g.gain.setValueAtTime(0.05, t + hold);
      g.gain.linearRampToValueAtTime(1, t + hold + seconds);
    }
  }
  /** Ayarlar: ana ses düzeyi 0..1 */
  setVolume(v) {
    this.userVolume = v;
    if (this.master && !this.muted) this.master.gain.value = v;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : (this.userVolume ?? 0.9);
    return this.muted;
  }
}
