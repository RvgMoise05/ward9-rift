// Senaryo: Bölüm 4'te kopup geri dönme — misafir (1986)
export default async (T) => {
  const { W, wait, check, click } = T;
  check(await T.join(), 'katıldı (1986)');
  T.set('hazirM');
  check(await T.waitFor(() => W().G.chapter === 4, 15000), 'Bölüm 4 (1986)');
  const c4 = () => W().G.state.ch4;
  const cells = [...c4().cellsOpen]; cells[3] = true;
  W().game.patchCh4({ cellsOpen: cells, dialIndex: 2 });
  await wait(1500);
  click('#btn-quit'); T.set('ayrildi');
  await T.waitFor(() => T.flag('geriGel'), 30000);
  check(await T.join(), 'aynı kodla yeniden katıldı');
  check(await T.waitFor(() => W().G.chapter === 4, 8000), 'doğrudan Bölüm 4\'e döndü');
  check(W().G.era === 'past' && c4().cellsOpen[3] && c4().dialIndex === 2, 'kendi yazdığı hücre ve kadran geri geldi');
  T.set('dondu');
  await wait(800);
  await T.use('fanSwitch');
  check(c4().fanOff, 'dönüşten sonra oynamaya devam etti (pervane durdu)');
  await T.waitFor(() => T.flag('kurucuBitti'), 30000);
  T.set('misafirBitti');
};
