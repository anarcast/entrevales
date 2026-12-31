/* sede.js — Água limpa e suja que desce o rio, sede, recipiente e água guardada (MV-28 e MV-29, #935 e #936; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §27.1 e §28).
   Só no mundo novo (cfg.mundo=2). cfg.aguaSuja=0 volta à regra antiga (muita gente junta adoece); cfg.sede=0 desliga a sede.
     SUJEIRA   gente, bicho preso e corpo perto da água sujam aquele ponto do rio ou lago. No rio, a sujeira desce e se dilui; no lago, fica e some devagar.
     BEBER     quem tem água a menos de 200 passos de casa, ou guardada em casa, bebe sem gastar decisão. Só vira escolha quando a água está longe.
     SEDE      a.sede vai de 100 a 0. Parado e fresco dura uns 7 minutos e meio; calor, corrida e febre gastam mais. Abaixo de 40 anda mais devagar; abaixo de 10 perde vida.
     GUARDAR   quem mora longe da água vai buscar. Leva nas mãos muito pouco; com vasilha, bem mais. Chuva enche a vasilha de quem tem.
     APRENDER  a causa não é óbvia: quem adoece passa a desconfiar da água que bebeu, e pode trocar de fonte ou começar a ferver, o que gasta lenha.
   Medidas em s.tot.se_*. */
