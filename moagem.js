/* moagem.js — Custos de moer à mão, sem moinho (SPEC Moinho e força motriz, Parte 1 / MO-1, #400).
   Quatro custos, cada um com flag própria (cfg.* = 0 desliga) e valor baixo; quem não mói grão não sente nada:
   • moerEsforco: moer usa força. O valor da opção de moer desconta ctx.work(t, .8) − ctx.work(t) (a força que work() já aceita) e a carga acumulada; ao moer, gasta energia (1.2/unidade) e fôlego (a.stamina, 1.5/unidade).
   • moerDor: carga acumulada por pessoa (a.cargaMoer, 0..3): +.35 por unidade moída; some com o descanso (×.97/min, ×.9 dormindo). Carga alta reduz o ritmo: rende até 8% menos (3 de carga) e encarece a opção em 25%/ponto.
   • moerAreia: pedra macia solta areia (ferramenta de D<1.05: pedra D=1 solta pouco, uma peça D=.9 solta bastante). a.areia (exposição, decai .998/min) soma .012–.062 por unidade; a.dentes (0..1) cresce .0006·areia por minuto de quem tem farinha em casa e sobe só se moeu; dor de dente > .25 gasta energia (.04·dentes/min) e baixa o aproveitamento da farinha (rende até 10% menos).
   • moerFarinha: derivados com `ground` estragam ×1.6 mais rápido que o grão (rotOf em technic.js), contados em spoiledBag como todo estrago. O cru já rende .25 em cuisine.js: NÃO se desconta o grão inteiro aqui.
   • graoCru: grão e feijão crus só pesam para quem vive deles (#598). a.graoCru soma o que a pessoa comeu cru no último dia (5 min); até .5 por dia não
     há custo, e de .5 a 2 (um adulto come cerca de 1,4 por dia, medido) a parte da comida que passa sem ser digerida sobe de 0 a 35% (a culinária dá 25% de aproveitamento ao amido cru) e o dente gasta .002/unidade.
     Quem tem farinha come a farinha antes do grão cru.
   • graoDente: dente gasto aumenta a perda: 1 − (1 − perda)·(1 − .25·dentes).
   • graoValor: o grão e o feijão crus valem (values) o que rendem: V × (1 − perda); quem sabe moê-los, × no mínimo .9.
   • moerDia: além da unidade solta, avalia a leva que a casa come em até dois dias (2 a 4), pelo que a farinha alimenta a mais que o mesmo grão comido cru.
     O lucro da leva conta pelo tempo que ela prende, porque a escolha não divide o valor pela duração.
     Pôr a pedra em jeito se paga uma vez por leva; o moinho recebe a mesma leva (moinho.js). Sem prêmio: quem come pouco grão não ganha nada com isso.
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
  // ---- grão cru e leva do dia (#598) ----
  const DIA = 5, LIVRE = .5, CHEIO = 2, PERDA = .35, LEVA = 4;
  const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x));
  const own = (a, k) => (a.stock[k] || 0) + (a.cave.stock[k] || 0);
  const cru = k => typeof Cuisine !== 'undefined' && (k === 'g' || k === 'y') && Cuisine.ING[k]?.starch > 0;
  // parte do grão cru que não alimenta, para quem comeu q dele no último dia
  // Com a: dente gasto mastiga pior, e a parte que se perde cresce ×(1 − .25·dentes) no que sobra (cfg.graoDente=0 desliga).
  const perda = (s, q, a = null) => {
    if (!on(s, 'graoCru')) return 0;
    const p = PERDA * clamp((q - LIVRE) / (CHEIO - LIVRE));
    return a && on(s, 'graoDente') && a.dentes > 0 ? 1 - (1 - p) * (1 - .25 * Math.min(1, a.dentes)) : p;
  };
  // O grão cru vale para a pessoa o que ela tira dele; quem sabe moê-lo tira quase tudo (≥ .9). cfg.graoValor=0 desliga.
  const MG = new WeakMap();
  const sabeMoer = (s, a, k) => {
    if (!s.tech?.byId) return false;
    let m = MG.get(s);
    if (!m || m.at !== s.tick) { m = { at: s.tick, ids: {} }; for (const r of s.tech.byId.values()) if (r.op === 'moer' && cru(r.ins?.[0])) (m.ids[r.ins[0]] ??= []).push(r.id); MG.set(s, m) }
    return !!a.tech && (m.ids[k] || []).some(id => a.tech.has(id));
  };
  function values(s, a, V) {
    if (!on(s, 'graoValor') || !on(s, 'graoCru')) return;
    for (const k of ['g', 'y']) {
      if (!(V[k] > 0)) continue;
      // cru() só depois: no carregamento (simulação prévia) a perda é 0 e cuisine.js ainda não rodou
      const f = 1 - perda(s, a.graoCru || 0, a);
      if (f < 1 && cru(k)) V[k] *= sabeMoer(s, a, k) ? Math.max(f, .9) : f;
    }
  }
  function ate(s, a, k, x) {
    if (!on(s, 'graoCru') || !cru(k)) return;
    const p = perda(s, a.graoCru || 0, a), t = T(s);
    a.graoCru = (a.graoCru || 0) + x;
    if (!(p > 0)) return;
    const e = 34 * x * (s.econ.GOODS[k].food || 0) * p;
    a.energy = Math.max(0, a.energy - e); t.graoCruPerda = (t.graoCruPerda || 0) + e; t.graoCruN = (t.graoCruN || 0) + 1;
    if (on(s, 'moerAreia') && a.adult) a.dentes = Math.min(1, (a.dentes || 0) + .002 * x);
  }
  // Ordem de comer: a farinha guardada vem antes do grão cru; sem farinha, a ordem é a de sempre.
  function ordem(s, a, FOOD) {
    if (!on(s, 'graoCru')) return FOOD;
    const G = s.econ.GOODS, moido = FOOD.filter(k => G[k].props?.ground && own(a, k) > 1e-9);
    if (!moido.length || !FOOD.some(k => cru(k) && own(a, k) > 1e-9)) return FOOD;
    const r = FOOD.filter(k => !moido.includes(k)); r.splice(r.findIndex(cru), 0, ...moido); return r;
  }
  const tempoLeva = (r, b) => r.t * (1 + .5 * (b - 1));
  // Leva: quanto a casa come cru em até 2 dias, até o que há de grão fora a semente. null se não chega a 2. No moinho, até 3 dias e 8 unidades.
  function leva(s, a, r, dias = 2, teto = LEVA) {
    if (!isMoer(r) || !on(s, 'moerDia') || !on(s, 'graoCru') || !cru(r.ins[0])) return null;
    let q = 0; for (const b of s.agents) if (!b.dead && b.cave === a.cave) q += b.graoCru || 0;
    const b = Math.floor(Math.min(teto, dias * q, (own(a, r.ins[0]) - (a.seedKeep?.[r.ins[0]] || 0)) / r.amt[0]));
    return b >= 2 ? b : null;
  }
  // O que a leva b rende a mais que o mesmo grão comido cru, ao valor da comida para a pessoa (mul: ganho do moinho).
  function valorDia(s, a, r, ctx, b, mul = 1) {
    const G = s.econ.GOODS, k = r.ins[0];
    const n = b * r.y * (.8 + .35 * s.econ.sk(a, 'k')) * mul;
    return ctx.V.f * (n * (G[r.out].food || 0) - b * r.amt[0] * (G[k].food || 0) * (1 - perda(s, a.graoCru || 0, a)));
  }
  // A escolha compara o valor inteiro das tarefas, sem ver que umas prendem menos tempo. A leva vale pelo que rende no tempo de uma
  // tarefa básica (a mesma duração que oportunidade.js usa ao negociar), até 3 vezes. Prejuízo continua prejuízo.
  function porTempo(s, a, v, t, site) {
    const D = a.opportunity?.dur || 0; if (!(v > 0) || !D) return v;
    const d = 30 + 36 * t + Math.hypot(a.x - site.x, a.y - site.y) / 2.1;
    return v * clamp(D / d, 1, 3);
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
      if (a.graoCru) a.graoCru *= Math.exp(-5 / DIA);
      if (a.cargaMoer) a.cargaMoer *= Math.pow(sleeping(a) ? .9 : .97, 5);
      if (a.areia) {
        a.areia *= Math.pow(.998, 5);
        if (on(s, 'moerAreia') && a.adult && hasFlour(s, a)) a.dentes = Math.min(1, (a.dentes || 0) + .0006 * a.areia * 5);
      }
      if ((a.dentes || 0) > .25 && on(s, 'moerAreia')) { a.energy = Math.max(0, (a.energy ?? 100) - .04 * a.dentes * 5); const t = T(s); t.dorDente = (t.dorDente || 0) + 1; }
    }
  }
  const summary = s => ({ moido: +(((s.tot || {}).moagemMoido) || 0).toFixed(2), comDente: s.agents.filter(a => (a.dentes || 0) > .1).length, comCarga: s.agents.filter(a => carga(a) > .5).length });
  return { ate, values, ordem, leva, tempoLeva, porTempo, valorDia, perda, cost, yieldMul, finish, minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Moagem', ordem: 100, mod: Moagem });