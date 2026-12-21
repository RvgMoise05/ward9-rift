export default async (T) => {
  const { W, wait, check, use, key, click } = T;
  check(await T.join(), 'katıldı');
  check(W().G.era === 'past', 'kurucu 2026 seçtiği için misafir 1986\'da');
  await wait(1000);
  await use('keypad');
  for (const d of W().SECURITY_CODE) { key(d); await wait(80); }
  await T.waitFor(() => W().G.state.generatorUnlocked, 4000);
  await wait(1200);
  await use('breaker'); await wait(800);
  check(W().G.state.powerOn, 'elektrik açıldı');
  click('#btn-quit'); T.set('ayrildi');
  await T.waitFor(() => T.flag('geriGel'), 30000);
  check(await T.join(), 'aynı kodla yeniden katıldı');
  check(W().G.era === 'past' && W().G.state.powerOn, 'yine 1986 ve ilerleme geri geldi');
  T.set('dondu');
  await T.waitFor(() => T.flag('kurucuBitti'), 20000);
};
