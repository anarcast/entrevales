/* domar.js — Domar: corda e pasto (SPEC Reforma Estrutural, Eixo 5.4 / RE-8, #380; substitui o caminho do #162).
   CORDA: sem cercado, quem tem junco (j ≥ 1) prende o animal amansado a uma estaca junto ao abrigo (pen do tipo 'stake', registrada como objeto e reivindicada): gasta 1 j (input) só se a doma der certo.
     Bicho de estaca não cria (o par no cercado é o que cria). Cavalo já dispensava o cercado (economy.js).
   PASTO: bicho domesticado em pen sem cerca (fence<1, nem terra cercada ≥.5) pisa a lavoura em que está (chance .05/30 frames, −.25 de crescimento; vira perda lembrada em Lavoura);
     com a cerca ou com pastor de turno (kind 'pastorear', 2 min, pen.herderUntil) não pisa. O pastor é quem domou, que escolhe o turno se há lavoura em volta e vale o que ela vale.
   A isca saiu (Issue #518): nunca compensava, e o amansar já ocorre sem ela. Flags: cfg.domarCorda, cfg.pisoteio (0 desliga cada). Medidas: s.tot.estacas, s.tot.pisoteio, s.tot.pastorTurnos. */
const Domar = (() => {
  'use strict';
  const FPM = 120, SHIFT = 2, KINDS = new Set(['pastorear']);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const T = s => s.tot ??= {};
  const tally = (s, k, n = 1) => { const t = T(s); t[k] = (t[k] || 0) + n; };
  const stockOf = (a, k) => (a.stock[k] || 0) + (a.cave.stock[k] || 0);
  function options(s, a, ctx) {
    if (!a.adult) return;
    const V = ctx.V, W = s.world;
    // PASTOR
    if (s.cfg.pisoteio !== 0) {
      const seen = new Set();
      for (const n of W.animals) {
        if (n.dead || n.wild || !n.pen || n.tamer !== a.id || seen.has(n.pen)) continue;
        seen.add(n.pen);
        const p = n.pen; if (exposed(s, p) === false || p.herderUntil > s.frame || dist(a, p) > 500) continue;
        let crops = 0;
        for (const c of W.cells) if (c.crop && Math.abs(c.x - p.x) < 90 && Math.abs(c.y - p.y) < 90) crops++;
        if (!crops) continue;
        const v = .1 + .35 * Math.min(3, crops) * (V.g || .3) * 1.2 - ctx.work(SHIFT) - .4 * ctx.travel(p);
        if (v > 0) ctx.consider({ kind: 'pastorear', site: p, t: SHIFT }, v);
      }
    }
  }
  // o pen deixa o bicho pisar a lavoura? (sem cerca, sem pastor de turno)
  function exposed(s, p) {
    if (s.cfg.pisoteio === 0) return false;
    if ((p.fence || 0) >= 1) return false;
    if (p.kind === 'land' && typeof Lands !== 'undefined' && Lands.fenceStat?.(p).frac >= .5) return false;
    if (p.herderUntil > s.frame) return false;
    return true;
  }
  function finish(s, a, t) {
    if (t.kind === 'pastorear') {
      const p = t.site; if (!p || dist(a, p) > 160) return 0;
      p.herderUntil = s.frame + SHIFT * FPM; tally(s, 'pastorTurnos'); a.detail = 'Cuidou do pasto.'; return 0;
    }
    return 0;
  }
  const label = (s, a, t) => ['Cuidando do pasto', 'work'];
  // estaca (pen sem cercado) para o animal amansado: pen provisório até a doma dar certo
  function stakeOption(s, a) {
    if (s.cfg.domarCorda === 0 || stockOf(a, 'j') < 1) return null;
    return { kind: 'stake', pending: true, x: a.cave.x + 18, y: a.cave.y + 30, dead: false, fence: 0 };
  }
  function makeStake(s, a, pending) {
    const j = s.econ.use(a, 'j', 1); if (j < .9) { if (j > 0) { s.acc.input.j += j; } return null; }
    s.acc.input.j += j;
    const o = { uid: 'E' + (s.domarSerial = (s.domarSerial || 0) + 1), kind: 'stake', x: pending.x, y: pending.y, dead: false, fence: 0, owner: a.id, claims: new Map(), guards: new Set(), crew: 0 };
    s.register(o); tally(s, 'estacas'); return o;
  }
  function minute(s) {
    if (s.tick % 5) return;
    const W = s.world;
    if (s.cfg.pisoteio === 0) return;
    // pisoteio: a cada ~30 frames cada animal domesticado em pen exposto pode pisar a lavoura em que está
    for (const n of W.animals) {
      if (n.dead || n.wild || !n.pen || !exposed(s, n.pen)) continue;
      const c = W.cellAt(n.x, n.y); if (!c?.crop || (c.fence || 0) >= 1) continue;
      if (s.rng() < .05 * 5) {
        c.crop.growth -= .25; tally(s, 'pisoteio');
        if (typeof Reparacao !== 'undefined' && c.crop.planter != null && n.tamer != null && n.tamer !== c.crop.planter) Reparacao.offense(s, s.all[n.tamer], s.all[c.crop.planter], c, 0, 'lavoura'); // RE-12B (#390)
        if (c.crop.growth < 0) { if (typeof Lavoura !== 'undefined') Lavoura.lost(s, c.crop.planter); c.crop = null; }
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { estacas: t.estacas || 0, pisoteio: t.pisoteio || 0, pastorTurnos: t.pastorTurnos || 0 }; };
  return { KINDS, options, finish, label, minute, stakeOption, makeStake, exposed, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Domar', ordem: 100, mod: Domar });