var Sede = (() => {
  'use strict';
  const { min, max, abs, hypot, floor, exp } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['beber', 'buscarAgua']), PERTO = 200, DIA = 13.3;
  const suja = s => !!s.world.novo && s.cfg.aguaSuja !== 0, on = s => suja(s) && s.cfg.sede !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['se_' + k] = (t['se_' + k] || 0) + n };
  // ---------- De onde se bebe ----------
  // Ponto de água doce mais perto de cada lote: conta uma vez só, porque rio e lago não mudam de lugar.
  function ponto(s, p) {
    const W = s.world, c = W.cellAt(p.x, p.y), M = s.sede.pontos; let r = M.get(c.id); if (r !== undefined) return r; let b = null, bd = 1e9; const N = W.novo;
    for (const q of s.sede.beiras) { const d = hypot(q.x - c.x, q.y - c.y); if (d < bd) { bd = d; b = q } } r = b && { ...b, d: bd }; M.set(c.id, r); return r;
  }
  function init(s) {
    if (!suja(s)) return; const W = s.world, N = W.novo, B = []; s.sede = { pontos: new Map(), beiras: B, rios: new Map(), lagos: new Map() };
    for (const R of N.rios || []) s.sede.rios.set(R, new Float32Array(R.pts.length));
    // Rio que deságua em outro: a sujeira passa adiante.
    for (const R of N.rios || []) { const p = R.pts[R.pts.length - 1]; let b = null, bd = 60; for (const Q of N.rios) if (Q !== R) Q.pts.forEach((q, k) => { const d = hypot(q.x - p.x, q.y - p.y); if (d < bd && k < Q.pts.length - 1) { bd = d; b = [Q, k] } }); if (b) (s.sede.junta ??= new Map()).set(R, b) }
    for (const c of W.cells) { if (!c.arable || W.fresh(c.x, c.y) > 60) continue; const r = N.rbank(c.x, c.y), l = N.lakeBank(c.x, c.y); if (r <= l) { const t = N.trecho(c.x, c.y); if (t) B.push({ x: c.x, y: c.y, tipo: 'rio', R: t.s.R, k: t.s.k }) } else { const L = N.lagoDe(c.x, c.y); if (L && !L.sal) B.push({ x: c.x, y: c.y, tipo: 'lago', L }) } }
  }
  const sujo = (s, f) => !f ? 0 : f.tipo === 'rio' ? min(1, s.sede.rios.get(f.R)?.[f.k] || 0) : f.tipo === 'lago' ? min(1, .15 + (s.sede.lagos.get(f.L) || 0)) : f.tipo === 'poco' ? .06 : .04;
  function carrega(s, p, n) { const f = ponto(s, p); if (!f || f.d > 220) return; const x = n * (1 - f.d / 260); if (f.tipo === 'rio') { const A = s.sede.rios.get(f.R); if (A) A[f.k] += x / (1 + .06 * (f.R.pts[f.k]?.r || 6)) } else s.sede.lagos.set(f.L, (s.sede.lagos.get(f.L) || 0) + .35 * x) }
  function corre(s) {
    for (const [R, A] of s.sede.rios) { const n = A.length, cheio = s.climate?.flood ? .7 : 1, sai = A[n - 1]; for (let k = n - 1; k > 0; k--) A[k] = cheio * (.45 * A[k] + .5 * A[k - 1]); A[0] *= .45; const j = s.sede.junta?.get(R); if (j) { const B = s.sede.rios.get(j[0]); B[j[1]] += .4 * sai } }
    for (const [L, v] of s.sede.lagos) s.sede.lagos.set(L, v * .88);
  }
  // Fontes ao alcance da casa, com o que a pessoa acha de cada uma. Quem nunca adoeceu vai na mais perto.
  function fonte(s, a) {
    const h = a.cave || a, f = ponto(s, h), d = a.receioAgua || {}; let b = null, bv = 1e9; const olha = (q, dist) => { const v = dist + 260 * (d[q.tipo] || 0); if (v < bv) { bv = v; b = q } };
    if (f && f.d <= PERTO) olha(f, f.d); if (s.wellNear?.(h, a)) olha({ tipo: 'poco', d: 60 }, 60); if (h.cisterna > 0) olha({ tipo: 'cisterna', d: 0 }, 10); return b;
  }
  const VASO = k => k && !k.inactive && (k.props?.vessel || k.props?.waterproof || k.aff?.store || k.aff?.vessel);
  function vasilha(s, a) { let v = 0; for (const b of [a.stock, a.cave?.stock]) if (b) for (const k in b) if (b[k] >= 1 && VASO(s.econ.GOODS[k])) v += floor(b[k]); return min(6, v) }
  const casaDe = (s, a) => hypot(a.x - (a.cave?.x ?? a.x), a.y - (a.cave?.y ?? a.y)) < 230;
  function bebe(s, a, f) { a.sede = 100; if (!a.odreT || s.frame - a.odreT > 5 * FPM) { a.odreT = s.frame; a.odreN = 0; for (const k in a.stock) if (a.stock[k] >= 1 && VASO(s.econ.GOODS[k])) a.odreN += floor(a.stock[k]) } a.odre = 70 * min(2, a.odreN); a.bebeu = f.tipo; if (f.tipo === 'poco' || f.tipo === 'cisterna') return; a.goleSujo = max(a.goleSujo || 0, sujo(s, f)) }
  // Quantas pessoas a casa tem: a água guardada é de todos ali.
  function minute(s) {
    if (!suja(s)) return; const W = s.world, S = on(s), gente = new Map(); for (const a of s.agents) if (a.cave) gente.set(a.cave, (gente.get(a.cave) || 0) + 1);
    for (const [h, n] of gente) carrega(s, h, .011 * n * (h.latrina ? .35 : 1)); for (const n of W.animals) if (!n.dead && !n.wild && n.pen) carrega(s, n, .006); for (const q of s.fauna?.carcacas || []) carrega(s, q, .02 * min(3, q.m)); corre(s);
    let mx = 0, sm = 0; for (const f of s.sede.beiras) { const v = sujo(s, f); sm += v; mx = max(mx, v) } s.tot.se_sujoMedio = sm / max(1, s.sede.beiras.length); s.tot.se_sujoMax = mx;
    let baixo = 0; for (const a of s.agents) {
      const K = Climate.at(s, a.x, a.y), f = fonte(s, a), quente = max(0, K.temp - .55) * 3; if (f && casaDe(s, a)) bebe(s, a, f); else { const p = ponto(s, a); if (p && p.d < 55) bebe(s, a, p) }
      // Adoecer: conforme a água que bebeu, a cada dois minutos, como na regra antiga.
      if (s.frame % (FPM * 2) === 0 && a.goleSujo > 0) { let g = a.goleSujo; a.goleSujo = 0; if (a.ferve) { const L = a.cave?.stock; if (L && (L.w || 0) > .02) { L.w -= .02; s.acc.input.w += .02; g *= .1; tally(s, 'lenhaFerver', .02) } } if (g > .1 && Health.expose(s, a, 'disenteria', .11 * g * g * (1 + quente))) { tally(s, 'adoeceu'); desconfia(s, a); if (typeof RelevoPoder!=='undefined') RelevoPoder.agua(s, a, 1) } }
      if (!S) continue; if (a.sede == null) a.sede = 100; if (f && casaDe(s, a)) continue; if (a.age < 6) { const mae = s.all[a.mother]; a.sede = mae && !mae.dead ? max(25, mae.sede ?? 100) : 60; continue } // criança pequena bebe com quem cuida dela
      const h = a.cave; if (h && casaDe(s, a) && (h.agua || 0) > 0) { const q = min(h.agua, (100 - a.sede) / 100); h.agua -= q; a.sede += 100 * q; if (h.aguaSuja > .1) a.goleSujo = max(a.goleSujo || 0, h.aguaSuja) }
      if (a.sede < 50 && a.odre > 0) { const q = min(a.odre, 100 - a.sede); a.odre -= q; a.sede += q } a.sede = max(0, a.sede - DIA * (1 + quente + (a.running ? .8 : 0) + min(1, (a.ills && (a.ills.febre || a.ills.disenteria)) || 0)) * (a.adult ? 1 : .8) * (K.neve ? .9 : 1)); if (W.cellAt(a.x, a.y).neve > .5) a.sede = max(a.sede, 45);
      if (a.sede < 45) { const p = ponto(s, a), T = a.task; if (p && T && T.kind !== 'beber' && T.kind !== 'combatFlee' && T.kind !== 'buscarAgua' && urge(a, hypot(p.x - a.x, p.y - a.y)) > .5) { a.task = null; tally(s, 'largouTudo') } }
      if (a.sede < 40) { baixo++; a.pace = (a.pace ?? 1) * .82 } if (a.sede < 10) { tally(s, 'sofreu'); Life.hurt(s, a, 3 * (1 - a.sede / 10) + 1, 'sede') }
    }
    s.tot.se_comSede = baixo; if (S) for (const [h, n] of gente) { if (h.agua > 0) h.aguaSuja = (h.aguaSuja || 0) * .97; const r = Climate.at(s, h.x, h.y).rain; if (r > .55 && h.vasos) h.agua = min(1 + 2 * h.vasos, (h.agua || 0) + .25 * h.vasos * (r - .5)) }
  }
  // Quem adoece da barriga olha para o que bebeu. Acerta às vezes; outras, culpa a fonte errada.
  function desconfia(s, a) { const D = a.receioAgua ??= {}, T = ['rio', 'lago', 'poco'], k = s.rng() < .65 ? a.bebeu : T[floor(s.rng() * 3)]; if (k) D[k] = min(1, (D[k] || 0) + .3); if (!a.ferve && s.hearths?.length && s.rng() < .06 * (.4 + (a.strategy?.invent ?? .5))) { a.ferve = true; tally(s, 'aprendeuFerver') } for (const b of s.agents) if (b !== a && b.cave === a.cave) { if (k) { const d = b.receioAgua ??= {}; d[k] = min(1, (d[k] || 0) + .12) } if (a.ferve && !b.ferve && s.rng() < .4) b.ferve = true } }
  // Bebida que vem na comida: fruta, coco e leite.
  function ate(s, a, k, x) { if (!on(s) || a.sede == null) return; const w = { f: 9, h: 14, co: 14, u: 4 }[k]; if (w) a.sede = min(100, a.sede + w * x) }
  // Aperto (0 a 1): compara o tempo que ainda aguenta com o tempo de chegar à água, com folga.
  const urge = (a, d) => cl((1.6 * d / 230 + 1.6 - ((a.sede + (a.odre || 0)) / DIA)) / 1.4);
  function options(s, a, x) {
    if (!on(s) || a.sede == null) return; if (a.sede < 75) { const p = ponto(s, a), d = p && hypot(p.x - a.x, p.y - a.y); if (p && d < 900 && !(casaDe(s, a) && (fonte(s, a) || a.cave?.agua > .5))) x.consider({ kind: 'beber', site: { x: p.x, y: p.y, kind: 'spot', uid: 'beber' }, t: .05 }, 1.2 * (1 - a.sede / 75) + 16 * urge(a, d) - .3 * x.travel(p) - x.work(.05)) }
    const h = a.cave; if (!h || !a.adult || a.pregnant || fonte(s, a)) return; let n = 0; for (const b of s.agents) if (b.cave === h) n++; const v = h.vasos = vasilha(s, a), cabe = 1 + 2 * v, tem = h.agua || 0; if (tem > .6 * n || s.agents.some(b => b !== a && b.cave === h && b.task?.kind === 'buscarAgua')) return;
    const p = ponto(s, h); if (!p || p.d > 1100) return; const traz = min(cabe, 1.2 * n - tem); if (traz <= .1) return; const falta = 1 - tem / max(1, .6 * n); x.consider({ kind: 'buscarAgua', site: { x: p.x, y: p.y, kind: 'spot', uid: 'buscarAgua' }, t: .15, traz, h }, traz * (.9 * x.travel(p) + 1.6 * falta * falta) - .5 * x.travel(p) - x.work(.15 + p.d / 1200));
  }
  function finish(s, a, t) {
    const p = ponto(s, t.site); if (!p) return 0; if (t.kind === 'beber') { bebe(s, a, p); tally(s, 'bebeuLonge'); a.detail = 'Bebeu água.'; return 1 }
    a.sede = 100; const h = t.h; if (!h) return 0; const g = t.traz; h.aguaSuja = ((h.agua || 0) * (h.aguaSuja || 0) + g * sujo(s, p)) / ((h.agua || 0) + g || 1); h.agua = (h.agua || 0) + g; tally(s, 'buscou', g); tally(s, 'viagens'); a.detail = 'Trouxe água para casa.'; return g;
  }
  const label = (s, a, t) => t.kind === 'beber' ? ['Indo beber água', 'fish'] : ['Buscando água', 'fish'];
  const diz = (s, a) => !on(s) || a.sede == null ? '' : a.sede < 10 ? 'morrendo de sede' : a.sede < 40 ? 'com muita sede' : a.sede < 65 ? 'com sede' : '';
  return { on, suja, KINDS, init, minute, ate, options, finish, label, sujo, ponto, fonte, diz };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Sede', ordem: 102, mod: Sede });
