/* lugares-raros.js — Recife, duna, terra vulcânica e lenha trazida pelo mar (MV-43; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §7). Só no mundo novo (cfg.mundo=2). cfg.raros=0 desliga.
   Não são nomes novos de bioma: são marcas em lotes (c.raro), para o resto do jogo continuar lendo o bioma de baixo.
     RECIFE     mar raso e quente junto da praia: muito peixe variado e concha a pé, na maré baixa ainda mais; barco que passa por cima encalha.
     DUNA       areia solta com vento: anda devagar e cobre roça; mato ou cerca viva a segura. O rastro de bicho se apaga nela.
     VULCÂNICA  em volta de um vulcão calmo: chão muito fértil, pedra vidrada fácil de lascar e água quente que aquece no frio. O vulcão pode acordar (desastres.js).
     PRAIA      tempestade no mar joga lenha na areia.
   Medidas em s.tot.lr_*. */
var LugaresRaros = (() => {
  'use strict';
  const { min, max, abs, hypot, floor, round, cos, sin } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['catarRaro']), on = s => !!s.world.novo && s.cfg.raros !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['lr_' + k] = (t['lr_' + k] || 0) + n };
  const Q = { recife: [['p', .9, .35, 'peixe do recife'], ['c', .6, .25, 'conchas do recife']], vulcanica: [['s', 1, .3, 'pedra vidrada']], lenha: [['w', .9, .2, 'lenha que o mar trouxe']] };
  function init(s) {
    s.vulcoes = []; if (!on(s)) return; const W = s.world, N = W.novo, r = World.random(s.cfg.seed + 'raros'), R = s.raros = { recife: [], duna: [], vulcanica: [], praia: [] };
    for (const c of W.cells) { const b = c.bio ??= N.bioma(c.x, c.y); if (b === 'praia' && c.arable) R.praia.push(c); if (b === 'praia' && c.arable && N.temp(c.x, c.y) > .6 && N.seaBank(c.x, c.y) < 45) { const k = floor(c.x / 300) * 31 + floor(c.y / 300) * 17, v = sin(k * 91.7 + s.cfg.seed.length) * 43758.5; if (v - floor(v) < .4) { c.raro = 'recife'; c.temRaro = 1; R.recife.push(c) } } }
    const areia = W.cells.filter(c => c.arable && !c.raro && (c.bio === 'deserto' && N.solo(c.x, c.y) === 'arenoso' || c.bio === 'praia' && N.seaBank(c.x, c.y) > 30)); for (const c of areia) if (r() < .3) { c.raro = 'duna'; c.raroForca = 1; R.duna.push(c); W.ladeira?.pesa('duna', W.cellOf(c.x, c.y), 2.4) }
    // Um vulcão calmo no ponto mais alto de uma serra, em uma a cada quatro sementes montanhosas (ou se cfg.vulcao for 1).
    let alto = null; for (const c of W.cells) if (c.arable && (!alto || N.elev(c.x, c.y) > N.elev(alto.x, alto.y))) alto = c; const sorte = r(); if (alto && N.degrauEm(alto.x, alto.y) >= 7 && (+s.cfg.vulcao > 0 || s.cfg.vulcao !== 0 && sorte < .25)) { const v = { x: alto.x, y: alto.y, r: 290 }; s.vulcoes.push(v); for (const c of W.cells) { const d = hypot(c.x - v.x, c.y - v.y); if (!c.arable || d > v.r || c.raro) continue; c.raro = 'vulcanica'; c.temRaro = 1; const g = .5 * (1 - d / v.r / 1.4); c.base = min(1.3, c.base + g); c.fert = min(1.3, c.fert + g); R.vulcanica.push(c) } const p = R.vulcanica[floor(r() * R.vulcanica.length)]; if (p) { p.quente = true; v.fonte = { x: p.x, y: p.y } } }
    for (const k of ['recife', 'duna', 'vulcanica']) s.tot['lr_' + k] = R[k].length;
  }
  function minute(s) {
    if (!on(s) || !s.raros) return; const W = s.world, R = s.raros, mare = s.est2?.mare ?? 0; for (const c of R.recife) c.temRaro = min(1, c.temRaro + .07); for (const c of R.vulcanica) c.temRaro = min(1, c.temRaro + .02); s.raros.mare = mare;
    if (R.praia.length) for (const c of R.praia) { if (c.lenhaMar) c.lenhaMar *= .985; if (Climate.at(s, c.x, c.y).event === 'tempestade' && W.novo.seaBank(c.x, c.y) < 60 && s.rng() < .06) { c.lenhaMar = min(1, (c.lenhaMar || 0) + .8); tally(s, 'marTrouxe') } }
    // A duna anda um lote por vez, a favor do vento, onde nada a segura.
    if (R.duna.length && s.frame % (2 * FPM) === 0) { const v = s.fogoMata?.vento ?? 0, n = R.duna.length; for (let q = 0; q < max(1, n * .06); q++) { const i = floor(s.rng() * n), c = R.duna[i], b = W.cellAt(c.x + round(cos(v)) * 48, c.y + round(sin(v)) * 48); if (!b || b === c || !b.arable || b.raro || (b.moita || 0) > .35 || (b.copa || 0) > .4 || b.abrigoVento || W.novo.lakeBank(b.x, b.y) < 20 || W.novo.rbank(b.x, b.y) < 20) continue; c.raro = null; W.ladeira?.pesa('duna', W.cellOf(c.x, c.y), 0); b.raro = 'duna'; W.ladeira?.pesa('duna', W.cellOf(b.x, b.y), 2.4); R.duna[i] = b; tally(s, 'andou'); if (b.crop) { Lavoura.lost?.(s, b.crop.planter); b.crop = null; tally(s, 'cobriuRoca') } } }
    for (const v of s.vulcoes) if (v.fonte) for (const a of s.agents) if (abs(a.x - v.fonte.x) < 60 && abs(a.y - v.fonte.y) < 60) { a.chill = 0; a.thermalStress = 0; a.stamina = min(100, (a.stamina ?? 100) + 8); tally(s, 'aguaQuente') }
  }
  // Barco sobre recife anda devagar e pode encalhar (mar-aberto.js pergunta). A duna apaga o rastro (fauna.js pergunta).
  function encalha(s, a) { if (!on(s) || !s.raros?.recife.length) return 1; const sb = s.world.novo.seaBank(a.x, a.y); if (sb < -90 || sb > 0) return 1; for (const c of s.raros.recife) if (abs(c.x - a.x) < 90 && abs(c.y - a.y) < 90) { const q = a.exp ? 1 - Math.exp(-(a.exp.mar || 0) / 300) : 0; if (s.rng() < .003 * (1.2 - q)) { a.wait = max(a.wait || 0, 40); tally(s, 'encalhou') } return .75 } return 1 }
  const some = (s, p) => on(s) && s.world.cellAt(p.x, p.y).raro === 'duna';
  const livre = (s, a) => max(0, s.econ.hand(a) - s.econ.load(a.stock));
  function options(s, a, x) {
    if (!on(s) || !s.raros || livre(s, a) < .3) return; const mare = s.est2?.mare ?? 0; const tenta = (L, qual, tem) => { if (!L.length) return; let b = null, bv = 0; for (const c of L) { const d = hypot(c.x - a.x, c.y - a.y); if (d > 420) continue; const v = tem(c) * Math.exp(-d / 260); if (v > bv) { bv = v; b = c } } if (!b || tem(b) < .15) return; for (const [k, q, t, n] of Q[qual]) if (x.V[k] > 0) x.consider({ kind: 'catarRaro', site: { x: b.x, y: b.y, kind: 'spot', uid: 'catarRaro' }, qual, bem: k, nome: n, q, t }, q * tem(b) * x.V[k] - x.work(t) - x.travel(b)) };
    tenta(s.raros.recife, 'recife', c => c.temRaro * (mare === -1 ? 1.3 : mare === 1 ? .4 : 1)); tenta(s.raros.vulcanica, 'vulcanica', c => c.temRaro); tenta(s.raros.praia, 'lenha', c => c.lenhaMar || 0);
  }
  function finish(s, a, t) { const c = s.world.cellAt(t.site.x, t.site.y), k = t.qual === 'lenha' ? 'lenhaMar' : 'temRaro', g = min(livre(s, a), t.q * (c[k] || 0)); if (g < .03) return 0; c[k] = max(0, c[k] - .5 * g / t.q); s.econ.produce(s, a, t.bem, g); tally(s, t.qual === 'recife' ? 'doRecife' : t.qual === 'lenha' ? 'lenhaPraia' : 'vidro', g); a.detail = 'Catou ' + t.nome + '.'; return g }
  const label = (s, a, t) => ['Catando ' + t.nome, t.bem === 'p' ? 'fish' : t.bem === 'w' ? 'wood' : t.bem === 'c' ? 'shell' : 'stone'];
  function desenha(ctx, s, vista) {
    if (!on(s) || !s.raros) return; for (const c of s.raros.duna) if (vista(c.x, c.y)) { ctx.fillStyle = '#e9d29a'; for (let k = 0; k < 4; k++) ctx.fillRect(c.x - 22 + k * 3, c.y - 14 + k * 10, 38 - k * 4, 3); ctx.fillStyle = '#c9a968'; for (let k = 0; k < 4; k++) ctx.fillRect(c.x - 20 + k * 3, c.y - 11 + k * 10, 34 - k * 4, 2) }
    for (const c of s.raros.recife) if (vista(c.x, c.y)) for (let k = 0; k < 3; k++) { ctx.fillStyle = ['#e58a8a', '#f0c27a', '#c98bd0'][k]; ctx.fillRect(c.x - 16 + k * 13, c.y - 8 + (k * 11) % 17, 5, 4) } for (const c of s.raros.praia) if (c.lenhaMar > .3 && vista(c.x, c.y)) { ctx.fillStyle = '#8d7a62'; ctx.fillRect(c.x - 12, c.y, 22, 4); ctx.fillStyle = '#b7a386'; ctx.fillRect(c.x - 6, c.y - 5, 16, 3) }
    for (const v of s.vulcoes) if (vista(v.x, v.y)) { ctx.fillStyle = '#3a2f33'; ctx.beginPath(); ctx.ellipse(v.x, v.y, 26, 15, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#6a4038'; ctx.beginPath(); ctx.ellipse(v.x, v.y - 1, 15, 8, 0, 0, 6.3); ctx.fill(); if (v.fonte && vista(v.fonte.x, v.fonte.y)) { ctx.fillStyle = '#7fd0d8'; ctx.beginPath(); ctx.ellipse(v.fonte.x, v.fonte.y, 14, 8, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; for (let k = 0; k < 4; k++) ctx.fillRect(v.fonte.x - 9 + k * 5, v.fonte.y - 6 - (s.frame * .3 + k * 9) % 22, 4, 4) } }
  }
  return { on, KINDS, init, minute, options, finish, label, encalha, some, desenha };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'LugaresRaros', ordem: 111, mod: LugaresRaros });
