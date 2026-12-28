import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { buildWorld } from './world.js'; import { Person, buildClips } from './person.js';
const clamp = T.MathUtils.clamp, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z); export { T, V, clamp };
// Arenan, figurerna och ritandet. Själva spelet ligger i scene.js
export class Stage {
  constructor(canvas, on) {
    this.on = on; const mobile = matchMedia('(pointer:coarse)').matches; this.hi = !mobile;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; this.maxPR = Math.min(devicePixelRatio, mobile ? 1.6 : 2); r.setPixelRatio(this.maxPR);
    this.scene = new T.Scene(); this.scene.background = new T.Color(0x05070b); this.cam = new T.PerspectiveCamera(50, 1, .03, 90); this.scene.add(this.cam);
    this.people = new Map(); this.src = {}; this.tw = []; this.inset = { r: 0, b: 0, t: 0 }; this.t = 0; this.mode = 'menu'; this.fps = []; this.input(canvas); addEventListener('resize', () => this.resize()); this.resize();
  }
  async load(progress) {
    const man = new T.LoadingManager(); man.onProgress = (_, a, b) => progress?.(a / b); this.gl = new GLTFLoader(man).setMeshoptDecoder(MeshoptDecoder);
    const [anim] = await Promise.all([fetch('assets/anim.json').then(r => r.json()), document.fonts.load('700 40px Bricolage')]);
    buildClips(anim); const lm = T.DefaultLoadingManager; lm.onProgress = (_, a, b) => progress?.(.3 + .7 * a / b); const done = new Promise(ok => { lm.onLoad = ok; }); this.w = await buildWorld(this.scene, this.r); await this.props(); await Promise.race([done, new Promise(ok => setTimeout(ok, 9000))]);
  }
  model(ch) {
    return this.src[ch] ??= this.gl.loadAsync(`assets/${ch}.glb`).then(g => {
      const hair = []; g.scene.traverse(o => {
        if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; const m = o.material; m.envMapIntensity = 1; for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = this.hi ? 8 : 4;
        if (m.name === 'opacity') { m.transparent = false; m.alphaTest = .5; m.side = T.DoubleSide; m.roughness = .62; hair.push(o); }
        if (m.name === 'head') { m.normalScale.setScalar(1.1); // huden släpper igenom lite varmt ljus
          m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
            { float e = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5); float lum = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(.4)); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.05, .02, .012) * (1. + 1.6 * e) + diffuseColor.rgb * vec3(.20, .06, .03) * lum * (1. - lum) * .6; }`); }; }
        if (m.name === 'body') m.normalScale.setScalar(1.15);
      });
      // håret ritas två gånger: en tät kärna och mjuka toppar ovanpå
      for (const o of hair) { const f = o.clone(); f.material = o.material.clone(); Object.assign(f.material, { name: 'opacity', transparent: true, depthWrite: false, alphaTest: .03 }); f.castShadow = false; f.renderOrder = 1; if (o.isSkinnedMesh) f.bind(o.skeleton, o.bindMatrix); o.parent.add(f); } return g.scene;
    });
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.portrait = w < h; this.cam.updateProjectionMatrix(); this.snap = true; }
  tween(dur, fn, done, delay = 0) { this.tw.push({ t: -delay, d: dur, fn, done }); }
  wait(sec, fn) { this.tween(.001, () => { }, fn, sec); }
  tick(dt) { for (const w of [...this.tw]) { w.t += dt; if (w.t < 0) continue; const k = Math.min(1, w.t / w.d); w.fn(k); if (k >= 1) { this.tw.splice(this.tw.indexOf(w), 1); w.done?.(); } } }
  drop(k) { const e = this.people.get(k); if (!e) return; if (e.p) this.scene.remove(e.p.root); this.people.delete(k); }
  // bilden centreras i den yta som panelerna lämnar fri
  offset(k) { const o = this.off ??= { r: 0, b: 0, t: 0 }, m = this.mode === 'menu', q = this.snap ? 1 : k; for (const n of ['r', 'b', 't']) o[n] += ((m ? 0 : this.inset[n]) - o[n]) * q; const w = innerWidth, h = innerHeight; if (o.r + o.b + o.t < .5) this.cam.clearViewOffset(); else this.cam.setViewOffset(w, h, o.r / 2, (o.b - o.t) / 2, w, h); }
  quality(dt) { this.fps.push(dt); if (this.fps.length < 50) return; const a = this.fps.sort((x, y) => x - y)[25]; this.fps = []; const p = this.r.getPixelRatio(); if (a > 1 / 28 && p > .8) { this.r.setPixelRatio(Math.max(.8, p * .82)); this.resize();  } else if (a < 1 / 57 && p < this.maxPR && (this.ups = (this.ups ?? 0) + 1) < 3) this.r.setPixelRatio(Math.min(this.maxPR, p * 1.1)), this.resize(); }
}
