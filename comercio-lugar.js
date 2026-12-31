/* comercio-lugar.js — Levar o que sobra aqui para onde falta (MV-40; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §37). Só no mundo novo (cfg.mundo=2). cfg.comercioLugar=0 desliga.
   Lugares diferentes têm sobras diferentes. A troca em si é a de sempre (social.js); aqui entram três coisas:
     LEMBRAR   quem conversa ou troca com gente de outro lugar guarda o que havia de sobra lá e o que valia pouco ou muito.
     IR        com sobra em casa e notícia de que lá falta, a pessoa pode encher a bagagem e ir, se a viagem de verdade (ladeira, rio, estação) compensar.
     VOLTAR    viagem que não rendeu esfria a lembrança.
   Medidas em s.tot.cl_*. */
var ComercioLugar = (() => {
  'use strict';
  const { min, max, hypot, exp } = Math, FPM = 120, KINDS = new Set(['levarLonge']), on = s => !!s.world.novo && s.cfg.comercioLugar !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['cl_' + k] = (t['cl_' + k] || 0) + n };
  const LEVA = ['f', 'g', 'm', 'p', 'w', 's', 'a', 'j', 'l', 'q', 'n', 'i', 'z', 'cc', 'pe', 'la', 'al', 'r', 'y', 't', 'c', 'v'];
  const lugar = (s, h) => h.bioNovo ??= s.world.novo.bioma(h.x, h.y), tem = (a, k) => (a.stock[k] || 0) + (a.cave?.stock?.[k] || 0);
  // Encontro entre gente de lugares diferentes: cada um vê como o outro dá valor às coisas (lastV é a conta que cada pessoa já faz).
  function ouve(s, a, b) { if (!a.cave || !b.cave || a.cave === b.cave || hypot(a.cave.x - b.cave.x, a.cave.y - b.cave.y) < 260) return; const M = a.outros ??= new Map(), V = b.lastV; if (!V) return; const o = M.get(b.cave) || { v: {}, bio: lugar(s, b.cave), rende: 1 }; for (const k of LEVA) if (V[k] != null) o.v[k] = V[k]; o.em = s.frame; M.set(b.cave, o); if (M.size > 6) { let m = null; for (const [h, q] of M) if (!m || q.em < m[1].em) m = [h, q]; M.delete(m[0]) } }
  function trocou(s, a, b, r1, r2, q) { if (!on(s)) return; ouve(s, a, b); ouve(s, b, a); if (!a.cave || !b.cave) return; const x = lugar(s, a.cave), y = lugar(s, b.cave); tally(s, x === y ? 'mesmoLugar' : 'entreLugares'); if (x !== y) { tally(s, 'volume', q); const d = s.comLugar ??= {}; const k = [x, y].sort().join('|'); (d[k] ??= {}); for (const r of [r1, r2]) if (s.econ.GOODS[r]) d[k][r] = (d[k][r] || 0) + 1 } for (const p of [a, b]) if (p.levando) { const o = p.outros?.get(p.levando.h); if (o) o.rende = min(1.5, o.rende + .2); p.levando.vendeu = true } }
  function every10(s) {
    if (!on(s)) return; for (const a of s.agents) { const t = a.task; if (t?.kind === 'levarLonge' && !t.carregou && a.cave && hypot(a.x - a.cave.x, a.y - a.cave.y) < 70) { t.carregou = true; let q = 0; for (const k of t.bens) { const cabe = max(0, s.econ.hand(a) - s.econ.load(a.stock)), x = min(cabe, t.leva[k] || 0, a.cave.stock[k] || 0); if (x > .05) { a.cave.stock[k] -= x; a.stock[k] = (a.stock[k] || 0) + x; q += x } } tally(s, 'cargas', q); a.levando = { h: t.casa, em: s.frame, vendeu: false } } }
    if (s.frame % 60) return; for (const a of s.agents) { if (!a.adult) continue; for (const b of s.agents) if (b !== a && b.adult && Math.abs(a.x - b.x) < 60 && Math.abs(a.y - b.y) < 60 && s.rng() < .1) { ouve(s, a, b); break } if (a.levando && s.frame - a.levando.em > 8 * FPM) { const o = a.outros?.get(a.levando.h); if (o && !a.levando.vendeu) o.rende *= .6; a.levando = null } }
  }
  function options(s, a, x) {
    if (!on(s) || !a.adult || a.pregnant || !a.cave || !a.outros?.size || a.energy < 50 || Life.isNight(s) || a.levando || (a.id + s.frame / 10 | 0) % 6 || hypot(a.x - a.cave.x, a.y - a.cave.y) > 160) return; const cabe = max(0, s.econ.hand(a) - s.econ.load(a.stock)), V = x.V; let b = null;
    for (const [h, o] of a.outros) { if (s.frame - o.em > 40 * FPM || h.dead) continue; const B = []; for (const k of LEVA) { const q = tem(a, k); if (q > 1.2 && (o.v[k] || 0) > 1.35 * (V[k] || .05)) B.push([k, (o.v[k] || 0) - (V[k] || 0), q]) } if (!B.length) continue; let quero = 0; for (const k of LEVA) quero = max(quero, (V[k] || 0) - 1.2 * (o.v[k] || 9)); if (quero <= 0) continue; B.sort((p, q) => q[1] - p[1]); const leva = {}; let sobra = max(.5, cabe), g = 0; for (const [k, dv, q] of B.slice(0, 3)) { const z = min(sobra, .6 * q); leva[k] = z; sobra -= z; g += z * dv } const v = (g + .5 * min(2, g) * quero) * o.rende * .55 * exp(-(s.frame - o.em) / (30 * FPM)); if (!b || v > b.v) b = { v, h, leva, bens: Object.keys(leva) } }
    if (!b) return; const longe = typeof RelevoPoder !== 'undefined' && RelevoPoder.on(s) ? .0012 * max(0, RelevoPoder.custo(s, a.cave, b.h) - hypot(a.cave.x - b.h.x, a.cave.y - b.h.y)) : 0; x.consider({ kind: 'levarLonge', site: { x: b.h.x, y: b.h.y + 26, kind: 'spot', uid: 'levarLonge' }, casa: b.h, leva: b.leva, bens: b.bens, t: .4 }, b.v - x.work(.4) - 1.6 * x.travel(b.h) - longe);
  }
  function finish(s, a, t) { tally(s, 'viagens'); a.detail = 'Levou o que sobrava para outro lugar.'; for (const b of s.agents) if (b !== a && b.adult && b.cave === t.casa && hypot(a.x - b.x, a.y - b.y) < 170) { ouve(s, a, b); ouve(s, b, a) } return 1 }
  const label = () => ['Levando bens para outro lugar', 'walk'];
  return { on, KINDS, every10, options, finish, label, trocou, lugar };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'ComercioLugar', ordem: 113, mod: ComercioLugar });
