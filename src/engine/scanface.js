// ============================================================================
// src/engine/scanface.js — Gerçek taranmış insan kafasından jumpscare yüzü
// Claude Duet (22.12). Yunus: "çizim gibi duruyor, yapmacık" → çizilmiş yüz yerine Goji'nin indirdiği
// fotogrametri kafa taramaları (CC BY 4.0, atıflar assets/models/jumpscare/LISANS.md) kodla bozulur:
//   • çene insanın açamayacağı kadar aşağı sarkar, dudak çizgisi yırtılır gibi gerilir, içi zifiri karanlık
//   • gözler kapkara ve ıslak (ya da sütbeyazı, iğne ucu göz bebekli), göz çevresi çökük ve morarmış
//   • deri ölü: soğuk gri-yeşil, lekeli, şakaklarda ve göz çevresinde koyu damarlar, gözden süzülen kara izler
//   • boyun ve omuzlar karanlığa karışır (taramanın kenarları görünmesin)
// Kafa normal sahne ışığıyla aydınlanır: ışık kurgusu (alttan soğuk ışık, sönük fener) jumpscare.js'te.
// ============================================================================
import * as THREE from 'three';
import * as SkeletonUtils from '../../vendor/three-addons/utils/SkeletonUtils.js';

// Nesne uzayında ölçülmüş yüz noktaları (önden ortografik çekimle, 1 cm ızgara üzerinde)
export const SCAN_HEADS = {
  erkek: {
    file: 'jumpscare/erkek-kafa-1-2k.glb',
    eyeL: [-0.0375, 0.0945, 0.069], eyeR: [0.025, 0.097, 0.071], eyeRad: 0.0125,
    mouth: [-0.005, 0.036, 0.098], mouthHalf: 0.026, chinY: -0.012,
    eyeMat: 'skin_low_0', browMat: 'Eyebrow_board', shirtMat: 'shirt_low',
  },
  kadin: {
    file: 'jumpscare/kadin-kafa-1-2k.glb',
    eyeL: [-0.029, 0.084, 0.088], eyeR: [0.029, 0.084, 0.088], eyeRad: 0.0115,
    mouth: [0.0, 0.030, 0.106], mouthHalf: 0.021, chinY: 0.002,
  },
  // tam boy model: yalnız yüzü kullanılır, çenenin altı (gövde dahil) karanlıkta kalır
  selena: {
    file: 'jumpscare/selena-jumpscare-2k.glb',
    eyeL: [-0.1025, 1.6085, 0.018], eyeR: [-0.035, 1.61, 0.009], eyeRad: 0.012,
    mouth: [-0.066, 1.545, 0.027], mouthHalf: 0.03, chinY: 1.497, yaw: -0.133, tone: 0.62, full: true,
  },
};

// Bozma biçimleri: hangi kafa, göz türü, çenenin ne kadar sarkacağı, yana kayma, baş eğimi
export const SCAN_VARIANTS = [
  { head: 'erkek', eyes: 'black', drop: 0.105, widen: 0.55, skew: 0.0, tilt: 0.10 },
  { head: 'kadin', eyes: 'black', drop: 0.095, widen: 0.70, skew: 0.35, tilt: -0.28 },
  { head: 'erkek', eyes: 'milky', drop: 0.085, widen: 0.35, skew: -0.55, tilt: 0.32 },
  { head: 'kadin', eyes: 'milky', drop: 0.115, widen: 0.45, skew: 0.0, tilt: 0.05 },
  { head: 'selena', eyes: 'black', drop: 0.11, widen: 0.5, skew: 0.25, tilt: -0.18 },
  { head: 'selena', eyes: 'milky', drop: 0.095, widen: 0.4, skew: -0.3, tilt: 0.2 },
];

