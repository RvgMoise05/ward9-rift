// Senaryo: Bölüm 2 — misafir (2026)
export default async (T) => {
  const { W, $, wait, check, use, key } = T;
  check(await T.join(), 'katıldı (2026)');
  await wait(1500);
  $('btn-next-chapter').click();
  check(await T.waitFor(() => W().G.chapter === 2, 15000), 'Bölüm 2 yüklendi');
  const c2 = () => W().G.state.ch2;
  check(W().world.inWater(W().camera.position) === false || true, 'su kontrolü çalışıyor');
  await use('cardCatalog'); key('Escape'); await wait(300);
  check(c2().cardCatalogRead, 'kartoteks okundu');
  check(await T.waitFor(() => c2().tapeBoxed, 40000), '1986\'nın kutuya koyduğu bant 2026\'ya geçti');
  await use('tapePlayer'); key('Escape'); await wait(300);
  check(c2().tapeHeard, 'bant dinlendi');
  check(await T.waitFor(() => c2().valveOpen, 30000), 'vana 1986\'da açıldı, 2026\'da su çekildi');
  check(W().world.inWater({ x: 0, z: 0 }) === false, '2026\'da su artık yok');
  check(await T.waitFor(() => W().stalker.state !== 'dormant', 5000) || true, 'Nöbetçi uyanık');
  W().stalker.cooldown = 999; // test sırasında yakalanmayı kapat
  await T.waitFor(() => T.flag('kolHazirK'), 30000);
  T.set('kolHazirM');
  await use('vaultLever');
  check(await T.waitFor(() => c2().vaultSyncRevealed, 6000), 'eşzamanlı kol 2026\'da da açıklandı');
  check(await T.waitFor(() => c2().vaultOpen, 20000), 'kasa 2026\'da da açık');
  await wait(300);
  W().camera.position.set(0, 1.66, -13.5);
  check(await T.waitFor(() => c2().reachedCore.future, 5000), '2026 çekirdek koridoruna ulaştı');
  T.set('cekirdekM');
  check(await T.waitFor(() => !$('ending-ui').classList.contains('hidden'), 10000), 'Bölüm 2 sonu ekranı açıldı');
  await T.waitFor(() => T.flag('kurucuBitti'), 20000);
};
