// ============================================================================
// src/engine/settings.js — Oyuncu ayarları (Claude Duet, 22.12)
// Fare hassasiyeti, parlaklık, ses düzeyi, grafik kalitesi, Y eksenini ters çevirme
// ve "yanıp sönmeyi azalt" (ışığa duyarlı oyuncular için). Tarayıcıda saklanır.
// Aynı panel hem lobideki "Ayarlar" menüsünde hem duraklatma ekranında açılır.
// ============================================================================

const KEY = 'ward9-ayarlar';
const DEFAULTS = { sens: 1, bright: 1, volume: 0.9, quality: 'yuksek', invertY: false, reduceFlash: false, showFps: false, subtitles: true };

export class Settings {
  constructor() {
    this.v = { ...DEFAULTS };
    try {
      const raw = globalThis.localStorage && localStorage.getItem(KEY);
      if (raw) Object.assign(this.v, JSON.parse(raw));
    } catch (e) { /* gizli sekme vb.: varsayılanlarla devam */ }
    this.listeners = [];
  }

  get(k) { return this.v[k]; }
  set(k, val) {
    this.v[k] = val;
    try { globalThis.localStorage && localStorage.setItem(KEY, JSON.stringify(this.v)); } catch (e) {}
    for (const fn of this.listeners) fn(k, val, this.v);
  }
  onChange(fn) { this.listeners.push(fn); fn(null, null, this.v); }

  /** Ayar panelini verilen kabın içine kurar (her açılışta yeniden çizilir). */
  mount(container) {
    const doc = container.ownerDocument;
    container.innerHTML = '';
    const box = doc.createElement('div');
    box.className = 'settings-grid';
    const row = (label, input, hint) => {
      const l = doc.createElement('label'); l.className = 'set-row';
      const s = doc.createElement('span'); s.textContent = label; l.appendChild(s);
      l.appendChild(input);
      if (hint) { const h = doc.createElement('small'); h.textContent = hint; l.appendChild(h); }
      box.appendChild(l);
    };
    const slider = (k, min, max, step, fmt) => {
      const wrap = doc.createElement('span'); wrap.className = 'set-slider';
      const i = doc.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = this.v[k];
      const out = doc.createElement('b'); out.textContent = fmt(this.v[k]);
      i.addEventListener('input', () => { const n = Number(i.value); out.textContent = fmt(n); this.set(k, n); });
      wrap.appendChild(i); wrap.appendChild(out);
      return wrap;
    };
    const check = (k) => {
      const i = doc.createElement('input'); i.type = 'checkbox'; i.checked = !!this.v[k];
      i.addEventListener('change', () => this.set(k, i.checked));
      return i;
    };
    const pct = (n) => Math.round(n * 100) + '%';
    row('Fare hassasiyeti', slider('sens', 0.3, 2.5, 0.05, (n) => n.toFixed(2) + '×'));
    row('Parlaklık', slider('bright', 0.6, 1.8, 0.05, pct), 'Çok karanlıksa artır; korku en iyi düşük ayarda.');
    row('Ses düzeyi', slider('volume', 0, 1, 0.05, pct));
    const q = doc.createElement('select');
    for (const [val, txt] of [['ultra', 'Çok yüksek (güçlü ekran kartı)'], ['yuksek', 'Yüksek'], ['dusuk', 'Düşük (yavaş bilgisayarlar)']]) {
      const o = doc.createElement('option'); o.value = val; o.textContent = txt; if (this.v.quality === val) o.selected = true; q.appendChild(o);
    }
    q.addEventListener('change', () => this.set('quality', q.value));
    row('Grafik kalitesi', q, 'Yüksek: ışık parlaması, gerçekçi yüzeyler, gölgeler, toz. Çok yüksek: buna köşe gölgeleri ve daha keskin dokular eklenir.');
    row('Fareyi ters çevir (Y)', check('invertY'));
    row('Yanıp sönmeyi azalt', check('reduceFlash'), 'Ani ışık flaşlarını ve titreşen ekranı yumuşatır (ışığa duyarlıysan aç).');
    row('Ses altyazıları', check('subtitles'), 'Fısıltıları, adımları ve önemli sesleri yönüyle birlikte yazar.');
    row('FPS göstergesi', check('showFps'), 'Sol altta saniyedeki kare sayısını gösterir (50 ve üstü akıcıdır).');
    container.appendChild(box);
  }
}
