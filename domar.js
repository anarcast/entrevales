/* domar.js — Domar em três estágios: isca, corda e pasto (SPEC Reforma Estrutural, Eixo 5.4 / RE-8, #380; substitui o caminho do #162).
   ISCA (kind 'isca'): deixar comida (.5 de fruta ou grão, lançada em s.acc.input) perto de um animal bravo domesticável soma .20 à familiaridade n.fam (0..1, cai ~1%/5 min);
     no momento de domar, a chance sobe .6·n.fam (economy.js). A opção vale a parte da vantagem de domar que a familiaridade compra, menos comida, trabalho e viagem.
   CORDA: sem cercado, quem tem junco (j ≥ 1) prende o animal amansado a uma estaca junto ao abrigo (pen do tipo 'stake', registrada como objeto e reivindicada): gasta 1 j (input) só se a doma der certo.
     Bicho de estaca não cria (o par no cercado é o que cria). Cavalo já dispensava o cercado (economy.js).
   PASTO: bicho domesticado em pen sem cerca (fence<1, nem terra cercada ≥.5) pisa a lavoura em que está (chance .05/30 frames, −.25 de crescimento; vira perda lembrada em Lavoura);
     com a cerca ou com pastor de turno (kind 'pastorear', 2 min, pen.herderUntil) não pisa. O pastor é quem domou, que escolhe o turno se há lavoura em volta e vale o que ela vale.
   Flags: cfg.domarIsca, cfg.domarCorda, cfg.pisoteio (0 desliga cada). Medidas: s.tot.iscas, s.tot.estacas, s.tot.pisoteio, s.tot.pastorTurnos. */
const Domar = (() => {
  'use strict';
  const FPM = 120, SHIFT = 2, KINDS = new Set(['isca', 'pastorear']);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const T = s => s.tot ??= {};
  const tally = (s, k, n = 1) => { const t = T(s); t[k] = (t[k] || 0) + n; };
  const stockOf = (a, k) => (a.stock[k] || 0) + (a.cave.stock[k] || 0);
  function baseChance(s, a, n) {
    const SP = Nature.SPECIES[n.species] || {};
    return Math.min(.9, .55 * s.econ.sk(a, 'h') / (SP.difficulty || 1) * (SP.ride ? 1.5 : 1));
  }
  function options(s, a, ctx) {
    if (!a.adult) return;
    const V = ctx.V, W = s.world;
    // ISCA
    if (s.cfg.domarIsca !== 0 && (stockOf(a, 'f') >= .8 || stockOf(a, 'g') >= .8) && (a.energy ?? 100) > 35) {
      let best = null, bv = 0;
      for (const n of W.animals) {
        if (n.dead || !n.wild || Math.abs(n.x - a.x) > 380 || Math.abs(n.y - a.y) > 380) continue;
        const SP = Nature.SPECIES[n.species]; if (!SP?.tame || (n.fam || 0) >= .8) continue;
        const d = SP.difficulty || 1;
        const alive = (SP.milk ? .5 * V.m : 0) + (SP.eggs ? .45 * V.m : 0) + (SP.draft ? .35 * (V.w + V.s) : 0) + (SP.ride ? .9 * (V.m + .6 * V.f) : 0);
        const vt = .55 * s.econ.sk(a, 'h') / d * (V.m * 1.3 + alive);
        const pb = baseChance(s, a, n);
        const gain = Math.min(.6 * vt, vt * (.6 * .2) / Math.max(.15, pb));
        const v = gain - ctx.work(.3) - .5 * (V.f || .2) - ctx.travel(n);
        if (v > bv) { bv = v; best = n; }
      }
      if (best) ctx.consider({ kind: 'isca', site: best, t: .3 }, bv);
    }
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
    if (t.kind === 'isca') {
      const n = t.site;
      if (!n || n.dead || !n.wild || dist(a, n) > 140) return 0;
      const bait = stockOf(a, 'f') >= .5 ? 'f' : stockOf(a, 'g') >= .5 ? 'g' : null; if (!bait) return 0;
      const x = s.econ.use(a, bait, .5); s.acc.input[bait] += x;
      n.fam = Math.min(1, (n.fam || 0) + .2); tally(s, 'iscas');
      a.detail = 'Deixou comida para ' + Nature.animalName(n) + ' se acostumar.'; return 0;
    }
    if (t.kind === 'pastorear') {
      const p = t.site; if (!p || dist(a, p) > 160) return 0;
      p.herderUntil = s.frame + SHIFT * FPM; tally(s, 'pastorTurnos'); a.detail = 'Cuidou do pasto.'; return 0;
    }
    return 0;
  }
  const label = (s, a, t) => [t.kind === 'isca' ? 'Deixando isca para um bicho bravo' : 'Cuidando do pasto', 'work'];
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
  function tamedChance(n) { return .6 * (n.fam || 0); }
  function minute(s) {
    if (s.tick % 5) return;
    const W = s.world;
    for (const n of W.animals) if (n.fam) n.fam *= .99;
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
  const summary = s => { const t = s.tot || {}; return { iscas: t.iscas || 0, estacas: t.estacas || 0, pisoteio: t.pisoteio || 0, pastorTurnos: t.pastorTurnos || 0 }; };
  return { KINDS, options, finish, label, minute, stakeOption, makeStake, tamedChance, exposed, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Domar', ordem: 100, mod: Domar });