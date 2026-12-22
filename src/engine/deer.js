// ============================================================================
// src/engine/deer.js — "Geyik": Nöbetçi'nin ve sürünen figürün gerçekçi bedeni (Claude Duet, 22.12)
//
// Model: "The Human Deer", ceeleste, CC-BY-4.0 (assets/models/creature/LISANS.md; oyunda Emeğe Saygı
// ekranında anılır). Goji indirdi. Modelin tek klibi çömelmiş bir bekleme (nefes alıp veriyor);
// yürüme, koşma ve saldırı burada kemiklerle elle (prosedürel) yapılır:
//  - dört ayak çapraz çiftlerle (sol kol + sağ bacak, sağ kol + sol bacak) adım atar; adım hızı
//    yerdeki hıza bağlı, dirsek ve diz kalkan ayakta bükülür, gövde iner kalkar
//  - kuyruk yılan gibi kıvrılır, baş ara ara sertçe seğirir, kovalarken çene açılır, dil sarkar
//  - saldırıda baş öne atılır, çene sonuna kadar açılır
// Derisi koyulaştırılır (fener çok güçlü; açık ten gri bir mankene dönüyordu), göz çukurlarında sönük kızıl ışık.
// ============================================================================
import * as THREE from 'three';

const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _ax = new THREE.Vector3();

/** Kemiği dünya eksenine göre döndür (kemiğin kendi ekseni ne olursa olsun) */
function rotWorld(b, axisWorld, a) {
  if (!b || !a) return;
  b.parent.getWorldQuaternion(_pq);
  _ax.copy(axisWorld).applyQuaternion(_pq.clone().invert());
  _q.setFromAxisAngle(_ax.normalize(), a);
  b.quaternion.premultiply(_q);
}

/**
 * gltf: geyik-yaratik.glb. height: hedef boy (m, çömelmişken). Dönen: { root, model, mixer, mats, eyeMat, update(dt, speed, mode) }
 * mode: 'idle' | 'walk' | 'run' | 'attack'. Model +Z'ye bakacak biçimde döndürülür.
 */
