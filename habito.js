/* habito.js — Hábito cultural consolidado e reprovação do desvio (SPEC §13.2 sentido 2, #138, parcial).
   O hábito é derivado do que as pessoas FAZEM, sem lista prévia: a cada minuto cada adulto soma a tarefa em curso (a.task.kind, exceto dormir/comer/descansar/esperar)
   numa média móvel a.habito[kind] (parcela do tempo, α=.04; soma ≈ 1). Um grupo (≥3 membros adultos) tem hábito CONSOLIDADO em um tipo quando a parcela média dos membros
   nele passa de .12 e é ≥1,6× a parcela média na população inteira (é o que o grupo faz mais do que os outros). Quem tem nesse tipo menos que .25× a parcela do grupo
   é um desvio. Os colegas de grupo que o veem a <220 px (no máximo 3 por minuto por desviante) o observam com ok=false e peso w = .15·belicosidade, onde belicosidade =
   clamp(.8·(1−cul[5]) + .4·perigo) (abertura a estranhos e perigo vivido, do próprio observador); cultura aberta e sem perigo quase não reprova (excentricidade), fechada
   e em perigo reprova mais, e nos extremos o rancor (Social.grudge, +.5) acompanha. Sem rng. s.tot.habitoDesvios/habitoObs medem; s.habito {consolidados, desviantes}.
   cfg.habito=0 desliga. NÃO feito: sanção ou ostracismo formal, difusão do hábito por Life.influence, pacto→hábito (sentido 1), limiar .55 do SPEC (troquei por
   parcela relativa porque as parcelas somam 1). Os limiares .12/1,6/.25 e o peso .15 são palpites meus. */
const Habito = (() => {
  'use strict';
  const { min, max, hypot } = Math;
  const SKIP = /sleep|eat|rest|wait|drink|idle/i;
  const T = s => s.tot ??= {};
  function minute(s) {
    if (s.cfg.habito === 0) return;
    const adults = s.agents.filter(a => a.adult && !a.dead);
    for (const a of adults) {
      const h = a.habito ??= {}, k = a.task?.kind;
      for (const x in h) h[x] *= .96;
      if (k && !SKIP.test(k)) h[k] = (h[k] || 0) + .04;
      for (const x in h) if (h[x] < .004) delete h[x];
    }
    if (s.tick % 3) return;
    const tot = {}; let N = 0;
    for (const a of adults) { N++; for (const x in a.habito) tot[x] = (tot[x] || 0) + a.habito[x] }
    if (N < 6) return;
    let cons = 0, des = 0;
    for (const g of s.groups || []) {
      const mem = g.members.map(id => s.all[id]).filter(a => a?.adult && !a.dead);
      if (mem.length < 3) continue;
      const mean = {};
      for (const a of mem) for (const x in a.habito) mean[x] = (mean[x] || 0) + a.habito[x] / mem.length;
      for (const x in mean) {
        if (mean[x] < .12 || mean[x] < 1.6 * (tot[x] || 0) / N) continue;
        cons++;
        for (const a of mem) {
          if ((a.habito[x] || 0) >= .25 * mean[x]) continue;
          des++; T(s).habitoDesvios = (T(s).habitoDesvios || 0) + 1;
          let seen = 0;
          for (const b of mem) {
            if (b === a || seen >= 3 || hypot(a.x - b.x, a.y - b.y) > 220) continue;
            const bel = max(0, min(1, .8 * (1 - (b.cul?.[5] ?? .5)) + .4 * (b.danger || 0)));
            const w = .15 * bel; if (w < .01) continue;
            Social.observe(s, b, a.id, false, w); seen++;
            if (s.cfg.habitoSancao === 0) { if (bel > .8) Social.grudge?.(b, a.id, .5); }
            else {
              // Sanção proporcional (#138): gravidade do desvio sev (0..1) = quão abaixo do limiar a pessoa está; rancor e esfriamento do laço crescem com sev e com a belicosidade.
              const sev = max(0, min(1, 1 - (a.habito[x] || 0) / (.25 * mean[x])));
              if (bel * sev > .05) Social.grudge?.(b, a.id, .6 * bel * sev);
              if (bel > .4 && sev > .5) {
                const w0 = b.ties.get(a.id); if (w0) { b.ties.set(a.id, w0 * (1 - .04 * bel * sev)); T(s).habitoLaco = (T(s).habitoLaco || 0) + 1; }
              }
            }
            T(s).habitoObs = (T(s).habitoObs || 0) + 1;
          }
        }
      }
    }
    s.habito = { consolidados: cons, desviantes: des };
  }
  const summary = s => ({ ...(s.habito || {}), observacoes: (s.tot || {}).habitoObs || 0, lacosEsfriados: (s.tot || {}).habitoLaco || 0 });
  return { minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Habito', ordem: 100, mod: Habito });