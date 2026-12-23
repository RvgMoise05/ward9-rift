// Selena'nın yeni halleri (Claude Duet, 23.12): ekrana yapışan kanlı eller; omzunun üstünde duran Selena
// (dönünce çığlıkla kaybolur, dönmezsen fısıldayıp gider). Modeller jsdom'da yüklenmediği için sahte bir baş kullanılır.
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 1, 10000);
  const J = W().jumpscare, G = W().G, cam = W().camera;
  const Obj3D = Object.getPrototypeOf(W().scene.constructor);
  const u = (v) => ({ value: v });
  const stub = { group: new Obj3D(), U: { uOpen: u(0), uTime: u(0), uFlutter: u(0), uBodyFade: u(0), uEyeMode: u(1), uDrop: u(0), uWiden: u(0), uSkew: u(0) } };
  stub.group.visible = false; W().scene.add(stub.group);
  stub.cfg = { full: true }; stub.key = 'selena';
  const had = J.scan.selena, hadV = J.scanVariants; J.scan.selena = stub;
  J.scanVariants = [{ i: 4, head: 'selena', eyes: 'black', drop: 0.1, widen: 0.5, skew: 0, tilt: 0 }];
  // omuz: arkada belirir, gövdesi karanlıkta
  J._end(); J.timeSinceLast = 99;
  check(J.shoulder() === true && !!J.shoulderAct, 'Selena oyuncunun arkasında, omzunun üstünde belirdi');
  const A = J.shoulderAct;
  const f = { x: -Math.sin(G.yaw), z: -Math.cos(G.yaw) };
  const behind = ((A.pos.x - cam.position.x) * f.x + (A.pos.z - cam.position.z) * f.z) < 0;
  check(behind && stub.U.uBodyFade.value === 1, 'arkada duruyor ve yalnızca yüzü görünüyor');
  J.trigger({ kind: 'face', intensity: 1 });
  check(!J.active, 'o sırada başka bir jumpscare üstüne binmiyor');
  // oyuncu dönünce: çığlık ve kaybolma
  G.yaw = Math.atan2(-(A.pos.x - cam.position.x), -(A.pos.z - cam.position.z));
  await T.waitFor(() => !J.shoulderAct, 4000);
  check(!J.shoulderAct && !stub.group.visible && stub.U.uBodyFade.value === 0, 'dönünce çığlıkla kayboldu');
  // dönmezsen: bir süre sonra kendiliğinden gider
  J.timeSinceLast = 99; J.shoulder(); G.yaw += Math.PI;
  await T.waitFor(() => !J.shoulderAct, 14000);
  check(!J.shoulderAct, 'dönmeyince fısıldayıp kendiliğinden gitti');
  // kurgulanmış bir an omuzdaki Selena'yı söndürür, kaybolmaz
  J.timeSinceLast = 99; J.shoulder();
  J.trigger({ kind: 'flicker', intensity: 0.5, ignoreGap: true });
  check(!J.shoulderAct, 'kurgulanmış an gelince omuzdaki Selena çekildi');
  J._end();
  // eller: ekrana yapışan kanlı el izleri, bitince temizlenir
  J.trigger({ kind: 'face', variant: 4, selenaMode: 'hands', intensity: 1, ignoreGap: true });
  const el = document.querySelector('.js-hands');
  check(J.active && el && el.classList.contains('on'), 'kanlı eller ekrana çarptı');
  await T.waitFor(() => !J.active, 6000);
  check(!J.active && !(el && el.classList.contains('on')), 'eller jumpscare bitince kalktı');
  J._end(); J.scan.selena = had; J.scanVariants = hadV; W().scene.remove(stub.group);
};
