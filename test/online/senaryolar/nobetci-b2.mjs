// Nöbetçi, Bölüm 2: raf altına saklanma, ışık, suda yavaşlama, yol bulma (tek oyuncu, 2026)
export default async (T) => {
  const { W, wait, check, click } = T;
  click('[data-action="solo"]'); await wait(100); click('[data-solo-ch2="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 2, 10000);
  const S = W().stalker, G = W().G, cam = W().camera;
  check(S.chapter === 2, 'Nöbetçi Bölüm 2 profilinde');
  const g = S._grid(); const freeCells = g.free.reduce((a, b) => a + b, 0);
  check(freeCells > 200, `yol bulma ızgarası kuruldu (${freeCells} boş hücre)`);
  S.wake(0); await wait(400);
  check(S.state !== 'dormant', 'uyandı');
  // saklanma: raf altı noktası, çömelmiş, fener kapalı
  const h = W().world.hideSpots[0];
  cam.position.set(h.x, 0.98, h.z); G.crouching = true; G.flashOn = false;
  S.pos.set(h.x + 3.2, h.z); S.path = []; S.state = 'patrol'; S.cooldown = 0;
  await wait(2500);
  check(S.state !== 'chase', 'raf altında, fener kapalı çömelen oyuncuyu görmedi');
  // ayağa kalk, feneri aç
  G.crouching = false; G.flashOn = true; cam.position.set(h.x + 1.0, 1.66, h.z);
  S.pos.set(h.x + 4.5, h.z); S.path = [];
  check(await T.waitFor(() => S.state === 'chase', 4000) || !S._los(S.pos.x, S.pos.y, cam.position.x, cam.position.z), 'ayağa kalkıp feneri açınca gördü (ya da arada engel var)');
  // suda yavaşlama
  const wet = W().world.inWater({ x: 0, z: 5 });
  check(wet === true, '2026 arşiv zemini su altında');
  // uzak bir noktaya yol bulabiliyor mu
  S.state = 'patrol'; S.cooldown = 0; S.pos.set(...S.nodes.EL); S._goTo(...S.nodes.O2, false);
  check(S.path.length >= 2, `asansörden kayıt odasının köşesine rota bulundu (${S.path.length} nokta)`);
  // raflar çözülüp su çekilince arşivin dibine (pompa holüne) yol açılmalı
  const route = (st) => { G.state.ch2.shelfPos = st; W().world.applyState(G.state); S._gridAt = -99; S.pos.set(...S.nodes.EL); S._goTo(...S.nodes.PM, false); return S.path.length && S.path[S.path.length - 1].distanceTo(new (S.pos.constructor)(...S.nodes.PM)) < 0.5 && S.path.length >= 2; };
  G.state.ch2.valveOpen = true;
  check(route([1, 0, 1]), '2026: raflar [1,0,1] iken asansörden pompa holüne rota bulundu');
  // 1986 rafı 2026 oyuncusunun durduğu geçidin üstüne kaydırırsa oyuncu rafın içinde sıkışmamalı (22.12)
  S.state = 'dormant'; S.cooldown = 999;
  G.state.ch2.shelfPos = [1, 0, 1]; W().world.applyState(G.state);
  cam.position.set(4.3, 1.66, 8.4);
  G.state.ch2.shelfPos = [0, 0, 1]; W().world.applyState(G.state);
  const inside = () => W().world.colliders.some((c) => !c.disabled && cam.position.x > c.minX - 0.3 && cam.position.x < c.maxX + 0.3 && cam.position.z > c.minZ - 0.3 && cam.position.z < c.maxZ + 0.3);
  check(inside(), 'raf oyuncunun üstüne kaydı (sıkışma durumu kuruldu)');
  T.key('w'); await wait(700); T.key('w', 'keyup'); await wait(200);
  check(!inside(), `oyuncu raftan dışarı, en yakın boşluğa çıktı (${cam.position.x.toFixed(2)}, ${cam.position.z.toFixed(2)})`);
  click('#btn-quit'); await wait(300);
};
