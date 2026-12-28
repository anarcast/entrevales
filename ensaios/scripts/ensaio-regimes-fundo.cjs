/* Mede os fundos comuns sem mudar o jogo: que regimes valem, por quanto tempo, com que registros e de onde o planejador decide.
   node ensaios/scripts/ensaio-regimes-fundo.cjs <semente> <minutos> <saida.json> [cfg em JSON] [cena de cenarios-mecanicas] */
'use strict';
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const [, , semente = 'rio', minutos = '30', saida = 'regimes.json', extra = '{}', cena] = process.argv, raiz = path.join(__dirname, '..', '..');
const F = require(path.join(raiz, 'deploy', 'engine-source')).engineSource();
const nomes = 'World,Economy,Social,Conselhos,Knowledge,Polity,Oficios,Works,Nature,Technic,Life,Regras,Lang,Reify'.split(',');
const Motor = globalThis.Motor = vm.runInThisContext('(function(){' + F + '\n;return {' + nomes.map(n => n + ':typeof ' + n + "==='undefined'?null:" + n).join(',') + '}})()');
const { World, Economy: E, Conselhos } = Motor, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const cfg = { ...E.defaults(), seed: semente, ...JSON.parse(extra) }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim'));
if (cena) { const c = require('./cenarios-mecanicas.cjs'); new Function('s', c.BASE + c.C[cena].faz)(s); }
const D = { semente, cena, fundoMin: 0, membros: [], carga: [], comidaPorMembro: [], vazio: 0, regimeBem: {}, planoMin: 0, planejadorLonge: 0, planejadorDist: [], semLivroPlano: 0, semLivroFichas: 0, fichasMin: 0,
  mandato: [], porFundo: {}, registros: [], desvioLonge: 0, desvioN: 0 }, dono = {}, ult = {};
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n };
for (let i = 1; i <= +minutos * 120; i++) {
  E.advance(s); if (i % 120) continue;
  for (const f of s.world.funds) {
    const C = f.built && Conselhos.of(s, f); if (!C || !C.mem.size) continue;
    D.fundoMin++; D.membros.push(C.mem.size); D.carga.push(+C.load.toFixed(2)); const food = s.econ.foodOf(f.stock); D.comidaPorMembro.push(+(food / C.mem.size).toFixed(2)); if (food < .3) D.vazio++;
    const bens = new Set([...Object.keys(C.goodRegimes || {}), ...(C.trial ? [C.trial.good] : [])]), R = new Set(); for (const k of bens) { const r = Conselhos.regimeFor(s, C, k); add(D.regimeBem, r + (C.trial?.good === k ? ' (prova)' : '')); R.add(r); }
    const livro = Motor.Knowledge.accounting(s, f) > 0, P = C.planner != null ? s.all[C.planner] : null;
    if (R.has('fichas')) { D.fichasMin++; if (!livro) D.semLivroFichas++; }
    if (R.has('plano')) { D.planoMin++; if (!livro) D.semLivroPlano++; if (P && !P.dead) { const d = dist(P, f); D.planejadorDist.push(Math.round(d)); if (d > 260) D.planejadorLonge++; if (C.skim > 0) { D.desvioN++; if (d > 60) D.desvioLonge++; } } }
    const o = dono[f.id] ??= { P: null, n: 0 }; if (C.planner !== o.P) { if (o.P != null) D.mandato.push(o.n); o.P = C.planner; o.n = 0; } if (o.P != null) o.n++;
    const g = f.group, w = (s.pol?.wars || []).some(w => !w.over && (w.a === g || w.b === g)), k = f.id + (w ? ' guerra' : ' paz'); const p = D.porFundo[k] ??= { min: 0, coord: 0, comida: 0 }; p.min++; p.coord += [...R].some(r => r !== 'livre') ? 1 : 0; p.comida += food / C.mem.size;
  }
  if (i % 600 === 0) { const K = s.knowledge?.records || [], n = k => K.filter(r => r.kind === k).length; D.registros.push({ m: i / 120, livro: n('ledger'), talha: n('tally'), censo: n('census'), mapa: n('map'), casas: (s.arch?.houses || []).filter(h => !h.dead).length, leem: s.agents.filter(a => a.adult && a.writing_system).length, pop: s.agents.length, fundos: s.world.funds.filter(f => f.built).length, guerras: (s.pol?.wars || []).filter(w => !w.over).length }); }
}
for (const k in dono) if (dono[k].P != null) D.mandato.push(dono[k].n);
const T = s.tot || {}, q = s.cons.stats; D.stats = { ...q, overloadAtPlano: undefined }; D.know = s.knowledge?.stats; D.tot = Object.fromEntries(Object.entries(T).filter(([k]) => /^(camp|conta|racao|marcaConta|prev|partilha|fundo|entity|conselho|capital|reg)/.test(k)));
fs.writeFileSync(saida, JSON.stringify(D)); console.log(semente, cena || '', 'ok', s.agents.length);
