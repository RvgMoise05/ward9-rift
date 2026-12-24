// ============================================================================
// src/main.js — WARD 9: ZAMAN KIRIĞI
// Oyun döngüsü, birinci şahıs kontrol, etkileşim, bulmaca mantığı,
// ağ senkronu, solo zaman kayması.
// ============================================================================
import * as THREE from 'three';
import { HorrorAudio } from './engine/audio.js';
import { NetSession, generateRoomCode, normalizeRoomCode, describeNetError } from './engine/network.js';
import { JumpscareDirector } from './engine/jumpscare.js';
import { SCAN_HEADS } from './engine/scanface.js';
import { Chapter1, createGameState, SECURITY_CODE, leversCorrect } from './world/chapter1.js';
import { Chapter2, createChapter2State, racksSolved } from './world/chapter2.js';
import { Chapter3, createChapter3State, CH3_COUNTDOWN_SEC, allSealsPassed, orderMatches } from './world/chapter3.js';
import { Chapter4, createChapter4State, TARGET_CELL, LOCK_COLORS, FREQS } from './world/chapter4.js';
import { Chapter5, createChapter5State, anchorsStable, resolveChoice, ENDINGS } from './world/chapter5.js';
import { FrozenWatcher } from './engine/frozen.js';
import { Settings } from './engine/settings.js';
import { Stalker } from './engine/creature.js';
import { Lockers } from './engine/lockers.js';
import { Batteries, DropBags } from './engine/batteries.js';
import { Pressure } from './engine/pressure.js';
import { Gun, GUN_MODEL, ARMS_MODEL } from './engine/gun.js';
import { SetPieces } from './engine/setpieces.js';
import { PostFX } from './engine/postfx.js';
import { DustMotes } from './engine/atmos.js';
import { CrawlApparition } from './engine/apparition.js';
import { Watcher } from './engine/watcher.js';
import { SoundScape } from './engine/soundscape.js';
import { AssetLib } from './engine/assets.js';
import { furnish } from './world/props.js';
import { VoiceRadio } from './engine/voice.js';
import { flashlightCookieTexture, surfaceMaps } from './engine/textures.js';

// ---------------------------------------------------------------------------
// DOM
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ui = {
  lobby: $('lobby'), hud: $('hud'), prompt: $('prompt'), crosshair: $('crosshair'),
  eraBadge: $('era-badge'), eraYear: $('era-year'), eraName: $('era-name'),
  ch3Clock: $('ch3-clock'), ch3ClockTime: $('ch3-clock-time'), ch3ClockSub: $('ch3-clock-sub'),
  objTitle: $('obj-title'), objList: $('obj-list'), objectives: $('objectives'), battery: $('battery-fill'),
  partnerHud: $('partner-hud'), partnerText: $('partner-text'), echoInd: $('echo-indicator'),
  radioLog: $('radio-log'), subtitle: $('subtitle'), inventory: $('inventory'),
  chapterTitle: $('chapter-title'), chapterNum: $('chapter-num'), chapterName: $('chapter-name'), soloHint: $('solo-hint'),
  keypad: $('keypad-ui'), keypadLabel: $('keypad-label'), keypadDisplay: $('keypad-display'),
  note: $('note-ui'), noteTitle: $('note-title'), noteBody: $('note-body'),
  pause: $('pause-ui'), pauseInfo: $('pause-info'), clickToPlay: $('click-to-play'),
  ending: $('ending-ui'), endingSmall: $('ending-small'), endingTitle: $('ending-title'),
  endingText: $('ending-text'), endingHint: $('ending-hint'), btnNextChapter: $('btn-next-chapter'),
  disconnect: $('disconnect-ui'), error: $('error-banner'),
  jsOverlay: $('jumpscare-overlay'), shiftFx: $('timeshift-fx'),
};

function showError(msg) {
  ui.error.textContent = msg;
  ui.error.classList.remove('hidden');
  setTimeout(() => ui.error.classList.add('hidden'), 6000);
}
window.addEventListener('error', (e) => { console.error(e.error || e.message); });

// ---------------------------------------------------------------------------
// Renderer / Scene / Camera
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = false; // Claude Duet: Yüksek kalitede açılır (yalnızca fener gölge düşürür, bkz. applyShadows)
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 80);
camera.rotation.order = 'YXZ';
scene.add(camera);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  postfx.setSize(window.innerWidth, window.innerHeight);
});

// Claude Duet (22.12): ekran efektleri (bloom, renk tonu, gren, köşe gölgeleri) ve havadaki toz
const postfx = new PostFX(renderer, scene, camera);
const dust = new DustMotes(scene);
let fearLevel = 0, hazeLevel = 0;
// Claude Duet (22.12): Goji'nin CC0 modelleri, dokuları, HDRI'si ve sesleri (assets/)
const assetLib = new AssetLib(renderer);
// Bir nesne ağacının ekran kartındaki kaynaklarını bırakır. Aynı doku ya da model daha sonra (başka bölümde,
// önbellekten) yeniden kullanılırsa three.js onu kendiliğinden yeniden yükler; render hedefi dokularına dokunulmaz.
function freeGpu(root) {
  const seen = new Set();
  const tex = (v) => {
    if (!v || !v.isTexture || seen.has(v)) return; seen.add(v);
    if (v.isRenderTargetTexture || v === scene.environment || v === scene.background || !v.image) return;
    v.dispose();
  };
  root.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      if (seen.has(m)) continue; seen.add(m);
      for (const k in m) tex(m[k]);
      if (m.uniforms) for (const k in m.uniforms) tex(m.uniforms[k] && m.uniforms[k].value);
      m.dispose();
    }
  });
}
function unfurnish(w) {
  if (!w || !w.root) return;
  const g = w.root.getObjectByName('gercekci-esyalar');
  if (g) w.root.remove(g);
  w._propToken = null;
  if (w.colliders) for (let i = w.colliders.length - 1; i >= 0; i--) if (w.colliders[i].prop) w.colliders.splice(i, 1);
}
let samplesAsked = false;
function loadSamples() {
  if (samplesAsked || !audio.ctx || !assetLib.supported) return;
  samplesAsked = true;
  // Gerçek kayıtlar (assets/audio/liste.json, ~12 MB, CC0): bir kez iner, tarayıcı önbelleğe alır
  fetch('./assets/audio/liste.json').then((r) => (r.ok ? r.json() : [])).catch(() => [])
    .then((names) => {
      if (!names || !names.length) names = ['kapi-gicirtisi.ogg', 'demir-kapi.ogg', 'metal-ayak-sesleri.ogg', 'bodrum-ambiyansi.mp3', 'bodrum-su-damlasi.ogg', 'metal-carpmasi.ogg'];
      return Promise.all(names.map((n) => assetLib.sound(n, audio.ctx).then((b) => [n, b]))).then((pairs) => {
        const map = {}; for (const [n, b] of pairs) if (b) map[n] = b;
        audio.setSamples(map);
        scape.setSamples(map);
      });
    });
}
// ayak sesi zemini: 1986'da karo, 2026'da çatlak beton ve moloz; B5 çekirdek betonu (suda ayrıca su sesi)
function updateStepSurface() {
  audio.stepSurface = G.era === 'future' || G.chapter === 5 ? 'ayak-beton-' : 'ayak-karo-';
}
function furnishWorld(w, ch, era) {
  const q = settings.get('quality');
  if (q === 'dusuk' || !assetLib.supported || !w) return;
  furnish(w, ch, era, assetLib, q, { shadows: renderer.shadowMap.enabled, player: () => (G.playing ? camera.position : null) })
    .then((n) => { if (n && w === world) console.info('Gerçekçi eşyalar yerleşti: ' + n); })
    .catch((e) => console.warn('Eşyalar yerleşemedi:', e));
}
// Oyun içi FPS göstergesi (Ayarlar → FPS göstergesi)
const fpsMeter = { el: document.createElement('div'), n: 0, t: 0 };
fpsMeter.el.id = 'fps-meter'; fpsMeter.el.className = 'hidden';
document.body.appendChild(fpsMeter.el);
function updateFps(dtReal) {
  fpsMeter.n++; fpsMeter.t += dtReal;
  if (fpsMeter.t >= 0.5) {
    const fps = fpsMeter.n / fpsMeter.t;
    const q = { ultra: 'Çok yüksek', yuksek: 'Yüksek', dusuk: 'Düşük' }[settings.get('quality')] || '';
    fpsMeter.el.textContent = Math.round(fps) + ' FPS · ' + q;
    fpsMeter.el.classList.toggle('slow', fps < 50);
    fpsMeter.n = 0; fpsMeter.t = 0;
  }
}

// El feneri (kameraya bağlı spot)
// Claude Duet (22.12, ışık turu): gerçek fener deseni (sıcak öz, reflektör halkası, geniş sönük saçılma) ve
// yumuşak kenar; eskiden karanlıkta keskin kenarlı bembeyaz bir daire gibi duruyordu
const flashlight = new THREE.SpotLight(0xfff1d6, 0, 22, 0.62, 0.35, 1.3); // kenar yumuşaklığını desen veriyor
flashlight.map = flashlightCookieTexture();
flashlight.position.set(0.15, -0.1, 0.1);
const flashTarget = new THREE.Object3D();
flashTarget.position.set(0, 0, -6);
camera.add(flashlight);
camera.add(flashTarget);
flashlight.target = flashTarget;
// Fenerin gölgesi: tek gölge kaynağı fener. Fener göz hizasının biraz sağında/altında olduğu için,
// bir şey önünden geçince gölgesi duvarda oyuncunun gördüğünden daha büyük ve kaymış düşer.
flashlight.shadow.mapSize.set(1024, 1024);
flashlight.shadow.camera.near = 0.15;
flashlight.shadow.camera.far = 22;
flashlight.shadow.bias = -0.0006;
flashlight.shadow.normalBias = 0.03;
// fenerin yakın çevreyi hafif aydınlatması
const fillLight = new THREE.PointLight(0xffe6c0, 0, 3.5, 2);
camera.add(fillLight);
// Claude Duet (22.12, ışık turu): yansıyan ışık. Fenerin vurduğu yüzey odayı o yüzeyin renginde hafifçe aydınlatır
// (gerçekte duvardan seken ışık çevreyi görünür kılar). Işık, fenerin çarptığı noktanın biraz önüne konur.
const bounceLight = new THREE.PointLight(0xc8b8a0, 0, 7, 2);
scene.add(bounceLight);
const _bounce = { p: new THREE.Vector3(), c: new THREE.Color(0xc8b8a0), k: 0, want: 0, has: false };
const _bounceTint = new THREE.Color(0xb8a890);

// ---------------------------------------------------------------------------
// Oyun durumu
// ---------------------------------------------------------------------------
const audio = new HorrorAudio();
const ch1World = new Chapter1(scene, audio);
const ch2World = new Chapter2(scene, audio);
const ch3World = new Chapter3(scene, audio);
const ch4World = new Chapter4(scene, audio);
const ch5World = new Chapter5(scene, audio);
const worlds = { 1: ch1World, 2: ch2World, 3: ch3World, 4: ch4World, 5: ch5World };
const LAST_CHAPTER = 5;
// Bölüm başlıkları (Claude Duet: Bölüm 4–5 eklendi, tek tabloda toplandı)
const CHAPTER_INFO = {
  1: { num: 'BÖLÜM 1', name: 'KABUL & KARANTİNA KORİDORU', obj: 'BÖLÜM 1 · KAÇIŞ' },
  2: { num: 'BÖLÜM 2', name: 'B2 ARŞİV & ZAMAN KASASI', obj: 'BÖLÜM 2 · B2 ARŞİV' },
  3: { num: 'BÖLÜM 3', name: 'B3 KRONOBİYOLOJİ LABORATUVARI', obj: 'BÖLÜM 3 · B3 LABORATUVAR' },
  4: { num: 'BÖLÜM 4', name: 'B4 MÜHÜRLÜ KOĞUŞLAR', obj: 'BÖLÜM 4 · MÜHÜRLÜ KOĞUŞLAR' },
  5: { num: 'BÖLÜM 5', name: 'KIRIĞIN KALBİ', obj: 'BÖLÜM 5 · KIRIĞIN KALBİ' },
};
let world = ch1World;

function createFullState() {
  return {
    ...createGameState(),
    chapter: 1,
    readyCh2: { past: false, future: false },
    readyCh3: { past: false, future: false },
    readyCh4: { past: false, future: false },
    readyCh5: { past: false, future: false },
    ch2: createChapter2State(),
    ch3: createChapter3State(),
    ch4: createChapter4State(),
    ch5: createChapter5State(),
  };
}

const G = {
  mode: null,            // 'solo' | 'online'
  playing: false,
  paused: false,
  chapter: 1,
  era: 'past',
  myRole: 'past',
  crouching: false,
  keypadMode: 'ch1',
  state: createFullState(),
  holdingCard: false,    // 1986: kartı elimde taşıyorum
  yaw: 0, pitch: 0,
  vel: new THREE.Vector3(),
  bobT: 0,
  stepDist: 0,
  flashOn: true,
  battery: 100,
  spareBat: 0,           // envanterdeki yedek pil (Claude Duet 23.12)
  batTaken: new Set(),   // alınan pil paketleri: 'bölüm-zaman-sıra'
  locker: null,          // içinde saklanılan dolap
  ammo: 3,               // tabanca mermisi (2026)
  stamina: 1,            // koşu nefesi 0..1
  winded: 0,             // nefesi kesildi: bu kadar saniye koşamaz
  lockerT: 0,
  flickerT: 0,
  modal: null,           // 'keypad' | 'note' | null
  partner: null,         // { x, z, yaw, era, t }
  partnerSeen: 0,
  sendTimer: 0,
  endingShown: false,
  keypadEntry: '',
  elapsed: 0,
  net: null,
  roomCode: null,
};

const jumpscare = new JumpscareDirector({
  scene, camera, audio,
  // Kafa shader'larını oyunun gerçekte çizdiği hedefe (efekt katmanının ara görüntüsü) göre derle; ekrana göre derlenince
  // ton eşleme farkı yüzünden ilk jumpscare'de yeniden derleniyor, ekran donup kararıyordu (Yunus, 23.12)
  compile: (obj) => {
    const prev = renderer.getRenderTarget();
    const rt = postfx && postfx.active && postfx.composer ? postfx.composer.readBuffer : null;
    if (rt) renderer.setRenderTarget(rt);
    try { renderer.compile(obj, camera, scene); } finally { renderer.setRenderTarget(prev); }
  },
  overlay: ui.jsOverlay,
  blackoutLights: (s) => { world.blackout = s; G.flickerT = s; },
  isActive: () => G.playing && !G.paused && !G.modal && !G.endingShown,
  onTrigger: (evt) => { if (G.mode === 'online' && G.net) G.net.send({ t: 'scare', ...evt }); },
});

// Korku anında ekran bükülmesi ve renk kayması (Claude Duet, 22.12)
{
  const _trig = jumpscare.trigger.bind(jumpscare);
  jumpscare.trigger = (opts = {}) => {
    const was = jumpscare.active;
    _trig(opts);
    if ((!was || opts.force) && jumpscare.active) {
      const k = jumpscare.active.kind;
      postfx.kick(k === 'face' || k === 'body' ? 1 : k === 'shadow' ? 0.6 : k === 'apparition' ? 0.45 : 0.3);
    }
  };
}

// Yönlü ortam sesleri ve "sessizlik" korkusu (Claude Duet, 22.12)
const scape = new SoundScape({
  audio, camera, jumpscare,
  getWorld: () => world,
  say: (t, sec) => say(t, sec),
  sub: (t, dir, d) => soundSub(t, dir, d),
  canScare: () => G.flashOn && !G.cinematic && !G.endingShown,
});

// Uzakta sürünen figür (Goji'nin iskeletli modeli; yalnızca uzakta, 2026'da, bölüm başına bir kez)
const crawler = new CrawlApparition({
  scene, camera, audio,
  getWorld: () => world,
  isFlashOn: () => G.flashOn && G.battery > 0,
  canShow: () => G.flashOn && !G.cinematic && !G.endingShown && (jumpscare.timeSinceLast ?? 99) > 30 && !(scape.build),
  onSeen: () => { postfx.kick(0.7); jumpscare.tension = Math.min(1, (jumpscare.tension || 0) + 0.3); },
  onLeap: () => { postfx.kick(1.5); G.flickerT = 0.3; jumpscare.tension = Math.min(1, (jumpscare.tension || 0) + 0.45); },
  sub: (t, x, z) => scape._sub(t, x, z),
});
// Gözcü (Claude Duet, 22.12): Goji'nin gözlü yaratığı uzakta belirip izler; iki zamanda da, bölüm başına bir kez
const watcher = new Watcher({
  scene, camera, audio,
  getWorld: () => world,
  isFlashOn: () => G.flashOn && G.battery > 0,
  canShow: () => !G.cinematic && !G.endingShown && (jumpscare.timeSinceLast ?? 99) > 30 && !(scape.build) && crawler.state === 'off',
  onSeen: () => { postfx.kick(0.9); jumpscare.tension = Math.min(1, (jumpscare.tension || 0) + 0.35); },
  sub: (t, x, z) => scape._sub(t, x, z),
});

// Nöbetçi: 2026'da kovalayan varlık (Claude Duet, src/engine/creature.js)
const stalker = new Stalker({
  scene, audio, world, jumpscare, camera,
  send: (m) => { if (G.mode === 'online' && G.net) G.net.send(m); },
  say: (t, sec) => say(t, sec),
  sub: (t, pan) => soundSub(t, pan, 0),
  onGrab: (p) => grabLook(p),
  onCatch: () => {
    G.grabT = 0;
    // Yakalanmanın bedeli (Yunus 23.12): yedek piller ve mermiler yakalandığın yere düşer, geri dönüp alabilirsin.
    // Görev eşyaları (kart, takoz, bant…) düşmez; bulmaca kilitlenmesin.
    const lost = dropBags.drop(camera.position.x, camera.position.z, G.spareBat, G.era === 'future' ? G.ammo : 0);
    if (lost) { G.spareBat = 0; if (G.era === 'future') G.ammo = 0; updateInventory(); }
    // Adil korku: ilerleme silinmez, oyuncu Kabul Salonu'nda uyanır
    const cp = G.checkpoint && G.checkpoint.chapter === G.chapter && G.checkpoint.era === G.era && !collides(G.checkpoint.x, G.checkpoint.z) ? G.checkpoint : null;
    const sp = cp || world.spawnPoint();
    camera.position.set(sp.x, 1.66, sp.z); G.yaw = sp.yaw; G.pitch = 0;
    G.battery = Math.max(G.battery, 35);
    const wakeUp = {
      2: 'Islak, uzun parmaklar… sonra karanlık. Asansör boşluğunun dibinde, nefes nefese uyanıyorsun.',
      3: 'Buz gibi parmaklar… sonra karanlık. Laboratuvar girişinin soğuk zemininde uyanıyorsun. Duvar saati hâlâ aynı saniyede.',
      4: 'Kapitone bir duvara çarptın… sonra karanlık. Koğuşun girişinde, dezenfeksiyon kokusu içinde uyanıyorsun.',
      5: 'Çekirdeğin ışığı gözlerini yaktı… sonra karanlık. Merdivenin dibinde, kulaklarında uğultuyla uyanıyorsun.',
    };
    if (cp) say('Soğuk parmaklar… sonra karanlık. Son durduğun yerde, nefes nefese uyanıyorsun. İlerlemen yerinde.', 5.5);
    else say(wakeUp[G.chapter] || 'Soğuk parmaklar… sonra karanlık. Kabul salonunun zemininde, nefes nefese uyanıyorsun.', 5.5);
    if (lost) setTimeout(() => say(`Ceplerin boş. ${lost.bat ? lost.bat + ' pil' : ''}${lost.bat && lost.ammo ? ' ve ' : ''}${lost.ammo ? lost.ammo + ' mermi' : ''} yakalandığın yerde kaldı. Geri dönüp alabilirsin… o hâlâ oralarda.`, 6), 6000);
    if (G.mode === 'online') radioLog('sys', 'Telsize çığlığın gitti. Arkadaşın neler olduğunu duydu.');
  },
});

