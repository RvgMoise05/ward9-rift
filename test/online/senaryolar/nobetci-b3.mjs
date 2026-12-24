// Bölüm 3 varlıkları (tek oyuncu, 2026): bakmayınca yaklaşan donmuş Orhan ve tona/ışığa yönelen Nöbetçi
export default async (T) => {
  const { W, wait, check } = T;
  await T.waitFor(() => !!W(), 5000);
  // Ayarlar paneli (lobi): altı satır, ışığa duyarlı mod gövdeye sınıf ekler (test ortamında localStorage yok)
  T.click('[data-action="settings"]');
  const rows = T.w.document.querySelectorAll('#settings-lobby .set-row');
  check(rows.length === 8 && !T.$('menu-settings').classList.contains('hidden'), 'ayarlar paneli açıldı (8 ayar: altyazı ve FPS göstergesi dahil)');
  const cb = rows[5].querySelector('input'); cb.checked = true;
  try { cb.dispatchEvent(new T.w.Event('change')); } catch (e) { console.log('[TEK] HATA: ayar olayı ' + e.message); }
  check(T.w.document.body.classList.contains('az-flas') && W().jumpscare.reduceFlash, 'yanıp sönmeyi azalt açıldı');
  cb.checked = false; cb.dispatchEvent(new T.w.Event('change'));
  T.click('[data-action="back"]');
  T.click('[data-action="solo"]');
  T.click('[data-solo-ch3="future"]');
  check(await T.waitFor(() => W().G.playing && W().G.chapter === 3, 8000), 'Bölüm 3 (2026) tek başına açıldı');
  const G = W().G, cam = W().camera, st = W().stalker, fz = W().frozen;
  check(st.chapter === 3, 'Nöbetçi Bölüm 3 profilinde');
  check(!!fz.mesh, 'donmuş Orhan figürü izleyiciye bağlandı');
  st.cooldown = 1e9; // önce yalnızca donmuş figürü test et
  W().game.patchCh3({ sleepFactor: 2 }); // Uyku Odası'ndaki donmuş bariyer düşsün
  await wait(300);
  const m = fz.mesh.position; const home = { x: m.x, z: m.z };
  const dist = () => Math.hypot(cam.position.x - m.x, cam.position.z - m.z);
  const face = (toward) => { const dx = cam.position.x - m.x, dz = cam.position.z - m.z; G.yaw = toward ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz); G.pitch = 0; };
  cam.position.set(-6.6, 1.66, 8.6); G.flashOn = true; G.battery = 100;
  face(false);
  const d0 = dist();
  await wait(4600);
  check(dist() < d0 - 1.2, `sırtını dönünce figür yaklaştı (${d0.toFixed(1)} m → ${dist().toFixed(1)} m)`);
  face(true);
  await wait(400);
  const before = { x: m.x, z: m.z };
  await wait(3000);
  check(Math.hypot(m.x - before.x, m.z - before.z) < 0.01, 'bakarken figür kıpırdamadı');
  check(fz.warned, 'yaklaştığı fark edildi (uyarı ve kısa sarsıntı)');
  face(false);
  check(await T.waitFor(() => fz.catches >= 1, 15000), 'sırt dönük kalınca figür yakaladı');
  check(W().jumpscare.active && W().jumpscare.active.kind === 'body' && !!fz.grab, 'rastgele yüz değil: Orhan kendi bedeniyle kameraya atıldı');
  await T.waitFor(() => !fz.grab, 4000); await wait(100);
  check(Math.hypot(m.x - home.x, m.z - home.z) < 0.01, 'sonra köşesine geri döndü, ilerleme silinmedi');
  // Uyku Odası dışında figür canlanmaz
  cam.position.set(0, 1.66, 12); await wait(2500);
  check(Math.hypot(m.x - home.x, m.z - home.z) < 0.01, 'oyuncu odadan çıkınca figür beklemede');

  // Nöbetçi: ton açıkken Ses Odası'na, ışık açıkken Işık Odası'na yönelir
  st.cooldown = 0;
  cam.position.set(0, 1.66, 19.5); // giriş holünde, uzakta
  W().game.patchCh3({ toneOn: true });
  st._manualWake = true; st.awakeAt = st.t; // testi hızlandır: hemen uyansın (kurgulanmış geliş sahnesi ayrı testte)
  const last = () => st.path.length ? st.path[st.path.length - 1] : null;
  const okTone = await T.waitFor(() => st.state === 'investigate' && last() && Math.hypot(last().x + 6.8, last().y + 1.2) < 1.2, 4000);
  if (!okTone) console.log('DEBUG', st.state, JSON.stringify(last()), st.pos.x, st.pos.y, st._noiseKey, st.path.length);
  check(okTone, 'Nöbetçi 1986\'nın tonuna yöneldi (Ses Odası)');
  W().game.patchCh3({ toneOn: false, lightOn: true });
  st._noiseKey = 0; st.state = 'patrol';
  check(await T.waitFor(() => st.state === 'investigate' && last() && Math.hypot(last().x - 6.2, last().y - 6.0) < 1.2, 4000), 'ton kapanıp ışık yanınca Işık Odası\'na yöneldi');
  // final kovalamaca: rezonatör açılınca öfke
  // Tek başına oyunda duraklatınca 13 dakikalık saat durmalı (22.12)
  const c3 = G.state.ch3;
  if (c3 && c3.clockStartAt) {
    const before = c3.clockStartAt;
    G.paused = true; await wait(1500); G.paused = false; await wait(300);
    check(G.state.ch3.clockStartAt - before >= 1200, `duraklatma sırasında saat durdu (${G.state.ch3.clockStartAt - before} ms ileri kaydırıldı)`);
  } else check(false, 'Bölüm 3 saati başlamamış');
  W().game.patchCh3({ resonatorDone: true });
  check(await T.waitFor(() => st.rage, 3000), 'rezonatör açılınca son kovalamaca başladı');
  cam.position.set(0, 1.66, -16.5);
  check(await T.waitFor(() => G.state.ch3.reachedChamber.future && st.state === 'gone', 4000), 'Çekirdek Ön Odası\'na kaçınca Nöbetçi eşikte durdu');
};
