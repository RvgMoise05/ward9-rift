// Claude Duet (23.12): dünyanın çarpışma kutularından otomatik yerleştirme yardımcıları.
// Saklanma dolapları ve piller her bölümde elle koordinat girmeden, duvara yaslı, yolu kapatmayan,
// girişten ulaşılabilir noktalara konur. Her yükleniş aynı sonucu verir (rastgelelik yok).

export function blockedFn(world, { ignoreDoors = false, pad = 0 } = {}) {
  const cols = world.colliders;
  return (x, z) => {
    for (const c of cols) {
      if (c.disabled) continue;
      if (ignoreDoors && c.doorId) continue;
      if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true;
    }
    return false;
  };
}

// Oyuncunun (yarıçap ~0,3 m) yürüyebildiği hücreler, girişten flood fill.
export class ReachGrid {
  constructor(world, start, step = 0.25, radius = 0.3) {
    const cols = world.colliders.filter((c) => !c.disabled);
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const c of cols) { if (c.maxX - c.minX > 200 || c.maxZ - c.minZ > 200) continue; minX = Math.min(minX, c.minX); maxX = Math.max(maxX, c.maxX); minZ = Math.min(minZ, c.minZ); maxZ = Math.max(maxZ, c.maxZ); }
    this.minX = minX; this.minZ = minZ; this.step = step;
    this.W = Math.ceil((maxX - minX) / step) + 1; this.H = Math.ceil((maxZ - minZ) / step) + 1;
    const blocked = blockedFn(world, { ignoreDoors: true, pad: radius });
    this.base = new Uint8Array(this.W * this.H);
    for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) this.base[j * this.W + i] = blocked(minX + i * step, minZ + j * step) ? 1 : 0;
    this.extra = new Uint8Array(this.W * this.H);
    this.start = this.cellOf(start.x, start.z);
    this.reach = this.flood();
  }
  cellOf(x, z) {
    const i = Math.round((x - this.minX) / this.step), j = Math.round((z - this.minZ) / this.step);
    if (i < 0 || j < 0 || i >= this.W || j >= this.H) return -1;
    return j * this.W + i;
  }
  at(i, j) { return { x: this.minX + i * this.step, z: this.minZ + j * this.step }; }
  free(c) { return c >= 0 && !this.base[c] && !this.extra[c]; }
  flood() {
    const r = new Uint8Array(this.W * this.H);
    let s = this.start;
    if (!this.free(s)) { // giriş noktası tam engelin kıyısındaysa en yakın boş hücreden başla
      let best = -1, bd = 1e9; const si = s % this.W, sj = (s - si) / this.W;
      for (let dj = -6; dj <= 6; dj++) for (let di = -6; di <= 6; di++) { const c = (sj + dj) * this.W + si + di; if (si + di >= 0 && si + di < this.W && this.free(c) && di * di + dj * dj < bd) { bd = di * di + dj * dj; best = c; } }
      s = best;
    }
    if (s < 0) return r;
    const q = [s]; r[s] = 1; this.count = 1;
    for (let k = 0; k < q.length; k++) {
      const c = q[k], i = c % this.W, j = (c - i) / this.W;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= this.W || nj >= this.H) continue;
        const n = nj * this.W + ni; if (r[n] || !this.free(n)) continue;
        r[n] = 1; q.push(n); this.count++;
      }
    }
    return r;
  }
  reachable(x, z) { const c = this.cellOf(x, z); return c >= 0 && this.reach[c] === 1; }
  // bir kutuyu (oyuncu yarıçapı kadar şişirerek) engel say; erişilebilir başka bir hücre kaybolursa geri al
  tryBlock(minX, maxX, minZ, maxZ, radius = 0.3) {
    const marked = [];
    let reachLost = 0;
    for (let j = 0; j < this.H; j++) {
      const z = this.minZ + j * this.step; if (z < minZ - radius || z > maxZ + radius) continue;
      for (let i = 0; i < this.W; i++) {
        const x = this.minX + i * this.step; if (x < minX - radius || x > maxX + radius) continue;
        const c = j * this.W + i; if (this.extra[c]) continue;
        this.extra[c] = 1; marked.push(c); if (this.reach[c]) reachLost++;
      }
    }
    const before = this.count;
    const r = this.flood();
    if (this.count < before - reachLost) { for (const c of marked) this.extra[c] = 0; this.flood(); return false; }
    this.reach = r; return true;
  }
}

// iki nokta arası düz çizgi engelsiz mi (kapılar dahil)
export function clearLine(world, ax, az, bx, bz, pad = 0.2) {
  const blocked = blockedFn(world, { pad });
  const d = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(d / 0.1));
  for (let k = 1; k < n; k++) { const t = k / n; if (blocked(ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
  return true;
}
