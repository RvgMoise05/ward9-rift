// Senaryo: Bölüm 1'den Bölüm 2'ye geçiş ve Bölüm 2 zinciri — kurucu (1986)
export default async (T) => {
  const { W, $, wait, check, use, key } = T;
  check(await T.host('past'), 'oda kuruldu (1986)');
  await wait(1500);
  // iki oyuncu da "Bölüm 2'ye İn" der (bölüm sonu ekranındaki düğme)
  $('btn-next-chapter').click();
  check(await T.waitFor(() => W().G.chapter === 2, 15000), 'iki oyuncu hazır olunca Bölüm 2 yüklendi');
  check(W().stalker.chapter === 2, 'Nöbetçi Bölüm 2 yol ağına geçti');
  const c2 = () => W().G.state.ch2;
  check(await T.waitFor(() => c2().cardCatalogRead, 20000), '2026 kartoteksi okudu (senkron)');
  await use('shelf_' + c2().fileShelf); await wait(300);
  check(c2().shelfFileTaken, 'Denek 0 dosyası doğru raftan alındı');
  const sol = [1, 0, 1];
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2 && c2().shelfPos[i] !== sol[i]; k++) { await use('shelfCrank' + i); await wait(400); }
  check(JSON.stringify(c2().shelfPos) === JSON.stringify(sol), 'raylı raflar doğru konumda');
  await use('tapeShelf'); await wait(300); await use('tapeBox'); await wait(300);
  check(c2().tapeBoxed, 'bant zaman kutusuna kondu');
  await use('pumpWedge'); await wait(300); await use('pumpDoorProp'); await wait(300); await use('pumpValve'); await wait(500);
  check(c2().valveOpen, 'tahliye vanası açıldı');
  check(await T.waitFor(() => W().stalker.leakActive && W().stalker.mesh.visible, 6000), 'pompa çalışınca Nöbetçi 1986\'ya sızdı');
  W().stalker.leakUntil = 0; await wait(300); // testi hızlandır: sızıntıyı bitir
  check(!W().stalker.leakActive, 'sızıntı bitti, Nöbetçi geri çekildi');
  T.set('kolHazirK');
  await T.waitFor(() => T.flag('kolHazirM'), 30000);
  await use('vaultLever'); // misafirle aynı anda
  check(await T.waitFor(() => c2().vaultSyncRevealed, 6000), 'eşzamanlı kol: 3. parça açıklandı');
  await wait(800);
  await use('vaultKeypad'); await wait(200);
  for (const d of c2().combo.join('')) { key(d); await wait(80); }
  check(await T.waitFor(() => c2().vaultOpen, 5000), 'Büyük Zaman Kasası açıldı');
  await T.waitFor(() => T.flag('cekirdekM'), 30000);
  W().camera.position.set(0, 1.66, -13.5);
  check(await T.waitFor(() => !$('ending-ui').classList.contains('hidden'), 8000), 'Bölüm 2 sonu ekranı açıldı');
  T.set('kurucuBitti');
};
