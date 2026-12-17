// Inre linjer som i en animeteckning: ritar figurernas normaler och djup (lager 1) och drar en mörk linje där
// ytan viker sig eller där en del ligger framför en annan. Läggs direkt efter RenderPass.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export class LinjePass extends Pass {
  constructor(scene, cam, { farg = '#170f1e', styrka = 0.9, veck = 0.86 } = {}) {
    super();
    this.scene = scene; this.cam = cam;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.rt.depthTexture = new THREE.DepthTexture(1, 1);
    this.nmat = new THREE.MeshNormalMaterial();
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tCol: { value: null }, tNor: { value: null }, tDep: { value: null }, px: { value: new THREE.Vector2() }, cn: { value: 0.1 }, cf: { value: 100 },
        farg: { value: new THREE.Color(farg) }, styrka: { value: styrka }, veck: { value: veck } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tCol, tNor, tDep; uniform vec2 px; uniform float cn, cf, styrka, veck; uniform vec3 farg; varying vec2 vUv;
        float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * cn * cf) / (cf + cn - z * (cf - cn)); }
        void main(){
          vec4 c = texture2D(tCol, vUv);
          float d0 = texture2D(tDep, vUv).r;
          vec3 n = texture2D(tNor, vUv).rgb * 2.0 - 1.0; float d = lin(d0);
          float e = 0.0;
          vec2 o[4]; o[0] = vec2(px.x, 0.0); o[1] = vec2(-px.x, 0.0); o[2] = vec2(0.0, px.y); o[3] = vec2(0.0, -px.y);
          for (int i = 0; i < 4; i++) {
            float dd0 = texture2D(tDep, vUv + o[i]).r;
            if (d0 > 0.9999 && dd0 > 0.9999) continue;
            vec3 nn = texture2D(tNor, vUv + o[i]).rgb * 2.0 - 1.0; float dd = lin(dd0);
            if (d0 < 0.9999 && dd0 < 0.9999) e = max(e, 1.0 - smoothstep(veck - 0.12, veck, dot(n, nn)));
            e = max(e, smoothstep(0.015, 0.04, abs(dd - d) / min(d, dd)));
          }
          gl_FragColor = vec4(mix(c.rgb, farg, e * styrka), c.a);
        }`,
      depthTest: false, depthWrite: false }));
  }
  setSize(w, h) { this.rt.setSize(w, h); this.quad.material.uniforms.px.value.set(1 / w, 1 / h); }
  render(ren, writeBuffer, readBuffer) {
    const s = this.scene, bg = s.background, fog = s.fog, mask = this.cam.layers.mask;
    s.background = null; s.fog = null; s.overrideMaterial = this.nmat; this.cam.layers.set(1);
    const cc = ren.getClearColor(new THREE.Color()), ca = ren.getClearAlpha();
    ren.setClearColor(0x8080ff, 1); ren.setRenderTarget(this.rt); ren.clear(); ren.render(s, this.cam);
    s.background = bg; s.fog = fog; s.overrideMaterial = null; this.cam.layers.mask = mask; ren.setClearColor(cc, ca);
    const u = this.quad.material.uniforms;
    u.tCol.value = readBuffer.texture; u.tNor.value = this.rt.texture; u.tDep.value = this.rt.depthTexture; u.cn.value = this.cam.near; u.cf.value = this.cam.far;
    ren.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(ren);
  }
}
