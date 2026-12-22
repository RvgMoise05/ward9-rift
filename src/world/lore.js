// ============================================================================
// src/world/lore.js — Bölüm 1 hikâye notları ve ses kayıtları (Claude Duet)
//
// Hikâye omurgası (TASARIM.md §2 ile uyumlu):
//   1986: Dr. Aral'ın gizli "Deney 9"u (kronobiyoloji). Amaç: uykusuz bırakılan deneklerin
//   zaman algısını "çözmek". Denek 0 (Orhan B.) ilk denekti; 14 Mart 1986 03:17'de
//   bedeni zamanın içine "yayıldı". Bugün NÖBETÇİ dediğimiz şey odur: kırk yıldır aynı
//   gecenin koridorlarında yürür. Işığa gider, çünkü ışık ona zamanı hatırlatır.
//   104'teki Selma Yılmaz (9. denek) geleceği görür: duvara 2026'daki birinin okuyacağı
//   rakamları yazar. Selma o geceden sağ çıkar; 2019'da 2026'daki oyuncuya bir mektup bırakır.
//
// Her not iki zamanda aynı yerde durur ama farklı şey söyler: 1986'da bir belge,
// 2026'da onun kırk yıl sonraki izi. Oyuncular birbirine okuduklarını anlatınca hikâye tamamlanır.
// ============================================================================
import * as THREE from 'three';
import { paperTexture } from '../engine/textures.js';

