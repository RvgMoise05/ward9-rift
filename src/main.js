// ============================================================================
// src/main.js — WARD 9: ZAMAN KIRIĞI
// Oyun döngüsü, birinci şahıs kontrol, etkileşim, bulmaca mantığı,
// ağ senkronu, solo zaman kayması.
// ============================================================================
import * as THREE from 'three';
import { HorrorAudio } from './engine/audio.js';
import { NetSession, generateRoomCode, normalizeRoomCode, describeNetError } from './engine/network.js';
import { JumpscareDirector } from './engine/jumpscare.js';
import { Chapter1, createGameState, SECURITY_CODE, leversCorrect } from './world/chapter1.js';
import { Chapter2, createChapter2State, racksSolved } from './world/chapter2.js';
import { Chapter3, createChapter3State, CH3_COUNTDOWN_SEC, allSealsPassed, orderMatches } from './world/chapter3.js';
import { Stalker } from './engine/creature.js';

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
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 80);
camera.rotation.order = 'YXZ';
scene.add(camera);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// El feneri (kameraya bağlı spot)
const flashlight = new THREE.SpotLight(0xfff1d6, 0, 22, 0.48, 0.55, 1.3);
flashlight.position.set(0.15, -0.1, 0.1);
const flashTarget = new THREE.Object3D();
flashTarget.position.set(0, 0, -6);
camera.add(flashlight);
camera.add(flashTarget);
flashlight.target = flashTarget;
// fenerin yakın çevreyi hafif aydınlatması
const fillLight = new THREE.PointLight(0xffe6c0, 0, 3.5, 2);
camera.add(fillLight);

// ---------------------------------------------------------------------------
// Oyun durumu
// ---------------------------------------------------------------------------
const audio = new HorrorAudio();
const ch1World = new Chapter1(scene, audio);
const ch2World = new Chapter2(scene, audio);
const ch3World = new Chapter3(scene, audio);
const worlds = { 1: ch1World, 2: ch2World, 3: ch3World };
let world = ch1World;

function createFullState() {
  return {
    ...createGameState(),
    chapter: 1,
    readyCh2: { past: false, future: false },
    readyCh3: { past: false, future: false },
    ch2: createChapter2State(),
    ch3: createChapter3State(),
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
  overlay: ui.jsOverlay,
  blackoutLights: (s) => { world.blackout = s; G.flickerT = s; },
  isActive: () => G.playing && !G.paused && !G.modal && !G.endingShown,
  onTrigger: (evt) => { if (G.mode === 'online' && G.net) G.net.send({ t: 'scare', ...evt }); },
});

// Nöbetçi: 2026'da kovalayan varlık (Claude Duet, src/engine/creature.js)
const stalker = new Stalker({
  scene, audio, world, jumpscare, camera,
  send: (m) => { if (G.mode === 'online' && G.net) G.net.send(m); },
  say: (t, sec) => say(t, sec),
  onCatch: () => {
    // Adil korku: ilerleme silinmez, oyuncu Kabul Salonu'nda uyanır
    const sp = world.spawnPoint();
    camera.position.set(sp.x, 1.66, sp.z); G.yaw = sp.yaw; G.pitch = 0;
    G.battery = Math.max(G.battery, 35);
    say(G.chapter === 2
      ? 'Islak, uzun parmaklar… sonra karanlık. Asansör boşluğunun dibinde, nefes nefese uyanıyorsun.'
      : 'Soğuk parmaklar… sonra karanlık. Kabul salonunun zemininde, nefes nefese uyanıyorsun.', 5.5);
    if (G.mode === 'online') radioLog('sys', 'Telsize çığlığın gitti. Arkadaşın neler olduğunu duydu.');
  },
});

// ---------------------------------------------------------------------------
// Lobi akışı
// ---------------------------------------------------------------------------
const menus = ['menu-main', 'menu-create', 'menu-waiting', 'menu-join', 'menu-solo', 'menu-controls'];
function showMenu(id) { for (const m of menus) $(m).classList.toggle('hidden', m !== id); }

