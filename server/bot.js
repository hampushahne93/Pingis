// Boten svingar som en spelare: den väljer ett svep och får samma slag som du hade fått. Hinner den inte fram missar den.
import { PLANE, stroke, serve } from './boll.js';
const L = { easy: { run: 1.5, miss: .13, noise: 1.9, pow: .16, var: .2, wide: .35, spin: .0005 }, normal: { run: 2.3, miss: .055, noise: 1.25, pow: .38, var: .35, wide: .75, spin: .0003 }, hard: { run: 3.2, miss: .018, noise: .85, pow: .74, var: .4, wide: 1.2, spin: .0001 } };
const rn = a => (Math.random() * 2 - 1) * a;
// pc = var bollen kommer (sett från boten), tid = hur lång tid boten har på sig
export function reach(bot, level, pc, tid, b) { const P = L[level] ?? L.normal, need = Math.max(0, Math.abs(pc[0] - bot.x) - .3) / Math.max(.12, tid - .14), fast = Math.max(0, Math.hypot(b.vx, b.vz) - 7) * .012; const p = P.miss + Math.max(0, need - P.run) * .55 + fast * P.miss * 9 + Math.hypot(b.wx, b.wy) * P.spin; return Math.random() > p; }
export function swing(b, level, foe) {
  const P = L[level] ?? L.normal, high = b.y > 1.02, low = b.y < .86 || b.z < PLANE - .3, pw = Math.min(1, Math.max(.05, P.pow + rn(P.var) + (high ? .3 : 0) - (low ? .25 : 0))), under = b.wx < -40, chop = Math.random() < (under ? .4 : low ? .35 : .1);
  const vy = chop ? -(.5 + Math.random() * .9) : .35 + pw * 2.3, away = foe > .1 ? -1 : foe < -.1 ? 1 : Math.random() < .5 ? -1 : 1; return { vx: (Math.random() < .72 ? away : -away) * Math.random() * P.wide * 1.9, vy };
}
export const botStroke = (b, level, foe, r) => { const sw = swing(b, level, foe); return { sw, ...stroke(b, sw, r, { q: .85, noise: (L[level] ?? L.normal).noise, help: 14 }) }; };
export const botServe = (p, level, r) => { const P = L[level] ?? L.normal, sw = { vx: rn(P.wide * 1.3), vy: Math.random() < .4 ? -(.6 + Math.random()) : .5 + Math.random() * P.pow * 2.2 }; return { sw, ...serve(p, sw, r, { noise: P.noise * .6 }) }; };
