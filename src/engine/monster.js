// ============================================================================
// src/engine/monster.js — Zombi modelini canavara çevirme (Claude Duet, 22.12)
//
// Yunus'un notu: "bembeyaz bir insan gibi, böyle canavar olmaz". Goji'nin CC0 Quaternius
// zombisi (2.116 üçgen) olduğu gibi kullanılınca sıradan bir insana benziyordu. Burada aynı
// iskelet ve animasyonlar korunur, ama her karede animasyondan sonra beden bozulur:
//  - kollar ve parmaklar uzar, eller büyür, uçlarda uzun kemik pençeler
//  - boyun uzar, baş küçülür ve yana kırık durur; ara ara sarsılarak seğirir
//  - omurga öne kamburlaşır, sırttan deriyi yırtmış kemik çıkıntıları çıkar
//  - yüzde dikine yarılmış, sivri dişli bir ağız; iki kızıl göz
//  - deri koyu, ıslak (fenerde parlar), çatlaklarında sönük kızıl bir ışıltı
//  - animasyon ara ara takılıp sonra hızla yetişir (doğal olmayan, kesik hareket)
// Hem Nöbetçi'de (creature.js) hem sürünen figürde (apparition.js) kullanılır.
// ============================================================================
import * as THREE from 'three';
import { creatureSkinTexture } from './textures.js';

let skinMat = null;
/** Koyu, ıslak, çatlakları sönük kızıl yanan deri (bir kez kurulur; opaklık için kopyalanır) */
export function monsterSkin(opts = {}) {
  const skinTex = creatureSkinTexture();
  // Fizik tabanlı: koyu deri fenerin tam karşısında gri bir manken gibi parlamasın diye yansıma düşük,
  // ıslaklığı ise üstteki ince, keskin parlayan bir sıvı katmanı (clearcoat) verir
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.82, metalness: 0.0, specularIntensity: 0.1, clearcoat: 0.0, clearcoatRoughness: 0.4,
    emissive: 0x5a0d06, emissiveIntensity: 0.0, transparent: !!opts.transparent, opacity: 1,
  });
  // sahnenin ortam ışığı (HDRI) parlak bir stüdyo; koyu deriyi gri bir mankene çeviriyordu
  m.envMapIntensity = 0.06;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSkin = { value: skinTex.map };
    sh.uniforms.uGlow = { value: opts.glow ?? 0.55 };
    m.userData.shader = sh;
    sh.vertexShader = 'varying vec3 vObjP; varying vec3 vObjN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObjP = position; vObjN = normal;');
    sh.fragmentShader = 'uniform sampler2D uSkin; uniform float uGlow; varying vec3 vObjP; varying vec3 vObjN; float w9crack; float w9h; float w9raw; float w9wet;\n' +
      'vec3 w9perturb(vec3 sp, vec3 sn, vec2 dH) { vec3 sx = dFdx(sp), sy = dFdy(sp); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dH.x * r1 + dH.y * r2); return normalize(abs(det) * sn - g); }\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
  {
    // üç yönden (triplanar) lekeli, damarlı deri: düşük poligonlu model düz bir manken gibi görünmesin
    vec3 bw = abs(normalize(vObjN)); bw = pow(bw, vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
    vec3 P = vObjP * 0.55;
    vec3 sk = texture2D(uSkin, P.yz, 1.5).rgb * bw.x + texture2D(uSkin, P.xz, 1.5).rgb * bw.y + texture2D(uSkin, P.xy, 1.5).rgb * bw.z;
    vec3 P2 = vObjP * 1.7;
    vec3 sk2 = texture2D(uSkin, P2.zy, 2.0).rgb * bw.x + texture2D(uSkin, P2.zx, 2.0).rgb * bw.y + texture2D(uSkin, P2.yx, 2.0).rgb * bw.z;
    vec3 skh = texture2D(uSkin, P.yz, 4.0).rgb * bw.x + texture2D(uSkin, P.xz, 4.0).rgb * bw.y + texture2D(uSkin, P.xy, 4.0).rgb * bw.z;
    float l = dot(sk, vec3(0.3, 0.59, 0.11));
    // morarmış, çürük et: koyu gri-mor zemin, lekelerde ham kırmızı
    // (doğrusal renk uzayı) koyu, morarmış gri-kahve zemin; açık lekeler çürük et rengi
    vec3 base = mix(vec3(0.0012, 0.0009, 0.0010), vec3(0.0110, 0.0080, 0.0060), smoothstep(0.12, 0.40, l)); // doku sRGB'den doğrusala çevrilmiş gelir
    float raw = smoothstep(-0.05, -0.13, sk.g - sk.r); // kırmızı lekeler: ham et
    w9raw = raw;
    // ıslak alanlar: büyük, yumuşak lekeler (en düşük ayrıntı düzeyinden)
    vec3 skw = texture2D(uSkin, vObjP.zx * 0.21, 5.0).rgb;
    w9wet = smoothstep(0.02, 0.0, skw.g - skw.r) * 0.7;
    // damarlar: ince, koyu morumsu çizgiler
    float vein = smoothstep(-0.025, 0.0, sk.b - sk.g); // dokudaki mavimsi damar çizgileri
    base = mix(base, vec3(0.016, 0.0012, 0.0009), raw * 0.9);
    float l2 = dot(sk2, vec3(0.3, 0.59, 0.11));
    w9crack = smoothstep(0.17, 0.08, l2);
    w9h = dot(skh, vec3(0.3, 0.59, 0.11)) - w9crack * 0.25; // yumuşak kabarıklık (pürüzlü parıltı yapmasın) // kabarık, yarık deri yüzeyi (model UV'si palet olduğu için üç yönden)
    diffuseColor.rgb = mix(base, vec3(0.0035, 0.0012, 0.0045), vein * 0.6) * diffuseColor.rgb * mix(1.0, 0.45, w9crack);
  }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = w9perturb(-vViewPosition, normal, vec2(dFdx(w9h), dFdy(w9h)) * 0.35);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n // plastik gibi parlamasın: yalnızca ham et ve ıslak lekeler parlar, gerisi mat\n roughnessFactor = mix(mix(roughnessFactor, 0.38, max(w9raw, w9wet)), 0.95, w9crack);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.30, 0.03, 0.01) * w9crack * uGlow * 0.09;');
  };
  m.customProgramCacheKey = () => 'ward9-canavar-' + (opts.transparent ? 't' : 'o');
  return m;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * model: iskeletli zombi sahnesi (kemik adları Mixamo benzeri). host: modelin bağlı olduğu grup (dinlenme
 * pozunda dünya merkezinde olmalı). Dönen nesne: { mats, eyeMat, post(dt), timeWarp(dt) }
 *  - post(): mixer.update'ten HEMEN sonra çağrılır (bedeni bozar)
 *  - timeWarp(dt): mixer'a verilecek süre (takılıp yetişen kesik hareket)
 */