// x, z: yerdeki konum. y: kâğıdın yüksekliği (0.01 = yerde)
const LORE = [
  {
    id: 'loreProtocol', x: 6.2, z: 18.4, y: 0.01, rot: 0.4,
    past: {
      lines: ['#DEN. 9 PROTOKOLÜ', 'GİZLİ', '', 'Denek 0: O. B.', 'Uyku: 0 saat'],
      title: 'DENEY 9 — PROTOKOL (yere düşmüş, 1986)',
      text: 'Kronobiyoloji Servisi — Dr. N. Aral\n\nAmaç: Uzun süreli uykusuzluk altında öznenin "zaman çapasını" gevşetmek.\n\nDenek 0 — Orhan B. — 11 gündür uyumuyor. Saatlere bakmayı reddediyor. Koridorlarda yürüyor ve her seferinde aynı cümleyi söylüyor: "Gece bitmiyor."\n\nDenek 9 — Selma Y. (104) — rakamlar çiziyor. Hangi gün olduğunu sorduğumuzda "kırk yıl sonra" diyor.\n\nNot: Deney gecesi tüm ışıklar açık tutulacak. Denek 0 karanlıkta… huzursuzlanıyor.',
    },
    future: {
      lines: ['GAZETE', '15 MART 1986', '', 'KOĞUŞTA', 'GAZ KAÇAĞI?'],
      title: 'GAZETE KUPÜRÜ — 15 MART 1986',
      text: '"HASTANEDE GİZEMLİ GECE: 7 ÖLÜ, 1 KAYIP"\n\nŞehir hastanesinin 9. Koğuşu\'nda dün gece saat 03.17\'de yaşanan olayda yedi kişi hayatını kaybetti. Yetkililer gaz kaçağından şüpheleniyor. Kayıp hastanın adı açıklanmadı.\n\nKoğuşun sorumlu hekimi Dr. N. Aral\'dan haber alınamıyor. Olaydan sağ kurtulan tek hasta, kendisini "geleceğe bakarken" bulduklarını söyleyen yaşlı bir kadın…\n\n(Kupürün kenarına sonradan biri kurşunkalemle yazmış: "Kayıp olan Orhan. Hâlâ içeride.")',
    },
  },
  {
    id: 'loreHandover', x: -1.9, z: 1.6, y: 0.01, rot: -0.3,
    past: {
      lines: ['#NÖBET DEVRİ', '03:05', '', 'O.B. yatağında', 'YOK'],
      title: 'HEMŞİRE NÖBET DEVRİ — 03:05',
      text: 'Gece hemşiresi Nermin\'den sabah ekibine:\n\n• 104 sakin. Duvarı boyattık, yine de tırnaklarıyla çiziyor.\n• Denek 0 yatağında değil. Ama monitör hâlâ nabız gösteriyor. 38. Sonra 12. Sonra 0. Sonra tekrar 38.\n• Koridorun sonunda biri yürüyor. Kamerada kimse yok.\n• Jeneratör bu gece iki kez durdu. Dr. Aral, şalterin yanındaki sigorta kollarına "kimse dokunmasın" dedi.\n\nIşıkları KAPATMAYIN.',
    },
    future: {
      lines: ['KAĞIT', 'ÇÜRÜMÜŞ', '', 'ışık...', 'kapat...'],
      title: 'ÇÜRÜMÜŞ NÖBET DEVRİ NOTU',
      text: 'Kâğıdın çoğu okunmuyor. Kırk yılın nemi mürekkebi yemiş.\n\nAltta, sonradan eklenmiş farklı bir el yazısı:\n\n"Işığı KAPAT. O ışığa gelir. Fenerini söndür, dolabın arkasında bekle, nefesini tut. Gider. Hep gider. Sonra geri gelir."\n\n— K. (güvenlik)',
    },
  },
  {
    id: 'loreSelma', x: 7.9, z: 1.5, y: 0.01, rot: 0.9,
    past: {
      lines: ['#ÇOCUK ÇİZİMİ', '', 'uzun adam', '', '2026'],
      title: 'SELMA\'NIN ÇİZİMİ (104, 1986)',
      text: 'Kalın kurşunkalemle, bir çocuğun çizebileceği bir resim:\n\nUpuzun, eğri bir adam. Kolları yere kadar. Bir koridorda duruyor.\n\nKoridorun bir ucunda küçük bir insan, elinde fener. Diğer ucunda bir başkası. Aralarına çizgiler çekilmiş, çizgilerin üstünde "40" yazıyor.\n\nKâğıdın altına yazılmış: "Onlar birbirini duyacak. Biri ışığı söndürsün."',
    },
    future: {
      lines: ['#MEKTUP', '2019', '', 'Sana —', 'Selma'],
      title: 'BİR MEKTUP — "2026\'DAKİ KİŞİYE"',
      text: 'Sevgili yabancı,\n\nBu mektubu 2019\'da, seksen bir yaşımda bu odaya bırakıyorum. Sen 2026\'dasın, değil mi? Ben bunu 1986\'dan beri biliyorum.\n\nO gece duvara yazdığım rakamları sana yazdım. Bunun ne kadar saçma geldiğini biliyorum. Ama sen o rakamları geçmişteki arkadaşına söyleyeceksin, o da kapıyı açacak, ve ben de o gece ancak bu sayede kurtulacağım.\n\nOrhan\'a kızma. O sadece gecenin bitmesini istiyor. Işığın varken seni görür. Karanlıkta yalnızca duyar.\n\nAşağıda, B2\'de, Aral\'ın arşivi var. Asıl kasa orada.\n\n— Selma Yılmaz',
    },
  },
  {
    id: 'loreTape', x: -4.4, z: 0.2, y: 0.01, rot: 0.2, tape: true,
    past: {
      lines: ['#BANT', 'Dr. Aral', '13.03.86'],
      title: 'MAKARALI BANT — DR. ARAL, 13.03.1986',
      text: '[bant cızırtıyla başlıyor]\n\n"…Denek 0 bugün bana saati sordu. Söyledim. Güldü. \'O saat çoktan geçti\' dedi, \'ve henüz gelmedi\'.\n\nYarın gece 03:00\'te rezonatörü jeneratöre bağlıyoruz. Sigorta sırası kritik; yanlış sırada hat yanar ve çapa… kopar.\n\nEğer bir şey ters giderse, zaman kasasına bırakılan her şey… korunur. Kasayı ben tasarladım. Kırk yıl dayanır."\n\n[klik]',
    },
    future: {
      lines: ['#BANT', 'son kayıt', '14.03.86', '03:17'],
      title: 'MAKARALI BANT — "SON KAYIT, 03:17"',
      text: '[uzun bir cızırtı, sonra nefes sesleri]\n\n"…ışıklar söndü. Söndürmedim, kendiliğinden söndü. Koridorda yürüyor. Adımları… adımları zamanında değil. Önce duyuyorum, sonra adım atıyor.\n\nOrhan, eğer bunu dinliyorsan… hayır. Bunu dinleyen sen değilsin. Kim olursan ol: fenerin varsa söndür. O ışığa gelir. Işık ona zamanı hatırlatır ve zaman onu acıtır.\n\nB2. Arşiv. Çekirdek orada. Onu iki uçtan aynı anda—"\n\n[kayıt kesiliyor. Bandın kalanında yalnızca 38 saniyelik bir sessizlik ve en sonunda, çok yakından, bir fısıltı: "gece bitmiyor".]',
    },
  },
  {
    id: 'loreGuard', x: -1.6, z: -6.8, y: 0.01, rot: -0.5,
    past: {
      lines: ['#GÜVENLİK', 'defter', '', '03:17', 'saatler durdu'],
      title: 'GÜVENLİK DEFTERİ — ÇIKIŞ HOLÜ (1986)',
      text: '02:40 — Tur tamam. Her şey normal.\n03:02 — Jeneratör durdu, yedek devreye girdi.\n03:10 — Koridordan ayak sesi. Baktım, kimse yok.\n03:17 — Bütün saatler aynı anda durdu. Kolumdaki de.\n03:17 — Hâlâ 03:17.\n03:17 — Asansör B2\'den yukarı çıkıyor. Kimse çağırmadı.\n03:17 — Kapının öbür tarafında iki kişi konuşuyor. Biri "bin dokuz yüz seksen altı" diyor, diğeri "iki bin yirmi altı".',
    },
    future: {
      lines: ['#KAYIP', 'İLANI', '', '2 KİŞİ', '2026'],
      title: 'DUVARDAN DÜŞMÜŞ KAYIP İLANI',
      text: 'KAYIP — Bu binaya giren iki genç kâşiften haber alınamıyor.\n\nSon görüldükleri tarih: 14 Mart 2026, gece.\n\nİlanın tarihi… 1986.\n\nKâğıt sararmış, köşeleri kırk yıllık. Fotoğrafların yerinde yalnızca iki boş kare var. Birinin altına "geçmiş", diğerinin altına "gelecek" yazılmış.',
    },
  },
];

