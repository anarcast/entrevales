/* obranova.js — Obras que ninguém escreveu antes (RE-13D, 4º passo, Issue #397).
   Quem vive um problema (gente demais no abrigo, frio, medo da entrada aberta, grão que mofa) junta de 2 a 3 partes que já conhece
   (as das obras que sabe fazer; abrigar e segurar fogo todos conhecem) numa obra nova.
     • O efeito real sai das partes e da soma entre elas (real): parede sem teto não abriga; porta sem apoio segura menos; base sem teto não seca grão.
       Os coeficientes são os das obras já existentes (palhoça, taipa, portão e silo medem o mesmo por aqui).
     • A pessoa não vê essas somas: ao ter a ideia, supõe que cada parte ajuda sozinha (palpite), conforme a crença a.partes. Por isso existe obra ruim.
     • Depois de pronta, quem fez e quem vê a obra de perto sabe quanto ela rende; o erro corrige a crença de quem fez. Obra ruim não se copia.
   A chave da obra ('mix:abrigar3+fechar2') define a obra inteira, então a tabela Works.DESIGNS só guarda uma definição fixa por chave, fora de
   Object.keys. Limites: uma tentativa a cada 5 min por pessoa, 4 combinações por tentativa, 2 ideias ainda não testadas.
   cfg.obrasNovas=0 desliga. Medidas: s.tot.obraNovaIdeia, obraNovaFeita, obraNovaRuim. */
