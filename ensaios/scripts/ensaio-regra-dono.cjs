'use strict';
// CT-8 (#652): o dono revê a regra; avisar antes e responder. Da raiz: node ensaios/scripts/ensaio-regra-dono.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, RegraDono: R, Lands, Direito: D } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,RegraDono,Lands,Direito}})()');
const cria = () => { const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena(regras) {
  const s = cria(); s.frame = 5000; const V = s.agents.filter(a => a.adult), o = V[0], fora = V.filter(b => b.cave !== o.cave && !(b.group >= 0 && b.group === o.group)).slice(0, 5), l = { uid: 'T1', kind: 'land', owner: o.id, group: null, x: 700, y: 600, r: 80, rules: { ...regras }, det: new Map(), guards: new Set(), subs: new Set(), fence: { h: [0, 0, 0, 0], kind: [] }, intr: 0, breaches: 0, recog: .5, paid: 0, worth01: .5, contested: 0 };
  s.lands.push(l); s.agents = [o, ...fora]; for (const b of s.agents) { b.x = 700; b.y = 600; b.energy = 80; b.task = null; b.solidarity = .5; b.boldness = .5; b.ties.clear(); b.rep.clear() }
  const op = a => { let m = null; a.regraDonoAt = 0; R.options(s, a, { V: { f: 1 }, work: t => .1 * t, travel: () => .02, consider: (x, v) => { if (v > (m?.v ?? 0)) m = { ...x, v } } }); return m }, pote = { x: 700, y: 600, kind: 'tree' };
  const bem = (a, b, x) => a.rep.set(b.id, x ? { g: 9, b: 0 } : { g: 0, b: 9 }); return { s, o, fora, l, op, pote, bem };
}
{ // aperta quando muita gente usa, afrouxa quando não faz falta
  const c = cena({ avisa: true }); c.l.revista = { em: 0, q: 0 }; c.l.intr = 4; c.o.boldness = .9; let x = c.op(c.o); assert(x?.kind === 'reverRegra' && x.sobe, 'aperta'); assert.equal(R.finish(c.s, c.o, x), 1); assert(c.l.rules.excl && !c.l.rules.avisa);
  assert.equal(c.op(c.o), null, 'não revê toda hora'); c.s.frame += 800; c.l.intr = 0; c.o.solidarity = 1; x = c.op(c.o); assert(x && !x.sobe); R.finish(c.s, c.o, x); assert(c.l.rules.avisa && !c.l.rules.excl, 'proibição vira aviso'); assert(R.segura(c.s, c.l, 'noEntry') && !R.segura(c.s, c.l, 'fee'), 'não proíbe logo de novo');
  const t = cena({ fee: .4 }); t.l.revista = { em: 0, q: 0 }; t.l.intr = 4; t.o.boldness = .9; R.finish(t.s, t.o, t.op(t.o)); assert.equal(t.l.rules.fee, .5, 'taxa sobe um quarto');
}
{ // pedir e responder
  const c = cena({ noEntry: true }), [a, b] = c.fora; assert.equal(c.op(a), null, 'quem nunca precisou não pede'); c.l.det.set(a.id, 1); c.bem(a, c.o, true); c.bem(c.o, a, true);
  assert(Lands.access(c.s, a, c.pote, 'use').cost > 0); const x = c.op(a); assert.equal(x?.kind, 'pedirPassagem'); R.finish(c.s, a, x); assert(R.tem(c.s, a, c.l), 'deixou'); assert.equal(Lands.access(c.s, a, c.pote, 'use').cost, 0, 'entra sem custo');
  const q = c.l.breaches; Lands.used(c.s, a, c.pote, {}); assert.equal(c.l.breaches, q, 'com licença não quebra'); Lands.used(c.s, b, c.pote, {}); assert.equal(c.l.breaches, q + 1, 'sem licença quebra'); c.s.frame += 1300; assert(!R.tem(c.s, a, c.l), 'vence');
}
{ // espelho: exige aviso e nega a todos
  const c = cena({ avisa: true }), tres = c.fora.slice(0, 3); for (const a of tres) { c.bem(a, c.o, true); c.bem(c.o, a, false); D.marca(c.s, a, c.l, .3) } const v = tres.map(a => a.direito.get('T1').v);
  for (const a of tres) { Lands.used(c.s, a, c.pote, {}); const x = c.op(a); assert.equal(x?.kind, 'pedirPassagem', 'com aviso também se pede'); R.finish(c.s, a, x); assert(!R.tem(c.s, a, c.l), 'negou') } assert.equal(c.s.tot.regraDono_naoCumpre, 1); assert(tres[0].direito.get('T1').v < v[0], 'quem não responde perde respeito');
  c.s.cfg.regraDono = 0; assert.equal(c.op(tres[0]), null, 'desligado');
} console.log('cena: OK');
const s = cria(); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8);
const L = s.lands.filter(l => !l.dead), n = k => L.filter(l => l.rules[k]).length;
console.log('regra do dono: OK', JSON.stringify({ semente, minutos: +minutos, vivos: s.agents.filter(a => !a.dead).length, terras: L.length, avisa: n('avisa'), excl: n('excl'), noEntry: n('noEntry'), fee: n('fee'), ...R.summary(s) }), 'erro', err.toExponential(1));
