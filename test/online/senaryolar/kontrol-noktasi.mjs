// Kontrol noktası, kaldığın yerden devam ve ses altyazıları (tek oyuncu) — Claude Duet, 22.12
export default async (T) => {
  const { W, wait, check, click } = T;
  // oyun modülleri Node'un genel nesnesinde çalışır: jsdom'un localStorage'ını oraya da bağla
  let LS = null; try { LS = T.w.localStorage; LS.removeItem('ward9-kayit'); Object.defineProperty(globalThis, 'localStorage', { value: LS, configurable: true, writable: true }); } catch (e) { LS = null; }
  click('[data-action="solo"]'); await wait(100); click('[data-solo-ch4="future"]');
  await T.waitFor(() => W().G.playing && W().G.chapter === 4, 10000);
  const G = W().G, cam = W().camera, S = W().stalker;
  const sp = W().world.spawnPoint();
  check(G.checkpoint && G.checkpoint.chapter === 4 && Math.abs(G.checkpoint.z - sp.z) < 0.01, 'bölüm açılınca başlangıç kontrol noktası kuruldu');
  // ileri git, bir görev tamamla → kontrol noktası buraya taşınır
  cam.position.set(0, 1.66, 3); G.yaw = 0.5;
  S.state = 'patrol';
  W().game.patchCh4({ fanOff: true });
  await wait(200);
  check(G.checkpoint && Math.abs(G.checkpoint.z - 3) < 0.01, 'görev tamamlanınca kontrol noktası oyuncunun yerine taşındı');
  if (LS) {
    let saved = null; try { saved = JSON.parse(LS.getItem('ward9-kayit') || 'null'); } catch (e) {}
    check(saved && saved.chapter === 4 && saved.state && saved.state.ch4 && saved.state.ch4.fanOff === true, 'tek başına oyunda ilerleme tarayıcıya kaydedildi');
  }
  // yakalanınca bölüm başına değil kontrol noktasına
  cam.position.set(0, 1.66, -8);
  S.d.onCatch();
  check(Math.abs(cam.position.z - 3) < 0.01, 'yakalanınca son kontrol noktasında uyandı (bölüm başında değil)');
  check(W().G.state.ch4.fanOff === true, 'ilerleme yerinde kaldı');
  // altyazı (Ayarlar → Ses altyazıları açık)
  W().scape._sub('[deneme altyazısı]', cam.position.x + 3, cam.position.z);
  await wait(50);
  check(T.$('sound-subs').textContent.includes('deneme altyazısı'), 'ses altyazısı ekranda');
  // lobiye dön → devam düğmesi
  if (!LS) return;
  W().G.playing = false;
  click('[data-action="solo"]'); await wait(100);
  check(!T.$('btn-continue').classList.contains('hidden') && T.$('continue-info').textContent.includes('Bölüm 4'), 'lobide "Kaldığın yerden devam" düğmesi Bölüm 4 ile görünüyor');
};
