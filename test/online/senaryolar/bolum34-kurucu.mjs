// Senaryo: Bölüm 3 → Bölüm 4 → Bölüm 5 geçişleri ve Bölüm 4 zinciri, iki oyuncu — kurucu (1986)
export default async (T) => {
  const { W, $, wait, check, use } = T;
  check(await T.host('past'), 'oda kuruldu (1986)');
  await T.waitFor(() => T.flag('hazirM'), 30000);
  await wait(600);
  W().game.patch({ chapter: 3 }); // testi kısaltmak için doğrudan Bölüm 3
  check(await T.waitFor(() => W().G.chapter === 3, 5000), 'paylaşılan durum Bölüm 3\'e geçti');
  check(W().stalker.chapter === 3, 'Nöbetçi Bölüm 3 profiline geçti');
  const c3 = () => W().G.state.ch3;
  check(c3().clockStartAt > 0, '1986 03:04 geri sayımını başlattı');
  await use('toneGen');
  check(c3().toneOn, '1986 ton jeneratörünü açtı');
  T.set('tonAcik');
  W().toneLeakT = 26; // tonun 25 sn'yi geçtiğini taklit et
  check(await T.waitFor(() => W().stalker.leakActive && W().stalker.mesh.visible, 5000), 'ton çok uzun açık kalınca Nöbetçi 1986\'ya sızdı');
  W().stalker.leakUntil = 0; W().stalker.cooldown = 1e9;
  await use('toneGen');
  check(!c3().toneOn, 'ton kapatıldı (1986 kendi değerini geri alabildi)');
  await T.waitFor(() => T.flag('rezHazirM'), 30000);
  W().game.patchCh3({ resonatorInput: { ...c3().resonatorInput, past: [...c3().resonatorOrder] } });
  check(await T.waitFor(() => c3().resonatorDone, 8000), 'iki zaman aynı anda sırayı girdi: rezonatör açıldı (birleşen durumdan)');
  W().camera.position.set(0, 1.66, -16.5);
  check(await T.waitFor(() => !$('ending-ui').classList.contains('hidden'), 12000), 'Bölüm 3 sonu ekranı açıldı');
  check(/Bölüm 4/.test($('btn-next-chapter').textContent), 'düğme Bölüm 4\'ü gösteriyor');
  $('btn-next-chapter').click();
  check(await T.waitFor(() => W().G.chapter === 4, 15000), 'iki oyuncu hazır olunca Bölüm 4 yüklendi');
  check(W().stalker.chapter === 4, 'Nöbetçi Bölüm 4 profiline geçti');
  W().stalker.cooldown = 1e9;
  const c4 = () => W().G.state.ch4;
  // kilit şalterleri duvarda 0,5 m arayla dizili: tam önünden bak ve E'ye bas
  const useLock = async (k) => {
    const it = W().world.interactables.find((i) => i.id === 'lock' + k);
    W().camera.position.set(it.pos.x + 0.9, 1.66, it.pos.z); W().G.yaw = Math.PI / 2; W().G.pitch = 0;
    await wait(250); T.key('e'); await wait(50); T.key('e', 'keyup'); await wait(300);
  };
  check(await T.waitFor(() => c4().legendRead, 20000), '2026\'nın okuduğu lejant 1986\'ya geçti');
  const k4 = c4().lockColors[3], wrong = (k4 + 1) % 6;
  await useLock(wrong);
  check(c4().wrongCells === 1, 'yanlış şalter yanlış hücreyi açtı');
  await useLock(wrong); await useLock(k4);
  if (!(c4().cellsOpen[3] && c4().cellsOpen.filter(Boolean).length === 1)) console.log('DEBUG', JSON.stringify(c4().cellsOpen), wrong, k4, JSON.stringify(c4().lockColors));
  check(c4().cellsOpen[3] && c4().cellsOpen.filter(Boolean).length === 1, 'yanlış hücre kapandı, Hücre 4 açık');
  T.set('hucreK');
  await use('fanSwitch');
  check(c4().fanOff, 'pervane durduruldu');
  T.set('pervaneK');
  check(await T.waitFor(() => c4().cell0Open, 30000), '2026 kanaldan geçip Hücre 0\'ı içeriden açtı (1986\'da görüldü)');
  for (let i = 0; i < 6 && c4().dialIndex !== c4().freqIndex; i++) await use('freqDial');
  check(c4().dialIndex === c4().freqIndex, 'kadran 2026\'nın okuduğu frekansta');
  T.set('kadranK');
  await T.waitFor(() => T.flag('kapakHazirM'), 20000);
  await use('hatch');
  check(await T.waitFor(() => c4().hatchOpen, 8000), 'iki zamanda aynı anda çevrilen kapak açıldı');
  W().camera.position.set(0, 1.66, -13.6);
  check(await T.waitFor(() => c4().reachedHeart.past, 4000), '1986 kapağa ulaştı');
  check(await T.waitFor(() => !$('ending-ui').classList.contains('hidden'), 15000), 'Bölüm 4 sonu ekranı açıldı');
  check(/Bölüm 5/.test($('btn-next-chapter').textContent), 'düğme Bölüm 5\'i gösteriyor');
  $('btn-next-chapter').click();
  check(await T.waitFor(() => W().G.chapter === 5, 15000), 'Bölüm 5 (final) yüklendi');
  check(W().stalker.chapter === 5, 'Nöbetçi Bölüm 5 profiline geçti');
  T.set('kurucuBitti');
  await T.waitFor(() => T.flag('misafirBitti'), 20000);
};
