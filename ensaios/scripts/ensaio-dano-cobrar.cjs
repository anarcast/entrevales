'use strict';
// #527: o grupo pode pôr preço num dano que vem de dentro. Da raiz: node ensaios/scripts/ensaio-dano-cobrar.cjs <semente>
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio'] = process.argv;
const M = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Danos,Reparacao}})()'), { World, Economy: E, Danos: D, Reparacao: R } = M;
const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')); let err = 0;
const roda = n => { for (let f = 0; f < n; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } };
const gente = g => g.members.map(x => typeof x === 'object' ? x : s.all[x]).filter(a => a && a.adult && !a.dead);
roda(6 * 120);
// Dano de dentro, a cada minuto: um do grupo agride outro. Só o registro do dano é posto; o voto é do jogo.
for (let m = 0; m < 6; m++) { for (const g of s.groups) { const G = gente(g); if (G.length > 1) for (let i = 1; i < G.length; i++) (s.danos ??= []).push({ ato: 'assault', f: s.frame, vitima: G[i].id, grupo: g.id, valor: 1, autor: G[0].id }) } roda(120) }
const t = s.tot, votos = Object.fromEntries(Object.entries(t).filter(([k]) => k.startsWith('danoRegra_')));
// Efeito: com a regra, agredir alguém do grupo custa antes e deve depois; fora do grupo, não.
let r = s.rules.find(r => r.taxa > 0), deVoto = !!r; let g = r && s.groups.find(g => g.id === r.scope && gente(g).length > 1);
if (!g) { g = s.groups.find(g => gente(g).length > 1); s.rules = s.rules.filter(r => r.danoKey !== g.id + ':assault'); const X = s.groups.length; s.rules.push(r = { kind: 'composed', scope: g.id, danoAto: 'assault', danoKey: g.id + ':assault', taxa: 1, visto: s.frame, label: 'cena', opinion: .6, clause: { verb: 'do', act: 'compensate', tgt: { type: 'any' }, cond: { type: 'never' } }, _cena: X }); s.danoTaxas = { [g.id + ':assault']: r } }
const [a, b] = gente(g), fora = s.agents.find(x => x.adult && !x.dead && x.group !== g.id);
assert(D.preco(s, a, { kind: 'assault', site: b }) > 0 && D.preco(s, a, { kind: 'assault', site: fora }) === 0 && D.preco(s, a, { kind: 'gather', site: b }) === 0, 'preço só no ato e dentro do grupo');
s.pol.blood = s.pol.blood.filter(d => d.killer !== a.id); D.after(s, a, { kind: 'assault', site: b }, 1);
const d = s.pol.blood.find(d => d.killer === a.id && d.victim === b.id); assert(d && d.dano === 'preco' && d.due === r.taxa, 'fica devendo');
D.after(s, a, { kind: 'assault', site: b }, 1); assert(s.pol.blood.filter(d => d.killer === a.id && d.victim === b.id).length === 1, 'uma dívida por caso');
// Paga em mãos: a comida sai de um e entra no outro. Tira da própria casa o que vai levar.
const F = s.econ.FOOD, soma = x => F.reduce((v, k) => v + (x.stock[k] || 0), 0), k = F[0]; const cede = s.agents.filter(x => x !== a && x !== b && (x.cave?.stock[k] || 0) > 0); for (const x of cede) { a.stock[k] += x.cave.stock[k]; x.cave.stock[k] = 0; if (soma(a) > 4) break }
a.energy = 90; const antes = [soma(a), soma(b)], pagou = R.meet(s, a, b);
if (pagou) assert(Math.abs(antes[0] + antes[1] - soma(a) - soma(b)) < 1e-9 && soma(b) > antes[1], 'comida passa de mão'); roda(120);
assert(err < 1e-8, 'conservação ' + err);
console.log('cobrar pelo ato: OK', JSON.stringify({ semente, votos, deVoto, regra: r.label, pagou }), 'erro', err.toExponential(1));