export function buildDeer(gltf, opts = {}) {
  const model = opts.clone ? opts.clone(gltf.scene) : gltf.scene;
  const root = new THREE.Group();
  const holder = new THREE.Group();
  holder.add(model);
  root.add(holder);
  holder.rotation.y = Math.PI; // model −Z'ye bakıyor; oyunda +Z ön
  const mixer = new THREE.AnimationMixer(model);
  const clip = gltf.animations && gltf.animations[0];
  const idle = clip ? mixer.clipAction(clip) : null;
  if (idle) idle.play();
  mixer.update(0);

  const B = {};
  model.traverse((o) => { if (o.isBone) B[o.name.replace(/_J_\d+(_\d+)?$/, '')] = B[o.name.replace(/_J_\d+(_\d+)?$/, '')] || o; });

  // ölçek ve yerleşim: çömelmiş boy hedef boya, ayaklar yere, kalça merkeze
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  const s = (opts.height ?? 2.0) / Math.max(0.01, box.max.y - box.min.y);
  holder.scale.setScalar(s);
  root.updateMatrixWorld(true);
  box.setFromObject(model, true);
  const hip = B.C_Hip ? B.C_Hip.getWorldPosition(new THREE.Vector3()) : box.getCenter(new THREE.Vector3());
  holder.position.set(-hip.x, -box.min.y, -hip.z);
  root.updateMatrixWorld(true);

  // malzemeler: dokular korunur, ten koyulaşır ve mat olur
  const mats = [];
  const seen = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = !!opts.shadows; o.receiveShadow = false;
    const arr = Array.isArray(o.material) ? o.material : [o.material];
    const out = arr.map((m) => {
      if (!seen.has(m)) {
        const c = m.clone();
        if (c.color) c.color.multiplyScalar(opts.tone ?? 0.24);
        c.envMapIntensity = 0.05;
        if ('roughness' in c) c.roughness = Math.max(c.roughness ?? 0.7, 0.62);
        if ('metalness' in c) c.metalness = 0;
        if ('specularIntensity' in c) c.specularIntensity = 0.25;
        if (opts.transparent) c.transparent = true;
        seen.set(m, c); mats.push(c);
      }
      return seen.get(m);
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });

  // göz çukurlarında sönük kızıl ışık: kafatasının önünden ışınla yüzey bulunur
  const eyeMat = opts.eyeMat || new THREE.MeshStandardMaterial({ color: 0x1a0402, emissive: 0xff1a06, emissiveIntensity: 0.55, roughness: 0.55, transparent: !!opts.transparent });
  if (!opts.eyeMat) mats.push(eyeMat);
  const head = B.C_Head, nose = B.C_Nose_ || B.C_Nose;
  if (head && nose) {
    const hp = head.getWorldPosition(new THREE.Vector3()), np = nose.getWorldPosition(new THREE.Vector3());
    const fwd = np.clone().sub(hp); const L = fwd.length(); fwd.normalize();
    const side = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const skinned = []; model.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); skinned.push(o); } });
    const rc = new THREE.Raycaster();
    for (const sx of [-1, 1]) {
      // gözler: burun ile baş arasında, biraz yukarıda ve yanlarda
      const p = hp.clone().addScaledVector(fwd, L * 0.42).addScaledVector(side, sx * L * 0.2).add(new THREE.Vector3(0, L * 0.18, 0));
      rc.set(p.clone().addScaledVector(side, sx * L), side.clone().multiplyScalar(-sx)); rc.far = L * 1.2;
      const h = rc.intersectObjects(skinned, false)[0];
      const at = h ? h.point.clone().addScaledVector(side, -sx * 0.012) : p;
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), eyeMat);
      head.add(e); e.position.copy(head.worldToLocal(at)); e.scale.setScalar(1 / head.getWorldScale(new THREE.Vector3()).x);
    }
  }

  // --- prosedürel hareket ---
  const st = { ph: 0, t: 0, jaw: 0, lunge: 0, tw: 0, twNext: 1, hz: 0, hy: 0, cz: 0, cy: 0, freeze: 0 };
  let seed = opts.seed ?? 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lat = new THREE.Vector3(), up = new THREE.Vector3(), fwdW = new THREE.Vector3();
  const legs = [
    // [üst kemik, orta kemik, faz kayması, ön/arka]
    [B.L_shoulder, B.L_elbow, 0, 1], [B.R_upper_leg, B.R_knee, 0, -1],
    [B.R_shoulder, B.R_elbow, Math.PI, 1], [B.L_upper_leg, B.L_knee, Math.PI, -1],
  ];
  const tail = Object.keys(B).filter((k) => /tail/i.test(k)).map((k) => B[k]);
  const tongue = Object.keys(B).filter((k) => /Tongue/i.test(k)).map((k) => B[k]);
  const spine = ['C_spine_01', 'C_spine_02', 'C_spine_03', 'C_spine_04'].map((k) => B[k]).filter(Boolean);
  const hip0 = B.C_Hip ? B.C_Hip.position.clone() : null;

  return {
    root, model, mixer, mats, eyeMat, bones: B,
    /** dt: saniye, speed: yerdeki hız (m/sn), mode: idle | walk | run | attack */
    update(dt, speed = 0, mode = 'idle') {
      st.t += dt;
      // takılıp yetişen, doğal olmayan hareket
      let adt = dt;
      if (st.freeze > 0) { st.freeze -= dt; adt = 0; } else if (rnd() < dt * 0.25) st.freeze = 0.08 + rnd() * 0.18;
      mixer.update(adt * (mode === 'idle' ? 1 : 0.6));
      root.updateMatrixWorld(true);
      // dünya eksenleri: ön (+Z yerel), yan, yukarı
      root.getWorldQuaternion(_pq);
      fwdW.set(0, 0, 1).applyQuaternion(_pq); lat.set(1, 0, 0).applyQuaternion(_pq); up.set(0, 1, 0);
      const moving = mode !== 'idle' && speed > 0.1;
      const stride = mode === 'run' ? 1.35 : 0.85; // bir adımın metresi
      if (moving) st.ph += adt * (speed / stride) * Math.PI;
      const amp = moving ? (mode === 'run' ? 0.55 : 0.38) : 0;
      for (const [top, mid, off, fb] of legs) {
        if (!top) continue;
        const s = Math.sin(st.ph + off), lift = Math.max(0, Math.cos(st.ph + off));
        rotWorld(top, lat, s * amp * fb);
        if (mid) rotWorld(mid, lat, -lift * amp * 1.1 * fb);
      }
      if (moving && B.C_Hip && hip0) B.C_Hip.position.y = B.C_Hip.position.y + Math.abs(Math.sin(st.ph)) * (mode === 'run' ? 0.6 : 0.3);
      // omurga: koşarken dalgalanır
      spine.forEach((b, i) => rotWorld(b, lat, moving ? Math.sin(st.ph * 2 + i * 0.6) * 0.05 : Math.sin(st.t * 1.3 + i) * 0.015));
      // kuyruk: yılan gibi
      tail.forEach((b, i) => rotWorld(b, up, Math.sin(st.t * (moving ? 5 : 1.6) - i * 0.45) * (moving ? 0.12 : 0.06)));
      // baş: ara ara sert seğirme
      st.tw += dt;
      if (st.tw > st.twNext) { st.tw = 0; st.twNext = 0.6 + rnd() * 2.4; st.hz = (rnd() - 0.5) * 1.1; st.hy = (rnd() - 0.5) * 0.9; }
      const k = Math.min(1, dt * 24);
      st.cz += (st.hz - st.cz) * k; st.cy += (st.hy - st.cy) * k;
      st.hz *= Math.pow(0.3, dt); st.hy *= Math.pow(0.3, dt);
      if (B.C_Head) { rotWorld(B.C_Head, fwdW, st.cz * 0.6); rotWorld(B.C_Head, up, st.cy); }
      // çene ve saldırı
      const wantJaw = mode === 'attack' ? 0.75 : mode === 'run' ? 0.4 : 0.06 + Math.max(0, Math.sin(st.t * 0.7)) * 0.08;
      st.jaw += (wantJaw - st.jaw) * Math.min(1, dt * 8);
      if (B.C_jaw_) rotWorld(B.C_jaw_, lat, st.jaw);
      tongue.forEach((b, i) => rotWorld(b, lat, Math.sin(st.t * 3 + i) * 0.08 + st.jaw * 0.15));
      st.lunge += ((mode === 'attack' ? 1 : 0) - st.lunge) * Math.min(1, dt * 10);
      if (st.lunge > 0.01 && B.C_Neck) rotWorld(B.C_Neck, lat, st.lunge * 0.5);
    },
  };
}
