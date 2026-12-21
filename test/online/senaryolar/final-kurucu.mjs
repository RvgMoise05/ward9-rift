// Senaryo: Bölüm 5 (final) iki oyuncu — çapalar, sızıntı, öfke ve iki konsol seçimi yarışı — kurucu (1986)
export default async (T) => {
  const { W, $, wait, check, use } = T;
  check(await T.host('past'), 'oda kuruldu (1986)');
  await T.waitFor(() => T.flag('hazirM'), 30000);
  await wait(600);
  W().game.patch({ chapter: 5 });
  check(await T.waitFor(() => W().G.chapter === 5, 5000), 'Bölüm 5 yüklendi (1986)');
  const c5 = () => W().G.state.ch5;
  const stable = () => [0, 1, 2].filter((i) => c5().anchorPower[i] && c5().anchorRod[i]).length;
  await T.waitFor(() => T.flag('cubukM'), 40000);
  await use('anchor0');
  check(await T.waitFor(() => stable() === 1, 4000), 'ilk çapa iki zamanda kararlı');
  check(await T.waitFor(() => W().stalker.leakActive, 8000), 'ilk kararlı çapa Nöbetçi\'yi 1986\'ya sızdırdı');
  W().stalker.leakUntil = 0; W().stalker.cooldown = 1e9;
  await use('anchor1'); await use('anchor2');
  check(await T.waitFor(() => stable() === 3, 4000), 'üç çapa kararlı');
  T.set('gucK');
  // 1. seçim: iki taraf aynı anda FARKLI konsola basar
  await T.waitFor(() => T.flag('secimHazirM'), 30000);
  await use('choiceStop');
  check(await T.waitFor(() => c5().splitCount === 1 && !c5().choice.past && !c5().choice.future && !c5().ending, 8000), 'farklı seçim: çekirdek çatırdadı, seçimler iki tarafta da sıfırlandı');
  T.set('bolunduK');
  await T.waitFor(() => T.flag('bolunduM'), 20000);
  await use('choiceStop');
  check(await T.waitFor(() => c5().ending === 'stop', 10000), 'ikisi de DURDUR dedi: SON: SABAH');
  check(await T.waitFor(() => W().G.cinematic && W().world.finaleKind === 'stop', 4000), 'final sinematiği başladı (sabah ışığı, kontrol kilitli)');
  check(await T.waitFor(() => !$('ending-ui').classList.contains('hidden'), 15000) && $('ending-title').textContent.includes('SABAH'), 'final ekranı SON: SABAH');
  check($('btn-next-chapter').classList.contains('hidden'), 'finalde sonraki bölüm düğmesi yok');
  T.set('kurucuBitti');
  await T.waitFor(() => T.flag('misafirBitti'), 20000);
};
