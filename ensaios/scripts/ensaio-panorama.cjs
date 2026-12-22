/* Ensaio do panorama (#565). Uso, da raiz: node ensaios/scripts/ensaio-panorama.cjs [semente] [minutos] [0|1] [ficha.json]
   A digital tem de ser igual com 0 e com 1. Com 1, mostra o que aconteceu, confere os painéis e grava a ficha da partida.
   Comparar duas fichas: node ensaios/scripts/ensaio-panorama.cjs comparar a.json b.json */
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
const M = new Function(ordem.map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join(';\n') + ';\nreturn {Economy,World,Panorama}')();
if (semente === 'comparar') {
  const L = f => JSON.parse(fs.readFileSync(f, 'utf8')), D = M.Panorama.diferencas(L(minutos), L(liga)), arr = x => +x.toFixed(2);
  console.log('minuto', D.T, '· grandes', D.grandes.length, 'de', D.num.length, '·', D.grandes.map(x => x.nome + ' ' + arr(x.a) + ' × ' + arr(x.b)).join('; ')); console.log('só na 1ª:', D.soA.join(', ') || 'nada', '· só na 2ª:', D.soB.join(', ') || 'nada', '· opções:', D.cfg.join(', ') || 'iguais'); process.exit();
}
const cfg = Object.assign(M.Economy.defaults(), { seed: semente, panorama: +liga }), W = M.World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares);
const s = M.Economy.create(cfg, W, M.World.random(semente + 'sim')), t0 = process.cpuUsage(); let err = 0;
for (let m = 1; m <= +minutos; m++) { for (let i = 0; i < 120; i++) M.Economy.advance(s); err = Math.max(err, Math.abs(s.stats.error || 0)) }
const cpu = process.cpuUsage(t0);
console.log('digital', [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame, s.rng().toFixed(12)].join('|'), '· erro', err, '· CPU', ((cpu.user + cpu.system) / 1e6).toFixed(2), 's');
if (+liga) {
  const R = M.Panorama.resumo(s), por = e => R.filter(r => r.estado === e), nf = (v, d = 1) => Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '–';
  console.log('FEZ', por('fez').length, por('fez').map(r => r.nome + ' ' + r.min + '/' + r.n).join('; ')); console.log('PENSOU', por('pensou').length, por('pensou').map(r => r.nome + ' (' + r.motivo + ')').join('; ')); console.log('NADA', por('nada').length, por('nada').map(r => r.nome).join('; '));
  const h = M.Panorama.panel(s, { help: t => '<p>' + t + '</p>', n: nf }); if (/NaN|undefined/.test(h)) throw Error('painel com valor inválido');
  const f = M.Panorama.ficha(s), j = JSON.stringify(f), fim = Object.entries(f.serie).map(([k, L]) => k + '=' + L.at(-1)).join(' ');
  if (Object.values(f.serie).some(L => L.length !== f.min || L.some(v => !Number.isFinite(v)))) throw Error('ficha com valor inválido');
  if (M.Panorama.diferencas(f, f).grandes.length) throw Error('partida difere de si mesma'); console.log('ficha', j.length, 'bytes ·', fim); if (process.argv[5]) fs.writeFileSync(process.argv[5], j);
}
