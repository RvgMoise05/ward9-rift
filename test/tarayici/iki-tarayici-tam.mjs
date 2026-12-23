// Kullanım: iki-tarayici.mjs ile aynı. Ek olarak her bölümde iki tarafta gerçek yüz jumpscare'i, Gözcü ve geçen figür zorlanır,
// ekran kartı kaynakları yazdırılır. Ortam değişkenleri: KDUSUK=0 (kurucu da Yüksek), MDUSUK=1 (misafir Düşük), NOSTRESS=1, DUMPIO=1.
// Not: ekran kartı olmayan makinede (SwiftShader) iki tarayıcı birden Yüksek kalitede belleği doldurabilir; bu yüzden kurucu varsayılan Düşük.
// İki gerçek tarayıcıyla online oynanış: yerel PeerJS sunucusu, kurucu 1986, misafir 2026.
// Her bölümü durum yamalarıyla bitirir, iki tarafın da aynı bölüme geçtiğini, sesli sohbetin
// ve finalin iki tarafta aynı çıktığını denetler; iki sayfanın konsol hatalarını toplar.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { createRequire } from 'module';
// PEER_REQ: 'peer' paketinin kurulu olduğu klasördeki bir package.json (varsayılan: test/online)
const require = createRequire(process.env.PEER_REQ || new globalThis.URL('../online/package.json', import.meta.url).href);
const { PeerServer } = require('peer');
await new Promise((r) => PeerServer({ port: 9011, path: '/', host: '127.0.0.1' }, r));
const GAME_URL = 'http://127.0.0.1:8099/index.html?sinyal=127.0.0.1:9011';
const args = [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
const exe = await chromium.executablePath();
const errs = { K: [], M: [] };
const open = async (tag) => {
  const b = await puppeteer.launch({ executablePath: exe, args, headless: true, dumpio: process.env.DUMPIO === '1' });
  const p = await b.newPage();
  p.on('pageerror', (e) => errs[tag].push('PAGEERR ' + e.message));
  p.on('error', (e) => console.log('SAYFA ÇÖKTÜ', tag, e && e.message));
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) console.log('SAYFA YENİLENDİ', tag, f.url()); });
  p.on('console', (m) => { if (m.type() === 'error') errs[tag].push(m.text().slice(0, 160)); });
  if ((tag === 'K' && process.env.KDUSUK !== '0') || (tag === 'M' && process.env.MDUSUK === '1')) await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ward9-ayarlar', JSON.stringify({ quality: 'dusuk' })); } catch (e) {} });
  await p.setViewport({ width: 800, height: 450 });
  await p.goto(GAME_URL, { waitUntil: 'load', timeout: 90000 });
  await p.waitForFunction(() => !!window.WARD9, { timeout: 60000 });
  return { b, p };
};
const ok = [], bad = [];
const check = (c, msg) => { (c ? ok : bad).push(msg); console.log((c ? 'OK: ' : 'HATA: ') + msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (p, fn, ms = 60000, arg) => { try { await p.waitForFunction(fn, { timeout: ms, polling: 500 }, arg); return true; } catch { return false; } };

const K = await open('K'), M = await open('M');
await K.p.click('[data-action="create"]'); await K.p.click('[data-role="past"]');
await until(K.p, () => !document.getElementById('room-code').textContent.includes('·'), 30000);
const code = await K.p.$eval('#room-code', (e) => e.textContent.trim());
console.log('oda kodu', code);
await M.p.click('[data-action="join"]');
await M.p.$eval('#join-code', (e, c) => { e.value = c.toLowerCase(); }, code);
await M.p.click('[data-action="join-go"]');
check(await until(K.p, () => window.WARD9.G.playing && window.WARD9.G.mode === 'online' && !!window.WARD9.G.partner, 90000), 'kurucu: oyun başladı, arkadaş bağlı');
check(await until(M.p, () => window.WARD9.G.playing && window.WARD9.G.era === 'future' && !!window.WARD9.G.partner, 90000), 'misafir: 2026\'da, arkadaş bağlı');

// sesli sohbet: misafir V basılı tutar, kurucuda ses düzeyi gelir
await M.p.evaluate(() => window.WARD9.voice.press());
check(await until(K.p, () => window.WARD9.voice.remoteLevel > 0.001, 30000), 'sesli sohbet: misafir konuşunca kurucuya ses geldi');
await M.p.evaluate(() => window.WARD9.voice.release());

const both = async (fn, arg) => { await K.p.evaluate(fn, arg); await M.p.evaluate(fn, arg); };
const mine = (key, sub) => `(()=>{const W=window.WARD9,G=W.G,e=G.era;`;
const finishAndNext = async (ch, patchFn) => {
  await K.p.evaluate(patchFn, 'past'); await sleep(1500);
  await M.p.evaluate(patchFn, 'future'); await sleep(1500);
  const shown = (p) => until(p, () => !document.getElementById('ending-ui').classList.contains('hidden'), 30000);
  check(await shown(K.p) && await shown(M.p), `Bölüm ${ch}: iki tarafta da bölüm sonu ekranı`);
  if (ch === 5) return;
  await K.p.click('#btn-next-chapter'); await sleep(800); await M.p.click('#btn-next-chapter');
  const at = (p) => until(p, (n) => window.WARD9.G.chapter === n && window.WARD9.G.playing && !!window.WARD9.world.root.children.length, 120000, ch + 1);
  check(await at(K.p) && await at(M.p), `Bölüm ${ch + 1}'e iki taraf birlikte geçti`);
  await sleep(4000);
  await stress(ch + 1);
};

// Claude (22.12 akşam): her bölümde bugünkü yeni korku öğelerini iki tarafta da zorla
const stats = [];
const stress = async (ch) => {
  if (process.env.NOSTRESS === '1') return;
  for (const [tag, X] of [['K', K], ['M', M]]) {
    await until(X.p, () => window.WARD9.jumpscare.scanVariants.length >= 4, 90000);
    const r = await X.p.evaluate(async () => {
      const W = window.WARD9, J = W.jumpscare, out = { era: W.G.era };
      J._end(); J.enabled = true; J.timeSinceLast = 99;
      J.trigger({ kind: 'face', intensity: 1 }); // ağa da gider
      out.scan = !!(J.active && J.active.scan); out.v = J.active && J.active.scan && J.active.scan.v.head;
      out.watcher = W.watcher.enabled ? (W.watcher.force(), W.watcher.state) : 'kapalı';
      if (W.G.era === 'future') { W.crawler.force(); out.crawler = W.crawler.state; }
      out.stalker = !!(W.stalker && (W.stalker.R || W.stalker.mesh));
      return out;
    });
    await sleep(5000);
    const s2 = await X.p.evaluate(() => { const W = window.WARD9, J = W.jumpscare; let k = 0; while (J.active && k < 400) { J.update(0.05, {}); k++; } const i = W.renderer.info;
      return { bitti: !J.active, rig: J.rig === null, prog: i.programs.length, geo: i.memory.geometries, tex: i.memory.textures, tri: i.render.triangles, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : -1 }; });
    console.log('  kaynak', tag, 'B' + ch, JSON.stringify(s2));
    stats.push({ ch, tag, ...r, ...s2 });
    check(r.scan && s2.bitti && s2.rig, `Bölüm ${ch} ${tag === 'K' ? 'kurucu (1986)' : 'misafir (2026)'}: gerçek yüz jumpscare'i (${r.v}) açıldı ve temizlendi; Gözcü: ${r.watcher}${r.crawler ? ', geçen figür: ' + r.crawler : ''}`);
  }
};
await stress(1);
await finishAndNext(1, (era) => { const W = window.WARD9, G = W.G; W.game.patch({ blastOpen: true, cardPlaced: true, powerOn: true, escaped: { ...(G.state.escaped || {}), [era]: true } }); });
await finishAndNext(2, (era) => { const W = window.WARD9, G = W.G; W.game.patchCh2({ vaultOpen: true, reachedCore: { ...(G.state.ch2.reachedCore || {}), [era]: true } }); });
await finishAndNext(3, (era) => { const W = window.WARD9, G = W.G; W.game.patchCh3({ resonatorDone: true, sleepPassed: true, soundPassed: true, lightPassed: true, reachedChamber: { ...(G.state.ch3.reachedChamber || {}), [era]: true } }); });
await finishAndNext(4, (era) => { const W = window.WARD9, G = W.G; W.game.patchCh4({ hatchOpen: true, reachedHeart: { ...(G.state.ch4.reachedHeart || {}), [era]: true } }); });
// Bölüm 5: çapalar kurulur, iki taraf "UYU, ORHAN" seçer
await K.p.evaluate(() => window.WARD9.game.patchCh5({ anchorPower: [true, true, true] })); await sleep(1500);
await M.p.evaluate(() => window.WARD9.game.patchCh5({ anchorRod: [true, true, true], rodTaken: [true, true, true] })); await sleep(2500);
check(await until(K.p, () => window.WARD9.G.state.ch5.anchorRod.every(Boolean), 20000), 'Bölüm 5: 2026\'nın taktığı çubuklar 1986\'ya geçti');
await finishAndNext(5, (era) => { const W = window.WARD9, G = W.G; W.game.patchCh5({ choice: { ...(G.state.ch5.choice || {}), [era]: 'sleep' } }); });
const endK = await K.p.$eval('#ending-title', (e) => e.textContent), endM = await M.p.$eval('#ending-title', (e) => e.textContent);
check(endK === endM && /UYU/.test(endK), `final iki tarafta aynı: "${endK}" / "${endM}"`);

console.log('\nKAYNAKLAR:', stats.map((x) => `B${x.ch}${x.tag} prog ${x.prog} geo ${x.geo} tex ${x.tex}`).join(' | '));
console.log('\nKONSOL HATALARI kurucu:', [...new Set(errs.K)].slice(0, 6), '\nKONSOL HATALARI misafir:', [...new Set(errs.M)].slice(0, 6));
console.log(`\nSONUÇ: ${ok.length} OK, ${bad.length} HATA`);
await K.b.close(); await M.b.close();
process.exit(0);
