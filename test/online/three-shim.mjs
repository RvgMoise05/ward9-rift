// Testte WebGL yok: gerçek three.js'i kullan, yalnızca çizimi boş geç.
export * from '../../vendor/three.module.min.js';
export class WebGLRenderer {
  constructor(o) { this.domElement = o && o.canvas; this.shadowMap = {}; this.info = { render: {} }; }
  setPixelRatio() {} setSize() {} render() {} dispose() {} compile() {} setClearColor() {} getContext() { return {}; }
}
