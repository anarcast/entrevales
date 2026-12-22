/* lavoura.js — Risco da lavoura, cerca antes de plantar e colheita urgente (SPEC Reforma Estrutural, Eixo 4 / RE-4, #376).
   Perda esperada de plantar sem cerca: p = clamp(.08 + .22·min(2,animais que comem lavoura a <350 px) + .1·min(3,perdas que a pessoa já viu), 0, .7) · (1 − proteção).
   Proteção = 1 se todos os lotes têm c.fence ≥ 1 (só a cerca segura o bicho, economy.js:449); posse reconhecida (a.claims) só tira o termo de gente (.06 sem posse).
   Não é trava: o valor de plantar é multiplicado por (1 − p), e o lote vazio ganha valor de cerca pela safra futura (p × safra esperada) para a cerca competir com o plantio.
   Risco de fogo: se a chuva da região está baixa (<.25) e há ≥3 árvores a <120 px do lote, o plantio perde até 25% do valor (limpar a vegetação seca fica para depois).
   Colheita: prioridade × (1 + maduro/(9·FPM)), onde maduro é o tempo que a lavoura já passou pronta (crop.ripe, que apodrece em 9·FPM).
   cfg.lavouraRisco=0 devolve o comportamento anterior. s.tot.lavouraRisco = vezes em que o risco mudou uma decisão de plantio. */
const Lavoura = (() => {
  'use strict';
  const FPMv = () => (typeof FPM !== 'undefined' ? FPM : 120);
  const on = s => s.cfg.lavouraRisco !== 0;
  function animalsNear(s, c) {
    let n = 0;
    for (const g of s.world.animals) {
      if (g.dead || !g.wild || Math.abs(g.x - c.x) > 350 || Math.abs(g.y - c.y) > 350) continue;
      if (Nature.SPECIES[g.species]?.crops) n++;
    }
    return n;
  }
  function risk(s, a, cells) {
    if (!on(s)) return 0;
    const cs = Array.isArray(cells) ? cells : [cells];
    const fenced = cs.every(c => (c.fence || 0) >= 1);
    let p = .06 + .12 * Math.min(2, animalsNear(s, cs[0])) + .07 * Math.min(3, a.perdaLavoura || 0);
    if (fenced) p = 0;
    else if (cs.every(c => a.claims.has(c.uid))) p = Math.max(0, p - .04);
    return Math.max(0, Math.min(.5, p));
  }
  function fireRisk(s, c) {
    if (!on(s)) return 0;
    const rain = typeof Climate !== 'undefined' && Climate.at ? Climate.at(s, c.x, c.y).rain : .5;
    if (rain >= .25) return 0;
    let n = 0;
    for (const t of s.world.trees) if (!t.removed && Math.abs(t.x - c.x) < 120 && Math.abs(t.y - c.y) < 120 && Math.hypot(t.x - c.x, t.y - c.y) < 120) n++;
    return n >= 3 ? .25 * (1 - rain / .25) : 0;
  }
  // multiplicador do valor de plantar nos lotes `cells` (1 = sem efeito)
  function plantFactor(s, a, cells) {
    if (!on(s)) return 1;
    // o risco pesa pela metade na decisão de plantar: a perda não é certa e a lavoura rende mesmo assim (não pode travar o primeiro plantio)
    const f = (1 - .5 * risk(s, a, cells)) * (1 - fireRisk(s, Array.isArray(cells) ? cells[0] : cells));
    if (f < .97) { const t = s.tot ??= {}; t.lavouraRisco = (t.lavouraRisco || 0) + 1; }
    return f;
  }
  // valor extra de cercar um lote vazio, onde se pretende plantar: a perda esperada evitada (em unidades de comida)
  function fenceWorth(s, a, o) {
    if (!on(s) || o.crop || !o.arable || (o.fence || 0) >= 1) return 0;
    const seed = (a.stock.f || 0) + (a.cave.stock.f || 0) + (a.stock.g || 0) + (a.cave.stock.g || 0);
    if (seed < .4) return 0;
    const b = s.econ.believed?.(a, o) || { fert: .9 };
    return risk(s, a, o) * (.55 + .4 * (b.fert ?? .9)) * (a.claims.has(o.uid) ? 1 : .5);
  }
  function harvestFactor(c) {
    const r = c?.crop?.ripe || 0;
    return 1 + Math.min(1, r / (9 * FPMv()));
  }
  function lost(s, planter) { const a = planter != null ? s.all[planter] : null; if (a) a.perdaLavoura = Math.min(6, (a.perdaLavoura || 0) + 1); }
  const decay = s => { for (const a of s.agents) if (a.perdaLavoura) a.perdaLavoura *= .9995; };
  const summary = s => ({ decisoesAlteradas: (s.tot || {}).lavouraRisco || 0 });
  return { risk, fireRisk, plantFactor, fenceWorth, harvestFactor, lost, summary, minute: (s) => { if (s.tick % 60 === 0) decay(s); } };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Lavoura', ordem: 100, mod: Lavoura });