// Senaryo 1, misafir (2026): kodu okur, kartı alır, kapıyı açar.
export default async (T) => {
  const { W, $, wait, check, use, key } = T;
  check(await T.join(), 'odaya katıldı ve oyun başladı');
  check(W().G.era === 'future', 'misafir otomatik olarak 2026\'da');
  await wait(2500);
  check(!!W().G.partner && W().G.partner.era === 'past', 'arkadaşın konumu (1986) geliyor');
  check(await T.waitFor(() => $('radio-log').textContent.includes('Kodu buldum'), 5000), 'telsiz mesajı geldi');
  check(W().world.doors.patientDoor.locked && !W().world.doors.patientDoor.open, '104 kapısı 2026\'da başta sıkışık');
  await T.waitFor(() => T.flag('kapiAcik'), 20000);
  await T.waitFor(() => W().G.state.door104Propped, 5000);
  await wait(300);
  check(W().world.doors.patientDoor.open && W().world.doors.patientDoor.collider.disabled, '1986\'daki takoz sayesinde 104 kapısı 2026\'da açık');
  await use('codeWall'); key('Escape'); await wait(200);
  T.set('kodOkundu');
  // kod girilince jeneratör odası açılır; pas izlerini oku ve doğru sırayı "telsizle" ilet
  check(await T.waitFor(() => W().G.state.generatorUnlocked, 20000), 'jeneratör odası 2026\'da da açıldı');
  await use('fuse0'); await wait(200);
  check(T.$('note-title').textContent.includes('PAS'), 'pas izleri notu açıldı');
  key('Escape'); await wait(200);
  T.set('kollar', JSON.stringify(W().G.state.leverTarget));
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
