/* obras-lugar.js — Obras que só valem pelo lugar onde ficam (MV-32 e MV-33, #939 e #940; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §32 a §35). Só no mundo novo (cfg.mundo=2). cfg.obrasLugar=0 desliga.
   Cada obra é feita em partes; qualquer um pode pôr uma parte, e só funciona inteira. Gasta com chuva, vento e uso, e quem usa pode consertar.
     CISTERNA         guarda chuva coberta junto de casa (sede.js bebe dela).
     QUEBRA-VENTO     sebe que corta o vento em volta (intemperie.js).
     FUNIL            muros baixos por onde o bicho costuma passar: caçar ali é mais fácil, e mais ainda em grupo.
     FOSSO            buraco coberto no caminho do bicho: pega sozinho. Também derruba gente que não sabe dele.
     CURRAL DE MARÉ   cerca na praia que prende peixe quando a maré baixa.
   As outras da primeira leva já existem: patamar, canteiro, dique e açude (encosta.js), escada, corda, rampa e ponte (terra-mexida.js), cerca de pesca (technic.js), porão (despensa.js) e mirante (torre.js, que do alto enxerga mais longe).
   A IDEIA vem do aperto que a pessoa sentiu: sede em casa, frio de vento, caça que escapou, praia pobre. Quem vê uma obra aprende: depressa se é da própria casa, devagar se ainda está pela metade.
   Medidas em s.tot.ol_*. */
