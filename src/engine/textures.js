// ============================================================================
// src/engine/textures.js — Prosedürel gerçekçi dokular (canvas tabanlı)
// Hiçbir harici görsel dosyası yok; her doku tarayıcıda üretilir.
// Her üretici { map, bumpMap } döndürür (THREE.CanvasTexture).
// ============================================================================
import * as THREE from 'three';

const cache = new Map();

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

// Basit tohumlanabilir rastgele (aynı doku her yüklemede aynı çıksın)
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function toTexture(canvas, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Gri tonlamalı yükseklik haritasından kaba bir bump üret
function heightToBump(srcCanvas) {
  const c = makeCanvas(srcCanvas.width);
  const ctx = c.getContext('2d');
  ctx.drawImage(srcCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = d[i + 1] = d[i + 2] = l;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function noise(ctx, size, amount, alpha, rand) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  if (alpha) { /* reserved */ }
}

function blotches(ctx, size, count, color, rMin, rMax, rand, alphaMax = 0.35) {
  for (let i = 0; i < count; i++) {
    const x = rand() * size, y = rand() * size;
    const r = rMin + rand() * (rMax - rMin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color.replace('A)', (alphaMax * (0.4 + rand() * 0.6)).toFixed(3) + ')'));
    g.addColorStop(1, color.replace('A)', '0)'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function cracks(ctx, size, count, color, rand, width = 1.2) {
  ctx.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    let x = rand() * size, y = rand() * size;
    let a = rand() * Math.PI * 2;
    ctx.lineWidth = width * (0.5 + rand());
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 8 + Math.floor(rand() * 18);
    for (let s = 0; s < steps; s++) {
      a += (rand() - 0.5) * 1.1;
      x += Math.cos(a) * (4 + rand() * 10);
      y += Math.sin(a) * (4 + rand() * 10);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function cached(key, fn) {
  if (!cache.has(key)) {
    const res = fn();
    // Claude Duet (22.12): yüzey dokularına kimlik ver; Yüksek kalitede normal ve pürüzlülük haritası üretilir
    if (res && res.map && res.map.isTexture && surfaceProfile(key)) {
      res.map.userData.surf = key;
      surfSrc.set(key, res.map.image);
    }
    cache.set(key, res);
  }
  return cache.get(key);
}

// ===========================================================================
// Claude Duet (22.12): Gerçekçi yüzeyler — normal ve pürüzlülük haritaları
// Her yüzey dokusundan (beton, karo, tavan, metal, ahşap, kumaş, Nöbetçi'nin derisi)
// ışığa gerçekten tepki veren iki harita üretilir:
//  - normal haritası: çatlaklar, derzler, sıva oyukları içeri göçer; üstüne ince
//    gözenek gürültüsü eklenir (fener yaklaşınca yüzeyin dokusu görünür)
//  - pürüzlülük haritası: cilalı karo ve ıslak lekeler parlar, derz ve pas mat kalır
// Düşük kalitede eski "bump" yöntemi aynen kalır. Haritalar bir kez üretilip saklanır.
// ===========================================================================
const surfSrc = new Map();
const surfCache = new Map();

// k: normal gücü; micro: ince gözenek; rough(r,g,b,l, past) → 0..1 mutlak pürüzlülük
const PROFILES = [
  ['concrete-past',   { k: 7.0, hp: 0.5, micro: 0.05, ms: 40, rough: (r, g, b, l) => 0.9 - (1 - l) * 0.1 }],
  ['concrete-future', { k: 10.0, hp: 0.45, micro: 0.08, ms: 32, rough: (r, g, b, l) => (g > r + 0.015 ? 0.62 : 0.93) - (l < 0.1 ? 0.12 : 0) }],
  ['floor-past',      { k: 7.0, hp: 0.85, micro: 0.012, ms: 24, rough: (r, g, b, l) => l < 0.34 ? 0.95 : 0.32 + (0.7 - l) * 0.35 }],
  ['floor-future',    { k: 8.0, hp: 0.85, micro: 0.025, ms: 24, rough: (r, g, b, l) => l < 0.14 ? 0.95 : 0.28 + l * 0.7 }],
  ['ceil-',           { k: 4.0, micro: 0.05, ms: 48, rough: () => 0.97 }],
  ['metal-',          { k: 4.5, micro: 0.02, ms: 48, rough: (r, g, b, l) => Math.min(1, 0.32 + Math.max(0, r - b) * 3.2) }],
  ['wood-',           { k: 5.0, micro: 0.04, ms: 80, rough: (r, g, b, l) => 0.55 + (1 - l) * 0.25 }],
  ['fabric-',         { k: 3.5, micro: 0.10, ms: 128, rough: () => 0.98 }],
  ['pad-',            { k: 6.0, hp: 0.9, micro: 0.03, ms: 96, rough: (r, g, b, l) => 0.62 + (1 - l) * 0.3 }],
  ['creature-skin',   { k: 4.0, micro: 0.05, ms: 48, rough: (r, g, b, l) => 0.35 + (1 - l) * 0.3 }],
  ['patient-gown',    { k: 3.0, micro: 0.08, ms: 128, rough: () => 0.95 }],
];
function surfaceProfile(key) {
  for (const [p, prof] of PROFILES) if (key === p || (p.endsWith('-') && key.startsWith(p))) return prof;
  return null;
}

// Sarmal (döşenebilir) değer gürültüsü
function tileNoise(S, period, seed) {
  const rand = rng(seed);
  const g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = rand();
  const out = new Float32Array(S * S);
  const sc = period / S;
  for (let y = 0; y < S; y++) {
    const fy = y * sc, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
    const r0 = (y0 % period) * period, r1 = ((y0 + 1) % period) * period;
    for (let x = 0; x < S; x++) {
      const fx = x * sc, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
      const c0 = x0 % period, c1 = (x0 + 1) % period;
      const a = g[r0 + c0] + (g[r0 + c1] - g[r0 + c0]) * sx;
      const b = g[r1 + c0] + (g[r1 + c1] - g[r1 + c0]) * sx;
      out[y * S + x] = a + (b - a) * sy;
    }
  }
  return out;
}

// Sarmal kutu bulanıklığı (iki geçiş, ayrık)
function boxBlurWrap(src, S, r) {
  const tmp = new Float32Array(S * S), out = new Float32Array(S * S), n = 2 * r + 1;
  for (let y = 0; y < S; y++) {
    let acc = 0; const row = y * S;
    for (let k = -r; k <= r; k++) acc += src[row + ((k + S) % S)];
    for (let x = 0; x < S; x++) {
      tmp[row + x] = acc / n;
      acc += src[row + ((x + r + 1) % S)] - src[row + ((x - r + S) % S)];
    }
  }
  for (let x = 0; x < S; x++) {
    let acc = 0;
    for (let k = -r; k <= r; k++) acc += tmp[((k + S) % S) * S + x];
    for (let y = 0; y < S; y++) {
      out[y * S + x] = acc / n;
      acc += tmp[((y + r + 1) % S) * S + x] - tmp[((y - r + S) % S) * S + x];
    }
  }
  return out;
}

/** Yüzeyin normal ve pürüzlülük haritaları (önbellekli). S: normal haritası çözünürlüğü */
export function surfaceMaps(key, S = 512) {
  const ck = key + '@' + S;
  if (surfCache.has(ck)) return surfCache.get(ck);
  try { return buildSurfaceMaps(key, S, ck); } catch (e) { surfCache.set(ck, null); return null; }
}
function buildSurfaceMaps(key, S, ck) {
  const src = surfSrc.get(key), prof = surfaceProfile(key);
  if (!src || !prof) return null;
  const W = src.width, H = src.height;
  const sctx = src.getContext('2d');
  const sd = sctx.getImageData(0, 0, W, H).data;
  // 1) parlaklık → yükseklik (kare S×S'e çift doğrusal örnekleme)
  const lum = new Float32Array(W * H);
  for (let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = (0.299 * sd[j] + 0.587 * sd[j + 1] + 0.114 * sd[j + 2]) / 255;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    const fy = (y + 0.5) * H / S - 0.5, y0 = Math.floor(fy), ty = fy - y0;
    const ya = ((y0 % H) + H) % H, yb = (ya + 1) % H;
    for (let x = 0; x < S; x++) {
      const fx = (x + 0.5) * W / S - 0.5, x0 = Math.floor(fx), tx = fx - x0;
      const xa = ((x0 % W) + W) % W, xb = (xa + 1) % W;
      const a = lum[ya * W + xa] + (lum[ya * W + xb] - lum[ya * W + xa]) * tx;
      const b = lum[yb * W + xa] + (lum[yb * W + xb] - lum[yb * W + xa]) * tx;
      h[y * S + x] = a + (b - a) * ty;
    }
  }
  // 2) piksel gürültüsünü süz (portakal kabuğu görünmesin), büyük lekeleri kısmen düzleştir
  const fine = boxBlurWrap(h, S, Math.max(1, Math.round(S / 400)));
  h.set(fine);
  const low = boxBlurWrap(h, S, Math.max(4, Math.round(S / 40)));
  const hp = prof.hp ?? 0.8;
  const seed = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const n1 = tileNoise(S, Math.max(4, Math.round(prof.ms * S / 512)), seed);
  const n2 = tileNoise(S, Math.max(8, Math.round(prof.ms * 2 * S / 512)), seed + 1);
  const n3 = tileNoise(S, Math.max(16, Math.round(prof.ms * 4 * S / 512)), seed + 2);
  for (let i = 0; i < h.length; i++) {
    h[i] = (h[i] - low[i] * hp) + prof.micro * (n1[i] * 0.6 + n2[i] * 0.3 + n3[i] * 0.1);
  }
  // 3) Sobel → normal (OpenGL düzeni: yeşil yukarı)
  const nc = makeCanvas(S), nctx = nc.getContext('2d');
  const img = nctx.createImageData(S, S), d = img.data;
  const k = prof.k * S / 512;
  const at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * k * 0.25, ny = dy * k * 0.25, nz = 1;
    const inv = 1 / Math.hypot(nx, ny, nz);
    const o = (y * S + x) * 4;
    d[o] = (nx * inv * 0.5 + 0.5) * 255; d[o + 1] = (ny * inv * 0.5 + 0.5) * 255; d[o + 2] = (nz * inv * 0.5 + 0.5) * 255; d[o + 3] = 255;
  }
  nctx.putImageData(img, 0, 0);
  // 4) pürüzlülük (kaynak çözünürlükte)
  const rc = makeCanvas(W); rc.height = H;
  const rctx = rc.getContext('2d'), rimg = rctx.createImageData(W, H), rd = rimg.data;
  for (let i = 0, j = 0; i < lum.length; i++, j += 4) {
    let v = prof.rough(sd[j] / 255, sd[j + 1] / 255, sd[j + 2] / 255, lum[i]);
    v = Math.max(0.08, Math.min(1, v + (n2[Math.min(n2.length - 1, Math.floor(i * (S * S) / lum.length))] - 0.5) * 0.12));
    rd[j] = rd[j + 1] = rd[j + 2] = v * 255; rd[j + 3] = 255;
  }
  rctx.putImageData(rimg, 0, 0);
  const normalMap = toTexture(nc, 1, false);
  const roughnessMap = toTexture(rc, 1, false);
  const res = { normalMap, roughnessMap };
  surfCache.set(ck, res);
  return res;
}

// ---------------------------------------------------------------------------
// Lekeli beton (duvar) — era: 'past' | 'future'
// ---------------------------------------------------------------------------
export function concreteTexture(era = 'past') {
  return cached('concrete-' + era, () => {
    const size = 512, rand = rng(era === 'past' ? 1986 : 2026);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    if (era === 'past') {
      ctx.fillStyle = '#8d8a7c'; ctx.fillRect(0, 0, size, size);
      // alt yarıda soluk yeşil hastane boyası bandı
      ctx.fillStyle = '#6f7d6a'; ctx.fillRect(0, size * 0.55, size, size * 0.45);
      ctx.fillStyle = 'rgba(40,40,35,0.35)'; ctx.fillRect(0, size * 0.545, size, 4);
      blotches(ctx, size, 40, 'rgba(60,55,40,A)', 20, 90, rand, 0.25);
      blotches(ctx, size, 18, 'rgba(120,100,40,A)', 10, 50, rand, 0.22); // rutubet sarısı
      cracks(ctx, size, 6, 'rgba(30,28,25,0.45)', rand, 1);
      // boya dökülmeleri
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = 'rgba(95,92,82,' + (0.4 + rand() * 0.4) + ')';
        const x = rand() * size, y = size * 0.55 + rand() * size * 0.45;
        ctx.beginPath(); ctx.ellipse(x, y, 6 + rand() * 22, 4 + rand() * 14, rand() * 3, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#4a4742'; ctx.fillRect(0, 0, size, size);
      blotches(ctx, size, 60, 'rgba(15,15,12,A)', 20, 120, rand, 0.45);
      blotches(ctx, size, 25, 'rgba(70,80,40,A)', 12, 60, rand, 0.3); // yosun
      blotches(ctx, size, 14, 'rgba(90,30,20,A)', 8, 40, rand, 0.35); // pas akıntısı
      cracks(ctx, size, 22, 'rgba(5,5,5,0.7)', rand, 1.6);
      // sıva dökülmüş bölgeler
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = 'rgba(28,26,24,' + (0.5 + rand() * 0.4) + ')';
        const x = rand() * size, y = rand() * size;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2, r = 14 + rand() * 30;
          ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill();
      }
    }
    noise(ctx, size, 26, 0, rand);
    return { map: toTexture(c, 1), bumpMap: toTexture(heightToBump(c), 1, false) };
  });
}

// ---------------------------------------------------------------------------
// Hastane yer karosu
// ---------------------------------------------------------------------------
export function floorTileTexture(era = 'past') {
  return cached('floor-' + era, () => {
    const size = 512, rand = rng(era === 'past' ? 77 : 78);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    const tiles = 4, ts = size / tiles;
    for (let i = 0; i < tiles; i++) for (let j = 0; j < tiles; j++) {
      const base = era === 'past' ? [170, 168, 150] : [80, 78, 70];
      const v = (rand() - 0.5) * 22;
      ctx.fillStyle = 'rgb(' + base.map((b) => Math.round(b + v)).join(',') + ')';
      ctx.fillRect(i * ts, j * ts, ts, ts);
      // karo içi benekler
      for (let k = 0; k < 60; k++) {
        ctx.fillStyle = 'rgba(' + (rand() > 0.5 ? '255,255,255,' : '0,0,0,') + (rand() * 0.12) + ')';
        ctx.fillRect(i * ts + rand() * ts, j * ts + rand() * ts, 2, 2);
      }
      if (era === 'future' && rand() < 0.35) {
        // kırık / eksik karo
        ctx.fillStyle = 'rgba(20,18,16,0.85)';
        ctx.beginPath();
        const x = i * ts + rand() * ts * 0.5, y = j * ts + rand() * ts * 0.5;
        ctx.moveTo(x, y); ctx.lineTo(x + ts * 0.5, y + ts * 0.1); ctx.lineTo(x + ts * 0.4, y + ts * 0.6); ctx.lineTo(x + ts * 0.05, y + ts * 0.45);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.strokeStyle = era === 'past' ? 'rgba(60,58,50,0.8)' : 'rgba(10,10,8,0.9)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= tiles; i++) {
      ctx.beginPath(); ctx.moveTo(i * ts, 0); ctx.lineTo(i * ts, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * ts); ctx.lineTo(size, i * ts); ctx.stroke();
    }
    blotches(ctx, size, era === 'past' ? 18 : 40, 'rgba(30,25,18,A)', 20, 80, rand, 0.3);
    if (era === 'future') blotches(ctx, size, 12, 'rgba(60,70,30,A)', 20, 70, rand, 0.3);
    noise(ctx, size, 20, 0, rand);
    return { map: toTexture(c, 1), bumpMap: toTexture(heightToBump(c), 1, false) };
  });
}

// ---------------------------------------------------------------------------
// Tavan (akustik panel / beton)
// ---------------------------------------------------------------------------
export function ceilingTexture(era = 'past') {
  return cached('ceil-' + era, () => {
    const size = 512, rand = rng(era === 'past' ? 5 : 6);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.fillStyle = era === 'past' ? '#9a978c' : '#3a3834';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * 128); ctx.lineTo(size, i * 128); ctx.stroke();
    }
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = 'rgba(0,0,0,' + rand() * 0.18 + ')';
      ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
    }
    blotches(ctx, size, era === 'past' ? 14 : 30, 'rgba(90,70,30,A)', 20, 70, rand, 0.35);
    if (era === 'future') blotches(ctx, size, 20, 'rgba(0,0,0,A)', 30, 90, rand, 0.4);
    return { map: toTexture(c, 1), bumpMap: toTexture(heightToBump(c), 1, false) };
  });
}

// ---------------------------------------------------------------------------
// Paslı metal
// ---------------------------------------------------------------------------
export function rustedMetalTexture(era = 'past') {
  return cached('metal-' + era, () => {
    const size = 512, rand = rng(era === 'past' ? 11 : 12);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.fillStyle = era === 'past' ? '#6d7274' : '#4b4640';
    ctx.fillRect(0, 0, size, size);
    // fırçalanmış metal çizgileri
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = 'rgba(' + (rand() > 0.5 ? '255,255,255,' : '0,0,0,') + rand() * 0.08 + ')';
      const y = rand() * size;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y + (rand() - 0.5) * 3); ctx.stroke();
    }
    blotches(ctx, size, era === 'past' ? 25 : 70, 'rgba(120,55,20,A)', 6, 45, rand, 0.55);
    blotches(ctx, size, era === 'past' ? 10 : 35, 'rgba(60,25,10,A)', 4, 25, rand, 0.6);
    // pas akıntıları
    for (let i = 0; i < (era === 'past' ? 8 : 22); i++) {
      const x = rand() * size, y = rand() * size * 0.6, len = 30 + rand() * 140;
      const g = ctx.createLinearGradient(x, y, x, y + len);
      g.addColorStop(0, 'rgba(110,50,18,0.55)'); g.addColorStop(1, 'rgba(110,50,18,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 2 + rand() * 5, len);
    }
    noise(ctx, size, 18, 0, rand);
    return { map: toTexture(c, 1), bumpMap: toTexture(heightToBump(c), 1, false) };
  });
}

// ---------------------------------------------------------------------------
// Çizik ahşap (masa, dolap, kapı)
// ---------------------------------------------------------------------------
export function woodTexture(era = 'past') {
  return cached('wood-' + era, () => {
    const size = 512, rand = rng(era === 'past' ? 21 : 22);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.fillStyle = era === 'past' ? '#6b4a2c' : '#3b2c20';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 160; i++) {
      const y = rand() * size;
      ctx.strokeStyle = 'rgba(' + (rand() > 0.5 ? '40,22,10,' : '140,100,60,') + (0.1 + rand() * 0.25) + ')';
      ctx.lineWidth = 0.6 + rand() * 2.2;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 3 + (rand() - 0.5) * 2);
      ctx.stroke();
    }
    // çizikler
    for (let i = 0; i < (era === 'past' ? 25 : 60); i++) {
      ctx.strokeStyle = 'rgba(220,200,170,' + (0.08 + rand() * 0.2) + ')';
      ctx.lineWidth = 0.8;
      const x = rand() * size, y = rand() * size;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 80, y + (rand() - 0.5) * 30); ctx.stroke();
    }
    if (era === 'future') blotches(ctx, size, 30, 'rgba(10,8,6,A)', 10, 60, rand, 0.5);
    noise(ctx, size, 14, 0, rand);
    return { map: toTexture(c, 1), bumpMap: toTexture(heightToBump(c), 1, false) };
  });
}

// ---------------------------------------------------------------------------
// Kumaş / yatak örtüsü
// ---------------------------------------------------------------------------
// Kapitone hücre duvarı (Bölüm 4, 22.12 kontrolü): elmas desenli dikişler, düğme çukurları,
// her yastık ortası kabarık. 1986 kirli kırık beyaz vinil; 2026 sararmış, yırtık, küflü, lekeli.
// Doku bir karesi ~0,9 m'yi kaplar.
export function paddedWallTexture(era = 'past') {
  return cached('pad-' + era, () => {
    const size = 512, rand = rng(era === 'past' ? 71 : 72), past = era === 'past';
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.fillStyle = past ? '#b9b29c' : '#6e6450';
    ctx.fillRect(0, 0, size, size);
    const n = 4, cw = size / n; // 4x4 elmas
    // yastıklar: dikiş kesişimleri arasındaki elmasların ortası (yarım ızgarada tek eşlikli noktalar)
    for (let j = -1; j <= n * 2 + 1; j++) for (let i = -1; i <= n * 2 + 1; i++) {
      if (((i + j) % 2 + 2) % 2 !== 1) continue;
      const cx = i * cw / 2, cy = j * cw / 2, r = cw / 2;
      const g = ctx.createRadialGradient(cx - r * 0.15, cy - r * 0.2, r * 0.05, cx, cy, r * 1.05);
      g.addColorStop(0, past ? 'rgba(238,232,212,0.95)' : 'rgba(150,138,110,0.9)');
      g.addColorStop(0.6, past ? 'rgba(192,184,162,0.55)' : 'rgba(110,98,78,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath();
      ctx.fill();
    }
    // dikiş çizgileri (köşegenler)
    ctx.strokeStyle = past ? 'rgba(70,62,48,0.55)' : 'rgba(30,24,16,0.7)';
    ctx.lineWidth = 3;
    for (let k = -size; k <= size * 2; k += cw) {
      ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + size, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k - size, size); ctx.stroke();
    }
    // düğme çukurları (dikiş kesişimleri)
    for (let j = 0; j <= n * 2; j++) for (let i = 0; i <= n * 2; i++) {
      if ((i + j) % 2) continue;
      const x = i * cw / 2, y = j * cw / 2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 11);
      g.addColorStop(0, past ? 'rgba(40,34,26,0.9)' : 'rgba(14,10,6,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 12, y - 12, 24, 24);
    }
    if (past) {
      blotches(ctx, size, 14, 'rgba(120,100,60,A)', 20, 70, rand, 0.18);   // el ve ter lekeleri
    } else {
      blotches(ctx, size, 24, 'rgba(60,70,30,A)', 20, 90, rand, 0.4);      // küf
      blotches(ctx, size, 10, 'rgba(70,14,8,A)', 10, 50, rand, 0.45);      // kurumuş kan
      // yırtıklar: içinden sarı dolgu görünen açık yarıklar
      for (let t = 0; t < 5; t++) {
        const x = rand() * size, y = rand() * size, L = 30 + rand() * 60, a = rand() * Math.PI;
        ctx.strokeStyle = 'rgba(200,180,120,0.85)'; ctx.lineWidth = 6 + rand() * 6;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke();
        ctx.strokeStyle = 'rgba(20,14,8,0.8)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke();
      }
      // tırnak izleri
      ctx.strokeStyle = 'rgba(25,18,10,0.6)'; ctx.lineWidth = 2;
      for (let t = 0; t < 3; t++) {
        const x = rand() * size, y = rand() * size * 0.6;
        for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(x + f * 9, y); ctx.lineTo(x + f * 9 + 6, y + 70 + rand() * 40); ctx.stroke(); }
      }
    }
    noise(ctx, size, past ? 10 : 18, 0, rand);
    return { map: toTexture(c, 1), bumpMap: toTexture(heightToBump(c), 1, false) };
  });
}

