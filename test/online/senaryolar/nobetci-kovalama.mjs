// Nöbetçi her bölümde (2026) gerçekten kovalar mı? (Claude Duet, 23.12 — Yunus: "beni gördüğü halde hareket edemiyor")
// Her bölümde: devriye düğümleri boş zeminde mi, uyanınca yürüyor mu, feneri açık oyuncuyu görünce ona koşuyor mu.
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 1, 10000);
  const G = W().G, cam = W().camera;
  for (const ch of [1, 2, 3, 4, 5]) {
    if (ch > 1) { G.era = 'future'; W().loadChapter(ch); await T.waitFor(() => G.chapter === ch && W().world.colliders.length > 0, 8000); }
    await wait(400);
    const S = W().stalker;
    S.update(0.016, { active: true, era: 'future', state: G.state, pos: cam.position, flashOn: false }); // düğümleri bu dünyaya oturt
    const bad = Object.entries(S.nodes).filter(([, n]) => S._blocked(n[0], n[1])).map(([k]) => k);
    check(bad.length === 0, `Bölüm ${ch}: Nöbetçi'nin bütün devriye noktaları boş zeminde${bad.length ? ' (engelde: ' + bad.join(', ') + ')' : ''}`);
    S.cooldown = 0; S.wake(0); await wait(300);
    // devriyede bazen birkaç saniye durup etrafa bakar; 5 sn içinde yürümeye başlamalı
    const p0 = S.pos.clone(); let moved = 0;
    await T.waitFor(() => { moved = Math.max(moved, S.pos.distanceTo(p0)); return moved > 0.6 || S.state === 'chase'; }, 5000);
    check(S.state !== 'dormant' && (moved > 0.6 || S.state === 'chase'), `Bölüm ${ch}: uyanınca yürümeye başladı (${moved.toFixed(2)} m)`);
    // oyuncuyu Nöbetçi'nin 3-6 m önüne, görüş hattına koy
    let spot = null;
    for (let r = 3.5; r <= 9 && !spot; r += 0.5) for (let k = 0; k < 48 && !spot; k++) {
      const a = (k / 48) * Math.PI * 2, x = S.pos.x + Math.cos(a) * r, z = S.pos.y + Math.sin(a) * r;
      if (!S._blocked(x, z) && !S._blocked(x + 0.4, z) && !S._blocked(x - 0.4, z) && !S._blocked(x, z + 0.4) && !S._blocked(x, z - 0.4) && S._los(S.pos.x, S.pos.y, x, z)) spot = [x, z];
    }
    // yakında yoksa devriye noktalarından görüş hattında olanı kullan
    if (!spot) for (const n of Object.values(S.nodes)) { const dd = Math.hypot(n[0] - S.pos.x, n[1] - S.pos.y); if (dd > 3 && dd < 12 && S._los(S.pos.x, S.pos.y, n[0], n[1])) { spot = n; break; } }
    check(!!spot, `Bölüm ${ch}: görüş hattında bir oyuncu noktası bulundu`);
    if (!spot) continue;
    cam.position.set(spot[0], 1.66, spot[1]); G.flashOn = true; G.battery = 100; G.crouching = false;
    G.yaw = Math.atan2(S.pos.x - spot[0], S.pos.y - spot[1]);
    const d0 = Math.hypot(cam.position.x - S.pos.x, cam.position.z - S.pos.y);
    const saw = await T.waitFor(() => S.state === 'chase', 3000);
    await wait(1500);
    const d1 = Math.hypot(cam.position.x - S.pos.x, cam.position.z - S.pos.y);
    check(saw && (d1 < d0 - 1.0 || S.cooldown > 0), `Bölüm ${ch}: feneri açık oyuncuyu görüp üstüne koştu (${d0.toFixed(1)} m → ${S.cooldown > 0 ? 'yakaladı' : d1.toFixed(1) + ' m'})`);
    S.state = 'dormant'; S.cooldown = 1e9; G.flashOn = false;
    W().jumpscare._end?.();
  }
};
