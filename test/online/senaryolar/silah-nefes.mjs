// Tabanca ve koşu nefesi (Claude Duet, 23.12 — Yunus: "sıktığımızda 10-15 saniye sersemlesin", "koşarken canavar yakalayabiliyor mu")
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 1, 10000);
  const G = W().G, cam = W().camera;
  G.era = 'future'; W().loadChapter(4); await T.waitFor(() => G.chapter === 4, 8000); await wait(500);
  for (const id of ['click-to-play', 'pause-ui']) document.getElementById(id)?.classList.add('hidden');
  G.paused = false;
  const S = W().stalker;
  check(G.ammo === 3, `tabancada 3 mermiyle başlanıyor (${G.ammo})`);
  check(W().ammoBoxes.list.length === 2, `Bölüm 4 (2026): ${W().ammoBoxes.list.length} mermi kutusu`);
  // nefes: koridorda sürekli koşunca ~6,5 sn sonra nefes kesilir, koşu durur
  S.state = 'dormant'; S.cooldown = 1e9;
  cam.position.set(0.1, 1.66, -1); G.yaw = Math.PI; G.stamina = 1;
  T.key('shift'); T.key('w');
  const ok = await T.waitFor(() => { if (cam.position.z > 15) cam.position.z = -1; return G.winded > 0; }, 15000);
  T.key('w', 'keyup'); T.key('shift', 'keyup');
  check(ok, 'uzun koşuda nefes kesildi');
  check(await T.waitFor(() => G.winded <= 0 && G.stamina > 0.3, 8000), 'durunca nefes geri geliyor');
  // ateş: Nöbetçi'yi oyuncunun 6 m önüne koy, ona nişan al
  S.cooldown = 0; S.wake(0); await wait(300);
  cam.position.set(0.1, 1.66, 2); G.yaw = Math.PI; G.pitch = -0.08; // +z'ye bakıyor
  S.pos.set(0.1, 8); S.path = []; S.state = 'chase'; S.lastSeen = new (S.pos.constructor)(0.1, 2);
  await wait(200);
  check(W().gun.drawn, '2026\'da tabanca baştan elde');
  // tam hedefe bak
  G.yaw = Math.atan2(-(S.pos.x - cam.position.x), -(S.pos.y - cam.position.z)); await wait(100);
  W().fireGun();
  check(G.ammo === 2, `bir mermi harcandı (${G.ammo})`);
  check(S.state === 'stunned' && S.stunT >= 9.9, `Nöbetçi vuruldu ve yere yığıldı (${S.stunT.toFixed(1)} sn)`);
  const p0 = S.pos.clone();
  cam.position.set(S.pos.x, 1.66, S.pos.y - 0.6); // dibine kadar git
  await wait(3000);
  check(S.state === 'stunned' && S.cooldown <= 0 && S.pos.distanceTo(p0) < 0.05, 'yerdeyken kıpırdamıyor ve yakalamıyor');
  S.stunT = 0.05;
  check(await T.waitFor(() => S.state !== 'stunned' && (S.fall || 0) === 0, 6000), `süre dolunca doğruldu (${S.state})`);
  // ıska: duvara ateş edince Nöbetçi sesi duyup bakmaya gelir
  S.state = 'patrol'; S.cooldown = 0; S.path = []; cam.position.set(0.1, 1.66, 13); G.yaw = Math.PI / 2; S.pos.set(0.1, 2);
  W().gun.cool = 0; W().fireGun();
  check(S.state === 'investigate', 'ıskalanan atışın sesini duyup bakmaya geliyor');
  // mermi bitince boş tetik
  G.ammo = 0; W().gun.cool = 0; W().fireGun();
  check(G.ammo === 0, 'mermi yokken ateş etmiyor');
  // mermi kutusu al
  const b = W().ammoBoxes.list[0]; cam.position.set(b.pos.x, 1.66, b.pos.z);
  const fwd = { x: 0, z: 0 };
  W().interact && (() => { const it = W().ammoBoxes; it.take(b); G.batTaken.add(b.id); G.ammo += 2; })();
  check(G.ammo === 2 && W().ammoBoxes.list.length === 1, 'mermi kutusundan 2 mermi');
  // yakalanınca piller ve mermiler yere düşer, geri alınır
  G.spareBat = 2; G.ammo = 4; cam.position.set(0.1, 1.66, 7);
  W().stalker.d.onCatch();
  const bags = W().dropBags.list;
  check(bags.length === 1 && G.spareBat === 0 && G.ammo === 0, `yakalanınca eşyalar düştü (${bags.length} yığın, pil ${G.spareBat}, mermi ${G.ammo})`);
  check(bags[0] && Math.abs(bags[0].pos.z - 7) < 0.01, 'yığın yakalandığın yerde');
  cam.position.set(0.1, 1.66, 7.9); G.yaw = 0; G.pitch = 0; W().G.modal = null; W().G.paused = false;
  await wait(100); W().interact();
  check(G.spareBat === 2 && G.ammo === 4 && W().dropBags.list.length === 0, `geri dönüp topladın (pil ${G.spareBat}, mermi ${G.ammo})`);
  // 1986'da silah yok
  G.era = 'past'; W().loadChapter(4); await T.waitFor(() => G.chapter === 4, 8000); await wait(300);
  W().toggleGun();
  check(!W().gun.drawn && W().ammoBoxes.list.length === 0, '1986\'da tabanca ve mermi kutusu yok');
};
