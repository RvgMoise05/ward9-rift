// Senaryo: Bölüm 4'te kopup geri dönme — kurucu (2026). 1986'nın yazdığı alanlar dönüşte korunmalı.
export default async (T) => {
  const { W, $, wait, check } = T;
  check(await T.host('future'), 'oda kuruldu (kurucu 2026)');
  await T.waitFor(() => T.flag('hazirM'), 30000);
  await wait(600);
  W().game.patch({ chapter: 4 });
  check(await T.waitFor(() => W().G.chapter === 4, 5000), 'Bölüm 4 (2026)');
  W().stalker.cooldown = 1e9;
  const c4 = () => W().G.state.ch4;
  check(await T.waitFor(() => c4().cellsOpen[3] && c4().dialIndex === 2, 30000), '1986\'nın açtığı hücre ve kadran 2026\'ya geldi');
  await T.waitFor(() => T.flag('ayrildi'), 30000);
  check(await T.waitFor(() => !$('disconnect-ui').classList.contains('hidden'), 8000), 'arkadaş çıkınca bağlantı kesildi ekranı');
  T.set('geriGel');
  await T.waitFor(() => T.flag('dondu'), 30000);
  check(await T.waitFor(() => $('disconnect-ui').classList.contains('hidden'), 8000), 'arkadaş Bölüm 4\'e geri döndü');
  check(await T.waitFor(() => c4().fanOff, 15000), 'dönüşten sonra 1986\'nın yaptığı iş (pervane) 2026\'ya geldi');
  check(c4().cellsOpen[3] && c4().dialIndex === 2, 'hücre ve kadran dönüşte bozulmadı');
  T.set('kurucuBitti');
  await T.waitFor(() => T.flag('misafirBitti'), 20000);
};