// Bölüm 2 — B2 Arşiv. Araştırma ekibinden Kerem'in izi, hemşire Nermin'in saklanma notu,
// pompanın Orhan'ı çağıran gürültüsü ve Selma'nın ikinci mektubu (Bölüm 3'e kanca).
const LORE_CH2 = [
  {
    id: 'lore2Memo', x: -5, z: 16, y: 0.01, rot: 0.3,
    past: {
      lines: ['#İÇ YAZI', 'Dr. Aral', '', 'B2 arşivi', 'KİLİTLİ'],
      title: 'İÇ YAZI — DR. N. ARAL (1986)',
      text: 'Kime: B2 Arşiv sorumlusu\n\nDeney 9 dosyalarının tamamı bu gece B2\'ye indirilecek. Denek 0\'ın dosyası ayrı rafta, kartoteks kaydı değiştirilmiş olarak saklanacak.\n\nBüyük Kasa\'nın kombinasyonu üç parçaya bölündü. Parçalardan biri dosyada, biri bantta, biri de… kasanın kendisinde. Onu ancak "iki uç" birlikte görebilir.\n\nBu cümleyi neden yazdığımı bilmiyorum. Selma öyle söyledi.',
    },
    future: {
      lines: ['#EKİP', 'GÜNLÜĞÜ', 'gün 3', '', 'Kerem?'],
      title: 'ARAŞTIRMA EKİBİ GÜNLÜĞÜ — GÜN 3 (2026)',
      text: 'Gün 3. Kerem B2\'ye tek başına indi; telsizi 11 dakika sonra sustu. Son söylediği: "Suyun içinde biri yürüyor ama dalga yapmıyor."\n\nAsansör kendi kendine iki kez B2\'ye indi ve boş geri geldi. Kabinin tabanı ıslaktı.\n\nAşağıda bir oynatıcı bırakıyoruz. Bantlar çürümüş; belki biri sağlam bir tane bulur.\n\nNot: Telsizde bazen eski bir kanal açılıyor. Biri "bin dokuz yüz seksen altı" diyor.',
    },
  },
  {
    id: 'lore2Nurse', x: -6, z: 6.8, y: 0.01, rot: -0.6,
    past: {
      lines: ['#NERMİN', 'not', '', 'rafların', 'altı'],
      title: 'HEMŞİRE NERMİN\'İN NOTU (1986)',
      text: 'Dün gece arşivde dosya ararken onu gördüm. Orhan. Ama Orhan değildi artık: çok uzun, başı yana düşmüş.\n\nIşığı söndürdüm, en alt rafın altına eğildim, nefesimi tuttum. Yanımdan geçti. Ayakları yere değmiyordu ama adım sesleri vardı. Önce ses, sonra adım.\n\nBeni görmedi. Karanlıkta ve yere yakınken bizi göremiyor. Bunu birine söylemem lazım.',
    },
    future: {
      lines: ['#KİMLİK', 'KARTI', '', 'KEREM A.', 'ekip'],
      title: 'SUDA BULUNAN KİMLİK KARTI VE NOT',
      text: 'Araştırma ekibinden Kerem A.\'nın plastik kimlik kartı. Arkasına keçeli kalemle, titrek bir el yazısıyla yazılmış:\n\n"rafların altına eğil. feneri kapat. o ışığı arıyor. suda koşma, ses yapıyor. ben koştum."',
    },
  },
  {
    id: 'lore2Pump', x: -5.9, z: -3.7, y: 0.01, rot: 0.2,
    past: {
      lines: ['#İŞ EMRİ', 'tahliye', 'pompası', '', 'GECE DEĞİL'],
      title: 'TEKNİK İŞ EMRİ — TAHLİYE POMPASI (1986)',
      text: 'Tahliye pompası yalnızca gündüz çalıştırılacak.\n\nGerekçe (teknisyen notu): Pompa çalışınca bütün kat titriyor. Geçen hafta gece çalıştırdık; arşiv tarafından bir şey pompa odasına doğru yürüdü. Kapıyı ağır bir çubukla tutturduk. Sabaha kadar kapının öbür tarafında nefes sesi vardı.\n\nO gürültüyü seviyor. Pompayı açarsanız saklanacak bir yer bulun.',
    },
    future: {
      lines: ['#SU', 'SEVİYESİ', '', '1986→2026', '+120 cm'],
      title: 'SU SEVİYESİ KAYDI (duvara asılı, 2026)',
      text: 'Belediye ölçüm kaydı: B2 su seviyesi 1986\'dan beri her yıl yaklaşık 3 cm yükselmiş.\n\nAltına biri el yazısıyla eklemiş: "Bu bodrum hiç yağmur almıyor. Su dışarıdan gelmiyor. Bu su o geceden kalma; o gece bitmediği için çekilmiyor."\n\n"Pompa 1986\'da çalıştırılmış olsaydı…"',
    },
  },
  {
    id: 'lore2Selma', x: -5, z: -9.9, y: 0.01, rot: 0.5,
    past: {
      lines: ['#ARAL', 'el yazısı', '', 'İKİ UÇ', '1986 / 2026'],
      title: 'DR. ARAL\'IN KASA ÖNÜNDEKİ NOTU (1986)',
      text: 'Çekirdek bu kasanın arkasında. Rezonatör iki uçlu: biri bu gece, 14 Mart 1986. Diğeri… 2026.\n\nNeden 2026? Çünkü Selma öyle dedi. Çünkü duvara o yılı yazdı. Çünkü o yılın birileri kasayı benimle aynı anda açacak.\n\nKimsiniz?',
    },
    future: {
      lines: ['#MEKTUP II', 'Selma', '', 'Orhan\'ı', 'uyut'],
      title: 'SELMA\'NIN İKİNCİ MEKTUBU',
      text: 'Buraya kadar geldiyseniz ikiniz de hâlâ birbirinizi duyuyorsunuz demektir. Güzel.\n\nKasanın arkasında çekirdek var. Aral onu durdurmak istedi ve yarım bıraktı. Durdurursanız gece biter. Ama Orhan da biter. Kırk yıldır o gecenin içinde yürüyen adam… artık sadece uyumak istiyor.\n\nBelki ikisi aynı şeydir. Belki değildir. Buna siz karar vereceksiniz, B3\'te.\n\n— S.',
    },
  },
];