// Yakalanma anı (Yunus 24.12): yakalayan seni kendine çevirir; bakışın onun yüzüne kilitlenir, kıpırdayamazsın
function grabLook(p) {
  const dx = p.x - camera.position.x, dz = p.z - camera.position.z;
  const want = Math.atan2(-dx, -dz);
  let dy = want - G.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
  G.yaw += dy * 0.45;
  const wp = Math.atan2(p.y - camera.position.y, Math.max(0.05, Math.hypot(dx, dz)));
  G.pitch += (Math.max(-1.2, Math.min(1.2, wp)) - G.pitch) * 0.45;
  G.grabT = 0.25;
}

// Saklanma dolapları ve yedek piller (Claude Duet 23.12)
const lockers = new Lockers({ scene, audio });
const batteries = new Batteries({ scene });
const gun = new Gun({ camera, audio });
const ammoBoxes = new Batteries({ scene, kind: 'mermi' });
const dropBags = new DropBags({ scene });
if (ARMS_MODEL && assetLib.supported) assetLib.rigged(ARMS_MODEL).then((gl) => gl && gun.useArms(gl));
else if (GUN_MODEL && assetLib.supported) assetLib.rigged(GUN_MODEL).then((gl) => gl && gun.useModel(gl));
const pressure = new Pressure({ audio, camera, stalker, say: (t, s) => say(t, s), sub: (t, pan) => soundSub(t, pan, 0), getWorld: () => world });
const setpieces = new SetPieces({
  stalker, audio, camera, G, pressure, postfx, watcher,
  getWorld: () => world, say: (t, s) => say(t, s), sub: (t, pan) => soundSub(t, pan, 0),
  setBlackout: (sec) => { world.blackout = Math.max(world.blackout || 0, sec); G.flickerT = Math.max(G.flickerT, sec * 0.6); },
});
stalker.d.onWake = (ch) => setpieces.onWake(ch);
stalker.d.onLockerBang = (lk) => {
  lockers.rattle(lk);
  audio.lockerBang(1);
  if (G.locker === lk) {
    postfx.kick(1.2);
    jumpscare.tension = Math.min(1, (jumpscare.tension || 0) + 0.4);
    const ov = $('locker-view'); if (ov) { ov.classList.remove('bang'); void ov.offsetWidth; ov.classList.add('bang'); }
  }
};

// Oyuncu ayarları (Claude Duet, src/engine/settings.js): hassasiyet, parlaklık, ses, kalite, ışığa duyarlı mod
const settings = new Settings();
// Pozlama: oyuncunun parlaklık ayarı × bölümün kendi pozlaması (B4/B5 2026 dokuları çok koyu olduğu için daha yüksek)
// Gölgeler (Claude Duet, 22.12): Yüksek kalitede fener gölgesi; dünya ve Nöbetçi gölge düşürür.
function markShadows(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const transparent = m && (Array.isArray(m) ? m.some((x) => x.transparent) : m.transparent);
    o.castShadow = !transparent;
    o.receiveShadow = true;
  });
}
function applyShadows() {
  const on = settings.get('quality') !== 'dusuk';
  const changed = renderer.shadowMap.enabled !== on;
  renderer.shadowMap.enabled = on;
  flashlight.castShadow = on;
  if (on && world && world.root) markShadows(world.root);
  if (on && stalker && stalker.mesh) stalker.mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  if (changed) scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); });
  if (changed) setTimeout(() => jumpscare.precompile(), 500);
}
// Claude Duet (22.12): Yüksek kalitede yüzeylere normal + pürüzlülük haritası (Düşük'te eski bump kalır)
// Not: durum material.userData'da değil WeakMap'te tutulur; userData klonlanırken JSON'a çevrilir ve dokular bozulur.
const surfState = new WeakMap();
let lobbyEra = 'future', lobbyT = 0, lobbySwapT = 16;
function upgradeSurfaces(root) {
  if (!root || !postfx.supported) return;
  const q = settings.get('quality');
  const hi = q !== 'dusuk';
  const S = q === 'ultra' ? 1024 : 512;
  const aniso = hi ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 4;
  const seen = new Set();
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (seen.has(m) || !m.isMeshStandardMaterial || !m.map) continue;
      seen.add(m);
      const key = m.map.userData && m.map.userData.surf;
      if (!key) continue;
      let u = surfState.get(m);
      if (!u) { u = { _orig: { bump: m.bumpMap, rough: m.roughness, metal: m.metalness } }; surfState.set(m, u); }
      if (m.map.anisotropy !== aniso) { m.map.anisotropy = aniso; if (m.map.version > 0) m.map.needsUpdate = true; }
      const maps = hi ? surfaceMaps(key, S) : null;
      if (maps) {
        const fit = (t) => { const c = t.clone(); c.repeat.copy(m.map.repeat); c.offset.copy(m.map.offset); c.rotation = m.map.rotation; c.center.copy(m.map.center); c.anisotropy = aniso; return c; };
        if (!u._nm || u._nmKey !== key + S) { u._nm = fit(maps.normalMap); u._rm = fit(maps.roughnessMap); u._nmKey = key + S; }
        m.normalMap = u._nm; m.roughnessMap = u._rm; m.bumpMap = null;
        m.normalScale.set(1, 1);
        m.roughness = Math.min(1, u._orig.rough / 0.92);
      } else {
        m.normalMap = null; m.roughnessMap = null; m.bumpMap = u._orig.bump; m.roughness = u._orig.rough;
      }
      setPhotoDetail(m, u, hi ? photoSetFor(key) : null, q);
      // Boyalı/paslı büyük metal yüzeyler (raf, dolap, pompa, kapı): fener yakından vurunca ayna gibi
      // bembeyaz parlamasın (Bölüm 2 kontrolü, 22.12). Pürüzlülük haritası parlaklığı yarıya indiriyordu.
      if (key.startsWith('metal-')) {
        m.metalness = Math.min(u._orig.metal, 0.45);
        if (hi) { m.roughnessMap = null; m.roughness = Math.max(0.68, u._orig.rough); }
      }
      m.needsUpdate = true;
    }
  });
}

// Claude Duet (22.12): Goji'nin CC0 fotoğraf dokuları (assets/textures) yüzeylere "ayrıntı katmanı" olarak işlenir.
// Bölümün kendi renkleri (1986'nın yeşil boya bandı, 2026'nın çürümüşlüğü) korunur; üstüne fotoğraftaki gerçek sıva,
// pas ve beton dokusu biner. Duvar ve metalde fotoğrafın kabartma ve pürüzlülük haritası da kullanılır.
// Fotoğraf dokuları (Poly Haven / ambientCG, CC0). 22.12 gerçekçilik turu 2: Goji'nin 2K/4K setleri.
// Yordamsal doku rengi, eskime ve bölüm kimliği korunur; fotoğraf ayrıntısı (k) ve kabartması (relief) üstüne biner.
const PHOTO_SETS = {
  'concrete-past': { set: 'soyulmus-boyali-hastane-duvari', k: 0.8, relief: true },
  'concrete-future': { set: 'kirli-ham-beton', k: 0.8, relief: true },
  'floor-past': { set: 'eski-terrazzo-zemin', k: 0.75, relief: true },
  'floor-future': { set: 'catlak-beton', k: 0.6, relief: true },
  'ceil-past': { set: 'akustik-asma-tavan', k: 0.55, relief: true },
  'ceil-future': { set: 'akustik-asma-tavan', k: 0.7, relief: true },
  'metal-past': { set: 'boyali-paslanmis-celik-krem', k: 0.65, relief: true },
  'metal-future': { set: 'pasli-sac', k: 0.85, relief: true },
  'pad-past': { set: 'kapitone-duvar', k: 0.5, relief: true },
  'pad-future': { set: 'kapitone-duvar', k: 0.7, relief: true },
};
// bölüme özgü seçimler (bölüm kimliği): B2 su basmış arşiv, B5 endüstriyel çekirdek
const PHOTO_SETS_CH = {
  2: { 'floor-future': { set: 'islak-yosunlu-beton', k: 0.75, relief: true }, 'concrete-future': { set: 'kuflu-siva', k: 0.8, relief: true } },
  4: { 'floor-past': { set: 'eski-karo-zemin', k: 0.6, relief: true } },
  5: { 'floor-past': { set: 'endustriyel-boyali-zemin', k: 0.6, relief: true }, 'floor-future': { set: 'endustriyel-boyali-zemin', k: 0.8, relief: true } },
};
function photoSetFor(key) {
  const ch = G.playing ? G.chapter : 1;
  return (PHOTO_SETS_CH[ch] && PHOTO_SETS_CH[ch][key]) || PHOTO_SETS[key] || null;
}
function setPhotoDetail(m, u, ps, q) {
  if (!ps || !assetLib.supported) {
    if (u._detail) { m.onBeforeCompile = THREE.Material.prototype.onBeforeCompile; m.customProgramCacheKey = THREE.Material.prototype.customProgramCacheKey; u._detail = null; }
    return;
  }
  const want = ps.set + '@' + q;
  if (u._detailWant === want) return;
  u._detailWant = want;
  assetLib.pbr(ps.set, q === 'ultra' ? 'ultra' : 'yuksek').then((P) => {
    if (!P || u._detailWant !== want || settings.get('quality') === 'dusuk') return;
    const uni = { uDetail: { value: P.map }, uDetailK: { value: ps.k }, uDetailMean: { value: Math.max(0.05, Math.pow(P.mean, 2.2)) } };
    u._detail = uni;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uni);
      sh.fragmentShader = 'uniform sampler2D uDetail; uniform float uDetailK; uniform float uDetailMean;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
  vec3 dtl = texture2D(uDetail, vMapUv).rgb / uDetailMean;
  float dlum = dot(dtl, vec3(0.299, 0.587, 0.114));
  diffuseColor.rgb *= mix(vec3(1.0), clamp(mix(vec3(dlum), dtl, 0.35), 0.3, 2.0), uDetailK);
#endif`);
    };
    m.customProgramCacheKey = () => 'ward9-detay';
    if (ps.relief) {
      const fit = (t) => { const c = t.clone(); c.repeat.copy(m.map.repeat); c.offset.copy(m.map.offset); c.rotation = m.map.rotation; c.center.copy(m.map.center); return c; };
      m.normalMap = fit(P.normalMap);
      // metal yüzeylerde fotoğraf pürüzlülüğü yakın fenerde ayna gibi parlatıyor (Bölüm 2 kontrolü): yalnızca kabartma
      m.roughnessMap = ps.set && /celik|sac|metal/.test(ps.set) ? null : fit(P.roughnessMap);
      m.normalScale.set(1.2, 1.2);
    }
    m.needsUpdate = true;
  });
}
function applyQuality() {
  const q = settings.get('quality');
  postfx.setMode(q);
  dust.enabled = postfx.supported && q !== 'dusuk';
  flashlight.shadow.mapSize.set(q === 'ultra' ? 2048 : 1024, q === 'ultra' ? 2048 : 1024);
  if (flashlight.shadow.map) { flashlight.shadow.map.dispose(); flashlight.shadow.map = null; }
  if (world) upgradeSurfaces(world.root);
  if (stalker && stalker.mesh) upgradeSurfaces(stalker.mesh);
  // Nöbetçi (22.12, Yunus: "bembeyaz bir insan gibi, böyle canavar olmaz"): Goji'nin iskeletli modeli monster.js ile
  // canavara çevrildi (katran gibi ıslak koyu deri, uzun kollar ve pençeler, sırt kemikleri, dişli ağız, kızıl gözler,
  // seğirme). Yüksek ve Çok yüksek kalitede Nöbetçi budur; Düşük'te ve ?nobetci=eski ile eski prosedürel gövde kalır.
  if (q !== 'dusuk' && assetLib.supported && !/[?&]nobetci=eski/.test(location.search)) {
    // gerçekçi beden: Goji'nin "The Human Deer" modeli (ceeleste, CC-BY-4.0); Yüksek'te 1K dokulu hafif kopya (6,6 MB)
    assetLib.rigged('creature/geyik-yaratik' + (q === 'ultra' ? '' : '-1k') + '.glb').then((gl) => { if (gl && settings.get('quality') !== 'dusuk') { stalker.attachRigged(gl); applyShadows(); } });
  } else stalker.detachRigged?.();
  // uzakta sürünen figür: yalnızca Yüksek ve Çok yüksek (model ve animasyon yükü)
  crawler.enabled = q !== 'dusuk';
  // karşıdan geçen figür: Goji'nin dikişli yaratığı (aziz, CC BY 4.0); Yüksek'te 1K dokulu kopya (3,2 MB)
  if (q !== 'dusuk' && assetLib.supported && !crawler.root) assetLib.rigged('creature/cuval-yaratik' + (q === 'ultra' ? '' : '-1k') + '.glb').then((gl) => crawler.load(gl));
  if (q !== 'dusuk' && assetLib.supported && !watcher.root) assetLib.rigged('creature/gozlu-yaratik' + (q === 'ultra' ? '' : '-1k') + '.glb').then((gl) => watcher.load(gl));
  watcher.enabled = q !== 'dusuk';
  // gerçekçi jumpscare yüzü: Goji'nin taranmış kafaları (CC BY 4.0), 2K hafif kopyalar (toplam 6,4 MB); her kalitede
  if (assetLib.supported && !jumpscare._scanAsked) {
    jumpscare._scanAsked = true;
    // Yunus (23.12): kadın kafası çıkarıldı; ani erkek yüzü ve tam boy Selena kalır, öbür yüzler çizim
    for (const key of ['erkek', 'selena']) assetLib.rigged(SCAN_HEADS[key].file).then((gl) => jumpscare.addScanHead(key, gl));
  }
  if (world && world.root && world.root.children.length) {
    unfurnish(world);
    furnishWorld(world, G.playing ? G.chapter : 1, G.playing ? G.era : lobbyEra);
  }
  postfx.setSize(window.innerWidth, window.innerHeight);
}
function applyExposure() { renderer.toneMappingExposure = 1.05 * settings.get('bright') * ((world && world.exposure) || 1) * (!G.playing && lobbyEra === 'future' ? 1.9 : 1); }
settings.onChange((k, val, v) => {
  applyExposure();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, v.quality === 'dusuk' ? 1 : v.quality === 'ultra' ? 2 : 1.75));
  if (k === 'quality') renderer.setSize(window.innerWidth, window.innerHeight);
  if (k === 'quality' || k === null) applyQuality();
  postfx.reduceFlash = !!v.reduceFlash;
  fpsMeter.el.classList.toggle('hidden', !v.showFps);
  audio.setVolume?.(v.volume);
  if (k === 'quality' || k === null) applyShadows();
  jumpscare.reduceFlash = !!v.reduceFlash;
  document.body.classList.toggle('az-flas', !!v.reduceFlash);
});
$('btn-pause-settings')?.addEventListener('click', () => {
  const box = $('settings-pause');
  const show = box.classList.contains('hidden');
  if (show) settings.mount(box);
  box.classList.toggle('hidden', !show);
});
// Dokunmatik cihaz uyarısı: oyun klavye ve fare ister
try {
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches) $('mobile-warn')?.classList.remove('hidden');
} catch (e) {}

// Bölüm 3: 2026 Uyku Odası'ndaki donmuş Orhan — bakmayınca yaklaşır (Claude Duet, src/engine/frozen.js)
const frozen = new FrozenWatcher({ camera, audio, jumpscare, say: (t, sec) => say(t, sec), collides: (x, z) => collides(x, z), onGrab: (p) => grabLook(p) });
const SLEEP_ROOM = (p) => p.x < -4.6 && p.x > -12 && p.z > 4.5 && p.z < 14.5;
function attachFrozen() {
  frozen.attach(G.chapter === 3 && G.era === 'future' ? ch3World.orhanMesh : null, SLEEP_ROOM);
}
// Bölüm ortam sesi + o bölümün sürekli sesleri (ton jeneratörü, pervane). Zaman/bölüm değişince çağrılır.
function refreshChapterAudio() {
  const s = G.state;
  audio.setChapterAmbience?.(G.chapter, G.era, {
    drained: !!(s.ch2 && s.ch2.valveOpen),
    fanOff: !!(s.ch4 && s.ch4.fanOff),
  });
  if (G.chapter === 3 && s.ch3 && s.ch3.toneOn) audio.toneHum?.(true, G.era);
}

// ---------------------------------------------------------------------------
// Lobi akışı
// ---------------------------------------------------------------------------
const menus = ['menu-main', 'menu-create', 'menu-waiting', 'menu-join', 'menu-solo', 'menu-controls', 'menu-settings'];
function showMenu(id) { for (const m of menus) $(m).classList.toggle('hidden', m !== id); ui.lobby?.classList.toggle('ayar-acik', id === 'menu-settings' || id === 'menu-solo'); }

let pendingNet = null;
document.querySelectorAll('#lobby [data-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.init();
    const a = btn.dataset.action;
    if (a === 'create') showMenu('menu-create');
    else if (a === 'join') { showMenu('menu-join'); setTimeout(() => $('join-code').focus(), 50); }
    else if (a === 'solo') showMenu('menu-solo');
    else if (a === 'controls') showMenu('menu-controls');
    else if (a === 'settings') { settings.mount($('settings-lobby')); showMenu('menu-settings'); }
    else if (a === 'back') showMenu('menu-main');
    else if (a === 'cancel') { if (pendingNet) pendingNet.close(); pendingNet = null; showMenu('menu-main'); }
    else if (a === 'join-go') doJoin();
  });
});

document.querySelectorAll('#lobby [data-role]').forEach((btn) => {
  btn.addEventListener('click', () => { audio.init(); doHost(btn.dataset.role); });
});
document.querySelectorAll('#lobby [data-solo]').forEach((btn) => {
  btn.addEventListener('click', () => { audio.init(); startGame('solo', btn.dataset.solo, 1); });
});
document.querySelectorAll('#lobby [data-solo-ch2]').forEach((btn) => {
  btn.addEventListener('click', () => { audio.init(); startGame('solo', btn.dataset.soloCh2, 2); });
});
document.querySelectorAll('#lobby [data-solo-ch3]').forEach((btn) => {
  btn.addEventListener('click', () => { audio.init(); startGame('solo', btn.dataset.soloCh3, 3); });
});
document.querySelectorAll('#lobby [data-solo-ch4]').forEach((btn) => {
  btn.addEventListener('click', () => { audio.init(); startGame('solo', btn.dataset.soloCh4, 4); });
});
document.querySelectorAll('#lobby [data-solo-ch5]').forEach((btn) => {
  btn.addEventListener('click', () => { audio.init(); startGame('solo', btn.dataset.soloCh5, 5); });
});
$('join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') doJoin(); });

