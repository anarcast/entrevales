/* predio.js — Casa e prédio (CO-6, #771; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §26.2 e §32.4).
   Além de palhoça, taipa e sobrado, quem projeta pode desenhar a própria construção: quantos andares (A), quantos cômodos por andar (K) e quanta pedra na base (N).
   A chave da obra ('casa:2x3b10') diz tudo; Works.DESIGNS guarda uma definição fixa por chave, fora de Object.keys. Nenhum tipo de prédio por fim: o fim é de cada cômodo.
     CUSTO    por cômodo, na proporção da tabela do §26.2 (telhado 4/A + paredes e piso 8,9 + base 1,1·A), na escala em que 2×2 custa o que o sobrado já custa.
              Telhado e metade das paredes de cima são madeira, as paredes são barro, a base é pedra (Works.materialFor).
     IÇAR     levar parede e viga para cima pede duas pessoas (§26.2: prédio pede várias mãos); quem ergue sozinho gasta o dobro das horas no que fica acima do térreo.
     GENTE    3,5 pessoas por cômodo: as 14 do sobrado em quatro cômodos.
     CHÃO     lotes de 24 px perto da casa: secos, sem obra, casa, fundo, templo ou roça em cima, e que não sejam terra reclamada por gente de outro grupo.
              Cada cômodo do térreo ocupa um. Onde os lotes acabam, só cabe crescer para cima.
     ESCADA   quatro subidas por dia, .025 h por andar acima do térreo (tabela do §26.2), da própria pessoa e, conforme a solidariedade, de quem vai morar.
     ESCOLHA  entre as formas que cabem no chão: tempo e material, a escada e o alívio do aperto e do frio que a pessoa sente (as mesmas escalas de obranova.js).
     BASE     ninguém vê quanto ela aguenta (N/10 ≥ .252·A² por cômodo do térreo). Cada um supõe; quem é previdente já a faz para um andar a mais.
              Base fraca se descobre no andar que não firma: ele se perde, e quem fez corrige a crença.
     DEPOIS   o dono pode subir mais um andar com gente morando embaixo (tarefa 'subirAndar'), sem mais chão nem telhado novo.
   CÔMODOS   palhoça tem um, taipa dois, sobrado quatro; aqui, A×K. Cada cômodo é um lugar para lugar-fim.js e aparelhos.js: tem o próprio fim e os próprios aparelhos.
   Sorteio próprio (ter ideias não desloca a sequência do jogo). cfg.predio=0 desliga. Medidas: s.tot.pre_*. */
