// Ward 9 online testi: yerel PeerJS sinyal sunucusu açar, iki oyuncuyu ayrı süreçlerde
// gerçek WebRTC ile bağlar ve senaryoları oynatır. Kullanım: npm install && npm test
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { PeerServer } from 'peer';
const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 9000 + Math.floor(Math.random() * 500);
await new Promise((r) => PeerServer({ port: PORT, path: '/', host: '127.0.0.1' }, r));
const SCENARIOS = [
  ['Bölüm 1 baştan sona (1986 kurar, 2026 katılır)', 'senaryolar/bolum1-kurucu.mjs', 'senaryolar/bolum1-misafir.mjs'],
  ['Kopma ve aynı kodla geri dönme (2026 kurar)', 'senaryolar/kopma-kurucu.mjs', 'senaryolar/kopma-misafir.mjs'],
  ['Bölüm 4\'te kopup geri dönme (2026 kurar)', 'senaryolar/kopma-b4-kurucu.mjs', 'senaryolar/kopma-b4-misafir.mjs'],
  ['Bölüm 1 → Bölüm 2 geçişi ve Bölüm 2 zinciri (1986 kurar)', 'senaryolar/bolum2-kurucu.mjs', 'senaryolar/bolum2-misafir.mjs'],
  ['Nöbetçi Bölüm 2 davranışı (tek oyuncu, 2026)', 'senaryolar/nobetci-b2.mjs', null],
  ['Nöbetçi her bölümde gerçekten kovalar (tek oyuncu, 2026)', 'senaryolar/nobetci-kovalama.mjs', null],
  ['Saklanma dolapları ve yedek piller (tek oyuncu)', 'senaryolar/dolap-pil.mjs', null],
  ['Psikolojik baskı: sönen ışıklar, sahte alarm, kapı gürültüsü, avlanma', 'senaryolar/baski.mjs', null],
  ['Tabanca ve koşu nefesi (tek oyuncu, 2026)', 'senaryolar/silah-nefes.mjs', null],
  ['Çuvallı yaratığın hayalet atlayışı (tek oyuncu, 2026)', 'senaryolar/cuval-atlayis.mjs', null],
  ['Kurgulanmış büyük anlar: Nöbetçi\'nin her bölümdeki gelişi, 1986 sahnesi', 'senaryolar/sahneler.mjs', null],
  ['Selena: ekrana yapışan kanlı eller, omzunun üstünde duran Selena (tek oyuncu)', 'senaryolar/selena-halleri.mjs', null],
  ['Yakalanma: yakalayan kendi bedeniyle ekrana atılır; erkek yüzü seyrek (tek oyuncu, 2026)', 'senaryolar/yakalanma.mjs', null],
  ['Bölüm 3 varlıkları: donmuş Orhan, ton ve ışık yemi (tek oyuncu, 2026)', 'senaryolar/nobetci-b3.mjs', null],
  ['Bölüm 3 → 4 → 5 geçişleri ve Bölüm 4 zinciri (1986 kurar)', 'senaryolar/bolum34-kurucu.mjs', 'senaryolar/bolum34-misafir.mjs'],
  ['Final iki oyuncu: çapalar, sızıntı, öfke ve konsol seçimi yarışı (1986 kurar)', 'senaryolar/final-kurucu.mjs', 'senaryolar/final-misafir.mjs'],
  ['Bölüm 4 dünyası ve bulmaca zinciri (tek oyuncu)', 'senaryolar/bolum4-dunya.mjs', null],
  ['Bölüm 5 (final) dünyası, çapalar ve üç son (tek oyuncu)', 'senaryolar/bolum5-dunya.mjs', null],
  ['Hikâye notları (tek oyuncu, iki zaman)', 'senaryolar/hikaye-notlari.mjs', null],
  ['Sesli sohbet: V basılı tut konuş, arkadaşın sesi temiz gelir (2026 kurar)', 'senaryolar/telsiz-kurucu.mjs', 'senaryolar/telsiz-misafir.mjs'],
  ['Kontrol noktası, kaldığın yerden devam ve altyazı (tek oyuncu)', 'senaryolar/kontrol-noktasi.mjs', null],
];
const runOne = (name, scen, shared) => new Promise((resolve) => {
  const p = spawn(process.execPath, ['--import', './register.mjs', 'player.mjs', name, scen, String(PORT), shared], { cwd: here });
  let out = '';
  const timer = setTimeout(() => { out += `[${name}] HATA: zaman aşımı\n`; p.kill(); }, 120000);
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', () => {});
  p.on('exit', () => { clearTimeout(timer); resolve(out); });
});
let fail = 0;
// Yalnızca bazı senaryolar: SADECE="Bölüm 3" npm test
const ONLY = process.env.SADECE || '';
for (const [title, a, b] of SCENARIOS.filter(([t]) => !ONLY || t.includes(ONLY))) {
  const shared = fs.mkdtempSync(path.join(os.tmpdir(), 'ward9-'));
  console.log(`\n=== ${title} ===`);
  const [oa, ob] = await Promise.all([runOne(b ? 'KURUCU' : 'TEK', a, shared), b ? runOne('MİSAFİR', b, shared) : Promise.resolve('BİTTİ')]);
  for (const line of (oa + ob).split('\n')) if (/ (OK|HATA): |DEBUG/.test(line)) { console.log(line); if (line.includes('HATA:')) fail++; }
  if (!oa.includes('BİTTİ') || !ob.includes('BİTTİ')) { console.log('HATA: bir oyuncu senaryoyu bitiremedi'); fail++; }
}
console.log(fail ? `\n${fail} HATA` : '\nTÜM TESTLER GEÇTİ');
process.exit(fail ? 1 : 0);