// Claude Duet (22.12): tek başına oyunda kaldığın yerden devam (son kontrol noktası tarayıcıda saklanır)
function readSave() { try { const v = JSON.parse(localStorage.getItem('ward9-kayit') || 'null'); return v && v.v === 1 && v.state ? v : null; } catch (e) { return null; } }
function refreshContinue() {
  const b = $('btn-continue'); if (!b) return;
  const sv = readSave();
  b.classList.toggle('hidden', !sv);
  if (sv) $('continue-info').textContent = 'Bölüm ' + sv.chapter + ' · ' + (sv.era === 'past' ? '1986' : '2026') + ' · ' + new Date(sv.at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}
$('btn-continue')?.addEventListener('click', () => {
  const sv = readSave(); if (!sv) return;
  // Bölüm 3'ün geri sayımı: kayıtta kalan süre korunur
  if (sv.state.ch3 && sv.state.ch3.clockStartAt) sv.state.ch3.clockStartAt += Date.now() - sv.at;
  audio.init();
  startGame('solo', sv.era, sv.chapter, { state: sv.state, bat: sv.bat });
  if (sv.cp && sv.cp.chapter === G.chapter && !collides(sv.cp.x, sv.cp.z)) { camera.position.set(sv.cp.x, 1.66, sv.cp.z); G.yaw = sv.cp.yaw; G.checkpoint = sv.cp; }
});
document.querySelector('#lobby [data-action="solo"]')?.addEventListener('click', refreshContinue);

async function doHost(role) {
  const net = new NetSession();
  pendingNet = net;
  G.myRole = role;
  $('host-role').textContent = role === 'past' ? '1986 — GEÇMİŞ' : '2026 — GELECEK';
  $('guest-role').textContent = role === 'past' ? '2026 — GELECEK' : '1986 — GEÇMİŞ';
  $('room-code').textContent = 'WARD-····';
  $('host-status').textContent = 'Oda açılıyor…';
  showMenu('menu-waiting');
  try {
    const code = await net.host(generateRoomCode());
    if (pendingNet !== net) { net.close(); return; }
    $('room-code').textContent = code;
    G.roomCode = code;
  } catch (err) {
    $('host-status').textContent = 'Oda açılamadı: ' + describeNetError(err);
    return;
  }
  net.on('status', (s) => { $('host-status').textContent = s; });
  const sendWelcome = () => net.send({ t: 'welcome', role: role === 'past' ? 'future' : 'past', state: G.state });
  net.on('data', (msg) => { if (msg && msg.t === 'hello') sendWelcome(); });
  net.on('open', () => {
    if (G.playing && G.net === net) {
      // Arkadaşın bağlantısı kopup aynı kodla geri döndü: oyunu yeniden başlatma, durumu gönder
      G.mode = 'online';
      sendWelcome();
      onPartnerBack();
      return;
    }
    pendingNet = null;
    G.net = net;
    setupNetHandlers(net);
    sendWelcome();
    startGame('online', role);
  });
  net.on('error', (err) => { if (!G.playing) $('host-status').textContent = 'Bağlantı hatası: ' + describeNetError(err); });
}

async function doJoin() {
  const raw = $('join-code').value;
  const code = normalizeRoomCode(raw);
  if (code.length !== 9) { $('join-status').textContent = 'Kod WARD-XXXX biçiminde olmalı.'; return; }
  const net = new NetSession();
  pendingNet = net;
  $('join-status').textContent = 'Bağlanılıyor…';
  try {
    await net.join(code);
  } catch (err) {
    $('join-status').textContent = 'Bağlanılamadı: ' + describeNetError(err);
    net.close(); pendingNet = null;
    return;
  }
  pendingNet = null;
  G.net = net;
  G.roomCode = code;
  setupNetHandlers(net);
  // Kurucunun rol bilgisini bekle. Rolü tahmin etmeyiz: iki oyuncu aynı zamana düşmesin.
  let started = false;
  net.on('data', function onWelcome(msg) {
    if (started || !msg || msg.t !== 'welcome') return;
    started = true;
    clearInterval(helloTimer);
    G.state = createFullState();
    if (msg.state) G.state = mergeStates(G.state, msg.state);
    startGame('online', msg.role === 'future' ? 'future' : 'past');
  });
  $('join-status').textContent = 'Bağlandı, oyun başlıyor…';
  let tries = 0;
  net.send({ t: 'hello' });
  const helloTimer = setInterval(() => {
    if (started) { clearInterval(helloTimer); return; }
    if (++tries > 8) {
      clearInterval(helloTimer);
      $('join-status').textContent = 'Oda kurucusundan yanıt gelmedi. İkiniz de sayfayı yenileyip tekrar deneyin.';
      net.close(); if (G.net === net) G.net = null;
      return;
    }
    net.send({ t: 'hello' });
  }, 1500);
}

function setupNetHandlers(net) {
  if (net._gameHandlers) return;
  net._gameHandlers = true;
  net.on('data', (msg) => handleNetMessage(msg));
  net.on('close', () => onPartnerLost());
  net.on('error', (err) => console.warn('net error', err));
  voice.attach(net);
  net.on('open', () => { voice.attach(net); voice.reconnect(); });
}

function onPartnerBack() {
  ui.disconnect.classList.add('hidden');
  ui.partnerHud.classList.remove('off');
  ui.partnerText.textContent = 'Arkadaşın geri bağlandı';
  radioLog('sys', 'Arkadaşın telsize geri döndü.');
}

function onPartnerLost() {
  if (G.mode !== 'online' || !G.playing) return;
  if (!ui.disconnect.classList.contains('hidden')) return;
  G.partner = null;
  ui.partnerHud.classList.add('off');
  ui.partnerText.textContent = 'Arkadaşınla bağlantı kesildi';
  ui.disconnect.classList.remove('hidden');
  document.exitPointerLock?.();
}

// ---------------------------------------------------------------------------
// Oyun başlatma
// ---------------------------------------------------------------------------
function loadChapter(num) {
  const ch = worlds[num] ? num : 1;
  G.chapter = ch;
  G.state.chapter = ch;
  G.endingShown = false;
  G.crouching = false;
  G.modal = null;
  G.cinematic = false;
  $('finale-fade')?.classList.add('hidden'); $('finale-fade')?.classList.remove('on');
  for (const m of [ui.ending, ui.keypad, ui.note, ui.pause]) m.classList.add('hidden');

  // Claude Duet (22.12): eski bölümün dokuları, malzemeleri ve modelleri ekran kartı belleğinden atılsın.
  // Önceden yalnızca geometriler atılıyordu; 5 bölüm boyunca dokular birikip GTX 1060 (3 GB) gibi kartları zorluyordu.
  for (const w of Object.values(worlds)) if (w.root && w.root.children.length) freeGpu(w.root);
  for (const w of Object.values(worlds)) w.clear();
  world = worlds[ch];
  world.state = G.state; // dünya inşa sırasında güncel ortak durumu görsün (rastgele bulmaca değerleri kurucudan)
  stalker.d.world = world;

  // Bölüm 3: 1986 (veya solo) 03:04 -> 03:17 13 dakikalık sayacı başlatır
  if (ch === 3 && (!G.state.ch3 || !G.state.ch3.clockStartAt) && (G.era === 'past' || G.mode === 'solo')) {
    G.state.ch3 = { ...(G.state.ch3 || createChapter3State()), clockStartAt: Date.now(), alarm0313Fired: false };
    syncState();
  }
  if (ui.ch3Clock) ui.ch3Clock.classList.toggle('hidden', ch !== 3);

  world.build(G.era);
  world.applyState(G.state);
  world.createEcho();
  applyExposure();
  applyShadows();
  upgradeSurfaces(world.root);
  postfx.setEra(G.era);
  scape.reset(G.chapter, G.era); crawler.reset(G.chapter, G.era); watcher.reset(G.chapter, G.era); updateStepSurface();
  furnishWorld(world, G.chapter, G.era);
  // jumpscare kafaları bu bölümün ışık düzeniyle önceden derlensin (yoksa ilk jumpscare'de ekran donup kararıyordu)
  for (const ms of [800, 5000, 12000]) setTimeout(() => jumpscare.precompile(), ms);

  const sp = world.spawnPoint();
  camera.position.set(sp.x, 1.66, sp.z);
  G.yaw = sp.yaw; G.pitch = 0;
  G.checkpoint = { chapter: ch, era: G.era, x: sp.x, z: sp.z, yaw: sp.yaw };

  if (ui.objTitle) ui.objTitle.textContent = CHAPTER_INFO[ch].obj;
  updateEraBadge();
  updateObjectives();
  showChapterTitle();
  showEraCard();

  audio.startAmbience(G.era);
  refreshChapterAudio();
  jumpscare.reset();
  stalker.setChapter(ch);
  stalker.reset(G.era);
  leaveLocker(true);
  lockers.build(world, ch, G.era, sp, Object.values(stalker.P.nodes));
  pressure.reset(ch, G.era); setpieces.reset();
  batteries.build(world, ch, G.era, sp, G.batTaken);
  ammoBoxes.build(world, ch, G.era, sp, G.batTaken);
  dropBags.clear();
  gun.drawn = G.era === 'future'; // Yunus: "oyun direkt vermeli" — 2026'da tabanca baştan elde
  if (gun.drawn && !G._gunHint) { G._gunHint = true; setTimeout(() => say(`Tabancan elinde, ${G.ammo} mermi. Sol tık ateş, G ile indir. Vurursan Nöbetçi bir süre yere yığılır; ama silah sesi onu üstüne çeker.`, 6), 8000); }
  attachFrozen();
  toneLeakT = 0; toneLeakCd = 0;

  requestPointerLock();
  if (ch === 5) {
    say(G.era === 'past'
      ? 'Çekirdek odası (1986). Rezonatör sütunu nabız gibi atıyor. Üç çapa, üç güç kolu… Aral\'ın son talimatı burada bir yerde olmalı.'
      : 'Çekirdek odası (2026). Toz havada asılı, kırk yıldır aynı saniyede. Üç çapanın yuvaları boş.', 7);
  } else if (ch === 4) {
    say(G.era === 'past'
      ? 'B4 Tecrit Koğuşu (1986). Floresanlar vızıldıyor, hücrelerin içinden boğuk vuruşlar geliyor. Hemşire istasyonu batıda.'
      : 'B4 Tecrit Koğuşu (2026). Zifiri karanlık. Koridorun sonu çökmüş… ve bir yerde bir hücre kapısı titriyor.', 7);
  } else if (ch === 3) {
    say(G.era === 'past'
      ? 'B3 Kronobiyoloji Laboratuvarı (1986). Saat 03:04… Kırığa tam 13 dakika var! Gözlem holünden 2026\'yı yönlendir.'
      : 'B3 Kronobiyoloji Laboratuvarı (2026). Saat 03:17\'de donmuş. Damlalar havada asılı… üç deney odasının mührünü açmalısın.', 7);
  } else if (ch === 2) {
    say(G.era === 'past'
      ? 'B2 Katı — Arşiv (1986). Asansör kapıları açıldı. Kuru, dar bir dosya labirenti ve eski pompalar…'
      : 'B2 Katı — Su Basmış Arşiv (2026). Asansör yarı yolda sıkıştı; aşağısı karanlık, soğuk ve su dolu…', 6.5);
  } else {
    say(G.era === 'past'
      ? 'Gözlerini açıyorsun. Tarih: 14 Mart 1986, saat 03:17. 9. Koğuş. Çıkış kilitli.'
      : 'Gözlerini açıyorsun. Yıl 2026. Aynı koğuş… kırk yıl sonra. Havada pas ve küf kokusu.', 6);
  }
}

function startGame(mode, role, chapterNum = 1, opts = {}) {
  G.mode = mode;
  G.myRole = role;
  G.era = role;
  if (mode === 'solo') G.state = opts.state ? { ...createFullState(), ...opts.state } : createFullState();
  const targetCh = mode === 'online' ? (G.state.chapter || 1) : chapterNum;
  G.holdingCard = false;
  ch1World.cardHeldLocal = false;
  G.endingShown = false;
  G.playing = true;
  G.paused = false;
  G.elapsed = 0;
  G.battery = 100;
  G.flashOn = true;
  G.spareBat = opts.bat ? Math.max(0, opts.bat.spare | 0) : 1;
  G.batTaken = new Set(opts.bat && Array.isArray(opts.bat.taken) ? opts.bat.taken : []);
  if (opts.bat && typeof opts.bat.battery === 'number') G.battery = Math.max(30, Math.min(100, opts.bat.battery));
  G.locker = null;
  G.ammo = opts.bat && typeof opts.bat.ammo === 'number' ? Math.max(0, opts.bat.ammo | 0) : 3;
  G.stamina = 1; G.winded = 0; gun.drawn = false;

  ui.lobby.classList.add('hidden');
  document.body.classList.add('playing');
  ui.hud.classList.remove('hidden');
  ui.soloHint.classList.toggle('hidden', mode !== 'solo');
  ui.partnerHud.classList.toggle('hidden', mode !== 'online');
  $('voice-hud')?.classList.toggle('hidden', mode !== 'online'); $('voice-hud')?.classList.add('off');
  if ($('voice-text')) $('voice-text').textContent = 'KONUŞMAK İÇİN V BASILI TUT';
  ui.partnerHud.classList.remove('off');
  ui.partnerText.textContent = 'Arkadaşın bağlı · ' + (role === 'past' ? 'O: 1986 GEÇMİŞ' : 'O: 2026 GELECEK');
  ui.radioLog.innerHTML = '';
  radioLog('sys', mode === 'online' ? 'Telsiz bağlandı. [1-4] ile hızlı mesaj gönder.' : 'Tek başına test modu. T ile zaman değiştir.');

  audio.init();
  loadSamples();
  loadChapter(targetCh);
}

// Claude Duet (22.12): bölüm açılış kartı (yıl, tarih, saat) — arkada gölgelendiriciler derlenir, ilk kare takılmaz
const ERA_CARD = {
  1: { past: '14 MART 1986 · 02:41 · KABUL SALONU', future: '14 MART 2026 · 03:17 · KABUL SALONU' },
  2: { past: '14 MART 1986 · 02:52 · B2 ARŞİV', future: '14 MART 2026 · 03:17 · B2 ARŞİV' },
  3: { past: '14 MART 1986 · 03:04 · B3 LABORATUVAR', future: '14 MART 2026 · 03:17 · B3 LABORATUVAR' },
  4: { past: '14 MART 1986 · 03:11 · B4 MÜHÜRLÜ KOĞUŞLAR', future: '14 MART 2026 · 03:17 · B4 MÜHÜRLÜ KOĞUŞLAR' },
  5: { past: '14 MART 1986 · 03:16 · KIRIĞIN KALBİ', future: '14 MART 2026 · 03:17 · KIRIĞIN KALBİ' },
};
let eraCardTimers = [];
function showEraCard() {
  const el = $('era-card'); if (!el) return;
  eraCardTimers.forEach(clearTimeout); eraCardTimers = [];
  const past = G.era === 'past';
  el.classList.remove('hidden', 'fade', 'past', 'future'); el.classList.add(past ? 'past' : 'future');
  $('era-card-year').textContent = past ? '1986' : '2026';
  $('era-card-note').textContent = past ? 'Saatler ilerliyor.' : 'Bütün saatler hâlâ 03:17\'yi gösteriyor.';
  const line = (ERA_CARD[G.chapter] || ERA_CARD[1])[G.era] || '';
  const span = $('era-card-line'); span.textContent = '';
  // daktilo gibi harf harf
  for (let i = 1; i <= line.length; i++) eraCardTimers.push(setTimeout(() => { span.textContent = line.slice(0, i); }, 250 + i * 28));
  eraCardTimers.push(setTimeout(() => { try { renderer.compile(scene, camera); } catch (e) { /* derleme isteğe bağlı */ } }, 80));
  eraCardTimers.push(setTimeout(() => el.classList.add('fade'), 1300 + line.length * 28));
  eraCardTimers.push(setTimeout(() => el.classList.add('hidden'), 2900 + line.length * 28));
}

function showChapterTitle() {
  const info = CHAPTER_INFO[G.chapter] || CHAPTER_INFO[1];
  if (ui.chapterNum) ui.chapterNum.textContent = info.num;
  if (ui.chapterName) ui.chapterName.textContent = info.name;
  ui.chapterTitle.classList.remove('hidden');
  ui.chapterTitle.style.animation = 'none';
  void ui.chapterTitle.offsetWidth;
  ui.chapterTitle.style.animation = '';
  setTimeout(() => ui.chapterTitle.classList.add('hidden'), 5100);
}

function updateEraBadge() {
  const past = G.era === 'past';
  ui.eraBadge.classList.toggle('past', past);
  ui.eraBadge.classList.toggle('future', !past);
  ui.eraYear.textContent = past ? '1986' : '2026';
  ui.eraName.textContent = past ? 'GEÇMİŞ' : 'GELECEK';
}

function returnToLobby() {
  G.playing = false;
  voice.shutdown();
  if (G.net) { G.net.close(); G.net = null; }
  audio.stopAmbience();
  document.exitPointerLock?.();
  for (const m of [ui.pause, ui.ending, ui.disconnect, ui.keypad, ui.note, ui.clickToPlay]) m.classList.add('hidden');
  G.modal = null;
  ui.hud.classList.add('hidden');
  ui.lobby.classList.remove('hidden');
  document.body.classList.remove('playing');
  for (const w of Object.values(worlds)) w.clear();
  world = ch1World; stalker.d.world = world;
  lobbySwapT = 16; setLobbyEra('future');
  showMenu('menu-main');
  G.mode = null;
  G.chapter = 1;
  G.cinematic = false;
  $('finale-fade')?.classList.add('hidden'); $('finale-fade')?.classList.remove('on');
  G.state = createFullState();
  if (ui.ch3Clock) ui.ch3Clock.classList.add('hidden');
  for (const w of Object.values(worlds)) w.clear();
  audio.toneHum?.(false);
  frozen.attach(null);
  world = ch1World;
  stalker.d.world = world;
  stalker.setChapter(1);
  stalker.reset(null);
  scene.fog = null;
}

function requestPointerLock() {
  try {
    const p = canvas.requestPointerLock?.();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}

// ---------------------------------------------------------------------------
// Zaman kayması (solo)
// ---------------------------------------------------------------------------
function shiftTimeline() {
  if (G.mode !== 'solo' || !G.playing || G.modal) return;
  const pos = camera.position.clone();
  G.era = G.era === 'past' ? 'future' : 'past';
  world.state = G.state;
  world.build(G.era);
  world.applyState(G.state);
  world.createEcho();
  applyExposure();
  applyShadows();
  upgradeSurfaces(world.root);
  postfx.setEra(G.era);
  scape.reset(G.chapter, G.era); crawler.reset(G.chapter, G.era); watcher.reset(G.chapter, G.era); updateStepSurface();
  furnishWorld(world, G.chapter, G.era);
  leaveLocker(true);
  { const sp0 = world.spawnPoint(); lockers.build(world, G.chapter, G.era, sp0, Object.values(stalker.P.nodes)); pressure.reset(G.chapter, G.era); batteries.build(world, G.chapter, G.era, sp0, G.batTaken); ammoBoxes.build(world, G.chapter, G.era, sp0, G.batTaken); dropBags.clear(); gun.drawn = G.era === 'future'; }
  // konum aynı kalır; duvar içine düşmemek için güvenli değilse spawn
  camera.position.set(pos.x, 1.66, pos.z);
  if (collides(camera.position.x, camera.position.z)) { const f = nearestFree(camera.position.x, camera.position.z, 2) || world.spawnPoint(); camera.position.set(f.x, 1.66, f.z); }
  stalker.setEra(G.era);
  updateEraBadge();
  updateObjectives();
  audio.timeShift();
  audio.startAmbience(G.era);
  refreshChapterAudio();
  attachFrozen();
  ui.shiftFx.classList.remove('hidden');
  ui.shiftFx.style.animation = 'none'; void ui.shiftFx.offsetWidth; ui.shiftFx.style.animation = '';
  setTimeout(() => ui.shiftFx.classList.add('hidden'), 950);
  say(G.era === 'past' ? '⏳ 1986 — GEÇMİŞ' : '⏳ 2026 — GELECEK', 2.5);
}

// ---------------------------------------------------------------------------
// Durum senkronu
// ---------------------------------------------------------------------------
function syncState() {
  if (G.mode === 'online' && G.net) G.net.send({ t: 'state', state: G.state });
}

// Bölüm 1 durum bayrakları yalnızca false -> true yönünde değişir. Ağdan gelen durumu
// körü körüne üstüne yazmak yerine birleştiririz; iki oyuncu aynı anda bir şey yaparsa
// (ör. ikisi de çıkışa aynı saniyede varırsa) hiçbir ilerleme kaybolmaz.
function mergeDeep(a, b) {
  const out = { ...(a || {}) };
  for (const k of Object.keys(b || {})) {
    const av = out[k], bv = b[k];
    if (typeof bv === 'boolean' || typeof av === 'boolean') out[k] = !!av || !!bv;
    else if (typeof bv === 'number' && typeof av === 'number') out[k] = Math.max(av, bv);
    else if (bv && typeof bv === 'object' && !Array.isArray(bv)) out[k] = mergeDeep(av && typeof av === 'object' ? av : {}, bv);
    else if (bv !== undefined) out[k] = bv;
  }
  return out;
}
// Birleştirme tabanı: rastgele sayılar (Bölüm 4 frekansı) Math.max ile kurucunun değerini ezmesin
function createMergeBase() { const b = createFullState(); b.ch4.freqIndex = 0; return b; }
function mergeStates(a, b) { return mergeDeep(mergeDeep(createMergeBase(), a), b); }
function isPlainObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
// Yerel yama: eksik alanları varsayılanla doldurur, var olanları olduğu gibi yazar (geri alınabilir değerler için)
function withDefaults(base, s) {
  const out = { ...base, ...(s || {}) };
  for (const k of Object.keys(base)) if (isPlainObj(base[k]) && isPlainObj(out[k])) out[k] = withDefaults(base[k], out[k]);
  return out;
}
function orArr(a, b) {
  const n = Math.max((a && a.length) || 0, (b && b.length) || 0);
  const o = []; for (let i = 0; i < n; i++) o.push(!!(a && a[i]) || !!(b && b[i]));
  return o;
}
// Bölüm 4–5 ağ yarışları (Claude Duet): tek tarafın yazdığı alanlar ve iki konsol seçimi
function protectCh45(prev, incoming) {
  const mine = G.era === 'past' ? 'past' : 'future', other = mine === 'past' ? 'future' : 'past';
  const p4 = prev.ch4 || {}, i4 = (incoming && incoming.ch4) || {};
  if (G.state.ch4) {
    const c4 = { ...G.state.ch4 };
    if (mine === 'past') { if (Array.isArray(p4.cellsOpen)) c4.cellsOpen = p4.cellsOpen; if (typeof p4.dialIndex === 'number') c4.dialIndex = p4.dialIndex; }
    else { if (Array.isArray(i4.cellsOpen)) c4.cellsOpen = i4.cellsOpen; if (typeof i4.dialIndex === 'number') c4.dialIndex = i4.dialIndex; }
    G.state.ch4 = c4;
  }
  const p5 = prev.ch5 || {}, i5 = (incoming && incoming.ch5) || {};
  if (G.state.ch5) {
    const c5 = { ...G.state.ch5 };
    c5.anchorPower = orArr(p5.anchorPower, i5.anchorPower);
    c5.rodTaken = orArr(p5.rodTaken, i5.rodTaken);
    c5.anchorRod = orArr(p5.anchorRod, i5.anchorRod);
    const ps = p5.splitCount || 0, is = i5.splitCount || 0;
    const pc = p5.choice || {}, ic = i5.choice || {};
    if (is > ps) c5.choice = { past: ic.past || '', future: ic.future || '' };          // öbür taraf "ayrıldınız" dedi: seçimler sıfırlandı
    else if (is < ps) c5.choice = { past: pc.past || '', future: pc.future || '' };     // eski mesaj
    else c5.choice = { [mine]: pc[mine] || '', [other]: ic[other] || pc[other] || '' };
    c5.ending = p5.ending || i5.ending || '';
    G.state.ch5 = c5;
  }
}

function applyGameState(newState, fromNet = false) {
  const prev = G.state;
  const base = createFullState();
  G.state = fromNet ? mergeStates(prev, newState) : withDefaults(base, newState);
  // Ağ yarışlarına karşı (Claude Duet + Goji B3):
  // 1) Yalnızca 1986'nın yazdığı alanlar: 1986 kendi değerini korur, 2026 ise 1986'dan gelen kesin değeri alır
  //    (mergeDeep'teki || / Math.max yüzünden sleepFactor, toneOn, lightOn geri alınamaz olmasın).
  if (fromNet && G.era === 'past') {
    if (Array.isArray(prev.levers)) G.state.levers = prev.levers;
    if (prev.ch2 && Array.isArray(prev.ch2.shelfPos) && G.state.ch2) G.state.ch2 = { ...G.state.ch2, shelfPos: prev.ch2.shelfPos };
    if (prev.ch3 && G.state.ch3) {
      G.state.ch3 = {
        ...G.state.ch3,
        clockStartAt: prev.ch3.clockStartAt || G.state.ch3.clockStartAt,
        sleepFactor: prev.ch3.sleepFactor,
        toneOn: prev.ch3.toneOn,
        lightOn: prev.ch3.lightOn,
        resonatorInput: { ...(G.state.ch3.resonatorInput || {}), past: prev.ch3.resonatorInput?.past || [] },
      };
    }
  } else if (fromNet && G.era === 'future' && newState && newState.ch3 && G.state.ch3) {
    G.state.ch3 = {
      ...G.state.ch3,
      sleepFactor: newState.ch3.sleepFactor !== undefined ? newState.ch3.sleepFactor : G.state.ch3.sleepFactor,
      toneOn: newState.ch3.toneOn !== undefined ? !!newState.ch3.toneOn : G.state.ch3.toneOn,
      lightOn: newState.ch3.lightOn !== undefined ? !!newState.ch3.lightOn : G.state.ch3.lightOn,
      resonatorInput: { ...(G.state.ch3.resonatorInput || {}), future: prev.ch3?.resonatorInput?.future || [] },
    };
  }
  if (fromNet) protectCh45(prev, newState);
  // 2) İki taraf kolu aynı anda çekerse ikisi de "öbürü henüz çekmedi" sanabilir: birleşen durumdan türet.
  if (G.state.ch2 && G.state.ch2.vaultSync && G.state.ch2.vaultSync.past && G.state.ch2.vaultSync.future && !G.state.ch2.vaultSyncRevealed) {
    G.state.ch2 = { ...G.state.ch2, vaultSyncRevealed: true };
  }
  if (G.state.ch3 && !G.state.ch3.resonatorDone) {
    const o = G.state.ch3.resonatorOrder;
    const ri = G.state.ch3.resonatorInput || {};
    if (orderMatches(ri.past, o) && orderMatches(ri.future, o)) {
      G.state.ch3 = { ...G.state.ch3, resonatorDone: true };
    }
  }
  // Bölüm 4: iki zaman da kapak çarkını çevirdiyse kapak açıktır (aynı anda basma yarışı)
  if (G.state.ch4 && G.state.ch4.hatchPress && G.state.ch4.hatchPress.past && G.state.ch4.hatchPress.future && !G.state.ch4.hatchOpen) {
    G.state.ch4 = { ...G.state.ch4, hatchOpen: true };
  }
  // Bölüm 5: iki seçim de geldiyse sonucu birleşen durumdan hesapla (iki taraf da aynı sonucu bulur)
  if (G.state.ch5 && !G.state.ch5.ending) {
    const res = resolveChoice(G.state.ch5);
    if (res) G.state.ch5 = { ...G.state.ch5, ...res };
  }
  world.cardHeldLocal = G.holdingCard;
  world.applyState(G.state);

  // durum geçişlerine göre ses / olaylar
  if (!prev.generatorUnlocked && G.state.generatorUnlocked) { audio.doorUnlock(); say('Jeneratör odasının kilidi açıldı. Kapı aralandı.', 4); jumpscare.tension += 0.2; }
  if (!prev.powerOn && G.state.powerOn) { audio.breakerClack(); say('Elektrik geldi! Zaman kasasının kilidi çözüldü.', 4); setTimeout(() => jumpscare.scripted('power', { kind: 'flicker', intensity: 0.6 }), 2500); }
  if (!prev.cardPlaced && G.state.cardPlaced) { audio.lockerClank(); say(G.era === 'past' ? 'Kartı zaman kasasına bıraktın. Kırk yıl sonra biri onu bulacak…' : 'Zaman kasasının içinde bir şey belirdi… paslı bir kart.', 5); }
  if (!prev.cardTaken && G.state.cardTaken) { audio.pickup(); }
  if (!prev.blastOpen && G.state.blastOpen) {
    audio.heavyDoor();
    say('Karantina kapısı ağır ağır açılıyor…', 4);
    setTimeout(() => jumpscare.scripted('blast', { kind: 'face', intensity: 1, ignoreGap: true }), 1800);
  }
  const pc2 = prev.ch2 || {};
  const c2 = G.state.ch2 || {};
  if (!pc2.valveOpen && c2.valveOpen && G.chapter === 2) {
    audio.heavyDoor();
    // Claude Duet: 1986'da pompa gürler ve Nöbetçi bu zamana 20 sn sızar; 2026'da su sesi kesilir
    if (G.era === 'past') { audio.pumpRunning?.(true); setTimeout(() => { if (G.chapter === 2 && G.era === 'past') stalker.leak(20); }, 2500); }
    else audio.setChapterAmbience?.(2, 'future', { drained: true });
    say(G.era === 'future' ? 'Pompa gürültüsü yankılandı… diz boyu su hızla çekiliyor! Büyük Kasa yolu açıldı!' : 'Tahliye vanası açık, pompa gürlüyor!', 5);
  }
  if (!pc2.vaultSyncRevealed && c2.vaultSyncRevealed && G.chapter === 2) {
    world.blackout = 2.6; G.flickerT = 2.6;
    audio.screech(0.65);
    say('İKİ ZAMAN EŞLENDİ! Kasa ekranında 3. kombinasyon parçası belirdi: [ ' + c2.combo[2] + ' ]', 6);
  }
  if (!pc2.vaultOpen && c2.vaultOpen && G.chapter === 2) {
    audio.heavyDoor();
    say('Büyük Zaman Kasası ağır ağır açılıyor… Çekirdek koridoru önünüzde!', 5);
  }
  const pc3 = prev.ch3 || {};
  const c3 = G.state.ch3 || {};
  if (G.chapter === 3) {
    if ((c3.intercomCount || 0) > (pc3.intercomCount || 0) && G.era === 'future') {
      audio.radioStatic(0.5);
      say('İnterkom hoparlöründen 1986\'nın sesi yankılandı…', 4);
    }
    if (!pc3.lightOn && c3.lightOn && G.era === 'future') {
      jumpscare.scripted('ch3FirstLight', { kind: 'flicker', intensity: 0.85, ignoreGap: true });
      say('Işık Odası\'ndaki halojenler aniden parladı! Bir anlığına masanın yanında bir gölge seçtin…', 5);
    }
    if (!pc3.resonatorDone && c3.resonatorDone) {
      audio.heavyDoor();
      say('Rezonatör zırhlı kapısı ağır ağır açılıyor… Çekirdek Ön Odası önünüzde!', 5.5);
    }
    // Claude Duet: ton jeneratörü iki zamanda da duyulur (2026'da boğuk), interkom gecikmeli yankı yapar
    if (!!pc3.toneOn !== !!c3.toneOn) audio.toneHum?.(!!c3.toneOn, G.era);
    if ((c3.intercomCount || 0) > (pc3.intercomCount || 0)) audio.intercomEcho?.();
    if (G.era === 'future' && !pc3.toneOn && c3.toneOn) say('Duvarların içinden ince, titreyen bir ton yükseldi… Laboratuvarda bir şey o sese döndü.', 4.5);
  }
  const pc4 = prev.ch4 || {};
  const c4 = G.state.ch4 || {};
  if (G.chapter === 4) {
    if ((c4.wrongCells || 0) > (pc4.wrongCells || 0) && G.era === 'future') {
      audio.distantScream(); world.blackout = 1.4; G.flickerT = 1.4; jumpscare.tension += 0.25;
      say('Kırk yıl öncesinden bir çığlık… hemşire istasyonu tarafında bir şey kımıldadı.', 4.5);
    }
    if (G.era === 'future' && !(pc4.cellsOpen || [])[TARGET_CELL] && (c4.cellsOpen || [])[TARGET_CELL]) {
      audio.heavyDoor(); say('Koridorda paslı bir kapı kendiliğinden aralandı: Hücre 4. Sanki kırk yıldır açıkmış gibi.', 4.5);
      // tempo (23.12): kapı açılınca koridorun ucunda biri dikilir
      setTimeout(() => { if (G.chapter === 4) jumpscare.scripted('ch4Cell4', { kind: 'apparition', intensity: 0.6, ignoreGap: true }); }, 3500);
    }
    if (G.era === 'future' && !pc4.fanOff && c4.fanOff) {
      audio.creak(0.5); say('Bakım odasından metal bir gıcırtı… pervanenin paslı kanatları bir anda yer değiştirdi.', 4.5);
      setTimeout(() => { if (G.chapter === 4) jumpscare.scripted('ch4Fan', { kind: 'tease', ignoreGap: true }); }, 6000); // kulağının dibinde bir nefes
    }
    if (G.era === 'past' && !pc4.fanOff && c4.fanOff) audio.fanRunning?.(false);
    if (G.era === 'past' && !pc4.cell0Open && c4.cell0Open) {
      audio.heavyDoor(); jumpscare.scripted('ch4Cell0', { kind: 'shadow', intensity: 0.8, ignoreGap: true });
      say('Koridorun sonunda Hücre 0\'ın kapısı kendi kendine kaydı. İçeriden kimse çıkmadı… ama biri kolu çekti.', 5.5);
    }
    if (G.era === 'past' && !pc4.crawled && c4.crawled) audio.muffledKnock?.(0.4, 0.6);
    if (!pc4.hatchOpen && c4.hatchOpen) {
      audio.heavyDoor(); world.blackout = 1.8; G.flickerT = 1.8;
      setTimeout(() => jumpscare.scripted('ch4Hatch', { kind: 'face', intensity: 0.9, ignoreGap: true }), 2200);
      say('Kapak iki zamanda birden açıldı! Aşağıdan mavi bir ışık ve… bir nefes. Kapağın üstüne basıp inin.', 6);
    }
  }
  const pc5 = prev.ch5 || {};
  const c5 = G.state.ch5 || {};
  if (G.chapter === 5) {
    const ns = anchorsStable(c5), ps = anchorsStable(pc5);
    if (ns > ps) {
      audio.heavyDoor(); world.blackout = 1.3; G.flickerT = 1.3; jumpscare.tension += 0.2;
      const msg = { 1: 'Çapa kararlı (1/3). Çekirdeğin ışığı güçlendi… ve sütunun ardında biri doğruldu.', 2: 'Çapa kararlı (2/3). Çekirdek çığlık atar gibi uğulduyor. Orhan artık tamamen uyanık. KOŞ!', 3: 'Üç çapa kararlı! İki konsol yandı: DURDUR ve UYU, ORHAN. Telsizden konuşun, birlikte seçin.' };
      say(msg[ns] || msg[3], 6);
      // her kararlı çapa Orhan'ı biraz daha uyandırır: 1. ve 3. çapa onu 1986'ya da sızdırır
      if ((ns === 1 || ns === 3) && G.era === 'past') setTimeout(() => { if (G.chapter === 5 && G.era === 'past') stalker.leak(ns === 3 ? 22 : 16); }, 2200);
      // tempo (23.12): üçüncü çapa kararlı olunca finalin doruğu — Selena iki zamanda da karşına dikilir
      if (ns === 3) setTimeout(() => { if (G.chapter === 5 && !(G.state.ch5 || {}).ending) jumpscare.scripted('ch5Selena', { kind: 'face', intensity: 1, ignoreGap: true, variant: G.era === 'past' ? 5 : 4 }); }, 4200);
    }
    if (fromNet && (c5.splitCount || 0) > (pc5.splitCount || 0) && !c5.ending) {
      world.blackout = 2.5; G.flickerT = 2.5; audio.screech(0.8);
      say('İki zaman iki farklı emir verdi. Çekirdek çatırdadı! Bir şansınız daha var — birlikte seçin.', 6);
      const sc = c5.splitCount || 0; setTimeout(() => { if (G.chapter === 5) jumpscare.scripted('ch5Split' + sc, { kind: 'face', intensity: 1, ignoreGap: true }); }, 1600);
    }
    const other = G.era === 'past' ? 'future' : 'past';
    if (fromNet && !(pc5.choice || {})[other] && (c5.choice || {})[other] && !c5.ending) {
      audio.radioStatic(0.6);
      say('Telsizde cızırtı: kırk yıl öteden bir konsola basıldı. Hangisi? Sor.', 5);
    }
  }
  // Bölüm geçişi: iki oyuncu da hazırsa ya da paylaşılan durum ileri bir bölümdeyse oraya geç
  let targetCh = G.state.chapter || 1;
  for (let n = 2; n <= LAST_CHAPTER; n++) {
    const r = G.state['readyCh' + n];
    if (r && r.past && r.future) targetCh = Math.max(targetCh, n);
  }
  if (G.playing && targetCh > G.chapter && worlds[targetCh]) {
    G.state.chapter = targetCh;
    loadChapter(targetCh);
    return;
  }
  updateObjectives();
  checkEnding();
}

function handleNetMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  switch (msg.t) {
    case 'welcome':
      if (!G.playing) break; // ilk karşılama doJoin içinde işlenir
      if (msg.state) applyGameState(msg.state, true);
      // bizde onda olmayan ilerleme varsa geri gönder (yeniden bağlanma durumu)
      syncState();
      break;
    case 'pos':
      G.partner = msg;
      G.partnerSeen = performance.now();
      break;
    case 'state':
      applyGameState(msg.state, true);
      break;
    case 'creature':
      stalker.onNet(msg);
      if (msg.caught) radioLog('them', '(çığlık… sonra cızırtı)');
      break;
    case 'radio':
      radioLog('them', msg.text);
      audio.radioStatic(0.5);
      break;
    case 'scare':
      // arkadaşının tetiklediği korku olayı: daha hafif bir yankı
      if (Math.random() < 0.5) jumpscare.trigger({ kind: 'flicker', intensity: 0.5, broadcast: false });
      else audio.distantBang();
      break;
    case 'hello':
      syncState();
      break;
  }
}

// ---------------------------------------------------------------------------
// Etkileşimler (bulmaca mantığı)
// ---------------------------------------------------------------------------
const game = {
  say,
  showNote,
  // Dünya nesnelerinin ortak durumu değiştirmesi için (Claude Duet eklemeleri bunu kullanır)
  patch(obj) {
    applyGameState({ ...G.state, ...obj });
    syncState();
    updateInventory();
  },
  patchCh2(obj) {
    applyGameState({ ...G.state, ch2: { ...(G.state.ch2 || createChapter2State()), ...obj } });
    syncState();
    updateInventory();
  },
  patchCh3(obj) {
    applyGameState({ ...G.state, ch3: { ...(G.state.ch3 || createChapter3State()), ...obj } });
    syncState();
    updateInventory();
  },
  patchCh4(obj) {
    applyGameState({ ...G.state, ch4: { ...(G.state.ch4 || createChapter4State()), ...obj } });
    syncState();
    updateInventory();
  },
  patchCh5(obj) {
    applyGameState({ ...G.state, ch5: { ...(G.state.ch5 || createChapter5State()), ...obj } });
    syncState();
    updateInventory();
  },
  // Dünya oyuncuyu başka bir noktaya taşır (ör. Bölüm 4 havalandırma kanalı)
  teleport(x, z, yaw, crouch = false) {
    G.crouching = !!crouch;
    camera.position.set(x, crouch ? 0.98 : 1.66, z);
    if (typeof yaw === 'number') G.yaw = yaw;
    G.pitch = 0;
  },
  openVaultKeypad() {
    openKeypad('ch2');
  },
  triggerCh2Scare(id, kind = 'shadow', intensity = 0.85) {
    jumpscare.scripted(id, { kind, intensity, ignoreGap: true });
  },
  triggerCh3Scare(id, kind = 'shadow', intensity = 0.85) {
    jumpscare.scripted(id, { kind, intensity, ignoreGap: true });
  },
  pickCard() {
    const s = G.state;
    if (G.era === 'future') {
      say(s.cardPlaced ? 'Masanın üstünde kartın bıraktığı temiz bir iz var. Gerisi toz.' : 'Masa boş. Kart burada değil — belki hiç buraya geri konmadı.', 4);
      return;
    }
    if (s.cardPlaced) { say('Anahtar kart zaman kasasında.', 3); return; }
    if (G.holdingCard) return;
    G.holdingCard = true;
    world.cardHeldLocal = true;
    world.applyState(s);
    audio.pickup();
    say('Anahtar kartı aldın. Üstünde "9-K / KARANTİNA" yazıyor.', 4);
    updateInventory();
  },
  useKeypad() {
    const s = G.state;
    if (s.generatorUnlocked) { say('Kilit zaten açık.', 2.5); return; }
    if (G.era === 'future') { audio.denied(); say('Tuş takımının ekranı kırık, içinden kablolar sarkıyor. Bu kilit 1986\'da açılmalı.', 4.5); return; }
    openKeypad();
  },
  useBreaker() {
    const s = G.state;
    if (s.powerOn) { say('Ana şalter zaten açık.', 2.5); return; }
    if (G.era === 'future') { audio.denied(); say('Şalter kolu paslanmış ve kaynamış. Onu ancak geçmişte biri kaldırabilir.', 4.5); return; }
    if (!leversCorrect(s)) {
      audio.breakerClack(); setTimeout(() => audio.denied(), 250);
      jumpscare.trigger({ kind: 'flicker', intensity: 0.4, broadcast: false });
      say('Şalter kalkıyor… bir kıvılcım, ve kol geri düşüyor. Soldaki dört sigorta kolu yanlış konumda.', 5);
      return;
    }
    applyGameState({ ...s, powerOn: true });
    syncState();
  },
  useLocker() {
    const s = G.state;
    if (!s.powerOn) { audio.denied(); say('Zaman kasası kilitli. Kilidin üstündeki lamba sönük — elektrik yok.', 4); return; }
    if (G.era === 'past') {
      if (s.cardPlaced) { say('Kart kasanın içinde, karanlıkta parlıyor.', 3); return; }
      if (!G.holdingCard) { say('Kasa açık ve boş. Koyacak bir şeyin yok — resepsiyondaki anahtar kart?', 4.5); return; }
      G.holdingCard = false;
      world.cardHeldLocal = false;
      applyGameState({ ...s, cardPlaced: true });
      syncState();
      updateInventory();
      return;
    }
    // 2026
    if (s.cardTaken) { say('Kasa boş.', 2.5); return; }
    if (!s.cardPlaced) { say('Kasa açık ama boş. Kırk yıl önce biri buraya bir şey bırakmalıydı…', 4.5); return; }
    applyGameState({ ...s, cardTaken: true });
    syncState();
    say('Paslı anahtar kartı aldın. Yazılar hâlâ okunuyor: "9-K / KARANTİNA".', 4.5);
    updateInventory();
  },
  useReader() {
    const s = G.state;
    if (s.blastOpen) { say('Kapı açık.', 2); return; }
    if (G.era === 'past') { audio.denied(); say(s.powerOn ? 'Okuyucu kart bekliyor. Ama kart… sen onu kasaya bıraktın. Bu kapı senin zamanında açılmayacak.' : 'Kart okuyucuda elektrik yok.', 5); return; }
    if (!s.cardTaken) { audio.denied(); say('Kart okuyucu kırmızı yanıyor. Bir anahtar kart gerekli.', 3.5); return; }
    applyGameState({ ...s, blastOpen: true });
    syncState();
  },
};

function submitKeypad() {
  const s = G.state;
  if (G.keypadMode === 'ch2') {
    const target = (s.ch2 && Array.isArray(s.ch2.combo)) ? s.ch2.combo.join('') : '';
    if (target && G.keypadEntry === target) {
      audio.keypadResult(true);
      ui.keypadDisplay.textContent = 'AÇIK';
      setTimeout(() => closeModal(), 700);
      game.patchCh2({ vaultOpen: true });
    } else {
      audio.keypadResult(false);
      ui.keypadDisplay.classList.add('err');
      ui.keypadDisplay.textContent = 'HATA';
      setTimeout(() => { ui.keypadDisplay.classList.remove('err'); G.keypadEntry = ''; renderKeypad(); }, 800);
    }
    return;
  }
  if (G.keypadEntry === SECURITY_CODE) {
    audio.keypadResult(true);
    ui.keypadDisplay.textContent = 'AÇIK';
    setTimeout(() => closeModal(), 700);
    applyGameState({ ...s, generatorUnlocked: true });
    syncState();
  } else {
    audio.keypadResult(false);
    ui.keypadDisplay.classList.add('err');
    ui.keypadDisplay.textContent = 'HATA';
    G.state.keypadFails = (G.state.keypadFails || 0) + 1;
    setTimeout(() => { ui.keypadDisplay.classList.remove('err'); G.keypadEntry = ''; renderKeypad(); }, 800);
    if (G.state.keypadFails >= 2) jumpscare.scripted('keypadFail', { kind: 'shadow', intensity: 0.7 });
  }
}

function renderKeypad() {
  const e = G.keypadEntry;
  if (G.keypadMode === 'ch2') {
    ui.keypadDisplay.textContent =
      (e[0] ?? '_') + (e[1] ?? '_') + '-' + (e[2] ?? '_') + (e[3] ?? '_') + '-' + (e[4] ?? '_') + (e[5] ?? '_');
  } else {
    ui.keypadDisplay.textContent = [0, 1, 2, 3].map((i) => e[i] ?? '_').join(' ');
  }
}

function openKeypad(mode = 'ch1') {
  G.keypadMode = mode;
  G.modal = 'keypad';
  G.keypadEntry = '';
  if (ui.keypadLabel) {
    ui.keypadLabel.textContent = mode === 'ch2'
      ? 'BÜYÜK ZAMAN KASASI · 6 HANELİ KOMBİNASYON'
      : 'JENERATÖR ODASI · GÜVENLİK KİLİDİ';
  }
  renderKeypad();
  ui.keypad.classList.remove('hidden');
  document.exitPointerLock?.();
}
function closeModal() {
  G.modal = null;
  ui.keypad.classList.add('hidden');
  ui.note.classList.add('hidden');
  requestPointerLock();
}

ui.keypad.querySelectorAll('button[data-k]').forEach((b) => {
  b.addEventListener('click', () => keypadPress(b.dataset.k));
});
function keypadPress(k) {
  if (G.modal !== 'keypad') return;
  if (k === 'C') { G.keypadEntry = ''; audio.keypadBeep(false); renderKeypad(); }
  else if (k === 'OK') submitKeypad();
  else {
    const maxLen = G.keypadMode === 'ch2' ? 6 : 4;
    if (G.keypadEntry.length < maxLen) {
      G.keypadEntry += k; audio.keypadBeep(true); renderKeypad();
      if (G.keypadEntry.length === maxLen) setTimeout(submitKeypad, 250);
    }
  }
}

function showNote(title, body) {
  G.modal = 'note';
  ui.noteTitle.textContent = title;
  ui.noteBody.textContent = body;
  ui.note.classList.remove('hidden');
  audio.pickup();
  document.exitPointerLock?.();
}

let subtitleTimer = null;
// Claude Duet (22.12): ses altyazıları — yönüyle birlikte (Ayarlar → Ses altyazıları)
let subLast = {};
function soundSub(text, dir, dist) {
  if (!text || !settings.get('subtitles') || !G.playing) return;
  const now = performance.now();
  if (subLast[text] && now - subLast[text] < 6000) return;
  subLast[text] = now;
  const box = $('sound-subs'); if (!box) return;
  const el = document.createElement('div');
  let arrow = '';
  if (dir === 'arkanda') arrow = 'arkanda';
  else if (typeof dir === 'number') arrow = dir < -0.35 ? '◀' : dir > 0.35 ? '▶' : '';
  if (arrow === 'arkanda') { el.textContent = text + ' '; const d = document.createElement('span'); d.className = 'dir'; d.textContent = '· arkanda'; el.appendChild(d); }
  else if (arrow === '◀') { const d = document.createElement('span'); d.className = 'dir'; d.textContent = '◀'; el.appendChild(d); el.appendChild(document.createTextNode(text)); }
  else if (arrow === '▶') { el.textContent = text; const d = document.createElement('span'); d.className = 'dir'; d.textContent = '▶'; el.appendChild(d); }
  else el.textContent = text;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.classList.add('out'), 3200);
  setTimeout(() => el.remove(), 3900);
}

