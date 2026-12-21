// Tek bir oyuncuyu tarayıcı yerine jsdom içinde, gerçek WebRTC (node) ile çalıştırır.
// Kullanım: node --import ./register.mjs player.mjs <AD> <senaryo.mjs> <sinyalPortu> <ortakKlasör>
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';
import wrtc from '@roamhq/wrtc';
import WS from 'ws';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const GAME = path.resolve(here, '../..');
const [NAME, SCENARIO, PORT, SHARED] = process.argv.slice(2);
const log = (...a) => console.log(`[${NAME}]`, ...a);
process.on('uncaughtException', (e) => log('UYARI', String(e && e.message)));
process.on('unhandledRejection', (e) => log('UYARI', String(e && (e.message || e))));

const html = fs.readFileSync(GAME + '/index.html', 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: `http://127.0.0.1/?sinyal=127.0.0.1:${PORT}`, pretendToBeVisual: true });
const w = dom.window;
// Canvas 2D ve Web Audio yerine her çağrıyı yutan sahte nesne
const fake = () => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : fake()),
  apply: () => fake(), construct: () => fake(), set: () => true,
});
w.HTMLCanvasElement.prototype.getContext = () => fake();
w.HTMLCanvasElement.prototype.toDataURL = () => 'data:,';
w.HTMLCanvasElement.prototype.requestPointerLock = () => Promise.resolve();
w.document.exitPointerLock = () => {};
w.AudioContext = w.webkitAudioContext = function () { return fake(); };
for (const k of ['document', 'HTMLElement', 'HTMLCanvasElement', 'Node', 'Image', 'KeyboardEvent', 'MouseEvent', 'Event', 'CustomEvent', 'getComputedStyle'])
  if (w[k]) globalThis[k] = w[k];
globalThis.window = w;
Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true });
Object.defineProperty(w.navigator, 'userAgent', { value: 'Ward9OnlineTest/1.0', configurable: true });
globalThis.location = w.location;
globalThis.requestAnimationFrame = w.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 33);
try { Object.defineProperty(w, 'performance', { value: performance, configurable: true }); } catch (e) {}
for (const k of ['RTCPeerConnection', 'RTCSessionDescription', 'RTCIceCandidate']) { globalThis[k] = wrtc[k]; w[k] = wrtc[k]; }
globalThis.WebSocket = w.WebSocket = WS;
const { Peer } = require('peerjs');
w.Peer = globalThis.Peer = Peer;
globalThis.addEventListener = w.addEventListener.bind(w);
globalThis.removeEventListener = w.removeEventListener.bind(w);
globalThis.innerWidth = 1000; globalThis.innerHeight = 650; globalThis.devicePixelRatio = 1;

await import(GAME + '/src/main.js');

const $ = (id) => w.document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const T = {
  w, $, wait, log, NAME,
  W: () => w.WARD9,
  click: (sel) => w.document.querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true })),
  key: (k, type = 'keydown') => w.dispatchEvent(new w.KeyboardEvent(type, { key: k, bubbles: true })),
  flag: (n) => fs.existsSync(path.join(SHARED, n)),
  set: (n, v = '1') => fs.writeFileSync(path.join(SHARED, n), v),
  get: (n) => fs.readFileSync(path.join(SHARED, n), 'utf8'),
  async waitFor(fn, ms = 20000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(100); } return false; },
  check(ok, text) { console.log(`[${NAME}] ${ok ? 'OK' : 'HATA'}: ${text}`); },
  // Etkileşimli nesneye ışınlan, ona dön ve E'ye bas
  async use(id) {
    const it = w.WARD9.world.interactables.find((i) => i.id === id);
    if (!it) { T.check(false, `nesne bulunamadı: ${id}`); return false; }
    const cam = w.WARD9.camera, G = w.WARD9.G;
    for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const x = it.pos.x + Math.sin(ang) * 0.9, z = it.pos.z + Math.cos(ang) * 0.9;
      cam.position.set(x, 1.66, z);
      G.yaw = Math.atan2(-(it.pos.x - x), -(it.pos.z - z)); G.pitch = 0;
      await wait(150);
      if (!$('prompt').classList.contains('hidden') && $('prompt').textContent) {
        T.key('e'); await wait(50); T.key('e', 'keyup'); await wait(300); return true;
      }
    }
    T.check(false, `etkileşim istemi çıkmadı: ${id}`); return false;
  },
  async host(role) {
    T.click('[data-action="create"]'); T.click(`[data-role="${role}"]`);
    await T.waitFor(() => !$('room-code').textContent.includes('·'));
    T.set('roomcode', $('room-code').textContent);
    return T.waitFor(() => w.WARD9.G.playing, 40000);
  },
  async join() {
    await T.waitFor(() => T.flag('roomcode'));
    T.click('[data-action="join"]'); $('join-code').value = T.get('roomcode').toLowerCase(); T.click('[data-action="join-go"]');
    return T.waitFor(() => w.WARD9.G.playing, 40000);
  },
};
const scenario = await import(path.resolve(here, SCENARIO));
await scenario.default(T);
console.log(`[${NAME}] BİTTİ`);
process.exit(0);
