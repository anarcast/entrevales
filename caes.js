/* caes.js — Cão guardião (SPEC Sobrevivência S3, Issue #314). Lobo jovem amansado por encontros pacíficos com carne assada.
   AMANSAR (tarefa 'amansar'): oferecer .3 de carne assada a um lobo jovem, de dia. Cada encontro soma confiança (n.mansa, some devagar) e pode acabar em
     mordida, menos provável quanto mais manso. Com confiança cheia o lobo segue a pessoa e vira cão da casa. Lobo adulto não se deixa amansar.
   GUARDA: fica junto ao abrigo, ou ao fundo comum se lá estiver a maior parte da comida. Dá alarme e ajuda a resistir a quem não é da casa, afugenta parte
     das feras que atacam ao lado dele e, por isso, a casa gasta menos tempo de vigia (o valor da guarda cai com ele por perto).
   CUSTO: come carne ou peixe da casa. Quem não acha que ele vale a carne deixa de dar; com fome ele perde a confiança e volta a ser bravo.
   SABER (a.sabeCao): ninguém nasce sabendo. Nasce de quem tem carne assada na mão e um lobo jovem por perto; passa vendo alguém amansar ou um cão na casa alheia.
   cfg.caes=0 desliga. Medidas: s.tot.caoEncontros, caoMordidas, caes, caoFugiu, caoAviso, caoCarne. */
