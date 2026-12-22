// ============================================================================
// src/engine/postfx.js — Ekran efektleri (Claude Duet, 22.12)
// Yüksek ve Çok yüksek grafik kalitesinde sahne bir efekt zincirinden geçer:
//   sahne (4x kenar yumuşatma, HDR) → [Çok yüksek: köşe gölgeleri / GTAO]
//   → lamba ve göz parlaması (bloom) → ton eşleme → film son işlemi.
// Film son işlemi: dönem renk tonu (1986 sıcak ve soluk, 2026 soğuk ve yeşilimsi),
// kenar kararması, film greni, renk kayması (yaratık yaklaşınca ve korkularda artar),
// fenerin havadaki pusu ve korku anında kısa görüntü bükülmesi.
// Düşük kalitede hiçbiri çalışmaz; oyun eskisi gibi doğrudan çizilir.
// three.js eklentileri vendor/three-addons içinde (MIT, three.js yazarları).
// ============================================================================
import * as THREE from 'three';

const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uGrain: { value: 0.055 },
    uVignette: { value: 1 },
    uAberration: { value: 0.0012 },
    uWarp: { value: 0 },
    uTint: { value: new THREE.Vector3(1, 1, 1) },
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uSat: { value: 0.9 },
    uHaze: { value: 0 },
    uHazeColor: { value: new THREE.Vector3(1, 0.94, 0.82) },
    uLines: { value: 0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uGrain, uVignette, uAberration, uWarp, uSat, uHaze, uLines;
    uniform vec2 uRes;
    uniform vec3 uTint, uLift, uHazeColor;
    varying vec2 vUv;
    float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main() {
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float asp = uRes.x / uRes.y;
      vec2 ce = vec2(c.x * asp, c.y);
      float r2 = dot(ce, ce);
      // korku anında kısa bükülme (namlu etkisi + titreşim)
      uv += c * r2 * uWarp * 0.9 + vec2(sin(uv.y * 90.0 + uTime * 40.0), 0.0) * uWarp * 0.004;
      // renk kayması: merkezden dışa
      vec2 off = c * (uAberration + r2 * uAberration * 3.0);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + off).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - off).b;
      // fenerin havadaki pusu (ekran ortasında hafif ışık yayılımı)
      float hz = exp(-r2 * 9.0) * uHaze;
      col += uHazeColor * hz * (0.6 + 0.4 * hash(floor(uv * uRes * 0.25) + floor(uTime * 12.0)));
      // dönem tonu
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, uSat);
      col = col * uTint + uLift * (1.0 - l);
      // 1986: çok hafif tarama çizgileri (eski kamera hissi)
      col *= 1.0 - uLines * (0.5 + 0.5 * sin(vUv.y * uRes.y * 1.4));
      // kenar kararması (CSS'teki eski katmanla aynı güçte)
      float rr = length(vec2(c.x * 1.0, c.y * 1.0)) * 1.414;
      float vg = smoothstep(0.45, 0.8, rr) * 0.55 + smoothstep(0.8, 1.0, rr) * 0.37;
      col *= 1.0 - vg * uVignette;
      // film greni: eski CSS katmanıyla aynı "screen" karışımı (siyahlar hafif sütlü, karanlıkta görünür)
      vec2 gp = floor(vUv * uRes / 1.5) + floor(fract(uTime * 2.2) * 4.0) * 37.0;
      float g = (hash(gp) + hash(gp + 17.3)) * 0.5;
      col = 1.0 - (1.0 - col) * (1.0 - g * uGrain);
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

const ERA_LOOK = {
  past:   { tint: [1.0, 0.95, 0.84], lift: [0.01, 0.006, 0.0], sat: 0.82, lines: 0.018, haze: [1.0, 0.92, 0.78] },
  future: { tint: [0.9, 1.0, 1.04], lift: [0.0, 0.006, 0.012], sat: 0.78, lines: 0.0, haze: [0.85, 0.95, 1.0] },
};