var Predio = (() => {
  'use strict';
  const { min, max, hypot, floor, ceil, sqrt, round } = Math, FPM = 120, LOTE = 24, POR = 3.5, ESC = 12 / (13.1 * 4), TELHA = 4 * ESC, PAREDE = 8.9 * ESC, BASE = 1.1 * ESC, KINDS = new Set(['subirAndar']);
  const on = s => s.cfg.predio !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => min(h, max(l, x)), r2 = x => round(100 * x) / 100;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['pre_' + k] = (t['pre_' + k] || 0) + n }, rnd = s => (s.predioSorte ??= World.random(s.cfg.seed + 'predio'))();
  const ler = key => { const m = /^casa:(\d+)x(\d+)b(\d+)$/.exec(key || ''); return m && { A: +m[1], K: +m[2], N: +m[3] } }, chave = (A, K, N) => 'casa:' + A + 'x' + K + 'b' + N;
  const aguenta = N => max(1, floor(sqrt(N / 10 / BASE) + 1e-9)), pedra = (A, c = 1) => max(1, ceil(10 * BASE * c * A * A - 1e-9));
  const partes = (A, K, N) => [['abrigar', r2(TELHA * K)], ['vedar', r2(PAREDE * K * (A + 1) / 2)], ...(A > 1 ? [['sustentar', r2(PAREDE * K * (A - 1) / 2)]] : []), ['elevar', r2(N / 10 * K)]];
  const custo = P => { const C = {}; for (const [f, n] of P) { const k = Works.materialFor(f); C[k] = (C[k] || 0) + n } return C }, plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  const horas = (P, A, K) => .75 * (P.reduce((v, x) => v + x[1], 0) + PAREDE * K * (A - 1));
  function define(key) {
    const D = Works.DESIGNS; if (D[key]) return D[key]; const p = ler(key); if (!p) return null; const P = partes(p.A, p.K, p.N);
    Object.defineProperty(D, key, { enumerable: false, value: { name: 'casa de ' + (p.A > 1 ? plural(p.A, 'andar', 'andares') + ' e ' : '') + plural(p.A * p.K, 'cômodo', 'cômodos'), parts: P, cost: custo(P), h: horas(P, p.A, p.K), home: true, predio: p, frio: .25, capBonus: round(POR * p.A * p.K), needs: null } }); return D[key];
  }
  const andarNovo = K => { const P = [['vedar', r2(PAREDE * K / 2)], ['sustentar', r2(PAREDE * K / 2)]]; return { parts: P, cost: custo(P), h: .75 * PAREDE * K * 2 } };
  // ---------- chão ----------
  function lotes(s, a) {
    const W = s.world, c = a.cave, L = []; const tapa = (o, r) => q => dist(o, q) < r, T = [tapa(c, 26)]; for (const o of [...W.caves, ...(W.camps || [])]) if (o !== c && dist(o, c) < 120) T.push(tapa(o, 26)); for (const f of W.funds) if (dist(f, c) < 130) T.push(tapa(f, 40)); for (const o of [...(s.arch?.houses || []), ...(s.temples || []), ...(s.fer?.list || [])]) if (!o.dead && dist(o, c) < 120) T.push(tapa(o, 26));
    for (const w of s.works) if (!w.dead && dist(w, c) < 130 && Works.DESIGNS[w.type]?.parts.length) { const p = ler(w.type), G = p && w.lotes; T.push(G ? q => G.some(g => dist(g, q) < LOTE - 1) : tapa(w, 18)) }
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = { x: c.x + i * LOTE, y: c.y + j * LOTE }; if (hypot(i, j) * LOTE > 66 || q.x < 30 || q.y < 40 || q.x > W.w - 30 || q.y > W.h - 30 || W.bank(q.x, q.y) < 14 || T.some(f => f(q))) continue; const e = W.cellAt?.(q.x, q.y); if (e?.crop || e?.water) continue; const d = e?.claims?.size ? s.all[[...e.claims.keys()][0]] : null; if (d && !d.dead && d !== a && !(a.group >= 0 && d.group === a.group)) continue; L.push(q) }
    const cel = q => floor(q.x / 70) + ',' + floor(q.y / 70); return L.sort((x, y) => (cel(y) === cel(c)) - (cel(x) === cel(c)) || dist(x, c) - dist(y, c));
  }
  // Lotes vizinhos para K cômodos: começa num e junta os mais perto.
  function junta(L, K) { let b = null, bd = 1e9; for (const q of L) { const G = L.slice().sort((x, y) => dist(x, q) - dist(y, q)).slice(0, K); if (G.length < K) return null; const d = G.reduce((v, g) => v + dist(g, q), 0); if (d < bd - 1e-9) { bd = d; b = G } } return b }
  // ---------- valer ----------
  function falta(s, a) { const cap = Works.capOf(s, a.cave), l = Works.crowdOf(s, a.cave); return { aperto: clamp((l - .6) * 1.5), gente: max(0, l - .6) * cap, frio: clamp((a.chill || 0) / 2) } }
  function alivio(s, a, vagas, frio = .25, F = falta(s, a)) { const ja = s.works.some(w => w.done && w.home === a.cave && (Works.DESIGNS[w.type]?.capBonus || 0) >= 6); return F.aperto * min(1.2, .3 * min(vagas, F.gente)) + (ja ? 0 : F.frio * 1.6 * frio) }
  function benefit(s, a, key) { const p = ler(key); if (!on(s) || !p || junta(lotes(s, a), p.K) == null) return 0; return alivio(s, a, POR * p.A * p.K) }
  const cre = (s, a) => a.baseCre ??= +(.6 + .8 * rnd(s)).toFixed(2), escada = (s, a, A, vagas, gente, H) => A < 2 ? 0 : .025 * (A - 1) * (5 / 24) * 4 * H / 5 * (1 + clamp(a.solidarity ?? .5) * max(0, min(vagas, gente) - 1));
  // A melhor forma que cabe no chão que há, aos olhos de quem projeta.
  function escolhe(s, a, V, work, L = lotes(s, a), F = falta(s, a)) {
    const H = Valor.horizonte(s, a, 60), c = cre(s, a), folga = (a.strategy?.discipline ?? .5) > .6 ? 1 : 0; let b = null, bv = 0;
    for (let A = 1; A <= 6; A++) for (let K = 1; K <= min(6, L.length) && A * K <= 12; K++) {
      if (A > 1 && !sabeSubir(a)) continue; const N = pedra(A + folga, c), P = partes(A, K, N), C = custo(P), h = horas(P, A, K), vagas = POR * A * K; const v = alivio(s, a, vagas, .25, F) * H - Object.entries(C).reduce((x, [k, n]) => x + n * (V[k] ?? .1), 0) - work(1) * (h + escada(s, a, A, vagas, F.gente, H)); if (v > bv) { bv = v; b = { A, K, N, v } }
    }
    return b;
  }
  const temParte = (a, fs) => { for (const k of a.designs || []) for (const [f] of Works.DESIGNS[k]?.parts || []) if (fs.includes(f)) return true; return false }, sabeSubir = a => temParte(a, ['elevar', 'sustentar']);
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.dentro || !a.cave || !a.designs || s.frame < (a.casaAt || 0)) return; a.casaAt = s.frame + FPM; const F = falta(s, a); if (F.aperto <= 0 && F.frio < .3) return;
    // A ideia: quem já sabe fazer parede e sente o aperto, no ritmo das outras ideias de obra (works.js).
    if (a.designs.has('taipa') && rnd(s) < .006 * (s.cfg.innovation ?? 1) * (a.curiosity || .6)) { const b = escolhe(s, a, ctx.V, ctx.work); if (b) planeja(s, a, b) }
    // Subir mais um andar no que é seu.
    for (const w of s.works) {
      const p = w.done && !w.dead && w.home === a.cave && (typeof Mutirao !== 'undefined' ? Mutirao.temParte(w, a.id) : w.owner === a.id) && ler(w.type); if (!p || p.A >= 6 || aguenta(p.N) < 1 || p.N < pedra(p.A + 1, cre(s, a)) || !sabeSubir(a)) continue; const D = andarNovo(p.K); if (Works.expectQ && Object.entries(D.cost).some(([k, n]) => !Works.tem(a, k, n))) { continue }
      const vagas = POR * p.K, H = 60, v = Valor.projeto(s, a, { fluxoPorMin: alivio(s, a, vagas, 0, F), vida: H, turnosFaltam: max(1, ceil(D.h / max(.6, a.capacity || 1))), custoMaterial: Object.entries(D.cost).reduce((x, [k, n]) => x + n * (ctx.V[k] ?? .1) * .45, 0) + ctx.work(1) * escada(s, a, p.A + 1, vagas, F.gente, Valor.horizonte(s, a, H)), custoTurno: ctx.work(D.h / max(1, ceil(D.h / max(.6, a.capacity || 1)))) + ctx.travel(a.cave) * .4 });
      ctx.consider({ kind: 'subirAndar', site: a.cave, obra: w, t: D.h }, v);
    }
  }
  function planeja(s, a, b) {
    const key = chave(b.A, b.K, b.N); if (a.designs.has(key)) return key; for (const k of [...a.designs]) if (ler(k) && a.casaPlano === k) a.designs.delete(k); define(key); a.casaPlano = key; Works.conceive(s, a, key, b.A > 1 ? 'por falta de chão e de lugar' : 'por falta de lugar'); tally(s, 'ideia'); tally(s, b.A > 1 ? 'ideiaPredio' : 'ideiaCasa'); return key;
  }
  // ---------- erguer ----------
  function lugar(s, a, key) { const p = ler(key), G = p && junta(lotes(s, a), p.K); if (!G) return null; return { x: round(G.reduce((v, g) => v + g.x, 0) / G.length), y: round(G.reduce((v, g) => v + g.y, 0) / G.length), lotes: G } }
  function aprende(s, a, p, tentou) { a.baseCre = +max(cre(s, a), p.N / 10 / BASE / (tentou * tentou), 1).toFixed(2); tally(s, 'baseFraca') } // passa a contar com o que se viu que aquele andar pede
  // Pronta a obra: o andar que a base não firma se perde.
  function built(s, a, w, spot) {
    const p = ler(w.type); if (!p) return; w.lotes = spot.lotes; const A = min(p.A, aguenta(p.N)); if (A < p.A) { muda(w, A, p.K, p.N); aprende(s, a, p, A + 1); s.emit('build', a.id, 'A base não firmou: ' + a.name + ' ficou só com ' + plural(A, 'andar', 'andares') + '.', 1, w.x, w.y) } tally(s, A > 1 ? 'predio' : 'casa'); w.salas = null;
  }
  function muda(w, A, K, N) { const key = chave(A, K, N); define(key); w.type = key; w.salas = null }
  function finish(s, a, t) {
    const w = t.obra, p = w && !w.dead && w.home === a.cave && ler(w.type); if (!p) return 0; const D = andarNovo(p.K); if (Object.entries(D.cost).some(([k, n]) => !Works.tem(a, k, n))) { a.detail = 'Faltou material.'; return 0 }
    const q = Works.pay(s, a, D.cost, s.acc); a.exp.b = (a.exp.b || 0) + D.h; if (aguenta(p.N) < p.A + 1) { aprende(s, a, p, p.A + 1); a.detail = 'O andar novo não firmou: a base era fraca.'; s.emit('build', a.id, a.name + ' tentou subir um andar e a base não aguentou.', 1, w.x, w.y); return .1 }
    w.q = ((w.q ?? 1) * p.A + q) / (p.A + 1); const S = salas(s, w); muda(w, p.A + 1, p.K, p.N); if (typeof Mutirao !== 'undefined') Mutirao.subiu(w, a, p.K); w.salas = S; salas(s, w); tally(s, 'subiu'); a.detail = 'Subiu mais um andar.'; s.emit('build', a.id, a.name + ' subiu a construção para ' + (p.A + 1) + ' andares.', 1, w.x, w.y); return 1;
  }
  const label = () => ['Subindo mais um andar', 'build'];
  // ---------- cômodos ----------
  const ANTIGAS = { palhoca: [1, 1], taipa: [1, 2], sobrado: [2, 2] }, forma = w => { const p = ler(w.type); return p ? [p.A, p.K] : ANTIGAS[w.type] || null };
  function salas(s, w) {
    const f = on(s) && w?.kind === 'work' && !w.sala && w.done ? forma(w) : null; if (!f || f[0] * f[1] < 2) return null; const S = w.salas ??= []; for (let i = S.length; i < f[0] * f[1]; i++) S.push({ kind: 'work', sala: true, em: w, n: i, andar: floor(i / f[1]), uid: w.uid + '.' + (i + 1), done: true, get type() { return w.type }, get dead() { return w.dead }, get x() { return w.x }, get y() { return w.y }, get owner() { return typeof Mutirao !== 'undefined' ? Mutirao.dono(w, this.n) : w.owner }, get group() { return w.group } }); return S;
  }
  const nomeSala = (w, i) => { const [, K] = forma(w); return 'Cômodo ' + (i + 1) + (forma(w)[0] > 1 ? ' (' + (i < K ? 'térreo' : floor(i / K) + 'º andar') + ')' : '') };
  // Em que cômodo se faz um ato: no que já é disso; senão, num vago; senão, no de menos uso.
  function sala(s, o, ato) {
    const S = salas(s, o); if (!S) return o; const L = S.map(r => s.lugarFins?.get(r.kind + ':' + r.uid)), uso = (l, x) => l?.usos[x]?.size || 0, tot = l => l ? Object.values(l.usos).reduce((v, U) => v + U.size, 0) : 0;
    let b = -1, bu = -1; L.forEach((l, i) => { if (l && (l.fim?.ato === ato || !l.fim && uso(l, ato) > 0)) { const u = (l.fim?.ato === ato ? 1e3 : 0) + uso(l, ato); if (u > bu) { bu = u; b = i } } }); if (b >= 0) return S[b]; const v = L.findIndex(l => !l || !l.fim && !tot(l)); if (v >= 0) return S[v]; let m = 0; L.forEach((l, i) => { if (tot(l) < tot(L[m])) m = i }); return S[m];
  }
  const T = {}; // desenho por forma: base de pedra, paredes por andar, telhado
  function desenho(tipo) { const p = ler(tipo); if (!p) return null; const w = 16 + 9 * p.K, a = 9, y = -4, k = p.A + 'x' + p.K; return T[k] ??= { base: [[-w / 2, y, w, 4, '#7a7690']], corpo: Array.from({ length: p.A }, (_, i) => [[-w / 2 + 2, y - a * (i + 1), w - 4, a, i ? '#d6bd92' : '#c9a877'], ...Array.from({ length: p.K }, (_, j) => [round(-w / 2 + 6 + j * (w - 10) / p.K), y - a * (i + 1) + 3, 4, i ? 4 : 6, '#3d2420'])]).flat(), topo: [[-w / 2 - 1, y - a * p.A - 4, w + 2, 4, '#b8503a'], [-w / 2 + 3, y - a * p.A - 7, w - 6, 3, '#d0684c']] } }
  function texto(s, w) { const p = ler(w.type); if (!on(s) || !p) return ''; return plural(p.A, 'andar', 'andares') + ', ' + plural(p.K, 'cômodo', 'cômodos') + ' por andar; cabem mais ' + round(POR * p.A * p.K) + ' pessoas por aqui.' }
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('pre_')).map(([k, v]) => [k.slice(4), v]));
  return { on, KINDS, ler, chave, define, partes, aguenta, pedra, lotes, junta, falta, alivio, escolhe, planeja, benefit, lugar, built, options, finish, label, salas, sala, nomeSala, forma, desenho, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Predio', ordem: 279, mod: Predio });