const ObraNova = (() => {
  'use strict';
  const { min, max, floor, hypot } = Math, clamp = (x, l = 0, h = 1) => min(h, max(l, x)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.obrasNovas !== 0 && s.cfg.obrasFuncao !== 0;
  const tally = (s, k) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + 1 };
  const NOME = { abrigar: 'telhado', cobrir: 'cobertura', vedar: 'parede de barro', elevar: 'base de pedra', fechar: 'porta', barrar: 'barreira de pedra',
    prender: 'laço', ancorar: 'apoio de pedra', sustentar: 'esteio', conter: 'tanque', 'segurar fogo': 'lareira', 'conduzir água': 'calha', filtrar: 'filtro',
    girar: 'roda', esmagar: 'pilão', pavimentar: 'piso', avistar: 'mirante' };
  // Quanto cada parte parece ajudar, por unidade de material, antes de qualquer experiência.
  const PALPITE = {
    aperto: { abrigar: .7, cobrir: .6, vedar: .7, elevar: .6, sustentar: .5 },
    frio: { abrigar: .035, cobrir: .03, vedar: .05, 'segurar fogo': .05, fechar: .03 },
    medo: { fechar: .045, barrar: .045, ancorar: .03, prender: .03, vedar: .02 },
    grao: { elevar: .12, abrigar: .07, cobrir: .06, vedar: .06, conter: .06 }
  };
  const DOR = { aperto: 'de tanta gente apertada no abrigo', frio: 'para se proteger do frio', medo: 'de tanto temer a entrada aberta', grao: 'depois de perder grão para o mofo' };
  function real(q) {
    const g = k => q[k] || 0, teto = g('abrigar') + .8 * g('cobrir'), parede = g('vedar'), base = g('elevar') + .5 * g('sustentar');
    const casa = min(teto, parede), porta = g('fechar') + g('barrar'), apoio = min(porta, g('ancorar') + .5 * g('sustentar'));
    return {
      aperto: min(8, .5 * teto + 1.5 * casa + .75 * min(teto, base)),
      frio: min(.4, .025 * teto + .058 * casa + (teto > 0 ? .04 * min(2, g('segurar fogo')) : 0)),
      medo: min(.35, .04 * porta + .03 * apoio + .03 * min(3, g('prender'))),
      grao: .9 * min(1, teto / 6) * min(1, base / 4)
    };
  }
  const partes = key => Object.fromEntries(key.slice(4).split('+').map(p => { const m = p.match(/^(\D+)(\d+)$/); return [m[1], +m[2]] }));
  function define(key) {
    const D = Works.DESIGNS; if (D[key]) return D[key];
    const q = partes(key), r = real(q), ps = Object.entries(q), cost = {}, nomes = ps.map(([f]) => NOME[f]);
    for (const [f, n] of ps) { const k = Works.materialFor(f); cost[k] = (cost[k] || 0) + n }
    const d = { name: 'combinação de ' + nomes.slice(0, -1).join(', ') + ' e ' + nomes.at(-1), parts: ps, cost, h: .5 + .35 * ps.reduce((v, [, n]) => v + n, 0),
      home: true, mix: r, capBonus: r.aperto, needs: null };
    Object.defineProperty(D, key, { value: d, enumerable: false });
    return d;
  }
  // Sorteio próprio: ter ideias não desloca a sequência do jogo, que segue igual até a primeira obra nova ser erguida.
  const rnd = s => (s.obraSorte ??= World.random(s.cfg.seed + 'obranova'))();
  // O que a pessoa sofre hoje, de 0 a 1.
  function dores(s, a) {
    return { aperto: clamp((Works.crowdOf(s, a.cave) - .6) * 1.5), frio: clamp((a.chill || 0) / 2),
      medo: s.cfg.portao === 0 ? 0 : clamp((a.threat || 0) + (a.danger || 0)) * clamp(1 - (s.entryDef?.(a.cave) || 0) / .6),
      grao: s.cfg.silo === 0 || a.cave.silo ? 0 : clamp((a.grainMem || 0) / 3) * (1 - (a.cave.seco || 0)) };
  }
  // Valor de um efeito: as mesmas escalas de Works.benefit (palhoça +2 vagas ≈ .9; portão .3 ≈ .9; silo .9 ≈ .9; frio .25 ≈ .4).
  const UNID = { aperto: .3, frio: 1.6, medo: 3, grao: 1 };
  const valor = (d, e) => Object.keys(UNID).reduce((v, k) => v + d[k] * min(1.2, UNID[k] * (e[k] || 0)), 0);
  function palpite(a, q) {
    const e = {};
    for (const p in PALPITE) e[p] = Object.entries(q).reduce((v, [f, n]) => v + n * (PALPITE[p][f] || 0) * (a.partes?.get(p + '|' + f) ?? 1), 0);
    return e;
  }
  function benefit(s, a, key) {
    if (!on(s) || !Works.DESIGNS[key]) return 0;
    return valor(dores(s, a), a.obraVista?.has(key) ? Works.DESIGNS[key].mix : palpite(a, partes(key)));
  }
  function idea(s, a) {
    const d = dores(s, a), dor = Object.keys(d).reduce((b, k) => d[k] > d[b] ? k : b, 'aperto');
    if (d[dor] < .3 || [...a.designs].filter(k => Works.DESIGNS[k]?.mix && !a.obraVista?.has(k)).length >= 2) return;
    if (rnd(s) >= .12 * (s.cfg.innovation ?? 1) * (.4 + (a.curiosity || .6)) * d[dor]) return;
    const sabe = new Set(['abrigar', 'segurar fogo']);
    for (const k of a.designs) for (const [f] of Works.DESIGNS[k]?.parts || []) sabe.add(f);
    const todas = [...sabe].filter(f => NOME[f]), uteis = todas.filter(f => PALPITE[dor][f]); if (!uteis.length || todas.length < 2) return;
    let best = null, bv = .15;
    for (let i = 0; i < 4; i++) {
      const fs = new Set([uteis[floor(rnd(s) * uteis.length)]]), n = rnd(s) < .5 ? 2 : 3;
      for (let j = 0; j < 4 && fs.size < n; j++) { const l = rnd(s) < .7 ? uteis : todas; fs.add(l[floor(rnd(s) * l.length)]) }
      if (fs.size < 2) continue;
      const q = {}; for (const f of [...fs].sort()) q[f] = 1 + floor(rnd(s) * 5);
      const key = 'mix:' + Object.entries(q).map(([f, x]) => f + x).join('+'); if (a.designs.has(key)) continue;
      const v = valor(d, palpite(a, q)) - .03 * Object.values(q).reduce((x, y) => x + y, 0);
      if (v > bv) { bv = v; best = key }
    }
    if (best) { define(best); Works.conceive(s, a, best, DOR[dor]); tally(s, 'obraNovaIdeia') }
  }
  // Pronta a obra, o palpite se corrige pelo que ela rende.
  function built(s, a, w) {
    const D = Works.DESIGNS[w.type]; if (!D?.mix) return;
    const q = partes(w.type), prev = palpite(a, q), d = dores(s, a); (a.obraVista ??= new Set()).add(w.type); a.partes ??= new Map();
    for (const p in PALPITE) if (prev[p] > 0) for (const f in q) if (PALPITE[p][f]) {
      const k = p + '|' + f, b = a.partes.get(k) ?? 1; a.partes.set(k, clamp(b + .4 * (b * D.mix[p] / prev[p] - b), .1, 2));
    }
    tally(s, 'obraNovaFeita'); if (valor(d, D.mix) < .5 * valor(d, prev)) tally(s, 'obraNovaRuim');
  }
  // Defesa da entrada: só conta a melhor combinação; duas portas na mesma entrada não somam.
  function gate(s, site) {
    if (!on(s)) return 0; let g = 0;
    for (const w of s.works) { const m = Works.DESIGNS[w.type]?.mix; if (m && w.done && dist(w, site) < 45) g = max(g, m.medo * (w.q ?? 1)) }
    return g;
  }
  function minute(s) {
    if (!on(s)) return;
    const mix = s.works.filter(w => w.done && Works.DESIGNS[w.type]?.mix);
    for (const w of mix) if (w.home) w.home.seco = max(w.home.seco || 0, Works.DESIGNS[w.type].mix.grao * (w.q ?? 1));
    for (const a of s.agents) {
      if (a.dead || !a.adult || !a.designs) continue;
      for (const w of mix) if (a.designs.has(w.type) && !a.obraVista?.has(w.type) && dist(w, a) < 160) (a.obraVista ??= new Set()).add(w.type);
      if ((s.tick + a.id) % 5 === 0) idea(s, a);
    }
  }
  return { real, define, benefit, built, gate, minute, partes };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'ObraNova', ordem: 100, mod: ObraNova });
