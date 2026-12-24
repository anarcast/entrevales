/* cera.js — Cera e própolis da colmeia; coleta destrutiva (SPEC Sobrevivência S1, #312, parcial).
   Ao tirar mel de uma colmeia (technic.js extract, res 'i'), sai também cera (ce, .3 por unidade de mel) e um pouco de própolis (pp, .06). A colmeia SILVESTRE (sem apiário)
   sofre coleta destrutiva: com chance .25 (.12 se o agente leva tocha/fumaça), a colônia morre: estoque vai a 0, o máximo cai à metade e a regeneração a 40%. O apiário
   (d.apiary, apiario.js) nunca é destruído e rende cera em dobro. Fumaça: tocha na mão (toolTier torch) reduz a chance destrutiva e a picada (a picada já existe).
   A cera produzida entra por E.produce (conservação normal). Própolis em ferida reduz infecção: queimadura.js a usa na cura da queimadura (a mesma cura das ervas, −5 min); health.js NÃO foi alterado.
   cfg.cera=0 desliga (só mel, como antes). Contadores s.tot.ceraProduzida, propolisProduzida, colmeiasMortas. Fogueira acesa a até 150 px da colmeia também conta como fumaça (cfg.ceraFumaca=0 desliga; contador colmeiaFumacaFogueira). NÃO feito: velas (S12),
   manutenção do apiário, uso em health.js. Os pesos são palpites meus. */
const Cera = (() => {
  'use strict';
  const T = s => s.tot ??= {};
  const fogoPerto = (s, d) => s.cfg.ceraFumaca !== 0 && typeof Fogueiras !== 'undefined' && s.cfg.fogueiras !== 0 && Fogueiras.lit(s).some(h => Math.hypot(h.x - d.x, h.y - d.y) < 150);
  function harvest(s, a, d, n) {
    if (s.cfg.cera === 0 || !d || d.res !== 'i' || !(n > 0)) return;
    const E = s.econ, t = T(s), mult = d.apiary != null ? 2 : 1;
    const w = E.produce(s, a, 'ce', .3 * n * mult), p = E.produce(s, a, 'pp', .06 * n * mult);
    t.ceraProduzida = (t.ceraProduzida || 0) + w; t.propolisProduzida = (t.propolisProduzida || 0) + p;
    if (d.apiary == null) {
      // Fumaça: tocha na mão ou fogueira acesa por perto (<= 150 px da colmeia) acalma as abelhas (#312). cfg.ceraFumaca=0 só conta a tocha, como antes.
      const fogo = fogoPerto(s, d);
      const smoke = E.toolTier(a, 'torch') > 0 || fogo;
      if (fogo) t.colmeiaFumacaFogueira = (t.colmeiaFumacaFogueira || 0) + 1;
      if (s.rng() < (smoke ? .12 : .25)) {
        d.stock = 0; d.max *= .5; d.regen = (d.regen || .05) * .4;
        t.colmeiasMortas = (t.colmeiasMortas || 0) + 1;
        a.detail += ' A colmeia não se recuperou da coleta.';
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { cera: +(t.ceraProduzida || 0).toFixed(2), propolis: +(t.propolisProduzida || 0).toFixed(2), colmeiasMortas: t.colmeiasMortas || 0 } };
  return { harvest, summary, fogoPerto };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Cera', ordem: 100, mod: Cera });