export function fabricTexture(era = 'past') {
  return cached('fabric-' + era, () => {
    const size = 256, rand = rng(33);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.fillStyle = era === 'past' ? '#c9c6b8' : '#5a564c';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < size; i += 3) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
    if (era === 'past') { // soluk mavi çizgiler
      ctx.fillStyle = 'rgba(90,110,140,0.35)';
      for (let i = 0; i < size; i += 32) ctx.fillRect(i, 0, 6, size);
    } else {
      blotches(ctx, size, 20, 'rgba(60,10,8,A)', 10, 50, rand, 0.5);
      blotches(ctx, size, 15, 'rgba(10,10,8,A)', 10, 40, rand, 0.5);
    }
    noise(ctx, size, 16, 0, rand);
    return { map: toTexture(c, 1), bumpMap: toTexture(heightToBump(c), 1, false) };
  });
}

// ---------------------------------------------------------------------------
// Şeffaf çıkartmalar (decal): kan, küf, yazı
// ---------------------------------------------------------------------------
export function bloodDecalTexture(seed = 1) {
  return cached('blood-' + seed, () => {
    const size = 256, rand = rng(seed * 97 + 3);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2, cy = size / 2;
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2, d = rand() * size * 0.22;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, r = 6 + rand() * 26;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(70,4,4,0.85)'); g.addColorStop(0.7, 'rgba(50,3,3,0.6)'); g.addColorStop(1, 'rgba(40,2,2,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // sıçrama damlaları
    for (let i = 0; i < 40; i++) {
      const a = rand() * Math.PI * 2, d = size * 0.2 + rand() * size * 0.28;
      ctx.fillStyle = 'rgba(60,3,3,' + (0.3 + rand() * 0.5) + ')';
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + rand() * 4, 1 + rand() * 6, a, 0, Math.PI * 2); ctx.fill();
    }
    // akıntılar
    for (let i = 0; i < 5; i++) {
      const x = cx + (rand() - 0.5) * 60, y = cy + rand() * 20, len = 30 + rand() * 70;
      const g = ctx.createLinearGradient(x, y, x, y + len);
      g.addColorStop(0, 'rgba(60,3,3,0.7)'); g.addColorStop(1, 'rgba(60,3,3,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 2 + rand() * 3, len);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

export function moldDecalTexture(seed = 2) {
  return cached('mold-' + seed, () => {
    const size = 256, rand = rng(seed * 53 + 9);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    const cx = size / 2, cy = size / 2;
    for (let i = 0; i < 60; i++) {
      const a = rand() * Math.PI * 2, d = rand() * size * 0.36;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, r = 4 + rand() * 22;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const col = rand() > 0.5 ? '30,40,18' : '12,12,10';
      g.addColorStop(0, 'rgba(' + col + ',0.7)'); g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// Kanla / boyayla yazılmış yazı (duvar ipuçları)
export function writingDecalTexture(text, opts = {}) {
  const key = 'write-' + text + JSON.stringify(opts);
  return cached(key, () => {
    const w = opts.width || 512, h = opts.height || 256, rand = rng(text.length * 31 + 7);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    const color = opts.color || 'rgba(90,6,6,0.92)';
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.font = 'bold ' + (opts.fontSize || 110) + 'px "Courier New", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = String(text).split('\n');
    lines.forEach((ln, i) => {
      const y = h / 2 + (i - (lines.length - 1) / 2) * (opts.fontSize || 110) * 1.05;
      // el yazısı titremesi: birkaç kez hafif kaydırarak çiz
      for (let k = 0; k < 3; k++) ctx.fillText(ln, w / 2 + (rand() - 0.5) * 4, y + (rand() - 0.5) * 4);
    });
    // akıntılar
    for (let i = 0; i < 12; i++) {
      const x = rand() * w, y = h * 0.45 + rand() * h * 0.2, len = 10 + rand() * 60;
      const g = ctx.createLinearGradient(x, y, x, y + len);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(60,3,3,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 1.5 + rand() * 3, len);
    }
    // eskimişlik: rastgele silinmeler
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < (opts.wear ?? 60); i++) {
      ctx.fillStyle = 'rgba(0,0,0,' + rand() * 0.6 + ')';
      ctx.beginPath(); ctx.arc(rand() * w, rand() * h, 1 + rand() * 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// Tabela / etiket (kapı numaraları, uyarı levhaları)
export function signTexture(text, opts = {}) {
  const key = 'sign-' + text + JSON.stringify(opts);
  return cached(key, () => {
    const w = opts.width || 512, h = opts.height || 160;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = opts.bg || '#d8d2c0'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = opts.border || '#2a2a28'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = opts.fg || '#1b1b1a';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = String(text).split('\n');
    // Uzun tabela yazısı kenarlardan taşmasın: en uzun satır sığana kadar yazıyı küçült (22.12 kontrolü)
    let fs = opts.fontSize || 64;
    const fontOf = (n) => 'bold ' + n + 'px "Arial Narrow", Arial, sans-serif';
    ctx.font = fontOf(fs);
    const widest = () => Math.max(...lines.map((ln) => ctx.measureText(ln).width));
    while (fs > 12 && widest() > w - 44) { fs -= 2; ctx.font = fontOf(fs); }
    lines.forEach((ln, i) => ctx.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.1));
    // kir
    const rand = rng(text.length + 5);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = 'rgba(40,30,20,' + rand() * 0.18 + ')';
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// Kağıt belge dokusu (masadaki notlar)
export function paperTexture(lines, opts = {}) {
  const key = 'paper-' + lines.join('|') + JSON.stringify(opts);
  return cached(key, () => {
    const w = 512, h = 680, rand = rng(lines.length * 13 + 1);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = opts.bg || '#d9d1b8'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { ctx.fillStyle = 'rgba(80,60,30,' + rand() * 0.08 + ')'; ctx.fillRect(rand() * w, rand() * h, 2, 2); }
    // satır çizgileri
    ctx.strokeStyle = 'rgba(80,100,140,0.25)';
    for (let y = 120; y < h - 40; y += 44) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(w - 40, y); ctx.stroke(); }
    ctx.fillStyle = opts.fg || '#1d2233';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    lines.forEach((ln, i) => {
      const size = ln.startsWith('#') ? 40 : 30;
      ctx.font = (ln.startsWith('#') ? 'bold ' : '') + size + 'px "Courier New", monospace';
      ctx.fillText(ln.replace(/^#/, ''), 48, 80 + i * 44);
    });
    if (opts.stamp) {
      ctx.save(); ctx.translate(w * 0.68, h * 0.82); ctx.rotate(-0.25);
      ctx.strokeStyle = 'rgba(150,20,20,0.7)'; ctx.lineWidth = 5; ctx.strokeRect(-110, -34, 220, 68);
      ctx.fillStyle = 'rgba(150,20,20,0.75)'; ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center'; ctx.fillText(opts.stamp, 0, 12);
      ctx.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// Jumpscare için varlık yüzü (prosedürel, korkunç siluet)
export function entityFaceTexture() {
  return cached('entity-face', () => {
    const size = 512, rand = rng(666);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size);
    // kafa
    const g = ctx.createRadialGradient(256, 250, 40, 256, 270, 230);
    g.addColorStop(0, '#8d8478'); g.addColorStop(0.6, '#4a443c'); g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(256, 260, 170, 220, 0, 0, Math.PI * 2); ctx.fill();
    // deri lekeleri
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = 'rgba(' + (rand() > 0.6 ? '60,10,10,' : '0,0,0,') + rand() * 0.35 + ')';
      ctx.beginPath(); ctx.arc(120 + rand() * 270, 80 + rand() * 380, 1 + rand() * 6, 0, Math.PI * 2); ctx.fill();
    }
    // göz çukurları
    for (const ex of [185, 327]) {
      const eg = ctx.createRadialGradient(ex, 220, 4, ex, 220, 58);
      eg.addColorStop(0, '#000'); eg.addColorStop(0.8, '#050202'); eg.addColorStop(1, 'rgba(20,10,8,0)');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(ex, 220, 55, 48, 0, 0, Math.PI * 2); ctx.fill();
      // küçük parlayan göz bebeği
      ctx.fillStyle = 'rgba(230,230,210,0.85)'; ctx.beginPath(); ctx.arc(ex + 3, 222, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex + 3, 222, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    // burun
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.beginPath(); ctx.ellipse(245, 310, 8, 14, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(270, 310, 8, 14, -0.2, 0, Math.PI * 2); ctx.fill();
    // çığlık atan ağız
    ctx.fillStyle = '#050000';
    ctx.beginPath(); ctx.ellipse(256, 395, 62, 78, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,90,70,0.9)';
    for (let i = 0; i < 9; i++) { const x = 205 + i * 13; ctx.beginPath(); ctx.moveTo(x, 330); ctx.lineTo(x + 6, 352 + rand() * 8); ctx.lineTo(x + 12, 330); ctx.fill(); }
    for (let i = 0; i < 8; i++) { const x = 210 + i * 13; ctx.beginPath(); ctx.moveTo(x, 460); ctx.lineTo(x + 6, 436 - rand() * 8); ctx.lineTo(x + 12, 460); ctx.fill(); }
    // çatlaklar
    ctx.strokeStyle = 'rgba(20,5,5,0.7)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 30; i++) {
      let x = 140 + rand() * 230, y = 90 + rand() * 350;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rand() - 0.5) * 20; y += (rand() - 0.5) * 20; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// ---------------------------------------------------------------------------
// Goji (21.12): Nöbetçi ve dekor için ek prosedürel dokular
// ---------------------------------------------------------------------------

// Nöbetçi'nin derisi: soluk, gri-sarı, damarlı ve lekeli
export function creatureSkinTexture() {
  return cached('creature-skin', () => {
    const size = 512, rand = rng(9091);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.fillStyle = '#9a8f82'; ctx.fillRect(0, 0, size, size);
    noise(ctx, size, 26, false, rand);
    blotches(ctx, size, 40, 'rgba(90,70,60,A)', 20, 90, rand, 0.3);
    blotches(ctx, size, 18, 'rgba(70,20,18,A)', 8, 40, rand, 0.35);
    ctx.strokeStyle = 'rgba(50,55,80,0.28)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 46; i++) {
      let x = rand() * size, y = rand() * size;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += (rand() - 0.5) * 40; y += 8 + rand() * 22; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(30,22,18,0.25)'; ctx.lineWidth = 0.8;
    for (let i = 0; i < 120; i++) {
      const x = rand() * size, y = rand() * size;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 30, y + (rand() - 0.5) * 8); ctx.stroke();
    }
    const t = toTexture(c);
    return { map: t, bumpMap: toTexture(heightToBump(c), 1, false) };
  });
}

// Eski hasta önlüğü: soluk hastane yeşili-gri, kirli, kan lekeli; alt kenarı yırtık (alpha)
export function patientGownTexture() {
  return cached('patient-gown', () => {
    const size = 512, rand = rng(4242);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.fillStyle = '#a9ad9c'; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(60,65,55,0.12)'; ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 4) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke(); }
    ctx.fillStyle = 'rgba(90,110,120,0.10)';
    for (let y = 0; y < size; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < size; x += 32) ctx.fillRect(x, y, 16, 16);
    noise(ctx, size, 18, false, rand);
    blotches(ctx, size, 30, 'rgba(70,60,40,A)', 20, 80, rand, 0.35);
    blotches(ctx, size, 14, 'rgba(80,15,10,A)', 10, 55, rand, 0.5);
    for (let i = 0; i < 9; i++) {
      const x = rand() * size, y0 = rand() * size * 0.5, len = 60 + rand() * 160;
      const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
      g.addColorStop(0, 'rgba(70,10,8,0.55)'); g.addColorStop(1, 'rgba(70,10,8,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y0, 3 + rand() * 9, len);
    }
    const map = toTexture(c);
    const bump = toTexture(heightToBump(c), 1, false);
    const a = makeCanvas(size), actx = a.getContext('2d');
    actx.fillStyle = '#fff'; actx.fillRect(0, 0, size, size);
    actx.fillStyle = '#000';
    actx.beginPath(); actx.moveTo(0, size);
    let y = size - 20;
    for (let x = 0; x <= size; x += 8) { y = size - 10 - rand() * 70 - (rand() < 0.12 ? 60 : 0); actx.lineTo(x, y); }
    actx.lineTo(size, size); actx.closePath(); actx.fill();
    for (let i = 0; i < 6; i++) { actx.beginPath(); actx.ellipse(rand() * size, size * 0.3 + rand() * size * 0.5, 4 + rand() * 10, 8 + rand() * 18, rand(), 0, Math.PI * 2); actx.fill(); }
    const alphaMap = toTexture(a, 1, false);
    return { map, bumpMap: bump, alphaMap };
  });
}

// Zeminde su birikintisi / ıslak leke (yumuşak kenarlı, saydam)
export function puddleTexture(seed = 3) {
  return cached('puddle-' + seed, () => {
    const size = 256, rand = rng(seed * 77 + 3);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255,255,255,1)';
    ctx.beginPath();
    const pts = 26;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2, r = 70 + rand() * 45;
      const x = 128 + Math.cos(a) * r * 1.15, y = 128 + Math.sin(a) * r * 0.85;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'destination-in';
    const g = ctx.createRadialGradient(128, 128, 30, 128, 128, 126);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.75, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  });
}

// Kanlı el izi (duvarlar için)
export function handprintDecalTexture(seed = 1) {
  return cached('hand-' + seed, () => {
    const size = 256, rand = rng(seed * 31 + 7);
    const c = makeCanvas(size), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const col = (a) => 'rgba(' + (70 + Math.floor(rand() * 30)) + ',8,6,' + a + ')';
    ctx.fillStyle = col(0.85);
    ctx.beginPath(); ctx.ellipse(128, 160, 46, 52, 0, 0, Math.PI * 2); ctx.fill();
    const fingers = [[-42, -0.45, 70], [-20, -0.15, 92], [4, 0.02, 100], [28, 0.2, 88], [50, 0.75, 55]];
    for (const [dx, ang, len] of fingers) {
      ctx.save(); ctx.translate(128 + dx, 125); ctx.rotate(ang);
      ctx.beginPath(); ctx.ellipse(0, -len / 2 + 10, 11, len / 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const g = ctx.createLinearGradient(0, 200, 0, 256);
    g.addColorStop(0, col(0.6)); g.addColorStop(1, col(0));
    ctx.fillStyle = g; ctx.fillRect(118, 200, 6, 56); ctx.fillRect(136, 205, 4, 50);
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 400; i++) { ctx.fillStyle = 'rgba(0,0,0,' + rand() * 0.6 + ')'; ctx.fillRect(rand() * size, rand() * size, 2, 2); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// Mantar pano (resepsiyon): raptiyeli kâğıtlar, nöbet çizelgesi
export function corkboardTexture(era = 'past') {
  return cached('cork-' + era, () => {
    const w = 512, h = 340, rand = rng(era === 'past' ? 12 : 13);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = era === 'past' ? '#9a7045' : '#5a4630'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { const v = rand(); ctx.fillStyle = 'rgba(' + (v > 0.5 ? '60,40,20,' : '200,160,110,') + rand() * 0.35 + ')'; ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 2); }
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
    const papers = era === 'past'
      ? [[30, 40, 130, 170, -0.05, 'NÖBET'], [180, 30, 140, 190, 0.03, 'DENEY 9'], [345, 50, 130, 160, -0.02, 'HASTA'], [90, 200, 150, 110, 0.06, ''], [300, 210, 160, 100, -0.04, 'DUYURU']]
      : [[40, 50, 120, 150, 0.2, ''], [210, 40, 120, 120, -0.3, 'KAYIP'], [360, 120, 110, 150, 0.12, '']];
    for (const [x, y, pw, ph, rot, label] of papers) {
      ctx.save(); ctx.translate(x + pw / 2, y + ph / 2); ctx.rotate(rot);
      ctx.fillStyle = era === 'past' ? '#e6dfc8' : '#8a8068'; ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.fillStyle = 'rgba(40,40,60,0.55)';
      for (let k = 0; k < 7; k++) ctx.fillRect(-pw / 2 + 12, -ph / 2 + 34 + k * 16, (pw - 24) * (0.5 + rand() * 0.5), 3);
      if (label) { ctx.fillStyle = '#222'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center'; ctx.fillText(label, 0, -ph / 2 + 24); }
      ctx.fillStyle = ['#b02020', '#2040a0', '#d0b020'][Math.floor(rand() * 3)];
      ctx.beginPath(); ctx.arc(0, -ph / 2 + 8, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (era === 'future') {
      blotches(ctx, w, 20, 'rgba(20,25,15,A)', 20, 80, rand, 0.5);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, w, h);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// ---------------------------------------------------------------------------
// Claude Duet (22.12): jumpscare yüzleri — üç çeşit, her biri ayrı bir kâbus.
// 0: "Boş bakış"  — kapkara göz çukurları, iğne ucu beyaz bebekler, akan siyah yaşlar
// 1: "Dikişli"    — göz kapakları kalın iplikle dikilmiş, dikişlerden kan sızıyor
// 2: "Uykusuz"    — kıpkırmızı, kapanmayan gözler; küçücük irisler doğrudan sana bakıyor
// Hepsinde: uzun, çökmüş bir kafatası, gerilip yırtılmış dikey bir ağız, damarlar ve kenarları
// karanlığa eriyen bir maske (düzlemin köşeleri görünmesin).
// ---------------------------------------------------------------------------
function drawHorrorFace(ctx, S, rand, variant) {
  const cx = S / 2;
  ctx.clearRect(0, 0, S, S);
  // kafatası: uzun, şakaklardan içe çökmüş
  const head = ctx.createRadialGradient(cx - 30, S * 0.36, 20, cx, S * 0.5, S * 0.5);
  head.addColorStop(0, variant === 2 ? '#b9ab9a' : '#a8a596');
  head.addColorStop(0.45, variant === 2 ? '#7a6b5e' : '#6c6c60');
  head.addColorStop(0.8, '#2b2722');
  head.addColorStop(1, '#000');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(cx, S * 0.04);
  ctx.bezierCurveTo(cx + S * 0.33, S * 0.05, cx + S * 0.31, S * 0.42, cx + S * 0.25, S * 0.6);
  ctx.bezierCurveTo(cx + S * 0.2, S * 0.82, cx + S * 0.1, S * 0.97, cx, S * 0.98);
  ctx.bezierCurveTo(cx - S * 0.1, S * 0.97, cx - S * 0.2, S * 0.82, cx - S * 0.25, S * 0.6);
  ctx.bezierCurveTo(cx - S * 0.31, S * 0.42, cx - S * 0.33, S * 0.05, cx, S * 0.04);
  ctx.fill();
  // çökmüş yanaklar ve şakaklar
  for (const sx of [-1, 1]) {
    const ch = ctx.createRadialGradient(cx + sx * S * 0.18, S * 0.58, 4, cx + sx * S * 0.18, S * 0.58, S * 0.14);
    ch.addColorStop(0, 'rgba(10,6,4,0.75)'); ch.addColorStop(1, 'rgba(10,6,4,0)');
    ctx.fillStyle = ch; ctx.beginPath(); ctx.ellipse(cx + sx * S * 0.18, S * 0.58, S * 0.09, S * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    const tp = ctx.createRadialGradient(cx + sx * S * 0.27, S * 0.3, 4, cx + sx * S * 0.27, S * 0.3, S * 0.12);
    tp.addColorStop(0, 'rgba(15,10,8,0.6)'); tp.addColorStop(1, 'rgba(15,10,8,0)');
    ctx.fillStyle = tp; ctx.beginPath(); ctx.arc(cx + sx * S * 0.27, S * 0.3, S * 0.12, 0, Math.PI * 2); ctx.fill();
  }
  // deri: leke, gözenek, damar
  for (let i = 0; i < 700; i++) {
    const r = rand();
    ctx.fillStyle = r > 0.7 ? `rgba(70,20,25,${rand() * 0.25})` : r > 0.35 ? `rgba(0,0,0,${rand() * 0.2})` : `rgba(210,200,180,${rand() * 0.08})`;
    ctx.beginPath(); ctx.arc(cx + (rand() - 0.5) * S * 0.55, S * 0.08 + rand() * S * 0.85, 0.6 + rand() * 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    let x = cx + (rand() - 0.5) * S * 0.5, y = S * 0.1 + rand() * S * 0.8;
    ctx.strokeStyle = `rgba(${60 + rand() * 40},${30 + rand() * 20},${70 + rand() * 40},${0.25 + rand() * 0.3})`;
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 7; k++) { x += (rand() - 0.5) * 26; y += 6 + rand() * 14; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // kaş kemiği gölgesi
  const brow = ctx.createLinearGradient(0, S * 0.24, 0, S * 0.36);
  brow.addColorStop(0, 'rgba(0,0,0,0)'); brow.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = brow; ctx.fillRect(cx - S * 0.26, S * 0.24, S * 0.52, S * 0.12);

  // gözler
  const EY = S * 0.38;
  for (const sx of [-1, 1]) {
    const ex = cx + sx * S * 0.115;
    if (variant === 0) {
      const g = ctx.createRadialGradient(ex, EY, 2, ex, EY, S * 0.1);
      g.addColorStop(0, '#000'); g.addColorStop(0.75, '#020101'); g.addColorStop(1, 'rgba(15,6,5,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ex, EY, S * 0.1, S * 0.085, sx * 0.15, 0, Math.PI * 2); ctx.fill();
      // iğne ucu bebek (biri daha büyük: bakışı rahatsız edici yapar)
      ctx.fillStyle = 'rgba(245,245,230,0.95)';
      ctx.beginPath(); ctx.arc(ex + sx * 2, EY + 2, sx > 0 ? 5.5 : 3.2, 0, Math.PI * 2); ctx.fill();
      // siyah yaşlar
      ctx.strokeStyle = 'rgba(5,2,2,0.85)';
      for (let k = 0; k < 3; k++) {
        ctx.lineWidth = 3 + rand() * 4;
        let x = ex + (rand() - 0.5) * S * 0.08, y = EY + S * 0.05;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let j = 0; j < 6; j++) { x += (rand() - 0.5) * 5; y += S * 0.03 + rand() * S * 0.02; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    } else if (variant === 1) {
      ctx.fillStyle = 'rgba(25,8,8,0.85)';
      ctx.beginPath(); ctx.ellipse(ex, EY, S * 0.085, S * 0.035, sx * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,10,10,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ex - S * 0.08, EY); ctx.quadraticCurveTo(ex, EY + 6, ex + S * 0.08, EY); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,25,20,0.95)'; ctx.lineWidth = 3.5;
      for (let k = -3; k <= 3; k++) {
        const x = ex + k * S * 0.022;
        ctx.beginPath(); ctx.moveTo(x - 3, EY - S * 0.035); ctx.lineTo(x + 3, EY + S * 0.035); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(110,5,5,0.85)';
      for (let k = 0; k < 4; k++) {
        ctx.lineWidth = 2 + rand() * 3;
        let x = ex + (rand() - 0.5) * S * 0.14, y = EY + S * 0.03;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let j = 0; j < 5; j++) { x += (rand() - 0.5) * 4; y += S * 0.025 + rand() * S * 0.03; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    } else {
      // kapanmayan göz: kanlı sklera, küçücük iris
      const sk = ctx.createRadialGradient(ex, EY, 2, ex, EY, S * 0.075);
      sk.addColorStop(0, '#e9dfd0'); sk.addColorStop(0.7, '#c99a8a'); sk.addColorStop(1, '#5a1414');
      ctx.fillStyle = sk; ctx.beginPath(); ctx.ellipse(ex, EY, S * 0.075, S * 0.06, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(170,10,15,0.7)'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 14; k++) {
        const a = rand() * Math.PI * 2; let x = ex + Math.cos(a) * S * 0.07, y = EY + Math.sin(a) * S * 0.055;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let j = 0; j < 3; j++) { x += (ex - x) * 0.3 + (rand() - 0.5) * 6; y += (EY - y) * 0.3 + (rand() - 0.5) * 6; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.fillStyle = '#2a1a0e'; ctx.beginPath(); ctx.arc(ex - sx * 2, EY + 1, S * 0.017, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex - sx * 2, EY + 1, S * 0.007, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(ex - sx * 2 + 3, EY - 2, 2, 0, Math.PI * 2); ctx.fill();
      // göz altı morluk
      ctx.fillStyle = 'rgba(40,15,35,0.45)'; ctx.beginPath(); ctx.ellipse(ex, EY + S * 0.07, S * 0.075, S * 0.03, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // burun: neredeyse yok, iki karanlık yarık
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sx * 9, S * 0.52, 5, 13, sx * -0.25, 0, Math.PI * 2); ctx.fill(); }

  // ağız: dikey olarak gerilmiş, köşelerinden yırtılmış
  const MY = S * 0.72, MW = S * 0.1, MH = S * 0.2;
  const mg = ctx.createRadialGradient(cx, MY, 4, cx, MY, MH);
  mg.addColorStop(0, '#000'); mg.addColorStop(0.6, '#090101'); mg.addColorStop(1, '#2a0606');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.moveTo(cx, MY - MH);
  ctx.bezierCurveTo(cx + MW * 1.4, MY - MH * 0.8, cx + MW * 1.2, MY + MH * 0.7, cx, MY + MH);
  ctx.bezierCurveTo(cx - MW * 1.2, MY + MH * 0.7, cx - MW * 1.4, MY - MH * 0.8, cx, MY - MH);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,10,10,0.8)'; ctx.lineWidth = 2;
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
    let x = cx + sx * MW * 1.15, y = MY - MH * 0.3 + k * MH * 0.2;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 0; j < 3; j++) { x += sx * (6 + rand() * 10); y += (rand() - 0.5) * 8; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // kırık, sarı dişler (üst ve alt)
  for (const [yy, dir] of [[MY - MH * 0.82, 1], [MY + MH * 0.85, -1]]) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const x = cx - MW * 0.95 + (i + 0.5) * (MW * 1.9 / n);
      if (rand() < 0.2) continue; // eksik diş
      const len = (10 + rand() * 18) * dir;
      ctx.fillStyle = `rgba(${150 + rand() * 40},${130 + rand() * 30},${90 + rand() * 20},0.95)`;
      ctx.beginPath(); ctx.moveTo(x - 5, yy); ctx.lineTo(x + (rand() - 0.5) * 3, yy + len); ctx.lineTo(x + 5, yy); ctx.fill();
    }
  }
  // ıslak parlamalar
  ctx.fillStyle = 'rgba(255,255,240,0.18)';
  for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(cx + (rand() - 0.5) * S * 0.4, S * 0.15 + rand() * S * 0.7, 1 + rand() * 3, 0, Math.PI * 2); ctx.fill(); }
  // film grenli karartma ve kenarları karanlığa erit
  for (let i = 0; i < 2500; i++) { ctx.fillStyle = `rgba(0,0,0,${rand() * 0.18})`; ctx.fillRect(rand() * S, rand() * S, 2, 2); }
  const vg = ctx.createRadialGradient(cx, S * 0.5, S * 0.28, cx, S * 0.5, S * 0.52);
  vg.addColorStop(0, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = vg; ctx.fillRect(0, 0, S, S);
  ctx.globalCompositeOperation = 'source-over';
}

export const FACE_VARIANTS = 3;
const _faceCanvases = [];
/** Jumpscare yüzü (variant 0..2). Aynı tuval ekran flaşı için de kullanılır. */
export function horrorFaceTexture(variant = 0) {
  return cached('horror-face-' + variant, () => {
    const S = 512, c = makeCanvas(S), ctx = c.getContext('2d');
    drawHorrorFace(ctx, S, rng(1300 + variant * 77), variant);
    _faceCanvases[variant] = c;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}
export function horrorFaceCanvas(variant = 0) { horrorFaceTexture(variant); return _faceCanvases[variant] || null; }

// Claude Duet (22.12, ışık turu): gerçek bir el fenerinin ışık deseni (spot ışığının "cookie" dokusu).
// Ortada sıcak bir öz, reflektörün bıraktığı hafif koyu ve açık halkalar, dışta geniş ve sönük bir saçılma;
// camdaki leke ve çiziklerden çok hafif düzensizlik. Düz, keskin kenarlı bir daire yerine gerçek fener gibi.
export function flashlightCookieTexture() {
  return cached('flashlight-cookie', () => {
    const S = 256, c = makeCanvas(S), ctx = c.getContext('2d');
    const img = ctx.createImageData(S, S), d = img.data;
    const rand = rng(7311);
    // camdaki lekeler: birkaç yumuşak, düşük genlikli bozulma
    const blobs = Array.from({ length: 9 }, () => ({ x: (rand() - 0.5) * 0.9, y: (rand() - 0.5) * 0.9, r: 0.08 + rand() * 0.2, a: (rand() - 0.5) * 0.12 }));
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1;
      const r = Math.hypot(u, v);
      let I = 0;
      I += Math.exp(-Math.pow(r / 0.22, 2)) * 0.28;           // sıcak öz (yakın duvarda bembeyaz yakmasın)
      I += Math.exp(-Math.pow((r - 0.3) / 0.05, 2)) * 0.18;   // reflektör halkası
      I += Math.exp(-Math.pow(r / 0.62, 2)) * 0.8;            // ana ışık
      I += Math.max(0, 1 - r) * 0.25;                         // geniş saçılma
      I -= Math.exp(-Math.pow((r - 0.24) / 0.035, 2)) * 0.05;  // öz ile halka arasındaki koyuluk
      for (const b of blobs) I *= 1 + b.a * Math.exp(-((u - b.x) ** 2 + (v - b.y) ** 2) / (b.r * b.r));
      I *= 1 - Math.pow(Math.min(1, r), 6);                   // kenarda yumuşakça sıfıra iner
      const k = (y * S + x) * 4, val = Math.max(0, Math.min(255, I * 255));
      // öz biraz daha sıcak, saçılma biraz daha soğuk (gerçek akkor/LED fener gibi)
      d[k] = Math.min(255, val * 1.0); d[k + 1] = Math.min(255, val * (0.96 + 0.03 * (1 - r))); d[k + 2] = Math.min(255, val * (0.86 + 0.12 * r)); d[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = toTexture(c);
    t.wrapS = t.wrapT = 1001; // ClampToEdge
    return t;
  });
}
