/* obra.js — Obras em quatro etapas (SPEC_ANIMACOES_E_APARENCIA §5.5, AN-7, Issue #670).
   SÓ OLHA: lê o avanço real (Works.progress, material pago, horas dadas) e nada escreve na obra nem sorteia com s.rng; a lembrança da tela fica em WeakMap.
   Cada tipo é uma lista de PEÇAS em três camadas (base, estrutura, cobertura), da primeira à última a encaixar. Antes delas, a marcação: estacas, corda e a
   silhueta apagada do que se vai erguer — dá para saber o tipo e quanto falta sem clicar.
   A cada turno: a peça nova cai no lugar e levanta poeira; a pilha é o material pago que o trabalho ainda não usou, então sobe com quem traz e desce com quem ergue.
   Parada há mais de um dia do jogo: cresce mato. Pronta: a poeira se abre e quem construiu e está perto comemora. Sumiu da lista sem ficar pronta, ou a ponte ruiu: desaba.
   Obra de casa sai numa tarefa só: o avanço é o da própria tarefa de quem constrói.
   Ficam como estavam: caminho (nasce do uso, não há obra) e cerca (cada lado sai num turno; o martelo e a poeira da AN-1 já a mostram). */
var Obra = (() => {
  'use strict';
  const INK = '#2a1d18', DIA = 600; // quadros de um dia do jogo
  const MAD = '#a5643a', MAD2 = '#8a5a34', PED = '#9a96a8', PED2 = '#7a7690', BAR = '#c58a5c', TAIPA = '#c9a877', PAL = '#d9b45a', TEL = '#b8503a', TER = '#8a6a4a', AGUA = '#3f86c9', VER = '#58993f';
  // Peça = [x, y, largura, altura, cor]; (0,0) = chão no meio da obra; y para cima é negativo.
  const fiada = (x, y, w, h, n, cor) => Array.from({ length: n }, (_, i) => { const a = Math.round(i * w / n), b = Math.round((i + 1) * w / n); return [x + a, y, b - a, h, cor] });
  const postes = (xs, y, h, cor = MAD2) => xs.map(x => [x - 1, y - h, 3, h, cor]);
  const telhado = (w, y, n, h, cor) => Array.from({ length: n }, (_, i) => { const l = Math.round(w * (1 - i / (n + .6))); return [-Math.round(l / 2), y - (i + 1) * h, l, h, cor] });
  const casa = (w, h, cor, tcor, n = 2) => ({ base: fiada(-w / 2, -3, w, 3, 3, PED2), corpo: [...postes([-w / 2 + 1, w / 2 - 2], -3, h), ...Array.from({ length: n }, (_, i) => [-w / 2 + 3, -3 - Math.round((i + 1) * h / n), w - 6, Math.round(h / n), cor])], topo: [...telhado(w + 6, -3 - h, 3, 4, tcor), [-3, -9, 5, 9, '#3d2420']] });
  const TIPOS = {
    muro: { base: fiada(-24, -5, 48, 5, 5, PED2), corpo: [...fiada(-22, -10, 44, 5, 4, PED), ...fiada(-24, -15, 48, 5, 5, PED2)], topo: [-24, -13, -2, 9, 18].map(x => [x, -20, 6, 5, PED]) },
    ponte: { base: [[-44, -6, 5, 12, PED], [-16, -4, 4, 11, MAD2], [12, -4, 4, 11, MAD2], [39, -6, 5, 12, PED]], corpo: [[-46, -7, 92, 3, MAD2], [-46, 4, 92, 3, MAD2]], topo: fiada(-46, -5, 92, 10, 11, '#9a6a3c') },
    templo: { base: [...fiada(-23, -4, 46, 4, 4, PED2), ...fiada(-20, -8, 40, 4, 3, PED)], corpo: [-17, -7, 4, 14].flatMap(x => [[x, -17, 4, 9, '#d9d4de'], [x, -26, 4, 9, '#d9d4de']]), topo: [[-20, -30, 40, 4, PED], ...telhado(40, -30, 3, 4, TEL)] },
    praca: { base: fiada(-24, -14, 48, 15, 6, '#c9b88c'), corpo: [[-5, -11, 10, 8, VER], [-20, -4, 9, 2, MAD2], [11, -4, 9, 2, MAD2]], topo: [[-20, -21, 3, 8, MAD2], [-23, -29, 9, 9, VER], [17, -21, 3, 8, MAD2], [14, -29, 9, 9, VER]] },
    casacomercio: { base: fiada(-20, -4, 40, 4, 4, MAD2), corpo: [...postes([-18, 17], -4, 14), [-16, -11, 13, 7, '#c9a050'], [-3, -11, 6, 7, '#5a3a24'], [3, -11, 13, 7, '#c9a050']], topo: [...fiada(-22, -24, 44, 6, 6, TEL), [-18, -28, 36, 4, '#e07a5a']] },
    moinho: { base: fiada(-16, -5, 32, 5, 4, PED2), corpo: [...fiada(-14, -11, 28, 6, 3, PED), ...fiada(-14, -17, 28, 6, 3, PED2)], topo: [...telhado(34, -17, 3, 4, MAD), [-24, -15, 8, 15, MAD2], [-26, -9, 12, 3, MAD]] },
    moinhoVento: { base: fiada(-11, -5, 22, 5, 3, PED2), corpo: [[-9, -13, 18, 8, TAIPA], [-8, -21, 16, 8, TAIPA], [-7, -28, 14, 7, TAIPA]], topo: [...telhado(16, -28, 2, 4, MAD), [-1, -42, 3, 28, '#efe6d0'], [-15, -29, 30, 3, '#efe6d0']] },
    torre: { base: fiada(-10, -4, 20, 4, 3, PED2), corpo: [...postes([-8, 8], -4, 15), [-7, -11, 15, 2, MAD], ...postes([-7, 7], -19, 13), [-6, -25, 13, 2, MAD]], topo: [[-11, -35, 23, 4, MAD], [-11, -39, 3, 4, MAD2], [9, -39, 3, 4, MAD2], [-4, -38, 8, 3, PED]] },
    cais: { base: [-20, -7, 6, 19].map(x => [x, -5, 3, 9, MAD2]), corpo: [[-24, -7, 48, 3, MAD2]], topo: [...fiada(-24, -11, 48, 5, 7, '#9a6a3c'), [20, -18, 3, 8, MAD2]] },
    silo: { base: postes([-9, -3, 4, 10], 0, 8), corpo: [[-12, -11, 24, 3, MAD], [-10, -18, 20, 7, TAIPA], [-10, -25, 20, 7, TAIPA]], topo: telhado(26, -25, 3, 4, PAL) },
    ferrariaColetiva: { base: fiada(-17, -4, 34, 4, 4, PED2), corpo: [[-17, -13, 11, 9, '#8c7f78'], [6, -13, 11, 9, '#8c7f78'], [-17, -21, 34, 8, '#8c7f78'], [-5, -7, 10, 7, '#e8742a']], topo: [[-19, -27, 38, 6, '#6b4a37'], [8, -35, 4, 9, PED2]] },
    arquivoColetivo: casa(28, 12, BAR, TEL), panela: { base: fiada(-8, -3, 16, 3, 3, PED2), corpo: [[-6, -9, 12, 6, '#8a4a2a']], topo: [[-7, -11, 14, 2, '#b8683a']] },
    engenho: { base: fiada(-10, -5, 20, 5, 3, PED2), corpo: [[-9, -13, 18, 8, '#8d7a5a'], [-5, -9, 10, 5, PED]], topo: [[-8, -16, 16, 3, PED2], [-2, -26, 4, 10, '#7a4a2c'], [-8, -22, 16, 3, '#7a4a2c']] },
    dinamo: { base: fiada(-9, -5, 18, 5, 3, PED2), corpo: [[-8, -12, 16, 7, '#7a6a52'], [-3, -8, 6, 5, '#ffd35a']], topo: [[-7, -15, 14, 3, PED], [-1, -24, 2, 9, PED2], [-3, -27, 6, 3, '#fff3c4']] },
    caldeira: { base: fiada(-10, -5, 20, 5, 3, PED2), corpo: [[-9, -13, 18, 8, '#9a5a3c'], [-4, -7, 8, 6, '#1e1218']], topo: [[-8, -16, 16, 3, PED], [3, -32, 4, 16, PED2]] },
    fornalha: { base: fiada(-9, -5, 18, 5, 3, PED2), corpo: [[-8, -12, 16, 7, PED2], [-3, -6, 6, 6, '#1e1218']], topo: [[-7, -15, 14, 3, PED], [-3, -21, 6, 6, PED2]] },
    decantador: { base: fiada(-11, -3, 22, 3, 3, PED2), corpo: [[-10, -12, 6, 9, BAR], [-3, -14, 6, 11, BAR], [4, -11, 6, 8, BAR]], topo: [[-10, -13, 6, 1, '#e0b48a'], [4, -12, 6, 1, '#e0b48a']] },
    poco: { base: fiada(-9, -5, 18, 5, 3, PED2), corpo: [...fiada(-9, -9, 18, 4, 3, PED), [-5, -8, 10, 3, AGUA]], topo: [...postes([-7, 7], -9, 10), [-9, -21, 19, 3, MAD]] },
    portao: { base: fiada(-11, -3, 22, 3, 3, PED2), corpo: [...postes([-10, 10], -3, 16), [-8, -17, 8, 14, MAD], [0, -17, 8, 14, MAD]], topo: [[-12, -22, 25, 4, MAD2], [-8, -12, 16, 2, PED]] },
    armadilha: { base: [[-9, -4, 18, 4, '#1a120e']], corpo: postes([-6, 0, 6], -1, 7, BAR), topo: [[-10, -5, 20, 2, VER]] },
    carroca: { base: [[-10, -7, 7, 7, MAD2], [4, -7, 7, 7, MAD2]], corpo: [[-12, -11, 25, 4, MAD]], topo: [[-12, -16, 3, 5, MAD2], [10, -16, 3, 5, MAD2]] },
    escavacao: { base: [[-8, -6, 16, 6, '#3a2a20']], corpo: [[-5, -5, 10, 4, '#1a120e']], topo: [[-13, -5, 6, 4, TER], [8, -5, 6, 4, TER]] },
    palhoca: { base: postes([-9, 9], 0, 4), corpo: [...postes([-9, 9], -4, 6), [-7, -10, 14, 10, TAIPA], [-2, -8, 5, 8, '#3d2420']], topo: telhado(26, -10, 4, 3, PAL) },
    taipa: casa(26, 12, TAIPA, PAL), sobrado: casa(28, 21, PED, TEL, 3),
    monumento: { base: [...fiada(-22, -5, 44, 5, 5, PED2), ...fiada(-17, -10, 34, 5, 4, PED)], corpo: [[-9, -18, 18, 8, '#d9d4de'], [-8, -26, 16, 8, '#d9d4de'], [-7, -34, 14, 8, '#d9d4de']], topo: [[-9, -37, 18, 3, PED], [-3, -42, 6, 5, '#ffd35a']] },
    fundo: { base: fiada(-16, -4, 32, 4, 4, PED2), corpo: [...postes([-14, 14], -4, 13), [-12, -10, 24, 6, MAD], [-12, -16, 24, 6, MAD]], topo: telhado(38, -17, 3, 4, PAL) }
  };
  TIPOS.siloColetivo = TIPOS.silo; TIPOS.ferraria = TIPOS.ferrariaColetiva; TIPOS.arquivo = TIPOS.arquivoColetivo;
  const PROPRIO = new Set(['panela', 'fornalha', 'decantador', 'poco', 'escavacao', 'moinho', 'ponte', 'praca', 'templo']); // prontas, têm desenho próprio em Props.work
  const pecas = new Map();
  function plano(tipo) {
    let p = pecas.get(tipo); if (p) return p;
    const T = TIPOS[tipo] || (typeof Predio !== 'undefined' && Predio.desenho(tipo)) || TIPOS.panela, l = [...T.base, ...T.corpo, ...T.topo];
    p = { l, nb: T.base.length, nc: T.base.length + T.corpo.length, x0: Math.min(...l.map(r => r[0])), x1: Math.max(...l.map(r => r[0] + r[2])), y0: Math.min(...l.map(r => r[1])) };
    pecas.set(tipo, p); return p;
  }
  // Até 8% é só marcação; daí em diante, uma peça por fatia igual do que resta. A última só com a obra pronta.
  function quantas(tipo, p) { const n = plano(tipo).l.length; return p >= 1 ? n : p < .08 ? 0 : Math.min(n - 1, 1 + Math.floor((p - .08) / .92 * (n - 1))) }
  // O nome da etapa é o da peça que está sendo feita agora.
  function etapa(tipo, p) { const P = plano(tipo), n = quantas(tipo, p); return n >= P.l.length ? 'pronta' : n === 0 ? 'marcação' : n < P.nb ? 'base' : n < P.nc ? 'estrutura' : 'cobertura' }
  const R = (c, x, y, w, h, k) => { c.fillStyle = k; c.fillRect(Math.round(x), Math.round(y), w, h) };
  function peca(c, X, Y, [x, y, w, h, cor]) {
    R(c, X + x - 1, Y + y - 1, w + 2, h + 2, INK); R(c, X + x, Y + y, w, h, cor);
    if (h > 2 && w > 2) R(c, X + x, Y + y, w, 1, '#ffffff38');
  }
  const efeitos = () => typeof Efeitos === 'undefined' ? 2 : Efeitos.g.teto();
  const parado = () => typeof Efeitos !== 'undefined' && Efeitos.reduz();
  // Poeira sem partículas guardadas: a posição sai do tempo desde o começo.
  function poeira(c, x, y, larg, t, dur, n) {
    const e = t / dur; if (e < 0 || e >= 1 || !efeitos()) return;
    c.globalAlpha = .75 * (1 - e);
    for (let i = 0; i < n; i++) { const u = ((i * 37) % 100) / 100 - .5, s = (i % 3) + 1; R(c, x + u * larg * (1 + .5 * e), y - 2 - (6 + (i * 13) % 9) * e, s, s, i % 2 ? '#e9dcc0' : '#cbbd9a') }
    c.globalAlpha = 1;
  }
  function mato(c, x, y, P, dias) {
    if (dias < 1) return;
    const n = Math.min(9, Math.floor(2 + 2 * dias)), w = P.x1 - P.x0 + 6;
    for (let i = 0; i < n; i++) { const X = x + P.x0 - 3 + (i * 61 % 100) / 100 * w, h = 3 + (i * 7) % 4; R(c, X, y - h + 2, 1, h, '#3f7a33'); R(c, X + 1, y - h + 3, 1, h - 1, '#6fae4a'); R(c, X - 1, y - h + 4, 1, h - 2, '#58993f') }
  }
  function pilha(c, x, y, w, s, cai) {
    const L = Math.min(9, Math.ceil(w * 9)), S = Math.min(6, Math.ceil(s * 6));
    for (let i = 0; i < L; i++) { const l = i < 4 ? 0 : i < 7 ? 1 : 2, k = i - [0, 4, 7][l], d = i === L - 1 ? cai : 0; R(c, x + k * 4 + l * 2, y - 3 - l * 3 - d, 4, 3, INK); R(c, x + 1 + k * 4 + l * 2, y - 3 - l * 3 - d, 2, 2, '#b0703e') }
    for (let i = 0; i < S; i++) { const l = i < 4 ? 0 : 1, k = i - l * 4; R(c, x + k * 4 + l * 2, y + 3 - l * 3, 4, 3, INK); R(c, x + 1 + k * 4 + l * 2, y + 3 - l * 3, 3, 2, '#b9b4c4') }
  }
  function andaime(c, x, y, P) {
    const h = -P.y0 + 4, a = x + P.x0 - 5, b = x + P.x1 + 3;
    for (const X of [a, b]) R(c, X, y - h, 2, h, '#7a4a2c');
    for (let k = 9; k < h; k += 10) { R(c, a - 1, y - k, 8, 2, '#c8955c'); R(c, b - 5, y - k, 8, 2, '#c8955c') }
  }
  /* o = {tipo, p: avanço 0..1, w, s: pilha 0..1, dias: parada, tp: ms desde a última peça, tm: ms desde o último material, sem: sem marcação} */
  function pintar(c, x, y, o) {
    const P = plano(o.tipo), n = quantas(o.tipo, o.p), fx = efeitos() && !parado();
    x = Math.round(x); y = Math.round(y);
    if (n < P.l.length) {
      R(c, x + P.x0 - 4, y - 1, P.x1 - P.x0 + 8, 4, '#6b4f3455');
      c.globalAlpha = .2; for (const r of P.l.slice(n)) R(c, x + r[0], y + r[1], r[2], r[3], '#fff7df'); c.globalAlpha = 1;
      for (const X of [x + P.x0 - 5, x + P.x1 + 3]) { R(c, X, y - 6, 2, 8, '#7a4a2c'); R(c, X, y - 6, 2, 2, '#ffd35a') }
      if (n <= P.nb) R(c, x + P.x0 - 3, y - 4, P.x1 - P.x0 + 6, 1, '#f4efe2aa');
    }
    if (n > P.nb && n < P.l.length) andaime(c, x, y, P);
    for (let i = 0; i < n; i++) {
      const r = P.l[i];
      if (i === n - 1 && o.tp < 420 && fx) { const e = o.tp / 420; peca(c, x, y, [r[0], r[1] - Math.round(14 * (1 - e * e)), r[2], r[3], r[4]]) } else peca(c, x, y, r);
    }
    if (n && o.tp != null) { const r = P.l[n - 1]; poeira(c, x + r[0] + r[2] / 2, y + r[1] + r[3], r[2] + 8, o.tp - (fx ? 380 : 0), 600, 7) }
    if (n < P.l.length) { pilha(c, x + P.x1 + 8, y, o.w || 0, o.s || 0, o.tm < 300 && fx ? Math.round(9 * (1 - o.tm / 300)) : 0); mato(c, x, y, P, o.dias || 0) }
  }
  // ---------- o que a tela lembra de cada obra ----------
  const memoria = new WeakMap(), porPartida = new WeakMap(); // só de tela, por partida
  const daPartida = s => { let d = porPartida.get(s); if (!d) porPartida.set(s, d = { lista: new Map(), quedas: [] }); return d };
  function lembra(o, s, now, valor, material, tipo, x, y, pronta) {
    const { lista } = daPartida(s); let m = memoria.get(o);
    if (!m) { memoria.set(o, m = { valor, material, n: quantas(tipo, valor), desde: s.frame, tp: -1e9, tm: -1e9, pronta, fim: -1e9 }); if (!pronta) lista.set(o, { tipo, x, y }); return m }
    if (valor !== m.valor || material !== m.material) {
      m.desde = s.frame; const n = quantas(tipo, valor);
      if (n > m.n) m.tp = now; if (material > m.material) m.tm = now;
      m.valor = valor; m.material = material; m.n = n;
    }
    if (pronta && !m.pronta) { m.fim = now; lista.delete(o) }
    m.pronta = pronta; return m;
  }
  const pctg = (pago, custo) => custo > 0 ? Math.min(1, pago / custo) : 0;
  // Pilha: o que já foi pago menos o que as horas dadas já consumiram.
  function sobra(pago, custo, horas) { const v = {}; for (const k of ['w', 's']) v[k] = Math.max(0, pctg(pago[k] || 0, custo[k] || 0) - horas); let resto = 0, n = 0; for (const k in custo) if (k !== 'w' && k !== 's') { resto += Math.max(0, pctg(pago[k] || 0, custo[k]) - horas); n++ } if (n) v.s = Math.max(v.s, resto / n); return v }
  const soma = o => { let v = 0; for (const k in o) v += o[k] || 0; return v };
  function festa(c, s, o, m, x, y, tipo, now, gente) {
    const t = now - m.fim; if (t < 0 || t > 2600 || !efeitos()) return;
    const P = plano(tipo); poeira(c, x, y, P.x1 - P.x0 + 14, t, 1100, 22);
    for (const id of gente || []) {
      const a = s.all?.[id]; if (!a || a.dead || Math.hypot(a.x - x, a.y - y) > 110) continue;
      const pulo = parado() ? 0 : Math.abs(Math.sin(t / 130 + id)) * 3; c.globalAlpha = Math.min(1, (2600 - t) / 500);
      R(c, a.x - 8, a.y - 27 - pulo, 2, 3, '#ffd35a'); R(c, a.x + 6, a.y - 27 - pulo, 2, 3, '#ffd35a'); R(c, a.x - 1, a.y - 32 - pulo, 2, 3, '#fff3c4'); c.globalAlpha = 1;
    }
  }
  // Obras coletivas. Devolve true se já desenhou tudo; false deixa o desenho pronto de Props.work.
  function desenhar(c, w, now, s) {
    const D = Works.DESIGNS[w.type]; if (!D || w.dead) return !!w.dead;
    if (!w.done) {
      const p = Math.min(.999, Works.progress(w)), nv = w.level + 1, custo = {}; for (const k in D.cost) custo[k] = D.cost[k] * nv;
      const v = sobra(w.paid, custo, pctg(w.prog.h, D.h * (w.hm || 1) * nv)), m = lembra(w, s, now, p, soma(w.paid), w.type, w.x, w.y, false);
      pintar(c, w.x, w.y, { tipo: w.type, p, ...v, dias: (s.frame - m.desde) / DIA, tp: now - m.tp, tm: now - m.tm });
      return true;
    }
    if (!memoria.get(w)?.pronta) lembra(w, s, now, 1, soma(w.paid), w.type, w.x, w.y, true);
    if (w.type === 'muro') return true; // o muro pronto é desenhado em volta do fundo
    if (PROPRIO.has(w.type)) return false;
    pintar(c, w.x, w.y, { tipo: w.type, p: 1 });
    if (w.type === 'torre' && w.lenha > .02) { const f = Math.floor(now / 120) % 2; R(c, w.x - 3, w.y - 42 - f, 6, 4 + f, '#ff8a3a'); R(c, w.x - 1, w.y - 41 - f, 3, 3, '#ffd35a') }
    return true;
  }
  // Por cima do que ficou pronto: poeira que se abre, comemoração e tábuas que faltam na ponte gasta.
  function depois(c, w, now, s) {
    const m = memoria.get(w); if (m && w.done) festa(c, s, w, m, w.x, w.y, w.type, now, w.builders?.keys());
    const q = w.type === 'ponte' && w.done ? w.bridge?.integrity ?? 1 : 1;
    if (q < .6) for (let i = 0; i < Math.ceil((.6 - q) * 14); i++) R(c, w.x - 41 + (i * 29) % 84, w.y - 7, 3, 14, '#2f6da3');
  }
  function fundo(c, f, now, s) {
    const N = Economy.FUND_BUILD, g = f.progress, p = Math.min(.999, (pctg(g.w, N.w) + pctg(g.s, N.s) + 3 * pctg(g.h, N.h)) / 5), m = lembra(f, s, now, p, g.w + g.s, 'fundo', f.x, f.y, false);
    pintar(c, f.x, f.y, { tipo: 'fundo', p, ...sobra(g, N, pctg(g.h, N.h)), dias: soma(g) > 0 ? (s.frame - m.desde) / DIA : 0, tp: now - m.tp, tm: now - m.tm });
  }
  function fundoPronto(c, f, now, s) {
    const m = memoria.get(f); if (m && !m.pronta) { m.pronta = true; m.fim = now }
    if (m) festa(c, s, f, m, f.x, f.y, 'fundo', now, f.builders?.keys());
    // Melhoria do abrigo coletivo em andamento: andaime e pilha.
    const g = f.sprog, N = Economy.SHELTER_UP[f.shelter]; if (!N || !g || !(soma(g) > 0)) return;
    const P = { x0: -15, x1: 15, y0: -24 }, v = sobra(g, N, pctg(g.h, N.h)); andaime(c, f.x, f.y - 2, P); pilha(c, f.x + 24, f.y, v.w, v.s, 0);
  }
  // Monumentos do planejamento crescem com desenho próprio; aqui entram andaime, mato, poeira e festa.
  function monumento(c, M, now, s) {
    const L = 10 + 7 * M.size, P = { x0: -L, x1: L, y0: -18 - 5 * M.size }, p = M.built ? 1 : Math.min(.999, M.prog / M.need), m = lembra(M, s, now, p, 0, 'monumento', M.x, M.y, !!M.built);
    if (!M.built) { if (p > .15) andaime(c, M.x, M.y, P); mato(c, M.x, M.y, P, (s.frame - m.desde) / DIA); poeira(c, M.x, M.y - 4, L * 2, now - m.tp, 600, 9) }
    else festa(c, s, M, m, M.x, M.y, 'monumento', now, M.builders?.keys());
  }
  // Vala: estacas no trecho que ainda falta cavar.
  function vala(c, d) {
    if (d.built) return; const k = Math.min(1, d.done / d.n), l = Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y), n = Math.max(1, Math.round(l * (1 - k) / 26));
    for (let i = 1; i <= n; i++) { const u = k + (1 - k) * i / n, x = d.a.x + (d.b.x - d.a.x) * u, y = d.a.y + (d.b.y - d.a.y) * u; R(c, x, y - 5, 2, 6, '#7a4a2c'); R(c, x, y - 6, 2, 2, '#ffd35a') }
  }
  // Obra de uma tarefa só: aparece ao lado de quem está erguendo, com o avanço da tarefa.
  const DE_TAREFA = { construct: t => t.design, buildsmithy: () => 'ferraria', digwell: () => 'poco', buildarchive: () => 'arquivo' };
  function daTarefa(a) { const t = a.task, f = t && t.phase === 'work' && !a.walking && DE_TAREFA[t.kind]; return f && !t.capital ? f(t) || null : null }
  function tarefa(c, a, x, y, now) {
    const tipo = daTarefa(a); if (!tipo || !TIPOS[tipo] && !(typeof Predio !== 'undefined' && Predio.ler(tipo))) return;
    const P = plano(tipo), dir = a.dir < 0 ? -1 : 1;
    pintar(c, x + dir * (12 + (P.x1 - P.x0) / 2), y - 1, { tipo, p: Math.min(.999, a.progress || 0), w: .5 * (1 - (a.progress || 0)), s: 0 });
  }
  // Uma vez por quadro de tela: o que sumiu sem ficar pronto, e ponte que ruiu, desaba por alguns segundos.
  function quadro(c, s, now) {
    const { lista, quedas } = daPartida(s);
    if (lista.size) { const vivas = new Set(s.works || []); for (const [o, d] of lista) if (o.kind === 'work' && (!vivas.has(o) || o.dead)) { lista.delete(o); if (!Works.DESIGNS[o.type]?.capital) quedas.push({ ...d, t0: now }) } }
    for (const w of s.works || []) if (w.type === 'ponte' && w.done) lista.set(w, { tipo: 'ponte', x: w.x, y: w.y });
    for (let i = quedas.length - 1; i >= 0; i--) {
      const q = quedas[i], t = now - q.t0; if (t > 5000) { quedas.splice(i, 1); continue }
      const P = plano(q.tipo), e = Math.min(1, t / 700); c.globalAlpha = t < 3500 ? 1 : (5000 - t) / 1500;
      P.l.forEach((r, k) => { const chao = -2 - (k % 3) * 2; R(c, q.x + r[0] + ((k * 17) % 9 - 4) * e, q.y + r[1] + (chao - r[1]) * e * e, Math.min(r[2], 9), Math.min(r[3], 4), r[4]) });
      c.globalAlpha = 1; poeira(c, q.x, q.y, P.x1 - P.x0 + 20, t - 350, 1500, 24);
    }
  }
  function cenas() {
    const anda = (nome, tipos, id) => ({ id, nome, dur: 6000, desenha(c, tm) {
      const u = tm % 6000 / 6000, p = Math.min(1, u * 1.15), tot = plano(tipos[0]).l.length, n = quantas(tipos[0], p), fatia = n > 0 && p < 1 ? ((p - .08) / .92 * (tot - 1)) % 1 * (6000 * .92 / 1.15 / (tot - 1)) : 999;
      tipos.forEach((t, i) => pintar(c, 140 * (i + .5) / tipos.length - 5, 84, { tipo: t, p, w: Math.max(0, .9 - p), s: Math.max(0, .7 - p), tp: i ? 999 : fatia }));
    } });
    return [anda('Obra: templo', ['templo'], 'oTemplo'), anda('Obra: ponte', ['ponte'], 'oPonte'), anda('Obra: moinho e torre', ['moinho', 'torre'], 'oMoinho'), anda('Obra: praça e casa de comércio', ['praca', 'casacomercio'], 'oPraca'),
      anda('Obra: palhoça, taipa, sobrado', ['palhoca', 'taipa', 'sobrado'], 'oCasas'), anda('Obra: muro e cais', ['muro', 'cais'], 'oMuro'), anda('Obra: forja, tabuletas, poço', ['ferraria', 'arquivo', 'poco'], 'oForja'),
      anda('Obra: silo, fundo, monumento', ['silo', 'fundo', 'monumento'], 'oSilo'), anda('Obra: moinho de vento, portão, fornalha', ['moinhoVento', 'portao', 'fornalha'], 'oVento'),
      { id: 'oParada', nome: 'Obra parada com mato', dur: 4000, desenha(c, tm) { pintar(c, 60, 84, { tipo: 'taipa', p: .55, w: .4, s: .3, dias: tm % 4000 / 1000 }) } }];
  }
  return { TIPOS, quantas, etapa, sobra, pintar, desenhar, depois, fundo, fundoPronto, monumento, vala, tarefa, daTarefa, quadro, cenas };
})();
