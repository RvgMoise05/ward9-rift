// ============================================================================
// src/engine/biped.js — "Dikişli": 2026 koridorlarında karşıdan geçen yaratık (Claude Duet, 22.12)
//
// Model: "creature ( rigged)", aziz, CC-BY-4.0 (assets/models/creature/LISANS.md; atıf oyunun
// açılışında ve sonunda). Goji indirdi. Tek hareketli klibi ayakta bekleme; yürüyüş kemiklerle
// yapılır: bir bacağını sürüyen, topallayan, kambur bir yürüyüş, kollar sarkık, baş seğirir.
// Derisi koyulaştırılır (açık ten fenerde bembeyaz bir insana dönüyordu); dikişleri kırmızı kalır.
// ============================================================================
import * as THREE from 'three';

const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _ax = new THREE.Vector3();
function rotWorld(b, axisWorld, a) {
  if (!b || !a) return;
  b.parent.getWorldQuaternion(_pq);
  _ax.copy(axisWorld).applyQuaternion(_pq.clone().invert());
  _q.setFromAxisAngle(_ax.normalize(), a);
  b.quaternion.premultiply(_q);
}

export function buildBiped(gltf, opts = {}) {
  const model = opts.clone ? opts.clone(gltf.scene) : gltf.scene;
  const root = new THREE.Group(), holder = new THREE.Group();
  holder.add(model); root.add(holder);
  if (opts.flip) holder.rotation.y = Math.PI;
  const mixer = new THREE.AnimationMixer(model);
  const clip = (gltf.animations || []).find((c) => c.name === 'Action') || (gltf.animations || [])[0];
  if (clip) mixer.clipAction(clip).play();
  mixer.update(0);

  // kemikler: "mixamorigLeftUpLeg_57" → "LeftUpLeg"
  const B = {};
  model.traverse((o) => {
    if (!o.isBone) return;
    const k = o.name.replace(/^mixamorig:?/, '').replace(/_\d+$/, '');
    if (!B[k]) B[k] = o;
  });

  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  holder.scale.setScalar((opts.height ?? 1.9) / Math.max(0.01, box.max.y - box.min.y));
  root.updateMatrixWorld(true);
  box.setFromObject(model, true);
  const hip = B.Hips ? B.Hips.getWorldPosition(new THREE.Vector3()) : box.getCenter(new THREE.Vector3());
  holder.position.set(-hip.x, -box.min.y, -hip.z);
  root.updateMatrixWorld(true);

  const mats = [], seen = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = !!opts.shadows; o.receiveShadow = false;
    const arr = Array.isArray(o.material) ? o.material : [o.material];
    const out = arr.map((m) => {
      if (!seen.has(m)) {
        const c = m.clone();
        if (c.color) c.color.multiplyScalar(opts.tone ?? 0.17);
        c.envMapIntensity = 0.05;
        if ('roughness' in c) c.roughness = Math.max(c.roughness ?? 0.7, 0.55);
        if ('metalness' in c) c.metalness = 0;
        if (opts.transparent) c.transparent = true;
        seen.set(m, c); mats.push(c);
      }
      return seen.get(m);
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });

  const st = { ph: 0, t: 0, tw: 0, twNext: 1, hz: 0, hy: 0, cz: 0, cy: 0, freeze: 0 };
  let seed = opts.seed ?? 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lat = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), fwdW = new THREE.Vector3();

  return {
    root, model, mixer, mats, bones: B,
    update(dt, speed = 0, mode = 'idle') {
      st.t += dt;
      let adt = dt;
      if (st.freeze > 0) { st.freeze -= dt; adt = 0; } else if (rnd() < dt * 0.3) st.freeze = 0.08 + rnd() * 0.2;
      mixer.update(adt);
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(_pq);
      fwdW.set(0, 0, 1).applyQuaternion(_pq); lat.set(1, 0, 0).applyQuaternion(_pq);
      const moving = mode !== 'idle' && speed > 0.1;
      if (moving) st.ph += adt * (speed / (mode === 'run' ? 1.4 : 0.7)) * Math.PI;
      const amp = moving ? (mode === 'run' ? 0.6 : 0.42) : 0;
      // topallama: sağ bacak sürünür (yarım genlik), sol tam adım
      const sL = Math.sin(st.ph), sR = Math.sin(st.ph + Math.PI);
      rotWorld(B.LeftUpLeg, lat, -sL * amp);
      rotWorld(B.RightUpLeg, lat, -sR * amp * 0.5);
      rotWorld(B.LeftLeg, lat, Math.max(0, Math.cos(st.ph)) * amp * 1.3);
      rotWorld(B.RightLeg, lat, Math.max(0, Math.cos(st.ph + Math.PI)) * amp * 0.4);
      // kambur, öne sarkık gövde; kollar sarkar ve ters sallanır
      for (const b of [B.Spine, B.Spine1, B.Spine2]) rotWorld(b, lat, 0.12 + (moving ? Math.sin(st.ph * 2) * 0.03 : 0));
      rotWorld(B.LeftArm, lat, sL * amp * 0.5);
      rotWorld(B.RightArm, lat, sR * amp * 0.6);
      if (B.Hips && moving) B.Hips.position.y -= Math.abs(Math.sin(st.ph)) * 3;
      // baş: yana yatık, ara ara sert seğirme
      st.tw += dt;
      if (st.tw > st.twNext) { st.tw = 0; st.twNext = 0.5 + rnd() * 2; st.hz = (rnd() - 0.5) * 1.4; st.hy = (rnd() - 0.5) * 1.0; }
      const k = Math.min(1, dt * 26);
      st.cz += (st.hz - st.cz) * k; st.cy += (st.hy - st.cy) * k;
      st.hz *= Math.pow(0.3, dt); st.hy *= Math.pow(0.3, dt);
      if (B.Head) { rotWorld(B.Head, fwdW, 0.35 + st.cz * 0.6); rotWorld(B.Head, up, st.cy); }
    },
  };
}
