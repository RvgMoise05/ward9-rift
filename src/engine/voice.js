// ============================================================================
// src/engine/voice.js — Oyun içi sesli sohbet (Claude Duet, 22.12)
// İki oyuncu mevcut PeerJS bağlantısı üzerinden gerçekten konuşur. Bas-konuş: V basılı
// tutulduğu sürece mikrofon açık, bırakınca kapanır. Ses temiz ve net gider (cızırtı,
// süzgeç ya da kopma yok — Yunus'un isteği, 22.12). Mikrofon izni yalnızca V'ye ilk
// basışta istenir; hiçbir şey kaydedilmez, ses yalnızca arkadaşa doğrudan (WebRTC) gider.
// Her yön ayrı bir tek yönlü arama: A ilk kez konuşunca A → B araması açılır ve açık kalır;
// konuşmadığı anlarda mikrofon izi kapalıdır (sessizlik gider).
// 2026'da yüksek sesle konuşmak Nöbetçi'yi çekebilir (main.js → onLoud).
// ============================================================================

export class VoiceRadio {
  /** d: { audio, getNet(), onState(state), onLoud(level), volume() } */
  constructor(d) {
    this.d = d;
    this.on = false;        // şu an konuşuyor muyum (V basılı)
    this.held = false;
    this.stream = null;     // kendi mikrofonum
    this.outCall = null;    // benim gönderdiğim arama
    this.inCalls = new Set();
    this.level = 0;
    this.remoteLevel = 0;
    this._bound = null;
    this._loudT = 0;
    this._starting = null;
  }

