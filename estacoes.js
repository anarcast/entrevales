/* estacoes.js — Neve, gelo, neblina, maré e cheia por rio (MV-14 e MV-15, #916 e #917; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §6.3, §8 e §9.1).
   Só no mundo novo (cfg.mundo=2); cfg.estacoes=0 desliga tudo, cfg.cheiaRio=0 volta à cheia de todos os rios ao mesmo tempo.
     NEVE     cada lote junta de 0 a 3 níveis no frio com chuva e derrete no calor. Atrasa o passo, esconde raiz e cogumelo, deixa pouco pasto à mostra, guarda pegada e conserva a comida guardada.
     GELO     lago e rio estreito congelam depois de dois minutos de frio forte e viram caminho. No degelo o gelo fino pode quebrar sob quem passa.
     NEBLINA  em algumas manhãs, perto da água: encurta a visão (visao.js).
     MARÉ     duas por dia. Na baixa a beira rasa vira passagem e a concha fica à mostra; na alta some.
     CHEIA    cada rio tem seu nível: chove na cabeceira, o afluente entrega ao rio maior um minuto depois, o degelo soma. Cheio, fecha os próprios vaus e cobre a várzea até 1 degrau acima:
              leva roça e parte do que está guardado no chão. Quando baixa, deixa lama que cansa por um tempo e terra mais fértil.
   Medidas em s.tot.est_*. */
