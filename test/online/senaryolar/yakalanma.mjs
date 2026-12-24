// Yakalanma anı (Yunus 24.12): "karakterler yakaladığında o karakter kendi yüzüyle ekrana saldırmalı";
// erkek tarama yüzü genel jumpscare'lerde diğerlerinden daha seyrek çıkar.
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 1, 10000);
  const G = W().G, cam = W().camera, S = W().stalker, J = W().jumpscare;
  const sp = W().world.spawnPoint();
  // Nöbetçi yakalar: kendi bedeni kameraya atılır, bakış ona kilitlenir, sonra uyanış
  cam.position.set(sp.x + 0.2, 1.66, sp.z - 4); G.yaw = 0; G.pitch = 0;
  S.cooldown = 0; S.wake(0); await wait(300);
  S.pos.set(cam.position.x + 1.0, cam.position.z + 0.2); S.state = 'chase';
  J._end();
  S._catch({}, false);
  check(J.active && J.active.kind === 'body' && !!S.grab, 'Nöbetçi yakaladı: ekrana rastgele yüz değil, kendi bedeni geliyor');
  await wait(500);
  const m = S.mesh.position;
  const headD = Math.hypot(m.x - cam.position.x, m.z - cam.position.z);
  check(S.mesh.visible && headD < 0.9, `Nöbetçi kameranın dibinde (${headD.toFixed(2)} m)`);
  const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
  const dot = ((m.x - cam.position.x) * fx + (m.z - cam.position.z) * fz) / (headD || 1);
  check(dot > 0.8 && G.grabT > 0, 'oyuncu ona çevrildi ve bakışı kilitli');
  await T.waitFor(() => !S.grab, 4000); await wait(100);
  check(!S.grab && !S.mesh.visible && Math.hypot(cam.position.x - sp.x, cam.position.z - sp.z) < 0.5, 'sonra karanlık: oyuncu uyanış noktasında, Nöbetçi çekildi');
  check(!J.rig, 'atılışın ışığı söndü');
  // genel jumpscare havuzu: erkek tarama yüzü seyrek
  const Obj3D = Object.getPrototypeOf(W().scene.constructor);
  const u = (v) => ({ value: v });
  const mk = (key, full) => ({ key, cfg: { full }, group: new Obj3D(), U: { uOpen: u(0), uTime: u(0), uFlutter: u(0), uBodyFade: u(0), uEyeMode: u(1), uDrop: u(0), uWiden: u(0), uSkew: u(0) } });
  const had = { ...J.scan }, hadV = J.scanVariants;
  J.scan.erkek = mk('erkek', false); J.scan.selena = mk('selena', true);
  J.scanVariants = [{ i: 0, head: 'erkek', eyes: 'black', drop: 0.1, widen: 0.5, skew: 0, tilt: 0 }, { i: 2, head: 'erkek', eyes: 'milky', drop: 0.1, widen: 0.5, skew: 0, tilt: 0 }, { i: 4, head: 'selena', eyes: 'black', drop: 0.1, widen: 0.5, skew: 0, tilt: 0 }, { i: 5, head: 'selena', eyes: 'milky', drop: 0.1, widen: 0.5, skew: 0, tilt: 0 }];
  const n = { erkek: 0, selena: 0, cizim: 0 };
  for (let k = 0; k < 400; k++) {
    J._end(); J._endShoulder();
    J.trigger({ kind: 'face', intensity: 1, broadcast: false });
    if (J.shoulderAct) n.selena++;
    else if (J.active && J.active.scan) n[J.active.scan.head.key]++;
    else if (J.active) n.cizim++;
  }
  J._end(); J._endShoulder();
  check(n.erkek < n.selena && n.erkek < n.cizim && n.erkek / 400 < 0.16, `erkek yüzü seyrek: ${n.erkek} erkek, ${n.selena} Selena, ${n.cizim} çizim (400 denemede)`);
  Object.assign(J.scan, had); if (!had.erkek) delete J.scan.erkek; if (!had.selena) delete J.scan.selena; J.scanVariants = hadV;
};