// Bölüm 3 — Kronobiyoloji Laboratuvarı: deney gecesinin kendisi (1986) ve donmuş izleri (2026)
const LORE_CH3 = [
  {
    id: 'lore3Hall', x: -2.2, z: 9.5, y: 0.01, rot: 0.2,
    past: {
      lines: ['#DENEY 9', 'gözlem', 'protokolü', '', '03:00'],
      title: 'DENEY 9 — GÖZLEM PROTOKOLÜ (14 MART 1986)',
      text: 'Gözlem holünde görevli personel için:\n\n1. Camın öbür tarafındakilerle göz teması kurmayın. Denekler sizi göremez. Görüyormuş gibi davranırlarsa kayda geçirin.\n2. İnterkom yalnızca Dr. Aral\'ın izniyle açılır. Bir ses duyarsanız ve interkom kapalıysa, cevap vermeyin.\n3. Saat 03:00\'te rezonatör tam güce çıkar. 03:17\'den sonra laboratuvarda kimse kalmayacak.\n\nKenarına kurşunkalemle: "İnterkom kapalıydı. Biri yine de \'orada mısın\' dedi. Kerem."',
    },
    future: {
      lines: ['#NOT', 'cam', '', 'iki taraf', ''],
      title: 'CAMA YAPIŞTIRILMIŞ BİR KÂĞIT (2026)',
      text: 'Gözlem camının iç yüzüne bantla yapıştırılmış, sararmış bir kâğıt:\n\n"Cam iki yönlü. 1986\'dakiler bizi göremiyor ama biz onları ara sıra görüyoruz: bir önlük, bir el, bir yüz. Hep 03:04 ile 03:17 arası.\n\nBir gece bir hemşire bana el salladı. Kırk yıl önceden.\n\nBen de salladım."\n\nİmza yok.',
    },
  },
  {
    id: 'lore3Sleep', x: -7, z: 5.4, y: 0.01, rot: -0.5,
    past: {
      lines: ['#UYKU', 'Denek 0', 'gün 11', '', 'x2'],
      title: 'UYKU ODASI — DENEK 0 TAKİP FORMU',
      text: 'Denek: 0 (Orhan B.)\nUykusuzluk: 11. gün\nZaman çarpanı: ×1 → ×2 (Dr. Aral\'ın onayıyla)\n\nGözlem: Denek çarpan ×2\'ye alındığında odadaki nesneler "yetişemiyor". Damlalar havada yavaşlıyor, şişeler düşmeden önce bir an asılı kalıyor. Denek bunu izlerken gülümsüyor.\n\nDenek\'in sözleri (kelimesi kelimesine): "Sizin için bir saniye. Benim için bir saat. Uyumama izin vermiyorsunuz, o yüzden zamanı uzatıyorum."\n\nNot: ×0,5\'te yerdeki cam kırıkları geri toplanıyor. Bunu kimse açıklayamadı.',
    },
    future: {
      lines: ['#03:11', '', 'arkanı', 'dönme', ''],
      title: 'DONMUŞ ODADA BİR NOT (2026)',
      text: 'Kâğıt havada asılı bir damlanın hemen altında, yerde duruyor. Mürekkep kırk yıl önce kurumuş:\n\n"Köşedeki o. Ona bakarken kıpırdamıyor.\n\nArkamı döndüğümde bir adım atıyor. Sesini duyuyorum: taş üstünde sürtünen çıplak bir ayak.\n\nFenerini kapatma. Karanlıkta bakmak sayılmıyor.\n\nArkanı dönme. — K."',
    },
  },
  {
    id: 'lore3Sound', x: -7.5, z: -3.8, y: 0.01, rot: 0.7,
    past: {
      lines: ['#SES', '440 Hz', 'ton deneyi', '', 'uyarı'],
      title: 'SES ODASI — TON DENEYİ KAYDI',
      text: '440 Hz sürekli ton, yansımasız oda.\n\nDakika 2: Denek 0 başını sese çeviriyor.\nDakika 6: Denek koridordan, kapalı bir kapının arkasından odaya yürüyor. Kapı kilitliydi.\nDakika 25: Ton jeneratörünün sesi çatallaşıyor. Kayıt cihazına ikinci bir nefes giriyor. Odada denekten başka kimse yok.\n\nSONUÇ: Denek sese gelir. Ton uzun süre açık kalırsa "uçlar arasında" da gelir.\n\nDr. Aral\'ın notu: "Tonu 25 saniyeden fazla açık bırakmayın. Ciddiyim."',
    },
    future: {
      lines: ['#YEM', '', 'ton', 'onu çeker', ''],
      title: 'DUVARA TÜKENMEZLE YAZILMIŞ (2026)',
      text: '"Kırk yıl önceki ton hâlâ duyuluyor. Biri 1986\'da jeneratörü açınca duvarların içinden ince bir ses geliyor.\n\nVe o, sese gidiyor. Her seferinde.\n\nBunu kullanabilirsin: öbür taraftaki tonu açsın, o buraya gelsin, sen başka yoldan geç.\n\nAma uzun açık kalmasın. Bir keresinde ses çatallaştı ve o artık burada değildi. Oradaydı. Onların yanında."',
    },
  },
  {
    id: 'lore3Light', x: 7, z: 1.8, y: 0.01, rot: -0.2,
    past: {
      lines: ['#IŞIK', 'halojen', 'morg eki', '', 'Kerem'],
      title: 'IŞIK ODASI — KEREM\'İN NÖBET NOTU',
      text: 'Hocam,\n\nIşık odasındaki halojen şalterini her açtığımda Denek 0 ışığa yürüyor. Güve gibi değil; daha çok… eve dönen biri gibi.\n\nMorg ekine geçen hafta iki ceset kondu. Uykusuzluk grubundan. İkisinin de gözleri açıktı. Kayıtlara "doğal sebepler" yazıldı.\n\nBen bu gece ışığı açık bırakacağım. Onu buradan uzak tutacağını sanmıyorum ama en azından görürüm.\n\n— Kerem',
    },
    future: {
      lines: ['#KARANLIK', '', 'onun', 'evi', ''],
      title: 'MORG ÇEKMECESİNE KAZINMIŞ (2026)',
      text: 'Çelik bir morg çekmecesinin önüne, bir vidayla kazınmış harfler:\n\n"BURASI ONUN EVİ.\nIŞIK YANINCA GELİR.\nIŞIK YANINCA ZATEN BURADADIR."\n\nAltında, daha yeni ve daha titrek bir el: "Kerem burada değil. Hiç bulunamadı."',
    },
  },
  {
    id: 'lore3Res', x: 4, z: -12.5, y: 0.01, rot: 0.4,
    past: {
      lines: ['#REZONATÖR', 'sıra', '', 'iki uç', 'aynı anda'],
      title: 'REZONATÖR — DR. ARAL\'IN EL KİTABI (SAYFA 9)',
      text: 'Rezonatör iki ucu aynı frekansa kilitler: buradaki ve "öbür taraftaki". Öbür tarafın ne olduğunu hâlâ bilmiyoruz.\n\nKollar iki uçta AYNI SIRAYLA indirilmeli. Öbür uçta panel etiketleri ters görünür; bu bir arıza değil, aynalanma.\n\nSıra bozulursa kapı açılmaz ve çekirdek bir döngü daha atar. Döngüde saat 03:04\'e döner. Kimse hatırlamaz. Ben hatırlıyorum.\n\nBu, benim on dördüncü 03:17\'im.',
    },
    future: {
      lines: ['#ÇETELE', '', 'IIII IIII', 'IIII', ''],
      title: 'KONTROL MASASINDA BİR ÇETELE (2026)',
      text: 'Masanın kenarına, tırnakla çizilmiş çentikler: on dört tane. Yanında küçük harflerle:\n\n"her 03:17\'de bir çizgi. Aral hep aynı yere oturup aynı cümleyi söylüyor: \'bu sefer olacak.\'\n\nKolları ters sırayla indirdik. Etiketlere güvenme. 1986\'dakine sor.\n\nKapı açılınca aşağıda bir merdiven var. Aşağıdan biri \'uyu\' diye fısıldıyor."',
    },
  },
];

