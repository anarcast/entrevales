/* flechasfogo.js — Flechas incendiárias contra obra de defesa (SPEC §26.3, #64).
   Quem ataca (saque) uma caverna ou fundo defendido por muro/portão/armadilhas (s.wallAt>0), tem arco (toolTier bow>0) e leva resina (rs>=.2), pode lançar flechas de resina acesa
   de longe, por trás da muralha: gasta .2 de resina (s.acc.input), reduz a defesa de obra em 45% neste saque e queima as cargas das armadilhas a menos de 45 px (cada uma perde 1).
   Só vale quando compensa: reduz a resistência em pelo menos .05. Contadores s.tot.flechaFogo, flechaResina. cfg.flechaFogo=0 desliga. Sem s.rng.
   NÃO feito: incendiar casas e cercados diretamente, nem óleo (não existe como bem). Limiares são palpites meus. */
const FlechaFogo = (() => {
  'use strict';
  const { hypot, max } = Math;
  function apply(s, a, site, res) {
    if (s.cfg.flechaFogo === 0 || !s.wallAt || !site || site.kind === 'agent') return res;
    const wall = s.wallAt(site);
    if (!(wall > 0.1) || s.econ.toolTier(a, 'bow') <= 0 || ((a.stock.rs || 0) + (a.cave?.stock.rs || 0)) < .2) return res;
    const cut = .45 * wall; if (cut < .05) return res;
    const x = s.econ.use(a, 'rs', .2); if (x <= 0) return res;
    s.acc.input.rs = (s.acc.input.rs || 0) + x;
    for (const w of s.works) if (w.done && w.charges != null && hypot(w.x - site.x, w.y - site.y) < 45) w.charges = max(0, w.charges - 1);
    const T = s.tot ??= {}; T.flechaFogo = (T.flechaFogo || 0) + 1; T.flechaResina = (T.flechaResina || 0) + x;
    return max(0, res - cut);
  }
  const summary = s => ({ ataques: (s.tot || {}).flechaFogo || 0, resina: +((s.tot || {}).flechaResina || 0).toFixed(2) });
  return { apply, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'FlechaFogo', ordem: 100, mod: FlechaFogo });