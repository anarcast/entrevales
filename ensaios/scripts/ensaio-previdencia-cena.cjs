/* Cena montada de previdencia.js: votação de cada norma, saque com direito, prioridade na partilha, revogação e conservação.
   Uso, da raiz: node ensaios/scripts/ensaio-previdencia-cena.cjs [semente] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const raiz = path.resolve(__dirname, '..', '..');
const semente = process.argv[2] || 'rio', cfgTxt = '{}';
const FORA = new Set(['editor.js', 'guide.js', 'bancada.js', 'laboratorio.js', 'app.js', 'bateria.js', 'analysis.js']);
let ordem = fs.readFileSync(path.join(raiz, 'build.ps1'), 'utf8').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
const extras = fs.readdirSync(raiz).filter(f => f.endsWith('.js') && !ordem.includes(f) && !f.endsWith('-prior.js')).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1);
const i0 = ordem.indexOf('economy.js');
ordem = [...ordem.slice(0, i0), ...extras, ...ordem.slice(i0)].filter(f => !FORA.has(f) && fs.existsSync(path.join(raiz, f)));
const el = () => new Proxy(function () { }, { get: (t, k) => k === 'getContext' ? () => new Proxy({}, { get: () => () => ({ data: [] }) }) : k === 'style' ? {} : el(), apply: () => el(), set: () => true });
globalThis.window = globalThis;
globalThis.document = { createElement: el, getElementById: el, querySelector: el, querySelectorAll: () => [], body: el(), addEventListener() { }, fonts: { ready: Promise.resolve() } };
globalThis.location ??= { protocol: 'file:', href: '', search: '', hash: '' };
globalThis.requestAnimationFrame = () => 0;
if (!globalThis.localStorage) globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const fonte = ordem.map(f => '/* ' + f + ' */\n' + fs.readFileSync(path.join(raiz, f), 'utf8')).join(';\n');
const modulos = [...new Set([...fonte.matchAll(/^(?:const|var) ([A-Z]\w*) *= *\(/gm)].map(m => m[1]))];
const M = new Function(fonte + ';\nreturn {' + modulos.join(',') + '}')();
const { Economy, World, Life } = M;
const cfg = Object.assign(Economy.defaults(), JSON.parse(cfgTxt), { seed: semente });
const W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares);
const s = Economy.create(cfg, W, World.random(semente + 'sim'));

const { Social, Previdencia: P } = M;
for (let m = 0; m < 6 && !s.world.funds.some(f => f.built); m++) Economy.step(s);
const f = s.world.funds.find(f => f.built);
assert.ok(f, 'sem fundo nesta semente');
const V = s.agents.filter(a => !a.dead && a.adult && (a.fund === f.id || Math.hypot(a.cave.x - f.x, a.cave.y - f.y) < 260));
assert.ok(V.length >= 3, 'poucos usuários');
const vazia = a => { for (const k of s.econ.FOOD) for (const o of [a.stock, a.cave.stock]) { s.acc.lost[k] += o[k] || 0; o[k] = 0 } };
const rodaAte = () => { for (let i = 0; i < 14; i++) { s.frame = (Math.floor(s.frame / 120) + 1) * 120; P.minute(s) } };
const nota = (t, v) => console.log(t.padEnd(52), v);

// 1. Todos velhos: cada norma é aprovada por quem usa o fundo.
const idades = new Map(s.agents.map(a => [a.id, a.age]));
for (const a of V) { a.age = 70; vazia(a) }
rodaAte();
const N = s.prev['f' + f.id].normas;
nota('normas do fundo com usuários velhos', JSON.stringify(N));
assert.ok(N.acesso && N.prioridade && N.contribuir);
assert.ok(s.rules.some(r => r.prev && r.kind === 'deposit'), 'contribuição virou norma comum');

