/* rodadas.js — As rodadas da iteração participativa como fala de gente (TC-11, #795; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §54.3 a 54.6).
   Antes runJfi fazia tudo num instante e por todos. Agora: só quem está perto participa; cada rodada gasta tempo de cada um; quem é pouco solidário
   pede acima da sua parte, e da segunda rodada em diante alguém cuidadoso pode cobrar explicação (doença, ferida, fome ou casa grande valem);
   sem explicação corta. Com gente com fome a paciência acaba antes de fechar, e o grupo vive com a diferença.
   Falta da #795: publicar o plano anterior, juntar por vizinhança, limites que crescem por rodada e votar entre planos.
   Sem s.rng. cfg.rodadas=0 desliga. Medidas: s.tot.rodada_*. */
var Rodadas = (() => {
  'use strict';
  const { max, min, hypot } = Math, PERTO = 260, FALA = 10, TETO = 1.1;
  const on = s => s.cfg.rodadas !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['rodada_' + k] = (t['rodada_' + k] || 0) + n };
  const presentes = (s, f, ms) => { const P = ms.filter(a => hypot(a.x - f.x, a.y - f.y) < PERTO); return P.length >= 2 ? P : null };
  const casa = a => max(1, a.household || 1);
  const explica = (a, ms) => !!(a.wound > .1 || Object.values(a.ills || {}).some(v => v > .2) || a.energy < 45 || casa(a) > 1.3 * ms.reduce((v, b) => v + casa(b), 0) / ms.length);
  const pede = a => 1 + max(0, .6 - (a.solidarity ?? .5));
  // Quanto da sua parte cada um leva nesta rodada (1 = a parte justa).
  function parte(s, a, ms, rodada) {
    const p = pede(a); if (rodada < 1 || p <= TETO || explica(a, ms)) return p;
    const cobra = ms.some(b => b !== a && (b.traits?.discipline ?? .5) > .5);
    if (!cobra) return p;
    if (rodada === 1) tally(s, 'cortado');
    return TETO;
  }
  const paciencia = (s, ms) => ms.filter(a => a.energy < 45).length * 3 > ms.length ? 3 : 6;
  function gasta(s, ms) { for (const a of ms) a.busyUntil = max(a.busyUntil || 0, s.frame) + FALA; tally(s, 'fala', ms.length * FALA) }
  return { on, presentes, explica, parte, paciencia, gasta, tally };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'rodadas', ordem: 300, mod: Rodadas });
