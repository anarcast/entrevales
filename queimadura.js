/* queimadura.js — Fogo que fere (SPEC §26.1, #66): queimadura, pânico, terra queimada e incêndio de celeiro.
   - Queimadura: quem fica a <30 px de uma árvore em chamas pode se queimar (chance .25/min): hp, ferida (Health.wound) e `a.burnedUntil`
     (25 min) durante os quais o trabalho rende 40% menos (custo ×1,67 em economy.js: work). Ervas na mão (z, v, i) aceleram a cura (-5 min por dose de .1).
   - Pânico: à noite, quem está a <150 px de um incêndio e não é combatente foge: `a.panicUntil` (3 min), trabalho custa ×1,5 (postos desorganizados).
   - Terra queimada: burnCrop(s,culpado,célula) destrói a lavoura, deixa cinza e bloqueia replantio por 15 min (c.noPlantUntil).
   - Celeiro: burnGranary(s,culpado,alvo,acelerante) destrói parte do estoque do fundo/abrigo (acelerante ≥.5 = nível 4: tudo).
   Quem chama burnCrop/burnGranary é o ataque (exercito/social); sem chamador, só queimadura e pânico agem. cfg.burnInjury=0 desliga tudo. Sem s.rng no caminho de não-exposição. */
const Queimadura = (() => {
  'use strict';
  const FPM = 120, min = Math.min, max = Math.max;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const T = s => s.tot ??= {};
  const tally = (s, k, n = 1) => { const t = T(s); t[k] = (t[k] || 0) + n };
  function burn(s, a, src) {
    a.burnedUntil = max(a.burnedUntil || 0, s.frame + 25 * FPM);
    if (typeof Life !== 'undefined' && Life.hurt) Life.hurt(s, a, 6, 'queimadura', src?.firedBy ?? null);
    if (typeof Health !== 'undefined' && Health.wound) Health.wound(s, a, 6);
    tally(s, 'burns');
    if (s.rng() < .4) s.emit('attack', a.id, a.name + ' se queimou no incêndio.', 3, a.x, a.y);
  }
  function minute(s) {
    if (s.cfg.burnInjury === 0 || !s.fires?.length) {
      if (s.cfg.burnInjury !== 0) for (const a of s.agents) if (a.burnedUntil > s.frame) heal(s, a);
      return;
    }
    const night = typeof Life !== 'undefined' && Life.isNight(s);
    for (const a of s.agents) {
      if (a.dead) continue;
      let near = Infinity, src = null;
      for (const t of s.fires) { const d = dist(a, t); if (d < near) { near = d; src = t } }
      if (near < 30 && !(a.burnedUntil > s.frame) && s.rng() < .25) burn(s, a, src);
      if (night && near < 150 && !a.soldier && !a.fighter && !(a.panicUntil > s.frame)) { a.panicUntil = s.frame + 3 * FPM; tally(s, 'panic') }
      if (a.burnedUntil > s.frame) heal(s, a);
    }
  }
  function heal(s, a) {
    for (const k of ['z', 'v', 'i', 'pp']) {
      const have = (a.stock[k] || 0) + (a.cave?.stock?.[k] || 0);
      if (have >= .1) { const x = s.econ.use(a, k, .1); s.acc.input[k] = (s.acc.input[k] || 0) + x; a.burnedUntil -= 5 * FPM; tally(s, 'burnHealed'); return }
    }
  }
  function burnCrop(s, culprit, cell) {
    if (s.cfg.burnInjury === 0 || !cell?.crop) return 0;
    const lost = (cell.crop.yield || 0) * (cell.crop.growth >= 1 ? 1 : cell.crop.growth);
    cell.crop = null; cell.ash = max(cell.ash || 0, .6); cell.noPlantUntil = s.frame + 15 * FPM;
    tally(s, 'cropsBurned'); tally(s, 'cropBurnedYield', lost);
    if (s.acc) s.acc.burned = (s.acc.burned || 0) + lost;
    s.emit('fire', culprit?.id ?? null, 'Uma lavoura foi queimada e a terra ficou em cinza.', 2, cell.x, cell.y);
    return lost;
  }
  function burnGranary(s, culprit, target, accel = 0) {
    if (s.cfg.burnInjury === 0 || !target?.stock) return 0;
    const frac = accel >= .5 ? 1 : .35 + .5 * accel; let lost = 0;
    for (const k of Object.keys(target.stock)) { const x = (target.stock[k] || 0) * frac; if (x > 0) { target.stock[k] -= x; lost += x; if (s.acc?.lost) s.acc.lost[k] = (s.acc.lost[k] || 0) + x } }
    tally(s, 'granaryBurned'); tally(s, 'granaryBurnedAmt', lost);
    if (s.acc) s.acc.burned = (s.acc.burned || 0) + lost;
    s.emit('fire', culprit?.id ?? null, 'Um celeiro ardeu' + (accel >= .5 ? ' em chamas altas, sem salvar nada.' : '.'), 2, target.x, target.y);
    return lost;
  }
  const summary = s => { const t = s.tot || {}; return { queimados: t.burns || 0, panico: t.panic || 0, curados: t.burnHealed || 0, lavourasQueimadas: t.cropsBurned || 0, celeirosQueimados: t.granaryBurned || 0 } };
  return { minute, burn, burnCrop, burnGranary, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Queimadura', ordem: 100, mod: Queimadura });