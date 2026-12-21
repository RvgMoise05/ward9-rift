export default async (T) => {
  const { W, $, wait, check, use, key, click } = T;
  for (const era of ['past', 'future']) {
    click('[data-action="solo"]'); click(`[data-solo="${era}"]`);
    await T.waitFor(() => W().G.playing, 10000);
    const ids = W().world.interactables.filter(i => i.id && i.id.startsWith('lore')).map(i => i.id);
    check(ids.length === 5, `${era}: 5 hikâye notu var`);
    for (const id of ids) {
      const it = W().world.interactables.find(i => i.id === id);
      const inside = W().world.colliders.some(c => !c.disabled && it.pos.x > c.minX - 0.2 && it.pos.x < c.maxX + 0.2 && it.pos.z > c.minZ - 0.2 && it.pos.z < c.maxZ + 0.2);
      check(!inside, `${era}: ${id} bir engelin içinde değil`);
      const near = W().world.interactables.filter(o => o !== it && Math.hypot(o.pos.x - it.pos.x, o.pos.z - it.pos.z) < 1.2).map(o => o.id);
      check(near.length === 0, `${era}: ${id} başka etkileşimle çakışmıyor ${near.join(',')}`);
      await use(id); await wait(150);
      check($('note-ui') && !$('note-ui').classList.contains('hidden'), `${era}: ${id} okunuyor: ${$('note-title').textContent}`);
      key('Escape'); await wait(150);
    }
    click('#btn-quit'); await wait(300);
  }
};
