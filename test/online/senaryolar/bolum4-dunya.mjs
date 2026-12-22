// Bölüm 4 dünyası (main.js'e bağlanmadan önce): iki zamanda inşa, erişilebilirlik ve bulmaca zinciri
import { Chapter4, createChapter4State, LOCK_COLORS, FREQS, TARGET_CELL } from '../../../src/world/chapter4.js';
export default async (T) => {
  const { W, check, wait } = T;
  await T.waitFor(() => !!W(), 5000);
  const scene = W().scene, audio = W().audio;
  const st = { ch4: createChapter4State() };
  let note = '', tp = null;
  const world = new Chapter4(scene, audio);
  const game = {
    say() {}, showNote(t, b) { note = t + '\n' + b; },
    patchCh4(o) { st.ch4 = { ...st.ch4, ...o }; world.applyState(st); },
    teleport(x, z) { tp = [x, z]; },
  };
  world.state = st;
  const settle = () => { for (let i = 0; i < 120; i++) world.update(0.05, i * 0.05); };
  // ızgara BFS: oyuncu yarıçapı 0.32
  const reach = (sx, sz) => {
    const step = 0.25, minX = -9, minZ = -16, Wd = 73, Hd = 145, R = 0.32;
    const blocked = (x, z) => world.colliders.some((c) => !c.disabled && Math.max(c.minX, Math.min(x, c.maxX)) - x !== undefined && (((x - Math.max(c.minX, Math.min(x, c.maxX))) ** 2 + (z - Math.max(c.minZ, Math.min(z, c.maxZ))) ** 2) < R * R));
    const seen = new Uint8Array(Wd * Hd); const q = [];
    const idx = (i, j) => j * Wd + i;
    const si = Math.round((sx - minX) / step), sj = Math.round((sz - minZ) / step);
    seen[idx(si, sj)] = 1; q.push([si, sj]);
    for (let k = 0; k < q.length; k++) {
      const [i, j] = q[k];
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= Wd || nj >= Hd || seen[idx(ni, nj)]) continue;
        if (blocked(minX + ni * step, minZ + nj * step)) continue;
        seen[idx(ni, nj)] = 1; q.push([ni, nj]);
      }
    }
    const can = (id) => { const it = world.interactables.find((o) => o.id === id); if (!it) return false; return q.some(([i, j]) => Math.hypot(minX + i * step - it.pos.x, minZ + j * step - it.pos.z) < it.radius * 0.9); };
    return { cells: q.length, can };
  };
  const act = (id) => { const it = world.interactables.find((o) => o.id === id); it.action(st, game); settle(); };
  const sp = world.spawnPoint();

  // ---- 1986
  world.build('past'); world.applyState(st); settle();
  let r = reach(sp.x, sp.z);
  check(r.cells > 1500, `1986 başlangıç: ${r.cells} yürünebilir hücre`);
  check(r.can('lock0') && r.can('fanSwitch'), '1986: kilit panosu ve pervane şalteri erişilebilir');
  check(!r.can('freqDial'), '1986: Hücre 0 başta kapalı');
  // ---- 2026
  world.build('future'); world.applyState(st); settle();
  r = reach(sp.x, sp.z);
  check(r.can('lock0') && r.can('ventEntry'), '2026: lejant ve kanal girişi erişilebilir');
  check(!r.can('cell4Wall'), '2026: Hücre 4 başta kapalı');
  act('lock0'); check(st.ch4.legendRead && note.includes('LEJANT'), '2026: lejant okundu');
  const color = LOCK_COLORS[st.ch4.lockColors[TARGET_CELL]].name;
  check(note.includes('HÜCRE 4 — ' + color), `lejant Hücre 4'ü ${color} gösteriyor`);
  // ---- 1986: yanlış sonra doğru şalter
  world.build('past'); world.applyState(st); settle();
  const k4 = st.ch4.lockColors[TARGET_CELL]; const wrongK = (k4 + 1) % 6;
  act('lock' + wrongK);
  check(st.ch4.wrongCells === 1 && st.ch4.cellsOpen.filter(Boolean).length === 1, 'yanlış şalter başka bir hücre açtı (Nöbetçi için gürültü)');
  act('lock' + wrongK); act('lock' + k4);
  check(st.ch4.cellsOpen[TARGET_CELL], 'doğru renk Hücre 4\'ü açtı');
  act('fanSwitch'); check(st.ch4.fanOff, '1986: pervane durduruldu');
  // ---- 2026: Hücre 4 açık, frekans, kanal
  world.build('future'); world.applyState(st); settle();
  r = reach(sp.x, sp.z);
  check(r.can('cell4Wall'), '2026: 1986\'da açılan Hücre 4 açık kalmış');
  tp = null; act('ventEntry'); await wait(3000);
  check(!tp, '2026: frekans okunmadan tek yönlü kanala girilmiyor (kilitlenme önlemi)');
  act('cell4Wall'); check(st.ch4.freqRead && note.includes('HÜCRE 4'), '2026: frekans okundu');
  act('ventEntry'); await wait(3000);
  check(tp && Math.hypot(tp[0] - 3.6, tp[1] + 12.6) < 0.01, '2026: kanaldan Hücre 0\'a geçildi');
  r = reach(tp[0], tp[1]);
  check(r.can('cell0Release') && r.can('hatch'), '2026: Hücre 0 içinde acil kilit ve kapak erişilebilir');
  check(!r.can('lock0'), '2026: Hücre 0 koridordan enkazla ayrık');
  act('cell0Release'); check(st.ch4.cell0Open, '2026: acil kilit çekildi');
  act('hatch'); check(st.ch4.hatchPress.future && !st.ch4.hatchOpen, '2026: kapağa basıldı, 1986 bekleniyor');
  // ---- 1986: Hücre 0, kadran, kapak
  world.build('past'); world.applyState(st); settle();
  r = reach(sp.x, sp.z);
  check(r.can('freqDial') && r.can('hatch'), '1986: Hücre 0 içeriden açıldı, kadran erişilebilir');
  act('hatch'); check(!st.ch4.hatchPress.past || st.ch4.dialIndex === st.ch4.freqIndex, 'yanlış frekansla kapak dönmüyor');
  while (st.ch4.dialIndex !== st.ch4.freqIndex) act('freqDial');
  check(FREQS[st.ch4.dialIndex] === FREQS[st.ch4.freqIndex], 'kadran doğru frekansa ayarlandı');
  act('hatch'); check(st.ch4.hatchOpen, 'iki zaman da çevirince kapak açıldı');
  const notes = world.interactables.filter((i) => i.id.startsWith('lore4')).length;
  check(notes === 4, 'Bölüm 4\'te 4 hikâye notu var');
  world.clear(); scene.remove(world.root);
};
