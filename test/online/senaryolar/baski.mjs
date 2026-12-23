// Psikolojik baskı katmanı (Claude Duet, 23.12 — Yunus: "psikolojik baskı çok az")
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 1, 10000);
  const G = W().G, cam = W().camera, P = W().pressure, S = W().stalker;
  G.era = 'future'; W().loadChapter(4); await T.waitFor(() => G.chapter === 4, 8000); await wait(400);
  // arkanda sönen ışık: oyuncuyu koridora koy, ışıkların ortasında, bir yöne baktır
  const fl = W().world.flickerLights;
  check(fl.length > 0, `Bölüm 4 (2026): ${fl.length} floresan`);
  cam.position.set(0, 1.66, 4); G.yaw = 0; // -z'ye bakıyor
  let killed = false;
  for (const z of [4, 10, 1, 13, -4]) { cam.position.z = z; for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) { G.yaw = yaw; await wait(60); if (P._killLightBehind()) { killed = true; break; } } if (killed) break; }
  check(killed, 'arkadaki bir floresan patlayıp söndü');
  const dl = P.dead[0];
  await wait(300);
  check(dl && dl.f.light.intensity === 0, 'sönen ışık karanlıkta kalıyor (dünyanın titreme kodu geri yakmıyor)');
  dl.t = 0; await wait(2600);
  check(P.dead.length === 0 && dl.f.light.intensity > 0.05, 'bir süre sonra titreyerek geri yandı');
  // sahte alarm: adımlar yaklaşır, durur, biter
  P._startFake(); const st0 = P.fake.steps;
  check(st0 >= 5, `sahte alarm başladı (${st0} adım)`);
  await T.waitFor(() => !P.fake, 20000);
  check(!P.fake, 'sahte alarm adımları yaklaşıp sustu');
  // kapı gürültüsü: Nöbetçi uyanıkken açıp kapatılan kapıyı duyar
  S.cooldown = 0; S.wake(0); await wait(400); S.state = 'patrol'; S.path = [];
  S.pos.set(0, 1); cam.position.set(0, 1.66, 9);
  check(S.hearNoise(cam.position.x, cam.position.z, 13) && S.state === 'investigate', 'Nöbetçi kapı gürültüsünü duyup bakmaya geliyor');
  // avlanma: devriye hedefi oyuncunun çevresine kayar
  S.state = 'patrol'; let nearPicks = 0;
  for (let k = 0; k < 40; k++) { S.path = []; S._pickPatrol(); const last = S.path[S.path.length - 1]; if (last && Math.hypot(last.x - cam.position.x, last.y - cam.position.z) < 9.5) nearPicks++; }
  check(nearPicks >= 10, `Nöbetçi devriyenin bir kısmında oyuncunun çevresine yürüyor (${nearPicks}/40)`);
};
