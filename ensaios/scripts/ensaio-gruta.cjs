'use strict';
// CV-5 (#555): explorar em níveis, contar e mapa. Uso: node ensaios/scripts/ensaio-gruta.cjs [semente] [minutos]
// 1) trocar o conteúdo do fundo não muda decisão nenhuma antes da primeira entrada; 2) quem tem mais curiosidade e exploração entra mais;
// 3) sem luz não se desce; 4) livro fecha.
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Gruta,Dentro};', g);
const { World, Economy: E, Gruta: G, Dentro } = g.e, seed = process.argv[2] || 'serra', mins = +(process.argv[3] || 4);
function mundo(cheio, extra = {}) {
  const cfg = { ...E.defaults(), seed, cavernasEscassas: 1, population: 40, ...extra }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim'));
  if (cheio) for (const c of W.caves) c.veios = [0, 1, 2].map(nivel => ({ k: 's', stock: 5, nivel }));
  return s;
}
const passo = s => E.advance(s), visitas = s => ['0', '1', '2'].reduce((v, n) => v + (s.tot?.['grutaVista_' + n] || 0), 0);
const estado = s => s.agents.map(a => [a.id, a.x, a.y, a.energy, a.task?.kind, a.task?.value].join()).join('|');
const A = mundo(false), B = mundo(true); let i = 0;
while (i < mins * 120 && !visitas(A)) { passo(A); passo(B); i++; if (!visitas(A) && i % 10 === 0) assert.equal(estado(A), estado(B), 'conteúdo vazou antes da entrada') }
console.log('iguais até a 1ª entrada, no minuto', (i / 120).toFixed(1));
// Cena montada: mesma pessoa, traços diferentes; caverna funda ao lado.
const s = mundo(true), c = s.world.caves.find(x => x.prof === 3), a = s.agents.find(x => x.adult && !x.pregnant); assert(c, 'há caverna funda');
const ctx = o => ({ V: { tc: .3, a: .2 }, work: t => .3 * t, travel: () => .1, access: () => ({ chance: 1, cost: 0, resist: 0 }), consider: (t, v) => { o.push([t, v]) } });
const ve = (cur, ex) => { a.curiosity = cur; a.strategy = { ...(a.strategy || {}), explore: ex }; a.grutas = new Map(); a.grutaAt = 0; a.x = a.px = c.x; a.y = a.py = c.y; G.minute(s); const o = []; G.options(s, a, ctx(o)); return o.find(([t]) => t.kind === 'explorar') };
const pouco = ve(.4, .1), muito = ve(1.3, .9); assert(muito[1] > (pouco?.[1] ?? 0) + 1, 'explorador valoriza mais');
const faz = n => { a.task = { kind: 'explorar', phase: 'work', site: c, nivel: n }; Dentro.frame(s); return G.finish(s, a, a.task) };
for (const k of ['tc', 'vz']) { a.stock[k] = 0; a.cave.stock[k] = 0 }
assert(faz(0) > 0); assert.equal(a.dentro?.nivel, 0); assert.equal(faz(1), 0, 'sem luz não desce'); a.grutaAt = 0; const semLuz = []; G.options(s, a, ctx(semLuz)); assert(!semLuz.some(([t]) => t.site === c)); assert(a.grutaLuz > 0, 'quer uma tocha');
s.econ.produce(s, a, 'tc', 1); assert.equal(faz(2), 0, 'não pula nível'); assert(faz(1) > 0); assert.equal(a.dentro.nivel, 1); assert(!G.sabe(a, c).fim); assert(faz(2) > 0 && G.sabe(a, c).fim); assert.equal(G.sabe(a, c).bens.length, 3);
const b = s.agents.find(x => x.adult && x !== a); a.rep.set(b.id, { g: 50, b: 0 }); b.rep.set(a.id, { g: 50, b: 0 }); for (let j = 0; j < 40; j++) G.tell(s, a, b); assert.equal(G.sabe(b, c)?.nivel, 2, 'contou'); assert.equal(G.sabe(b, c).de, a.id);
const d = s.agents.find(x => x.adult && x !== a && x !== b); s.econ.produce(s, a, 'a', 1); assert(G.finish(s, a, { kind: 'mapagruta', site: { x: a.cave.x, y: a.cave.y } }) > 0); d.x = a.cave.x; d.y = a.cave.y; G.minute(s); assert.equal(G.sabe(d, c)?.nivel, 2, 'leu o mapa');
a.task = null; let err = 0; for (let j = 0; j < 240; j++) { passo(s); if (j % 120 === 119) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8, 'livro ' + err);
console.log('ensaio-gruta: OK; valor de explorar', (pouco?.[1] ?? 0).toFixed(2), 'x', muito[1].toFixed(2), '; erro', err);
