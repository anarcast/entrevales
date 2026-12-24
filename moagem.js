/* moagem.js — Custos de moer à mão, sem moinho (SPEC Moinho e força motriz, Parte 1 / MO-1, #400).
   Quatro custos, cada um com flag própria (cfg.* = 0 desliga) e valor baixo; quem não mói grão não sente nada:
   • moerEsforco: moer usa força. O valor da opção de moer desconta ctx.work(t, .8) − ctx.work(t) (a força que work() já aceita) e a carga acumulada; ao moer, gasta energia (1.2/unidade) e fôlego (a.stamina, 1.5/unidade).
   • moerDor: carga acumulada por pessoa (a.cargaMoer, 0..3): +.35 por unidade moída; some com o descanso (×.97/min, ×.9 dormindo). Carga alta reduz o ritmo: rende até 8% menos (3 de carga) e encarece a opção em 25%/ponto.
   • moerAreia: pedra macia solta areia (ferramenta de D<1.05: pedra D=1 solta pouco, uma peça D=.9 solta bastante). a.areia (exposição, decai .998/min) soma .012–.062 por unidade; a.dentes (0..1) cresce .0006·areia por minuto de quem tem farinha em casa e sobe só se moeu; dor de dente > .25 gasta energia (.04·dentes/min) e baixa o aproveitamento da farinha (rende até 10% menos).
   • moerFarinha: derivados com `ground` estragam ×1.6 mais rápido que o grão (rotOf em technic.js), contados em spoiledBag como todo estrago. O cru já rende .25 em cuisine.js: NÃO se desconta o grão inteiro aqui.
   Perda de rendimento por carga e dente: o rendimento menor sai de menos produção (nada some do estoque), sem lançar em acc.lost.
   Grão cru (#598, cfg.graoCru=0 desliga): mastigar grão inteiro custa o que custa de verdade, e só a quem come muito dele.
   • a.graoCru (grão cru comido) e a.comidaRec (toda comida comida) somam e decaem ×.97/min. A digestão do grão cru é
     1 − .6·min(1, graoCru/(comidaRec+.5)): quem vive de grão cru perde até 60%, quem come pouco dele quase nada; com dente gasto
     mastiga-se pior: ×(1 − .25·dentes). Rende menos comida, e a pessoa come mais grão para se saciar (o estoque cai pelo comido).
   • Dente: cada unidade de grão cru gasta .004·(1 − dentes), o mesmo a.dentes da areia da mó.
   • O grão vale para a pessoa o que ela tira dele (values: V.g × digestão; quem sabe moer grão, × no mínimo .9).
   • Moer à mão em leva (o grão que se tem, até 4; o tempo cresce 30% por unidade a mais, como no fogo), avaliada pelo ganho
     de comer farinha no lugar do grão: V.f × (farinha × comida × .9 pelo estrago − grão × digestão). Sem prêmio ao moinho. */
