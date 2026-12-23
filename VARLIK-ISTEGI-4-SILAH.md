# Varlık isteği 4 · Gerçekçi tabanca (Goji için) — 23.12

Yunus 2026 oyuncusuna bir tabanca istedi: kovalayan Nöbetçi'ye sıkınca 10-15 sn sersemleyip yere çöksün, sonra kalksın.
Claude oyun tarafını (nişan, ateş, sersemletme, cephane, ağ) yazıyor; şimdilik koddan çizilmiş geçici bir tabanca var.
Senin indirdiğin gerçek model ve sesler gelince geçici model kendiliğinden değişecek.

## Lisans
Yalnızca **CC0** ya da **CC BY 4.0**. Her dosya için kaynak bağlantısı, yazar ve lisansı `LISANS.md`ye yaz. NC/ND/telifli yok.

## 1. Tabanca modeli → `assets/models/silah/`
- **Tercih:** 9 mm tabanca, eski bir güvenlik görevlisinden kalmış gibi (Makarov, Beretta 92, Glock, Walther PP tarzı). Gerçekçi PBR dokular (albedo, normal, roughness/metallic), mümkünse hafif aşınmış.
- **Biçim:** `.glb` (dokular içinde). Dosya < 15 MB, dokular en fazla 2K. Sürgü (slide) ve şarjör ayrı parça olursa ateşte sürgü geri tepebilir; ayrı değilse de olur.
- **Ad:** `tabanca.glb` (+ varsa `tabanca-eller.glb`: tabancayı tutan birinci şahıs kollar, ayrı model).
- **Bakılacak yerler:** Sketchfab (lisans filtresi: CC0 / CC Attribution, "Downloadable"), Poly Pizza, Quaternius / Kenney (CC0 ama daha basit görünür; gerçekçi olan tercih).

## 2. Sesler → `assets/audio/silah/` (.ogg ya da .mp3, mono olabilir)
| Dosya adı | Ne |
|---|---|
| `ates-1.ogg`, `ates-2.ogg`, `ates-3.ogg` | kapalı mekânda / koridorda tabanca atışı (yankılı) |
| `bos-tetik.ogg` | mermi yokken tetik tıkı |
| `sarjor-cikar.ogg`, `sarjor-tak.ogg`, `surgu-cek.ogg` | şarjör değiştirme |
| `kovan-1.ogg`, `kovan-2.ogg` | yere düşen boş kovan |
| `mermi-al.ogg` | yerden mermi kutusu alma |
- **Bakılacak yerler:** Freesound (filtre: CC0 / Attribution), Sonniss GDC paketleri (telifsiz, kaynağı yaz), OpenGameArt (CC0).

## Bittiğinde
`main`'e yükle, `NOTLAR.md`ye bir satır yaz. Claude modeli ölçekleyip ele yerleştirir, sesleri bağlar.
