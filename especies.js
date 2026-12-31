/* especies.js — Espécies novas (MV-26, #933; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §26). Só no mundo novo (cfg.mundo=2). cfg.especies=0 desliga.
   Cada bicho entra porque muda uma escolha:
     BÚFALO   carne para muita gente e perigo para quem vai só.   CAMELO  puxa carga no seco e aguenta sem pasto.   LHAMA  puxa carga na serra e dá lã.
     PORCO    come o resto da casa, cresce depressa e estraga roça.   JACARÉ  faz da beira da água um lugar de perigo.
     RATO     estoque da casa: cresce com o grão guardado, come e leva doença. Cão e pouca sobra seguram.
     MOSQUITO estoque do lote: nasce em água parada e calor, e leva febre. Peixe por perto, vento e altura reduzem.
   Medidas em s.tot.es_*. */
var Especies = (() => {
  'use strict';
  const { min, max, abs, hypot, round } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const on = s => !!s.world.novo && s.cfg.especies !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['es_' + k] = (t['es_' + k] || 0) + n };
  // habitat e n ficam vazios na tabela comum, para o vale antigo não mudar; quem espalha é init, pelo bioma novo (mora).
  const NOVAS = {
    bufalo: { name: 'búfalo', art: 'um', hp: 4, tough: 2.7, meat: 14, speed: .95, risk: .8, hide: 2, mora: ['campo', 'estepe', 'savana'], q: 3.5, bando: 6, dieta: 'pasto', cria: .07, vida: 60, corpo: ['boi', { b: '#4a3428', w: '#6b4b38', d: '#33231b' }] },
    camelo: { name: 'camelo', art: 'um', hp: 2.4, tough: 1.1, meat: 7, speed: 1.05, risk: .1, hide: .9, tame: true, difficulty: 1.7, milk: true, draft: true, mora: ['deserto', 'estepe', 'caatinga'], q: 3, bando: 3, dieta: 'pasto', cria: .06, vida: 65, corpo: ['cavalo', { b: '#c79a5c', w: '#d9b57a', d: '#a47b43' }] },
    lhama: { name: 'lhama', art: 'uma', hp: 1.2, tough: .6, meat: 3, speed: .85, risk: 0, hide: .5, tame: true, difficulty: 1.1, wool: true, draft: true, docile: true, mora: ['campo-de-altitude', 'cume'], q: 5, bando: 4, dieta: 'pasto', cria: .13, vida: 45, corpo: ['cabra', { w: '#e8d9bd', g: '#cdb892', k: '#b08a5e' }] },
    porco: { name: 'porco-do-mato', art: 'um', hp: 1.3, tough: .8, meat: 4, speed: .8, risk: .2, hide: .4, tame: true, difficulty: 1.2, crops: true, mora: ['floresta', 'mata-seca', 'mata-umida', 'bosque', 'selva'], q: 5, bando: 4, dieta: 'onivoro', cria: .24, vida: 35, corpo: ['javali', { b: '#d59a88', d: '#b97c6c' }] },
    jacare: { name: 'jacaré', art: 'um', hp: 2.4, tough: 1.9, meat: 4, speed: .55, risk: .8, predator: 1, hide: 1, mora: ['pantano', 'mangue', 'varzea', 'selva'], q: 3, bando: 2, dieta: 'carne', cria: .05, vida: 80, beira: true, corpo: ['cobra', { g: '#4d6b3a', y: '#7f9450' }] }
  };
  function registra() { for (const [k, d] of Object.entries(NOVAS)) { Nature.SPECIES[k] ??= { ...d, habitat: [], n: 0 }; Nature.DIET[k] = d.dieta; Nature.BREED[k] = d.cria; Nature.LIFE[k] = d.vida; Nature.HABITAT[k] ??= [] } }
  const serve = (W, d, x, y) => d.mora.includes(W.novo.bioma(x, y)) && !W.island?.(x, y) && W.bank(x, y) > (d.beira ? 8 : 20) && (!d.beira || W.fresh(x, y) < 70);
  function init(s) {
    if (!on(s)) return; registra(); const W = s.world, r = World.random(s.cfg.seed + 'bichos'), area = W.w * W.h / (2600 * 1700), arav = W.cells.filter(c => c.arable), n0 = W.animals.length; s.especies = { ratos: 0 };
    for (const [k, d] of Object.entries(NOVAS)) { const C = arav.filter(c => serve(W, d, c.x, c.y)); const quer = round(d.q * area * min(1.6, 2.2 * C.length / max(1, arav.length)) * (d.docile ? s.cfg.docile ?? 1 : s.cfg.wild ?? 1)); W.targets[k] = quer; for (let i = 0; i < quer && C.length;) { const c = C[Math.floor(r() * C.length)]; for (let j = 0; j < d.bando && i < quer; j++, i++) { const n = Nature.makeAnimal(W.animals.length, k, c.x + (r() - .5) * 40, c.y + (r() - .5) * 34); W.animals.push(n); s.register(n) } } }
    s.tot.es_novos = W.animals.length - n0;
  }
  // Mosquito: água parada, calor e lama. Demora uns minutos para aparecer e para sumir.
  function mosquito(s) { const W = s.world; for (const c of W.cells) { if (!c.arable) continue; const b = c.bio ??= W.novo.bioma(c.x, c.y), K = Climate.at(s, c.x, c.y), parada = (b === 'pantano' || b === 'mangue' ? .9 : b === 'turfeira' ? .5 : W.novo.lakeBank(c.x, c.y) < 90 ? .5 : b === 'varzea' ? .35 : b === 'selva' ? .4 : 0) + (c.lama > s.frame ? .3 : 0) + (c.ditch ? .15 : 0), alvo = cl(parada * cl((K.temp - .38) / .3) * cl(.25 + K.rain) * (W.novo.seaBank(c.x, c.y) < 90 ? .7 : 1)); c.mosq = (c.mosq || 0) + .25 * (alvo - (c.mosq || 0)) } }
  // Quanto a noite é perigosa ali para febre. null quando desligado: vale a regra antiga do bioma.
  const febre = (s, a) => on(s) ? s.world.cellAt(a.x, a.y).mosq || 0 : null;
  const GRAO = ['g', 'y', 'n', 'r', 'f'];
  function ratos(s) {
    const cao = new Set(); for (const n of s.world.animals) if (!n.dead && n.cao?.home) cao.add(n.cao.home); let soma = 0, k = 0;
    for (const c of [...s.world.caves, ...s.world.camps]) { let g = 0; for (const q of GRAO) g += c.stock[q] || 0; const K = min(1, g / 25) * (cao.has(c) ? .3 : 1) * (typeof Despensa !== 'undefined' && Despensa.on(s) && c.despensa ? Despensa.JEITOS[c.despensa.jeito].rato ?? 1 : 1), r = c.ratos ?? .02; c.ratos = cl(r + .22 * r * (K > 0 ? 1 - r / max(.02, K) : -1), .005, 1); if (g < .5 || c.ratos < .05) continue; soma += c.ratos; k++; const come = min(.012, .02 * c.ratos); for (const q of GRAO) { const x = come * (c.stock[q] || 0); if (x > 0) { c.stock[q] -= x; s.acc.spoiledBag[q] = (s.acc.spoiledBag[q] || 0) + x; tally(s, 'ratoComeu', x) } } if (c.ratos > .4) for (const a of s.agents) if (a.cave === c && s.rng() < .012 * c.ratos) { Health.expose(s, a, 'disenteria', .35); tally(s, 'ratoDoenca') } }
    s.tot.es_ratosMedia = k ? soma / k : 0;
  }
  function minute(s) {
    if (!on(s)) return; mosquito(s); ratos(s); const W = s.world, viv = {}; for (const n of W.animals) if (!n.dead && NOVAS[n.species]) viv[n.species] = (viv[n.species] || 0) + 1; for (const k in NOVAS) s.tot['es_' + k] = viv[k] || 0;
    for (const n of W.animals) {
      if (n.dead) continue; const c = W.cellAt(n.x, n.y);
      if (n.species === 'jacare' && n.wild) { n.food = min(1, (n.food ?? .7) + (W.fresh(n.x, n.y) < 80 ? .035 : 0)); if (W.fresh(n.x, n.y) > 60 && n.toca0) { n.tx = n.toca0.x; n.ty = n.toca0.y } else if (W.fresh(n.x, n.y) < 45) n.toca0 = { x: n.x, y: n.y } }
      else if (n.species === 'camelo') n.food = min(1, (n.food ?? .7) + .018); // guarda gordura: gasta menos
      else if (n.species === 'porco' && !n.wild && n.pen?.stock) { let x = 0; for (const q of ['f', 'r', 'u']) { const y = min(.05, .03 * (n.pen.stock[q] || 0)); if (y > 0) { n.pen.stock[q] -= y; s.acc.input[q] = (s.acc.input[q] || 0) + y; x += y } } n.food = min(1, (n.food ?? .7) + .03 + x) }
    }
  }
  // Desenho: corpo de um bicho parecido, com outra cor e tamanho.
  const corpo = (k, B) => { const d = NOVAS[k]; return d && B[d.corpo[0]] ? { ...B[d.corpo[0]], colors: { ...B[d.corpo[0]].colors, ...d.corpo[1] } } : null };
  return { on, init, minute, NOVAS, febre, corpo };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Especies', ordem: 97, mod: Especies });
