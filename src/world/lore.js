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

/**
 * Bölüm 1 dünyasına hikâye notlarını ekler. Chapter1.build() sonunda çağrılır.
 * @param {import('./chapter1.js').Chapter1} world
 */
export function buildLore(world) {
  const era = world.era;
  for (const L of LORE) {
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
