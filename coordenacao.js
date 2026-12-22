/* coordenacao.js — Custo de escala (Carson, #177): perda informacional e de coordenação crescente em fundos grandes.
   Um fundo comum em que depositaram mais de 8 pessoas vivas (a.ledger[f.id].sum>0) perde, por hora, uma fração do estoque que cresce com o excesso de participantes:
   frac = .006·(1 − 1/(1 + (n−8)/8)) (n=16 → .003/h; n=24 → .004/h; assíntota .006/h). É o desencontro entre quem guarda, quem retira e o que falta de fato (perda por má alocação, estrago
   de quem ninguém vê): cada bem vai para s.acc.lost (conservação intacta) e s.tot.coordPerda. Não é imposto nem regra: nasce do tamanho. Fundo com zelador/conselho perde
   menos: ×.6 quando o fundo tem conselho ativo (Conselhos) — só se o módulo expõe `has`; sem ele, a perda é cheia. Sem s.rng. cfg.coordCusto=0 desliga; cfg.coordCusto escala a taxa.
   NÃO feito: o mesmo para oficinas e Estados (só fundos). Limiares são palpites meus. */
const Coordenacao = (() => {
  'use strict';
  const { max } = Math;
  const BASE = 8, RATE = .006;
  function size(s, f) {
    let n = 0;
    for (const a of s.agents) { if (a.dead) continue; const L = a.ledger?.[f.id]; if (!L) continue; let t = 0; for (const k in L.sum || {}) t += L.sum[k] || 0; if (t > 0) n++ }
    return n;
  }
  function minute(s) {
    const k0 = s.cfg.coordCusto ?? 1;
    if (k0 === 0 || s.tick % 60) return;
    const T = s.tot ??= {}; let tot = 0, big = 0;
    for (const f of s.world.funds) {
      if (!f.stock) continue;
      const n = size(s, f); if (n <= BASE) continue;
      big++;
      let frac = RATE * k0 * (1 - 1 / (1 + (n - BASE) / BASE));
      if (typeof Conselhos !== 'undefined' && Conselhos.has?.(s, f)) frac *= .6;
      for (const k in f.stock) { const x = max(0, f.stock[k]) * frac; if (x < 1e-9) continue; f.stock[k] -= x; s.acc.lost[k] = (s.acc.lost[k] || 0) + x; tot += x }
    }
    T.coordPerda = (T.coordPerda || 0) + tot; T.coordFundosGrandes = big;
  }
  const summary = s => ({ perda: +((s.tot || {}).coordPerda || 0).toFixed(3), fundosGrandes: (s.tot || {}).coordFundosGrandes || 0 });
  return { minute, size, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Coordenacao', ordem: 100, mod: Coordenacao });