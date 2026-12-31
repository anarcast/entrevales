'use strict';
// OR-22 (#760): recusar sozinho e passar o lugar. Da raiz: node ensaios/scripts/ensaio-lugar-fundo.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, LugarFundo: L, Pertencer: P } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,LugarFundo,Pertencer}})()');
const cria = () => { const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena() {
  const s = cria(), V = s.agents.filter(a => a.adult), velhos = V.slice(0, 5), novos = V.slice(5, 9), f = { id: 0, x: velhos[0].cave.x, y: velhos[0].cave.y, contas: new Map() }; s.frame = 4000;
  for (const x of velhos) { x.solidarity = .3; x.cul[4] = .8; x.kids = []; x.ties.clear(); for (const y of novos) x.rep.set(y.id, { g: 9, b: 0 }) } s.world.reach = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const C = { shareDraw: new Map(), shareDep: new Map(), porta: { regra: 'aceito', em: s.frame + 1e6, dentro: new Set(velhos.map(a => a.id)), desde: new Map(velhos.map(a => [a.id, s.frame - 1300])), pedidos: new Map() } }; return { s, f, C, D: C.porta, velhos, novos };
}
{
  const { s, f, C, D, velhos, novos } = cena(), todos = [...velhos, ...novos]; L.vota(s, f, D, velhos, () => { }); assert(D.veto && !D.passa, 'antigos querem recusar; sem herdeiro, não querem passar');
  for (const n of novos.slice(0, 3)) velhos[0].rep.set(n.id, { g: 0, b: 9 }); P.votam(s, f, C, todos); s.frame += 120; const v = P.votam(s, f, C, todos);
  assert(!v.includes(novos[0]) && !v.includes(novos[1]) && D.pedidos.get(novos[0].id).resposta === 'recusado', 'um só recusa quem a maioria aceitaria'); assert(!D.veto && s.tot.lugar_vetoCaiu === 1, 'espelho: barrou três, a regra cai'); assert(v.includes(novos[3]), 'depois vale a maioria');
}
{
  const { s, f, D, velhos, novos } = cena(); velhos.forEach((v, i) => { const h = novos[i % 4]; v.kids = [h.id]; h.cave = velhos[0].cave }); L.vota(s, f, D, velhos, () => { }); assert(D.passa, 'quem tem a quem deixar quer passar');
  f.contas.set(velhos[1].id, { in: 0, out: 0, balance: -1.5, ration: 0 }); velhos[1].dead = true; L.marca(s, f, D, () => { }); assert(D.dentro.has(novos[1].id) && !D.dentro.has(velhos[1].id) && f.contas.get(novos[1].id).balance === -1.5 && f.contas.get(velhos[1].id).balance === 0, 'herda o lugar e a dívida');
  novos[2].cave = { x: 1e5, y: 1e5 }; velhos[2].dead = true; L.marca(s, f, D, () => { }); assert(!D.dentro.has(novos[2].id), 'quem mora longe não herda'); D.passa = false; velhos[3].dead = true; L.marca(s, f, D, () => { }); assert(!D.dentro.has(novos[3].id), 'sem a regra, não passa');
} console.log('cena: OK');
const s = cria(); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8);
console.log('lugar no fundo: OK', JSON.stringify({ semente, minutos: +minutos, vivos: s.agents.filter(a => !a.dead).length, ...L.summary(s), ...Object.fromEntries(Object.entries(s.tot).filter(([k]) => /^dentro_(porta|pedido|aceito|recusado)/.test(k))) }), 'erro', err.toExponential(1));
