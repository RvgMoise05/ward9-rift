export default async (T) => {
  const { W, wait, check, use, key, click } = T;
  check(await T.join(), 'katıldı');
  check(W().G.era === 'past', 'kurucu 2026 seçtiği için misafir 1986\'da');
  await wait(1000);
  await use('keypad');
  for (const d of W().SECURITY_CODE) { key(d); await wait(80); }
  await T.waitFor(() => W().G.state.generatorUnlocked, 4000);
  await wait(1200);
  const tgt = W().G.state.leverTarget;
  for (let i = 0; i < 4; i++) if ((W().G.state.levers[i] || 0) !== tgt[i]) { await use('fuse' + i); await wait(150); }
  await use('breaker'); await wait(800);
  check(W().G.state.powerOn, 'elektrik açıldı');
  click('#btn-quit'); T.set('ayrildi');
  await T.waitFor(() => T.flag('geriGel'), 30000);
  check(await T.join(), 'aynı kodla yeniden katıldı');
  check(W().G.era === 'past' && W().G.state.powerOn, 'yine 1986 ve ilerleme geri geldi');
  T.set('dondu');
  // Nöbetçi'nin yankısı 1986'da görünmeli
  check(await T.waitFor(() => T.flag('nobetciUyandi'), 30000), '2026\'da Nöbetçi uyandı');
  check(await T.waitFor(() => !!W().stalker.remote && W().stalker.remote.st !== 'dormant', 6000), 'Nöbetçi\'nin konumu 1986\'ya geliyor (yankı)');
  const r = W().stalker.remote; W().camera.position.set(r.x + 2, 1.66, r.z + 2);
  check(await T.waitFor(() => W().stalker.mesh.visible, 3000), '1986\'da Nöbetçi\'nin yankısı görünüyor');
  check(await T.waitFor(() => T.flag('yakalandi'), 40000), '2026 oyuncusu yakalandı');
  check(await T.waitFor(() => W().G.state && T.$('radio-log').textContent.includes('çığlık'), 5000), 'yakalanma telsizden 1986\'ya duyuldu');
  T.set('misafirBitti');
  await T.waitFor(() => T.flag('kurucuBitti'), 20000);
};
