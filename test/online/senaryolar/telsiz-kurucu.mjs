// Sesli sohbet (bas-konuş, V basılı): iki oyuncu PeerJS üzerinden sesli bağlanır (mikrofon test için sahte ses kaynağı) — Claude Duet, 22.12
import wrtc from '@roamhq/wrtc';
export default async (T) => {
  const { W, wait, check, key } = T;
  // sahte mikrofon: wrtc'nin ses kaynağından bir parça
  const src = new wrtc.nonstandard.RTCAudioSource();
  const track = src.createTrack();
  const samples = new Int16Array(480);
  const feed = setInterval(() => { for (let i = 0; i < samples.length; i++) samples[i] = Math.round(Math.sin(i / 6) * 8000); src.onData({ samples, sampleRate: 48000, bitsPerSample: 16, channelCount: 1, numberOfFrames: 480 }); }, 10);
  let asked = 0;
  Object.defineProperty(globalThis.navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => { asked++; return new wrtc.MediaStream([track]); } } });
  check(await T.host('future'), 'oda kuruldu (kurucu 2026)');
  await T.waitFor(() => T.flag('katildi'), 30000);
  await wait(800);
  check(asked === 0, 'mikrofon izni oyuncu V\'ye basmadan istenmedi');
  check(!T.$('voice-hud').classList.contains('hidden') && T.$('voice-hud').classList.contains('off'), 'telsiz göstergesi görünüyor, kapalı');
  key('v');
  check(await T.waitFor(() => W().voice.on, 5000), 'V basılıyken konuşuyor');
  check(asked === 1, 'mikrofon izni bir kez istendi');
  check(T.$('voice-text').textContent.includes('KONUŞUYORSUN'), 'gösterge "KONUŞUYORSUN" diyor');
  T.set('konusuyor');
  check(await T.waitFor(() => T.flag('duydu'), 20000), 'arkadaş sesi aldı');
  key('v', 'keyup');
  check(await T.waitFor(() => !W().voice.on, 3000), 'V bırakınca mikrofon kapandı');
  check(W().voice.stream.getAudioTracks().every((t) => !t.enabled), 'bırakınca ses izi gerçekten kapalı (sessizlik gidiyor)');
  const call1 = W().voice.outCall;
  key('v'); await T.waitFor(() => W().voice.on, 3000);
  check(asked === 1 && W().voice.outCall === call1, 'ikinci basışta izin yeniden istenmedi, aynı bağlantı kullanıldı');
  key('v', 'keyup');
  T.set('kapatti');
  await T.waitFor(() => T.flag('misafirBitti'), 20000);
  clearInterval(feed); track.stop();
  T.set('kurucuBitti');
};
