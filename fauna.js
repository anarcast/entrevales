/* fauna.js — Bicho miúdo, carcaça, lar, bando, matilha, rastro e medo (MV-21 a MV-23, #928 a #930; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §22 a §25).
   Só no mundo novo (cfg.mundo=2). cfg.fauna=0 desliga tudo.
     MIÚDO     cada lote guarda camundongo, preá, lagarto e sapo como um estoque de 0 a 1, que vive do capim e da moita e se espalha para o vizinho. Segura a fera pequena quando falta presa grande; gente em aperto também pega.
     CARCAÇA   o que a fera não comeu, e o bicho que morreu sozinho, fica no chão: atrai fera, alimenta quem chegar cedo, adoece quem comer tarde e aduba o lote.
     LAR       cada bicho anda em volta de um lugar, que muda devagar para onde há comida e sossego. No frio o rebanho desce, no calor sobe; na seca vai para perto da água.
     MATILHA   lobos perto uns dos outros perseguem a mesma presa.
     RASTRO    quem passa deixa pegada, que dura mais na neve e na lama e some na chuva. Quem tem prática de caça lê o rastro e sabe para onde o bicho foi.
     MEDO      espécie muito caçada foge de mais longe e passa a andar de noite; sem caça, amansa de novo. O filhote fica na toca, e quem a acha escolhe pegar já ou esperar.
     SUMIR     acaba o casal que surge do nada: bicho só chega pela borda de terra do mapa, se o lugar servir.
   Medidas em s.tot.fa_*. */
