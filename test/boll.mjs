// Prövar fysiken: går vanliga slag in, och går för hårda slag på låga bollar fel?
import assert from 'assert'; import { stroke, serve, run, judge, stateAt, turn, TOSS, PLANE, tossY } from '../server/boll.js'; import { RACKS } from '../server/rack.js';
const N = 300, out = {};
for (const id in RACKS) for (const [k, sw] of Object.entries({ block: { vx: 0, vy: 0 }, topp: { vx: .3, vy: 1.4 }, max: { vx: 0, vy: 3 }, hack: { vx: 0, vy: -1 }, sida: { vx: 1.6, vy: .8 }, bred: { vx: 3, vy: .5 } })) {
  let g = 0, sg = 0, t = 0, why = {}; for (let i = 0; i < N; i++) {
    const p = [(Math.random() - .5) * .8, tossY(TOSS.t), PLANE], s = serve(p, sw, RACKS[id]), sj = judge(run(p, s.v, s.w), 0, true); if (sj.good) sg++;
    const q = serve(p, { vx: 0, vy: .6 }, RACKS.klassikern, { noise: 0 }), j = judge(run(p, q.v, q.w), 0, true); if (!j.good) continue; const b = stateAt(turn(p), turn(q.v), turn(q.w), j.tc), r = stroke(b, sw, RACKS[id], { q: .85 }), jj = judge(run([b.x, b.y, b.z], r.v, r.w), 0, false); if (jj.good) { g++; t += jj.tc; } else why[jj.why] = (why[jj.why] ?? 0) + 1; }
  out[id + ' ' + k] = `retur ${(g / N * 100).toFixed(0)}%  serve ${(sg / N * 100).toFixed(0)}%  tid ${(t / g).toFixed(2)}s ${JSON.stringify(why)}`;
}
console.log(out); for (const k in out) if (/block|topp/.test(k)) { const [a, b] = out[k].match(/\d+(?=%)/g).map(Number); assert(a > 72 && b > 72, k + out[k]); }
