/* intemperie.js — Vento, roupa molhada, sombra, corpo junto e gordura (MV-30, #937; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §27.2 e §27.4). Só no mundo novo (cfg.mundo=2). cfg.intemperie=0 desliga.
   Não cria frio nem calor: muda quanto do frio e do calor que já existe chega ao corpo.
     VENTO    sopra mais no alto, na costa, no campo aberto e na estepe; mata e casa seguram. Só piora o frio.
     MOLHADO  chuva, vau e neve molham a roupa, que seca devagar. Molhado, perde calor bem mais depressa.
     JUNTO    quem dorme com outros no mesmo lugar divide o calor.
     SOMBRA   sob árvore o calor pesa menos.   GORDURA  carne, peixe, castanha e leite fazem reserva, que se gasta no frio.
   climate.js chama frio() e calor(). Medidas em s.tot.cp_*. */
var Intemperie = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, on = s => !!s.world.novo && s.cfg.intemperie !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['cp_' + k] = (t['cp_' + k] || 0) + n };
  // Quanto o lugar é aberto ao vento (0 a 1): conta uma vez por lote; a mata é a do momento.
  function vento(s, x, y) { const W = s.world, c = W.cellAt(x, y), base = c.aberto ??= cl(.25 + .9 * W.alt(x, y) + (W.novo.seaBank(x, y) < 130 ? .25 : 0) + ({ estepe: .3, tundra: .25, campo: .15, cume: .3, praia: .2, neve: .15 }[W.novo.bioma(x, y)] || 0)); return cl(base * (1 - .7 * (c.copa || 0)) * (1 - .2 * (c.moita || 0)) * (c.abrigoVento > 0 ? .4 : 1) * (.5 + (s.fogoMata?.forca ?? .5))) }
  function frio(s, a, c, stress, dentro) {
    if (!on(s)) return stress; const W = s.world; let m = a.molhado || 0; const chuva = dentro ? 0 : max(0, c.rain - .55) * 1.6 + (W.bank(a.x, a.y) < 4 ? .7 : 0) + (W.cellAt(a.x, a.y).neve > .5 ? .15 : 0), P = s.protect?.(a, c); m = cl(m + .8 * chuva * (1 - (P?.wet || 0)) - (dentro ? .5 : .12 + .3 * c.temp)); a.molhado = m;
    if (stress <= 0 && !(m > .2 && c.temp < .45)) { a.gordura = max(0, (a.gordura || 0) - .01); return stress } let v = stress + (dentro ? 0 : .12 * m * max(0, .5 - c.temp) * 2); if (!dentro) v *= 1 + .7 * vento(s, a.x, a.y);
    if (a.task?.kind === 'sleep' && a.task.site) { let k = 0; for (const b of s.agents) if (b !== a && b.task?.kind === 'sleep' && b.task.site === a.task.site && hypot(b.x - a.x, b.y - a.y) < 30 && ++k > 4) break; v *= 1 - .08 * min(4, k); if (k) tally(s, 'juntos') }
    if (a.gordura > 0) { v *= 1 - .3 * a.gordura; a.gordura = max(0, a.gordura - .12 * min(1, 3 * v)); tally(s, 'gorduraUsada') } if (m > .3) tally(s, 'molhado'); return v;
  }
  const calor = (s, a) => on(s) ? 1 - .5 * (s.world.cellAt(a.x, a.y).copa || 0) : 1;
  function ate(s, a, k, x) { if (!on(s)) return; const p = s.econ.GOODS[k]?.props || {}, g = { m: .1, p: .07, n: .14, h: .06, co: .1, e: .06 }[k] ?? (p.P > .5 ? .08 : 0); if (g) a.gordura = min(1, (a.gordura || 0) + g * x) }
  return { on, frio, calor, vento, ate };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Intemperie', ordem: 103, mod: Intemperie });
