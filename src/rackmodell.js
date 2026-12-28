// Racken byggs lager för lager: träfaner, svamp, gummi med knottor, kantband och ett format skaft
import { T, V } from './stage.js'; import { RACKS } from '../server/rack.js';
const P2 = (x, y) => new T.Vector2(x, y);
const LOOK = {
  klassikern: { form: 'rund', w: .0755, h: .079, a: 0xc4161c, b: 0x101012, ply: [0xd9b27c, 0xb98a52, 0xe3c391, 0xb98a52, 0xd9b27c], tape: 0x15171a, hand: ['#8a5a30', '#d9b98a', '#6b3f1f'], stripe: '#c9a36a', ring: 0xc9a45a, mark: '#f3d8a0' },
  kanten: { form: 'kant', w: .078, h: .081, a: 0x0a4fb5, b: 0x101012, ply: [0xe2c08a, 0x16181b, 0xd9b27c, 0xe9cf9f, 0xd9b27c, 0x16181b, 0xe2c08a], tape: 0xf2c200, hand: ['#0b4aa2', '#f6c90e', '#0b4aa2'], stripe: '#f6c90e', ring: 0xf2c200, mark: '#ffd83a' },
  kanonen: { form: 'rund', w: .0745, h: .0795, a: 0xe4470f, b: 0x0c0c0e, ply: [0x1b1d20, 0x0b0c0d, 0x2a2d31, 0x0b0c0d, 0x1b1d20], tape: 0xe4470f, hand: ['#16181b', '#2c3036', '#0e0f11'], stripe: '#ff6a1f', ring: 0xb9bec6, mark: '#ff9a5a', carbon: true },
  skruven: { form: 'rund', w: .076, h: .0785, a: 0x7a1fa8, b: 0x111013, ply: [0xe8d3ac, 0xc79a62, 0xe8d3ac, 0xc79a62, 0xe8d3ac], tape: 0x2a1038, hand: ['#3a1c4a', '#c8a27a', '#3a1c4a'], stripe: '#c65bff', ring: 0xa9a3b5, mark: '#e6b4ff', gloss: 1 },
  muren: { form: 'rund', w: .08, h: .0835, a: 0x0f7a3d, b: 0x121214, ply: [0xc79a62, 0xdcb986, 0xc79a62, 0xdcb986, 0xc79a62], tape: 0x20261f, hand: ['#5d3b20', '#c59660', '#5d3b20'], stripe: '#7ecb8d', ring: 0x8f8a7a, mark: '#bfe8c8' }
};
const rounded = (pts, r) => { const s = new T.Shape(), n = pts.length; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], q = r[i % r.length], u = a.clone().sub(b), v = c.clone().sub(b), p = b.clone().add(u.setLength(Math.min(q, u.length() / 2))), e = b.clone().add(v.setLength(Math.min(q, v.length() / 2))); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); s.quadraticCurveTo(b.x, b.y, e.x, e.y); } s.closePath(); return s; };
function outline(L, d = 0, cut = null) { // bladets kontur, d = hur mycket mindre. cut = gummits raka kant mot skaftet
  let p; if (L.form === 'kant') { const w = L.w - d, h = L.h - d; p = rounded([P2(-w * .52, h), P2(w * .52, h), P2(w, h * .42), P2(w * .97, -h * .3), P2(w * .5, -h * .92), P2(-w * .5, -h * .92), P2(-w * .97, -h * .3), P2(-w, h * .42)], [.014]).getSpacedPoints(130); }
  else p = Array.from({ length: 130 }, (_, i) => { const a = i / 130 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 2.18; return P2(Math.sign(c) * Math.pow(Math.abs(c), 2 / k) * (L.w - d), Math.sign(s) * Math.pow(Math.abs(s), 2 / k) * (L.h - d) * (s < 0 ? .97 : 1)); });
  if (cut != null) p = p.map(q => q.y < cut ? P2(q.x, cut) : q); return new T.Shape(p);
}
const cv = (w, h, fn, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
let rubN, wood; function shared() {
  rubN ??= cv(128, 128, (c, w, h) => { c.fillStyle = '#8080ff'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x * 16 + (y % 2) * 8, Y = y * 16 + 8, g = c.createRadialGradient(X - 2, Y - 2, 0, X, Y, 6); g.addColorStop(0, 'rgba(140,140,255,.55)'); g.addColorStop(1, 'rgba(118,118,250,0)'); c.fillStyle = g; c.fillRect(X - 8, Y - 8, 16, 16); } }, false);
  wood ??= new T.TextureLoader().load('assets/tra.webp', t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; });
}
function handle(L) { // skaftet vidgas mot änden och är ovalt, med tre träslag och en metallring
  const n = 40, rings = 34, len = .102, y0 = -.058, pos = [], uv = [], ix = [];
  for (let j = 0; j <= rings; j++) { const k = j / rings, y = y0 - len * k, up = Math.min(1, k / .1), flare = .0127 + .0042 * Math.pow(k, 2.2) + .0012 * Math.sin(k * 3.1), en = k > .95 ? Math.sqrt(Math.max(0, 1 - ((k - .95) / .055) ** 2)) : 1, w = flare * (.93 + .07 * en), d = (.0034 + (.0112 - .0034) * T.MathUtils.smoothstep(up, 0, 1)) * (1 + .1 * k) * (.9 + .1 * en); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.7; pos.push(Math.sign(c) * Math.pow(Math.abs(c), e) * w, y, Math.sign(s) * Math.pow(Math.abs(s), e) * d); uv.push(i / n * 2, k); } }
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const c0 = pos.length / 3; pos.push(0, y0 - len, 0); uv.push(.5, 1); for (let i = 0; i < n; i++) ix.push(rings * (n + 1) + i, rings * (n + 1) + i + 1, c0);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const handTex = L => cv(512, 512, (c, w, h) => { // u: ett halvt varv, v: längs skaftet
  c.fillStyle = L.hand[0]; c.fillRect(0, 0, w, h); c.fillStyle = L.hand[1]; c.fillRect(w * .28, 0, w * .44, h); c.fillStyle = L.hand[2]; c.fillRect(w * .4, 0, w * .2, h); c.fillStyle = L.stripe; for (const x of [.28, .4, .6, .72]) c.fillRect(w * x - 3, 0, 6, h);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,235,200'},${Math.random() * .09})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.5, 40 + Math.random() * 200); }
  c.save(); c.translate(w / 2, h * .5); c.rotate(-Math.PI / 2); c.fillStyle = L.mark; c.font = '800 62px Bricolage'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L.name.toUpperCase(), 0, 2, 330); c.restore();
});
const cache = {};
export function rackModel(id) { // origo mitt i bladet. +y uppåt bort från skaftet, +z = forehandsidan
  if (!cache[id]) {
    shared(); const L = { ...LOOK[id], name: RACKS[id].name }, g = new T.Group(), add = (geo, m, z = 0) => { const o = new T.Mesh(geo, m); o.position.z = z; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    const plyH = .0064 / L.ply.length; L.ply.forEach((c, i) => { const f = new T.MeshStandardMaterial({ color: c, roughness: L.carbon ? .3 : .55, map: L.carbon || c < 0x303030 ? null : wood }); const geo = new T.ExtrudeGeometry(outline(L, i % 2 ? .00025 : 0), { depth: plyH, bevelEnabled: false, curveSegments: 1 }); const u = geo.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 4, u.getY(k) * 2); add(geo, f, -.0032 + i * plyH); });
    const neck = rounded([P2(-.03, -.052), P2(.03, -.052), P2(.0128, -.088), P2(-.0128, -.088)], [.004]); add(new T.ExtrudeGeometry(neck, { depth: .0066, bevelEnabled: false }), new T.MeshStandardMaterial({ color: L.ply[0], roughness: .5, map: L.carbon ? null : wood }), -.0033);
    for (const s of [1, -1]) { const cut = -.0555, sp = new T.ExtrudeGeometry(outline(L, .0006, cut), { depth: .0019, bevelEnabled: false }), ru = new T.ExtrudeGeometry(outline(L, .0008, cut), { depth: .0013, bevelEnabled: true, bevelThickness: .00035, bevelSize: .00035, bevelSegments: 3 }); const u = ru.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 55, u.getY(k) * 55);
      add(sp, new T.MeshStandardMaterial({ color: s > 0 ? 0xf0b23c : 0xe98a3a, roughness: .95 }), s > 0 ? .0032 : -.0051); add(ru, new T.MeshPhysicalMaterial({ color: s > 0 ? L.a : L.b, roughness: L.gloss ? .3 : .42, clearcoat: L.gloss ? .55 : .22, clearcoatRoughness: .3, normalMap: rubN, normalScale: new T.Vector2(.45, .45), sheen: .2 }), s > 0 ? .0051 : -.0067);
      const mark = cv(256, 48, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = L.mark; c.font = '750 30px Bricolage'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L.name.toUpperCase() + '  ·  ' + (s > 0 ? 'FART ' + Math.round(RACKS[id].speed * 80) : 'SKRUV ' + Math.round(RACKS[id].spin * 72)), w / 2, h / 2, 240); }); const m = add(new T.PlaneGeometry(.05, .0094), new T.MeshStandardMaterial({ map: mark, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }), s * .0071); m.position.y = -.0495; if (s < 0) m.rotation.y = Math.PI; m.castShadow = false; }
    { // kantbandet går runt bladet men lämnar plats för skaftet
      const o = outline(L, -.0002).getPoints().filter(p => p.y > -.057), i0 = o.findIndex((p, i) => p.distanceTo(o[(i + o.length - 1) % o.length]) > .02), q = [...o.slice(Math.max(0, i0)), ...o.slice(0, Math.max(0, i0))], ps = [], ix = []; q.forEach((p, i) => { ps.push(p.x, p.y, -.0056, p.x * 1.002, p.y * 1.002, 0, p.x, p.y, .0056); if (i) { const a = i * 3; for (const k of [0, 1]) ix.push(a - 3 + k, a + k, a - 2 + k, a - 2 + k, a + k, a + 1 + k); } }); const t = new T.BufferGeometry(); t.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); t.setIndex(ix); t.computeVertexNormals(); add(t, new T.MeshStandardMaterial({ color: L.tape, roughness: .6, side: T.DoubleSide })); }
    add(handle(L), new T.MeshPhysicalMaterial({ map: handTex(L), roughness: .42, clearcoat: .4, clearcoatRoughness: .35, side: T.DoubleSide }));
    const met = new T.MeshStandardMaterial({ color: L.ring, metalness: 1, roughness: .28 }); for (const s of [1, -1]) { const d = add(new T.CylinderGeometry(.0068, .0068, .0012, 32).rotateX(Math.PI / 2), met, s * .0119); d.position.y = -.146; const e = add(new T.CylinderGeometry(.0052, .0052, .0014, 32).rotateX(Math.PI / 2), new T.MeshPhysicalMaterial({ color: L.a, roughness: .2, clearcoat: 1 }), s * .0120); e.position.y = -.146; }
    cache[id] = g;
  } return cache[id].clone();
}
