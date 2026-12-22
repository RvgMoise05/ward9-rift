export default async (T) => {
  const { W, check } = T;
  check(await T.join(), 'katıldı');
  T.set('katildi');
  await T.waitFor(() => T.flag('konusuyor'), 30000);
  check(await T.waitFor(() => W().voice.inCalls.size > 0, 10000), 'arkadaşın telsiz araması geldi ve yanıtlandı');
  check(await T.waitFor(() => [...W().voice.inCalls].some((c) => c._ward9), 10000), 'arkadaşın sesi çalınıyor (temiz, süzgeçsiz)');
  T.set('duydu');
  check(await T.waitFor(() => T.flag('kapatti'), 20000), 'arkadaş V\'yi bıraktı');
  check(W().voice.inCalls.size === 1, 'bağlantı açık kaldı (bir sonraki konuşmada gecikme olmaz)');
  T.set('misafirBitti');
  await T.waitFor(() => T.flag('kurucuBitti'), 20000);
};