const Moagem = (() => {
  'use strict';
  const T = s => s.tot ??= {};
  const on = (s, f) => s.cfg[f] !== 0;
  const isMoer = r => r?.op === 'moer';
  const carga = a => a.cargaMoer || 0;
  // custo extra, em unidades de decisão, somado à opção de moer à mão (b: tamanho da leva)
  function cost(s, a, r, ctx, b = 1) {
    if (!isMoer(r)) return 0;
    const t = b > 1 ? r.t * (1 + .3 * (b - 1)) : r.t;
    let c = 0;
    if (on(s, 'moerEsforco')) c += Math.max(0, ctx.work(t, .8) - ctx.work(t));
    if (on(s, 'moerDor')) c += .25 * carga(a) * ctx.work(t);
    return c;
  }
  // Grão cru (#598)
  const cru = s => s.cfg.graoCru !== 0;
  // parte do grão cru na comida recente (o .5 no denominador: pouca comida comida ainda não diz nada)
  const share = a => (a.graoCru || 0) / ((a.comidaRec || 0) + .5);
  const digest = a => (1 - .6 * Math.min(1, share(a))) * (1 - .25 * Math.min(1, a.dentes || 0));
  // multiplicador da comida que o bem k rende a quem o come (economy.js, ao comer)
  const dig = (s, a, k) => k === 'g' && cru(s) ? digest(a) : 1;
  function ate(s, a, k, x) {
    if (!cru(s) || !(x > 0)) return;
    a.comidaRec = (a.comidaRec || 0) + x * (s.econ.GOODS[k].food || 0);
    if (k !== 'g') return;
    a.graoCru = (a.graoCru || 0) + x;
    a.dentes = Math.min(1, (a.dentes || 0) + .004 * x * (1 - (a.dentes || 0)));
    const t = T(s); t.graoCruComido = (t.graoCruComido || 0) + x;
  }
  // receitas de moer o grão (para saber quem pode fazer farinha dele); refeitas a cada 5 min
  const MG = new WeakMap();
  const moerG = s => { let m = MG.get(s); if (!m || m.at !== Math.floor(s.tick / 5)) MG.set(s, m = { at: Math.floor(s.tick / 5), ids: [...s.tech.byId.values()].filter(r => r.op === "moer" && r.ins?.[0] === "g").map(r => r.id) }); return m.ids };
  const sabeMoer = (s, a) => { if (!a.tech) return false; for (const id of moerG(s)) if (a.tech.has(id)) return true; return false };
  // o grão vale para a pessoa o que ela tira dele: cru, pela digestão; quem sabe moer tira quase tudo
  function values(s, a, V) { if (cru(s) && V.g) V.g *= sabeMoer(s, a) ? Math.max(digest(a), .9) : digest(a) }
  // leva de moer à mão: o grão que se tem, até 4
  function batch(s, a, r) {
    if (!isMoer(r) || !cru(s)) return 1;
    const k = r.ins[0], have = (a.stock[k] || 0) + (a.cave.stock[k] || 0);
    return Math.max(1, Math.min(4, Math.floor(have / r.amt[0])));
  }
  // valor da leva, no lugar de ganho − custo dos insumos: comer a farinha em vez do grão cru
  function net(s, a, r, out, b, ctx) {
    if (!isMoer(r) || !cru(s) || r.ins[0] !== 'g') return null;
    const G = s.econ.GOODS, Ef = G[r.out]?.food ?? G[r.out]?.props?.E ?? 1.25;
    const v = (ctx.V.f || 0) * (out * Ef * .9 - b * r.amt[0] * (G.g.food || 1) * digest(a)) - .08 * b;
    const t = T(s); t.moerAval = (t.moerAval || 0) + 1; t.moerNetSoma = (t.moerNetSoma || 0) + v; t.moerNetMax = Math.max(t.moerNetMax ?? -9, v);
    t.moerVfSoma = (t.moerVfSoma || 0) + (ctx.V.f || 0); t.moerDigSoma = (t.moerDigSoma || 0) + digest(a); t.moerWork = (t.moerWork || 0) + ctx.work(r.t * (1 + .3 * (b - 1))); t.moerVAvg = (t.moerVAvg || 0) + (a.vAvg ?? 1);
    return v;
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
      if (a.graoCru) a.graoCru *= Math.pow(.97, 5);
      if (a.comidaRec) a.comidaRec *= Math.pow(.97, 5);
      if (a.areia) {
        a.areia *= Math.pow(.998, 5);
        if (on(s, 'moerAreia') && a.adult && hasFlour(s, a)) a.dentes = Math.min(1, (a.dentes || 0) + .0006 * a.areia * 5);
      }
      if ((a.dentes || 0) > .25 && on(s, 'moerAreia')) { a.energy = Math.max(0, (a.energy ?? 100) - .04 * a.dentes * 5); const t = T(s); t.dorDente = (t.dorDente || 0) + 1; }
    }
  }
  const summary = s => ({ moido: +(((s.tot || {}).moagemMoido) || 0).toFixed(2), comDente: s.agents.filter(a => (a.dentes || 0) > .1).length, comCarga: s.agents.filter(a => carga(a) > .5).length, graoCru: +(((s.tot || {}).graoCruComido) || 0).toFixed(2) });
  return { cost, yieldMul, finish, minute, summary, dig, ate, values, batch, net };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Moagem', ordem: 100, mod: Moagem });