import { h, snd } from './main.js'; import { RACKS } from '../server/rack.js';
const side = (S, i) => S.pl ? S.pl.indexOf(i) : -1; let hints = 0, rallies = 0, fart = null, fartT;
const WHY = { nat: 'I nätet', ut: 'Utanför', serve: 'Felserve', miss: '', ess: 'Serveess!' };
export default {
  id: 'pingis', title: 'Pingis', max: 6, phrases: ['Snyggt!', 'Vilken skruv!', 'Ren tur!', 'En till?'],
  setup: { to: 11, sets: 1, tempo: 'lugnt', help: 'mycket' },
  options(o, set, seg, local) { return [h('label', null, 'Spela till', seg({ 5: '5', 11: '11', 21: '21' }, String(o.to), k => set({ to: +k }))), h('label', null, 'Först till', seg({ 1: '1 set', 2: '2 set', 3: '3 set' }, String(o.sets), k => set({ sets: +k }))), h('label', null, 'Tempo', seg({ lugnt: 'Lugnt', vanligt: 'Vanligt', snabbt: 'Snabbt' }, o.tempo, k => set({ tempo: k }))), h('label', null, 'Hjälp att träffa', seg({ mycket: 'Mycket', lite: 'Lite', ingen: 'Ingen' }, local.help, k => set({ help: k })))]; },
  rules: `<p><b>Slå:</b> för racket mot ringen, där kommer bollen. Svep när ringen blir grön. Det gör inget om du sveper lite tidigt eller sent.</p><p><b>Hjälp att träffa:</b> med mycket hjälp dras racket till bollen och du behöver bara vara på rätt sida av bordet. Med lite hjälp måste du sikta bättre, och utan hjälp får du träffa helt själv. Alla i rummet väljer sin egen hjälp.</p><table><tr><td><b>Svep uppåt</b></td><td>Överskruv. Ju snabbare svep, desto hårdare slag.</td></tr><tr><td><b>Svep nedåt</b></td><td>Underskruv. Bollen går lugnt och stannar upp i studsen.</td></tr><tr><td><b>Svep åt sidan</b></td><td>Placerar bollen åt det hållet och ger sidskruv.</td></tr><tr><td><b>Håll still</b></td><td>Blockar bollen lugnt tillbaka.</td></tr></table><p><b>Serva:</b> klicka för att kasta upp bollen och svep när den kommer ner. På mobil trycker du och sveper i ett drag.</p><p><b>Motståndarens skruv:</b> en boll med underskruv vill ner i nätet, så svep uppåt. En boll med överskruv vill flyga långt, så svep uppåt eller hacka.</p><p><b>Poäng:</b> man servar två bollar var, eller fem om ni spelar till 21. Man måste vinna med två. Nuddar serven nätet och ändå går in tas den om.</p><p><b>Fler än två:</b> upp till sex kan vara i rummet. Vinnaren står kvar och nästa i kön går in.</p>`,
  key(A, k) { if (k === ' ') { A.scene.press(); return true; } return false; },
  hit(A, k, sp, sv) { if (sp * 3.6 > 42 && !sv) { fart = { k, v: Math.round(sp * 3.6) }; clearTimeout(fartT); fartT = setTimeout(() => { fart = null; A.render(); }, 900); A.render(); } else if (fart) { fart = null; A.render(); } },
  missed(A, d) { A.toast(d > 0 ? 'Bollen kom längre åt höger' : 'Bollen kom längre åt vänster', 1300); },
  tossed(A) { hints++; A.render(); },
  event(A, m, e) {
    const me = side(m, m.me); if (e.k === 'point') { rallies++; const mine = e.side === me; snd.play(e.match || e.rally > 6 ? 'cheer' : e.rally > 1 ? 'clap' : 'oh'); if (e.match) snd.play(me < 0 || mine ? 'win' : 'lose'); const [a, b] = [m.pts[e.side], m.pts[1 - e.side]]; setTimeout(() => snd.call(e.match ? `${a} ${b}. Match till ${m.seats[m.pl[e.side]].name}` : e.set ? `${a} ${b}. Set` : a === b ? `${a} lika` : `${m.pts[m.srv]} ${m.pts[1 - m.srv]}`), 500); }
    if (e.k === 'let') snd.call('Omserve'); if (e.k === 'set') A.toast('Nytt set', 1800);
  },
  info: ({ S }) => S.phase === 'score' ? 'Pingis' : S.sets > 1 ? `Set ${S.set[0] + S.set[1] + (S.ev?.set ? 0 : 1)}` : 'Till ' + S.to,
  status: ({ S }) => S.phase === 'score' ? 'Matchen är slut' : S.sets > 1 ? `Först till ${S.sets} set, till ${S.to}` : 'Vinn med två',
  tag: (A, s) => RACKS[s.rack]?.name ?? '',
  panel(A) {
    const S = A.S; if (S.phase !== 'play' || !S.pl) return null; const me = side(S, S.me), o = me === 1 ? [1, 0] : [0, 1]; const q = S.seats.map((_, i) => i).filter(i => !S.pl.includes(i));
    return h('div.tavla.panel', null, h('div.rad', null, o.map((s, k) => { const p = S.seats[S.pl[s]]; return h('div.sp' + (k ? '.hog' : '') + (S.ev?.k === 'point' && S.ev.side === s ? '.ny' : ''), null, h('img', { src: A.face(p.char), alt: '' }), h('span', null, h('b', null, A.name(S.pl[s])), S.sets > 1 && h('small', null, 'Set ' + S.set[s])), h('i' + (S.srv === s ? '.on' : ''), { title: S.srv === s ? 'Servar' : '' }), h('strong', null, S.pts[s])); })), q.length ? h('div.ko', null, 'Kö: ' + q.map(A.name).join(', ')) : null);
  },
  middle(A, my) {
    const S = A.S, e = S.ev, me = side(S, S.me), n = A.name; if (fart) return h('div.res.gold', null, h('b', null, fart.v + ' km/h')); if (e?.k === 'deal' || e?.k === 'set') return h('div.say.big', null, me === e.side ? 'Du servar först' : `${n(S.pl[e.side])} servar först`);
    if (S.st === 'pause' && e?.k === 'let') return h('div.res', null, h('b', null, 'Omserve'), h('span', null, 'Bollen nuddade nätet'));
    if (S.st === 'pause' && e?.k === 'point') { const mine = e.side === me, w = n(S.pl[e.side]); return h('div.res' + (me >= 0 && mine || me < 0 ? '.gold' : '.bust'), null, h('b', null, e.match ? (mine ? 'Matchen är din!' : `${w} vann!`) : e.set ? (mine ? 'Ditt set!' : `Set till ${w === 'Du' ? 'dig' : w}`) : me >= 0 ? (mine ? 'Din poäng!' : `${w} tar den`) : `Poäng till ${w}`), (WHY[e.why] || e.rally > 5) && h('span', null, [WHY[e.why], e.rally > 5 && `${e.rally} slag`].filter(Boolean).join(', '))); }
    if (S.st === 'serve' && A.scene.B?.m === 'hold') return my ? h('div.say.me', null, hints < 3 ? matchMedia('(pointer:coarse)').matches ? 'Tryck och svep uppåt för att serva' : 'Klicka för att kasta upp bollen, svep sedan uppåt' : 'Din serve') : h('div.say', null, `${n(S.turn)} servar`);
    if (me >= 0 && S.st === 'rally' && rallies < 3 && A.scene.help !== 'ingen') return h('div.say', null, 'Svep uppåt när ringen blir grön'); return S.me >= 0 && me < 0 ? h('div.say', null, 'Du står i kö. Vinnaren stannar kvar.') : null;
  },
  headline: ({ S }) => S.me >= 0 && S.over?.win === S.me ? 'Du vann!' : `${S.seats[S.over?.win]?.name ?? ''} vann!`,
  sub: ({ S }) => { const s = S.pl.indexOf(S.over?.win); return S.hist.map(x => `${x[s]}–${x[1 - s]}`).join(', ') + `. Längsta bollen: ${S.long} slag`; },
  result: A => A.S.seats.map((s, i) => ({ i, top: i === A.S.over?.win, p: i === A.S.over?.win ? -999 : A.S.pl.includes(i) ? -500 : -s.score, sub: A.S.pl.includes(i) ? `${s.won} vunna bollar med ${RACKS[s.rack]?.name ?? 'racket'}` : 'Stod i kö', right: `${s.score} ${s.score === 1 ? 'vinst' : 'vinster'}` })).sort((a, b) => a.p - b.p)
};