// Bölüm 4 — Mühürlü Koğuşlar. Orhan'ın kendi sesi ilk kez duyuluyor; Aral'ın son kararı; finale kanca.
const LORE_CH4 = [
  {
    id: 'lore4Rules', x: 1.3, z: 18.4, y: 0.01, rot: 0.2, // 22.12: 3,2'deydi, giriş odasının duvarının ardında kalıyordu
    past: {
      lines: ['#TECRİT', 'KURALLARI', '', '1. Asla', 'ışığı kapatma'],
      title: 'TECRİT KOĞUŞU KURALLARI (1986)',
      text: '1. Koridor ışıkları hiçbir koşulda kapatılmaz.\n2. Hücre kilitleri yalnızca hemşire istasyonundan açılır. Şalterlerin renk lejantı panoda asılıdır.\n3. Havalandırma pervanesi gece durdurulmaz. (Durdurulursa kanaldan SES gelir; görmezden gelin.)\n4. Hücre 0 ile konuşmayın. Size saati sorarsa cevap vermeyin.\n5. Hücre 0 kapınızı çalarsa: o kapı sizin kapınız değildir.',
    },
    future: {
      lines: ['#KEREM', 'telsiz', 'dökümü', '', '...'],
      title: 'TELSİZ DÖKÜMÜ — KEREM A. (2026, son kayıt)',
      text: '"…koridorun sonu çökmüş. Hücre 0\'a giden tek yol havalandırma. Pervane paslı ama kanatlar sanki biri onları tam doğru açıda durdurmuş gibi.\n\nBaşka biri daha var burada. Benim gibi değil. Telsizde bana "yıl kaç" diye soruyor. Bin dokuz yüz…\n\n…hayır. O değil. Bu ses kanaldan geliyor."\n\n[kayıt sonu]',
    },
  },
  {
    id: 'lore4Orhan', x: -6.6, z: 7.6, y: 0.01, rot: -0.4,
    past: {
      lines: ['#DENEK 0', 'mektup', '', 'Annem', 'için'],
      title: 'ORHAN B.\'NİN MEKTUBU (1986, hiç gönderilmemiş)',
      text: 'Anneciğim,\n\nOn bir gündür uyumuyorum. Doktor Aral bunun bir ilaç gibi olduğunu söylüyor: uyumadıkça zaman bana daha az dokunuyormuş.\n\nDün gece koridorun sonunda iki kişi gördüm. Biri bu zamandan değildi, biri hiç değildi. İkisi de bana baktı ve ben onları tanıdım, sanki yıllar sonra tanışacakmışız gibi.\n\nÇok yorgunum anne. Gece bitmiyor. Ama bir gün biri gelip "uyu" derse, uyuyacağım. Söz.\n\n— Orhan',
    },
    future: {
      lines: ['#HÜCRE 2', 'kazıntı', '', '"geldiler"', ''],
      title: 'HÜCRE 2 — KAZINTILAR (2026)',
      text: 'Kapitone duvar sökülmüş. Betonda yüzlerce çentik: kırk yılı sayan biri gibi, beşer beşer.\n\nEn son çentiklerin yanında tek kelime: "GELDİLER".\n\nAltında daha taze, daha derin: "İKİSİ DE".',
    },
  },
  {
    id: 'lore4Aral', x: -4.4, z: -3.2, y: 0.01, rot: 0.6,
    past: {
      lines: ['#ARAL', 'not', '03:15', '', 'durdur'],
      title: 'DR. ARAL\'IN NOTU — 03:15 (1986)',
      text: 'Rezonans frekansını bulamıyorum. Her denemede çekirdek daha da açılıyor.\n\nOrhan biliyor. Duvarına hep aynı sayıyı yazıyor ama 1986\'da o duvar kapitone; yazdıklarını göremiyoruz.\n\nBelki bu sayı bize değil, kırk yıl sonra o duvarı okuyacak birine yazılıyor.\n\nHücre 0\'daki kadranı ayarlayacak kişi ben olmayacağım.',
    },
    future: {
      lines: ['#FOTOĞRAF', '1986', '', 'ekip', ''],
      title: 'YANMIŞ EKİP FOTOĞRAFI',
      text: 'Deney 9 ekibinin fotoğrafı: Dr. Aral, hemşire Nermin, iki asistan. Arkalarında Hücre 0\'ın kapısı.\n\nKapının gözetleme camında bir yüz var. Fotoğraf çekildiğinde orada olmaması gereken, uzun, eğri bir yüz.\n\nArkasında: "14.03.1986 — 03:00. Son fotoğraf."',
    },
  },
  {
    id: 'lore4Cell0', x: -2.6, z: -11.6, y: 0.01, rot: -0.3,
    past: {
      lines: ['#ORHAN', 'duvar', '', 'saat kaç?', ''],
      title: 'HÜCRE 0 — ORHAN\'IN YATAĞININ ALTINDA (1986)',
      text: 'Kurşunkalemle, bir yatağın tahtasına yazılmış:\n\n"Bana saati sordular. Söyledim. 03:17. Hep 03:17.\n\nKapağın altında çekirdek var. Aral oraya inmemi istiyor. İnersem gece biter ama ben de biterim.\n\nİki uçtan biri inmeli. Birisi 1986\'dan, birisi 2026\'dan. Ben ortadayım.\n\nOnlar gelince kapıyı içeriden açacağım. Hayır… onlar açacak. Hep karıştırıyorum."',
    },
    future: {
      lines: ['#SON', 'MEKTUP', '', 'Selma', ''],
      title: 'SELMA\'NIN ÜÇÜNCÜ VE SON MEKTUBU',
      text: 'Buradasınız. Biliyordum.\n\nAşağıda Kırığın Kalbi var. Orada iki seçenek bulacaksınız ve ikiniz aynı anda seçmek zorunda kalacaksınız.\n\nÇekirdeği durdurursanız gece biter, koğuş bir sabaha uyanır, ve Orhan sonunda ölür. Kırk yıl gecikmiş bir ölüm.\n\nOrhan\'a "uyu" derseniz, çekirdek onunla birlikte uykuya dalar; gece bitmez ama sessizleşir. Ve siz… siz hep birbirinizin yankısı olarak kalırsınız.\n\nBen kendi seçimimi 1986\'da yaptım. Sıra sizde.\n\n— Selma',
    },
  },
];

