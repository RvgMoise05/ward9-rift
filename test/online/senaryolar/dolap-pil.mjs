// Saklanma dolapları ve yedek piller (Claude Duet, 23.12 — Yunus: "saklanırsak o uzaklaşabilir", "bölümlerde birkaç pil bulabilmeliyiz")
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 1, 10000);
  const G = W().G, cam = W().camera;
  for (const ch of [1, 2, 3, 4, 5]) {
    for (const era of ['future', 'past']) {
      if (!(ch === 1 && era === 'future')) { G.era = era; W().loadChapter(ch); await T.waitFor(() => G.chapter === ch && W().world.colliders.length > 0, 8000); }
      await wait(200);
      const L = W().lockers, B = W().batteries, sp = W().world.spawnPoint();
      if (era === 'future') {
        check(L.list.length === (ch === 4 ? 4 : 3), `Bölüm ${ch} (2026): ${L.list.length} saklanma dolabı`);
        // dolaplar oyuncunun girebileceği yerde ve yolu kapatmıyor: her dolabın önü erişilebilir
        const bad = L.list.filter((lk) => { const f = L.front(lk); return W().world.colliders.some((c) => !c.disabled && !c.locker && f.x > c.minX - 0.25 && f.x < c.maxX + 0.25 && f.z > c.minZ - 0.25 && f.z < c.maxZ + 0.25); });
        check(bad.length === 0, `Bölüm ${ch}: dolapların önü boş (${bad.length} sorunlu)`);
      } else check(L.list.length === 0, `Bölüm ${ch} (1986): dolap yok (kovalayan yok)`);
      check(B.list.length >= 3, `Bölüm ${ch} (${era === 'past' ? 1986 : 2026}): ${B.list.length} pil paketi`);
      const near = B.list.map((b) => Math.hypot(b.pos.x - sp.x, b.pos.z - sp.z)).sort((a, b) => a - b)[0];
      check(near < 9, `Bölüm ${ch} (${era === 'past' ? 1986 : 2026}): girişe ${near.toFixed(1)} m'de bir pil var`);
    }
  }
  // Bölüm 4 (2026): kol/kilit odasında dolap, kovalanırken saklanınca Nöbetçi koklayıp uzaklaşır
  G.era = 'future'; W().loadChapter(4); await T.waitFor(() => G.chapter === 4, 8000); await wait(300);
  const L = W().lockers, S = W().stalker;
  const lever = L.list.filter((lk) => Math.hypot(lk.x + 6, lk.z + 6) < 6.5);
  check(lever.length >= 2, `Bölüm 4: kilit/kol odasında (batı) ${lever.length} dolap`);
  const lk = (lever[0] || L.list[0]);
  const f = L.front(lk, 0.3);
  cam.position.set(f.x, 1.66, f.z); G.flashOn = true; G.battery = 100;
  S.update(0.016, { active: true, era: 'future', state: G.state, pos: cam.position, flashOn: false });
  S.cooldown = 0; S.wake(0); await wait(300);
  // Nöbetçi'yi oyuncuyu görecek biçimde 4-5 m öteye koy
  let spot = null;
  for (let r = 3.5; r <= 6 && !spot; r += 0.5) for (let k = 0; k < 24 && !spot; k++) { const a = k / 24 * Math.PI * 2, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r; if (!S._blocked(x, z) && S._los(x, z, f.x, f.z)) spot = [x, z]; }
  S.pos.set(spot[0], spot[1]); S.path = [];
  check(await T.waitFor(() => S.state === 'chase', 3000), 'Nöbetçi oyuncuyu gördü, kovalıyor');
  W().enterLocker(lk);
  check(!!G.locker, 'oyuncu dolaba girdi');
  check(await T.waitFor(() => S.state === 'sniff', 3000), 'Nöbetçi dolabın önüne gelip kokluyor');
  let caught = false; const cdBefore = S.cooldown;
  check(await T.waitFor(() => { if (S.cooldown > cdBefore + 1) caught = true; return S.state !== 'sniff'; }, 15000), `Nöbetçi vazgeçti (${S.state})`);
  check(!caught, 'dolaptaki oyuncu yakalanmadı');
  await wait(2500);
  const d = Math.hypot(S.pos.x - lk.x, S.pos.y - lk.z);
  check(d > 2.5, `Nöbetçi dolaptan uzaklaşıyor (${d.toFixed(1)} m)`);
  W().leaveLocker();
  check(!G.locker && !W().world.colliders.some((c) => !c.disabled && cam.position.x > c.minX - 0.3 && cam.position.x < c.maxX + 0.3 && cam.position.z > c.minZ - 0.3 && cam.position.z < c.maxZ + 0.3), 'dolaptan çıkınca oyuncu açık zeminde');
  // pil: al, tak
  const B = W().batteries; const b0 = B.list[0]; const spare0 = G.spareBat;
  cam.position.set(b0.pos.x, 1.66, b0.pos.z + 0.01);
  W().G.battery = 5;
  T.key && T.key('e', 'keydown'); // gerçek tuş yerine doğrudan al
  B.take(b0); G.batTaken.add(b0.id); G.spareBat++;
  W().swapBattery();
  check(G.battery === 100 && G.spareBat === spare0, `pil takıldı (fener %${G.battery}, yedek ${G.spareBat})`);
  // fener bitti, yedek yok, katta pil kalmadı: girişteki pil geri gelir
  for (const b of [...B.list]) { B.take(b); G.batTaken.add(b.id); }
  G.spareBat = 0; G.battery = 0;
  await wait(600);
  check(B.list.length === 1, 'pilsiz ve yedeksiz kalınca girişteki pil yeniden konuldu');
};
