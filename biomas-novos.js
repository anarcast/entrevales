/* biomas-novos.js — Sete biomas da segunda leva (MV-27, #934; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §7). Só no mundo novo (cfg.mundo=2). cfg.biomasNovos=0 desliga o que está aqui.
   Cada um tem pelo menos três coisas suas:
     MANGUE             caranguejo; casca que curte couro; criação de peixe (aguas-vivas.js); lama que segura o passo.
     TURFEIRA           turfa que queima; frio úmido que conserva comida; chão que afunda.
     MATA SECA          mel; perde a folha na seca e se enxerga longe; pega fogo fácil (fogo-mata.js).
     MATA ÚMIDA         árvore grande; cogumelo; escura e úmida, a comida mofa.
     ESTEPE             esterco seco para queimar; rebanho grande; vento que esfria.
     TUNDRA             ninho no chão no verão; chão gelado que guarda carne; quase sem árvore.
     CAMPO DE ALTITUDE  raiz; ar seco que conserva; cansa quem não se acostumou.
   Medidas em s.tot.bn_*. */
var BiomasNovos = (() => {
  'use strict';
  const { min, max, abs, hypot, exp } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['catarLugar']);
  const on = s => !!s.world.novo && s.cfg.biomasNovos !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['bn_' + k] = (t['bn_' + k] || 0) + n };
  // O que se cata: bem, quanto por vez, quanto repõe por minuto, tempo, nome, estação em que há (0 primavera … 3 inverno).
  const DA = {
    mangue: [['p', .7, .07, .35, 'caranguejo'], ['z', .5, .03, .3, 'casca de mangue']], turfeira: [['cv', .5, .02, .45, 'turfa']], 'mata-seca': [['i', .35, .025, .5, 'mel']], 'mata-umida': [['u', .8, .07, .3, 'cogumelo']],
    estepe: [['cv', .4, .04, .3, 'esterco seco']], tundra: [['e', .7, .08, .3, 'ovo de ninho no chão', [0, 1]]], 'campo-de-altitude': [['r', .8, .04, .35, 'raiz da serra', [1, 2]]]
  };
  const GUARDA = { turfeira: .65, 'mata-umida': 1.2, mangue: 1.2, tundra: .5, 'campo-de-altitude': .7 }; // quanto a comida estraga em casa ali
  const guarda = (s, o) => { if (!on(s)) return 1; const b = o.bioNovo ??= s.world.novo.bioma(o.x, o.y), g = GUARDA[b] ?? 1; return b === 'tundra' && Climate.at(s, o.x, o.y).temp > .4 ? .8 : g };
  function init(s) { if (!on(s)) return; const W = s.world; s.biomas = { cheios: [] }; for (const c of W.cells) { const b = c.bio ??= W.novo.bioma(c.x, c.y); if (!c.arable || !DA[b]) continue; c.da = DA[b].map(() => .5 + .5 * ((c.id * 37) % 11) / 11); s.biomas.cheios.push(c) } const T = {}; for (const c of W.cells) if (DA[c.bio]) T[c.bio] = (T[c.bio] || 0) + 1; for (const t of W.trees) if (t.type === 'wood' && t.bioma === 'mata-umida') { t.max *= 1.4; t.stock *= 1.4 } s.biomas.tem = T; s.tot.bn_lotes = s.biomas.cheios.length }
  function minute(s) {
    if (!on(s)) return; const W = s.world; for (const c of s.biomas.cheios) for (let i = 0; i < c.da.length; i++) { const d = DA[c.bio][i], viva = d[0] === 'cv' && c.bio === 'estepe' ? min(1, .2 + W.animals.length / 200) : c.bio === 'mangue' || c.bio === 'mata-seca' || c.bio === 'mata-umida' ? .3 + .7 * max(c.copa || 0, c.moita || 0) : 1; c.da[i] = cl(c.da[i] + d[2] * viva * (c.crop ? .2 : 1)) }
    // Mata seca: na seca a folha cai e se enxerga mais longe (visao.js lê c.folha).
    if (s.biomas.tem['mata-seca']) for (const c of W.cells) if (c.bio === 'mata-seca') c.folha = folha(s, c);
    // A folha caída já conta como palha em fogo-mata.js.
    for (const a of s.agents) { const c = W.cellAt(a.x, a.y), b = c.bio; if (b === 'campo-de-altitude' || b === 'cume') { a.altura = min(1, (a.altura || 0) + .025); if (a.altura < .8) { a.stamina = max(0, (a.stamina ?? 100) - 12 * (1 - a.altura)); tally(s, 'faltouAr') } } else if (a.altura > 0) a.altura = max(0, a.altura - .004); if (b === 'estepe' && !a.dentro && a.chill != null && Climate.at(s, a.x, a.y).temp < .4) { a.chill += .04; tally(s, 'vento') } }
  }
  const livre = (s, a) => max(0, s.econ.hand(a) - s.econ.load(a.stock));
  function options(s, a, x) {
    if (!on(s) || !s.biomas.cheios.length || livre(s, a) < .3) return; const W = s.world, c0 = W.cellAt(a.x, a.y), est = s.climate?.season ?? 0, visto = new Map();
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const p = c0.c + i, r = c0.r + j; if (p < 0 || r < 0 || p >= W.cols || r >= W.rows) continue; const c = W.cells[r * W.cols + p]; if (!c.da) continue; for (let k = 0; k < c.da.length; k++) { const d = DA[c.bio][k]; if (c.da[k] < .3 || d[5] && !d[5].includes(est)) continue; const v = c.da[k] - .06 * hypot(i, j), id = c.bio + k; if (!(visto.get(id)?.v >= v)) visto.set(id, { v, c, k, d }) } }
    for (const { c, k, d } of visto.values()) { const V = x.V[d[0]] || 0; if (V > 0) x.consider({ kind: 'catarLugar', site: { x: c.x, y: c.y, kind: 'spot', uid: 'catarLugar' }, qual: k, bem: d[0], nome: d[4], t: d[3] }, d[1] * c.da[k] * V - x.work(d[3]) - x.travel(c)) }
  }
  function finish(s, a, t) { const c = s.world.cellAt(t.site.x, t.site.y), d = DA[c.bio]?.[t.qual]; if (!c.da || !d) return 0; const g = min(livre(s, a), d[1] * c.da[t.qual]); if (g < .03) return 0; c.da[t.qual] = max(0, c.da[t.qual] - .55 * g / d[1]); s.econ.produce(s, a, d[0], g); tally(s, d[4].split(' ')[0], g); a.detail = 'Trouxe ' + d[4] + '.'; return g }
  const label = (s, a, t) => ['Catando ' + (t.nome || 'coisas do lugar'), t.bem === 'cv' ? 'wood' : 'food'];
  // Folha que cai na seca: usada pela visão (0 a 1).
  const folha = (s, c) => on(s) && c.bio === 'mata-seca' ? cl(.25 + 1.5 * Climate.at(s, c.x, c.y).rain) : 1;
  return { on, KINDS, init, minute, options, finish, label, guarda, folha, DA };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'BiomasNovos', ordem: 101, mod: BiomasNovos });
