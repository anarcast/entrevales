/* despensa.js — Guardar comida do jeito que o lugar deixa (MV-31, #938; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §30). Só no mundo novo (cfg.mundo=2). cfg.despensa=0 desliga.
   Cada jeito depende do ar, do frio e do chão DO PONTO, e não do nome do bioma. Ninguém começa sabendo.
   Quem vê comida estragar pode ter uma ideia, tirada ao acaso entre as que o lugar permite pensar: ninguém pensa em turfa onde não há turfa, nem em gelo onde nunca gelou. Faz, e nos minutos seguintes compara o que estraga com o que estragava. Se não ajudou, larga; se ajudou, mantém, e quem vive perto copia.
   O lugar é que decide o que presta: a mesma ideia salva a comida num canto e não serve no outro.
   Entra em economy.js multiplicando o quanto a comida estraga. Medidas em s.tot.gd_*. */
var Despensa = (() => {
  'use strict';
  const { min, max, hypot, floor, exp } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['fazerDespensa']);
  const on = s => !!s.world.novo && s.cfg.despensa !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['gd_' + k] = (t['gd_' + k] || 0) + n };
  // forca(clima do ponto, casa) = parte do estrago que o jeito evita ali, naquele minuto (0 a 0,8). madeira/pedra/tempo = custo; vida em minutos.
  const JEITOS = {
    varal: { nome: 'um varal de secar', w: .8, s: 0, t: .6, vida: 30, forca: k => .75 * cl((.55 - k.rain) / .4) * cl(.3 + k.vento) * cl(k.temp / .4) },
    gelar: { nome: 'um lugar de congelar e secar', w: .3, s: .8, t: .6, vida: 40, da: h => h.gelou, forca: k => .8 * cl((.42 - k.temp) / .15) * cl((.6 - k.rain) / .3) * cl((k.alt - .3) / .2) },
    buraco: { nome: 'um buraco no chão gelado', w: .3, s: .3, t: .9, vida: 50, da: (h, k) => k.media < .3, forca: k => .78 * cl((.3 - k.media) / .12) },
    gelo: { nome: 'uma casa de gelo', w: 1.6, s: .8, t: 1.4, vida: 40, da: h => h.gelou, forca: (k, h) => .7 * cl((h.geloGuardado || 0)) },
    fumeiro: { nome: 'um fumeiro', w: 1.6, s: .3, t: .9, vida: 35, forca: (k, h) => .55 * (h.fumacaOk ? 1 : 0), lenha: .035 },
    porao: { nome: 'um porão', w: .8, s: 1, t: 1.5, vida: 80, forca: k => .5 * cl(1 - 2.2 * Math.abs(k.media - .42)) * (k.fundo ? 1 : .2) * cl((k.agua - 40) / 80) },
    turfa: { nome: 'um esconderijo na turfa', w: .2, s: 0, t: .5, vida: 45, da: (h, k) => k.turfa, forca: k => k.turfa ? .7 : 0 },
    alto: { nome: 'um celeiro alto', w: 2.2, s: .5, t: 1.4, vida: 70, forca: k => .3 + .25 * cl((k.rain - .4) / .3), rato: .25 }
  }, NOMES = Object.keys(JEITOS);
  function ponto(s, h) { const W = s.world, K = Climate.at(s, h.x, h.y), solo = h.soloG ??= W.solo(h.x, h.y); return { temp: K.temp, rain: K.rain, media: W.temp(h.x, h.y), vento: typeof Intemperie !== 'undefined' ? Intemperie.vento(s, h.x, h.y) : .5, alt: W.alt(h.x, h.y), fundo: solo !== 'raso e pedregoso' && solo !== 'arenoso', agua: W.fresh(h.x, h.y), turfa: h.turfaG ??= W.cells.some(c => Math.abs(c.x - h.x) < 150 && Math.abs(c.y - h.y) < 150 && W.novo.bioma(c.x, c.y) === 'turfeira') } }
  const vale = (s, h) => h.despensa?.int > 0 ? h.despensa.q * JEITOS[h.despensa.jeito].forca(ponto(s, h), h) : 0;
  const guarda = (s, h) => on(s) && h.despensa ? 1 - (h.despensa.efeito || 0) : 1; // economy.js multiplica o estrago por isto
  const lares = s => [...s.world.caves, ...s.world.camps], comida = (s, h) => { let v = 0; for (const k of s.econ.FOOD) v += (h.stock[k] || 0) * (s.econ.GOODS[k].food || 0) * min(2, s.econ.GOODS[k].rot || 0); return v };
  function minute(s) {
    if (!on(s)) return; const n = {}; for (const h of lares(s)) {
      const e = comida(s, h) * (1 - (h.despensa?.efeito || 0)); h.estrago = .8 * (h.estrago || 0) + .2 * e; const D = h.despensa, K = Climate.at(s, h.x, h.y); if (K.temp < .27) h.gelou = true; h.geloGuardado = K.temp < .27 ? min(1, (h.geloGuardado || 0) + .2) : max(0, (h.geloGuardado || 0) - .03 - .06 * max(0, K.temp - .5)); if (!D) continue;
      const J = JEITOS[D.jeito]; D.int -= 1 / J.vida; if (J.lenha) { h.fumacaOk = (h.stock.w || 0) > J.lenha * 2; if (h.fumacaOk) { h.stock.w -= J.lenha; s.acc.input.w += J.lenha; tally(s, 'lenha', J.lenha) } } D.efeito = vale(s, h); D.soma = (D.soma || 0) + D.efeito; D.min = (D.min || 0) + 1; n[D.jeito] = (n[D.jeito] || 0) + 1;
      // Oito minutos depois, a casa sabe se valeu: quem fez olha o que deixou de estragar.
      if (D.min === 8) { const bom = D.soma / D.min + .08 * (s.rng() - .5); for (const a of s.agents) if (a.cave === h) { (a.jeitos ??= {})[D.jeito] = bom; } if (bom < .1) { tally(s, 'largou'); h.despensa = null; continue } tally(s, 'deuCerto_' + D.jeito) } if (D.int <= 0) { tally(s, 'caiu'); h.despensa = null }
    }
    for (const k of NOMES) s.tot['gd_' + k] = n[k] || 0;
    // Ideia ao acaso de quem vê estragar; ou cópia de quem mora perto e viu dar certo.
    for (const a of s.agents) { if (!a.adult || !a.cave || a.ideiaGuarda || a.cave.despensa || !(a.cave.estrago > .3)) continue; const J = a.jeitos ??= {}; if (s.rng() < .012 * min(3, a.cave.estrago) * (.4 + (a.strategy?.invent ?? .5))) { const P = ponto(s, a.cave), L = NOMES.filter(k => !(J[k] < .1) && (!JEITOS[k].da || JEITOS[k].da(a.cave, P))); if (L.length) { a.ideiaGuarda = L[floor(s.rng() * L.length)]; tally(s, 'ideias') } } else if (s.rng() < .06) for (const b of s.agents) if (b.jeitos && b !== a && hypot(b.x - a.x, b.y - a.y) < 160) { let k = null; for (const q in b.jeitos) if (b.jeitos[q] > .15 && !(J[q] < .1) && (!k || b.jeitos[q] > b.jeitos[k])) k = q; if (k) { a.ideiaGuarda = k; J[k] = .8 * b.jeitos[k]; tally(s, 'copiou'); break } } }
  }
  const tem = (a, k) => (a.stock[k] || 0) + (a.cave?.stock?.[k] || 0);
  function options(s, a, x) {
    if (!on(s) || !a.adult || a.pregnant || !a.cave || a.cave.despensa) return; let k = a.ideiaGuarda; if (!k && a.jeitos) for (const q in a.jeitos) if (a.jeitos[q] > .15 && (!k || a.jeitos[q] > a.jeitos[k])) k = q; if (!k) return; const J = JEITOS[k];
    const espera = a.jeitos?.[k] ?? .3, evita = .035 * (a.cave.estrago || 0) * espera * min(20, J.vida) * (x.V.f || .5); if (tem(a, 'w') < J.w || tem(a, 's') < J.s) { Querer.falta(s, a, { w: J.w, s: J.s }, evita + .25 * (a.strategy?.invent ?? .5) - x.work(J.t)); return } x.consider({ kind: 'fazerDespensa', site: a.cave, jeito: k, t: J.t }, evita + .25 * (a.strategy?.invent ?? .5) - J.w * x.V.w - J.s * x.V.s - x.work(J.t) - x.travel(a.cave));
  }
  function finish(s, a, t) {
    const J = JEITOS[t.jeito], h = a.cave; if (!h || h.despensa || tem(a, 'w') < J.w || tem(a, 's') < J.s) return 0; for (const k of ['w', 's']) if (J[k]) { const q = s.econ.draw(a.stock, k, J[k]); if (q < J[k]) s.econ.draw(h.stock, k, J[k] - q); s.acc.input[k] += J[k] }
    h.despensa = { jeito: t.jeito, int: 1, q: .75 + .4 * (1 - exp(-(a.exp?.k || 0) / 8)), de: a.id, em: s.frame }; h.despensa.efeito = vale(s, h); a.ideiaGuarda = null; tally(s, 'fez'); tally(s, 'fez_' + t.jeito); s.emit('build', a.id, a.name + ' fez ' + J.nome + ' para guardar comida.', 1, h.x, h.y); a.detail = 'Fez ' + J.nome + '.'; return 1;
  }
  const label = (s, a, t) => ['Fazendo ' + (JEITOS[t.jeito]?.nome || 'um lugar de guardar'), 'hammer'];
  return { on, KINDS, minute, options, finish, label, guarda, JEITOS, ponto };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Despensa', ordem: 104, mod: Despensa });