var Fauna = (() => {
  'use strict';
  const { min, max, abs, hypot, floor, round, cos, sin } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['miudo', 'carnica', 'filhote']);
  const on = s => !!s.world.novo && s.cfg.fauna !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['fa_' + k] = (t['fa_' + k] || 0) + n }, SP = n => Nature.SPECIES[n.species] || {}, DIETA = n => Nature.DIET[n.species];
  const teto = c => c.arable && c.vegMax0 !== 0 ? cl(.15 + .55 * min(1, (c.veg || 0) / (c.vegMax || 1)) + .4 * (c.moita || 0) - (c.neve >= 2 ? .3 : 0)) : 0;
  function init(s) { if (!on(s)) return; s.fauna = { carcacas: [], medo: {}, tocas: [], serial: 0 }; for (const c of s.world.cells) c.miudo = .7 * teto(c); for (const n of s.world.animals) n.lar = { x: n.x, y: n.y } }
  // ---------- Bicho miúdo ----------
  function miudo(s) {
    const W = s.world, C = W.cells, fila = new Float32Array(C.length); for (const c of C) if (c.miudo > .15 && c.arable) { const v = C[c.id + (s.rng() < .5 ? 1 : -1) * (s.rng() < .5 ? 1 : W.cols)]; if (v?.arable && v.miudo < c.miudo) { const x = .06 * (c.miudo - v.miudo); fila[c.id] -= x; fila[v.id] += x } }
    let soma = 0, k = 0; for (const c of C) { if (!c.arable) continue; const T = teto(c), m = c.miudo + fila[c.id]; c.miudo = cl(m + .16 * m * (1 - m / max(.05, T))); soma += c.miudo; k++ } s.tot.fa_miudo = soma / max(1, k);
    // Fera pequena e grande completam com miúdo: rende pouco para corpo grande.
    for (const n of W.animals) { if (n.dead || !n.wild || n.hibernating || !(SP(n).predator || DIETA(n) === 'onivoro') || (n.food ?? .7) > .8) continue; const c = W.cellAt(n.x, n.y); let q = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = C[(c.r + j) * W.cols + c.c + i]; if (!v?.arable || abs(v.c - c.c) > 1) continue; const x = min(.05, .22 * v.miudo); v.miudo -= x; q += x } n.food = min(1, (n.food ?? .7) + .22 * q / Math.sqrt(SP(n).hp || 1)); if (q > .02) tally(s, 'miudoComido', q) }
  }
  // ---------- Carcaça ----------
  function carcaca(s, n, parte) { const m = parte * (n.meat || 0); if (m < .1 || s.world.near(n.x, n.y, 2)) return; s.fauna.carcacas.push({ uid: 'crc' + ++s.fauna.serial, kind: 'spot', x: n.x, y: n.y, m, m0: m, de: n.species, em: s.frame, idade: 0 }); tally(s, 'carcacas') }
  function mortos(s) { for (const n of s.world.animals) if (n.dead && !n._cc) { n._cc = true; if (n.cause === 'predação') carcaca(s, n, .55); else if (n.cause === 'velhice' || n.cause === 'fome') carcaca(s, n, n.cause === 'fome' ? .4 : .8) } }
  function apodrece(s) {
    const L = s.fauna.carcacas; for (let i = L.length - 1; i >= 0; i--) { const q = L[i], c = s.world.cellAt(q.x, q.y), T = Climate.at(s, q.x, q.y).temp, x = q.m * (T < .22 ? .04 : .1 + .12 * T); q.idade += T < .22 ? .3 : 1; q.m -= x;
      for (const n of s.world.animals) if (!n.dead && n.wild && !n.hibernating && (SP(n).predator || DIETA(n) === 'onivoro') && (n.food ?? .7) < .85 && hypot(n.x - q.x, n.y - q.y) < 60 && q.m > .05) { const y = min(q.m, .5); q.m -= y; n.food = min(1, n.food + .3 * y); tally(s, 'carnicaBicho', y) } else if (!n.dead && n.wild && SP(n).predator && (n.food ?? .7) < .7 && hypot(n.x - q.x, n.y - q.y) < 260) { n.tx = q.x; n.ty = q.y }
      if (c.arable && c.N != null) c.N = min(1.6, c.N + .06 * x); c.org != null && (c.org = min(.9, c.org + .01 * x)); if (q.m < .08) { L.splice(i, 1); if (c.arable) { c.fert = min(3, c.fert + .02 * q.m0); tally(s, 'adubou') } } }
  }
  // ---------- Lar, bando e rota ----------
  function lares(s) {
    const W = s.world, sec = {}; for (const n of W.animals) {
      if (n.dead || !n.wild || n.leaving || n.species === 'caribu') continue; const h = n.lar ??= { x: n.x, y: n.y }, c = W.cellAt(n.x, n.y), K = Climate.at(s, h.x, h.y); if (DIETA(n) !== 'carne') { if ((c.veg || 0) > .06 || (n.food ?? .7) > .6) { h.x += .05 * (n.x - h.x); h.y += .05 * (n.y - h.y) } else { h.x += .3 * (n.x - h.x); h.y += .3 * (n.y - h.y) } } else { h.x += .1 * (n.x - h.x); h.y += .1 * (n.y - h.y) }
      if (DIETA(n) === 'carne' || (n.id + s.frame / FPM) % 3) continue; // rebanho: rota de estação e bebedouro
      let alvo = null; if (K.temp < .2 || c.neve > 1.5) alvo = passoAlt(s, h, -1); else if (K.temp > .72) alvo = passoAlt(s, h, 1); if (K.rain < .22) { const a = agua(s, h); if (a) { alvo = a; tally(s, 'bebedouro') } } if (alvo) { h.x += .5 * (alvo.x - h.x); h.y += .5 * (alvo.y - h.y); n.tx = h.x; n.ty = h.y; if (!(K.rain < .22)) tally(s, 'rota') }
    }
  }
  function passoAlt(s, h, dir) { const W = s.world; let b = null, bv = 0; for (let k = 0; k < 8; k++) { const x = cl(h.x + 220 * cos(k * .785), 30, W.w - 30), y = cl(h.y + 220 * sin(k * .785), 50, W.h - 30); if (W.bank(x, y) < 20) continue; const v = dir * (W.alt(x, y) - W.alt(h.x, h.y)); if (v > bv + .02) { bv = v; b = { x, y } } } return b }
  function agua(s, h) { const W = s.world; if (W.fresh(h.x, h.y) < 120) return null; let b = null, bv = W.fresh(h.x, h.y); for (let k = 0; k < 8; k++) { const x = cl(h.x + 240 * cos(k * .785), 30, W.w - 30), y = cl(h.y + 240 * sin(k * .785), 50, W.h - 30), f = W.fresh(x, y); if (f < bv - 40 && W.bank(x, y) > 15) { bv = f; b = { x, y } } } return b }
  // Quanto um lugar agrada: longe do lar pesa; economy.js soma isso ao escolher para onde o bicho anda.
  const gosta = (s, n, x, y) => { const h = n.lar; if (!h || !on(s)) return 0; const d = hypot(x - h.x, y - h.y), W = s.world; return -.9 * max(0, d - 130) / 200 - .25 * min(1, W.traffic[W.cellOf(x, y)] / 60) };
  // Matilha: quem está perto de um companheiro que já escolheu presa vai na mesma.
  function matilha(s) { for (const n of s.world.animals) if (!n.dead && n.species === 'lobo' && n.wild && !n.prey && n.cool <= 0) for (const o of s.world.animals) if (o !== n && !o.dead && o.species === 'lobo' && o.prey && !o.prey.dead && hypot(o.x - n.x, o.y - n.y) < 220) { n.prey = o.prey; tally(s, 'matilha'); break } }
  const cerco = (s, n) => { if (!on(s) || n.species !== 'lobo' || !n.prey) return 0; let k = 0; for (const o of s.world.animals) if (o !== n && !o.dead && o.prey === n.prey && hypot(o.x - n.x, o.y - n.y) < 160) k++; return min(4, k) };
  // ---------- Medo ----------
  function abatidos(s) { const M = s.fauna.medo; for (const n of s.world.animals) if (n.dead && n.cause === 'caça' && !n._md) { n._md = true; const viv = s.world.animals.reduce((v, o) => v + (!o.dead && o.wild && o.species === n.species ? 1 : 0), 0); M[n.species] = min(1, (M[n.species] || 0) + .5 / max(1, viv) + .04); tally(s, 'caçados') } }
  function medo(s) { const M = s.fauna.medo; for (const k in M) M[k] *= .985; let v = 0; for (const k in M) v = max(v, M[k]); s.tot.fa_medoMax = max(s.tot.fa_medoMax || 0, v) }
  const foge = (s, n) => { if (!on(s)) return 1; let b = 0; for (const o of s.world.animals) if (o !== n && !o.dead && o.species === n.species && abs(o.x - n.x) < 90 && abs(o.y - n.y) < 90 && ++b > 5) break; return (.75 + 1.1 * (s.fauna.medo[n.species] || 0)) * (1 + .06 * b) };
  // ---------- Rastro ----------
  function rastro(s) {
    const W = s.world; for (const n of W.animals) if (!n.dead && n.wild && !SP(n).small && n.walking && W.bank(n.x, n.y) > 4 && !(typeof LugaresRaros !== 'undefined' && LugaresRaros.some(s, n))) { const c = W.cellAt(n.x, n.y), K = Climate.at(s, n.x, n.y); c.rastro = { n, em: s.frame, ate: s.frame + FPM * (c.neve > .5 ? 8 : c.lama > s.frame || K.rain > .5 && K.rain < .7 ? 5 : K.rain > .75 ? 1 : 2.5) } }
    for (const a of s.agents) { if (!a.adult || a.dentro) continue; const r = W.cellAt(a.x, a.y).rastro; if (!r || r.ate < s.frame || r.n.dead || a.bichos?.has(r.n)) continue; const pr = 1 - Math.exp(-(a.exp?.h || 0) / 6); if (s.rng() < .05 + .5 * pr * (a.traits?.attention ?? .6)) { if (hypot(r.n.x - a.x, r.n.y - a.y) < 420) { (a.bichos ??= new Map()).set(r.n, s.frame); tally(s, 'rastroLido') } } }
  }
  // ---------- Toca ----------
  function nasce(s, n) { n.toca = { x: n.x, y: n.y }; n.lar = { x: n.x, y: n.y }; tally(s, 'tocas') }
  const filhote = (s, n) => on(s) && n.toca && n.age < 3 && n.wild && !n.dead;
  function tocas(s) { for (const n of s.world.animals) if (filhote(s, n)) { n.tx = n.toca.x + (s.rng() - .5) * 24; n.ty = n.toca.y + (s.rng() - .5) * 18 } }
  // ---------- Chegar pela borda ----------
  function chega(s, sp) {
    const W = s.world, NV = typeof Especies !== 'undefined' && Especies.NOVAS[sp], H = NV ? NV.mora : Nature.HABITAT[sp]; if (!H || SP({ species: sp }).island) return; const lado = floor(s.rng() * 4), t = s.rng(), x = lado < 2 ? 40 + t * (W.w - 80) : lado === 2 ? 40 : W.w - 40, y = lado < 2 ? (lado ? W.h - 40 : 60) : 60 + t * (W.h - 100); if (W.bank(x, y) < 20 || W.island?.(x, y) || !H.includes(NV ? W.novo.bioma(x, y) : W.biome(x, y))) return;
    for (let k = 0; k < 2; k++) { const n = Nature.makeAnimal(W.animals.length, sp, x + k * 14, y); n.lar = { x, y }; W.animals.push(n); s.register(n) } tally(s, 'chegaram');
  }
  // ---------- Gente ----------
  const livre = (s, a) => max(0, s.econ.hand(a) - s.econ.load(a.stock));
  function options(s, a, x) {
    if (!on(s) || !(a.adult || a.child) || livre(s, a) < .2) return; const W = s.world, V = x.V;
    // Caça miúda com laço ou à mão: pouca carne, sem risco; compensa em aperto.
    const c0 = W.cellAt(a.x, a.y); let b = null; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const c = W.cells[(c0.r + j) * W.cols + c0.c + i]; if (c?.arable && abs(c.c - c0.c) < 3 && (!b || c.miudo > b.miudo)) b = c } if (b?.miudo > .25) { const g = rende(a, b); x.consider({ kind: 'miudo', site: { x: b.x, y: b.y, kind: 'spot', uid: 'miudo' }, t: .3 }, g * V.m - x.work(.3) - x.travel(b)) }
    if (!a.adult) return; for (const q of s.fauna.carcacas) { const d = hypot(q.x - a.x, q.y - a.y); if (q.m < .3 || d > 300 || Visao.on(s) && d > 60 && Visao.olho(s, a, q) < .15) continue; const risco = q.idade > 2 ? .35 * (q.idade - 2) : 0; x.consider({ kind: 'carnica', site: q, t: .15 }, min(q.m, livre(s, a)) * V.m * .9 - risco * (a.sabeCarnica ? 1.6 : .3) - x.work(.15) - x.travel(q)) }
    for (const n of a.bichos?.keys?.() || []) if (filhote(s, n) && hypot(n.x - a.x, n.y - a.y) < 260) { const paciencia = .3 + .7 * (a.solidarity ?? .5); x.consider({ kind: 'filhote', site: n, t: .25 }, .35 * (n.meat || 0) * V.m - .35 * paciencia * (n.meat || 0) * V.m * .6 - x.work(.25) - x.travel(n)); break }
  }
  const rende = (a, c) => min(.7, c.miudo) * .8 * (.6 + .5 * (1 - Math.exp(-(a.exp?.miudo || 0) / 8))) * (a.adult ? 1 : .7);
  function finish(s, a, t) {
    if (t.kind === 'miudo') { const c = s.world.cellAt(t.site.x, t.site.y), g = min(livre(s, a), rende(a, c) * (.6 + .8 * s.rng())); c.miudo = max(0, c.miudo - .45 * g); if (a.exp) a.exp.miudo = (a.exp.miudo || 0) + 1; if (g > .03) s.econ.produce(s, a, 'm', g); tally(s, 'miudoGente', g); a.detail = g > .03 ? 'Pegou bicho miúdo.' : 'Não pegou nada.'; return g }
    if (t.kind === 'carnica') { const q = t.site; if (!s.fauna.carcacas.includes(q)) return 0; const g = min(q.m, livre(s, a)); q.m -= g; s.econ.produce(s, a, 'm', g); tally(s, 'carnicaGente', g); if (q.idade > 2 && s.rng() < .15 * (q.idade - 1)) { Health.expose(s, a, 'disenteria', .5); a.sabeCarnica = true; tally(s, 'adoeceuCarnica') } a.detail = 'Tirou carne de um bicho já morto.'; return g }
    const n = t.site; if (n.dead || hypot(n.x - a.x, n.y - a.y) > 60) return 0; n.dead = true; n.cause = 'caça'; const g = min(livre(s, a), .35 * (n.meat || 0)); if (g > 0) s.econ.produce(s, a, 'm', g); tally(s, 'filhotesPegos'); a.detail = 'Pegou um filhote na toca.'; return g;
  }
  const label = (s, a, t) => t.kind === 'miudo' ? ['Caçando bicho miúdo', 'hunt'] : t.kind === 'carnica' ? ['Tirando carne de uma carcaça', 'meat'] : ['Pegando um filhote na toca', 'hunt'];
  function minute(s) { if (!on(s)) return; for (const n of s.world.animals) if (!n.dead && n.wild && n.age === 0 && !n.toca) nasce(s, n); mortos(s); miudo(s); apodrece(s); lares(s); medo(s); const p = {}; for (const n of s.world.animals) if (!n.dead && n.wild) p[SP(n).predator ? 'pred' : 'presa'] = (p[SP(n).predator ? 'pred' : 'presa'] || 0) + 1; s.tot.fa_predadores = p.pred || 0; s.tot.fa_presas = p.presa || 0 }
  function every10(s) { if (!on(s)) return; mortos(s); abatidos(s); if (s.frame % 30 === 0) { matilha(s); tocas(s); rastro(s) } }
  function desenha(ctx, s, vista) { if (!on(s) || !s.fauna) return; for (const q of s.fauna.carcacas) if (vista(q.x, q.y)) { const x = round(q.x), y = round(q.y); ctx.fillStyle = q.idade > 2 ? '#6d5a48' : '#8c3b34'; ctx.fillRect(x - 6, y - 3, 12, 5); ctx.fillStyle = '#efe6d2'; for (let k = 0; k < 4; k++) ctx.fillRect(x - 5 + k * 3, y - 6, 1, 5); ctx.fillRect(x + 6, y - 4, 4, 3) } for (const c of s.world.cells) if (c.rastro?.ate > s.frame && c.neve > .4 && vista(c.x, c.y)) { ctx.fillStyle = '#9fb4c6'; for (let k = 0; k < 5; k++) ctx.fillRect(round(c.x - 18 + k * 9), round(c.y - 4 + (k % 2) * 6), 2, 3) } }
  return { on, KINDS, init, minute, every10, options, finish, label, gosta, cerco, foge, filhote, chega, desenha };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Fauna', ordem: 98, mod: Fauna });