let pendingNet = null;
document.querySelectorAll('#lobby [data-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.init();
    const a = btn.dataset.action;
    if (a === 'create') showMenu('menu-create');
    else if (a === 'join') { showMenu('menu-join'); setTimeout(() => $('join-code').focus(), 50); }
    else if (a === 'solo') showMenu('menu-solo');
    else if (a === 'controls') showMenu('menu-controls');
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
$('join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') doJoin(); });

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
  for (const m of [ui.ending, ui.keypad, ui.note, ui.pause]) m.classList.add('hidden');

  for (const w of Object.values(worlds)) w.clear();
  world = worlds[ch];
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

  const sp = world.spawnPoint();
  camera.position.set(sp.x, 1.66, sp.z);
  G.yaw = sp.yaw; G.pitch = 0;

  if (ui.objTitle) {
    ui.objTitle.textContent = ch === 3 ? 'BÖLÜM 3 · B3 LABORATUVAR' : (ch === 2 ? 'BÖLÜM 2 · B2 ARŞİV' : 'BÖLÜM 1 · KAÇIŞ');
  }
  updateEraBadge();
  updateObjectives();
  showChapterTitle();

  audio.startAmbience(G.era);
  audio.setChapterAmbience?.(ch, G.era, { drained: !!(G.state.ch2 && G.state.ch2.valveOpen) });
  jumpscare.reset();
  if (ch === 1 || ch === 2) {
    stalker.setChapter(ch);
    stalker.reset(G.era);
  } else {
    // Bölüm 3: Claude Duet'in B3 varlık modu bağlanana kadar eski düğümler devre dışı
    stalker.reset(null);
  }

  requestPointerLock();
  if (ch === 3) {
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

function startGame(mode, role, chapterNum = 1) {
  G.mode = mode;
  G.myRole = role;
  G.era = role;
  if (mode === 'solo') G.state = createFullState();
  const targetCh = mode === 'online' ? (G.state.chapter || 1) : chapterNum;
  G.holdingCard = false;
  ch1World.cardHeldLocal = false;
  G.endingShown = false;
  G.playing = true;
  G.paused = false;
  G.elapsed = 0;
  G.battery = 100;
  G.flashOn = true;

  ui.lobby.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.soloHint.classList.toggle('hidden', mode !== 'solo');
  ui.partnerHud.classList.toggle('hidden', mode !== 'online');
  ui.partnerHud.classList.remove('off');
  ui.partnerText.textContent = 'Arkadaşın bağlı · ' + (role === 'past' ? 'O: 1986 GEÇMİŞ' : 'O: 2026 GELECEK');
  ui.radioLog.innerHTML = '';
  radioLog('sys', mode === 'online' ? 'Telsiz bağlandı. [1-4] ile hızlı mesaj gönder.' : 'Tek başına test modu. T ile zaman değiştir.');

  audio.init();
  loadChapter(targetCh);
}

function showChapterTitle() {
  if (ui.chapterNum) ui.chapterNum.textContent = G.chapter === 3 ? 'BÖLÜM 3' : (G.chapter === 2 ? 'BÖLÜM 2' : 'BÖLÜM 1');
  if (ui.chapterName) ui.chapterName.textContent = G.chapter === 3 ? 'B3 KRONOBİYOLOJİ LABORATUVARI' : (G.chapter === 2 ? 'B2 ARŞİV & ZAMAN KASASI' : 'KABUL & KARANTİNA KORİDORU');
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
  if (G.net) { G.net.close(); G.net = null; }
  audio.stopAmbience();
  document.exitPointerLock?.();
  for (const m of [ui.pause, ui.ending, ui.disconnect, ui.keypad, ui.note, ui.clickToPlay]) m.classList.add('hidden');
  G.modal = null;
  ui.hud.classList.add('hidden');
  ui.lobby.classList.remove('hidden');
  showMenu('menu-main');
  G.mode = null;
  G.chapter = 1;
  G.state = createFullState();
  if (ui.ch3Clock) ui.ch3Clock.classList.add('hidden');
  ch1World.clear();
  ch2World.clear();
  ch3World.clear();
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
  world.build(G.era);
  world.applyState(G.state);
  world.createEcho();
  // konum aynı kalır; duvar içine düşmemek için güvenli değilse spawn
  camera.position.set(pos.x, 1.66, pos.z);
  if (collides(camera.position.x, camera.position.z)) { const sp = world.spawnPoint(); camera.position.set(sp.x, 1.66, sp.z); }
  stalker.setEra(G.era);
  updateEraBadge();
  updateObjectives();
  audio.timeShift();
  audio.startAmbience(G.era);
  audio.setChapterAmbience?.(G.chapter, G.era, { drained: !!(G.state.ch2 && G.state.ch2.valveOpen) });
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
function mergeStates(a, b) { return mergeDeep(mergeDeep(createFullState(), a), b); }

function applyGameState(newState, fromNet = false) {
  const prev = G.state;
  const base = createFullState();
  G.state = fromNet
    ? mergeStates(prev, newState)
    : {
        ...base, ...newState,
        escaped: { ...base.escaped, ...(newState.escaped || {}) },
        readyCh2: { ...base.readyCh2, ...(newState.readyCh2 || {}) },
        readyCh3: { ...base.readyCh3, ...(newState.readyCh3 || {}) },
        ch2: {
          ...base.ch2, ...(newState.ch2 || {}),
          vaultSync: { ...base.ch2.vaultSync, ...((newState.ch2 && newState.ch2.vaultSync) || {}) },
          reachedCore: { ...base.ch2.reachedCore, ...((newState.ch2 && newState.ch2.reachedCore) || {}) },
        },
        ch3: {
          ...base.ch3, ...(newState.ch3 || {}),
          resonatorInput: { ...base.ch3.resonatorInput, ...((newState.ch3 && newState.ch3.resonatorInput) || {}) },
          reachedChamber: { ...base.ch3.reachedChamber, ...((newState.ch3 && newState.ch3.reachedChamber) || {}) },
        },
      };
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
  }
  if (G.playing && G.chapter === 1 && ((G.state.readyCh2 && G.state.readyCh2.past && G.state.readyCh2.future) || G.state.chapter === 2)) {
    G.state.chapter = 2;
    loadChapter(2);
    return;
  }
  if (G.playing && G.chapter === 2 && ((G.state.readyCh3 && G.state.readyCh3.past && G.state.readyCh3.future) || G.state.chapter === 3)) {
    G.state.chapter = 3;
    loadChapter(3);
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
  const items = G.chapter === 3 ? [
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
}

function updateInventory() {
  const s = G.state;
  let txt = '';
  if (G.chapter === 1) {
    if (G.era === 'past' && s.wedgeTaken && !s.door104Propped) txt = 'Kapı takozu';
    if (G.era === 'past' && G.holdingCard) txt = '🃏 Anahtar kart (1986)';
    if (G.era === 'future' && s.cardTaken && !s.blastOpen) txt = '🃏 Paslı anahtar kart';
  } else if (G.chapter === 3) {
    const c3 = s.ch3 || {};
    const parts = [];
    if (c3.sleepPassed) parts.push('✓ Uyku');
    if (c3.soundPassed) parts.push('✓ Ses');
    if (c3.lightPassed) parts.push('✓ Işık');
    if (c3.loopCount > 0) parts.push('Döngü #' + c3.loopCount);
    txt = parts.join('  ·  ');
  } else {
    const c2 = s.ch2 || {};
    const parts = [];
    if (G.era === 'past' && c2.tapeTaken && !c2.tapeBoxed) parts.push('🎞️ Aral\'ın Bandı');
    if (G.era === 'past' && c2.pumpWedgeTaken && !c2.pumpDoorBlocked) parts.push('🔧 Demir Çubuk');
    if (c2.shelfFileTaken) parts.push('1:' + c2.combo[0]);
    if (c2.tapeHeard) parts.push('2:' + c2.combo[1]);
    if (c2.vaultSyncRevealed) parts.push('3:' + c2.combo[2]);
    txt = parts.join('  ·  ');
  }
  ui.inventory.textContent = txt;
  ui.inventory.classList.toggle('hidden', !txt);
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
      ui.ending.classList.remove('hidden');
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
      ui.ending.classList.remove('hidden');
      document.exitPointerLock?.();
    }, 2200);
  } else if (G.chapter === 3 && s.ch3 && s.ch3.resonatorDone && s.ch3.reachedChamber.past && s.ch3.reachedChamber.future && !G.endingShown) {
    G.endingShown = true;
    if (ui.endingSmall) ui.endingSmall.textContent = 'BÖLÜM 3 TAMAMLANDI';
    if (ui.endingTitle) ui.endingTitle.textContent = 'ZAMAN KIRIĞININ ÖNÜNDE';
    if (ui.endingText) ui.endingText.textContent = 'Rezonatör iki zamanı aynı frekansta kilitledi. Önünüzde, B4 Mühürlü Koğuşlar ve kırığın kalbi nabız gibi atıyor…';
    if (ui.endingHint) ui.endingHint.textContent = 'Bölüm 4: Mühürlü Koğuşlar — yakında.';
    if (ui.btnNextChapter) ui.btnNextChapter.classList.add('hidden');
    setTimeout(() => {
      ui.ending.classList.remove('hidden');
      document.exitPointerLock?.();
    }, 2200);
  }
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
  else if (k === 'e') interact();
  else if (k === 't') shiftTimeline();
  else if (k === 'n') ui.objectives.classList.toggle('hidden');
  else if (k === 'c') { G.crouching = !G.crouching; }
  else if (k === 'm') { const muted = audio.toggleMute(); say(muted ? 'Ses kapalı' : 'Ses açık', 1.5); }
  else if (['1', '2', '3', '4'].includes(k)) sendRadio(Number(k));
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

document.addEventListener('mousemove', (e) => {
  if (!G.playing || G.paused || G.modal) return;
  if (document.pointerLockElement !== canvas) return;
  G.yaw -= e.movementX * 0.0022;
  G.pitch -= e.movementY * 0.0022;
  G.pitch = Math.max(-1.45, Math.min(1.45, G.pitch));
});

canvas.addEventListener('click', () => {
  if (G.playing && !G.modal && document.pointerLockElement !== canvas) {
    ui.pause.classList.add('hidden');
    G.paused = false;
    requestPointerLock();
  }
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
    const nextCh = G.chapter === 1 ? 2 : 3;
    if (G.mode === 'solo') {
      G.state.chapter = nextCh;
      loadChapter(nextCh);
    } else if (nextCh === 2) {
      const nextReady = { ...(G.state.readyCh2 || { past: false, future: false }), [G.era]: true };
      const both = nextReady.past && nextReady.future;
      ui.btnNextChapter.textContent = both ? 'B2\'ye iniliyor…' : 'Arkadaşın bekleniyor…';
      applyGameState({ ...G.state, readyCh2: nextReady, chapter: both ? 2 : 1 });
      syncState();
    } else {
      const nextReady = { ...(G.state.readyCh3 || { past: false, future: false }), [G.era]: true };
      const both = nextReady.past && nextReady.future;
      ui.btnNextChapter.textContent = both ? 'B3\'e iniliyor…' : 'Arkadaşın bekleniyor…';
      applyGameState({ ...G.state, readyCh3: nextReady, chapter: both ? 3 : 2 });
      syncState();
    }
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
  G.flashOn = !G.flashOn;
  audio.flashlightClick(G.flashOn);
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

function moveWithCollision(dx, dz) {
  const p = camera.position;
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
}

function updatePrompt() {
  if (G.modal) { ui.prompt.classList.add('hidden'); ui.crosshair.classList.remove('active'); return; }
  const target = findInteraction();
  if (!target) { ui.prompt.classList.add('hidden'); ui.crosshair.classList.remove('active'); return; }
  ui.crosshair.classList.add('active');
  let text;
  if (target.type === 'obj') text = target.it.label(G.state);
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
    if (jumpscare.scripted('corridorEnter', { kind: 'flicker', intensity: 0.5 })) say('Koridorun sonundaki kırmızı ışık yanıp sönüyor: KARANTİNA.', 4);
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

let ch3BeatTimer = 0;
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
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  if (G.playing) {
    G.elapsed += dt;
    const active = !G.paused && !G.modal;

    // hareket
    let moving = false, running = false;
    if (active) {
      const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      const r = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const inWater = typeof world.inWater === 'function' && world.inWater(camera.position);
      running = (keys.has('shift')) && f > 0 && !G.crouching;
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

    // kafa sallanması
    const bobY = moving ? Math.sin(G.bobT) * (running ? 0.045 : 0.028) : 0;
    const bobX = moving ? Math.cos(G.bobT * 0.5) * 0.015 : 0;

    // jumpscare yönetmeni
    const shake = jumpscare.update(dt, { danger: dangerLevel(), moving });
    if (G.chapter === 1 || G.chapter === 2) {
      stalker.update(dt, {
        active: active && !G.endingShown, era: G.era, mode: G.mode, state: G.state,
        pos: camera.position, running, moving, flashOn: G.flashOn && G.battery > 0,
        crouching: !!G.crouching, inWater: typeof world.inWater === 'function' && world.inWater(camera.position),
      });
    }
    if (G.chapter === 3 && active && !G.endingShown) updateCh3Clock(dt);

    camera.rotation.y = G.yaw;
    camera.rotation.x = G.pitch + shake.shakeY * 0.5;
    camera.rotation.z = shake.shakeRoll * 0.3 + (moving ? Math.sin(G.bobT * 0.5) * 0.004 : 0);
    const baseEye = G.crouching ? 0.98 : 1.66;
    const targetY = baseEye + bobY + shake.shakeY;
    camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 12);
    // yatay sarsıntı (geçici offset yerine rotasyon ağırlıklı)

    // el feneri: pil + titreme + jumpscare kararması
    if (G.flashOn) G.battery = Math.max(0, G.battery - dt * 0.12);
    if (G.flickerT > 0) G.flickerT -= dt;
    let fi = G.flashOn ? 38 : 0;
    if (G.battery <= 0) fi = 0;
    else if (G.battery < 20) fi *= Math.random() < 0.12 ? 0.2 : 0.75;
    if (G.flickerT > 0) fi *= Math.random() < 0.6 ? 0.0 : 0.4;
    // hafif doğal titreme
    fi *= 0.96 + Math.random() * 0.04;
    flashlight.intensity += (fi - flashlight.intensity) * Math.min(1, dt * 25);
    fillLight.intensity = flashlight.intensity * 0.012;
    ui.battery.style.width = G.battery.toFixed(0) + '%';
    ui.battery.classList.toggle('low', G.battery < 20);

    world.update(dt, elapsed, camera.position);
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
    // lobi arka planı: yavaş dönen karanlık kamera
    camera.position.set(Math.sin(elapsed * 0.05) * 2, 1.7, 16);
    camera.rotation.set(0, Math.sin(elapsed * 0.07) * 0.4, 0);
    flashlight.intensity = 0;
  }

  renderer.render(scene, camera);
}

// Lobi arka planında koğuş görünsün
world.build('future');
animate();

// Hata ayıklama / test kancası (geliştirme için)
window.WARD9 = {
  G, scene, camera, jumpscare, audio, stalker, SECURITY_CODE,
  get world() { return world; },
  loadChapter,
};
