/* moagem.js — Custos de moer à mão, sem moinho (SPEC Moinho e força motriz, Parte 1 / MO-1, #400).
   Quatro custos, cada um com flag própria (cfg.* = 0 desliga) e valor baixo; quem não mói grão não sente nada:
   • moerEsforco: moer usa força. O valor da opção de moer desconta ctx.work(t, .8) − ctx.work(t) (a força que work() já aceita) e a carga acumulada; ao moer, gasta energia (1.2/unidade) e fôlego (a.stamina, 1.5/unidade).
   • moerDor: carga acumulada por pessoa (a.cargaMoer, 0..3): +.35 por unidade moída; some com o descanso (×.97/min, ×.9 dormindo). Carga alta reduz o ritmo: rende até 8% menos (3 de carga) e encarece a opção em 25%/ponto.
   • moerAreia: pedra macia solta areia (ferramenta de D<1.05: pedra D=1 solta pouco, uma peça D=.9 solta bastante). a.areia (exposição, decai .998/min) soma .012–.062 por unidade; a.dentes (0..1) cresce .0006·areia por minuto de quem tem farinha em casa e sobe só se moeu; dor de dente > .25 gasta energia (.04·dentes/min) e baixa o aproveitamento da farinha (rende até 10% menos).
   • moerFarinha: derivados com `ground` estragam ×1.6 mais rápido que o grão (rotOf em technic.js), contados em spoiledBag como todo estrago. O cru já rende .25 em cuisine.js: NÃO se desconta o grão inteiro aqui.
   Perda de rendimento por carga e dente: o rendimento menor sai de menos produção (nada some do estoque), sem lançar em acc.lost. */
const Moagem = (() => {
  'use strict';
  const T = s => s.tot ??= {};
  const on = (s, f) => s.cfg[f] !== 0;
  const isMoer = r => r?.op === 'moer';
  const carga = a => a.cargaMoer || 0;
  // custo extra, em unidades de decisão, somado à opção de moer à mão
  function cost(s, a, r, ctx) {
    if (!isMoer(r)) return 0;
    let c = 0;
    if (on(s, 'moerEsforco')) c += Math.max(0, ctx.work(r.t, .8) - ctx.work(r.t));
    if (on(s, 'moerDor')) c += .25 * carga(a) * ctx.work(r.t);
    return c;
  }
  // multiplicador do rendimento ao moer
  function yieldMul(s, a, r) {
    if (!isMoer(r)) return 1;
    let m = 1;
    if (on(s, 'moerDor')) m *= 1 - .08 * Math.min(3, carga(a)) / 3;
    if (on(s, 'moerAreia')) m *= 1 - .1 * Math.min(1, a.dentes || 0);
    return m;
  }
  // chamado ao fim de moer (technic.js process): n = quantidade produzida
  function finish(s, a, r, n, effort=1) {
    if (!isMoer(r) || !(n > 0)) return;
    const G = s.econ.GOODS, t = T(s);
    if (on(s, 'moerEsforco')) { a.energy = Math.max(0, (a.energy ?? 100) - 1.2 * n * effort); if (a.stamina != null) a.stamina = Math.max(0, a.stamina - 1.5 * n * effort); t.moagemEsforco = (t.moagemEsforco || 0) + n; }
    if (on(s, 'moerDor')) a.cargaMoer = Math.min(3, carga(a) + .35 * n * effort);
    if (on(s, 'moerAreia')) {
      const stone = r.ins?.[1] ? G[r.ins[1]]?.props : null, D = stone?.D ?? 1;
      const soft = Math.max(0, Math.min(1, (1.05 - D) / .15));
      a.areia = (a.areia || 0) + (.012 + .05 * soft) * n;
    }
    t.moagemMoido = (t.moagemMoido || 0) + n;
  }
  const hasFlour = (s, a) => {
    const G = s.econ.GOODS;
    for (const k of s.econ.KEYS) if (G[k].derived && G[k].props?.ground && ((a.stock[k] || 0) + (a.cave.stock[k] || 0)) >= .2) return true;
    return false;
  };
  function minute(s) {
    if (s.tick % 5) return;
    const sleeping = a => a.task?.kind === 'sleep' || a.task?.kind === 'rest';
    for (const a of s.agents) {
      if (a.dead) continue;
      if (a.cargaMoer) a.cargaMoer *= Math.pow(sleeping(a) ? .9 : .97, 5);
      if (a.areia) {
        a.areia *= Math.pow(.998, 5);
        if (on(s, 'moerAreia') && a.adult && hasFlour(s, a)) a.dentes = Math.min(1, (a.dentes || 0) + .0006 * a.areia * 5);
      }
      if ((a.dentes || 0) > .25 && on(s, 'moerAreia')) { a.energy = Math.max(0, (a.energy ?? 100) - .04 * a.dentes * 5); const t = T(s); t.dorDente = (t.dorDente || 0) + 1; }
    }
  }
  const summary = s => ({ moido: +(((s.tot || {}).moagemMoido) || 0).toFixed(2), comDente: s.agents.filter(a => (a.dentes || 0) > .1).length, comCarga: s.agents.filter(a => carga(a) > .5).length });
  return { cost, yieldMul, finish, minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Moagem', ordem: 100, mod: Moagem });