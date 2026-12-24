/* Previdência, idosos e doentes: quanto aparecem fundos, cláusulas e votações, e como passam os idosos e doentes.
   Uso, da raiz: node ensaios/scripts/ensaio-previdencia.cjs <semente> <minutos> [cfgJSON]
   Imprime uma linha JSON. Só observa: não consome s.rng. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const raiz = path.resolve(__dirname, '..', '..');
const [, , semente = 'rio', minStr = '30', cfgTxt = '{}'] = process.argv;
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

const doente = a => (M.Health?.sick(a) || 0) >= .3 || (a.pcd || 0) >= .2;
const idoso = a => Life.senescence(a) >= .3;
function main() {
const x = { pessoaMin: 0, idosoMin: 0, doenteMin: 0, vulnMin: 0, fomeVuln: 0, fomeApto: 0, aptoMin: 0, fundoMin: 0, vulnNoFundo: 0, erro: 0 };
const vulneraveis = new Set();
for (let tick = 0; tick < +minStr; tick++) {
  Economy.step(s);
  for (const a of s.agents) {
    if (a.dead || !a.adult) continue;
    const i = idoso(a), d = doente(a), fome = a.energy < 40;
    x.pessoaMin++; if (i) x.idosoMin++; if (d) x.doenteMin++;
    if (i || d) { x.vulnMin++; vulneraveis.add(a.id); if (fome) x.fomeVuln++; if (a.fund != null && s.world.funds[a.fund]?.built) x.vulnNoFundo++; }
    else { x.aptoMin++; if (fome) x.fomeApto++ }
  }
  x.fundoMin += s.world.funds.filter(f => f.built).length;
  x.erro = Math.max(x.erro, Math.abs(s.stats?.error ?? 0));
  if ((tick + 1) % 5 && tick + 1 < +minStr) continue;
  imprime(tick + 1, x, vulneraveis);
}
}
function imprime(min, x, vulneraveis) {
const t = s.tot || {};
const pactos = {}; for (const p of s.pacts) pactos[p.kind] = (pactos[p.kind] || 0) + 1;
const r = { semente, minutos: min, ...x, vulneraveis: vulneraveis.size, mortes: s.acc.deaths ?? s.agents.length - s.agents.filter(a => !a.dead).length,
  vivos: s.agents.filter(a => !a.dead).length, fundos: s.world.funds.filter(f => f.built).length, fundoGrupo: t.fundoGrupo || 0,
  votosLocais: s.pol?.localVotes || 0, redeCuidado: M.RedeCuidado?.summary(s), previdencia: M.Previdencia?.summary(s),
  pactosVivos: { aid: pactos.aid || 0, previdencia: pactos.previdencia || 0 }, erro: +x.erro.toExponential(1) };
console.log(JSON.stringify(r));
}
main();