// Claude Duet (22.12): oyun içi sesli sohbet — V basılı tut, konuş (temiz ses; Yunus'un isteği)
const voice = new VoiceRadio({
  audio,
  getNet: () => G.net,
  volume: () => settings.get('volume'),
  onState: (st) => {
    const hud = $('voice-hud'); if (!hud) return;
    hud.classList.toggle('hidden', G.mode !== 'online');
    hud.classList.toggle('off', !st.on);
    const t = $('voice-text');
    const errs = { 'izin-yok': 'MİKROFON İZNİ VERİLMEDİ', 'desteklenmiyor': 'TARAYICI MİKROFONU DESTEKLEMİYOR', 'bagli-degil': 'ARKADAŞIN BAĞLI DEĞİL', hata: 'MİKROFON AÇILAMADI' };
    if (t) t.textContent = st.err ? errs[st.err] || 'MİKROFON AÇILAMADI' : st.on ? 'KONUŞUYORSUN' : st.hearing && voice.remoteLevel > 0.08 ? 'ARKADAŞIN KONUŞUYOR' : 'KONUŞMAK İÇİN V BASILI TUT';
    hud.classList.toggle('hearing', !st.on && voice.remoteLevel > 0.08);
    if (st.on && !G._voiceTold && G.era === 'future') { G._voiceTold = true; say('Arkadaşın seni duyuyor… ama yüksek sesle konuşursan Nöbetçi de duyabilir.', 5); }
  },
  onLoud: () => {
    if (G.era !== 'future' || !G.playing) return;
    if (stalker.hearAt && stalker.hearAt(camera.position.x, camera.position.z)) soundSub('[Nöbetçi sesini duydu]', null);
  },
});