const NOISE = /* glsl */`
float sfHash(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sfNoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sfHash(i), sfHash(i + vec3(1,0,0)), f.x), mix(sfHash(i + vec3(0,1,0)), sfHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(sfHash(i + vec3(0,0,1)), sfHash(i + vec3(1,0,1)), f.x), mix(sfHash(i + vec3(0,1,1)), sfHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;

function sharedUniforms(cfg) {
  return {
    uOpen: { value: 0 }, uTime: { value: 0 },
    uDrop: { value: 0.1 }, uWiden: { value: 0.5 }, uSkew: { value: 0 },
    uMouth: { value: new THREE.Vector3(...cfg.mouth) },
    uMouthHalf: { value: cfg.mouthHalf }, uChinY: { value: cfg.chinY },
    uEyeL: { value: new THREE.Vector3(...cfg.eyeL) }, uEyeR: { value: new THREE.Vector3(...cfg.eyeR) },
    uEyeRad: { value: cfg.eyeRad },
    uEyeMode: { value: 1 },     // 1 kara göz, 2 sütbeyazı göz
    uTexEyes: { value: cfg.eyeMat ? 0 : 1 }, // gözler dokuda mı (ayrı göz küresi yoksa)
    uFlutter: { value: 0 },
    uFull: { value: cfg.full ? 1 : 0 }, // tam boy görünen model (Selena)
    uTone: { value: cfg.tone ?? 1 }, // dokusu açık modeller biraz koyulaşsın
    uBodyFade: { value: 0 }, // 1: köprücük kemiğinin altı karanlığa gömülür (yakın kadrajlar)
  };
}

// Çene sarkması: dudak çizgisinin altı aşağı iner; geçiş dudak çizgisinde dar olduğu için oradaki üçgenler
// gerilir ve parça shader'ı orayı ağız boşluğu olarak karartır.
const VERT_HEAD = /* glsl */`
uniform float uOpen, uTime, uDrop, uWiden, uSkew, uMouthHalf, uChinY, uFlutter, uEyeRad, uFull;
uniform vec3 uMouth, uEyeL, uEyeR;
varying vec3 vSfObj; varying float vSfLip; varying float vSfCore;
${NOISE}
`;
const VERT_BODY = /* glsl */`
vSfObj = position;
{
  float yRel = position.y - uMouth.y;
  float ax = abs(position.x - uMouth.x + uSkew * yRel * 0.6);
  float core = 1.0 - smoothstep(uMouthHalf * 1.25, uMouthHalf * 3.4, ax);
  core *= smoothstep(uMouth.z - 0.085, uMouth.z - 0.03, position.z);
  float lip = smoothstep(0.0035, -0.0035, yRel);            // dudak çizgisinin altı: 1
  float neck = 1.0 - mix(0.8, 1.0, uFull) * smoothstep(uChinY - 0.015, uChinY - 0.10, position.y); // boyun gerilsin, kopmasın; tam boyda gövde yerinde kalır
  float jw = lip * core * neck;
  vSfLip = lip; vSfCore = core;
  float o = uOpen;
  transformed.y -= jw * o * uDrop;
  transformed.z += jw * o * uDrop * 0.18;                    // çene öne ve aşağı
  transformed.x += (position.x - uMouth.x) * jw * o * uWiden;// ağız yanlara yırtılır
  transformed.x += uSkew * jw * o * 0.035;                   // çene yana kayar (kırık gibi)
  // göz çukurları içeri çöker
  float de = min(length(position.xy - uEyeL.xy), length(position.xy - uEyeR.xy));
  transformed.z -= smoothstep(uEyeRad * 2.6, uEyeRad * 0.9, de) * 0.004 * (0.4 + 0.6 * o);
  // deri altında kıpırdanma
  float fl = sfNoise(position * 70.0 + vec3(0.0, uTime * 9.0, uTime * 5.0)) - 0.5;
  transformed += normal * fl * 0.0022 * uFlutter;
}
`;

const FRAG_HEAD = /* glsl */`
uniform float uOpen, uTime, uMouthHalf, uChinY, uEyeRad, uEyeMode, uTexEyes, uTone, uFull, uBodyFade;
uniform vec3 uMouth, uEyeL, uEyeR;
varying vec3 vSfObj; varying float vSfLip; varying float vSfCore;
${NOISE}
`;
const FRAG_BODY = /* glsl */`
{
  vec3 P = vSfObj;
  vec3 c = diffuseColor.rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  // ölü deri: rengi çekilmiş, soğuk, hafif yeşilimsi gri
  vec3 dead = mix(vec3(lum), c, 0.4) * vec3(0.74, 0.79, 0.74) * uTone;
  float blot = sfNoise(P * 55.0) * 0.6 + sfNoise(P * 170.0) * 0.4;
  dead *= mix(0.72, 1.06, blot);
  // morarmış lekeler (çene altı, burun kenarı)
  float livor = smoothstep(0.55, 0.85, sfNoise(P * 24.0 + 3.1));
  dead = mix(dead, dead * vec3(0.62, 0.48, 0.6), livor * 0.55);
  // damarlar: kırışık çizgili gürültü, göz çevresi ve şakaklarda güçlü
  float de = min(length((P.xy - uEyeL.xy) * vec2(1.0, 1.35)), length((P.xy - uEyeR.xy) * vec2(1.0, 1.35)));
  float vn = 1.0 - abs(sfNoise(P * 95.0) * 2.0 - 1.0);
  float vn2 = 1.0 - abs(sfNoise(P * 41.0 + 7.0) * 2.0 - 1.0);
  float veins = pow(vn, 22.0) * 0.7 + pow(vn2, 26.0);
  float vmask = smoothstep(0.06, 0.012, de) * 0.9 + smoothstep(0.06, 0.12, abs(P.x)) * 0.5 + 0.08;
  dead = mix(dead, dead * vec3(0.42, 0.36, 0.55), clamp(veins * vmask, 0.0, 0.6));
  // çökük, morarmış göz çevresi
  float ring = smoothstep(uEyeRad * 2.7, uEyeRad * 1.05, de);
  dead *= 1.0 - ring * 0.7;
  dead = mix(dead, dead * vec3(0.7, 0.55, 0.75), ring * 0.5);
  // gözler dokudaysa: kapkara ya da sütbeyazı
  if (uTexEyes > 0.5) {
    float eye = smoothstep(uEyeRad * 1.08, uEyeRad * 0.78, de) * smoothstep(uEyeL.z - 0.05, uEyeL.z - 0.02, P.z);
    vec3 eyeC = vec3(0.004, 0.003, 0.003);
    if (uEyeMode > 1.5) {
      float pupil = smoothstep(uEyeRad * 0.2, uEyeRad * 0.1, de);
      eyeC = mix(vec3(0.36, 0.37, 0.34) * (0.85 + 0.3 * sfNoise(P * 300.0)), vec3(0.015), pupil);
    }
    dead = mix(dead, eyeC, eye);
  }
  // gözlerden süzülen kara izler
  for (int i = 0; i < 2; i++) {
    vec3 e = i == 0 ? uEyeL : uEyeR;
    float dy = e.y - P.y - uEyeRad * 0.5;
    float wob = sin(P.y * 210.0 + float(i) * 2.0) * 0.0016 + sin(P.y * 77.0 + float(i)) * 0.0025;
    float tx = abs(P.x - e.x - wob - float(i * 2 - 1) * 0.002);
    float len = 0.05 + 0.03 * float(i);
    float tear = smoothstep(0.0019, 0.0005, tx) * step(0.0, dy) * smoothstep(len, len * 0.3, dy) * smoothstep(uEyeL.z - 0.05, uEyeL.z - 0.02, P.z);
    dead = mix(dead, vec3(0.01, 0.004, 0.004), tear * 0.92);
  }
  // tam boy: gövdede de ölüm izleri — morluklar, tırnak yarıkları, ağızdan göğse süzülen kan
  if (uFull > 0.5 && P.y < uChinY + 0.01) {
    float bruise = smoothstep(0.42, 0.78, sfNoise(P * 13.0 + 11.0)) + smoothstep(0.55, 0.85, sfNoise(P * 31.0 + 5.0)) * 0.6;
    dead = mix(dead, dead * vec3(0.42, 0.33, 0.46), clamp(bruise, 0.0, 1.0) * 0.75);
    float bv = pow(1.0 - abs(sfNoise(P * 52.0 + 9.0) * 2.0 - 1.0), 16.0);
    dead = mix(dead, dead * vec3(0.3, 0.28, 0.42), bv * 0.75); // gövdede koyu damar ağı
    dead *= 0.82;
    float slash = pow(1.0 - abs(sfNoise(P * vec3(9.0, 46.0, 9.0) + 4.0) * 2.0 - 1.0), 40.0);
    slash *= smoothstep(0.55, 0.75, sfNoise(P * 6.0 + 2.0));
    dead = mix(dead, vec3(0.06, 0.004, 0.004), clamp(slash * 1.3, 0.0, 0.9));
    float bw = sin(P.y * 95.0) * 0.004 + sin(P.y * 31.0) * 0.006;
    float bx = abs(P.x - uMouth.x - bw);
    float blood = smoothstep(0.011, 0.004, bx) * smoothstep(1.22, 1.36, P.y) * smoothstep(0.0, 0.25, uOpen);
    float bx2 = abs(P.x - uMouth.x - 0.018 - bw * 1.3);
    blood = max(blood, smoothstep(0.006, 0.002, bx2) * smoothstep(1.3, 1.42, P.y) * smoothstep(0.0, 0.25, uOpen));
    dead = mix(dead, vec3(0.07, 0.005, 0.004), blood * 0.92);
    sfWet = max(sfWet, blood);
  }
  // ağız boşluğu: dudak çizgisinde gerilen üçgenlerin ortası karanlık, kenarı koyu kırmızı ve ıslak
  float mcore = 1.0 - smoothstep(uMouthHalf * 1.05, uMouthHalf * 1.7, abs(P.x - uMouth.x));
  float gape = 4.0 * vSfLip * (1.0 - vSfLip) * vSfCore * mcore * smoothstep(0.02, 0.35, uOpen);
  float hole = smoothstep(0.25, 0.85, gape);
  dead = mix(dead, mix(vec3(0.09, 0.012, 0.01), vec3(0.006, 0.0, 0.0), smoothstep(0.6, 1.0, gape)), hole);
  // boyun ve omuzlar karanlığa karışsın
  diffuseColor.rgb = dead;
  sfWet = max(sfWet, hole);
  // ağzın içi ve boyun/omuzlar ışığı da yutsun (yansıma dahil): zifiri karanlık
  sfDark = max(hole * 0.97, 1.0 - smoothstep(uChinY - 0.075, uChinY - 0.012, P.y));
  sfDark = max(sfDark, smoothstep(0.12, 0.2, abs(P.x - uMouth.x)) * 0.96); // yanlar (kol, el) da karanlıkta
  if (uFull > 0.5) sfDark = max(hole * 0.97, 1.0 - smoothstep(0.86, 1.08, P.y)); // tam boy: yalnız bacaklar karanlığa karışır
  if (uBodyFade > 0.0) sfDark = max(sfDark, uBodyFade * (1.0 - smoothstep(uChinY - 0.17, uChinY - 0.05, P.y)));
}
`;

function skinShader(mat, U) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    sh.fragmentShader = FRAG_HEAD + 'float sfWet = 0.0; float sfDark = 0.0;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + FRAG_BODY)
      .replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 - sfDark;\n#include <opaque_fragment>')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(max(0.45, roughnessFactor * 0.85), 0.2, sfWet);');
  };
  mat.customProgramCacheKey = () => 'ward9-scanface-skin';
}

// ayrı göz küreleri (erkek taraması): kapkara ıslak ya da sütbeyazı
function eyeShader(mat, U) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float uEyeMode;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          vec3 milky = mix(vec3(0.36, 0.37, 0.34), vec3(0.2, 0.21, 0.2), smoothstep(0.3, 0.06, l)); // sönük, hayalet gibi iris
          diffuseColor.rgb = uEyeMode > 1.5 ? milky : vec3(0.003, 0.002, 0.002); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = uEyeMode > 1.5 ? 0.55 : 0.06;');
  };
  mat.customProgramCacheKey = () => 'ward9-scanface-eye';
}

/** GLTF'ten bozulabilir kafa kurar. Dönen nesnenin `group`u yüz merkezinde (gözlerle ağız arası, önde). */
export function buildScanHead(gltf, key) {
  const cfg = SCAN_HEADS[key];
  const root = SkeletonUtils.clone(gltf.scene);
  const U = sharedUniforms(cfg);
  const mats = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false;
    const src = o.material;
    const m = src.clone();
    m.envMapIntensity = 0.15;
    const name = src.name || '';
    if (cfg.eyeMat && name === cfg.eyeMat) eyeShader(m, U);
    else if (cfg.browMat && name === cfg.browMat) { m.color.multiplyScalar(0.25); m.depthWrite = false; }
    else if (cfg.shirtMat && name === cfg.shirtMat) { o.visible = false; } // tişört karanlıkta kalır, hiç çizilmez
    else { skinShader(m, U); m.metalness = 0; }
    o.material = m; mats.push(m);
  });
  // yüz merkezini grubun merkezine al
  const cx = (cfg.eyeL[0] + cfg.eyeR[0]) / 2, cy = (cfg.eyeL[1] + cfg.mouth[1]) / 2, cz = cfg.mouth[2];
  root.position.set(-cx, -cy, -cz);
  const group = new THREE.Group();
  const turn = new THREE.Group(); turn.rotation.y = cfg.yaw || 0; // yüzü tam kameraya çevir
  turn.add(root); group.add(turn);
  group.visible = false;
  return { group, root, U, cfg, key, mats };
}

/** Biçimi kafaya uygular (göz türü, çene, yana kayma). */
export function applyScanVariant(head, variant) {
  const U = head.U;
  U.uEyeMode.value = variant.eyes === 'milky' ? 2 : 1;
  U.uDrop.value = variant.drop; U.uWiden.value = variant.widen; U.uSkew.value = variant.skew;
}
