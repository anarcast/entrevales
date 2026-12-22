/* Ensaio das contas por idade (#262). Uso, da raiz: node ensaios/scripts/ensaio-contas-idade.cjs [semente] [minutos] [0|1]
   Imprime a impressão digital da partida (tem de ser igual com 0 e com 1) e, com 1, confere as somas e escreve o painel em contas-idade.html na pasta temporária. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), raiz = path.resolve(__dirname, '..', '..');
const [, , semente = 'rio', minutos = '6', liga = '1'] = process.argv;
const FORA = new Set(['editor.js', 'guide.js', 'bancada.js', 'laboratorio.js', 'app.js', 'bateria.js', 'analysis.js']);
let ordem = fs.readFileSync(path.join(raiz, 'build.ps1'), 'utf8').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
const extras = fs.readdirSync(raiz).filter(f => f.endsWith('.js') && !ordem.includes(f) && !f.endsWith('-prior.js')).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1), i0 = ordem.indexOf('economy.js');
ordem = [...ordem.slice(0, i0), ...extras, ...ordem.slice(i0)].filter(f => !FORA.has(f) && fs.existsSync(path.join(raiz, f)));
const el = () => new Proxy(function () { }, { get: (t, k) => k === 'getContext' ? () => new Proxy({}, { get: () => () => ({ data: [] }) }) : k === 'style' ? {} : el(), apply: () => el(), set: () => true });
globalThis.window = globalThis;
globalThis.document = { createElement: el, getElementById: el, querySelector: el, querySelectorAll: () => [], body: el(), addEventListener() { }, fonts: { ready: Promise.resolve() } };
globalThis.location ??= { protocol: 'file:', href: '', search: '', hash: '' }; globalThis.requestAnimationFrame = () => 0;
if (!globalThis.localStorage) globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const M = new Function(ordem.map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join(';\n') + ';\nreturn {Economy,World,ContasIdade}')();
const cfg = Object.assign(M.Economy.defaults(), { seed: semente, contasIdade: +liga }), W = M.World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares);
const s = M.Economy.create(cfg, W, M.World.random(semente + 'sim'));
let comido = 0, err = 0; const t0 = Date.now();
for (let m = 1; m <= +minutos; m++) { for (let i = 0; i < 120; i++) M.Economy.advance(s); for (const k of M.Economy.FOOD) comido += (s.stats.eaten?.[k] || 0) * M.Economy.GOODS[k].food; err = Math.max(err, Math.abs(s.stats.error || 0)); if (process.env.TEMPO) console.error(m, Date.now() - t0) }
console.log('digital', [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame, s.rng().toFixed(12)].join('|'), 'erro', err.toExponential(1));
if (+liga) {
  const R = M.ContasIdade.resumo(s), soma = k => R.faixas.reduce((v, f) => v + f[k], 0), pend = k => s.all.reduce((v, a) => v + (a.ct?.[k] || 0), 0);
  console.log('comido', (soma('comeu') + pend('comeu')).toFixed(4), 'medido pelo motor', comido.toFixed(4), '· deu', soma('deu').toFixed(3), '= recebeu', soma('rec').toFixed(3), '· casa', soma('casaDeu').toFixed(3), '=', soma('casaRec').toFixed(3));
  console.table(R.faixas.map(f => ({ idade: f.nome, min: f.min, traz: +(f.prod / f.min).toFixed(3), come: +(f.comeu / f.min).toFixed(3), busca: +(f.buscou / f.min).toFixed(2) }))); console.log(R.filho);
  const nf = (v, d = 1) => Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '–', h = M.ContasIdade.panel(s, { help: t => `<p class="an-hint">${t}</p>`, n: nf, pct: v => nf(100 * v, 0) + '%', row: (l, r) => `<div class="an-line"><span>${l}</span><strong>${r}</strong></div>` });
  fs.writeFileSync(path.join(os.tmpdir(), 'contas-idade.html'), h); if (/NaN|undefined/.test(h)) throw Error('painel com valor inválido'); console.log('painel', h.length, 'caracteres, sem valor inválido');
}
