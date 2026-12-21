// Bölüm 5 (final) dünyası: iki zamanda inşa, erişilebilirlik, çapalar ve üç son
import { Chapter5, createChapter5State, anchorsStable, resolveChoice, ENDINGS } from '../../../src/world/chapter5.js';
export default async (T) => {
  const { W, check } = T;
  await T.waitFor(() => !!W(), 5000);
  const scene = W().scene, audio = W().audio;
  let st = { ch5: createChapter5State() };
  const world = new Chapter5(scene, audio);
  const game = { say() {}, showNote() {}, patchCh5(o) { st.ch5 = { ...st.ch5, ...o }; world.applyState(st); } };
  world.state = st;
  const reachAll = (sx, sz) => {
    const step = 0.25, minX = -11, minZ = -11, Wd = 89, Hd = 113, R = 0.32;
    const blocked = (x, z) => world.colliders.some((c) => !c.disabled && ((x - Math.max(c.minX, Math.min(x, c.maxX))) ** 2 + (z - Math.max(c.minZ, Math.min(z, c.maxZ))) ** 2) < R * R);
    const seen = new Uint8Array(Wd * Hd), q = [[Math.round((sx - minX) / step), Math.round((sz - minZ) / step)]];
    seen[q[0][1] * Wd + q[0][0]] = 1;
    for (let k = 0; k < q.length; k++) { const [i, j] = q[k]; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= Wd || nj >= Hd || seen[nj * Wd + ni]) continue; if (blocked(minX + ni * step, minZ + nj * step)) continue; seen[nj * Wd + ni] = 1; q.push([ni, nj]); } }
    return (id) => { const it = world.interactables.find((o) => o.id === id); return it && q.some(([i, j]) => Math.hypot(minX + i * step - it.pos.x, minZ + j * step - it.pos.z) < it.radius * 0.9); };
  };
  const act = (id) => world.interactables.find((o) => o.id === id).action(st, game);
  const sp = world.spawnPoint();
  for (const era of ['past', 'future']) {
    world.build(era); world.applyState(st);
    const can = reachAll(sp.x, sp.z);
    const ids = world.interactables.map((i) => i.id).filter((id) => !id.startsWith('lore5') || true);
    const unreachable = ids.filter((id) => !can(id));
    check(unreachable.length === 0, `${era}: tüm etkileşimler erişilebilir ${unreachable.join(',')}`);
  }
  // çapalar
  world.build('future'); world.applyState(st);
  act('anchor0'); check(!st.ch5.anchorRod[0], '2026: çubuk olmadan çapaya takılamıyor');
  for (const i of [0, 1, 2]) act('rod' + i);
  check(st.ch5.rodTaken.every(Boolean), '2026: üç çubuk alındı');
  for (const i of [0, 1, 2]) act('anchor' + i);
  check(st.ch5.anchorRod.every(Boolean) && anchorsStable(st.ch5) === 0, '2026: çubuklar takıldı, 1986 gücü bekleniyor');
  act('choiceStop'); check(!st.ch5.choice.future, 'çapalar kararsızken konsol çalışmıyor');
  world.build('past'); world.applyState(st);
  for (const i of [0, 1, 2]) act('anchor' + i);
  check(anchorsStable(st.ch5) === 3, '1986 güç verdi: üç çapa kararlı');
  // sonlar
  const base = JSON.parse(JSON.stringify(st.ch5));
  const run = (a, b, preSplit = 0) => { const c = { ...base, splitCount: preSplit, choice: { past: a, future: b }, ending: '' }; return resolveChoice(c); };
  check(run('stop', 'stop').ending === 'stop', 'ikisi de DURDUR → Sabah sonu');
  check(run('sleep', 'sleep').ending === 'sleep', 'ikisi de UYU → Uyu Orhan sonu');
  const r1 = run('stop', 'sleep');
  check(r1.split && r1.choice.past === '' && r1.splitCount === 1, 'farklı seçim ilk seferde: çatlak, bir şans daha');
  check(run('stop', 'sleep', 1).ending === 'broken', 'ikinci kez farklı → Kırık sonu');
  // konsol akışı (iki zamanın sırayla basması)
  act('choiceSleep'); world.build('future'); world.applyState(st); act('choiceSleep');
  check(st.ch5.ending === 'sleep', 'konsollardan iki zaman "UYU" seçti → son');
  check(!!ENDINGS.stop.text && !!ENDINGS.sleep.text && !!ENDINGS.broken.text, 'üç son metni var');
  check(world.interactables.filter((i) => i.id.startsWith('lore5')).length === 2, 'Bölüm 5\'te 2 hikâye notu var');
  world.clear(); scene.remove(world.root);
};
