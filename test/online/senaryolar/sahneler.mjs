// Kurgulanmış büyük anlar (Claude Duet, 23.12 — Yunus: "kurgulanmış anlar gerçekten önemli")
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 1, 10000);
  const G = W().G, cam = W().camera, SP = W().setpieces;
  for (const id of ['click-to-play', 'pause-ui']) document.getElementById(id)?.classList.add('hidden');
  const spawnAt = { 1: [0.3, 16], 2: null, 3: null, 4: [0.1, 13], 5: [0, 7] };
  for (const ch of [1, 2, 3, 4, 5]) {
    if (ch > 1) { G.era = 'future'; W().loadChapter(ch); await T.waitFor(() => G.chapter === ch, 8000); }
    await wait(400); G.paused = false;
    const S = W().stalker;
    if (spawnAt[ch]) cam.position.set(spawnAt[ch][0], 1.66, spawnAt[ch][1]);
    G.yaw = 0;
    S._manualWake = false; S.state = 'dormant'; S.cooldown = 0; S.awakeAt = S.t; // olağan uyanış (oyundaki gibi)
    check(await T.waitFor(() => S.state === 'scripted', 3000), `Bölüm ${ch}: Nöbetçi'nin geliş sahnesi başladı`);
    const ok = await T.waitFor(() => S.state === 'chase', 16000);
    const d = Math.hypot(S.pos.x - cam.position.x, S.pos.y - cam.position.z);
    check(ok && d < 11 && S.mesh.visible, `Bölüm ${ch}: sahne sonunda ${d.toFixed(1)} m ötede belirip kovalamaya başladı`);
    check(!SP.active || await T.waitFor(() => !SP.active, 4000), `Bölüm ${ch}: sahne bitti`);
    S.state = 'dormant'; S.cooldown = 1e9; W().jumpscare._end?.(); await wait(300);
  }
  // 1986 sahnesi: bölüm başına bir kez
  G.era = 'past'; W().loadChapter(2); await T.waitFor(() => G.chapter === 2, 8000); await wait(300);
  W().stalker.state = 'dormant'; W().jumpscare.timeSinceLast = 99;
  SP.t1986 = 999; SP.wait1986 = 1;
  check(await T.waitFor(() => { W().jumpscare.timeSinceLast = 99; return SP.active; }, 3000), '1986: anons, sönen lambalar, çarpan kapı sahnesi başladı');
  check(await T.waitFor(() => !SP.active, 12000), '1986 sahnesi bitti');
  SP.t1986 = 999; await wait(1500);
  check(!SP.active, '1986 sahnesi aynı bölümde bir daha oynamıyor');
};
