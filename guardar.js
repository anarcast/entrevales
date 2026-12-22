/* guardar.js — Voltar ao abrigo só quando vale o caminho (Reforma 1, R1-12, Issue #517).
   Medido em 22/12 (3 sementes × 20 min): guardar tomava ~17% do tempo, e de 54% a 68% das idas terminavam num abrigo já lotado (cabem 8 no
   nível 0). A pessoa ia, não cabia nada, saía com a mesma carga e repetia na tarefa seguinte.
     • Quem sabe o que tem em casa só vai se o que CABE lá justifica a distância (WORTH por 60 px de ida; perto de casa, pouco já basta).
     • Mãos cheias e casa cheia: larga ali mesmo o que menos vale para si, na mesma quantia que antes se perdia depois de andar até o abrigo.
   A perda entra em acc.lost, como antes. cfg.guardarCarga=0 devolve o comportamento anterior. Sem s.rng.
   Medidas: s.tot.guardarPoupadas (idas evitadas), guardarLargado (unidades). A fuga de combate (3% a 5% do tempo) foi medida e não mudou: cada uma
   dura ~10 s de jogo e termina pela distância. */
const Guardar = (() => {
  'use strict';
  const { min, max, hypot } = Math, WORTH = .15, FULL = .3;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  function room(s, a) {
    const E = Economy, c = a.cave; let q = 0;
    for (const r of E.KEYS) q += (E.unit(r) ? .3 : 1) * (c.stock[r] || 0);
    return max(0, E.CAVE_CAP[c.level] + (c.store?.cap || 0) + (c.silo ? E.SILO_CAP : 0) - q);
  }
  // Decide se a ida que a regra antiga mandaria fazer vale a pena. 'hand' é quanto as mãos levam.
  function worth(s, a, ld, hand) {
    if (s.cfg.guardarCarga === 0) return true;
    const fits = min(ld, room(s, a)), d = hypot(a.x - a.cave.x, a.y - a.cave.y);
    if (fits >= min(1, max(FULL, WORTH * d / 60))) return true;
    tally(s, 'guardarPoupadas');
    if (fits < FULL && ld > hand * .75) drop(s, a, ld - hand * .75);
    return false;
  }
  function drop(s, a, over) {
    const E = Economy, V = a.lastV || {}, w = r => E.unit(r) ? .3 : 1;
    for (const r of E.KEYS.filter(r => a.stock[r] > 0).sort((p, q) => (V[p] || 0) / w(p) - (V[q] || 0) / w(q))) {
      if (over <= 1e-8) break;
      const x = E.whole(r, min(a.stock[r], over / w(r))); if (x <= 0) continue;
      a.stock[r] -= x; s.acc.lost[r] = (s.acc.lost[r] || 0) + x; over -= x * w(r); tally(s, 'guardarLargado', x);
    }
  }
  return { worth, room };
})();