// Bölüm 5 — Kırığın Kalbi. Aral'ın son talimatı ve kırk yıl sonra bulunan kalıntısı.
const LORE_CH5 = [
  {
    id: 'lore5Aral', x: 5, z: 9, y: 0.01, rot: 0.3,
    past: {
      lines: ['#ARAL', 'son talimat', '03:16', '', 'iki konsol'],
      title: 'DR. ARAL — SON TALİMAT (1986, 03:16)',
      text: 'Kim okursa:\n\nÜç çapa iki uçtan birlikte kurulursa çekirdek dinler. Sonra iki konsol yanar.\n\nDURDUR: Rezonatör susar, zaman ilerler. Orhan\'ın kırk yıla yayılmış bedeni bir saniyeye geri döner. Bunu taşıyamaz.\n\nUYU: Çekirdek Orhan\'la birlikte uykuya geçer. Gece sürer ama sessizleşir. Ve iki uç… bağlı kalır.\n\nİki uç farklı seçerse ne olacağını bilmiyorum. Lütfen aynı şeyi seçin.\n\nBen seçemedim.',
    },
    future: {
      lines: ['#KİMLİK', 'Dr. N. Aral', '', 'kırk yıl', ''],
      title: 'BİR KİMLİK KARTI VE SON BİR SATIR (2026)',
      text: 'Konsolların arasında, toz tutmuş bir beyaz önlük. İçinde bir kimlik kartı: Dr. N. Aral, Kronobiyoloji Servisi.\n\nKartın arkasına, titreyen bir el yazısı:\n\n"Burada kırk yıl bekledim, ama benim için bir saniye bile geçmedi. Siz geldiniz. Seçin. Ben seçemedim."',
    },
  },
  {
    id: 'lore5Nermin', x: -5, z: -7, y: 0.01, rot: -0.4,
    past: {
      lines: ['#NERMİN', 'telsiz', '', 'beni duyan', 'var mı'],
      title: 'HEMŞİRE NERMİN — TELSİZ KAYDI (1986)',
      text: '"…koğuştaki herkes uyudu. Hepsi aynı anda. Ben uyuyamıyorum.\n\nÇekirdeğin önündeyim. Işık nefes alıyor gibi. Her nefeste koridordan onun adımları geliyor.\n\nBir ses daha var. Telsizde iki genç. Biri benim yılımdan, biri değil. Birbirlerine \'hazır mısın\' diyorlar.\n\nHazır olun çocuklar. O sizi bekliyor. Ama kötü değil. Sadece çok yorgun."',
    },
    future: {
      lines: ['#NOT', '', 'telsizi', 'kapatma', ''],
      title: 'YERE KAZINMIŞ SATIRLAR (2026)',
      text: 'Beton zemine, bir anahtarla kazınmış:\n\n"Telsizi kapatma. Öbür taraftaki sesi kaybedersen, bir daha bulamazsın.\n\n— N."',
    },
  },
];