var Estacoes = (() => {
  'use strict';
  const { min, max, floor, hypot, sin, abs } = Math, FPM = 120, DIA = 5 * FPM, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ESF_NEVE = [0, 1.6, 2.2, 3], LAMA = 1.8;
  const on = s => !!s.world.novo && s.cfg.estacoes !== 0, porRio = s => on(s) && s.cfg.cheiaRio !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['est_' + k] = (t['est_' + k] || 0) + n };
  const CHAO = new Set(['r', 'u', 'n', 'z', 'v']); // raiz, cogumelo, castanha, erva e folha ficam debaixo da neve
  function init(s) {
    if (!on(s)) return; const W = s.world, { gc, gr, GS } = W, agua = [], raso = []; for (let k = 0; k < gc * gr; k++) { if (W.pass[k]) continue; const x = k % gc * GS + GS / 2, y = floor(k / gc) * GS + GS / 2, m = W.novo.seaBank(x, y); if (m < 3) { if (m > -20) raso.push(k); continue } if (W.novo.lakeBank(x, y) < 3 || (W.novo.trecho(x, y)?.r || 99) < 14) agua.push(k) }
    for (const c of W.cells) c.neve = 0; s.est2 = { agua: agua.map(k => ({ k, frio: 0, gelo: false })), raso, mare: 0, rios: porRio(s) ? rede(s) : [] };
    for (const c of W.cells) { const T = Climate.at(s, c.x, c.y).temp; if (T < .16) c.neve = 1 + min(1, (.16 - T) * 10) } neveNoChao(s);
  }
  // ---------- Neve ----------
  function neveNoChao(s) { const W = s.world, L = W.ladeira; if (!L) return; let n = 0; for (let k = 0; k < L.chao.length; k++) { const c = W.cellAt(k % W.gc * W.GS + W.GS / 2, floor(k / W.gc) * W.GS + W.GS / 2); if (L.pesa('neve', k, ESF_NEVE[min(3, floor(c.neve + .35))])) n++; if (L.pesa('lama', k, c.lama > s.frame || c.alagado ? LAMA : 0)) n++ } if (n) W.refaz() }
  function neve(s) {
    let soma = 0; for (const c of s.world.cells) { const K = Climate.at(s, c.x, c.y), antes = c.neve; if (K.temp < .27 && K.rain > .2) c.neve = min(3, c.neve + .55 * K.rain * (K.event === 'tempestade' ? 2 : 1)); else if (K.temp > .3 && c.neve > 0) c.neve = max(0, c.neve - .1 - 3 * (K.temp - .3)); if (c.neve > .5) soma++; c.degelo = max(0, antes - c.neve) }
    s.tot.est_neveParte = soma / s.world.cells.length; const g = o => { const c = s.world.cellAt(o.x, o.y), T = Climate.at(s, o.x, o.y).temp; o.frioGuarda = c.neve > .5 ? .35 : T < .22 ? .6 : 1 }; for (const L of [s.world.caves, s.world.camps, s.world.funds]) for (const o of L) g(o);
  }
  const frio = o => o.frioGuarda ?? 1, coberto = (s, d) => { if (!on(s)) return false; if (d.res === 'c') return s.est2.mare > 0 && s.world.novo.seaBank(d.x, d.y) < 60; return CHAO.has(d.res) && s.world.cellAt(d.x, d.y).neve >= 1.5 };
  // ---------- Gelo ----------
  function gelo(s) {
    const W = s.world, E = s.est2, abre = [], fecha = []; for (const g of E.agua) { const T = Climate.at(s, g.k % W.gc * W.GS + 16, floor(g.k / W.gc) * W.GS + 16).temp; g.frio = T < .2 ? min(4, g.frio + 1) : max(0, g.frio - (T > .27 ? 2 : .5)); g.fino = g.gelo && T > .2; if (!g.gelo && g.frio >= 2) { g.gelo = true; abre.push(g.k) } else if (g.gelo && g.frio <= 0) { g.gelo = false; fecha.push(g.k) } }
    if (abre.length) W.passagem(abre, 'gelo'); if (fecha.length) W.passagem(fecha, null); if (abre.length + fecha.length) { E.porK = new Map(E.agua.filter(g => g.gelo).map(g => [g.k, g])); tally(s, 'congelou', abre.length) } s.tot.est_gelo = E.porK?.size || 0;
  }
  function quebra(s) {
    const E = s.est2, W = s.world; if (!E.porK?.size) return; for (const a of s.agents) { const k = W.cellOf(a.x, a.y), g = E.porK.get(k); if (!g || a.dentro || W.bank(a.x, a.y) > 0) continue; if (a.passouGelo !== g.k) { a.passouGelo = g.k; tally(s, 'passouNoGelo') } if (!g.fino || s.rng() > .025) continue; const q = W.shore({ x: a.x, y: a.y }, { x: a.x, y: a.y }); let b = null; for (let r = 24; r < 300 && !b; r += 24) for (let i = 0; i < 12; i++) { const x = a.x + r * Math.cos(i * .5236), y = a.y + r * sin(i * .5236); if (W.bank(x, y) > 8) { b = { x, y }; break } } if (b || q) { a.x = (b || q).x; a.y = (b || q).y } a.wait = 90; a.running = false; a.task = null; a.energy = max(0, a.energy - 12); tally(s, 'quebrouGelo'); s.emit('queda', a, a.name + ' caiu na água gelada quando o gelo quebrou.', 0, a.x, a.y); Life.hurt(s, a, 6 + 8 * s.rng(), 'gelo') }
  }
  // ---------- Neblina e maré ----------
  const sorteDia = (d, i) => { const v = sin(d * 127.1 + i * 311.7) * 43758.5453; return v - floor(v) }, regiao = (s, x, y) => floor(x / 650) * 7 + floor(y / 650) * 131;
  function neblina(s, x, y) { if (!on(s)) return false; const f = (s.frame + (s.dayOffset || 0)) / DIA; if (f % 1 > .17) return false; const c = s.world.cellAt(x, y); return min(s.world.fresh(x, y), s.world.novo.seaBank(x, y)) < 170 && sorteDia(floor(f), regiao(s, x, y)) < .2 + .35 * cl(s.world.moist(x, y)) && !(c.neve > 2) }
  function mare(s) { const E = s.est2, v = sin(s.frame / DIA * 4 * Math.PI), m = v < -.55 ? -1 : v > .55 ? 1 : 0; if (m === E.mare) return; if (m === -1 && E.raso.length) { s.world.passagem(E.raso, 'mare'); tally(s, 'mares') } else if (E.mare === -1) s.world.passagem(E.raso, null); E.mare = m }
  // ---------- Cheia por rio ----------
  // Cada rio guarda de onde vem a água (regiões do trecho de cima), para quem entrega e que lotes alcança quando enche.
  function rede(s) {
    const W = s.world, D = W.novo.degrauEm, L = W.rios.map(R => { const n = R.pts.length, alto = []; for (let k = 0; k < 5; k++) alto.push(R.pts[floor(k * n * .5 / 5)]); return { R, id: R.id, alto, nivel: 0, chega: 0, cheio: false, vaus: [], lotes: [], v: R.pts[n - 1].v || 1, cheias: 0 } }), porR = new Map(L.map(r => [r.R, r])), porId = new Map(L.map(r => [r.id, r])); for (const r of L) r.pai = r.R.fim === 'rio' ? porId.get(r.R.pai) : null;
    for (let k = 0; k < W.vau.length; k++) if (W.vau[k]) { const r = porR.get(W.novo.trecho(k % W.gc * W.GS + 16, floor(k / W.gc) * W.GS + 16)?.s.R); if (r) r.vaus.push(k) }
    for (const c of W.cells) { if (!c.arable) continue; const t = W.novo.trecho(c.x, c.y); if (!t || t.r < MundoAgua.RASO || t.meio - t.r > 30 + 2.2 * t.r) continue; const p = pertoDe(t.s.R, c); const dif = D(c.x, c.y) - D(p.x, p.y); if (dif <= 1) { c.sobeAgua = dif; const r = porR.get(t.s.R); if (r) { r.lotes.push(c); c.varzea = true } } } return L;
  }
  function pertoDe(R, c) { let b = R.pts[0], bd = 1e9; for (const p of R.pts) { const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2; if (d < bd) { bd = d; b = p } } return b }
  function cheias(s, m) {
    const E = s.est2, W = s.world, novo = new Map(); for (const r of E.rios) { let q = 0; for (const p of r.alto) { const K = Climate.at(s, p.x, p.y), c = W.cellAt(p.x, p.y); q += (max(0, K.rain - (K.normal ?? .5) - .03) * 1.6 + (K.event === 'tempestade' ? .45 : 0) + min(.5, .5 * (c.degelo || 0))) / r.alto.length } /* o leito comporta a chuva normal do lugar; enche com o que passa dela */ r.nivel = min(2.2, max(0, r.nivel * .72 + q + r.chega - .06)); if (r.pai) novo.set(r.pai, (novo.get(r.pai) || 0) + .3 * max(0, r.nivel - .3) * min(1, 1.5 * r.v / r.pai.v)) } for (const r of E.rios) r.chega = min(.6, novo.get(r) || 0);
    for (const r of E.rios) { if (!r.cheio && r.nivel > 1 - (typeof Encosta !== 'undefined' ? Encosta.leito(s, r.id) : 0)) enche(s, r, m); else if (r.cheio && r.nivel < .6) baixa(s, r) } s.tot.est_nivelMax = max(s.tot.est_nivelMax || 0, ...E.rios.map(r => r.nivel), 0);
  }
  function enche(s, r, m) {
    const W = s.world, KEYS = s.econ.KEYS; r.cheio = true; r.cheias++; tally(s, 'cheias'); if (r.vaus.length) W.passagem(r.vaus, 'fecha'); let rocas = 0, molhou = 0; const M = s.terra?.M, dentro = new Set(r.lotes.filter(c => (!M || !M[c.id] || c.sobeAgua + M[c.id] <= 1) && !(typeof Encosta !== 'undefined' && Encosta.guarda(s, r, c)))); for (const c of dentro) { c.alagado = true; if (c.crop) { rocas++; if (typeof Lavoura !== 'undefined') Lavoura.lost?.(s, c.crop.planter); const D = s.all[c.crop.planter]?.dorChao; if (D) D.cheia += 1; c.crop = null; s.emit('destroy', null, '', 0, c.x, c.y) } }
    // O que está guardado no chão molha: perde-se parte do que apodrece.
    for (const L of [W.caves, W.camps, W.funds]) for (const o of L) if (o.stock && !o.dead && dentro.has(W.cellAt(o.x, o.y))) { let x = 0; for (const k of KEYS) { const g = s.econ.GOODS[k]; if (!(o.stock[k] > 0) || !(g.rot > 0) || g.unit) continue; const p = .3 * o.stock[k]; o.stock[k] -= p; m.spoiledBag[k] += p; x += p } if (x > .05) { molhou++; o.molhou = max(x, .6 * (o.molhou || 0)); o.vezesMolhou = (o.vezesMolhou || 0) + 1; tally(s, 'estoqueMolhado', x) } }
    tally(s, 'rocas', rocas); tally(s, 'casasMolhadas', molhou); if (r.lotes.length) { const p = r.R.pts[floor(r.R.pts.length * .6)]; s.emit('night', null, 'Um rio encheu' + (rocas ? ' e levou ' + rocas + (rocas > 1 ? ' roças' : ' roça') : r.vaus.length ? ' e os vaus dele ficaram fundos demais' : '') + '.', 0, p.x, p.y) }
  }
  function baixa(s, r) { const W = s.world; r.cheio = false; if (typeof Encosta !== 'undefined') Encosta.lava(s, r); if (r.vaus.length) W.passagem(r.vaus, null); for (const c of r.lotes) { if (!c.alagado) continue; c.alagado = false; c.lama = s.frame + 2 * FPM; const g = min(.18, max(0, min(3, c.base + .6) - c.fert)); c.fert += g; if (c.N != null) c.N = min(1.4, c.N + .15); if (g > 0) tally(s, 'lamaFertil') } if (r.lotes.length) { const p = r.R.pts[floor(r.R.pts.length * .6)]; s.emit('night', null, 'Um rio baixou e deixou lama nova na beira.', 0, p.x, p.y) } }
  // ---------- Deserto florido ----------
  function florada(s) { for (const c of s.world.cells) if (c.biome === 'deserto' && c.vegMax > 0 && Climate.at(s, c.x, c.y).rain > .24) { if (!(c.flor > s.frame)) tally(s, 'florada'); c.flor = s.frame + 2 * FPM; c.veg = min(.1, c.veg + .03) } }
  function minute(s, m) { if (!on(s)) return; neve(s); gelo(s); florada(s); if (porRio(s)) cheias(s, m); neveNoChao(s) }
  function every10(s) { if (!on(s)) return; if (s.frame % 30 === 0) { mare(s); quebra(s) } }
  const cheio = s => !!s.est2?.rios.some(r => r.cheio);
  // ---------- Desenho ----------
  let floco = null; function mancha() { if (floco) return floco; const c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'); for (let y = 0; y < 72; y += 2) for (let x = 0; x < 72; x += 2) { const d = hypot(x - 36, y - 36) / 36, h = sin(x * 12.9 + y * 78.2) * 43758.5, r = h - floor(h); if (r > d * d * 1.25 - .05) { g.fillStyle = r > .5 ? '#f6fbff' : '#e3eef7'; g.fillRect(x, y, 2, 2) } } return floco = c }
  function pinta(ctx, s, vista) {
    if (!on(s) || !s.est2) return; const W = s.world; for (const g of s.est2.porK?.values() || []) { const x = g.k % W.gc * W.GS, y = floor(g.k / W.gc) * W.GS; if (!vista(x + 16, y + 16)) continue; ctx.globalAlpha = g.fino ? .45 : .75; ctx.fillStyle = '#d3ecf6'; ctx.fillRect(x, y, 32, 32); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + (g.k * 7) % 20, y + (g.k * 11) % 26, 9, 1) }
    for (const c of W.cells) { if (!vista(c.x, c.y)) continue; if (c.alagado) { ctx.globalAlpha = .5; ctx.fillStyle = '#4aa9c4'; ctx.fillRect(c.x - 24, c.y - 24, 48, 48) } else if (c.lama > s.frame) { ctx.globalAlpha = .28; ctx.fillStyle = '#5d4630'; ctx.fillRect(c.x - 24, c.y - 24, 48, 48) } if (c.neve > .2 && c.arable !== false) { ctx.globalAlpha = min(.92, .3 + .28 * c.neve); ctx.drawImage(mancha(), c.x - 36, c.y - 36) } } ctx.globalAlpha = 1;
  }
  return { on, porRio, init, minute, every10, frio, coberto, neblina, cheio, pinta };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Estacoes', ordem: 92, mod: Estacoes });