const Caes = (() => {
  'use strict';
  const { min, max, abs, hypot } = Math;
  const KINDS = new Set(['amansar']);
  const JOVEM = 14, CARNE = .3, HORIZ = 15, R = 95, COME = .015; // COME: carne por minuto que um cão gasta (medido em 22/12: saciedade cai .0225/min; 1 de carne dá 1,5)
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const near = (a, b, r) => abs(a.x - b.x) < r && abs(a.y - b.y) < r && dist(a, b) < r;
  const on = s => s.cfg.caes !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const dogs = s => s.caesL || [];
  const casa = (s, n, a) => a.cave === n.cao.home || n.tamer === a.id;
  // Carne assada que a pessoa tem à mão ou em casa.
  function roast(s, a) {
    let best = null, q = CARNE - 1e-6;
    for (const k of s.econ.KEYS) { const p = s.econ.GOODS[k].props; if (!p?.cooked || !p.proteinRot) continue; const v = (a.stock[k] || 0) + (a.cave.stock[k] || 0); if (v > q) { q = v; best = k; } }
    return best;
  }
  // Onde o cão fica: o abrigo ou o fundo da casa, o que guardar mais comida.
  function post(s, a) {
    const f = a.fund != null ? s.world.funds[a.fund] : null;
    return f?.built && near(f, a.cave, 260) && s.econ.foodOf(f.stock) > 1.5 * s.econ.foodOf(a.cave.stock) ? f : a.cave;
  }
  // O que um cão vale para a pessoa: perigo que sente e comida exposta a roubo, menos a carne que ele come (por HORIZ minutos).
  function worth(s, a) {
    const V = a.lastV || {}, W = s.world, risk = .5 * min(1, a.danger || 0) + .4 * min(2, a.threat || 0) + .12 * min(3, s.pol?.recentRaids || 0);
    const food = min(12, s.econ.foodOf(a.cave.stock)) * (V.f ?? .4);
    return max(0, HORIZ * (.12 * risk + .02 * min(1, risk) * food) - HORIZ * COME * (V.m ?? .5));
  }
  const has = (s, home) => dogs(s).some(n => !n.dead && n.cao?.home === home);
  function options(s, a, ctx) {
    if (!on(s) || !a.sabeCao || !a.adult || a.pregnant || Life.isNight(s) || !Life.canFight(a) || has(s, a.cave)) return;
    const k = roast(s, a); if (!k) return;
    const w = worth(s, a); if (w <= 0) return;
    let best = null, bv = 0;
    for (const n of s.world.animals) {
      if (n.dead || !n.wild || n.species !== 'lobo' || (n.age || 0) > JOVEM || !near(n, a, 420)) continue;
      const m = n.mansa || 0, risk = .3 * (1 - m) * (n.genes?.bold ?? .5);
      // O encontro vale a fração do caminho que ele anda; os que faltam ainda custarão carne, trabalho e risco.
      const v = w * .2 / max(.2, 1 - m) * (1 - risk) - risk * .8 * (ctx.V.f || .5) - CARNE * (ctx.V[k] ?? ctx.V.m ?? .5) - ctx.work(.25) - ctx.travel(n);
      if (v > bv) { bv = v; best = n; }
    }
    if (best) ctx.consider({ kind: 'amansar', site: best, k, t: .25, aim: { x: best.x, y: best.y } }, bv);
  }
  function finish(s, a, t) {
    const n = t.site;
    if (!n || n.dead || !n.wild || dist(a, n) > 110) { a.detail = 'O lobo não esperou.'; return 0; }
    const x = s.econ.use(a, t.k, CARNE); s.acc.input[t.k] = (s.acc.input[t.k] || 0) + x; if (x < CARNE * .8) return 0;
    tally(s, 'caoEncontros'); tally(s, 'caoCarne', x);
    n.food = min(1, (n.food ?? .5) + .3); n.prey = null; n.cool = max(n.cool || 0, 240);
    const bold = n.genes?.bold ?? .5;
    if (s.rng() < .3 * (1 - (n.mansa || 0)) * bold) {
      tally(s, 'caoMordidas'); a.detail = 'O lobo mordeu e fugiu.'; n.mansa = max(0, (n.mansa || 0) - .1);
      Life.hurt(s, a, 6 + 6 * s.rng(), 'lobo'); return 0;
    }
    n.mansa = min(1, (n.mansa || 0) + .2 + .08 * s.rng()); a.detail = 'Ofereceu carne assada a um lobo jovem, que aceitou.';
    for (const b of s.agents) if (b !== a && !b.dead && b.adult && !b.sabeCao && near(b, a, 90) && s.rng() < .25) b.sabeCao = 'viu';
    if (n.mansa >= .99) adopt(s, a, n);
    return 1;
  }
  function adopt(s, a, n) {
    const p = post(s, a);
    n.wild = false; n.leaving = false; n.night = false; n.prey = null; n.tamer = a.id; n.cao = { home: a.cave, desde: s.frame };
    n.pen = { kind: 'cao', x: p.x, y: p.y + 10, fence: 0, herderUntil: Infinity, uid: 'K' + n.uid, dead: false, guards: new Set(), claims: new Map() };
    Social.claim(s, a, n, 2); list(s); tally(s, 'caes'); (s.acc.tamed != null) && s.acc.tamed++;
    s.emit('tame', a.id, a.name + ' amansou um lobo jovem, que passou a guardar a casa.', 1, n.x, n.y);
  }
  function list(s) { s.caesL = s.world.animals.filter(n => n.cao && !n.dead && !n.wild); s.caesN = s.caesL.length; }
  const label = () => ['Oferecendo carne assada a um lobo jovem', 'tame'];
  const force = n => clamp((n.food ?? .5) / .4) * (.6 + .4 * clamp((n.age || 0) / 8));
  // Resistência que o cão soma a quem tenta tomar algo junto dele (social.js access).
  function resist(s, a, obj) {
    let v = 0;
    for (const n of dogs(s)) if (!n.dead && near(n.pen, obj, R) && !casa(s, n, a)) {
      const o = s.all[n.tamer]; if (o && (Life.kin(a, o) || a.group >= 0 && a.group === o.group)) continue;
      v += .45 * force(n);
    }
    return min(.9, v);
  }
  // Fera ao lado do cão (economy.js bite).
  function warns(s, beast, prey) {
    let miss = 1; for (const n of dogs(s)) if (!n.dead && near(n, prey, 110)) miss *= 1 - .55 * force(n);
    if (miss === 1 || s.rng() < miss) return false;
    tally(s, 'caoAviso'); return true;
  }
  // Quanto da vigia humana ainda faz falta no abrigo com o cão (economy.js, guarda do abrigo).
  const relief = (s, p) => { let k = 1; for (const n of dogs(s)) if (!n.dead && near(n.pen, p, R)) k *= 1 - .5 * force(n); return k; };
  // (O posto do cão não é cercado: cães não criam aqui; cada um é um lobo amansado.)
  // Matar o cão pela carne perde o que ele vale; o de outra casa ainda se defende.
  const keep = (s, a, n) => casa(s, n, a) ? 1 + worth(s, a) : 2;
  function minute(s) {
    if (!on(s)) return;
    const W = s.world;
    for (const n of W.animals) if (n.mansa && n.wild) { n.mansa *= .985; if (n.mansa < .05) n.mansa = 0; }
    list(s);
    for (const n of s.caesL) {
      let o = s.all[n.tamer];
      if (!o || o.dead) { o = s.agents.find(b => !b.dead && b.adult && b.cave === n.cao.home); if (o) { n.tamer = o.id; Social.claim(s, o, n, 1.5); } }
      if (!o) { free(s, n); continue; }
      n.cao.home = o.cave; const p = post(s, o); n.pen.x = p.x; n.pen.y = p.y + 10;
      if ((n.food ?? .5) < .55 && (o.energy > 30 || worth(s, o) > 1)) {
        const k = ['m', 'p'].concat(s.econ.KEYS.filter(k => s.econ.GOODS[k].props?.proteinRot && k !== 'm' && k !== 'p')).find(k => (o.stock[k] || 0) + (o.cave.stock[k] || 0) >= .2);
        if (k) { const x = s.econ.use(o, k, .2); s.acc.input[k] = (s.acc.input[k] || 0) + x; tally(s, 'caoCarne', x); n.food = min(1, (n.food ?? .5) + 1.5 * x); }
      }
      if ((n.food ?? .5) < .15) free(s, n);
    }
    for (const a of s.agents) {
      if (a.dead || !a.adult || a.sabeCao) continue;
      if (s.caesN && s.caesL.some(n => near(n, a, 70)) && s.rng() < .06) { a.sabeCao = 'viu'; continue; }
      if (Life.isNight(s) || !W.animals.some(n => n.species === 'lobo' && n.wild && !n.dead && (n.age || 0) <= JOVEM && near(n, a, 170)) || !roast(s, a)) continue;
      if (s.rng() < .06 * (s.cfg.innovation ?? 1) * (a.curiosity || .6)) { a.sabeCao = 'faisca'; s.emit('tinker', a.id, a.name + ' notou que um lobo jovem aceita carne assada.', 1); }
    }
  }
  function free(s, n) {
    n.wild = true; n.pen = null; n.cao = null; n.mansa = .3; n.food = max(.3, n.food ?? .3); for (const a of s.agents) a.claims.delete(n.uid); n.claims?.clear?.(); n.tamer = null;
    list(s); tally(s, 'caoFugiu');
  }
  function summary(s) { const t = s.tot || {}; return { caes: s.caesN || 0, amansados: t.caes || 0, encontros: t.caoEncontros || 0, mordidas: t.caoMordidas || 0, fugiram: t.caoFugiu || 0, avisos: t.caoAviso || 0, carne: +(t.caoCarne || 0).toFixed(1), sabem: s.agents.filter(a => !a.dead && a.sabeCao).length }; }
  return { KINDS, options, finish, label, minute, summary, resist, warns, relief, keep, worth, adopt, roast, free };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Caes', ordem: 100, mod: Caes });
