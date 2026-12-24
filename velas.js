/* velas.js — Velas de cera (SPEC Sobrevivência S12 + cera da #312; desenho em docs/planos/VELAS_S12.md).
   A vela (bem 'vz', ferramenta 'candle' em economy.js) sai de 0,3 de cera + 0,05 de algodão (RECIPES), pela mesma conta das outras peças: só nasce se o escuro pesa para alguém
   (use.candle em economy.js: lembrança de pavor, criança). Quem a leva e está fora do abrigo à noite a faz queimar: 6 min de jogo por vela, gastando o desgaste da unidade.
   Dentro do abrigo e de dia não queima. Luz: pavor.js a aceita como luz (lit) e fogueiras.js lightAt a conta com raio 35 (a tocha, 60). Apaga na chuva ao ar livre.
   Não afasta urso (só o braseiro afasta). Sem regra, rito nem comércio forçado. cfg.velas=0 desliga (nenhuma vela é feita nem conta como luz).
   Contadores s.tot.velaQueimada_min, velaApagada (a fabricação conta como qualquer peça: s.tot não tem contador próprio). Pesos são palpites meus. */
const Velas = (() => {
  'use strict';
  const FPM = 120, STEP = 10, BURN_MIN = 6;
  const T = s => s.tot ??= {};
  const near = (a, c) => Math.hypot(a.x - c.x, a.y - c.y) < 45;
  function every10(s) {
    if (s.cfg.velas === 0 || !Life.isNight(s)) return;
    const E = s.econ, t = T(s), chuva = a => (a.climate?.rain || 0) > .75;
    for (const a of s.agents) {
      if (a.dead || !a.cave || !(E.toolTier(a, 'candle') > 0) || near(a, a.cave)) continue;
      if (chuva(a) && s.rng() < .02) { E.wearTool(s, a, 'candle', 1); t.velaApagada = (t.velaApagada || 0) + 1; continue; }
      E.wearTool(s, a, 'candle', STEP / (BURN_MIN * FPM));
      t.velaQueimada_min = (t.velaQueimada_min || 0) + STEP / FPM;
    }
  }
  const summary = s => { const t = s.tot || {}; return { velaQueimada_min: +(t.velaQueimada_min || 0).toFixed(2), velaApagada: t.velaApagada || 0 } };
  return { every10, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Velas', ordem: 100, mod: Velas });