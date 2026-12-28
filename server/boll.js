// Bollens fysik, slagen och domslutet. Samma kod körs på servern och i webbläsaren.
// Meter och sekunder. Sida 0 står vid +z, sida 1 vid -z. Slagen räknas alltid ut som om man stod vid +z.
export const TOP = .76, HL = 1.37, HW = .7625, NET = .1525, RB = .02, PLANE = HL + .13, DT = 1 / 240;
export const TOSS = { y: 1.02, v: 3, t: .6 }; export const tossY = t => TOSS.y + TOSS.v * t - 4.905 * t * t;
const DRAG = .131, MAG = .0058, E = .89, MU = .25, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), Y0 = TOP + RB, NT = TOP + NET;
// Ett steg. Lämnar vad bollen slog i: 'bord', 'golv', 'nat', 'kant' (nätkanten) eller null
export function step(b, h = DT) {
  const s = Math.hypot(b.vx, b.vy, b.vz), d = DRAG * s, ax = -d * b.vx + MAG * (b.wy * b.vz - b.wz * b.vy), ay = -9.81 - d * b.vy + MAG * (b.wz * b.vx - b.wx * b.vz), az = -d * b.vz + MAG * (b.wx * b.vy - b.wy * b.vx), z0 = b.z, y0 = b.y;
  b.vx += ax * h; b.vy += ay * h; b.vz += az * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
  if (z0 * b.z <= 0 && z0 !== b.z && z0 !== 0 && Math.abs(b.x) < HW + .15 && b.y > TOP - .02 && b.y < NT + RB) {
    if (b.y > NT - .002) { b.vz *= .62; b.vx *= .8; b.vy = Math.abs(b.vy) * .3 + .55; b.y = NT + RB + .001; b.wx *= .5; return 'kant'; }
    b.z = Math.sign(z0) * .012; b.vz *= -.09; b.vx *= .25; b.vy *= .3; b.wx *= .2; return 'nat';
  }
  if (b.y < Y0 && y0 >= Y0 - .004 && b.vy < 0 && Math.abs(b.x) < HW + .012 && Math.abs(b.z) < HL + .012) { bounce(b, E); b.y = Y0; return 'bord'; }
  if (b.y < RB && b.vy < 0) { bounce(b, .72); b.y = RB; return 'golv'; }
  return null;
}
function bounce(b, e) { // friktionen vill få bollen att rulla: skruven blir fart och farten blir skruv
  const ux = b.vx + b.wz * RB, uz = b.vz - b.wx * RB, u = Math.hypot(ux, uz), jn = (1 + e) * -b.vy, j = Math.min(MU * jn, .4 * u), k = u > 1e-6 ? j / u : 0;
  b.vy *= -e; b.vx -= k * ux; b.vz -= k * uz; b.wx += k * uz * 1.5 / RB; b.wz -= k * ux * 1.5 / RB; b.wy *= .9;
}
export const ball = (p, v, w) => ({ x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], wx: w[0], wy: w[1], wz: w[2] });
export const turn = a => [-a[0], a[1], -a[2]]; // ett halvt varv runt bordet: för plats, fart och skruv
// Hela bollbanan med allt den slår i
export function run(p, v, w, max = 3.2) {
  const b = ball(p, v, w), pts = [b.x, b.y, b.z], hits = []; let n = 0, floor = 0;
  for (let t = DT; t < max && floor < 4; t += DT) { const h = step(b); pts.push(b.x, b.y, b.z); if (h) { hits.push({ t, k: h, x: b.x, z: b.z, v: Math.abs(b.vy) }); if (h === 'golv') floor++; } n++; }
  return { pts, hits, n, w, T: n * DT };
}
export function at(r, t, o = {}) { const f = clamp(t / DT, 0, r.n), i = Math.min(r.n - 1, Math.floor(f)), k = f - i, a = i * 3, P = r.pts; o.x = P[a] + (P[a + 3] - P[a]) * k; o.y = P[a + 1] + (P[a + 4] - P[a + 1]) * k; o.z = P[a + 2] + (P[a + 5] - P[a + 2]) * k; return o; }
export function stateAt(p, v, w, t) { const b = ball(p, v, w); for (let s = DT; s <= t + 1e-9; s += DT) step(b); return b; }
// Domslut: good = bollen är i spel. t = när det avgörs, tc/pc = var mottagaren träffar, end = när det är för sent
export function judge(r, side, serve) {
  const d = side ? -1 : 1, H = r.hits.filter(h => h.k !== 'kant'), net = r.hits.find(h => h.k === 'kant'); let i = 0; const bad = (why, h) => ({ good: false, why, t: h?.t ?? r.T });
  const own = h => h?.k === 'bord' && h.z * d > 0, opp = h => h?.k === 'bord' && h.z * d < 0;
  if (serve) { if (!own(H[0])) return bad(H[0]?.k === 'nat' ? 'nat' : 'serve', H[0]); i = 1; }
  if (!opp(H[i])) return bad(H[i]?.k === 'nat' || H[i - 1]?.k === 'nat' ? 'nat' : own(H[i]) ? 'nat' : 'ut', H[i]);
  const tb = H[i].t, end = H[i + 1]?.t ?? r.T, q = {}; if (serve && net && net.t < tb) return { good: false, let: true, why: 'omserve', t: tb };
  let tc = null, top = tb, ty = 0; for (let t = tb + .02; t < end - .015; t += DT) { at(r, t, q); if (q.y > ty) { ty = q.y; top = t; } if (-q.z * d >= PLANE) { tc = t; break; } }
  tc ??= top; at(r, tc, q); if (q.y < .7) { for (let t = tc; t > top; t -= DT) { at(r, t, q); if (q.y >= .7) { tc = t; break; } } }
  return { good: true, t: tb, bx: H[i].x, bz: H[i].z, end, tc, pc: [q.x, q.y, q.z], net: !!net };
}
// ---- slag. b = bollen vid träff, sw = { vx, vy } hur racket sveptes (m/s), allt sett från den som slår (vid +z)
const fly = (p, U, a, vy, w) => { const b = ball(p, [U * Math.sin(a), vy, -U * Math.cos(a)], w); let clear = 9; for (let i = 0; i < 520; i++) { const z0 = b.z, s = Math.hypot(b.vx, b.vy, b.vz), d = DRAG * s; const ax = -d * b.vx + MAG * (b.wy * b.vz - b.wz * b.vy), ay = -9.81 - d * b.vy + MAG * (b.wz * b.vx - b.wx * b.vz), az = -d * b.vz + MAG * (b.wx * b.vy - b.wy * b.vx); b.vx += ax * DT; b.vy += ay * DT; b.vz += az * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; if (z0 > 0 && b.z <= 0) clear = b.y - NT - RB; if (b.y < Y0 && b.vy < 0) break; } return { x: b.x, z: b.z, clear: b.z > 0 ? -9 : clear }; };
function solve(p, U, w, tx, tz, help) {
  let a = Math.atan2(tx - p[0], p[2] - tz), vy = 0, f; const min = 3.4;
  for (let n = 0; n < 16; n++) {
    let lo = -9, hi = 6.5; for (let i = 0; i < 13; i++) { vy = (lo + hi) / 2; f = fly(p, U, a, vy, w); if (f.z > tz) lo = vy; else hi = vy; } a += Math.atan2(tx - f.x, p[2] - tz) * .9; f = fly(p, U, a, vy, w);
    if (f.clear > .025 || U <= min || n >= help) break; U *= .92;
  }
  if (f.clear < .025) for (let i = 0; i < 24 && f.clear < .012 && f.clear > -.12; i++) { vy += .08; f = fly(p, U, a, vy, w); } // lyft över nätet, då kan den gå långt
  return [U * Math.sin(a), vy, -U * Math.cos(a)];
}
const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(Math.PI * 2 * Math.random()); };
export function spinOf(sw, r) { const top = sw.vy > .25 ? 30 + (sw.vy - .25) * 78 * r.spin : sw.vy < -.25 ? (sw.vy + .25) * 66 * r.spin : 30; return [-clamp(top, -170, 240), clamp(sw.vx * 34 * r.spin, -110, 110), clamp(sw.vx * 10, -30, 30)]; }
export function stroke(b, sw, r, { q = 1, noise = 1, help = 12, safe = 0 } = {}) {
  const pw = clamp(Math.hypot(sw.vx * .6, sw.vy) / 2.9, 0, 1), chop = sw.vy < -.25, inc = Math.hypot(b.vx, b.vz), w = spinOf(sw, r), sIn = b.wx; // sIn > 0: överskruv mot mig, < 0: underskruv
  const own = Math.min(1, Math.abs(sw.vy) / 1.5), eff = sIn > 0 ? sIn * .0021 * (1 - own * .75) : sIn * .0036 * (sw.vy > .25 ? 1 - own * .9 : chop ? .1 : 1);
  const U = chop ? 3.7 + pw * 2.6 + inc * .06 : 4.2 + Math.pow(pw, 1.35) * 10.4 * r.speed + inc * .14, err = noise * (.045 + pw * pw * .1 + (1 - q) * .17) / r.ctrl;
  const tx = clamp(b.x * .12 + sw.vx * .34 + (b.wy * -.0009) + gauss() * err, safe ? -safe : -1.05, safe || 1.05), tz = -clamp(.74 + pw * .36 + eff / r.ctrl + gauss() * err * 1.05, safe ? .5 : -.1, safe ? 1.36 - safe * .2 : 1.9);
  return { v: solve([b.x, b.y, b.z], U, w, tx, tz, help).map(x => +x.toFixed(4)), w: w.map(x => +x.toFixed(2)), pw };
}
const over = R => { for (let i = 5; i < R.pts.length; i += 3) if (R.pts[i] <= 0) return R.pts[i - 1] - NT - RB; return 0; };
export function serve(p, sw, r, { noise = 1 } = {}) {
  const pw = clamp(Math.hypot(sw.vx * .6, sw.vy) / 2.9, 0, 1), w = spinOf(sw, r).map(x => x * .8), tx = clamp(p[0] * -.1 + sw.vx * .32 + gauss() * .05 * noise / r.ctrl, -.7, .7), want = -(.62 + pw * .5); let best = null;
  for (const U of [3.7 + pw * 3.4 * r.speed, 4.3, 4.9, 3.8]) {
    const a = Math.atan2(tx - p[0], p[2] - want); for (let vy = -3.4; vy < 1.4; vy += .12) { const v = [U * Math.sin(a), vy, -U * Math.cos(a)], R = run(p, v, w, 1.5), j = judge(R, 0, true); if (!j.good || j.net || Math.abs(j.bx) > HW - .04) continue; const m = at(R, R.hits[0].t + (j.t - R.hits[0].t) * .45), s = Math.abs(j.bz - want) + Math.abs(R.hits[0].z - .85) * .15 + (m.y > 1.15 ? m.y - 1.15 : 0) + Math.max(0, .045 - over(R)) * 14; if (!best || s < best.s) best = { s, v }; }
    if (best) break;
  }
  const e = .009 * noise * (1 + pw) / r.ctrl, v = (best?.v ?? [0, -1, -4.6]).map(x => +(x * (1 + gauss() * e)).toFixed(4)); return { v, w: w.map(x => +x.toFixed(2)), pw };
}