  get supported() { return !!(globalThis.navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }

  /** Ağ oturumu kurulunca gelen aramaları dinle */
  attach(net) {
    const peer = net && net.peer;
    if (!peer || this._bound === peer) return;
    this._bound = peer;
    peer.on('call', (call) => {
      call.answer(); // yalnızca dinle; konuşmak için karşı taraf kendi aramasını açar
      this.inCalls.add(call);
      call.on('stream', (st) => this._play(call, st));
      const end = () => { this._stopPlay(call); this.inCalls.delete(call); this._emit(); };
      call.on('close', end); call.on('error', end);
    });
  }

  /** V basıldı: konuşmaya başla */
  async press() {
    this.held = true;
    const ok = await this._ensure();
    if (!ok) { this.held = false; return false; }
    this._setTalking(this.held);
    return this.held;
  }

  /** V bırakıldı */
  release() { this.held = false; this._setTalking(false); }

  _setTalking(t) {
    if (this.stream) this.stream.getAudioTracks().forEach((tr) => { tr.enabled = t; });
    if (this.on !== t) { this.on = t; this._emit(); }
  }

  // mikrofon ve giden arama hazır mı (ilk basışta izin istenir)
  async _ensure() {
    if (this._starting) return this._starting;
    this._starting = (async () => {
      const net = this.d.getNet();
      if (!this.supported) { this._emit('desteklenmiyor'); return false; }
      if (!net || !net.connected || !net.conn) { this._emit('bagli-degil'); return false; }
      try {
        if (!this.stream) {
          this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
          this.stream.getAudioTracks().forEach((tr) => { tr.enabled = false; });
          this._meter(this.stream);
        }
        if (!this.outCall || !this.outCall.open) {
          if (this.outCall) { try { this.outCall.close(); } catch (e) {} }
          const call = net.peer.call(net.conn.peer, this.stream, { metadata: { ward9: 'sesli-sohbet' } });
          this.outCall = call;
          call && call.on('close', () => { if (this.outCall === call) this.outCall = null; });
        }
        return true;
      } catch (e) {
        console.warn('Mikrofon açılamadı:', e && e.name);
        this._emit(e && e.name === 'NotAllowedError' ? 'izin-yok' : 'hata');
        return false;
      }
    })();
    const r = await this._starting;
    this._starting = null;
    return r;
  }

  /** Bağlantı yenilenince (arkadaş kopup döndü) giden aramayı tazele */
  reconnect() {
    try { this.outCall && this.outCall.close(); } catch (e) {}
    this.outCall = null;
    if (this.stream) this._ensure().then(() => this._setTalking(this.held));
  }

  /** Oturum bitince her şeyi kapat (mikrofon ışığı da söner) */
  shutdown() {
    this.held = false; this._setTalking(false);
    try { this.outCall && this.outCall.close(); } catch (e) {}
    this.outCall = null;
    for (const c of this.inCalls) { this._stopPlay(c); try { c.close(); } catch (e) {} }
    this.inCalls.clear();
    if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
    this._an = null;
    this._bound = null;
  }

  _emit(err) { this.d.onState && this.d.onState({ on: this.on, err, hearing: [...this.inCalls].some((c) => c._ward9) }); }

  // kendi mikrofon seviyem (gösterge ve Nöbetçi için)
  _meter(stream) {
    const ctx = this.d.audio.ctx; if (!ctx) return;
    try {
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
      const buf = new Float32Array(an.fftSize);
      this._an = () => { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; return Math.sqrt(s / buf.length); };
    } catch (e) { this._an = null; }
  }

  // arkadaşın sesi: olduğu gibi, temiz (tarayıcının kendi ses çıkışı; oyun ses düzeyine uyar)
  _play(call, stream) {
    let el = null;
    if (typeof Audio !== 'undefined') {
      try {
        el = new Audio(); el.autoplay = true; el.srcObject = stream;
        el.volume = Math.max(0, Math.min(1, this.d.volume ? this.d.volume() : 1));
        const pr = el.play(); if (pr && pr.catch) pr.catch(() => {});
      } catch (e) { el = null; }
    }
    // konuşuyor göstergesi için seviye ölçümü (sese dokunmaz)
    let timer = null;
    const ctx = this.d.audio.ctx;
    try {
      if (ctx) {
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
        const buf = new Float32Array(an.fftSize);
        timer = setInterval(() => {
          an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v;
          // Chrome'da uzak sesin WebAudio ölçümü bazen sıfır kalıyor (ses yine de çalıyor): gösterge için
          // WebRTC'nin kendi ses düzeyini de oku (Claude Duet, 22.12 iki tarayıcı testi)
          const lvl = Math.max(Math.min(1, Math.sqrt(s / buf.length) * 8), this._rtcLevel(call));
          const was = this.remoteLevel > 0.08;
          // gösterge konuşma aralarında titremesin: yükselişte hemen, düşüşte yavaşça
          this.remoteLevel = lvl >= this.remoteLevel ? lvl : Math.max(lvl, this.remoteLevel * 0.82);
          if (was !== lvl > 0.08) this._emit();
          if (el && this.d.volume) el.volume = Math.max(0, Math.min(1, this.d.volume()));
        }, 120);
        call._ward9 = { el, timer, src, an };
      } else call._ward9 = { el, timer };
    } catch (e) { call._ward9 = { el, timer }; }
    this._emit();
  }

  // alıcının WebRTC ses düzeyi (0..1); son 1 sn içinde ses yoksa 0
  _rtcLevel(call) {
    try {
      const pc = call && call.peerConnection; if (!pc || !pc.getReceivers) return 0;
      const rcv = pc.getReceivers().find((r) => r.track && r.track.kind === 'audio');
      if (!rcv || !rcv.getSynchronizationSources) return 0;
      const ss = rcv.getSynchronizationSources()[0];
      if (!ss || typeof ss.audioLevel !== 'number') return 0;
      const now = globalThis.performance ? performance.timeOrigin + performance.now() : Date.now(); // Chrome: zaman damgası Unix ms
      if (typeof ss.timestamp === 'number' && Math.abs(now - ss.timestamp) > 1000 && Math.abs(performance.now() - ss.timestamp) > 1000) return 0;
      return Math.min(1, ss.audioLevel * 4);
    } catch (e) { return 0; }
  }

  _stopPlay(call) {
    const w = call && call._ward9; if (!w) return;
    if (w.timer) clearInterval(w.timer);
    try { w.src && w.src.disconnect(); } catch (e) {}
    if (w.el) { try { w.el.pause(); } catch (e) {} w.el.srcObject = null; }
    call._ward9 = null;
    this.remoteLevel = 0;
  }

  /** her kare: kendi seviyem, yüksek sesle konuşma kontrolü */
  update(dt) {
    if (!this.on || !this._an) { this.level = 0; return; }
    const l = Math.min(1, this._an() * 8);
    this.level += (l - this.level) * Math.min(1, dt * 12);
    if (this.level > 0.55) this._loudT += dt; else this._loudT = Math.max(0, this._loudT - dt * 2);
    if (this._loudT > 0.5) { this._loudT = -4; this.d.onLoud && this.d.onLoud(this.level); }
  }
}
