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
  T.set('kurucuBitti');
};