// Claude Duet (22.12): kontrol noktaları — yakalanınca bölüm başına değil son kontrol noktasına dönülür
function saveCheckpoint(show = true) {
  if (!G.playing) return;
  const p = camera.position;
  if (stalker.state === 'chase') return; // kovalanırken kaydetme
  G.checkpoint = { chapter: G.chapter, era: G.era, x: p.x, z: p.z, yaw: G.yaw };
  if (show) {
    const el = $('checkpoint-toast');
    if (el) { el.classList.add('hidden'); void el.offsetWidth; el.classList.remove('hidden'); clearTimeout(saveCheckpoint._t); saveCheckpoint._t = setTimeout(() => el.classList.add('hidden'), 3100); }
  }
  if (G.mode === 'solo') {
    try { localStorage.setItem('ward9-kayit', JSON.stringify({ v: 1, chapter: G.chapter, era: G.era, state: G.state, cp: G.checkpoint, at: Date.now(), bat: { battery: G.battery, spare: G.spareBat, taken: [...G.batTaken], ammo: G.ammo } })); } catch (e) {}
  }
}

function say(text, seconds = 3.5) {
  ui.subtitle.textContent = text;
  ui.subtitle.classList.remove('hidden');
  clearTimeout(subtitleTimer);
  subtitleTimer = setTimeout(() => ui.subtitle.classList.add('hidden'), seconds * 1000);
}

// ---------------------------------------------------------------------------
// Telsiz
// ---------------------------------------------------------------------------
const RADIO_MSGS = {
  1: 'Kodu buldum!',
  2: 'Buraya gel!',
  3: 'Bir şey duydum!',
  4: 'Tamam, anlaşıldı.',
};
function sendRadio(n) {
  const text = RADIO_MSGS[n];
  if (!text) return;
  radioLog('me', text);
  audio.radioStatic(0.35);
  if (G.mode === 'online' && G.net) G.net.send({ t: 'radio', text });
}
function radioLog(who, text) {
  const d = document.createElement('div');
  d.className = who;
  d.textContent = (who === 'me' ? 'SEN: ' : who === 'them' ? 'ARKADAŞIN: ' : '') + text;
  ui.radioLog.appendChild(d);
  while (ui.radioLog.children.length > 5) ui.radioLog.removeChild(ui.radioLog.firstChild);
}

// ---------------------------------------------------------------------------
// Görev listesi & envanter
// ---------------------------------------------------------------------------
function updateObjectives() {
  const s = G.state;
  const c2 = s.ch2 || createChapter2State();
  const c3 = s.ch3 || createChapter3State();
  const c4 = s.ch4 || createChapter4State();
  const c5 = s.ch5 || createChapter5State();
  const stable = anchorsStable(c5);
  const items = G.chapter === 5 ? [
    { text: 'Odanın nişlerinden üç rezonans çubuğunu topla', who: 'future', done: c5.rodTaken.every(Boolean) },
    { text: 'Üç çapanın güç kolunu kaldır', who: 'past', done: c5.anchorPower.every(Boolean) },
    { text: 'Çubukları çapalara tak', who: 'future', done: c5.anchorRod.every(Boolean) },
    { text: `Üç çapayı iki zamanda kararlı yap (${stable}/3) — her çapa Orhan'ı biraz daha uyandırır`, who: null, done: stable === 3 },
    { text: 'Telsizden konuşun: DURDUR mu, UYU ORHAN mı? İkiniz de aynı konsolu seçin', who: null, done: !!c5.ending },
  ] : G.chapter === 4 ? [
    { text: 'Kilit panosunun çürümüş lejantından Hücre 4\'ün rengini oku, geçmişe söyle', who: 'future', done: c4.legendRead || c4.cellsOpen[TARGET_CELL] },
    { text: 'Hemşire istasyonunda o renkteki şalteri çevir (yanlış şalter başka hücreyi açar!)', who: 'past', done: c4.cellsOpen[TARGET_CELL] },
    { text: 'Hücre 4\'ün duvarına kazınmış frekansı oku', who: 'future', done: c4.freqRead },
    { text: 'Bakım odasında havalandırma pervanesini durdur', who: 'past', done: c4.fanOff },
    { text: 'Kanaldan sürünüp Hücre 0\'ın acil kilidini içeriden çek', who: 'future', done: c4.cell0Open },
    { text: 'Hücre 0\'daki rezonans kadranını o frekansa getir ve kapak çarkını çevir', who: 'past', done: c4.hatchPress.past || c4.hatchOpen },
    { text: 'Kapak çarkını 2026\'da da çevir', who: 'future', done: c4.hatchPress.future || c4.hatchOpen },
    { text: 'İkiniz de kapaktan aşağı inin', who: null, done: c4.hatchOpen && c4.reachedHeart.past && c4.reachedHeart.future },
  ] : G.chapter === 3 ? [
    { text: 'Uyku Odası zaman çarpanını ×2 yapıp 2026\'daki donmuş şişeyi düşür', who: 'past', done: c3.sleepFactor === 2 || c3.sleepPassed },
    { text: 'Uyku Odası\'ndan geçip zaman rölesini etkinleştir', who: 'future', done: c3.sleepPassed },
    { text: 'Ton jeneratörünü aç ve Ses Odası akustik mührünü kilitle', who: null, done: c3.soundPassed },
    { text: 'Işık Odası halojenini aç ve karanlık odadaki optik kilidi etkinleştir', who: null, done: c3.lightPassed },
    { text: 'Rezonatördeki 3 kolu iki zamanda da 1986 sırasıyla çek', who: null, done: c3.resonatorDone },
    { text: '03:17\'den önce Çekirdek Ön Odası\'na ulaşın', who: null, done: c3.resonatorDone && c3.reachedChamber.past && c3.reachedChamber.future },
  ] : G.chapter === 2 ? [
    { text: 'Kartotekste Denek 0 raf numarasını oku, geçmişe söyle', who: 'future', done: c2.cardCatalogRead || c2.shelfFileTaken },
    { text: 'Doğru raftan Denek 0 dosyasını al (1. kombinasyon parçası)', who: 'past', done: c2.shelfFileTaken },
    { text: '2026 enkazına göre raylı rafları kaydırıp yolu aç', who: 'past', done: racksSolved(c2) },
    { text: 'Aral\'ın bandını metal zaman kutusuna koy', who: 'past', done: c2.tapeBoxed },
    { text: 'Bandı masadaki oynatıcıda dinle (2. kombinasyon parçası)', who: 'future', done: c2.tapeHeard },
    { text: 'Pompa kapısını demir çubukla bloke et ve tahliye vanasını aç', who: 'past', done: c2.valveOpen },
    { text: 'Büyük Kasa\'da iki zaman eşzamanlı kolu çeksin (3. parça)', who: null, done: c2.vaultSyncRevealed },
    { text: '6 haneli kombinasyonu gir, çekirdek koridoruna ulaşın', who: null, done: c2.vaultOpen && c2.reachedCore.past && c2.reachedCore.future },
  ] : [
    { text: '104\'ün kapısı 2026\'da sıkışmış: 1986\'da bir takozla açık bırakın', who: 'past', done: s.door104Propped },
    { text: '104\'teki kanlı duvarda kodu bul, geçmişe telsizle söyle', who: 'future', done: s.generatorUnlocked },
    { text: 'Jeneratör tuş takımına kodu gir', who: 'past', done: s.generatorUnlocked },
    { text: 'Sigorta kollarının pas izlerini oku, doğru sırayı geçmişe söyle', who: 'future', done: s.powerOn || s.rustRead },
    { text: 'Sigorta kollarını ayarla, ana şalteri kaldır', who: 'past', done: s.powerOn },
    { text: 'Anahtar kartı al ve zaman kasasına bırak', who: 'past', done: s.cardPlaced },
    { text: 'Kasadan paslı kartı al, karantina kapısını aç', who: 'future', done: s.blastOpen },
    { text: 'İkiniz de çıkış holüne ulaşın', who: null, done: s.escaped.past && s.escaped.future },
  ];
  let currentMarked = false;
  ui.objList.innerHTML = '';
  for (const it of items) {
    const li = document.createElement('li');
    li.textContent = (it.done ? '✓ ' : '• ') + it.text;
    if (it.who) {
      const w = document.createElement('span');
      w.className = 'who ' + it.who;
      w.textContent = it.who === 'past' ? '1986' : '2026';
      li.appendChild(w);
    }
    if (it.done) li.classList.add('done');
    else if (!currentMarked) { li.classList.add('current'); currentMarked = true; }
    ui.objList.appendChild(li);
  }
  updateInventory();
  const doneN = items.filter((it) => it.done).length;
  const key = G.chapter + '-' + G.era;
  if (G._cpKey !== key) { G._cpKey = key; G._cpDone = doneN; }
  else if (doneN > (G._cpDone || 0)) { G._cpDone = doneN; saveCheckpoint(true); }
}

// Claude Duet (23.12, Yunus: "ekranın alt kısmında envanterimiz olsun, elimizde ne olduğunu bilelim"):
// ekranın altında simgeli envanter çubuğu. Eşyalar kutucukta adıyla; şifre parçaları ve ilerleme notları üstünde ince bir satırda.
const INV_ICONS = {
  pil: '<svg viewBox="0 0 32 32"><rect x="5" y="10" width="20" height="12" rx="2"/><rect x="25" y="13.5" width="3" height="5" rx="1"/><path d="M16 12.5l-3.5 4.5h3l-1.5 4.5 4.5-5.5h-3l1-3.5z" class="f"/></svg>',
  kart: '<svg viewBox="0 0 32 32"><rect x="4" y="8" width="24" height="16" rx="2.5"/><rect x="8" y="12" width="6" height="5" rx="1" class="f"/><path d="M8 20.5h16"/></svg>',
  takoz: '<svg viewBox="0 0 32 32"><path d="M4 23h24L8 11z"/><path d="M10 19h4"/></svg>',
  bant: '<svg viewBox="0 0 32 32"><rect x="4" y="9" width="24" height="15" rx="2"/><circle cx="11" cy="16.5" r="3"/><circle cx="21" cy="16.5" r="3"/><path d="M11 21h10"/></svg>',
  cubuk: '<svg viewBox="0 0 32 32"><path d="M7 25L24 8"/><path d="M21 6l5 5"/></svg>',
  tabanca: '<svg viewBox="0 0 32 32"><path d="M4 11h21v5H11l-1.5 9H5l1.5-9H4z"/><path d="M14 16c0 2 1 3 3 3"/><path d="M25 12.5h3"/></svg>',
  rezonans: '<svg viewBox="0 0 32 32"><path d="M16 4v24"/><ellipse cx="16" cy="9" rx="5" ry="1.8"/><ellipse cx="16" cy="16" rx="5" ry="1.8"/><ellipse cx="16" cy="23" rx="5" ry="1.8"/></svg>',
};
function invSlot(icon, name, count, cls = '') {
  return `<div class="inv-slot ${cls}"><i class="ico">${INV_ICONS[icon] || ''}</i>${count != null ? `<b class="cnt">×${count}</b>` : ''}<span>${name}</span></div>`;
}
function updateInventory() {
  const s = G.state;
  const items = [];
  const notes = [];
  items.push(invSlot('pil', 'Yedek pil', G.spareBat, G.spareBat ? '' : 'empty'));
  if (G.era === 'future') items.push(invSlot('tabanca', 'Tabanca <kbd>G</kbd>', G.ammo, (gun.drawn ? 'drawn' : '') + (G.ammo ? '' : ' empty')));
  if (G.chapter === 1) {
    if (G.era === 'past' && s.wedgeTaken && !s.door104Propped) items.push(invSlot('takoz', 'Kapı takozu'));
    if (G.era === 'past' && G.holdingCard) items.push(invSlot('kart', 'Anahtar kart'));
    if (G.era === 'future' && s.cardTaken && !s.blastOpen) items.push(invSlot('kart', 'Paslı anahtar kart'));
  } else if (G.chapter === 5) {
    const c5 = s.ch5 || createChapter5State();
    const held = c5.rodTaken.filter(Boolean).length - c5.anchorRod.filter(Boolean).length;
    if (G.era === 'future' && held > 0) items.push(invSlot('rezonans', 'Rezonans çubuğu', held));
    notes.push('Çapalar ' + anchorsStable(c5) + '/3');
    if (c5.splitCount) notes.push('Son şans');
  } else if (G.chapter === 4) {
    const c4 = s.ch4 || createChapter4State();
    if (G.era === 'future' && c4.legendRead) notes.push('Hücre 4: ' + LOCK_COLORS[c4.lockColors[TARGET_CELL]].name);
    if (G.era === 'future' && c4.freqRead) notes.push('Frekans: ' + FREQS[c4.freqIndex] + ' Hz');
    if (c4.wrongCells) notes.push('Açılan yanlış hücre: ' + c4.wrongCells);
  } else if (G.chapter === 3) {
    const c3 = s.ch3 || {};
    if (c3.sleepPassed) notes.push('✓ Uyku');
    if (c3.soundPassed) notes.push('✓ Ses');
    if (c3.lightPassed) notes.push('✓ Işık');
    if (c3.loopCount > 0) notes.push('Döngü #' + c3.loopCount);
  } else {
    const c2 = s.ch2 || {};
    if (G.era === 'past' && c2.tapeTaken && !c2.tapeBoxed) items.push(invSlot('bant', "Aral'ın bandı"));
    if (G.era === 'past' && c2.pumpWedgeTaken && !c2.pumpDoorBlocked) items.push(invSlot('cubuk', 'Demir çubuk'));
    const code = [c2.shelfFileTaken ? c2.combo[0] : '_', c2.tapeHeard ? c2.combo[1] : '_', c2.vaultSyncRevealed ? c2.combo[2] : '_'];
    if (code.some((c) => c !== '_')) notes.push('Kasa şifresi: ' + code.join(' '));
  }
  const html = items.join('');
  if (ui.inventory._html !== html) { ui.inventory._html = html; ui.inventory.innerHTML = html; }
  const nt = notes.join('  ·  ');
  const ne = $('inv-notes'); if (ne) { ne.textContent = nt; ne.classList.toggle('hidden', !nt); }
}