export class PostFX {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.mode = 'off';       // 'off' | 'yuksek' | 'ultra'
    this.ready = false;
    this.kickT = 0; this.kickAmt = 0;
    this.fear = 0; this.haze = 0;
    this.reduceFlash = false;
    this.era = 'past';
    this._loading = null;
  }

  /** WebGL2 yoksa (ya da test ortamındaysa) efektler hiç kurulmaz. */
  get supported() {
    const r = this.renderer;
    return !!(r && r.capabilities && r.capabilities.isWebGL2 && typeof r.getContext === 'function');
  }

  async _load() {
    if (this._loading) return this._loading;
    this._loading = (async () => {
      const base = '../../vendor/three-addons/postprocessing/';
      const [EC, RP, SP, OP, UB, GT] = await Promise.all([
        import(base + 'EffectComposer.js'), import(base + 'RenderPass.js'), import(base + 'ShaderPass.js'),
        import(base + 'OutputPass.js'), import(base + 'UnrealBloomPass.js'), import(base + 'GTAOPass.js'),
      ]);
      const r = this.renderer;
      const size = r.getSize(new THREE.Vector2());
      const pr = r.getPixelRatio();
      const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EC.EffectComposer(r, rt);
      this.renderPass = new RP.RenderPass(this.scene, this.camera);
      this.gtao = new GT.GTAOPass(this.scene, this.camera, size.x, size.y);
      this.gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.6, thickness: 1.5, scale: 1.15, samples: 12, distanceFallOff: 1.0 });
      this.gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      this.gtao.blendIntensity = 0.85;
      this.bloom = new UB.UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.45, 0.4, 0.85);
      this.output = new OP.OutputPass();
      this.film = new SP.ShaderPass(FilmShader);
      this.composer.addPass(this.renderPass);
      this.composer.addPass(this.gtao);
      this.composer.addPass(this.bloom);
      this.composer.addPass(this.output);
      this.composer.addPass(this.film);
      this.setEra(this.era);
      this.ready = true;
      this._applyMode();
    })().catch((e) => { console.warn('Ekran efektleri kurulamadı, düz çizime dönülüyor:', e); this.mode = 'off'; this.failed = true; });
    return this._loading;
  }

  setMode(quality) {
    const m = quality === 'ultra' ? 'ultra' : quality === 'dusuk' ? 'off' : 'yuksek';
    this.mode = this.supported && !this.failed ? m : 'off';
    if (this.mode !== 'off' && !this.ready) this._load();
    this._applyMode();
  }

  _applyMode() {
    const on = this.active;
    if (globalThis.document) document.body.classList.toggle('fx-on', on);
    if (!this.ready) return;
    this.gtao.enabled = this.mode === 'ultra';
  }

  get active() { return this.ready && this.mode !== 'off'; }

  setSize(w, h) {
    if (!this.ready) return;
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.bloom.setSize(w / 2, h / 2);
  }

  setEra(era) {
    this.era = era;
    if (!this.film) return;
    const L = ERA_LOOK[era] || ERA_LOOK.past;
    const u = this.film.uniforms;
    u.uTint.value.set(...L.tint); u.uLift.value.set(...L.lift); u.uSat.value = L.sat; u.uLines.value = L.lines;
    u.uHazeColor.value.set(...L.haze);
  }

  /** Korku anı: kısa renk kayması ve bükülme. amount 0..1 */
  kick(amount = 1) {
    this.kickAmt = Math.max(this.kickAmt, Math.min(1, amount) * (this.reduceFlash ? 0.35 : 1));
    this.kickT = 0.9;
  }

  /** fear: 0..1 (Nöbetçi'ye yakınlık); haze: 0..1 (fenerin havada görünen pusu) */
  setAtmosphere(fear, haze) { this.fear = fear; this.haze = haze; }

  render(dt, elapsed) {
    if (!this.active) { this.renderer.render(this.scene, this.camera); return; }
    if (this.kickT > 0) { this.kickT = Math.max(0, this.kickT - dt); if (this.kickT === 0) this.kickAmt = 0; }
    const k = this.kickAmt * (this.kickT / 0.9);
    const u = this.film.uniforms;
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    u.uRes.value.copy(s);
    u.uTime.value = elapsed;
    u.uAberration.value = 0.0009 + this.fear * 0.0035 + k * 0.012;
    u.uWarp.value = k * 0.6 + this.fear * 0.04;
    u.uGrain.value = 0.055 + this.fear * 0.04 + k * 0.06;
    u.uHaze.value = this.haze;
    this.bloom.strength = 0.45 + k * 0.6;
    this.composer.render(dt);
  }
}
