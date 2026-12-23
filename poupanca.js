/* poupanca.js — Investir em técnica pelo trabalho que ela poupa (SPEC Inovação Técnico-Institucional, Eixo V / RE-13C, #395).
   O valor de instalar algo durável soma, ao valor que já tinha, o trabalho que a pessoa JÁ GASTA no ofício que a coisa encurta (a.vivido[ofício],
   minutos recentes, memória ~65 min), vezes a fração que a coisa poupa, vezes o horizonte (varia com a calma, a idade e a fome), com desconto contínuo.
   Sem trabalho vivido nesse ofício, nenhum bônus: nada de poupança escrita de antemão. O bônus é limitado por 2·(1−exp(−b/2)) para não dominar as outras opções
   (a spec original dá ~18 por moinho contra opções de ~1; ver mensagem). cfg.poupanca=0 desliga; cfg.poupancaW (padrão .5) escala.
   OFÍCIOS: pesca (extract em cardume), cacar, lavoura (plantar/colher), moer (process com receita moer). Perda evitada (estrago) NÃO entra: a.rotLoss nunca é preenchido no motor. */
const Poupanca = (() => {
  'use strict';
  const POUPA = { covo: ['pesca', .35], cerco: ['pesca', .4], armadilha: ['cacar', .4], canal: ['lavoura', .3], moinho: ['moer', .5], forno: ['moer', .15] };
  const T = s => s.tot ??= {};
  function officeOf(t) {
    if (t.kind === 'extract') return t.r === 'p' ? 'pesca' : null;
    if (t.kind === 'hunt') return 'cacar';
    if (t.kind === 'plant' || t.kind === 'harvest') return 'lavoura';
    if (t.kind === 'process' && t.recipe?.op === 'moer') return 'moer';
    return null;
  }
  function lived(s, a, t) {
    if (s.cfg.poupanca === 0) return;
    const o = officeOf(t); if (!o) return;
    const v = a.vivido ??= {}; v[o] = (v[o] || 0) + (t.t || .3);
  }
  function minute(s) {
    if (s.cfg.poupanca === 0) return;
    for (const a of s.agents) if (a.vivido) for (const k in a.vivido) a.vivido[k] *= .985;
  }
  // horizonte em minutos e taxa de desconto por minuto, por pessoa
  function horizon(a) {
    const calm = a.traits?.calm ?? .5, age = a.adult ? 1 : .6, fed = (a.energy ?? 100) / 100 > .3 ? 1 : .5;
    return (15 + 55 * calm) * age * fed;
  }
  // bônus do valor de instalar `type`, em unidades de valor de decisão (já soft-cap)
  function bonus(s, a, type, ctx, share = 1) {
    if (s.cfg.poupanca === 0) return 0;
    const m = POUPA[type]; if (!m) return 0;
    const lived_ = a.vivido?.[m[0]] || 0; if (lived_ < .3) return 0;
    const perMin = lived_ / 65 * m[1]; // minutos poupados por minuto de jogo
    const H = Valor.segurancaOn(s)?Valor.horizonte(s,a):horizon(a), r = .03 + .05 * (1 - (a.traits?.calm ?? .5));
    const disc = (1 - Math.exp(-r * H)) / r;
    const saved = perMin * disc * ctx.work(1); // valor do trabalho poupado ao longo do horizonte
    const b = Math.max(0, saved) * (s.cfg.poupancaW ?? .5) * share;
    const out = 2 * (1 - Math.exp(-b / 2));
    if (out > .05) { const t = T(s); t.poupancaDecisoes = (t.poupancaDecisoes || 0) + 1; }
    return out;
  }
  const summary = s => ({ decisoes: (s.tot || {}).poupancaDecisoes || 0 });
  return { lived, minute, bonus, horizon, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Poupanca', ordem: 100, mod: Poupanca });