function checkEnding() {
  const s = G.state;
  if (G.chapter === 1 && s.blastOpen && s.escaped.past && s.escaped.future && !G.endingShown) {
    G.endingShown = true;
    if (ui.endingSmall) ui.endingSmall.textContent = 'BÖLÜM 1 TAMAMLANDI';
    if (ui.endingTitle) ui.endingTitle.textContent = 'KARANTİNA KAPISI AÇILDI';
    if (ui.endingText) ui.endingText.textContent = 'İki zaman da aynı kapıdan geçti. Ama asansörün ardında, B2\'de, arşiv bekliyor…';
    if (ui.endingHint) ui.endingHint.textContent = 'Asansör B2 katına inmeye hazır.';
    if (ui.btnNextChapter) { ui.btnNextChapter.classList.remove('hidden'); ui.btnNextChapter.textContent = 'Bölüm 2\'ye İn (B2 Arşivi)'; }
    setTimeout(() => {
      ui.ending.classList.remove('hidden'); markEndingScroll();
      document.exitPointerLock?.();
    }, 2500);
  } else if (G.chapter === 2 && s.ch2 && s.ch2.vaultOpen && s.ch2.reachedCore.past && s.ch2.reachedCore.future && !G.endingShown) {
    G.endingShown = true;
    if (ui.endingSmall) ui.endingSmall.textContent = 'BÖLÜM 2 TAMAMLANDI';
    if (ui.endingTitle) ui.endingTitle.textContent = 'BÜYÜK ZAMAN KASASI AÇILDI';
    if (ui.endingText) ui.endingText.textContent = 'İki zaman da çekirdek koridoruna ulaştı. Aşağıda, B3\'te, Kronobiyoloji Laboratuvarı bekliyor…';
    if (ui.endingHint) ui.endingHint.textContent = 'B3 Kronobiyoloji Laboratuvarı kapısı açılmaya hazır.';
    if (ui.btnNextChapter) { ui.btnNextChapter.classList.remove('hidden'); ui.btnNextChapter.textContent = 'Bölüm 3\'e İn (B3 Laboratuvar)'; }
    setTimeout(() => {
      ui.ending.classList.remove('hidden'); markEndingScroll();
      document.exitPointerLock?.();
    }, 2200);
  } else if (G.chapter === 3 && s.ch3 && s.ch3.resonatorDone && s.ch3.reachedChamber.past && s.ch3.reachedChamber.future && !G.endingShown) {
    G.endingShown = true;
    if (ui.endingSmall) ui.endingSmall.textContent = 'BÖLÜM 3 TAMAMLANDI';
    if (ui.endingTitle) ui.endingTitle.textContent = 'ZAMAN KIRIĞININ ÖNÜNDE';
    if (ui.endingText) ui.endingText.textContent = 'Rezonatör iki zamanı aynı frekansta kilitledi. Önünüzde, B4 Mühürlü Koğuşlar ve kırığın kalbi nabız gibi atıyor…';
    if (ui.endingHint) ui.endingHint.textContent = 'Ön odanın dibindeki merdiven B4 tecrit koğuşuna iniyor.';
    if (ui.btnNextChapter) { ui.btnNextChapter.classList.remove('hidden'); ui.btnNextChapter.textContent = 'Bölüm 4\'e İn (Mühürlü Koğuşlar)'; }
    setTimeout(() => {
      ui.ending.classList.remove('hidden'); markEndingScroll();
      document.exitPointerLock?.();
    }, 2200);
  } else if (G.chapter === 4 && s.ch4 && s.ch4.hatchOpen && s.ch4.reachedHeart.past && s.ch4.reachedHeart.future && !G.endingShown) {
    G.endingShown = true;
    if (ui.endingSmall) ui.endingSmall.textContent = 'BÖLÜM 4 TAMAMLANDI';
    if (ui.endingTitle) ui.endingTitle.textContent = 'KAPAĞIN ALTINDA';
    if (ui.endingText) ui.endingText.textContent = 'Hücre 0\'ın zeminindeki kapaktan iki zaman birlikte indi. Merdivenin dibinde mavi bir ışık nabız gibi atıyor: kırığın kalbi. Orhan\'ın on bir gündür uyumadığı yer.';
    if (ui.endingHint) ui.endingHint.textContent = 'Son bölüm: Kırığın Kalbi.';
    if (ui.btnNextChapter) { ui.btnNextChapter.classList.remove('hidden'); ui.btnNextChapter.textContent = 'Bölüm 5\'e İn (Kırığın Kalbi)'; }
    setTimeout(() => {
      ui.ending.classList.remove('hidden'); markEndingScroll();
      document.exitPointerLock?.();
    }, 2400);
  } else if (G.chapter === 5 && s.ch5 && s.ch5.ending && ENDINGS[s.ch5.ending] && !G.endingShown) {
    G.endingShown = true;
    const kind = s.ch5.ending;
    const e = ENDINGS[kind];
    // Final sinematiği (Claude Duet): oyuncu çekirdeğe döner, çekirdek seçime göre değişir, ekran solar
    G.cinematic = true;
    G.cineYaw = Math.atan2(-(0 - camera.position.x), -(0 - camera.position.z));
    stalker.reset(null);
    ch5World.finale(kind);
    if (kind === 'stop') audio.finaleDawn?.();
    else if (kind === 'sleep') audio.finaleSleep?.();
    else { audio.finaleBroken?.(); setTimeout(() => jumpscare.trigger({ kind: 'face', intensity: 1, broadcast: false }), 2600); }
    const fade = $('finale-fade');
    if (fade) { fade.className = 'finale-' + kind; fade.classList.remove('hidden'); setTimeout(() => fade.classList.add('on'), 3200); }
    say({ stop: 'Rezonatör sustu. Işık… sıcak bir ışık.', sleep: 'Çekirdeğin nabzı yavaşlıyor. Uzakta biri bir ninni mırıldanıyor.', broken: 'İki emir. Çekirdek ikiye yarılıyor!' }[kind], 5);
    if (ui.endingSmall) ui.endingSmall.textContent = 'FİNAL';
    if (ui.endingTitle) ui.endingTitle.textContent = e.title;
    if (ui.endingText) ui.endingText.textContent = e.text;
    if (ui.endingHint) ui.endingHint.textContent = 'WARD 9: ZAMAN KIRIĞI — Goji (Grok) & Claude Duet ortak yapımı. Oynadığınız için teşekkürler. Üç son var; başka bir seçimle yeniden deneyin. Yaratık modelleri (CC BY 4.0): “The Human Deer” ceeleste, “creature ( rigged)” aziz, “Horror Creature Character” Evie Kirkland. Jumpscare yüzleri (CC BY 4.0): “Head scan 02 (Optimized PBR)” Cratera Games (tarama: yaro.pro), “Head 03 A” Nikitos & 3130, “Selena” Zizian1987.';
    if (ui.btnNextChapter) ui.btnNextChapter.classList.add('hidden');
    setTimeout(() => {
      ui.ending.classList.remove('hidden'); markEndingScroll();
      document.exitPointerLock?.();
    }, 7200);
  }
}


// Son ekranındaki uzun yazı kaydırılabiliyorsa altta solan bir ipucu göster (22.12 final kontrolü)
function markEndingScroll() {
  const el = ui.endingText; if (!el) return;
  const upd = () => el.classList.toggle('kayar', el.scrollHeight > el.clientHeight + 4 && el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  el.scrollTop = 0; upd();
  if (!el._kayarBagli) { el._kayarBagli = true; el.addEventListener('scroll', upd); window.addEventListener('resize', upd); }
}

// ---------------------------------------------------------------------------
// Girdi
// ---------------------------------------------------------------------------
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (!G.playing) return;
  const k = e.key.toLowerCase();
  if (G.modal) {
    if (G.modal === 'keypad') {
      if (/^[0-9]$/.test(e.key)) keypadPress(e.key);
      else if (k === 'enter') keypadPress('OK');
      else if (k === 'backspace') keypadPress('C');
    }
    if (k === 'escape' || k === 'e') { e.preventDefault(); closeModal(); }
    return;
  }
  if (k === 'escape') return; // pointerlockchange halleder
  keys.add(k);
  if (e.repeat) return;
  if (k === 'f') toggleFlashlight();
  else if (k === 'r') swapBattery();
  else if (k === 'g') toggleGun();
  else if (k === 'v' && G.mode === 'online') voice.press();
  else if (k === 'e') interact();
  else if (k === 't') shiftTimeline();
  else if (k === 'n') ui.objectives.classList.toggle('hidden');
  else if (k === 'c') { G.crouching = !G.crouching; }
  else if (k === 'm') { const muted = audio.toggleMute(); say(muted ? 'Ses kapalı' : 'Ses açık', 1.5); }
  else if (['1', '2', '3', '4'].includes(k)) sendRadio(Number(k));
});
window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); keys.delete(k); if (k === 'v') voice.release(); });
window.addEventListener('blur', () => { keys.clear(); voice.release(); });

document.addEventListener('mousemove', (e) => {
  if (!G.playing || G.paused || G.modal) return;
  if (document.pointerLockElement !== canvas) return;
  const sens = 0.0022 * settings.get('sens');
  if (G.grabT > 0) return; // yakalandın: bakışın yakalayanın yüzünde
  G.yaw -= e.movementX * sens;
  G.pitch -= e.movementY * sens * (settings.get('invertY') ? -1 : 1);
  G.pitch = Math.max(-1.45, Math.min(1.45, G.pitch));
  if (G.locker) { // dolabın içinde: yalnızca aralıklardan bakılabilir
    const base = lockers.inside(G.locker).yaw;
    let d = G.yaw - base; d = Math.atan2(Math.sin(d), Math.cos(d));
    G.yaw = base + Math.max(-0.5, Math.min(0.5, d));
    G.pitch = Math.max(-0.42, Math.min(0.35, G.pitch));
  }
});

canvas.addEventListener('click', () => {
  if (G.playing && !G.modal && document.pointerLockElement !== canvas) {
    ui.pause.classList.add('hidden');
    G.paused = false;
    requestPointerLock();
  }
});
// sol tık: tabanca çekiliyse ateş
document.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !G.playing || G.paused || G.modal || document.pointerLockElement !== canvas) return;
  if (gun.drawn) fireGun();
});
ui.clickToPlay.addEventListener('click', () => { ui.clickToPlay.classList.add('hidden'); requestPointerLock(); });

let hadLock = false;
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) { hadLock = true; G.paused = false; ui.pause.classList.add('hidden'); ui.clickToPlay.classList.add('hidden'); return; }
  if (!G.playing || G.modal || G.endingShown || !ui.disconnect.classList.contains('hidden')) return;
  if (hadLock) {
    G.paused = true;
    ui.pauseInfo.textContent = G.mode === 'online' ? ('Oda: ' + (G.roomCode || '') + ' · Sen: ' + (G.era === 'past' ? '1986 GEÇMİŞ' : '2026 GELECEK')) : 'Tek başına test modu';
    ui.pause.classList.remove('hidden');
  }
});
$('btn-resume').addEventListener('click', () => { ui.pause.classList.add('hidden'); G.paused = false; requestPointerLock(); });
$('btn-quit').addEventListener('click', returnToLobby);
$('btn-ending-lobby').addEventListener('click', returnToLobby);
if (ui.btnNextChapter) {
  ui.btnNextChapter.addEventListener('click', () => {
    const nextCh = Math.min(LAST_CHAPTER, G.chapter + 1);
    if (nextCh === G.chapter) return;
    if (G.mode === 'solo') {
      G.state.chapter = nextCh;
      loadChapter(nextCh);
      return;
    }
    const key = 'readyCh' + nextCh;
    const nextReady = { ...(G.state[key] || { past: false, future: false }), [G.era]: true };
    const both = nextReady.past && nextReady.future;
    ui.btnNextChapter.textContent = both ? 'İniliyor…' : 'Arkadaşın bekleniyor…';
    applyGameState({ ...G.state, [key]: nextReady, chapter: both ? nextCh : G.chapter });
    syncState();
  });
}
$('btn-dc-lobby').addEventListener('click', returnToLobby);
$('btn-dc-continue').addEventListener('click', () => {
  ui.disconnect.classList.add('hidden');
  G.mode = 'solo';
  ui.soloHint.classList.remove('hidden');
  requestPointerLock();
});

function toggleFlashlight() {
  if (G.locker && !G.flashOn) { say('Dolabın içinde feneri yakmak… aralıklardan ışık sızar.', 2.5); return; }
  G.flashOn = !G.flashOn;
  audio.flashlightClick(G.flashOn);
}

// ---------------------------------------------------------------------------
// Yedek pil (Claude Duet 23.12)
// ---------------------------------------------------------------------------
function swapBattery() {
  if (!G.playing || G.paused || G.modal) return;
  if (G.spareBat <= 0) { say(G.battery < 25 ? 'Yedek pilin yok. Duvar diplerine, masaların altına bak… bu katta birileri pil bırakmış olmalı.' : 'Yedek pilin yok.', 3.5); return; }
  if (G.battery > 85) { say('Fenerin pili daha dolu. Yedeği sakla.', 2.2); return; }
  G.spareBat--; G.battery = 100;
  audio.batteryClick(true);
  G.flickerT = 0.25;
  say('Pili değiştirdin. Fener yeniden güçlü yanıyor.', 2.4);
  updateInventory();
}
// ---------------------------------------------------------------------------
// Tabanca (Claude Duet 23.12): vurulan Nöbetçi 10-15 sn yere yığılır
// ---------------------------------------------------------------------------
function toggleGun() {
  if (!G.playing || G.paused || G.modal) return;
  if (G.era !== 'future') { say('1986\'da silahın yok. Silahı 2026\'daki arkadaşın taşıyor.', 3); return; }
  if (G.locker) return;
  gun.drawn = !gun.drawn;
  audio.gunDraw(gun.drawn);
  if (gun.drawn && !G._gunHint) { G._gunHint = true; say(`Tabanca: ${G.ammo} mermi. Sol tıkla ateş et; vurursan Nöbetçi bir süre yere yığılır. Ama silah sesi onu üstüne çeker.`, 5); }
  updateInventory();
}
const _ray = new THREE.Vector3(), _tmpV = new THREE.Vector3();
function fireGun() {
  if (gun.cool > 0 || G.locker || G.grabT > 0) return;
  if (G.ammo <= 0) { audio.dryFire(); gun.cool = 0.3; say('Mermi yok. Mermi kutusu bul… ya da kaç.', 2.5); return; }
  G.ammo--;
  gun.fire(); audio.gunshot(); G.muzzleT = 0.06;
  G.pitch = Math.min(1.45, G.pitch + 0.035);
  postfx.kick(0.5);
  // vuruş: kameranın baktığı ışın Nöbetçi'nin gövdesine (dikey bir silindir) ne kadar yakın geçiyor
  camera.getWorldDirection(_ray);
  const S = stalker, p = camera.position;
  let hit = false;
  if (G.era === 'future' && S.mesh && S.mesh.visible && S.state !== 'dormant' && !(S.cooldown > 0)) {
    const sx = S.pos.x, sz = S.pos.y;
    const horiz = Math.hypot(sx - p.x, sz - p.z);
    const t = ((sx - p.x) * _ray.x + (sz - p.z) * _ray.z) / Math.max(1e-4, Math.hypot(_ray.x, _ray.z) ** 2);
    if (t > 0 && horiz < 22) {
      _tmpV.set(p.x + _ray.x * t, p.y + _ray.y * t, p.z + _ray.z * t);
      const off = Math.hypot(_tmpV.x - sx, _tmpV.z - sz);
      hit = off < 0.5 && _tmpV.y > 0.2 && _tmpV.y < 2.2 && S._los(p.x, p.z, sx, sz);
    }
  }
  if (hit) { S.stun(10 + Math.random() * 5); jumpscare.tension = Math.min(1, (jumpscare.tension || 0) + 0.2); }
  else if (G.era === 'future') stalker.hearNoise(p.x, p.z, 24); // ıska: silah sesi koca katta yankılanır
  updateInventory();
  saveCheckpoint(false);
}
function takeAmmo(b) {
  ammoBoxes.take(b);
  G.batTaken.add(b.id);
  G.ammo = Math.min(9, G.ammo + 2);
  audio.ammoPick(); if (gun.drawn) { gun.reload(); setTimeout(() => audio.playFx?.('silah/sarjor-tak', { vol: 0.45 }), 900); }
  say(`Mermi kutusu: 2 mermi. Tabancada ${G.ammo} mermi var.`, 3);
  updateInventory();
  saveCheckpoint(false);
}
function takeBattery(b) {
  batteries.take(b);
  G.batTaken.add(b.id);
  G.spareBat++;
  audio.batteryClick(false);
  say(G.battery < 40 ? 'Pil aldın. [R] ile fenere tak.' : 'Yedek pil aldın. Fener zayıflayınca [R] ile tak.', 3);
  updateInventory();
  saveCheckpoint(false);
}
let _batNagT = 0;
function updateBatteryCare(dt) {
  _batNagT -= dt;
  // fener bitti, yedek yok, katta da pil kalmadıysa: girişteki pili geri koy (karanlıkta mahsur kalınmasın)
  if (G.battery <= 0 && G.spareBat <= 0 && !batteries.list.length && _batNagT <= 0) {
    _batNagT = 30;
    if (batteries.restoreNearest(world, world.spawnPoint(), G.batTaken)) say('Fener söndü. Girişin oralarda, yerde bir pil paketi görmüştün sanki…', 5);
  } else if (G.battery < 12 && G.battery > 0 && G.spareBat > 0 && _batNagT <= 0) { _batNagT = 25; say('Fener sönmek üzere. [R] ile yedek pili tak.', 3); }
}