var ObrasLugar = (() => {
  'use strict';
  const { min, max, abs, hypot, round, floor, exp } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['obraLugar', 'pegarObra']);
  const on = s => !!s.world.novo && s.cfg.obrasLugar !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['ol_' + k] = (t['ol_' + k] || 0) + n }, dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  // w, s, t: madeira, pedra e tempo de CADA parte; n: quantas partes; gasto: quanto perde por minuto.
  const O = {
    cisterna: { nome: 'uma cisterna', w: .4, s: 1.6, t: .7, n: 3, gasto: .006, r: 60 }, sebe: { nome: 'um quebra-vento', w: .9, s: .2, t: .5, n: 3, gasto: .01, r: 90 },
    funil: { nome: 'um funil de caça', w: .4, s: 1.4, t: .7, n: 5, gasto: .006, r: 120 }, fosso: { nome: 'um fosso coberto', w: .8, s: 0, t: 1, n: 2, gasto: .02, r: 34 }, mare: { nome: 'um curral de maré', w: .4, s: 1.4, t: .7, n: 3, gasto: .012, r: 40 }
  };
  function init(s) { if (on(s)) s.lugarObras = { L: [], serial: 0 } }
  const lista = (s, tipo) => on(s) && s.lugarObras ? s.lugarObras.L.filter(o => o.pronta && (!tipo || o.tipo === tipo)) : [];
  // Por onde o bicho passa: marca que se apaga devagar.
  function trilhas(s) { const W = s.world; for (const c of W.cells) if (c.passaBicho) c.passaBicho *= .96; for (const n of W.animals) if (!n.dead && n.wild && !Nature.SPECIES[n.species]?.small && n.walking) { const c = W.cellAt(n.x, n.y); c.passaBicho = (c.passaBicho || 0) + 1 } }
  function minute(s) {
    if (!on(s)) return; const W = s.world, L = s.lugarObras.L; trilhas(s); for (const c of W.cells) c.abrigoVento = 0; for (const a of s.agents) if (a.cave) a.cave.cisterna = 0; const conta = {};
    for (let i = L.length - 1; i >= 0; i--) {
      const o = L[i], D = O[o.tipo], K = Climate.at(s, o.x, o.y); if (!o.pronta) { if (s.frame - o.em > 25 * FPM) { L.splice(i, 1); tally(s, 'abandonada') } continue } o.int -= D.gasto * (.5 + K.rain * (K.event === 'tempestade' ? 2.5 : 1)); if (o.int <= 0) { L.splice(i, 1); tally(s, 'caiu'); s.emit('destroy', null, D.nome[0].toUpperCase() + D.nome.slice(1) + ' caiu por falta de cuidado.', 0, o.x, o.y); continue } conta[o.tipo] = (conta[o.tipo] || 0) + 1;
      if (o.tipo === 'cisterna') { const G = s.agents.filter(a => dist(a.cave, o) < 110); o.agua = cl((o.agua || 0) + 3.2 * max(0, K.rain - .15) * o.q - G.length / 7.5, 0, 16); for (const a of G) a.cave.cisterna = max(a.cave.cisterna || 0, o.agua); if (G.length && o.agua > 0) tally(s, 'beberamCisterna', G.length) }
      else if (o.tipo === 'sebe') { for (const c of W.cells) if (abs(c.x - o.x) < D.r && abs(c.y - o.y) < D.r) c.abrigoVento = 1 }
      else if (o.tipo === 'fosso') { for (const n of W.animals) if (!n.dead && n.wild && !Nature.SPECIES[n.species]?.small && dist(n, o) < D.r && s.rng() < .22 * o.q) { n.dead = true; n.cause = 'caça'; n._cc = true; o.carne = (o.carne || 0) + .8 * (n.meat || 0); o.int -= .15; tally(s, 'fossoPegou'); break } if (o.carne) o.carne = o.carne > .05 ? .82 * o.carne : 0; for (const a of s.agents) if (!a.dentro && dist(a, o) < 16 && !o.sabem.has(a.id) && a.cave !== o.casa) { o.sabem.add(a.id); if (s.rng() < .25) { Life.hurt(s, a, 6 + 10 * s.rng(), 'fosso'); tally(s, 'fossoFeriu') } } }
      else if (o.tipo === 'mare') { const m = s.est2?.mare ?? 0; if (m === -1 && o.antes !== -1) { const x = 1.5 * o.q * (.6 + .8 * s.rng()); o.carne = min(4, (o.carne || 0) + x); tally(s, 'marePegou', x) } o.antes = m; if (o.carne) o.carne *= .8 }
    }
    for (const k in O) s.tot['ol_' + k] = conta[k] || 0;
    // Aperto vira ideia; obra vista vira saber.
    for (const a of s.agents) {
      if (!a.adult || !a.cave) continue; const E = a.apertoLugar ??= {}; for (const k in E) E[k] *= .97; const f = typeof Sede !== 'undefined' && Sede.on(s) ? Sede.fonte(s, a) : 1; if (!f) E.cisterna = (E.cisterna || 0) + .5; if ((a.thermalStress || 0) > .05 && typeof Intemperie !== 'undefined' && Intemperie.vento(s, a.cave.x, a.cave.y) > .45) E.sebe = (E.sebe || 0) + .4; if (a.caçaPerdida) { E.funil = (E.funil || 0) + .6 * a.caçaPerdida; E.fosso = (E.fosso || 0) + .5 * a.caçaPerdida; a.caçaPerdida = 0 } if (a.task?.kind === 'marisco') E.mare = (E.mare || 0) + .5;
      const sabe = a.sabeLugar ??= new Set(); for (const k in E) if (!sabe.has(k) && E[k] > 1.5 && s.rng() < .012 * min(4, E[k]) * (.4 + (a.strategy?.invent ?? .5))) { sabe.add(k); tally(s, 'ideias') } for (const o of L) if (!sabe.has(o.tipo) && dist(a, o) < 150 && s.rng() < (o.casa === a.cave ? .3 : o.pronta ? .08 : .04)) { sabe.add(o.tipo); tally(s, 'aprendeu') } if (sabe.size) for (const o of L) if (o.casa === a.cave) o.sabem.add(a.id);
    }
  }
  const tem = (a, k) => (a.stock[k] || 0) + (a.cave?.stock?.[k] || 0), livre = (s, a) => max(0, s.econ.hand(a) - s.econ.load(a.stock));
  // Onde cabe: depende do que a obra faz.
  function onde(s, a, tipo) {
    const W = s.world, h = a.cave, L = s.lugarObras.L, perto = (r, nota) => { let b = null, bv = 0; const c0 = W.cellAt(h.x, h.y), R = Math.ceil(r / 48); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const p = c0.c + i, q = c0.r + j; if (p < 0 || q < 0 || p >= W.cols || q >= W.rows) continue; const c = W.cells[q * W.cols + p]; if (!c.arable || c.crop || L.some(o => dist(o, c) < 46)) continue; const v = nota(c); if (v > bv) { bv = v; b = c } } return b && { x: b.x, y: b.y, v: bv } };
    if (L.some(o => o.tipo === tipo && dist(o, h) < (tipo === 'fosso' || tipo === 'funil' ? 420 : 150))) return null; if (tipo === 'cisterna') return perto(90, c => 1 - dist(c, h) / 300 + .1); if (tipo === 'sebe') return perto(80, c => 1 - dist(c, h) / 200); if (tipo === 'mare') return perto(330, c => W.novo.bioma(c.x, c.y) === 'praia' && W.novo.seaBank(c.x, c.y) < 60 ? 1 - dist(c, h) / 500 : 0); const p = perto(340, c => dist(c, h) < 90 ? 0 : c.passaBicho || 0); return p && p.v > 1.2 ? p : null;
  }
  // Fosso e funil: p.v é quanto bicho passa ali (soma que se apaga em uns 25 min). O fosso pega 1 em 5 dos que passam por minuto e dura uns 25 min: perto de 0,35 de carne por ponto.
  function ganho(s, a, x, tipo, p) { const V = x.V, casa = s.agents.filter(b => b.cave === a.cave).length; if (tipo === 'cisterna') return 3 + 1.6 * casa; if (tipo === 'sebe') return 1 + 12 * (a.thermalStress || 0); if (tipo === 'mare') return 5 * V.p; const carne = q => 2.8 * Math.log1p(q / 2.8) * V.m; if (tipo === 'funil') return carne(.4 * min(10, p.v || 1)) * (.5 + (a.solidarity ?? .5)); return carne(.35 * min(10, p.v || 1)) }
  function options(s, a, x) {
    if (!on(s)) return; for (const o of s.lugarObras.L) if ((o.carne || 0) > .3 && dist(a, o) < 420 && (o.sabem.has(a.id) || o.casa === a.cave) && livre(s, a) > .3) x.consider({ kind: 'pegarObra', site: { x: o.x, y: o.y, kind: 'spot', uid: o.uid }, o, t: .15 }, min(o.carne, livre(s, a)) * (o.tipo === 'mare' ? x.V.p : x.V.m) - (o.casa === a.cave ? 0 : .8 * (a.honesty ?? a.solidarity ?? .5)) - x.work(.15) - x.travel(o));
    if (!a.adult || a.pregnant || !a.cave || !a.sabeLugar?.size) return; const pode = D => tem(a, 'w') >= D.w && tem(a, 's') >= D.s;
    // Continuar ou consertar obra que me serve vale mais do que começar outra.
    let meu = null; for (const o of s.lugarObras.L) if (dist(o, a.cave) < 420 && a.sabeLugar.has(o.tipo) && (!o.pronta || o.int < .5)) { const D = O[o.tipo]; const v = o.pronta ? ganho(s, a, x, o.tipo, { v: 3 }) * .5 * (1 - o.int) : ganho(s, a, x, o.tipo, { v: 3 }) * (.35 + .5 * o.partes / D.n); if (!pode(D)) { Querer.falta(s, a, { w: D.w, s: D.s }, v - x.work(D.t) - x.travel(o)); continue } if (!meu || v > meu.v) meu = { v, o, D } }
    if (meu) { x.consider({ kind: 'obraLugar', site: { x: meu.o.x, y: meu.o.y, kind: 'spot', uid: meu.o.uid }, o: meu.o, tipo: meu.o.tipo, t: meu.D.t }, meu.v - meu.D.w * x.V.w - meu.D.s * x.V.s - x.work(meu.D.t) - x.travel(meu.o)); return }
    for (const k of a.sabeLugar) { const D = O[k]; if (!D || !((a.apertoLugar?.[k] || 0) > .4)) continue; const p = onde(s, a, k); if (!p) continue; if (!pode(D)) { Querer.falta(s, a, { w: D.w, s: D.s }, ganho(s, a, x, k, p) - x.work(D.t) * (1 + .35 * (D.n - 1)) - x.travel(p)); continue } x.consider({ kind: 'obraLugar', site: { x: p.x, y: p.y, kind: 'spot', uid: 'obraLugar' }, tipo: k, t: D.t }, ganho(s, a, x, k, p) - (D.w * x.V.w + D.s * x.V.s + x.work(D.t)) * (1 + .35 * (D.n - 1)) - x.travel(p)) }
  }
  function finish(s, a, t) {
    if (t.kind === 'pegarObra') { const o = t.o, g = min(o.carne || 0, livre(s, a)); if (!(g > .03)) return 0; o.carne -= g; const k = o.tipo === 'mare' ? 'p' : 'm'; s.econ.produce(s, a, k, g); o.usos = (o.usos || 0) + 1; tally(s, k === 'p' ? 'peixeMare' : 'carneFosso', g); if (o.casa !== a.cave) tally(s, 'pegouDeOutro'); a.detail = 'Recolheu o que a obra pegou.'; return g }
    const D = O[t.tipo], h = a.cave, L = s.lugarObras.L; if (!D || !h || tem(a, 'w') < D.w || tem(a, 's') < D.s) return 0; let o = t.o && L.includes(t.o) ? t.o : null; if (t.o && !o) return 0;
    for (const k of ['w', 's']) if (D[k]) { const q = s.econ.draw(a.stock, k, D[k]); if (q < D[k]) s.econ.draw(h.stock, k, D[k] - q); s.acc.input[k] += D[k] } if (!o) { o = { uid: 'ol' + ++s.lugarObras.serial, tipo: t.tipo, x: t.site.x, y: t.site.y, partes: 0, int: 1, q: .8, pronta: false, casa: h, em: s.frame, fez: new Map(), sabem: new Set([a.id]) }; L.push(o); tally(s, 'comecou') }
    o.fez.set(a.id, (o.fez.get(a.id) || 0) + 1); o.sabem.add(a.id); if (o.pronta) { o.int = min(1, o.int + .6); tally(s, 'conserto'); a.detail = 'Consertou ' + D.nome + '.'; return 1 } if (++o.partes >= D.n) { o.pronta = true; o.int = 1; o.q = .7 + .4 * (1 - exp(-(a.exp?.b || a.exp?.k || 0) / 8)); tally(s, 'fez_' + o.tipo); s.emit('build', a.id, a.name + ' terminou ' + D.nome + (o.fez.size > 1 ? ' com mais ' + (o.fez.size - 1) : '') + '.', 1, o.x, o.y) } a.detail = 'Trabalhou em ' + D.nome + '.'; return 1;
  }
  // Caçar dentro do funil: o bicho fica encurralado; com mais gente, mais ainda. Usado por economy.js na dureza da presa.
  function dureza(s, n) { if (!on(s)) return 1; for (const o of s.lugarObras?.L || []) if (o.pronta && o.tipo === 'funil' && dist(o, n) < O.funil.r) { let k = 0; for (const b of s.agents) if (b.task?.kind === 'hunt' && dist(b, o) < 200) k++; return max(.35, .75 - .1 * k) } return 1 }
  const falhou = (s, a) => { if (on(s)) a.caçaPerdida = (a.caçaPerdida || 0) + 1 };
  const label = (s, a, t) => t.kind === 'pegarObra' ? ['Recolhendo o que a obra pegou', 'meat'] : ['Fazendo ' + (O[t.tipo]?.nome || 'uma obra'), 'hammer'];
  function desenha(ctx, s, vista) {
    if (!on(s) || !s.lugarObras) return; for (const o of s.lugarObras.L) { if (!vista(o.x, o.y)) continue; const x = round(o.x), y = round(o.y), R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h) }; ctx.globalAlpha = o.pronta ? 1 : .55;
      if (o.tipo === 'cisterna') { R(-11, -8, 22, 14, '#6f665b'); R(-9, -6, 18, 10, '#3d8fa5'); R(-9, -6, 18, 3, '#9a9184') } else if (o.tipo === 'sebe') for (let k = -3; k <= 3; k++) { R(k * 9 - 3, -9 + abs(k), 8, 10, '#3f7a3a'); R(k * 9 - 1, -8 + abs(k), 4, 4, '#63a052') } else if (o.tipo === 'funil') for (let k = 0; k < 9; k++) { R(-46 + k * 5, -26 + k * 2.6, 4, 4, '#8d8373'); R(-46 + k * 5, 24 - k * 2.6, 4, 4, '#a39a88') } else if (o.tipo === 'fosso') { R(-12, -7, 24, 13, '#2c2119'); for (let k = 0; k < 6; k++) R(-11 + k * 4, -8, 2, 14, '#8a6a42') } else for (let k = 0; k < 9; k++) R(-20 + k * 5, -8 + abs(k - 4) * 3, 4, 4, '#7f7768'); ctx.globalAlpha = 1 }
  }
  return { on, KINDS, O, init, minute, options, finish, label, lista, dureza, falhou, desenha };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'ObrasLugar', ordem: 105, mod: ObrasLugar });
