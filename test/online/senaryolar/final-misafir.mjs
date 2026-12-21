// Senaryo: Bölüm 5 (final) — misafir (2026)
export default async (T) => {
  const { W, $, wait, check, use } = T;
  check(await T.join(), 'katıldı (2026)');
  T.set('hazirM');
  check(await T.waitFor(() => W().G.chapter === 5, 15000), 'Bölüm 5 yüklendi (2026)');
  const c5 = () => W().G.state.ch5, st = W().stalker;
  for (let i = 0; i < 3; i++) await use('rod' + i);
  check(c5().rodTaken.every(Boolean), 'üç rezonans çubuğu toplandı');
  for (let i = 0; i < 3; i++) await use('anchor' + i);
  check(c5().anchorRod.every(Boolean), 'çubuklar üç çapaya takıldı');
  T.set('cubukM');
  check(await T.waitFor(() => T.flag('gucK'), 40000) && [0, 1, 2].every((i) => c5().anchorPower[i] && c5().anchorRod[i]), '1986\'nın verdiği güçle üç çapa 2026\'da da kararlı');
  check(await T.waitFor(() => st.rage, 6000), 'ikinci çapadan sonra 2026\'da son kovalamaca başladı');
  st.cooldown = 1e9;
  T.set('secimHazirM');
  await use('choiceSleep');
  check(await T.waitFor(() => c5().splitCount === 1 && !c5().choice.past && !c5().choice.future && !c5().ending, 8000), 'farklı seçim 2026\'da da sıfırlandı (bir şans daha)');
  T.set('bolunduM');
  await T.waitFor(() => T.flag('bolunduK'), 20000);
  await use('choiceStop');
  check(await T.waitFor(() => c5().ending === 'stop', 10000), 'SON: SABAH 2026\'da da');
  check(await T.waitFor(() => !$('ending-ui').classList.contains('hidden'), 15000), 'final ekranı 2026\'da açıldı');
  await T.waitFor(() => T.flag('kurucuBitti'), 20000);
  T.set('misafirBitti');
};