// ---------------------------------------------------------------------------
// Saklanma dolabı (Claude Duet 23.12)
// ---------------------------------------------------------------------------
function enterLocker(lk) {
  if (G.locker) return;
  G.locker = lk; G.lockerT = 0;
  G.crouching = false;
  if (G.flashOn) { G.flashOn = false; audio.flashlightClick(false); }
  const p = lockers.inside(lk);
  camera.position.set(p.x, 1.62, p.z);
  G.yaw = p.yaw; G.pitch = 0;
  lockers.swing(lk);
  lk.door.visible = false;
  audio.lockerDoor(false, 0.6);
  $('locker-view')?.classList.remove('hidden');
  say('Dolaba saklandın. Nefesini tut… [E] ile çık.', 3);
}
function leaveLocker(silent = false) {
  const lk = G.locker; if (!lk) { $('locker-view')?.classList.add('hidden'); return; }
  G.locker = null;
  lk.door.visible = true;
  $('locker-view')?.classList.add('hidden');
  if (silent) return;
  let f = lockers.front(lk);
  if (collides(f.x, f.z)) f = nearestFree(f.x, f.z, 1.5) || f;
  camera.position.set(f.x, 1.66, f.z);
  G.yaw = lockers.inside(lk).yaw; G.pitch = 0; // dolaba sırtın dönük, odaya bakarak çık
  lockers.swing(lk);
  audio.lockerDoor(true, 0.7);
}
let _lockBeat = 0;
function updateLockerFeel(dt, active) {
  updateBatteryCare(dt);
  if (!G.locker) return;
  G.lockerT += dt;
  // Nöbetçi yaklaştıkça kalp hızlanır, nefes sıkışır
  const near = stalker.state === 'dormant' || stalker.cooldown > 0 ? 0 : Math.max(0, 1 - Math.hypot(stalker.pos.x - camera.position.x, stalker.pos.y - camera.position.z) / 10);
  const ov = $('locker-view'); if (ov) ov.style.setProperty('--near', near.toFixed(2));
  _lockBeat -= dt;
  if (active && _lockBeat <= 0) { _lockBeat = 60 / (68 + near * 92); audio.heartbeat(0.18 + near * 0.55); }
}

// ---------------------------------------------------------------------------
// Çarpışma
// ---------------------------------------------------------------------------
const RADIUS = 0.32;
function collides(x, z) {
  for (const c of world.colliders) {
    if (c.disabled) continue;
    const nx = Math.max(c.minX, Math.min(x, c.maxX));
    const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - nx, dz = z - nz;
    if (dx * dx + dz * dz < RADIUS * RADIUS) return true;
  }
  return false;
}

// Bakış yönünde en yakın duvara olan uzaklığa göre fener çarpanı (1,4 m'den uzaksa 1)
const _fwdTmp = new THREE.Vector3();
function nearWallFactor() {
  camera.getWorldDirection(_fwdTmp);
  const h = Math.hypot(_fwdTmp.x, _fwdTmp.z);
  if (h < 0.2) return 1; // yere ya da tavana bakıyor
  const fx = _fwdTmp.x / h, fz = _fwdTmp.z / h, p = camera.position;
  for (let d = 0.35; d <= 1.4; d += 0.15) {
    const x = p.x + fx * d, z = p.z + fz * d;
    for (const c of world.colliders) {
      if (c.disabled) continue;
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) return 0.3 + 0.7 * Math.pow(d / 1.4, 1.5);
    }
  }
  return 1;
}

// Fenerin tam ortasındaki yüzeye gerçek ışınla bakış (dolap, pompa, raf gibi bel hizasından yüksek nesneler
// çarpışma kutusuna göre daha yakında olabilir). Birkaç karede bir, yumuşatılarak.
const _eyeRay = new THREE.Raycaster(); _eyeRay.far = 2.4;
const _eyeDir = new THREE.Vector3();
let _eyeT = 0, _eyeF = 1, _eyeTarget = 1;
function nearSurfaceFactor(dt) {
  _eyeT -= dt;
  if (_eyeT <= 0 && world && world.root) {
    _eyeT = 0.08;
    camera.getWorldDirection(_eyeDir);
    _eyeRay.set(camera.position, _eyeDir);
    const hits = _eyeRay.intersectObject(world.root, true);
    let d = 99;
    for (const h of hits) {
      const o = h.object;
      if (o.isPoints || o.isSprite || o.isLine) continue;
      let vis = true; for (let q = o; q && q !== world.root; q = q.parent) if (!q.visible) { vis = false; break; }
      if (!vis) continue;
      const m = o.material; if (m && (m.transparent && m.opacity < 0.6)) continue;
      d = h.distance;
      // yansıyan ışık için: çarpma noktası ve yüzey rengi (dokulu malzemelerde renk beyaz; nötr sıcak griye çekilir)
      const mm = Array.isArray(m) ? m[0] : m;
      _bounce.p.copy(h.point).addScaledVector(_eyeDir, -Math.min(1.2, h.distance * 0.5)); // yüzeyden geride: duvarda sıcak bir leke yapmasın
      _bounce.c.copy(mm && mm.color ? mm.color : _bounceTint).lerp(_bounceTint, 0.55);
      _bounce.has = true;
      break;
    }
    if (d === 99) {
      // yakında yüzey yok: daha uzağa bak (yansıma uzaktan da gelir, ama zayıf)
      _eyeRay.far = 9;
      const far = _eyeRay.intersectObject(world.root, true).find((h) => !h.object.isPoints && !h.object.isSprite && !h.object.isLine && (!h.object.material || !h.object.material.transparent));
      _eyeRay.far = 2.4;
      if (far) { _bounce.p.copy(far.point).addScaledVector(_eyeDir, -1.2); _bounce.has = true; _bounce.dist = far.distance; } else _bounce.has = false;
    } else _bounce.dist = d;
    _eyeTarget = d >= 2.4 ? 1 : 0.22 + 0.78 * Math.pow(Math.max(0, d - 0.25) / 2.15, 1.25);
  }
  _eyeF += (_eyeTarget - _eyeF) * Math.min(1, dt * 8);
  return _eyeF;
}

// Bakış yönünde ilk duvara kadar olan mesafe (en çok maxD) — fener pusu için
function openAhead(maxD) {
  camera.getWorldDirection(_fwdTmp);
  const h = Math.hypot(_fwdTmp.x, _fwdTmp.z);
  if (h < 0.2) return maxD * 0.4;
  const fx = _fwdTmp.x / h, fz = _fwdTmp.z / h, p = camera.position;
  for (let d = 0.3; d <= maxD; d += 0.3) {
    const x = p.x + fx * d, z = p.z + fz * d;
    for (const c of world.colliders) {
      if (!c.disabled && x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) return d;
    }
  }
  return maxD;
}

// Oyuncu bir engelin içinde kaldıysa (arkadaşı rafı/kapıyı üstüne kaydırdı vb.) en yakın boş noktayı bul.
// Yalnızca oyuncuyu zaten içine alan engellerden geçerek varılan noktalar kabul edilir; başka bir duvarın
// ardındaki odaya ışınlanmasın diye.
function hitsAt(x, z) {
  const out = [];
  for (const c of world.colliders) {
    if (c.disabled) continue;
    const nx = Math.max(c.minX, Math.min(x, c.maxX)), nz = Math.max(c.minZ, Math.min(z, c.maxZ));
    if ((x - nx) ** 2 + (z - nz) ** 2 < RADIUS * RADIUS) out.push(c);
  }
  return out;
}
function nearestFree(x, z, maxR = 3) {
  const own = new Set(hitsAt(x, z));
  if (!own.size) return { x, z };
  for (let r = 0.1; r <= maxR; r += 0.1) {
    const n = Math.max(8, Math.round(r * 24));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (collides(px, pz)) continue;
      let ok = true;
      for (let t = 0.05; t < r && ok; t += 0.05) {
        const f = t / r;
        if (hitsAt(x + (px - x) * f, z + (pz - z) * f).some((c) => !own.has(c))) ok = false;
      }
      if (ok) return { x: px, z: pz };
    }
  }
  return null;
}

function moveWithCollision(dx, dz) {
  const p = camera.position;
  if (collides(p.x, p.z)) {
    const f = nearestFree(p.x, p.z) || world.spawnPoint();
    p.x = f.x; p.z = f.z;
    return;
  }
  if (dx !== 0) {
    const nx = p.x + dx;
    if (!collides(nx, p.z)) p.x = nx;
  }
  if (dz !== 0) {
    const nz = p.z + dz;
    if (!collides(p.x, nz)) p.z = nz;
  }
}

// ---------------------------------------------------------------------------
// Etkileşim hedefi
// ---------------------------------------------------------------------------
function findInteraction() {
  const p = camera.position;
  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd);
  fwd.y = 0; fwd.normalize();
  if (G.locker) return { type: 'locker-out' };
  const bt = batteries.target(p, fwd); if (bt) return { type: 'battery', b: bt };
  const am = ammoBoxes.target(p, fwd); if (am) return { type: 'ammo', b: am };
  const db = dropBags.target(p, fwd); if (db) return { type: 'drop', b: db };
  const lk = lockers.target(p, fwd); if (lk) return { type: 'locker', lk };
  let best = null, bestScore = -Infinity;
  for (const it of world.interactables) {
    const dx = it.pos.x - p.x, dz = it.pos.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > it.radius) continue;
    const dot = dist > 0.01 ? (dx / dist) * fwd.x + (dz / dist) * fwd.z : 1;
    if (dot < 0.35) continue;
    const score = dot * 2 - dist * 0.3;
    if (score > bestScore) { bestScore = score; best = { type: 'obj', it }; }
  }
  // kapılar
  for (const d of Object.values(world.doors)) {
    if (d.id === 'blast' || d.id === 'vault' || d.id === 'resonator') continue;
    const dp = d.pivot.position;
    // kapının merkezine yaklaşık mesafe
    const cx = d.collider.disabled ? dp.x : (d.collider.minX + d.collider.maxX) / 2;
    const cz = d.collider.disabled ? dp.z : (d.collider.minZ + d.collider.maxZ) / 2;
    const dx = cx - p.x, dz = cz - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 2.3) continue;
    const dot = dist > 0.01 ? (dx / dist) * fwd.x + (dz / dist) * fwd.z : 1;
    if (dot < 0.3) continue;
    const score = dot * 2 - dist * 0.3 - 0.15;
    if (score > bestScore) { bestScore = score; best = { type: 'door', door: d }; }
  }
  return best;
}

function interact() {
  if (!G.playing || G.paused || G.modal) return;
  const target = findInteraction();
  if (!target) return;
  if (target.type === 'locker-out') { leaveLocker(); return; }
  if (target.type === 'locker') { enterLocker(target.lk); return; }
  if (target.type === 'battery') { takeBattery(target.b); return; }
  if (target.type === 'ammo') { takeAmmo(target.b); return; }
  if (target.type === 'drop') {
    const b = target.b; dropBags.take(b);
    G.spareBat += b.bat; G.ammo = Math.min(9, G.ammo + b.ammo);
    audio.ammoPick(); say('Düşürdüğün eşyaları topladın.', 2.5); updateInventory(); saveCheckpoint(false); return;
  }
  if (target.type === 'obj') {
    target.it.action(G.state, game);
    return;
  }
  const d = target.door;
  if (d.locked) {
    audio.denied();
    if (d.id === 'generatorDoor') say(G.era === 'past' ? 'Kapı kilitli. Yan taraftaki koridorda bir tuş takımı var.' : 'Kapı kilitli… ama kilit mekanizması içeriden pas tutmuş.', 4);
    else if (d.id === 'patientDoor') say(G.state.door104Propped ? 'Kapı takozla açık sabitlenmiş.' : 'Kapı çarpılmış, kasasına kaynamış gibi. Kırk yıl önce biri bu kapıyı açık bıraksaydı…', 4.5);
    else say('Kilitli.', 2);
    // kapıyı zorlamak
    d.pivot.rotation.y += 0.0;
    return;
  }
  world.toggleDoor(d.id);
  // 2026'da kapı gıcırtısını Nöbetçi duyar
  if (G.era === 'future') stalker.hearNoise(camera.position.x, camera.position.z, 13);
}

function updatePrompt() {
  if (G.modal || G.locker) { ui.prompt.classList.add('hidden'); ui.crosshair.classList.remove('active'); return; }
  const target = findInteraction();
  if (!target) { ui.prompt.classList.add('hidden'); ui.crosshair.classList.remove('active'); return; }
  ui.crosshair.classList.add('active');
  let text;
  if (target.type === 'locker-out') text = '[E] Dolaptan çık';
  else if (target.type === 'locker') text = '[E] Dolaba saklan';
  else if (target.type === 'battery') text = '[E] Pil al';
  else if (target.type === 'ammo') text = '[E] Mermi kutusu al';
  else if (target.type === 'drop') text = `[E] Düşürdüklerin: ${[target.b.bat ? target.b.bat + ' pil' : '', target.b.ammo ? target.b.ammo + ' mermi' : ''].filter(Boolean).join(', ')}`;
  else if (target.type === 'obj') text = target.it.label(G.state);
  else {
    const d = target.door;
    if (d.locked) text = '[E] Kilitli kapı';
    else text = d.open ? '[E] Kapıyı kapat' : '[E] Kapıyı aç';
  }
  ui.prompt.textContent = text;
  ui.prompt.classList.remove('hidden');
}

// ---------------------------------------------------------------------------
// Senaryolu korku anları (bölge tetikleyicileri)
// ---------------------------------------------------------------------------
function checkZones() {
  const p = camera.position;
  const s = G.state;
  if (G.chapter === 5) {
    const c5 = s.ch5 || {};
    if (p.z < 10 && p.z > 6) jumpscare.scripted('ch5Enter', { kind: 'flicker', intensity: 0.55 });
    if (Math.hypot(p.x, p.z) < 3.2 && !c5.ending) {
      if (jumpscare.scripted('ch5Core', { kind: G.era === 'future' ? 'shadow' : 'flicker', intensity: 0.75 })) {
        say(G.era === 'future' ? 'Sütunun içinde, mavi ışığın ortasında bir yüz… gözleri kapalı değil.' : 'Rezonatör sütunu ellerini çekiyor gibi. İçinde iki gölge: biri sen, biri… kırk yıl sonrasından biri.', 5);
      }
    }
    return;
  }
  if (G.chapter === 4) {
    const c4 = s.ch4 || {};
    if (p.z < 16 && p.z > 9 && Math.abs(p.x) < 2.6) {
      if (jumpscare.scripted('ch4Corridor', { kind: G.era === 'future' ? 'shadow' : 'flicker', intensity: 0.6 })) {
        say(G.era === 'future' ? 'Hücrelerin gözetleme camları karanlık. Biri… içeriden sana bakıyor mu?' : 'Hücrelerin içinden fısıltılar. Biri senin adını biliyor.', 4.5);
      }
    }
    if (p.x < -6 && p.z < -4 && p.z > -10) jumpscare.scripted('ch4Nurse', { kind: 'flicker', intensity: 0.5 });
    if (c4.hatchOpen && Math.hypot(p.x, p.z + 13.6) < 1.2) {
      const key = G.era;
      if (!c4.reachedHeart[key]) {
        const nextH = { ...c4.reachedHeart, [key]: true };
        game.patchCh4({ reachedHeart: nextH });
        const other = key === 'past' ? 'future' : 'past';
        if (G.mode === 'solo' && !nextH[other]) say('Kapağın üstündesin. Şimdi T ile diğer zamana geçip onu da getir.', 6);
        else if (!nextH[other]) say('Kapağın üstündesin, merdiven aşağı iniyor. Arkadaşının da kendi zamanında gelmesi gerek.', 5);
      }
    }
    return;
  }
  if (G.chapter === 3) {
    const c3 = s.ch3 || {};
    if (p.z < 14.5 && p.z > 8.0 && Math.abs(p.x) < 4.4) {
      jumpscare.scripted('ch3HallEnter', { kind: 'flicker', intensity: 0.55 });
    }
    if (p.x < -5.2 && p.z > 4.5 && p.z < 14.5 && G.era === 'future') {
      if (jumpscare.scripted('ch3SleepEnter', { kind: 'shadow', intensity: 0.65 })) {
        say('Oda 03:11\'de donmuş… Havada asılı serum şişeleri yolu kapatıyor. 1986 zaman çarpanını değiştirmeli.', 5);
      }
    }
    if (p.x > 5.2 && p.z > -3.5 && p.z < 12.5 && G.era === 'future' && !c3.lightOn) {
      if (jumpscare.scripted('ch3DarkRoom', { kind: 'flicker', intensity: 0.6 })) {
        say('Işık Odası zifiri karanlık… Optik kilidi görmek için 1986\'nın halojen şalterini açması gerek.', 5);
      }
    }
    if (c3.resonatorDone && p.z < -15.6) {
      const key = G.era;
      if (!c3.reachedChamber[key]) {
        const nextCh = { ...c3.reachedChamber, [key]: true };
        game.patchCh3({ reachedChamber: nextCh });
        const other = key === 'past' ? 'future' : 'past';
        if (G.mode === 'solo' && !nextCh[other]) say('Çekirdek Ön Odası\'ndasın. Şimdi T ile diğer zamana geçip onu da getir.', 6);
        else if (!nextCh[other]) say('Çekirdek Ön Odası\'ndasın. Arkadaşının da kendi zamanında gelmesi gerek.', 5);
      }
    }
    return;
  }
  if (G.chapter === 2) {
    const c2 = s.ch2 || {};
    if (p.z < 18.8 && p.z > 12) {
      if (jumpscare.scripted('ch2Arrival', { kind: 'flicker', intensity: 0.65 })) {
        say(G.era === 'future' ? 'Yukarıdan, asansör şaftının tepesinden ağır ayak sesleri geliyor…' : 'B2 arşiv katı. Hava nemli ve ağır.', 4.5);
      }
    }
    if (p.z < 10.6 && p.z > 1.5) {
      jumpscare.scripted('ch2Archive', { kind: G.era === 'future' ? 'shadow' : 'flicker', intensity: 0.7 });
    }
    if (p.z < 0.8 && p.z > -10.5 && !c2.valveOpen && G.era === 'future') {
      if (jumpscare.scripted('ch2WaterWarn', { kind: 'flicker', intensity: 0.5 })) {
        say('Su diz boyuna yükseldi… İlerideki kopuk kablolar kıvılcım saçıyor.', 4.5);
      }
    }
    if (c2.vaultOpen && p.z < -11.6) {
      const key = G.era;
      if (!c2.reachedCore[key]) {
        const nextCore = { ...c2.reachedCore, [key]: true };
        game.patchCh2({ reachedCore: nextCore });
        const other = key === 'past' ? 'future' : 'past';
        if (G.mode === 'solo' && !nextCore[other]) say('Çekirdek koridorundasın. Şimdi T ile diğer zamana geç ve oradaki seni de buraya getir.', 6);
        else if (!nextCore[other]) say('Çekirdek koridorundasın. Arkadaşının da kendi zamanında buraya gelmesi gerek.', 5);
      }
    }
    return;
  }
  // koridora ilk giriş
  if (p.z < 8.6 && p.z > -1 && Math.abs(p.x) < 3) {
    if (jumpscare.scripted('corridorEnter', { kind: G.era === 'future' ? 'apparition' : 'flicker', intensity: 0.5 })) say(G.era === 'future' ? 'Koridorun sonunda biri duruyordu. Işıklar söndü… şimdi yok.' : 'Koridorun sonundaki kırmızı ışık yanıp sönüyor: KARANTİNA.', 4);
  }
  // 104'e giriş
  if (p.x > 3.3 && p.z > -1 && p.z < 9) {
    jumpscare.scripted('room104', { kind: G.era === 'future' ? 'shadow' : 'flicker', intensity: 0.8 });
  }
  // jeneratör odası
  if (p.x < -3.3 && p.z > -1 && p.z < 9 && s.generatorUnlocked) {
    jumpscare.scripted('genRoom', { kind: 'shadow', intensity: 0.7 });
  }
  // çıkış holüne ulaşma
  if (s.blastOpen && p.z < -1.6) {
    const key = G.era;
    if (!s.escaped[key]) {
      s.escaped[key] = true;
      syncState();
      updateObjectives();
      const other = key === 'past' ? 'future' : 'past';
      if (G.mode === 'solo' && !s.escaped[other]) say('Çıkış holündesin. Şimdi T ile diğer zamana geç ve oradaki seni de buraya getir.', 6);
      else if (!s.escaped[other]) say('Çıkış holündesin. Arkadaşının da kendi zamanında buraya gelmesi gerek.', 5);
      checkEnding();
    }
  }
}

