# Online test (2 oyuncu, tarayıcısız)

Bu klasör, online 2 kişilik oyunu **gerçek WebRTC bağlantısıyla** otomatik test eder.
Tarayıcı açmaz: oyunun kendi kodu (`src/main.js`) jsdom içinde çalışır, çizim (WebGL) ve ses boş geçilir.
Ağ, lobi, durum senkronu, telsiz, bölüm sonu ve yeniden bağlanma gerçekten denenir.

```bash
cd test/online
npm install
npm test
```

- Yerel bir PeerJS sinyal sunucusu açılır (internetteki genel sunucu kullanılmaz).
- Her oyuncu ayrı bir süreçtir; birbirlerine gerçek WebRTC DataChannel ile bağlanırlar.
- Senaryolar `senaryolar/` klasöründe. Yeni bölüm ekleyince yeni bir kurucu + misafir senaryosu ekleyin ve `run.mjs` listesine yazın.

Not: Oyunda `?sinyal=127.0.0.1:9000` adres parametresi, genel sunucu yerine yerel sinyal sunucusunu kullanır (yalnızca test için).
Bu test, gerçek internette iki farklı evdeki bilgisayarın bağlanabildiğini kanıtlamaz; onu canlı linkte iki cihazla denemek gerekir.
