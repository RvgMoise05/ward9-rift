// Senaryo 2, kurucu (2026 seçer): arkadaşı oyundan çıkıp aynı kodla geri döner.
export default async (T) => {
  const { W, $, wait, check } = T;
  check(await T.host('future'), 'oda kuruldu (kurucu 2026)');
  await T.waitFor(() => T.flag('ayrildi'), 30000);
  check(await T.waitFor(() => !$('disconnect-ui').classList.contains('hidden'), 8000), 'arkadaş çıkınca "bağlantı kesildi" ekranı çıktı');
  T.set('geriGel');
  await T.waitFor(() => T.flag('dondu'), 30000);
  check(await T.waitFor(() => $('disconnect-ui').classList.contains('hidden'), 8000), 'arkadaş dönünce ekran kapandı, oyun sürüyor');
  check(W().G.mode === 'online' && W().G.state.powerOn, 'ilerleme korundu (elektrik açık)');
  // Nöbetçi: uyandır, oyuncuyu ışık açıkken görüş alanına koy, kovalayıp yakalamalı
  const S = W().stalker;
  S.wake(0); await wait(500);
  check(S.state !== 'dormant', 'Nöbetçi uyandı');
  T.set('nobetciUyandi');
  await wait(3000); // 1986 yankıyı görsün
  S.pos.set(0, 6.5); S.path = [];
  W().camera.position.set(0, 1.66, 2.0); W().G.flashOn = true;
  check(await T.waitFor(() => S.state === 'chase', 5000), 'oyuncuyu görünce kovalamaya başladı');
  check(await T.waitFor(() => W().camera.position.z > 15, 15000), 'yakaladı; oyuncu Kabul Salonu\'nda uyandı (ilerleme silinmeden)');
  check(W().G.state.powerOn, 'yakalandıktan sonra ilerleme duruyor');
  T.set('yakalandi');
  await T.waitFor(() => T.flag('misafirBitti'), 20000);
  T.set('kurucuBitti');
};
