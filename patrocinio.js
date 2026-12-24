/* Patrocínio de obras (R2-5, Issue #530; Sahlins, o big-man). A casa sozinha não sustenta obra pública: o excedente para ela
   nasce de quem quer a obra ou quer renome e paga a comida de quem trabalha. Ação nova 'patrocinar': quem tem comida de sobra
   promete, numa obra coletiva aberta e sem patrono, uma refeição por hora de trabalho até um orçamento.
   - Quem patrocina: adulto com comida acima da reserva da casa (2 por boca). Vale o que a obra vale para si (Works.pub) vezes
     a parte das horas que faltam que o orçamento paga (metade: acelera, não garante), mais o renome (o que deu entra em a.given,
     que já forma a.status em social.js, e quem recebe passa a lhe dever deferência de partilha, que bigman.js e o voto já leem),
     menos a comida prometida ao valor que tem para si. O renome pesa mais em quem gosta de reunião (cul[2]).
   - Quem trabalha: o turno na obra soma o pagamento esperado (refeição × horas × valor da comida para si × crédito do patrono).
     O crédito do patrono é o que ele já pagou sobre o que prometeu (começa em .7) e o laço com ele.
   - Ao fim de cada turno o patrono paga do que tem (mão ou abrigo). Pagou: laço +.04 e deferência de partilha proporcional.
     Não pagou: laço −.1, a deferência que lhe deviam cai 30% e o crédito dele baixa. Ninguém é obrigado a nada.
   - Na entrega (banquete): o que sobrou do orçamento é repartido entre quem trabalhou, e todos lhe devem um pouco mais.
   - A promessa vence em 20 min; o patrono pode renová-la.
   Nada é criado nem destruído: toda comida passa por s.econ.give (fluxo 'patrocinio'). cfg.patrocinio=0 desliga.
   Medidas: s.tot.patrocinioN (promessas), patrocinioTurnos, patrocinioPago, patrocinioFalhou, patrocinioBanquete, patrocinioEntregue. */
