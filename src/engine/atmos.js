// ============================================================================
// src/engine/atmos.js — Havada süzülen toz (Claude Duet, 22.12)
// Oyuncunun çevresinde binlerce küçük toz zerresi süzülür; yalnızca fenerin
// ışık konisine girenler parlar. Birinci şahıs bakışta fener ışığını "havada"
// görünür kılar (hacimli ışık hissi). Yüksek ve Çok yüksek kalitede açıktır.
// ============================================================================
import * as THREE from 'three';

const BOX = 9; // zerrelerin dolaştığı kutunun yarı genişliği (m)

export class DustMotes {
  constructor(scene, count = 1400) {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() * 2 - 1) * BOX;
      pos[i * 3 + 1] = Math.random() * 3.2;
      pos[i * 3 + 2] = (Math.random() * 2 - 1) * BOX;
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.uniforms = {
      uTime: { value: 0 },
      uCenter: { value: new THREE.Vector3() },
      uLightPos: { value: new THREE.Vector3() },
      uLightDir: { value: new THREE.Vector3(0, 0, -1) },
      uCos: { value: Math.cos(0.48) },
      uIntensity: { value: 0 },
      uColor: { value: new THREE.Color(0xfff1d6) },
      uPx: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        uniform float uTime, uCos, uIntensity, uPx;
        uniform vec3 uCenter, uLightPos, uLightDir;
        attribute float aSeed;
        varying float vA;
        void main() {
          vec3 p = position;
          // yavaş süzülme ve dönme
          p.x += sin(uTime * (0.07 + aSeed * 0.05) + aSeed * 40.0) * 0.6;
          p.y += sin(uTime * (0.05 + aSeed * 0.04) + aSeed * 17.0) * 0.35 - uTime * 0.012 * (0.3 + aSeed);
          p.z += cos(uTime * (0.06 + aSeed * 0.05) + aSeed * 29.0) * 0.6;
          // oyuncunun etrafındaki kutuya sar (sonsuz toz)
          vec3 rel = p - uCenter;
          rel.xz = mod(rel.xz + ${BOX.toFixed(1)}, ${(BOX * 2).toFixed(1)}) - ${BOX.toFixed(1)};
          rel.y = mod(p.y, 3.2) - uCenter.y + 0.05;
          vec3 wp = uCenter + rel;
          vec3 L = wp - uLightPos;
          float d = length(L);
          float cone = smoothstep(uCos, mix(uCos, 1.0, 0.45), dot(L / max(d, 1e-3), uLightDir));
          float fall = 1.0 / (1.0 + d * d * 0.09);
          float twinkle = 0.55 + 0.45 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 60.0);
          vA = cone * fall * twinkle * uIntensity * smoothstep(0.6, 1.6, d) * 0.55;
          vec4 mv = viewMatrix * vec4(wp, 1.0);
          gl_PointSize = uPx * (0.8 + aSeed * 1.4) * (3.0 / max(-mv.z, 0.6));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */`
        uniform vec3 uColor;
        varying float vA;
        void main() {
          vec2 q = gl_PointCoord - 0.5;
          float a = smoothstep(0.5, 0.0, length(q)) * vA;
          if (a < 0.003) discard;
          gl_FragColor = vec4(uColor * a, a);
        }
      `,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.points.visible = false;
    scene.add(this.points);
    this._v = new THREE.Vector3();
  }

  set enabled(v) { this.points.visible = !!v; }
  get enabled() { return this.points.visible; }

  /** flashlight: THREE.SpotLight (kameraya bağlı); density: bölümün tozluluğu (0..1.5) */
  update(elapsed, camera, flashlight, pixelRatio, density = 1) {
    if (!this.points.visible) return;
    const u = this.uniforms;
    u.uTime.value = elapsed;
    u.uCenter.value.copy(camera.position);
    flashlight.getWorldPosition(u.uLightPos.value);
    flashlight.target.getWorldPosition(this._v);
    u.uLightDir.value.copy(this._v).sub(u.uLightPos.value).normalize();
    u.uCos.value = Math.cos(flashlight.angle);
    u.uIntensity.value = Math.min(1.4, flashlight.intensity / 38) * 0.75 * density;
    u.uPx.value = pixelRatio;
  }
}
