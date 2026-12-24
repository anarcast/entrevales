/* pavor.js — Pavor no escuro (SPEC Sobrevivência S12, Issue #323).
   QUEM SENTE: à noite, quem está fora do abrigo, sem tocha, longe de fogueira acesa (75 px) e sem ninguém a 70 px. A cada 10 passos o pavor (a.pavor, 0 a 1)
     sobe, mais devagar em gente ousada e mais depressa em criança ou onde há perigo. Luz, companhia ou abrigo o desfazem em pouco tempo.
   O QUE FAZ: gasta energia, derruba a satisfação e, perto do máximo, pode dar um surto: a pessoa larga o que fazia, corre sem rumo por meio minuto e
     por mais um ou dois minutos pesa menos as normas ao tomar o que é dos outros (Social.raidCost).
   RESPOSTA: fica a lembrança (a.medoEscuro, some em ~10 min). Ela aumenta o valor de ter tocha e de acender ou manter fogueira nas contas que já
     existem, e faz evitar lugar longe no fim da tarde. Ninguém é obrigado a nada; fogo comum e ronda com tocha só aparecem se compensarem.
   cfg.pavor=0 desliga. Medidas: s.tot.pavorExposto (pessoa × 10 passos), surtos. */
const Pavor = (() => {
  'use strict';
  const { min, max, abs, hypot, cos, sin } = Math;
  const KINDS = new Set(['surto']);
  const FPM = 120, PERTO = 70;
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const on = s => s.cfg.pavor !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const lit = (s, a) => s.econ.toolTier(a, 'torch') > 0 || s.cfg.velas !== 0 && s.econ.toolTier(a, 'candle') > 0 || typeof Fogueiras !== 'undefined' && (Fogueiras.lightAt(s, a) || (s.hearths || []).some(h => !h.dead && h.lit && dist(h, a) < 75));
  const home = (s, a) => dist(a, a.cave) < 45 || a.task?.kind === 'sleep' && a.task.phase === 'work' || s.world.funds.some(f => f.shelter > 0 && dist(f, a) < 60);
  const alone = (s, a) => !s.agents.some(b => b !== a && !b.dead && abs(b.x - a.x) < PERTO && abs(b.y - a.y) < PERTO && dist(a, b) < PERTO);
  const exposed = (s, a) => !home(s, a) && alone(s, a) && !lit(s, a);
  function every10(s) {
    if (!on(s)) return;
    const night = Life.isNight(s);
    for (const a of s.agents) {
      if (a.dead || !a.cave) continue;
      if (!night || !exposed(s, a)) { if (a.pavor) { a.pavor *= .75; if (a.pavor < .02) a.pavor = 0; } continue; }
      tally(s, 'pavorExposto');
      a.pavor = min(1, (a.pavor || 0) + .08 * (1.2 - .6 * (a.boldness ?? .5)) * (a.adult ? 1 : 1.3) * (1 + .5 * (a.danger || 0)));
      a.medoEscuro = max(a.medoEscuro || 0, a.pavor);
      a.energy = max(0, a.energy - .12 * a.pavor); a.sat = max(0, (a.sat ?? 50) - .1 * a.pavor);
      if (a.pavor > .75 && a.adult && !(a.surtoUntil > s.frame) && s.rng() < .12) {
        a.surtoUntil = s.frame + FPM * (1 + s.rng()); a.correUntil = s.frame + FPM / 2; a.pavor = .4; tally(s, 'surtos');
        if (a.task) { s.release?.(a, a.task); a.task = null; } a.queue.length = 0;
        s.emit('night', a.id, a.name + ' entrou em pânico no escuro e saiu correndo.', 0);
      }
    }
  }
  // Corrida sem rumo (economy.js choose).
  function flee(s, a) {
    const W = s.world;
    for (let k = 0; k < 6; k++) {
      const g = s.rng() * 6.283, x = clamp(a.x + 90 * cos(g), 25, W.w - 25), y = clamp(a.y + 90 * sin(g), 45, W.h - 25);
      if (W.bank(x, y) > 20) return { kind: 'surto', site: null, t: 0, dur: 6, dest: { x, y }, main: true };
    }
    return { kind: 'surto', site: null, t: 0, dur: 20, main: true };
  }
  const fleeing = (s, a) => a.correUntil > s.frame;
  // Peso das normas durante o surto (social.js raidCost).
  const norm = (s, a) => a.surtoUntil > s.frame ? .35 : 1;
  // Quanto a lembrança do escuro pesa na vontade de luz (fogueiras.js fireNeed e economy.js use.torch).
  const need = (s, a) => on(s) ? .5 * (a.medoEscuro || 0) : 0;
  // Ir longe no fim da tarde ou à noite, sem tocha, custa o medo de voltar no escuro (economy.js consider).
  const late = (s, a, o) => on(s) && o.site?.x != null && (Life.isDusk(s) || Life.isNight(s)) && !s.econ.toolTier(a, 'torch') ? .6 * a.medoEscuro * min(1, dist(a.cave, o.site) / 300) : 0;
  function minute(s) { if (on(s)) for (const a of s.agents) if (a.medoEscuro) { a.medoEscuro *= .9; if (a.medoEscuro < .02) a.medoEscuro = 0; } }
  const finish = () => 0, label = () => ['Correndo no escuro, em pânico', 'walk'];
  function summary(s) { const L = s.agents.filter(a => !a.dead); return { comMedo: L.filter(a => a.medoEscuro > .2).length, medoMedio: +(L.reduce((v, a) => v + (a.medoEscuro || 0), 0) / max(1, L.length)).toFixed(3), exposicaoMin: +((s.tot?.pavorExposto || 0) / 12).toFixed(1), surtos: s.tot?.surtos || 0 }; }
  return { KINDS, every10, minute, finish, label, flee, fleeing, norm, need, late, exposed, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Pavor', ordem: 100, mod: Pavor });