/**
 * Bölüme hikâye notlarını ekler. Chapter1.build() ve Chapter2.build() sonunda çağrılır.
 * @param {object} world  Chapter1 ya da Chapter2
 * @param {number} chapter 1 | 2
 */
export function buildLore(world, chapter = 1) {
  const era = world.era;
  const list = chapter === 5 ? LORE_CH5 : chapter === 4 ? LORE_CH4 : chapter === 3 ? LORE_CH3 : chapter === 2 ? LORE_CH2 : chapter === 1 ? LORE : [];
  for (const L of list) {
    const d = L[era];
    if (!d) continue;
    const g = new THREE.Group();
    if (L.tape) {
      // makaralı bant kaydedici: küçük gövde + iki makara
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.3), new THREE.MeshStandardMaterial({ color: era === 'past' ? 0x6b5a44 : 0x3a332b, roughness: 0.7 }));
      body.position.y = 0.07; g.add(body);
      for (const s of [-1, 1]) {
        const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4 }));
        reel.position.set(s * 0.1, 0.15, 0); g.add(reel);
      }
    } else {
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({
        map: paperTexture(d.lines, era === 'future' ? { aged: true } : {}), roughness: 0.9, side: THREE.DoubleSide,
      }));
      paper.rotation.x = -Math.PI / 2;
      paper.position.y = L.y;
      g.add(paper);
    }
    g.position.set(L.x, 0, L.z);
    g.rotation.y = L.rot || 0;
    world.root.add(g);
    // kâğıdı fenerle daha kolay bulmak için çok hafif bir parıltı (2026 karanlık)
    if (era === 'future') {
      const glint = new THREE.PointLight(0xfff0d0, 0.15, 1.2);
      glint.position.set(L.x, 0.35, L.z); world.root.add(glint);
    }
    world.interactables.push({
      id: L.id, pos: new THREE.Vector3(L.x, 0.3, L.z), radius: 1.6, mesh: g,
      label: () => (L.tape ? '[E] Bant kaydını dinle' : '[E] Yerdeki kâğıdı oku'),
      action: (s, game) => {
        if (L.tape) {
          world.audio.radioStatic?.(1.2);
          if (era === 'future') setTimeout(() => world.audio.whisper?.(), 2500);
        }
        game.showNote(d.title, d.text);
      },
    });
  }
}