// 2. Saque com direito: passa por cima da contribuição mínima; sem a norma, não passa.
const a = V[0]; vazia(a); f.stock.f = (f.stock.f || 0) + 5; s.acc.input.f += 5; f.quota = { cap: 1, min: .9 }; f.guards.clear(); a.ledger = [];
N.acesso = 'universal';
const com = Social.allow(s, a, f, 'f');
delete N.acesso; const sem = Social.allow(s, a, f, 'f'); N.acesso = 'universal';
nota('velho com fome, sem ter contribuído: com / sem norma', com.toFixed(2) + ' / ' + sem.toFixed(2));
assert.ok(com > 0 && com <= .8 && !(sem > 0));
N.acesso = 'contributivo'; const semContrib = Social.allow(s, a, f, 'f');
nota('contributivo, sem ter contribuído', semContrib.toFixed(2)); assert.ok(!(semContrib > 0));
a.ledger[f.id] = { sum: { f: 1 }, drawn: {} }; const jaContrib = Social.allow(s, a, f, 'f');
nota('contributivo, depois de contribuir', jaContrib.toFixed(2)); assert.ok(jaContrib > 0);

// 3. Prioridade na partilha.
const g = { id: -5, members: V.map(b => b.id) }, velho = V[1]; vazia(velho); velho.energy = 90; velho.x = f.x; velho.y = f.y;
assert.equal(P.ordena(s, g, f, a, [])[0] !== undefined, true);
nota('velho sem fome entra na fila com a norma', P.ordena(s, g, f, a, []).includes(velho));

// 4. Todos jovens e sem doença: as normas caem.
for (const b of s.agents) { b.age = 18; b.ills = {}; b.pcd = 0 }
for (const b of V) vazia(b);
rodaAte();
nota('normas depois que não há velho nem doente', JSON.stringify(s.prev['f' + f.id]?.normas));
assert.equal(Object.keys(s.prev['f' + f.id].normas).length, 0);
assert.ok(!s.rules.some(r => r.prev && r.site === f.id), 'regra revogada saiu');

// 5. Grupo: previdência sem fundo. Estado: voto dos súditos e pensão paga pelo governante.
const G = s.groups.find(x => !x.dead && x.members.filter(i => s.all[i] && !s.all[i].dead && s.all[i].adult).length >= 3);
nota('grupos (membros)', s.groups.map(x => x.members.length).join(','));
assert.ok(G, 'sem grupo');
const M4 = G.members.map(i => s.all[i]).filter(b => b && !b.dead && b.adult);
for (const b of M4) { b.age = 70; vazia(b) }
rodaAte();
nota('normas do grupo com membros velhos', JSON.stringify(s.prev['g' + G.id].normas));
const ajuda = s.rules.find(r => r.prev && r.kind === 'aid' && r.scope === G.id);
assert.ok(ajuda, 'repartir virou norma de socorro');
const rei = M4[0];
for (const b of s.agents) { if (b.dead || !b.adult) continue; b.age = 70; if (b.cave !== rei.cave) vazia(b) }
rei.stock.f += 20; s.acc.input.f += 20;
s.est ??= { states: [] }; s.est.states = [{ id: 99, origin: 'contrato', name: 'Estado de prova', ruler: rei.id, groups: new Set(s.groups.map(x => x.id)), seat: { x: rei.x, y: rei.y }, dead: false }];
nota('súditos adultos do Estado de prova', s.agents.filter(b => !b.dead && b.adult && b !== rei && M.Estado.stateOf(s, b)?.id === 99).length);
rodaAte();
nota('normas do Estado', JSON.stringify(s.prev.e99?.normas));
nota('comida paga em pensão', (s.tot.prevPensao || 0).toFixed(2));
assert.ok(s.prev.e99.normas.pensao && s.tot.prevPensao > 0);
s.est.states.pop(); P.minute(s);
assert.ok(!s.prev.e99, 'Estado que acabou leva as normas');

// 6. Conservação depois de voltar a rodar.
for (const b of s.agents) b.age = idades.get(b.id) ?? b.age;
f.stock.f -= 0; Economy.step(s); Economy.step(s);
nota('erro contábil no último minuto', s.stats.error.toExponential(1));
assert.ok(s.stats.error < 1e-9);
nota('medidas', JSON.stringify(P.summary(s)));
console.log('OK');
