// Senaryo 1, misafir (2026): kodu okur, kartı alır, kapıyı açar.
export default async (T) => {
  const { W, $, wait, check, use, key } = T;
  check(await T.join(), 'odaya katıldı ve oyun başladı');
  check(W().G.era === 'future', 'misafir otomatik olarak 2026\'da');
  await wait(2500);
  check(!!W().G.partner && W().G.partner.era === 'past', 'arkadaşın konumu (1986) geliyor');
  check(await T.waitFor(() => $('radio-log').textContent.includes('Kodu buldum'), 5000), 'telsiz mesajı geldi');
  await use('codeWall'); key('Escape'); await wait(200);
  check(await T.waitFor(() => W().G.state.cardPlaced, 25000), '1986\'nın kasaya bıraktığı kart 2026\'ya geçti');
  await use('locker'); await wait(300);
  check(W().G.state.cardTaken, 'paslı kart alındı');
  await use('reader'); await wait(500);
  check(W().G.state.blastOpen, 'karantina kapısı açıldı');
  T.set('misafirHazir');
  await T.waitFor(() => T.flag('kos'));
  W().camera.position.set(0, 1.66, -3);
  check(await T.waitFor(() => !$('ending-ui').classList.contains('hidden'), 8000), 'bölüm sonu ekranı açıldı');
  await T.waitFor(() => T.flag('kurucuBitti'));
};
