/* querer.js — Vontade de fazer uma obra vira procura pelo material dela. Só no mundo novo (cfg.mundo=2). cfg.querer=0 desliga.
   Sem isto, quem tinha a ideia de uma cisterna sem ter pedra em casa nunca ia buscar pedra: o valor do material não sabia da obra.
   A conta é a de sempre para um bem que serve de meio: o que a obra renderia, já descontado o trabalho, dividido pelo material que falta. A vontade passa em três minutos se não for renovada.
   Uso: Querer.falta(s, a, {w, s}, ganho), chamado por quem ofereceria a obra se houvesse material. Medidas em s.tot.qr_*. */
var Querer = (() => {
  'use strict';
  const { min, max } = Math, FPM = 120, on = s => !!s.world.novo && s.cfg.querer !== 0, tem = (a, k) => (a.stock[k] || 0) + (a.cave?.stock?.[k] || 0);
  function falta(s, a, precisa, ganho) { if (!on(s) || !(ganho > 0)) return; let q = 0; for (const k in precisa) q += max(0, precisa[k] - tem(a, k)); if (!(q > .01) || q > 8) return; const v = min(4, ganho / q), Q = a.quer; if (Q && Q.ate > s.frame && Q.v > v && Q.para !== precisa) return; if (!Q) (s.tot ??= {}).qr_quis = (s.tot.qr_quis || 0) + 1; a.quer = { para: precisa, v, ate: s.frame + 3 * FPM } }
  function values(s, a, V, stock) { const Q = a.quer; if (!Q) return; if (Q.ate < s.frame) { a.quer = null; return } for (const k in Q.para) if (V[k] != null && tem(a, k) < Q.para[k]) V[k] += Q.v }
  return { on, falta, values };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Querer', ordem: 95, mod: Querer });