const Patrocinio = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, MEAL = .35, DUR = 20 * FPM;
  const KINDS = new Set(['patrocinar']);
  const on = s => s.cfg.patrocinio !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const foodAll = (s, b) => s.econ.foodOf(b.stock) + s.econ.foodOf(b.cave.stock);
  const hOf = w => { const D = Works.DESIGNS[w.type]; return (w.hm || 1) * D.h };
  const needH = w => max(0, hOf(w) * (w.level + 1) - w.prog.h);
  const live = (s, w) => { const P = w.patron; if (!P || s.frame > P.until) return null; const p = s.all[P.id]; return p && !p.dead && p.cave ? P : null };
  const credit = (s, p) => { const c = p.patronage; return c ? (c.paid + .7 * 2) / (c.owed + 2) : .7 };
  const surplus = (s, a) => foodAll(s, a) - 2 * max(1, a.household || 1);
  // O que a obra vale para o patrono, na mesma escala da decisão de quem trabalha nela (works.js collectiveProject): com o valor
  // de projeto ligado, pub é um fluxo por visita (B/10 por min; praça e moinho, B/40) somado no horizonte de quem decide; senão, B.
  const worth = (s, a, type, B) => typeof Valor !== 'undefined' && Valor.on(s) && s.cfg.valorColetiva !== 0
    ? B / (2 * (type === 'praca' || type === 'moinho' ? 20 : 5)) * Valor.horizonte(s, a) * (.6 + .4 * (a.solidarity ?? .5)) : B;
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.dead || !a.cave || a.energy < 30) return;
    const spare = surplus(s, a); if (spare < 1) return;
    if (s.works.some(w => !w.done && !w.dead && w.patron?.id === a.id && live(s, w))) return;
    const Vf = ctx.V.f || .3;
    for (const w of s.works) {
      if (w.done || w.dead || live(s, w)) continue;
      const D = Works.DESIGNS[w.type]; if (!D?.collective || D.capital) continue;
      if (dist(w, a.cave) > 500) continue;
      const h = needH(w); if (h < .3) continue;
      const budget = min(spare * .6, h * MEAL); if (budget < .3) continue;
      const B = Works.pub(s, a, w.type, w, ctx); if (!(B > 0)) continue;
      const share = .5 * min(1, budget / (h * MEAL));
      const renown = budget * Vf * (.25 + .5 * (a.cul?.[2] ?? .5));
      const v = worth(s, a, w.type, B) * share + renown - budget * Vf - ctx.work(.1) - ctx.travel(w);
      tally(s, 'patrocinioAval'); const T = s.tot; T.patrocinioMelhor = max(T.patrocinioMelhor ?? -1e9, v - (a.vAvg ?? 0));
      ctx.consider({ kind: 'patrocinar', site: w, work: w, budget, t: .1 }, v);
    }
    // O patrono também pode abrir a obra que vai pagar (o big-man começa o projeto): uma obra coletiva que conhece, no lugar
    // comum de casa (Works.place: fundo pronto ou, sem fundo, fogueira, poço ou abrigos), onde não há outra do mesmo tipo.
    // Vale como acima, com metade da chance, porque o material ainda terá de vir de alguém.
    if (s.cfg.patrocinioFunda === 0 || !Works.place) return;
    const pl = Works.place(s, a); if (!pl) return;
    for (const type of FOUNDS) {
      if (!a.designs?.has(type)) continue;
      if (s.works.some(w => w.type === type && !w.dead && dist(w, pl) < 500)) continue;
      if (type === 'templo' && s.temples.some(T => dist(T, pl) < 500)) continue;
      const h = Works.DESIGNS[type].h; const budget = min(spare * .6, h * MEAL); if (budget < .3) continue;
      const B = Works.pub(s, a, type, pl, ctx); if (!(B > 0)) continue;
      const share = .25 * min(1, budget / (h * MEAL));
      const renown = budget * Vf * (.25 + .5 * (a.cul?.[2] ?? .5));
      const v = worth(s, a, type, B) * share + renown - budget * Vf - ctx.work(.3) - ctx.travel(pl);
      tally(s, 'patrocinioAval'); const T = s.tot; T.patrocinioMelhor = max(T.patrocinioMelhor ?? -1e9, v - (a.vAvg ?? 0));
      ctx.consider({ kind: 'patrocinar', site: pl, design: type, budget, t: .3 }, v);
    }
  }
  const FOUNDS = ['templo', 'praca', 'casacomercio'];
  function finish(s, a, t) {
    if (t.design) {
      // Abre a obra pela mesma rotina de quem a começa sem patrono (Works.finish 'found'), depois a patrocina.
      const n0 = s.works.length;
      if (!Works.finish(s, a, { kind: 'found', site: t.site, design: t.design, t: t.t })) return 0;
      const w = s.works.length > n0 ? s.works[s.works.length - 1] : null; if (!w || w.type !== t.design) return 0;
      tally(s, 'patrocinioFundou');
      return finish(s, a, { ...t, design: null, work: w, fresh: true });
    }
    const w = t.work;
    if (!w || w.done || w.dead || live(s, w) || !t.fresh && dist(a, w) > 120) return 0;
    w.patron = { id: a.id, meal: MEAL, budget: t.budget, spent: 0, until: s.frame + DUR, paidTo: new Map() };
    a.patronage ??= { paid: 0, owed: 0 };
    tally(s, 'patrocinioN');
    a.detail = 'Prometeu comida a quem trabalhar na obra.';
    s.emit('build', a.id, a.name + ' promete comida a quem trabalhar na obra (' + (Works.DESIGNS[w.type].name || w.type) + ').', 0, w.x, w.y);
    return 1;
  }
  // Valor esperado do pagamento para quem pensa em trabalhar h horas na obra w.
  function bonus(s, a, w, h, ctx) {
    if (!on(s)) return 0;
    const P = live(s, w); if (!P || P.id === a.id) return 0;
    const p = s.all[P.id], q = min(P.meal * h, P.budget - P.spent); if (q <= 0) return 0;
    if (foodAll(s, p) < q) return 0;
    const tie = a.ties?.get(p.id) || 0;
    return q * (ctx.V.f || .3) * credit(s, p) * (.8 + .2 * min(1, tie));
  }
  // Fim de um turno de horas na obra: o patrono paga, ou falha.
  function shift(s, a, w, t) {
    if (!on(s) || t.give) return;
    const P = live(s, w); if (!P || P.id === a.id) return;
    const p = s.all[P.id], q = min(P.meal * t.t, P.budget - P.spent); if (q <= 1e-9) return;
    p.patronage ??= { paid: 0, owed: 0 };
    let left = q;
    for (const k of s.econ.FOOD) { if (left <= 1e-9) break; left -= s.econ.give(p, a, k, left) }
    const x = q - left;
    p.patronage.owed += q; p.patronage.paid += x;
    tally(s, 'patrocinioTurnos');
    if (x > 1e-9) {
      s.acc.flows.patrocinio = (s.acc.flows.patrocinio || 0) + x;
      P.spent += x; P.paidTo.set(a.id, (P.paidTo.get(a.id) || 0) + x);
      p.given = (p.given || 0) + x;
      tally(s, 'patrocinioPago', x);
      Social.tie(a, p, .04);
      if (typeof Polity !== 'undefined') Polity.addDefer(a, p, 'partilha', .25 * x);
    }
    if (left > 1e-6) {
      tally(s, 'patrocinioFalhou');
      Social.tie(a, p, -min(.1, a.ties?.get(p.id) || 0));
      const m = a.defer?.partilha; if (m?.has(p.id)) m.set(p.id, m.get(p.id) * .7);
      Social.observe?.(s, a, p.id, false, .3);
    }
  }
  // Banquete na entrega: o que sobrou do orçamento vai a quem trabalhou, na proporção do que cada um já recebeu.
  function minute(s) {
    if (!on(s)) return;
    for (const w of s.works) {
      const P = w.patron; if (!P || P.closed) continue;
      if (!w.done) { if (s.frame > P.until) P.closed = true; continue }
      P.closed = true;
      const p = s.all[P.id]; tally(s, 'patrocinioEntregue');
      if (!p || p.dead || !p.cave || !P.paidTo.size) continue;
      const rest = min(P.budget - P.spent, max(0, surplus(s, p))), tot = [...P.paidTo.values()].reduce((v, x) => v + x, 0);
      let gave = 0;
      for (const [id, got] of P.paidTo) {
        const b = s.all[id]; if (!b || b.dead || !b.cave) continue;
        let left = rest * got / tot;
        for (const k of s.econ.FOOD) { if (left <= 1e-9) break; const x = s.econ.give(p, b.cave, k, left); left -= x; gave += x }
        if (typeof Polity !== 'undefined') Polity.addDefer(b, p, 'partilha', .2);
        Social.tie(b, p, .05);
      }
      if (gave > 0) { s.acc.flows.patrocinio = (s.acc.flows.patrocinio || 0) + gave; p.given = (p.given || 0) + gave }
      tally(s, 'patrocinioBanquete');
      s.emit('feast', p.id, p.name + ' ofereceu um banquete a quem ergueu a obra (' + P.paidTo.size + ' pessoas).', 1, w.x, w.y);
    }
  }
  const label = (s, a, t) => ['Prometendo comida a quem trabalhar na obra', 'build'];
  function summary(s) { const t = s.tot || {}; return { promessas: t.patrocinioN || 0, turnos: t.patrocinioTurnos || 0, pago: +(t.patrocinioPago || 0).toFixed(2), falhas: t.patrocinioFalhou || 0, banquetes: t.patrocinioBanquete || 0 } }
  return { KINDS, options, finish, label, minute, bonus, shift, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Patrocinio', ordem: 101, mod: Patrocinio });
