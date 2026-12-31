/* mar-aberto.js — Vento e corrente no mar, perder a costa de vista, primeiro contato, ilha frágil e espécie que acaba (MV-35 e MV-36, #942 e #943; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §9 e §25).
   Só no mundo novo (cfg.mundo=2). cfg.marAberto=0 desliga.
     PASSO      a vela anda com o vento e sofre contra ele; a canoa sente a corrente, que corre ao longo da costa.
     PERDER-SE  sem terra à vista, quem não tem prática gasta mais tempo achando o rumo. A prática vem de navegar; estrela em noite limpa ajuda.
     TEMPESTADE pode levar parte da carga.
     CONTATO    a primeira vez que gente nascida em terras diferentes se encontra fica marcada.
     ILHA       pequena e sem fera, tem ninho de ave do mar em quantidade, até chegar rato na bagagem de alguém.
     ACABAR     espécie que some do mapa sem borda de terra por onde voltar acabou, e o diário diz.
   Medidas em s.tot.ma_*. */
var MarAberto = (() => {
  'use strict';
  const { min, max, abs, hypot, cos, sin, atan2, exp } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['ninhoIlha']), on = s => !!s.world.novo && s.cfg.marAberto !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['ma_' + k] = (t['ma_' + k] || 0) + n };
  const terra = (s, p) => s.world.novo.massa(p.x, p.y);
  function init(s) {
    if (!on(s)) return; const W = s.world, I = new Map(); for (const c of W.cells) if (c.arable && W.island?.(c.x, c.y)) { const k = terra(s, c); if (!I.has(k)) I.set(k, { cells: [], ratos: 0 }); I.get(k).cells.push(c); c.ninho = .9 }
    let borda = false; for (let k = 0; k < 60 && !borda; k++) { const t = k / 60; borda = [[t * W.w, 50], [t * W.w, W.h - 30], [30, t * W.h], [W.w - 30, t * W.h]].some(([x, y]) => W.bank(x, y) > 15) } s.mar = { ilhas: I, borda, viva: new Set(), acabou: new Map(), conhece: new Set() }; for (const a of s.agents) a.terraNatal = terra(s, a.cave || a); for (const n of W.animals) if (n.wild) s.mar.viva.add(n.species); s.tot.ma_bordaDeTerra = borda ? 1 : 0;
  }
  // Fator do passo de quem está na água. t é a tarefa em curso, com o rumo dela.
  function passo(s, a, t) {
    const W = s.world, sb = W.novo.seaBank(a.x, a.y); if (sb > -6) return 1; const q = a.exp ? 1 - exp(-(a.exp.mar || 0) / 300) : 0, alvo = t.site || a, d = atan2(alvo.y - a.y, alvo.x - a.x), vento = s.fogoMata?.vento ?? 0, forca = s.fogoMata?.forca ?? .5, vela = typeof Barco !== 'undefined' ? Barco.level(s, a) === 2 : false; if (a.exp) a.exp.mar = (a.exp.mar || 0) + 1; tally(s, 'navegou');
    let v = vela ? .8 + .55 * forca * cos(d - vento) + .2 * q : 1; { const e = 40, gx = W.novo.seaBank(a.x + e, a.y) - W.novo.seaBank(a.x - e, a.y), gy = W.novo.seaBank(a.x, a.y + e) - W.novo.seaBank(a.x, a.y - e), g = hypot(gx, gy) || 1; if (sb > -260) v *= 1 + (vela ? .1 : .25) * (cos(d) * -gy / g + sin(d) * gx / g) }
    if (sb < -170) { const limpo = Climate.at(s, a.x, a.y).rain < .5, rumo = cl(.45 + .5 * q + (Life.isNight(s) && limpo ? .12 : 0) - (limpo ? 0 : .15), .3, 1); v *= rumo; if (rumo < .8) tally(s, 'semTerra') }
    const K = Climate.at(s, a.x, a.y); if (K.event === 'tempestade' && s.rng() < .0012 * (1.3 - q)) { let x = 0; for (const k in a.carry) if (a.carry[k] > 0 && !(s.econ.GOODS[k]?.unit)) { const y = .4 * a.carry[k]; a.carry[k] -= y; s.acc.lost[k] = (s.acc.lost[k] || 0) + y; x += y } a.stamina = max(0, (a.stamina ?? 100) - 30); if (x > .1) { tally(s, 'cargaNoMar', x); s.emit('destroy', a.id, a.name + ' perdeu carga no mar com a tempestade.', x, a.x, a.y) } }
    if (typeof LugaresRaros!=='undefined') v *= LugaresRaros.encalha(s, a);
    return cl(v, .3, 1.7);
  }
  function minute(s) {
    if (!on(s)) return; const W = s.world, M = s.mar; for (const a of s.agents) a.terraNatal ??= a.mother != null ? s.all[a.mother]?.terraNatal ?? terra(s, a) : terra(s, a);
    for (let i = 0; i < s.agents.length; i++) { const a = s.agents[i]; for (let j = i + 1; j < s.agents.length; j++) { const b = s.agents[j]; if (a.terraNatal === b.terraNatal || abs(a.x - b.x) > 90 || abs(a.y - b.y) > 90) continue; const k = min(a.terraNatal, b.terraNatal) + '-' + max(a.terraNatal, b.terraNatal); if (M.conhece.has(k)) continue; M.conhece.add(k); tally(s, 'contatos'); s.emit('discover', a.id, a.name + ' e ' + b.name + ' são de terras separadas pelo mar e se viram pela primeira vez.', 1, a.x, a.y) } }
    for (const I of M.ilhas.values()) { const c0 = I.cells[0]; let gente = 0, bicho = 0; const k0 = terra(s, c0); for (const a of s.agents) if (terra(s, a) === k0) { gente++; if (!I.ratos && a.terraNatal !== k0 && ((a.stock.g || 0) + (a.carry?.g || 0) > 1) && s.rng() < .04) { I.ratos = .05; tally(s, 'ratoNaIlha') } } for (const n of W.animals) if (!n.dead && ['cobra', 'javali', 'porco'].includes(n.species) && W.novo.massa(n.x, n.y) === k0) bicho++; if (I.ratos) I.ratos = min(1, I.ratos + .12 * I.ratos * (1 - I.ratos)); for (const c of I.cells) c.ninho = cl(c.ninho + .05 * c.ninho * (1 - c.ninho) + .002 - .05 * c.ninho * (I.ratos + min(1, bicho * .1))) }
    const V = new Set(); for (const n of W.animals) if (!n.dead && n.species !== 'caribu') V.add(n.species); for (const k of V) { if (M.acabou.has(k)) { M.acabou.delete(k); tally(s, 'voltou') } M.viva.add(k) } for (const k of M.viva) if (!V.has(k) && !M.acabou.has(k)) { M.acabou.set(k, s.frame); tally(s, 'sumiu'); s.emit('death', null, 'O último bicho desta espécie sumiu daqui: ' + (Nature.SPECIES[k]?.name || k) + (M.borda ? '.' : '. Sem terra por onde voltar, ela acabou.'), 0) } s.tot.ma_acabadas = M.acabou.size;
  }
  const livre = (s, a) => max(0, s.econ.hand(a) - s.econ.load(a.stock));
  function options(s, a, x) { if (!on(s) || !s.mar.ilhas.size || livre(s, a) < .3) return; const I = s.mar.ilhas.get(terra(s, a)); if (!I) return; let b = null, bv = 0; for (const c of I.cells) { const d = hypot(c.x - a.x, c.y - a.y), v = c.ninho * exp(-d / 240); if (v > bv) { bv = v; b = c } } if (b && b.ninho > .12) x.consider({ kind: 'ninhoIlha', site: { x: b.x, y: b.y, kind: 'spot', uid: 'ninhoIlha' }, t: .25 }, .9 * b.ninho * (x.V.e || x.V.f) - x.work(.25) - x.travel(b)) }
  function finish(s, a, t) { const c = s.world.cellAt(t.site.x, t.site.y), g = min(livre(s, a), .9 * (c.ninho || 0)); if (g < .03) return 0; c.ninho = max(0, c.ninho - .45 * g); s.econ.produce(s, a, 'e', g); tally(s, 'ninhos', g); a.detail = 'Tirou ovos de ninho no chão da ilha.'; return g }
  const label = () => ['Tirando ovo de ninho', 'food'];
  return { on, KINDS, init, minute, passo, options, finish, label };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'MarAberto', ordem: 107, mod: MarAberto });
