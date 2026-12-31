'use strict';
// TC-4 (#787): técnicas de organizar como saber de gente, em cenas montadas. Uso: node ensaios/scripts/ensaio-tecnicas-saber.cjs [semente]
const vm = require('node:vm'), assert = require('node:assert'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Tecnicas};', g);
const { World, Economy: E, Tecnicas: T } = g.e, seed = process.argv[2] || 'serra';
const VALE = {}, mundo = (x = {}, sd = seed) => { const cfg = { ...E.defaults(), seed, population: 24, ...x }, W = VALE.W ??= World.make(cfg), s = E.create(cfg, W, World.random(sd + 'sim')); return { s, A: s.agents.filter(a => a.adult) } };
const solta = L => { for (const a of L) { a.task = null; a.energy = 90; a.busyUntil = 0; a.dentro = null; a.task = { kind: 'rest' } } }, todos = () => T.DEFS.get('riscar-turno').passos;
// 1. Dez partidas sem aperto: 60 minutos de porta aberta para cada uma e nada nasce. Com aperto, nasce.
{ let n = 0; for (let k = 0; k < 10; k++) { const { s, A } = mundo({}, 'q' + k); for (let m = 0; m < 60; m++) { for (const a of A) { a.tecAperto = {}; a.tecCostume = { 'medida-combinada': 99, 'monte-de-folga': 99 }; const c = a.cave; c.stock.f = 1; a.energy = 90; a.task = { kind: 'rest' } } for (let i = 0; i < A.length - 1; i += 2) T.meet(s, A[i], A[i + 1]);
      const poe = () => { for (const a of A) a.tecAperto = {} }; poe(); s.frame += 120; const real = s.agents; s.agents = A; T.minute(s); s.agents = real } n += A.filter(a => a.tec?.size).length } assert.equal(n, 0, 'sem aperto não há ideia');
  const { s, A } = mundo(); let m = 0; for (; m < 400 && !A.some(a => a.tec?.size); m++) { solta(A); for (const a of A) T.aperto(s, a, 'disputa', 3); s.frame += 120; T.minute(s) } assert(m < 400); console.log('sem aperto: 0 em 10 partidas; com aperto, no minuto', m + 1) }
// 2. Ensinar gasta o tempo dos dois; praticar leva a fazer; quem só viu a versão incompleta não chega lá.
{ const { s, A: [a, b, c] } = mundo(); solta([a, b, c]); T.aprende(s, a, 'riscar-turno', 'aperto', { grau: 3, porque: true, versao: { suporte: 'osso' } }); a.ties.set(b.id, 1); b.ties.set(a.id, 1); T.aperto(s, b, 'disputa', 3);
  let i = 0; while (T.grau(b, 'riscar-turno') < 2 && i++ < 40) { solta([a, b]); const f = s.frame; T.meet(s, a, b); if (b.tec?.has('riscar-turno')) assert(b.busyUntil > f || T.grau(b, 'riscar-turno') === 1) } assert(T.grau(b, 'riscar-turno') >= 2, 'aprendeu'); assert(s.tot.tec_tempo > 0); assert.equal(T.vid(T.ficha(b, 'riscar-turno').versao), 'suporte=osso');
  const gasto = s.tot.tec_tempo; for (let k = 0; k < 4; k++) T.usou(s, b, 'riscar-turno', .3); assert.equal(T.grau(b, 'riscar-turno'), 3); assert(s.tot.tec_tempo >= gasto + 1.19); T.usou(s, b, 'riscar-turno', 0); assert.equal(T.ficha(b, 'riscar-turno').usos, 4, 'sem tempo não conta');
  // Viajante: ouviu metade, conta metade.
  T.aprende(s, c, 'riscar-turno', 'viu', { passos: ['marcar'] }); assert.equal(T.grau(c, 'riscar-turno'), 1); const { A: [x] } = { A: [s.agents.filter(y => y.adult)[3]] }; let k = 0; while (!x.tec?.size && k++ < 2000) { a.tec = new Map(); solta([c]); x.energy = 40; T.meet(s, c, x) } assert(x.tec?.size, 'contou'); assert(T.ficha(x, 'riscar-turno').passos.length <= 1); assert.equal(T.grau(x, 'riscar-turno'), 1);
  for (let q = 0; q < 20; q++) T.usou(s, c, 'riscar-turno', .3); assert(T.grau(c, 'riscar-turno') < 3, 'só gestos'); console.log('aulas', s.tot.tec_aulas, 'tempo', s.tot.tec_tempo.toFixed(1)) }
// 3. Morre quem sabe sem aprendiz: congela, não muda de versão; com manual, não congela.
for (const manual of [0, 1]) { const { s, A: [a, b] } = mundo(); solta([a, b]); T.aprende(s, a, 'riscar-turno', 'aperto', { grau: 3, porque: true }); T.usou(s, a, 'riscar-turno', .3); T.aprende(s, b, 'riscar-turno', 'viu', { grau: 2, passos: todos() });
  if (manual) s.tecnicas.manuais.push({ id: 9, tec: 'riscar-turno', passos: todos(), versao: {}, casa: {}, ate: 1e9 }); T.minute(s); const r = s.tecnicas.rows['riscar-turno']; assert(!r.congelada); a.dead = true; s.agents = s.agents.filter(x => x !== a); T.minute(s); assert.equal(r.congelada, !manual);
  for (let i = 0; i < 40; i++) { T.aperto(s, b, 'disputa', 3); T.usou(s, b, 'riscar-turno', .3) } assert.equal(r.versoes.length, 0); assert.equal(r.congelada, !manual); assert(T.grau(b, 'riscar-turno') === 2) }
// 4. Esquece sem uso, grau e depois passos.
{ const { s, A: [a] } = mundo(); T.aprende(s, a, 'riscar-turno', 'aperto', { grau: 4, porque: true }); s.agents = [a]; const h = []; for (let m = 0; m < 70; m++) { s.frame += 120; T.minute(s); const x = T.grau(a, 'riscar-turno'); if (h.at(-1) !== x) h.push(x) } assert.deepEqual(h, [4, 3, 2, 1, 0]) }
// 5. Saber não muda nada: todos sabem tudo, ninguém gasta tempo → bens iguais e nenhum valor muda; o livro fecha numa partida.
{ const { s, A } = mundo(), V0 = JSON.stringify(A.map(a => s.econ.values(a))); for (const a of A) for (const id of T.DEFS.keys()) T.aprende(s, a, id, 'aperto', { grau: 4, porque: true }); assert.equal(JSON.stringify(A.map(a => s.econ.values(a))), V0); let err = 0; for (let i = 0; i < 240; i++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8); console.log('2 min:', JSON.stringify(T.summary(s)), err.toExponential(1)) }
console.log('ok', seed);
