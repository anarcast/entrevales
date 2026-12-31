/* normasdono.js — Deveres do dono em troca da regra (CT-8, #652, primeira parte: terra; SPEC_CUSTOS_TRANSACAO_E_REIFICACAO §6.2).
   Quem impõe regra numa terra pode assumir o espelho dela: proibir entrar → dar passagem à noite ou a quem está fraco; cobrar taxa → ajudar na fome;
   uso exclusivo → deixar as sobras a quem tem fome. l.dever = {noEntry:'passagem', fee:'fome', excl:'sobras'}.
   Quem recebe passa a aceitar mais o dono (direito.js); regra sem retorno só tem a força. O dono afrouxa o dever quando já não tem o que comer,
   e quem contava com ele aceita menos.
   MOINHO: quem cobra parte da farinha pode assumir o dever de conservar (w.dever.conserva). Pagar reconhece o dono, como a taxa da terra. Conserto
   feito por quem prometeu aumenta a aceitação dos fregueses; roda quebrada por mais de 5 min desfaz a promessa e a derruba. cfg.normasDono=0 desliga. Não usa sorteio; a comida passa de mão (econ.give). Medidas: s.tot.dever*. */
var NormasDono = (() => {
  'use strict';
  const { min, hypot } = Math, FPM = 120;
  const DEVER = { noEntry: 'passagem', fee: 'fome', excl: 'sobras' };
  const NOME = { passagem: 'dar passagem no frio ou perigo', fome: 'ajudar quem passa fome', sobras: 'deixar as sobras a quem precisa' };
  const on = s => s.cfg.normasDono !== 0;
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y), tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const comida = (s, a) => s.econ.foodOf(a.stock);
  const deFora = (s, l, a) => a.id !== l.owner && a.cave !== s.all[l.owner]?.cave && !(l.group != null && (a.group === l.group || a.adopt?.has(l.group)));
  // Sem efeitos colaterais: o acesso é consultado o tempo todo (lands.js).
  const passa = (s, a, l) => on(s) && !!l.dever?.noEntry && (Life.isNight(s) || (a.energy ?? 100) < 35);
  function aceita(s, b, l, w) { if (typeof Direito !== 'undefined') Direito.marca(s, b, l, w) }
  // ---------- Moinho ----------
  const donosDe = (s, w) => typeof Moinho !== 'undefined' ? [...Moinho.owners(s, w)].sort((x, y) => y.peso - x.peso).map(x => x.a) : [];
  const fregueses = (s, w) => [...(w.moagem || new Map())].filter(([, c]) => c.until > s.frame && c.rate > 0).map(([id]) => s.all[id]).filter(b => b && !b.dead);
  const pagou = (s, a, w) => { if (on(s)) { aceita(s, a, w, .08); tally(s, 'deverPagou') } };
  // Quanto a promessa pesa em quem decide se conserta: a palavra dada, e a aceitação que perderia.
  const zelo = (s, a, w) => on(s) && w.dever?.conserva && w.quebrado && donosDe(s, w).includes(a) ? .3 + .4 * (typeof Direito !== 'undefined' ? Direito.aceito(s, w) : 0) : 0;
  function consertou(s, a, w) {
    if (!on(s) || !w.dever?.conserva || !donosDe(s, w).includes(a)) return;
    w.deverFalta = null; tally(s, 'deverConservou'); for (const b of fregueses(s, w)) aceita(s, b, w, .2);
  }
  function largaMoinho(s, w) {
    w.dever = null; w.deverFalta = null; tally(s, 'deverLargado');
    const D = donosDe(s, w); for (const b of s.agents) { const m = b.direito?.get(w.uid); if (m) m.v *= .75 }
    for (const b of fregueses(s, w)) for (const o of D.slice(0, 1)) Social.observe(s, b, o.id, false, .5);
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || s.frame < (a.deverAt || 0)) return;
    a.deverAt = s.frame + FPM;
    for (const w of s.works || []) {
      if (w.type !== 'moinho' || !w.done || w.dead || w.dever?.conserva || !w.moagem?.size || donosDe(s, w)[0] !== a) continue;
      const F = fregueses(s, w); if (!F.length) continue;
      const falta = 1 - (typeof Direito !== 'undefined' ? Direito.aceito(s, w) : 0);
      const v = falta * (.25 + .1 * min(3, F.length) + .4 * (a.solidarity ?? .5)) - .2 - ctx.work(.15) - .5 * ctx.travel(w);
      if (v > 0) ctx.consider({ kind: 'landduty', site: w, rule: 'conserva', t: .15 }, v);
    }
    for (const l of s.lands || []) {
      if (l.dead || l.commons || l.owner !== a.id) continue;
      const k = Object.keys(DEVER).find(k => l.rules[k] && !l.dever?.[k]); if (!k) continue;
      // Vale a pena assumir o dever quando a regra é desobedecida ou pouco aceita, e quem é solidário se incomoda menos.
      const falta = 1 - (typeof Direito !== 'undefined' ? Direito.aceito(s, l) : 0);
      const custo = DEVER[k] === 'passagem' ? .1 : .3 - min(.2, .03 * comida(s, a));
      const v = falta * (.25 + .35 * min(2, l.intr || 0) + .4 * (a.solidarity ?? .5)) - custo - ctx.work(.15) - .5 * ctx.travel(l);
      if (v > 0) ctx.consider({ kind: 'landduty', site: l, rule: k, t: .15 }, v);
    }
  }
  function finish(s, a, t) {
    const l = t.site; if (!on(s)) return 0;
    if (l?.kind === 'work') {
      if (l.dead || !l.done || l.dever?.conserva || !donosDe(s, l).includes(a)) return 0;
      (l.dever ??= {}).conserva = true; tally(s, 'deverAssumido_conserva'); a.detail = 'Prometeu conservar o moinho para quem paga.';
      s.emit('rule', a.id, a.name + ' prometeu conservar o moinho para quem paga por ele.', 1, l.x, l.y); return 1;
    }
    if (!l || l.dead || l.owner !== a.id || !l.rules[t.rule]) return 0;
    (l.dever ??= {})[t.rule] = DEVER[t.rule]; tally(s, 'deverAssumido_' + DEVER[t.rule]);
    a.detail = 'Prometeu ' + NOME[DEVER[t.rule]] + ' na sua terra.';
    s.emit('fence', a.id, a.name + ' prometeu ' + NOME[DEVER[t.rule]] + ' na sua terra.', 1, l.x, l.y);
    return 1;
  }
  const label = (s, a, t) => ['Assumindo um dever sobre ' + (t.site?.kind === 'work' ? 'o moinho' : 'a terra'), 'fence'];
  // Passagem usada de fato (lands.js, used): quem passou aceita um pouco mais.
  function passou(s, a, l) { tally(s, 'deverPassagem'); aceita(s, a, l, .1) }
  function minute(s) {
    if (!on(s)) return;
    for (const w of s.works || []) if (w.dever?.conserva) {
      if (w.dead || !w.quebrado) { w.deverFalta = null; continue }
      if (s.frame - (w.deverFalta ??= s.frame) > 5 * FPM) largaMoinho(s, w);
    }
    for (const l of s.lands || []) {
      const dono = s.all[l.owner]; if (l.dead || !l.dever || !dono || dono.dead) continue;
      for (const [regra, dever] of Object.entries(l.dever)) {
        if (!l.rules[regra]) { delete l.dever[regra]; continue }
        if (dever === 'passagem') continue;
        // Sem o que comer, o dono afrouxa; quem contava com a ajuda aceita menos.
        if (comida(s, dono) < .5 && (dono.energy ?? 100) < 35) {
          delete l.dever[regra]; tally(s, 'deverLargado');
          for (const b of s.agents) { const m = b.direito?.get(l.uid); if (m) m.v *= .75 }
          continue;
        }
        if (comida(s, dono) <= 2) continue;
        const b = s.agents.find(b => !b.dead && b.adult && deFora(s, l, b) && (b.energy ?? 100) < 45 && comida(s, b) < .5 && dist(b, dono) < 90);
        if (!b) continue;
        const k = s.econ.FOOD.find(k => (dono.stock[k] || 0) >= 1); if (!k || !(s.econ.give(dono, b, k, 1) > 0)) continue;
        tally(s, 'deverAjuda'); aceita(s, b, l, .25); Social.observe(s, b, dono.id, true, .8);
        for (const c of s.agents) if (c !== b && !c.dead && c.adult && deFora(s, l, c) && dist(c, dono) < 200) aceita(s, c, l, .08);
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { passagens: t.deverPassagem || 0, ajudas: t.deverAjuda || 0, largados: t.deverLargado || 0, consertos: t.deverConservou || 0 } };
  const KINDS = new Set(['landduty']);
  return { KINDS, on, options, finish, label, minute, passa, passou, pagou, zelo, consertou, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'normasdono', ordem: 135, mod: NormasDono });