export function monsterize(model, opts = {}) {
  const B = {};
  model.traverse((o) => { if (o.isBone) B[o.name] = o; });
  const mats = [];
  const bone = (n) => B[n] || null;
  const ws = (b) => b.getWorldScale(new THREE.Vector3()).x || 1;
  const bodyMat = opts.bodyMat;

  // --- ek parçalar: dinlenme pozunda dünyada kurulup kemiğe bağlanır ---
  model.updateMatrixWorld(true);
  const attach = (b, mesh, worldPos, worldQuat) => {
    if (!b) return;
    b.updateMatrixWorld(true);
    const bq = b.getWorldQuaternion(new THREE.Quaternion());
    b.add(mesh);
    mesh.position.copy(b.worldToLocal(worldPos.clone()));
    mesh.quaternion.copy(bq.invert().multiply(worldQuat));
    mesh.scale.multiplyScalar(1 / ws(b));
  };
  const boneMat = new THREE.MeshStandardMaterial({ color: 0x4e4436, roughness: 0.5, metalness: 0, transparent: !!opts.transparent });
  const gumMat = new THREE.MeshStandardMaterial({ color: 0x2a0605, roughness: 0.25, transparent: !!opts.transparent });
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x050101, transparent: !!opts.transparent });
  boneMat.envMapIntensity = 0.1; gumMat.envMapIntensity = 0.1;
  mats.push(boneMat, gumMat, holeMat);
  // derinin yüzeyini ışınla bul (ek parçalar başın ya da sırtın içine gömülmesin)
  const skinned = []; model.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); skinned.push(o); } });
  const rc = new THREE.Raycaster();
  const surf = (x, y, z, dz) => {
    rc.set(V(x, y, z - dz * 1.5), V(0, 0, dz)); rc.far = 3;
    const h = rc.intersectObjects(skinned, false)[0];
    return h ? h.point.z : null;
  };
  const qLook = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());

  // sırttan çıkan kemik çıkıntıları (kambur omurga boyunca)
  const spineB = ['Spine', 'Spine1', 'Spine2', 'Neck'].map(bone).filter(Boolean);
  spineB.forEach((b, i) => {
    const p = b.getWorldPosition(new THREE.Vector3());
    for (const s of i === 3 ? [0] : [-1, 1]) {
      const L = 0.09 + i * 0.03 + (s < 0 ? 0.015 : 0);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.018, L, 5), boneMat);
      cone.geometry.translate(0, L / 2 - 0.02, 0); // dibi derinin altında
      const bz = surf(p.x + s * 0.045, p.y + 0.02, p.z, 1); // sırt yüzeyi (arkadan, +z yönünde ilk çarpma)
      attach(b, cone, V(p.x + s * 0.045, p.y + 0.02, bz !== null ? bz : p.z - 0.11), qLook(V(s * 0.35, 0.5 + i * 0.12, -1)));
    }
  });

  // pençeler: elin ucundan ileri uzanan dört uzun, kirli kemik tırnak
  for (const side of ['Left', 'Right']) {
    const h = bone(side + 'Hand'), tip = bone(side + 'HandIndex3') || bone(side + 'HandIndex2');
    if (!h || !tip) continue;
    const hp = h.getWorldPosition(new THREE.Vector3()), tp = tip.getWorldPosition(new THREE.Vector3());
    const dir = tp.clone().sub(hp).normalize();
    const across = new THREE.Vector3().crossVectors(dir, V(0, 0, 1)).normalize();
    if (across.lengthSq() < 0.1) across.set(1, 0, 0);
    for (let k = 0; k < 4; k++) {
      const L = 0.2 + (k === 1 || k === 2 ? 0.06 : 0);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.009, L, 4), boneMat);
      claw.geometry.translate(0, L / 2, 0);
      const off = (k - 1.5) * 0.022;
      const d = dir.clone().add(across.clone().multiplyScalar(off * 3)).add(V(0, -0.15, 0)).normalize();
      attach(h, claw, tp.clone().add(across.clone().multiplyScalar(off)), qLook(d));
    }
  }

  // yüz: dikine yarılmış ağız ve sivri dişler; iki kızıl göz
  const head = bone('Head');
  const eyeMat = opts.eyeMat || new THREE.MeshStandardMaterial({ emissive: 0xff1a06, emissiveIntensity: 0.55, roughness: 0.55, color: 0x1a0402, transparent: !!opts.transparent });
  if (!opts.eyeMat) mats.push(eyeMat);
  if (head) {
    const hp = head.getWorldPosition(new THREE.Vector3());
    const top = bone('HeadTop_End');
    const tp = top ? top.getWorldPosition(new THREE.Vector3()) : hp.clone().add(V(0, 0.25, 0));
    const c = hp.clone().lerp(tp, 0.45); // başın ortası
    const hh = tp.distanceTo(hp);
    // yüzün önü: önden (+z) atılan ışının başa çarptığı yer
    const front = (x, y) => { const z = surf(x, y, c.z + 0.6, -1); return z !== null && z > c.z ? z : c.z + hh * 0.42; };
    const my = c.y - hh * 0.2;
    const fz = front(c.x, my);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(1, 14), holeMat);
    mouth.scale.set(0.03, 0.085, 1);
    attach(head, mouth, V(c.x, my, fz + 0.006), new THREE.Quaternion());
    const gums = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.15, 14), gumMat);
    gums.scale.set(0.032, 0.09, 1);
    attach(head, gums, V(c.x, my, fz + 0.005), new THREE.Quaternion());
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const ex = Math.cos(a) * 0.03, ey = Math.sin(a) * 0.085;
      const L = 0.024 + ((k * 7) % 5) * 0.004;
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.005, L, 4), boneMat);
      tooth.geometry.translate(0, L / 2, 0);
      attach(head, tooth, V(c.x + ex, my + ey, fz + 0.008), qLook(V(-ex, -ey, 0.02)));
    }
    if (opts.eyes !== false) {
      for (const sx of [-1, 1]) {
        // gözler asimetrik: biri yukarıda, biri biraz aşağıda; derin çukurların içinde
        const ex = c.x + sx * 0.045, ey = c.y + hh * (sx < 0 ? 0.14 : 0.07);
        const ez = front(ex, ey);
        const pit = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), holeMat);
        attach(head, pit, V(ex, ey, ez + 0.004), new THREE.Quaternion());
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), eyeMat);
        attach(head, e, V(ex, ey, ez + 0.006), new THREE.Quaternion());
      }
    }
  }

  // --- her karede animasyon sonrası bozulma ---
  const D = [];
  const lengthen = (n, k) => { const b = bone(n); if (b) D.push({ b, k }); };
  for (const s of ['Left', 'Right']) {
    lengthen(s + 'ForeArm', 1.45); // üst kol uzar
    lengthen(s + 'Hand', 1.4);     // ön kol uzar
    lengthen(s + 'HandIndex2', 1.6); lengthen(s + 'HandIndex3', 1.6); lengthen(s + 'HandIndex4', 1.6);
    lengthen(s + 'HandThumb2', 1.4);
  }
  lengthen('Head', 1.9); // boyun uzar
  const handS = ['LeftHand', 'RightHand'].map(bone).filter(Boolean);
  const hunch = ['Spine1', 'Spine2'].map(bone).filter(Boolean);
  const neck = bone('Neck');
  const tw = { t: 0, next: 0.8, hz: 0, hy: 0, cz: 0, cy: 0, freeze: 0, catchUp: 0, arm: 0 };
  const lean = opts.lean ?? 0.28, tilt = opts.tilt ?? 0.5;
  const tmpQ = new THREE.Quaternion(), ax = new THREE.Vector3();
  const rot = (b, axis, a) => { ax.copy(axis); tmpQ.setFromAxisAngle(ax, a); b.quaternion.multiply(tmpQ); };
  let seed = opts.seed ?? 77;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  return {
    mats, eyeMat,
    /** mixer'a verilecek süre: ara ara takılır (0), sonra hızla yetişir */
    timeWarp(dt) {
      if (tw.freeze > 0) { tw.freeze -= dt; if (tw.freeze <= 0) tw.catchUp = 0.22; return 0; }
      if (tw.catchUp > 0) { tw.catchUp -= dt; return dt * 2.6; }
      if (rnd() < dt * (opts.stutter ?? 0.35)) tw.freeze = 0.12 + rnd() * 0.25;
      return dt;
    },
    post(dt = 0.016) {
      for (const d of D) {
        // animasyon her karede konumu yeniden yazar; yazmadıysa (duraklatma) üst üste büyütme
        if (d.last && d.b.position.equals(d.last)) continue;
        d.b.position.multiplyScalar(d.k);
        d.last = d.b.position.clone();
      }
      for (const h of handS) h.scale.multiplyScalar(1.35);
      if (head) head.scale.multiplyScalar(0.88);
      for (const b of hunch) rot(b, V(1, 0, 0), lean * 0.5);
      // seğirme: baş ara ara sertçe başka bir açıya kırılır, sonra yavaşça geri döner
      tw.t += dt;
      if (tw.t > tw.next) {
        tw.t = 0; tw.next = 0.5 + rnd() * 2.2;
        tw.hz = (rnd() - 0.5) * 1.3; tw.hy = (rnd() - 0.5) * 0.9; tw.arm = (rnd() - 0.5) * 0.6;
      }
      const k = Math.min(1, dt * 22);
      tw.cz += (tw.hz - tw.cz) * k; tw.cy += (tw.hy - tw.cy) * k;
      tw.hz *= Math.pow(0.35, dt); tw.hy *= Math.pow(0.35, dt); tw.arm *= Math.pow(0.2, dt);
      if (neck) rot(neck, V(1, 0, 0), lean * 0.6);
      if (head) { rot(head, V(0, 0, 1), tilt + tw.cz); rot(head, V(0, 1, 0), tw.cy); }
      const fl = bone('LeftForeArm'), fr = bone('RightForeArm');
      if (fl) rot(fl, V(0, 0, 1), tw.arm); if (fr) rot(fr, V(0, 0, 1), -tw.arm * 0.7);
    },
    bodyMat,
  };
}
