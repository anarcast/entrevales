/* acompanha.js — Saber se o outro cumpriu é um ato, não um dado (CT-3, #647, parte "acompanhar").
   Num pacto entre duas pessoas, o descumprimento de uma cláusula que não se prova pela chegada de algo (abster-se, proteger, ajudar, cuidar, informar: tudo menos
   dar, emprestar, depositar e repartir) só entra na conta da outra pessoa se ela ficar sabendo. Quando a falta acontece, a chance de saber na hora é `Custos.par(...).livre`
   (o quanto os dois se veem e os conhecidos em comum que contam). Quem não fica sabendo não tem calote, rancor, reputação nem sanção ainda: a falta fica em p.oculto.
   Depois a falta vaza: a cada 10 min, com chance .25·livre. E a pessoa pode ir ver: `conferirPacto` é uma tarefa como outra qualquer (caminhada até a casa do outro, tempo),
   escolhida pelo valor esperado (risco de falha vivido × cláusulas do outro × (1−livre) × valor da comida) menos caminhada e tempo, no máximo uma vez por dia por pacto e lado.
   Ao saber, entram tudo o que entraria na hora: dívida, observação ruim, rancor, ofensa e aperto de técnica. Falta que ninguém soube até o pacto acabar é contada em acompPerdido.
   Contadores s.tot.acompOculto, acompSoube (na hora), acompVazou, acompConferiu (viagens), acompRevelou (descobertas na viagem), acompPerdido. cfg.cumprimentoSabido=0 desliga.
   NÃO feito: o ato de cobrar (ir até lá, chamar conhecidos, mediador, força, desistir) e o aprendizado do custo. Pactos de grupo não entram: já têm checkGroupTreaty (custos-troca.js). */
var Acompanha = (() => {
  'use strict';
  const { hypot, max } = Math, FPM = 120, DIA = 24 * 60 * 5; // tarefas de conferir: uma por pacto/lado por dia de jogo (Life.DAY quadros, lido na hora)
  const CHEGA = new Set(['give', 'lend', 'deposit', 'share']);
  const on = s => s.cfg.cumprimentoSabido !== 0;
  const T = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  // Chamado no lugar de settleClause quando a falta acontece. Devolve true se a falta ficou oculta (o chamador pula tudo o que a outra pessoa só faria se soubesse).
  function oculta(s, p, side, c, off, partner) {
    if (!on(s) || !p || !c || !off || !partner || partner.dead || partner.kind === 'group' || !Social.isIndividual(p) || CHEGA.has(c.verb)) return false;
    if (typeof Custos === 'undefined' || !Custos.on(s)) return false;
    const livre = Custos.par(s, partner, off).livre;
    if (s.rng() < livre) { T(s, 'acompSoube'); return false; }
    (p.oculto ??= []).push({ side, c, id: off.id, w: 1, frame: s.frame, who: partner.id });
    T(s, 'acompOculto'); return true;
  }
  function revela(s, p, e, how) {
    const off = s.all[e.id], partner = s.all[e.who];
    Social.settleClause(p, e.side, e.c, e.id, false, e.w);
    if (partner && !partner.dead && off) {
      if (!p.misunderstood) Social.observe(s, partner, off.id, false, 1);
      Social.grudge(partner, off.id, .5);
      if (typeof Polity !== 'undefined') Polity.offense(s, off, partner, off);
      if (typeof Tecnicas !== 'undefined') Tecnicas.aperto(s, partner, 'calote');
    }
    T(s, how);
  }
  function minute(s) {
    if (!on(s) || s.tick % 10) return;
    for (const p of s.pacts) {
      if (!p.oculto?.length) continue;
      if (p.dead || p.ended || !s.pacts.includes(p)) { T(s, 'acompPerdido', p.oculto.length); p.oculto = []; continue; }
      const keep = [];
      for (const e of p.oculto) {
        const off = s.all[e.id], partner = s.all[e.who];
        if (!off || off.dead || !partner || partner.dead) { T(s, 'acompPerdido'); continue; }
        const livre = typeof Custos !== 'undefined' ? Custos.par(s, partner, off).livre : 0;
        if (s.rng() < .25 * livre) revela(s, p, e, 'acompVazou'); else keep.push(e);
      }
      p.oculto = keep;
    }
    // Pactos que acabaram sem que ninguém olhasse: o que sobrou some do registro da pessoa.
    if (s.tick % 60 === 0) s.pacts.forEach(p => { if (p.oculto?.length && (p.dead || p.ended)) { T(s, 'acompPerdido', p.oculto.length); p.oculto = []; } });
  }
  const KINDS = new Set(['conferirPacto']);
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || typeof Custos === 'undefined' || !Custos.on(s)) return;
    for (const p of s.pacts) {
      if (p.dead || p.ended || !Social.isIndividual(p)) continue;
      const side = Social.repOf(s, p, 'a') === a ? 'a' : Social.repOf(s, p, 'b') === a ? 'b' : null; if (!side) continue;
      const peer = Social.repOf(s, p, side === 'a' ? 'b' : 'a'); if (!peer || peer.dead || peer === a) continue;
      const mine = (p.acompVisto ??= { a: -1e9, b: -1e9 });
      if (s.frame - mine[side] < Life.DAY) continue;
      const other = side === 'a' ? p.tb : p.ta;
      const n = (other || []).filter(c => !CHEGA.has(c.verb)).length; if (!n) continue;
      const P = Custos.par(s, a, peer), risk = Custos.recorda(s, a, peer, p.kind, 1 - Social.rel(a, peer.id));
      const v = (1 - P.livre) * risk * n * (ctx.V.f || .6);
      ctx.consider({ kind: 'conferirPacto', site: peer, pact: p, mySide: side, t: .18 }, v - ctx.work(.18) - ctx.travel(peer));
    }
  }
  function finish(s, a, t) {
    if (!on(s) || !t.site || t.site.dead || dist(a, t.site) > 65) return 0;
    const p = t.pact; if (!p || !s.pacts.includes(p)) return 0;
    (p.acompVisto ??= { a: -1e9, b: -1e9 })[t.mySide] = s.frame;
    T(s, 'acompConferiu');
    const mine = (p.oculto || []).filter(e => e.who === a.id), rest = (p.oculto || []).filter(e => e.who !== a.id);
    p.oculto = rest;
    for (const e of mine) revela(s, p, e, 'acompRevelou');
    if (typeof Custos !== 'undefined') Custos.viu(s, a, t.site, p.kind, !mine.length);
    a.detail = 'Foi ver se o outro cumpriu o combinado.';
    return 1;
  }
  const label = () => ['Indo ver se o outro cumpriu', 'build'];
  const summary = s => { const t = s.tot || {}; return { ocultas: t.acompOculto || 0, souberam: t.acompSoube || 0, vazaram: t.acompVazou || 0, viagens: t.acompConferiu || 0, reveladas: t.acompRevelou || 0, perdidas: t.acompPerdido || 0 } };
  return { oculta, minute, options, finish, label, KINDS, summary, on };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Acompanha', ordem: 100, mod: Acompanha });