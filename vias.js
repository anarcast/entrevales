/* vias.js — Via pavimentada, o 5º degrau da malha viária (SPEC §25.4, Issue #74).
   A escada já existia em parte: terreno (0), trilha aberta pelo uso (1, world.js) e calçada de pedra (2, ação 'pave' de polity.js).
   Aqui entra a via pavimentada (3): pedra e argila sobre um trecho já calçado e muito usado, 1,63× a velocidade do terreno
   (a razão 2,20/1,75 da SPEC entre pavimentada e calçada, aplicada à calçada que já existe; os degraus antigos não mudam).
   Cada pessoa decide por si, como no calçamento: o ganho é o tempo poupado por quem passa, pesado pelo tráfego do trecho,
   pela solidariedade e por uma regra de construir, contra o valor da pedra e da argila e o tempo do trabalho.
   Pendentes desta SPEC: lama em trilha com chuva (e a imunidade da pavimentada), carroça +300% e pedágio (tollGate).
   cfg.roadLadder=0 desliga (ninguém pavimenta; trajetória antiga). Contador s.tot.roadPaved. */
const Vias = (() => {
  'use strict';
  const KINDS = new Set(['pavevia']);
  const STONE = .8, CLAY = .4;
  const on = s => (s.cfg.roadLadder ?? 1) > 0;
  const have = (a, k) => (a.stock[k] || 0) + (a.cave?.stock[k] || 0);
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || have(a, 's') < STONE || have(a, 'a') < CLAY || s.rng() >= .3) return;
    const W = s.world; let best = -1, bt = 0;
    const c0 = W.cellOf(a.x, a.y), p0 = c0 % W.gc, q0 = Math.floor(c0 / W.gc);
    for (let dq = -6; dq <= 6; dq++) for (let dp = -6; dp <= 6; dp++) {
      const P = p0 + dp, Q = q0 + dq; if (P < 0 || Q < 0 || P >= W.gc || Q >= W.gr) continue;
      const c = Q * W.gc + P; if (W.road[c] === 2 && W.traffic[c] > bt) { bt = W.traffic[c]; best = c }
    }
    if (best < 0) return;
    const site = { x: (best % W.gc) * W.GS + W.GS / 2, y: Math.floor(best / W.gc) * W.GS + W.GS / 2, kind: 'spot', cell: best };
    const V = ctx.V, rule = typeof Social !== 'undefined' && Social.rule(s, 'build', a);
    // O ganho de velocidade (1,63/1,3) é parecido com o do calçamento (1,3/1,05): mesma escala de valor, mais argila no custo.
    ctx.consider({ kind: 'pavevia', site, t: .8 }, Math.min(1.8, 1.7 * bt / Math.max(1, s.cfg.trail)) + (rule ? .35 : 0) + .5 * (a.solidarity ?? .5)
      - .3 * (V.s || 0) * STONE / .6 - .3 * (V.a || 0) * CLAY / .6 - ctx.work(.8) - ctx.travel(site));
  }
  function finish(s, a, t) {
    const W = s.world, c = t.site.cell, m = s.acc;
    if (W.road[c] !== 2) { a.detail = W.road[c] >= 3 ? 'O trecho já estava pavimentado.' : 'O trecho não estava calçado.'; return 0 }
    if (have(a, 's') < STONE || have(a, 'a') < CLAY) { a.detail = 'Faltou pedra ou argila para pavimentar.'; return 0 }
    const st = s.econ.use(a, 's', STONE), cl = s.econ.use(a, 'a', CLAY);
    m.input.s += st; m.input.a += cl;
    W.buildRoad(c, 3);
    const T = s.tot ??= {}; T.roadPaved = (T.roadPaved || 0) + 1;
    if (typeof Social !== 'undefined') Social.record(s, a, 'build');
    if (s.rng() < .15) s.emit('build', a.id, a.name + ' pavimentou um trecho de estrada com pedra e argila.', 1, t.site.x, t.site.y);
    a.detail = 'Pavimentou um trecho calçado e muito usado.';
    return 1;
  }
  function label(s, a, t) { return ['Pavimentando a estrada', 'build'] }
  function summary(s) { const W = s.world; let n = [0, 0, 0, 0]; for (let c = 0; c < W.road.length; c++) n[W.road[c]] = (n[W.road[c]] || 0) + 1; return { trilhas: n[1], calcadas: n[2], pavimentadas: n[3], feitas: s.tot?.roadPaved || 0 } }
  return { KINDS, options, finish, label, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Vias', ordem: 100, mod: Vias });
