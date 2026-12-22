// Inre linjer som i en animeteckning: ritar figurernas normaler och djup (lager 1) och drar en linje i ytans egen mörkare ton där
// ytan viker sig eller där en del ligger framför en annan. Läggs direkt efter RenderPass.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export class LinjePass extends Pass {
  constructor(scene, cam, { styrka = 0.92, veck = 0.80 } = {}) {
    super();
    this.scene = scene; this.cam = cam;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.rt.depthTexture = new THREE.DepthTexture(1, 1);
    this.nmat = new THREE.MeshNormalMaterial();
    this.dmat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); // löven (lager 2) skymmer linjerna men får inga egna
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tCol: { value: null }, tNor: { value: null }, tDep: { value: null }, px: { value: new THREE.Vector2() }, cn: { value: 0.1 }, cf: { value: 100 },
        styrka: { value: styrka }, veck: { value: veck } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tCol, tNor, tDep; uniform vec2 px; uniform float cn, cf, styrka, veck; varying vec2 vUv;
        float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * cn * cf) / (cf + cn - z * (cf - cn)); }
        void main(){
          vec4 c = texture2D(tCol, vUv);
          float d0 = texture2D(tDep, vUv).r;
          vec4 n4 = texture2D(tNor, vUv); if (n4.a < 0.5 && d0 < 0.9999) { gl_FragColor = c; return; } vec3 n = n4.rgb * 2.0 - 1.0; float d = lin(d0);
          float e = 0.0, nara = (1.0 - smoothstep(7.0, 20.0, d) * 0.72) * 0.85, bort = 1.0 - smoothstep(26.0, 60.0, d) * 0.85;
          vec2 o[4]; o[0] = vec2(px.x, 0.0); o[1] = vec2(-px.x, 0.0); o[2] = vec2(0.0, px.y); o[3] = vec2(0.0, -px.y);
          for (int i = 0; i < 4; i++) {
            float dd0 = texture2D(tDep, vUv + o[i]).r;
            if (d0 > 0.9999 && dd0 > 0.9999) continue;
            vec3 nn = texture2D(tNor, vUv + o[i]).rgb * 2.0 - 1.0; float dd = lin(dd0);
            if (d0 < 0.9999 && dd0 < 0.9999) e = max(e, (1.0 - smoothstep(veck - 0.16, veck, dot(n, nn))) * nara);
            e = max(e, smoothstep(0.015, 0.045, (dd - d) / d) * bort);
          }
          vec3 l = c.rgb * vec3(0.34, 0.25, 0.38) + vec3(0.012, 0.006, 0.022); gl_FragColor = vec4(mix(c.rgb, l, e * styrka), c.a); // linjen är ytans egen färg, mörkare
        }`,
      depthTest: false, depthWrite: false }));
  }
  setSize(w, h) { this.rt.setSize(w, h); this.quad.material.uniforms.px.value.set(1 / w, 1 / h); }
  render(ren, writeBuffer, readBuffer) {
    const s = this.scene, bg = s.background, fog = s.fog, mask = this.cam.layers.mask;
    s.background = null; s.fog = null; s.overrideMaterial = this.nmat; this.cam.layers.set(1);
    const cc = ren.getClearColor(new THREE.Color()), ca = ren.getClearAlpha();
    ren.setClearColor(0x8080ff, 0); ren.setRenderTarget(this.rt); ren.clear(); const ac = ren.autoClear, sm = ren.shadowMap.autoUpdate; ren.autoClear = false; ren.shadowMap.autoUpdate = false;
    this.cam.layers.set(2); s.overrideMaterial = this.dmat; ren.render(s, this.cam); this.cam.layers.set(1); s.overrideMaterial = this.nmat; ren.render(s, this.cam); ren.autoClear = ac; ren.shadowMap.autoUpdate = sm;
    s.background = bg; s.fog = fog; s.overrideMaterial = null; this.cam.layers.mask = mask; ren.setClearColor(cc, ca);
    const u = this.quad.material.uniforms;
    u.tCol.value = readBuffer.texture; u.tNor.value = this.rt.texture; u.tDep.value = this.rt.depthTexture; u.cn.value = this.cam.near; u.cf.value = this.cam.far;
    ren.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(ren);
  }
}