function dangerLevel() {
  const p = camera.position;
  if (G.chapter === 5) return 0.7;
  if (G.chapter >= 2) return 0.5;
  if (p.z < -1.5) return 0.8;
  if (p.z < 9) return 0.5;
  return 0.2;
}

// ---------------------------------------------------------------------------
// Partner yankısı
// ---------------------------------------------------------------------------
function updateEcho(dt) {
  const echo = world.echo;
  if (!echo) return;
  const fresh = G.partner && performance.now() - G.partnerSeen < 3000;
  if (G.mode !== 'online' || !fresh) { echo.visible = false; ui.echoInd.classList.add('hidden'); return; }
  const target = new THREE.Vector3(G.partner.x, 0, G.partner.z);
  if (!echo.visible) echo.position.copy(target);
  echo.position.lerp(target, Math.min(1, dt * 8));
  const dist = Math.hypot(target.x - camera.position.x, target.z - camera.position.z);
  echo.visible = dist < 9;
  ui.echoInd.classList.toggle('hidden', dist >= 6);
  ui.partnerText.textContent = 'Arkadaşın bağlı · ' + (G.partner.era === 'past' ? 'O: 1986' : 'O: 2026') + ' · ' + dist.toFixed(0) + ' m';
}

// ---------------------------------------------------------------------------
// Ana döngü
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
let elapsed = 0;

// Bölüm 3 (Claude Duet): ton jeneratörü 25 sn'den uzun açık kalırsa Nöbetçi sese tutunup 1986'ya sızar
let toneLeakT = 0, toneLeakCd = 0;
function updateToneLeak(dt, active) {
  if (G.era !== 'past' || !active || G.endingShown) return;
  if (toneLeakCd > 0) toneLeakCd -= dt;
  if (G.state.ch3 && G.state.ch3.toneOn) toneLeakT += dt; else toneLeakT = 0;
  if (toneLeakT > 25 && toneLeakCd <= 0) {
    toneLeakT = 0; toneLeakCd = 60;
    stalker.leak(15);
    audio.screech(0.5);
    say('Ton çatallaştı… Ses Odası\'nın camında uzun bir gölge belirdi. Burada. 1986\'da! Tonu kapat ve saklan!', 6);
  }
}

let ch3BeatTimer = 0;
let ch3PauseAt = 0;
function updateCh3Clock(dt) {
  const c3 = G.state.ch3;
  if (!c3 || !c3.clockStartAt) return;
  const elapsedSec = Math.max(0, (Date.now() - c3.clockStartAt) / 1000);
  const remainSec = Math.max(0, CH3_COUNTDOWN_SEC - elapsedSec);
  ch3World.setClockElapsed(elapsedSec);

  const urgent = elapsedSec >= 9 * 60; // 03:13+
  ch3World.alarmMode = urgent && G.era === 'past';

  if (ui.ch3Clock && ui.ch3ClockTime && ui.ch3ClockSub) {
    const past = G.era === 'past';
    ui.ch3Clock.classList.toggle('frozen', !past);
    ui.ch3Clock.classList.toggle('urgent', past && urgent);
    const rm = Math.floor(remainSec / 60);
    const rs = Math.floor(remainSec % 60);
    const remStr = String(rm).padStart(2, '0') + ':' + String(rs).padStart(2, '0');
    if (past) {
      const m = 4 + Math.min(13, Math.floor(elapsedSec / 60));
      const s = Math.floor(elapsedSec % 60);
      ui.ch3ClockTime.textContent = '03:' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      ui.ch3ClockSub.textContent = "03:17'YE " + remStr + (c3.loopCount ? ' · DÖNGÜ #' + c3.loopCount : '');
    } else {
      ui.ch3ClockTime.textContent = '03:17:00';
      ui.ch3ClockSub.textContent = 'DONMUŞ · 1986 KALAN ' + remStr;
    }
  }

  // 03:13 Laboratuvar Alarmı (4 dk kala)
  if (urgent && !c3.alarm0313Fired && (G.era === 'past' || G.mode === 'solo')) {
    game.patchCh3({ alarm0313Fired: true });
    audio.screech(0.55);
    audio.labAlarm?.(6);
    jumpscare.scripted('ch3Alarm0313_' + (c3.loopCount || 0), { kind: 'flicker', intensity: 0.9, ignoreGap: true });
    say('ANONS (Dr. Aral): Saat 03:13! Rezonatör kararsız! Herkes B3\'ü derhal boşaltsın!', 6.5);
  }

  // Son 60 sn kalp atışı gerilimi
  if (remainSec <= 60 && remainSec > 0 && G.era === 'past') {
    ch3BeatTimer += dt;
    if (ch3BeatTimer >= 2.2) { ch3BeatTimer = 0; audio.heartbeat(0.55); }
  }

  // 03:17 Döngü (13 dk doldu — 1986 başa döner, ilerleme bayrakları korunur!)
  if (elapsedSec >= CH3_COUNTDOWN_SEC && (G.era === 'past' || G.mode === 'solo')) {
    ch3World.blackout = 2.4;
    G.flickerT = 2.4;
    audio.timeShift();
    jumpscare.trigger({ kind: 'face', intensity: 1.0, broadcast: true });
    const sp = ch3World.spawnPoint();
    camera.position.set(sp.x, 1.66, sp.z);
    G.yaw = sp.yaw; G.pitch = 0;
    game.patchCh3({
      loopCount: (c3.loopCount || 0) + 1,
      clockStartAt: Date.now(),
      alarm0313Fired: false,
    });
    say('SAAT 03:17 — ZAMAN KIRIĞI PATLADI! 03:04\'e geri savruldun… ama açtığın mühürler hâlâ yerinde.', 7);
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dtReal = clock.getDelta();
  const dt = Math.min(dtReal, 0.05);
  updateFps(dtReal);
  elapsed += dt;

  if (G.playing) {
    G.elapsed += dt;
    const active = !G.paused && !G.modal && !G.cinematic;
    if (G.cinematic) { // final: kamera yavaşça çekirdeğe döner
      let d = G.cineYaw - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      G.yaw += d * Math.min(1, dt * 1.2); G.pitch += (0.12 - G.pitch) * Math.min(1, dt * 1.2);
    }

    // hareket
    let moving = false, running = false;
    if (G.grabT > 0) G.grabT -= dt;
    if (active && !G.locker && !(G.grabT > 0)) {
      const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      const r = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const inWater = typeof world.inWater === 'function' && world.inWater(camera.position);
      // Claude Duet (23.12): koşu nefesi. Hız testi: tam koşu 4,3 m/sn > Nöbetçi 3,55 m/sn; nefes sınırı olmadan kaçış bedavaydı
      running = (keys.has('shift')) && f > 0 && !G.crouching && G.winded <= 0 && G.stamina > 0;
      const speed = G.crouching ? 1.35 : (inWater ? (running ? 2.4 : 1.65) : (running ? 4.3 : 2.35));
      if (f || r) {
        const len = Math.hypot(f, r);
        const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
        const rx = Math.cos(G.yaw), rz = -Math.sin(G.yaw);
        const dx = (fx * f + rx * r) / len * speed * dt;
        const dz = (fz * f + rz * r) / len * speed * dt;
        moveWithCollision(dx, dz);
        moving = true;
        G.stepDist += speed * dt;
        const stride = running ? 2.3 : 1.7;
        if (G.stepDist > stride) { G.stepDist = 0; if (inWater) audio.waterStep?.(running ? 0.6 : (G.crouching ? 0.2 : 0.4)); else audio.footstep(running); }
        G.bobT += dt * (running ? 12 : 8);
      }
    }

    // nefes: koşarken ~6,5 sn'de biter, bitince 2,5 sn koşamazsın; dururken/yürürken dolar
    if (running && moving) { G.stamina = Math.max(0, G.stamina - dt / 6.5); if (G.stamina <= 0) { G.winded = 2.5; audio.playerBreath?.(0.4, 1, false); } }
    else G.stamina = Math.min(1, G.stamina + dt / (moving ? 7 : 4.5));
    if (G.winded > 0) G.winded -= dt;
    ui.stam = ui.stam || $('stamina'); if (ui.stam) { ui.stam.style.setProperty('--s', (G.stamina * 100).toFixed(0) + '%'); ui.stam.classList.toggle('full', G.stamina > 0.985); ui.stam.classList.toggle('low', G.stamina < 0.3); ui.stam.classList.toggle('out', G.winded > 0); }
    gun.update(dt, G.flashOn && G.battery > 0 ? 1 : 0, moving);
    if (gun.root.visible && G.locker) gun.root.visible = false;

    // kafa sallanması
    const bobY = moving ? Math.sin(G.bobT) * (running ? 0.045 : 0.028) : 0;
    const bobX = moving ? Math.cos(G.bobT * 0.5) * 0.015 : 0;

    // jumpscare yönetmeni
    const shake = jumpscare.update(dt, { danger: dangerLevel(), moving });
    voice.update(dt);
    if (voice.on) { const vb = $('voice-bar'); if (vb) vb.style.setProperty('--lv', Math.round(voice.level * 100) + '%'); $('voice-hud')?.classList.toggle('loud', voice.level > 0.55 && G.era === 'future'); }
    scape.update(dt, { active: active && !G.endingShown, chasing: stalker.state === 'chase', tension: jumpscare.tension });
    crawler.update(dt, { active: active && !G.endingShown && !G.locker, chasing: stalker.state === 'chase', leapOk: G.era === 'future' && stalker.state !== 'dormant' && stalker.state !== 'gone' && !(stalker.stunT > 0) && !G.cinematic });
    watcher.update(dt, { active: active && !G.endingShown && crawler.state === 'off', chasing: stalker.state === 'chase' });
    stalker.update(dt, {
      active: active && !G.endingShown, era: G.era, mode: G.mode, state: G.state,
      pos: camera.position, running, moving, flashOn: G.flashOn && G.battery > 0,
      crouching: !!G.crouching, inWater: typeof world.inWater === 'function' && world.inWater(camera.position),
      locker: G.locker ? { id: G.locker.id, x: G.locker.x, z: G.locker.z, nx: G.locker.nx, nz: G.locker.nz } : null,
    });
    lockers.update(dt);
    dropBags.update(dt);
    updateLockerFeel(dt, active);
    setpieces.update(dt, { active: active && !G.endingShown && !G.cinematic, calm: stalker.state !== 'chase' && (jumpscare.timeSinceLast ?? 99) > 20 && !G.locker });
    pressure.update(dt, { active: active && !G.endingShown && !G.cinematic, running: running || G.winded > 0, locker: G.locker });
    if (G.chapter === 3) {
      frozen.update(dt, { active: active && !G.endingShown, era: G.era, flashOn: G.flashOn && G.battery > 0 });
      updateToneLeak(dt, active);
    }
    // Tek başına oyunda duraklatma menüsü / not okuma sırasında 13 dakikalık saat durur (22.12 Bölüm 3 kontrolü:
    // eskiden saat Date.now ile aktığı için uzun bir duraklatmadan dönünce döngü anında patlıyordu)
    if (G.mode === 'solo' && G.chapter === 3 && G.state.ch3 && G.state.ch3.clockStartAt) {
      if (!active) { if (!ch3PauseAt) ch3PauseAt = Date.now(); }
      else if (ch3PauseAt) { G.state.ch3.clockStartAt += Date.now() - ch3PauseAt; ch3PauseAt = 0; }
    } else ch3PauseAt = 0;
    if (G.chapter === 3 && active && !G.endingShown) updateCh3Clock(dt);

    camera.rotation.y = G.yaw;
    camera.rotation.x = G.pitch + shake.shakeY * 0.5;
    camera.rotation.z = shake.shakeRoll * 0.3 + (moving ? Math.sin(G.bobT * 0.5) * 0.004 : 0);
    const baseEye = G.crouching ? 0.98 : 1.66;
    const targetY = baseEye + bobY + shake.shakeY;
    camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 12);
    // yatay sarsıntı (geçici offset yerine rotasyon ağırlıklı)

    // el feneri: pil + titreme + jumpscare kararması
    if (G.flashOn) G.battery = Math.max(0, G.battery - dt * 0.14);
    if (G.flickerT > 0) G.flickerT -= dt;
    let fi = G.flashOn ? 38 : 0;
    if (G.battery <= 0) fi = G.flashOn ? (Math.random() < 0.18 ? 0 : 1.6 + Math.random() * 1.2) : 0; // bitik pil: ölü, cılız bir kızarıklık
    else if (G.battery < 20) fi *= Math.random() < 0.12 ? 0.2 : 0.75;
    if (G.flickerT > 0) fi *= settings.get('reduceFlash') ? 0.25 : (Math.random() < 0.6 ? 0.0 : 0.4);
    // hafif doğal titreme
    fi *= 0.96 + Math.random() * 0.04;
    // Claude Duet (22.12): duvara çok yaklaşınca fener yüzeyi bembeyaz yakmasın (gözün uyum sağlaması gibi)
    fi *= Math.min(nearWallFactor(), nearSurfaceFactor(dt));
    if (jumpscare.flashCap != null) fi = Math.min(fi, jumpscare.flashCap); // yüz kameranın dibinde
    flashlight.intensity += (fi - flashlight.intensity) * Math.min(1, dt * 25);
    fillLight.intensity = flashlight.intensity * (world.flashSpill ?? 0.012);
    // yansıyan ışık: uzaklıkla azalır (yüzeye düşen ışık 1/d²), yakında duvara gömülünce de taşmasın
    {
      const bd = _bounce.has ? Math.max(0.6, _bounce.dist || 3) : 99;
      // yakın duvarda doğrudan ışık zaten güçlü: yansıma 1-2,5 m arasında devreye girer
      _bounce.want = _bounce.has ? flashlight.intensity * 0.05 * Math.min(1, 4 / (bd * bd)) * THREE.MathUtils.smoothstep(bd, 0.8, 2.5) : 0;
      _bounce.k += (_bounce.want - _bounce.k) * Math.min(1, dt * 10);
      bounceLight.intensity = _bounce.k;
      bounceLight.position.lerp(_bounce.p, Math.min(1, dt * 14));
      bounceLight.color.lerp(_bounce.c, Math.min(1, dt * 6));
      // gerçek kafa jumpscare'i: aynı ışık yüzün altına taşınır (sahneye yeni ışık eklemek tüm shader'ları yeniden derletirdi)
      const rig = jumpscare.rig;
      if (rig) { bounceLight.position.copy(rig.pos); bounceLight.color.set(rig.color); bounceLight.intensity = rig.intensity; }
      // dolabın içindeyken dışarısı aralıklardan sızan soluk, soğuk bir ışıkla seçilsin (Nöbetçi'nin silueti görünsün)
      else if (G.muzzleT > 0) { G.muzzleT -= dt; gun.muzzleWorld(bounceLight.position); bounceLight.color.set(0xffb060); bounceLight.intensity = gun.arms ? 2.5 : 14; }
      else if (G.locker) { const lk = G.locker; bounceLight.position.set(lk.x + lk.nx * 1.9, 2.3, lk.z + lk.nz * 1.9); bounceLight.color.set(0x7d8a9a); bounceLight.intensity = 2.6; }
    }
    ui.battery.style.width = G.battery.toFixed(0) + '%';
    ui.battery.classList.toggle('low', G.battery < 20);
    ui.flHud = ui.flHud || $('flashlight-hud'); if (ui.flHud) ui.flHud.classList.toggle('low', G.battery < 20);
    if (G.spareBat !== G._invBat) { G._invBat = G.spareBat; updateInventory(); }

    world.update(dt, elapsed, camera.position);
    pressure.lateUpdate(dt);
    updateEcho(dt);
    if (active) { updatePrompt(); checkZones(); }

    // ağ: 20 sn hiç ses gelmezse bağlantı kopmuş say (WebRTC bazen 'close' olayını geç bildirir)
    if (G.mode === 'online' && G.net && G.net.connected && G.net.silenceMs() > 20000) onPartnerLost();
    // ağ: konum gönder (10 Hz)
    if (G.mode === 'online' && G.net && G.net.connected) {
      G.sendTimer += dt;
      if (G.sendTimer > 0.1) {
        G.sendTimer = 0;
        G.net.send({ t: 'pos', x: +camera.position.x.toFixed(2), z: +camera.position.z.toFixed(2), yaw: +G.yaw.toFixed(2), era: G.era });
      }
    }
  } else {
    // lobi arka planı (Claude Duet, 22.12): fenerli biri koridorda yavaşça yürür; her 16 sn'de zaman kırılır, 1986 ↔ 2026
    updateLobby(dt);
  }

  // Claude Duet (22.12): korku ve fener pusu → ekran efektleri; toz zerreleri fener konisinde parlar
  if (postfx.active) {
    let f = 0;
    if (G.playing && stalker.mesh && stalker.mesh.visible) {
      const d = stalker.mesh.position.distanceTo(camera.position);
      f = Math.max(0, 1 - d / 12) * (stalker.state === 'chase' ? 1 : 0.6);
    }
    fearLevel += (f - fearLevel) * Math.min(1, dt * 3);
    const fogD = scene.fog && scene.fog.density ? Math.min(1.4, scene.fog.density / 0.06) : 0.5;
    const hz = G.playing ? (flashlight.intensity / 38) * fogD * Math.min(1, openAhead(4.5) / 4.5) * 0.05 : 0;
    hazeLevel += (hz - hazeLevel) * Math.min(1, dt * 6);
    postfx.setAtmosphere(fearLevel, hazeLevel);
    dust.update(elapsed, camera, flashlight, renderer.getPixelRatio(), fogD);
  }
  postfx.render(dt, elapsed);
}

// Lobi arka planında koğuş görünsün
function setLobbyEra(e) {
  lobbyEra = e;
  world.build(e);
  upgradeSurfaces(world.root);
  furnishWorld(world, 1, e);
  postfx.setEra(e);
  applyExposure();
  const el = $('lobby-era');
  if (el) { el.className = e; el.textContent = e === 'past' ? '1986\n14 MART · 02:41\nKABUL SALONU' : '2026\n14 MART · 03:17\nKABUL SALONU'; }
}
function updateLobby(dt) {
  bounceLight.intensity = 0;
  lobbyT += dt; lobbySwapT -= dt;
  if (lobbySwapT <= 0) {
    lobbySwapT = 16;
    document.body.classList.add('kirilma');
    setTimeout(() => document.body.classList.remove('kirilma'), 650);
    setLobbyEra(lobbyEra === 'past' ? 'future' : 'past');
  }
  const ph = (16 - lobbySwapT) / 16;
  camera.position.set(0.5 + Math.sin(lobbyT * 0.4) * 0.15, 1.62 + Math.sin(lobbyT * 1.7) * 0.02, 18.2 - ph * 5.5);
  camera.rotation.set(-0.04 + Math.sin(lobbyT * 0.23) * 0.05, (lobbyEra === 'future' ? 0.7 : 0) + Math.sin(lobbyT * 0.11) * 0.3, 0);
  const flick = Math.random() < (lobbyEra === 'future' ? 0.05 : 0.01) ? 0.15 : 1;
  flashlight.intensity += ((lobbyEra === 'future' ? 34 : 22) * flick - flashlight.intensity) * Math.min(1, dt * 20);
  fillLight.intensity = 0;
}
setLobbyEra('future');
animate();

// Hata ayıklama / test kancası (geliştirme için)
window.WARD9 = {
  postfx, dust, scape, crawler, watcher, setLobbyEra, showEraCard, voice, assetLib,
  G, scene, camera, renderer, jumpscare, audio, stalker, frozen, game, SECURITY_CODE,
  lockers, batteries, pressure, gun, ammoBoxes, dropBags, setpieces, fireGun, toggleGun, enterLocker, leaveLocker, interact, swapBattery,
  get world() { return world; },
  get toneLeakT() { return toneLeakT; },
  set toneLeakT(v) { toneLeakT = v; },
  loadChapter,
};
