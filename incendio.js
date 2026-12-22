/* incendio.js — Julgamento de incêndio criminoso (SPEC §27.4–27.5, Issue #58).
   Antes, quem ateava fogo onde não devia só sofria rancor e má fama (Social.arson); nunca era julgado nem multado.
   Agora, logo depois do fogo, Incendio.trial decide se há caso:
   - não há caso para queimada controlada na própria terra, nem para fogo sem dono, sem lei local e sem promessa de não queimar;
   - a culpa precisa de prova (TC de mensuração): ao menos uma testemunha num raio de 220 px. Sob seca forte (s.dryAt ≥ 1,6)
     presume-se desastre natural, e são precisas duas testemunhas. Sem prova, nada acontece (conta como não provado);
   - provado, o caso vai ao mesmo tribunal das outras infrações (Polity.offense): quem cobra é o juiz do grupo, a vítima ou um
     vizinho que sustenta a regra de multas; reincidência dobra a multa e pode expulsar. Nada aqui inventa juiz nem pena nova.
   Quem viu ou sofreu o fogo guarda a lembrança (a.fireSeen, esmaece com o tempo); polity.js usa isso, numa linha, para
   pesar o voto na lei local "não atear fogo perto do fundo" (votos locais preventivos).
   cfg.arsonTrial=0 desliga tudo (volta ao comportamento antigo). Contadores em s.tot.arson*. Não usa s.rng. */
const Incendio = (() => {
  'use strict';
  const T = s => s.tot ??= {};
  const tally = (s, k) => { const t = T(s); t[k] = (t[k] || 0) + 1 };
  const on = s => (s.cfg.arsonTrial ?? 1) > 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // Lembrança do fogo: 1 ao ver/sofrer, cai pela metade a cada ~20 min.
  function remember(s, a, w) { a.fireSeen = (a.fireSeen || 0) * Math.pow(.5, (s.frame - (a.fireSeenAt || s.frame)) / 2400) + w; a.fireSeenAt = s.frame }
  function seen(s, a) { return a.fireSeen ? a.fireSeen * Math.pow(.5, (s.frame - (a.fireSeenAt || s.frame)) / 2400) : 0 }
  // info: {safe, prohibited, victim} vindos de Social.arson.
  function trial(s, a, tree, info) {
    if (!on(s) || !a || !tree || info.safe) return;
    const victim = info.victim && info.victim !== a && !info.victim.dead ? info.victim : null;
    if (!victim && !info.prohibited) return;
    tally(s, 'arsonCase');
    const wit = s.agents.filter(b => b !== a && !b.dead && b.adult && dist(b, tree) <= 220);
    for (const b of wit) remember(s, b, .6);
    if (victim) remember(s, victim, 1);
    const dry = typeof s.dryAt === 'function' ? s.dryAt(tree) : 1;
    if (wit.length < (dry >= 1.6 ? 2 : 1)) { tally(s, 'arsonUnproven'); return }
    tally(s, 'arsonTried');
    const before = s.acc.fines || 0, refused = s.pol?.refused || 0;
    if (typeof Polity !== 'undefined') Polity.offense(s, a, victim, tree, { arson: true });
    if ((s.acc.fines || 0) > before) tally(s, 'arsonFined');
    else if ((s.pol?.refused || 0) > refused) tally(s, 'arsonRefused');
  }
  // Peso extra no voto da lei local contra fogo: quem viu ou sofreu incêndio recente.
  function voteWeight(s, a) { return on(s) ? .25 * Math.min(1, seen(s, a)) : 0 }
  function summary(s) { const t = T(s); return { casos: t.arsonCase || 0, naoProvados: t.arsonUnproven || 0, julgados: t.arsonTried || 0, multados: t.arsonFined || 0, recusados: t.arsonRefused || 0 } }
  return { trial, voteWeight, summary, seen };
})();
