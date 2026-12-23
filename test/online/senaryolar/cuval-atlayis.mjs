// Çuvallı yaratığın hayalet atlayışı (Claude Duet, 23.12 — Yunus: "anlık ortaya çıkıp aşırı hızlı üstüne atlasın, değince bir sesle kaybolsun")
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 1, 10000);
  const G = W().G, cam = W().camera, C = W().crawler, S = W().stalker;
  for (const id of ['click-to-play', 'pause-ui']) document.getElementById(id)?.classList.add('hidden');
  // tarayıcı dışı test ortamında model yüklenmiyor: yerine boş bir beden koy
  if (!C.root) { C.root = W().gun.root.clone(); C.root.visible = false; W().scene.add(C.root); C.mixer = { update() {} }; C.deer = { update() {} }; C.mats = []; }
  let hits = 0; const prev = C.d.onLeap; C.d.onLeap = () => { hits++; prev && prev(); };
  cam.position.set(0.3, 1.66, 17); G.yaw = 0; G.pitch = 0; G.paused = false;
  check(C._startLeap(), 'önünde belirecek boş bir nokta bulundu');
  const d0 = C.pos.distanceTo(new (C.pos.constructor)(cam.position.x, 0, cam.position.z));
  check(C.state === 'leapwait' && d0 > 4.5 && d0 < 8.5, `önünde ${d0.toFixed(1)} m'de belirdi`);
  check(await T.waitFor(() => C.state === 'leap', 3000), 'bir an durup üstüne atıldı');
  check(await T.waitFor(() => hits > 0, 4000), 'değdiği anda kayboldu');
  check(C.state === 'off' && !C.root.visible && S.cooldown <= 0, 'jumpscare/yakalama yok, sadece kayboldu');
  // otomatik: yalnızca Nöbetçi uyanıkken (ana tehdit) çıkar
  C.leapT = 0; C.leapCount = {};
  S.state = 'dormant';
  await wait(600);
  check(C.state === 'off', 'Nöbetçi uyumuşken atlayış yok');
  S.cooldown = 0; S.wake(0); await wait(300); S.state = 'patrol'; C.leapT = 0;
  W().jumpscare.timeSinceLast = 99;
  const fired = await T.waitFor(() => { W().jumpscare.timeSinceLast = 99; if (C.state === 'off') C.leapT = Math.min(C.leapT, 0.01); return C.state === 'leapwait' || C.state === 'leap'; }, 4000);
  check(fired, 'Nöbetçi uyanıkken kendiliğinden çıkabiliyor');
};
