// Senaryo 1, kurucu (1986): Bölüm 1'i baştan sona oynar.
export default async (T) => {
  const { W, $, wait, check, use, key } = T;
  check(await T.host('past'), 'oda kuruldu ve oyun başladı');
  check(W().G.era === 'past', 'kurucu 1986\'da');
  await wait(2500);
  check(!!W().G.partner && W().G.partner.era === 'future', 'arkadaşın konumu (2026) geliyor');
  key('1'); await wait(200);
  // 104'ün kapısını aç: takoz al, kapıya sıkıştır
  await use('wedge'); await use('prop104'); await wait(300);
  check(W().G.state.door104Propped, '104 kapısı takozla açık sabitlendi');
  T.set('kapiAcik');
  await T.waitFor(() => T.flag('kodOkundu'), 20000);
  await use('keypad');
  for (const d of W().SECURITY_CODE) { key(d); await wait(80); }
  await T.waitFor(() => W().G.state.generatorUnlocked, 4000);
  check(W().G.state.generatorUnlocked, 'tuş takımı açıldı');
  await wait(1200); // tuş takımı penceresi kapanana kadar
  // yanlış kollarla şalter kalkmamalı
  await use('breaker'); await wait(500);
  check(!W().G.state.powerOn, 'kollar yanlışken şalter kalkmadı');
  await T.waitFor(() => T.flag('kollar'), 20000);
  const target = JSON.parse(T.get('kollar'));
  for (let i = 0; i < 4; i++) if ((W().G.state.levers[i] || 0) !== target[i]) { await use('fuse' + i); await wait(200); }
  check(JSON.stringify(W().G.state.levers) === JSON.stringify(target), 'sigorta kolları 2026\'nın okuduğu sıraya getirildi');
  await use('breaker'); await wait(500);
  check(W().G.state.powerOn, 'elektrik geldi');
  await use('cardDesk'); await use('locker'); await wait(400);
  check(W().G.state.cardPlaced, 'kart zaman kasasına bırakıldı');
  check(await T.waitFor(() => W().G.state.blastOpen, 20000), '2026 karantina kapısını açtı (senkron geldi)');
  await T.waitFor(() => T.flag('misafirHazir'));
  T.set('kos');
  W().camera.position.set(0, 1.66, -3); // iki oyuncu çıkışa aynı anda girer
  check(await T.waitFor(() => !$('ending-ui').classList.contains('hidden'), 8000), 'bölüm sonu ekranı açıldı');
  check(W().G.state.escaped.past && W().G.state.escaped.future, 'iki zaman da kaçtı');
  T.set('kurucuBitti');
  await wait(500);
};
