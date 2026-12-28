// Matchen: serve, bollar, poäng och set. Fler än två? Då står vinnaren kvar och nästa i kön går in.
import { Base, T, CHARS } from './base.js'; import { run, judge, at, stateAt, turn, TOSS, PLANE, tossY } from './boll.js'; import { RACKS, RACK_IDS } from './rack.js'; import { reach, botStroke, botServe } from './bot.js';
export { CHARS, RACK_IDS };
export const PTS = [5, 11, 21], SETS = [1, 2, 3], TEMPO = { lugnt: .74, vanligt: .87, snabbt: 1 };
const num = (a, m) => Array.isArray(a) && a.length === 3 && a.every(x => Number.isFinite(x) && Math.abs(x) <= m), r3 = a => a.map(x => +x.toFixed(4));
export class Room extends Base {
  constructor(code, o, end) { super(code, { ...o, size: 2 }, end); this.rulesFrom(o); this.demo = !!o.demo; }
  rulesFrom(o) { this.to = PTS.includes(o.to) ? o.to : this.to ?? 11; this.sets = SETS.includes(o.sets) ? o.sets : this.sets ?? 1; this.tempo = Object.hasOwn(TEMPO, o.tempo) ? o.tempo : this.tempo ?? 'vanligt'; }
  config(pid, m) { if (pid !== this.host || this.phase !== 'lobby') return; this.rulesFrom(m); super.config(pid, { level: m.level }); }
  get MAX() { return 6; }
  fresh() { return { won: 0, best: 0, x: 0 }; }
  newBot() { const b = super.newBot(); b.rack = RACK_IDS[Math.random() * RACK_IDS.length | 0]; b.played = -1; return b; }
  takeWaiting() { if (!this.demo) super.takeWaiting(); }
  nextRound() { const H = this.seats.filter(s => !s.bot); if (H.length + (this.demo ? 0 : this.waiting.length) >= 2) this.seats = H; else if (this.seats.length > 2) this.seats = [...H, ...this.seats.filter(s => s.bot)].slice(0, 2); super.nextRound(); }
  deal() {
    const S = this.seats, champ = S.findIndex(s => s === this.champ), rest = S.map((s, i) => i).filter(i => i !== champ).sort((a, b) => (S[a].played ?? -1) - (S[b].played ?? -1) || a - b);
    this.pl = champ >= 0 && S.length > 2 ? [champ, rest[0]].sort((a, b) => a - b) : [...rest, ...(champ >= 0 ? [champ] : [])].slice(0, 2).sort((a, b) => a - b); for (const i of this.pl) S[i].played = this.round;
    this.set = [0, 0]; this.hist = []; this.first = Math.random() < .5 ? 0 : 1; this.n = 0; this.long = 0; this.over = null; this.phase = 'play'; this.newSet('deal');
  }
  newSet(k) { this.pts = [0, 0]; this.st = 'pause'; this.srv = this.first; this.hush(); this.push({ k, side: this.first }); this.later('go', this.w(k === 'deal' ? 3000 : 2400), () => this.serveTurn()); }
  server() { const [a, b] = this.pts, n = a + b, D = this.to - 1, e = this.to === 21 ? 5 : 2; return (this.first + (a >= D && b >= D ? n : Math.floor(n / e))) % 2; }
  serveTurn() { this.st = 'serve'; this.rally = 0; this.srv = this.server(); this.turn = this.pl[this.srv]; this.tossed = null; this.askTurn({ k: 'serve', side: this.srv }); }
  think() { return 900 + Math.random() * 700; }
  limit(s) { return !s.ws ? 3000 : s.nap ? 6000 : 20000; }
  w(ms) { return T(this.demo || this.seats.some(s => !s.bot && s.ws) ? ms : ms / 3); }
  g(s) { return T(s * 1000 / TEMPO[this.tempo]); } // speltid i sekunder → riktig tid
  all(o) { for (const p of [...this.seats, ...this.waiting]) this.send(p, o); }
  side(i) { return this.pl ? this.pl.indexOf(i) : -1; }
  act(i, m) {
    const s = this.side(i); if (this.phase !== 'play' || s < 0) return;
    if (m.t === 'pad') { if (Number.isFinite(m.x) && Number.isFinite(m.y)) { this.seats[i].x = m.x; if (m.ms >= 0) this.seats[i].ms = Math.min(400, m.ms | 0); for (const p of [...this.seats, ...this.waiting]) if (p !== this.seats[i]) this.send(p, { t: 'pad', side: s, x: +m.x.toFixed(3), y: +m.y.toFixed(3), ms: this.seats[i].ms ?? 0 }); } return; }
    if (m.t === 'toss' && this.st === 'serve' && s === this.srv && !this.tossed) return this.toss(+m.x || 0);
    if (m.t === 'miss' && this.st === 'rally' && s === 1 - this.by && m.n === this.n) { this.later('ball', Math.max(0, this.t0 + this.g(this.j.end) - Date.now()), () => this.point(this.by, 'miss')); return; }
    if (m.t !== 'hit' || !num(m.p, 4) || !num(m.v, 32) || !num(m.w, 400)) return;
    const near = q => Math.hypot(m.p[0] - q[0], m.p[1] - q[1], m.p[2] - q[2]) < .5;
    if (this.st === 'serve' && this.tossed && s === this.srv && m.n === this.n && near(this.tossed)) this.hit(s, m.p, m.v, m.w);
    else if (this.st === 'rally' && s === 1 - this.by && m.n === this.n && this.j?.good && near(this.j.pc) && Date.now() - this.t0 > this.g(this.j.tc) * .55) this.hit(s, m.p, m.v, m.w);
  }
  toss(x) {
    x = Math.min(.8, Math.max(-.8, x)); const d = this.srv ? -1 : 1, i = this.pl[this.srv]; this.tossed = [x, tossY(TOSS.t), d * PLANE]; clearTimeout(this.timers.turn); this.deadline = null; this.all({ t: 'toss', side: this.srv, x, n: this.n });
    const s = this.seats[i], go = () => { if (this.st !== 'serve') return; const p = this.tossed, l = this.srv ? turn(p) : p, r = botServe(l, s.bot ? this.level : 'easy', RACKS[s.rack] ?? RACKS.klassikern), f = this.srv ? turn : a => a; this.hit(this.srv, p, f(r.v), f(r.w), r.sw); }; this.later('ball', s.bot ? this.g(TOSS.t) : T(3200), go);
  }
  auto() { if (this.st === 'serve' && !this.tossed) this.toss((Math.random() - .5) * .8); }
  hit(s, p, v, w, sw) {
    const sv = this.st === 'serve', R = run(p, v, w), j = this.j = judge(R, s, sv); this.hush(); this.st = 'rally'; this.n++; this.rally++; this.by = s; this.t0 = Date.now(); const msg = { t: 'hit', n: this.n, side: s, p: r3(p), v: r3(v), w: r3(w), serve: sv }; if (sw) msg.sw = [+sw.vx.toFixed(2), +sw.vy.toFixed(2)];
    if (!j.good) { this.all(msg); return this.later('ball', this.g(j.t) + T(320), () => j.let ? this.let() : this.point(1 - s, j.why)); }
    const o = this.pl[1 - s], B = this.seats[o]; if (!B.bot) { this.all(msg); return this.later('ball', this.g(j.end) + T(1100), () => this.point(s, 'miss')); }
    const F = s ? a => a : turn, pc = F(j.pc), b = stateAt(F(p), F(v), F(w), j.tc), ok = reach(B, this.level, pc, j.tc / TEMPO[this.tempo], b); const from = B.x ?? 0; B.x = ok ? pc[0] * .8 : from + (pc[0] - from) * .6; if (!ok) msg.off = +((Math.abs(pc[0] - from) > .6 ? Math.sign(from - pc[0]) : Math.random() < .5 ? -1 : 1) * (.2 + Math.random() * .16)).toFixed(2); this.all(msg);
    if (!ok) return this.later('ball', this.g(j.end) + T(150), () => this.point(s, 'miss'));
    this.later('ball', this.g(j.tc), () => { if (this.st !== 'rally') return; const r = botStroke(b, this.level, -(this.seats[this.pl[s]].x ?? 0), RACKS[B.rack] ?? RACKS.klassikern); this.hit(1 - s, j.pc, F(r.v), F(r.w), r.sw); });
  }
  becameBot(i) { const s = this.side(i); if (this.phase !== 'play' || s < 0) return; if (this.st === 'rally' && this.by !== s && this.j?.good) this.later('ball', Math.max(0, this.t0 + this.g(this.j.end) - Date.now()), () => this.point(this.by, 'miss')); }
  toBot(p) { p.rack ??= 'klassikern'; super.toBot(p); }
  let() { this.st = 'pause'; this.push({ k: 'let', side: this.srv }); this.later('go', this.w(1500), () => this.serveTurn()); }
  point(s, why) {
    if (this.phase !== 'play' || this.st !== 'rally') return; this.st = 'pause'; this.pts[s]++; const ace = why === 'miss' && this.rally === 1; this.long = Math.max(this.long, this.rally); this.seats[this.pl[s]].won++;
    const [a, b] = this.pts, set = this.pts[s] >= this.to && Math.abs(a - b) >= 2; if (set) { this.set[s]++; this.hist.push([a, b]); } const match = set && this.set[s] >= this.sets; clearTimeout(this.timers.ball); if (match) this.over = { win: this.pl[s], lose: this.pl[1 - s] }; this.push({ k: 'point', side: s, why: ace ? 'ess' : why, rally: this.rally, set, match });
    if (match) { this.champ = this.seats[this.pl[s]]; this.champ.score++; return this.later('go', this.w(4600), () => this.endRound(this.over)); }
    if (set) { this.first = 1 - this.first; return this.later('go', this.w(3000), () => this.newSet('set')); }
    this.later('go', this.w(this.rally > 8 ? 2500 : 1800), () => this.serveTurn());
  }
  pub() { return { pl: this.pl, pts: this.pts, set: this.set, hist: this.hist, srv: this.srv, st: this.st, n: this.n, rally: this.rally ?? 0, long: this.long, over: this.over, tossed: !!this.tossed && this.st === 'serve' }; }
  seat(s) { return { won: s.won, rack: s.rack ?? 'klassikern', ms: s.ms ?? 0 }; }
  push(ev) { this.extra = { to: this.to, sets: this.sets, tempo: this.tempo }; super.push(ev); }
}
