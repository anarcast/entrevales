/* mundo-bioma.js — Calor, chuva, solo e o nome do lugar (MV-4, #901; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §3, §5, §7 e §10). Junta tudo em Mundo.gera.
   CALOR   clima geral, posição, manchas e queda com a altura. CHUVA o vento traz umidade do mar, descarrega na subida e chega seco do outro lado.
   SOLO    rocha, areia, argila, lama de rio, terra preta: sai de declive, água, distância do mar e chuva.
   BIOMA   é o nome de uma combinação, lido no fim. Há 13 na primeira leva; os outros sete já são reconhecidos (bioma(x,y,true)) e por ora levam o nome do vizinho mais parecido.
   FAMÍLIA os módulos antigos só conhecem nove biomas. W.biome(x,y) continua dando um dos nove (FAMILIA); W.bioma(x,y) dá o nome novo.
   DEGRAU  altura em inteiros de 0 (mar) a 16; um degrau é mais ou menos a altura de uma pessoa. O nome do relevo (planície, morro, serra, vale, falésia…) é lido das alturas em volta. */
var Mundo = (() => {
  'use strict';
  const { floor, min, max, abs, hypot, pow, sin, cos, round } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const NOMES = ['mar', 'lago', 'praia', 'varzea', 'pantano', 'floresta', 'bosque', 'campo', 'selva', 'savana', 'caatinga', 'deserto', 'taiga', 'neve', 'cume', 'mangue', 'turfeira', 'mata-seca', 'mata-umida', 'estepe', 'tundra', 'campo-de-altitude'], NUM = Object.fromEntries(NOMES.map((n, i) => [n, i]));
  const ROTULO = { varzea: 'várzea', pantano: 'pântano', cume: 'cume rochoso', 'mata-seca': 'mata seca', 'mata-umida': 'mata úmida', 'campo-de-altitude': 'campo de altitude' };
  const FAMILIA = { mar: 'campo', lago: 'varzea', praia: 'campo', varzea: 'varzea', pantano: 'pantano', floresta: 'floresta', bosque: 'floresta', campo: 'campo', selva: 'selva', savana: 'savana', caatinga: 'savana', deserto: 'deserto', taiga: 'taiga', neve: 'taiga', cume: 'serra', mangue: 'pantano', turfeira: 'pantano', 'mata-seca': 'savana', 'mata-umida': 'floresta', estepe: 'campo', tundra: 'taiga', 'campo-de-altitude': 'serra' };
  // Segunda leva (MV-27): até lá, cada um atende pelo nome do parecido.
  const DEPOIS = {}; // biomas que ainda valem por outro; os sete da segunda leva já têm conteúdo próprio (biomas-novos.js, MV-27)
  const SOLOS = ['raso e pedregoso', 'arenoso', 'argiloso', 'lama de rio', 'terra preta', 'comum'];

  function clima(G, P, seed) {
    const { W, H, N, e } = G, n2 = MundoAltura.ruido(World.random(seed + 'calor')), n3 = MundoAltura.ruido(World.random(seed + 'chuva')), soma = MundoAltura.soma, calor = new Float32Array(N), chuva = new Float32Array(N), A = W / H;
    const base = { temperado: .47, tropical: .76, frio: .235, arido: .7, gradiente: .5 }[P.clima], amp = { gradiente: 1, temperado: .36, tropical: .22, frio: .26, arido: .30 }[P.clima], fx = cos(P.frio), fy = sin(P.frio), ex = abs(fx) + abs(fy);
    for (let i = 0; i < N; i++) { const u = (i % W) / W - .5, v = floor(i / W) / H - .5; calor[i] = cl(base + amp * (P.clima === 'gradiente' ? v : (u * fx + v * fy) / ex) + .11 * soma(n2, u * A * 3, v * 3 + 30, 3) - .62 * max(0, e[i] - .24)) }
    // Vento: cada ponto umid a umidade de quem está um passo e meio antes, na direção de onde ele vem.
    const vx = cos(P.vento), vy = sin(P.vento), chave = new Float32Array(N), ord = new Uint32Array(N); for (let i = 0; i < N; i++) { ord[i] = i; chave[i] = (i % W) * vx + floor(i / W) * vy } ord.sort((a, b) => chave[a] - chave[b]);
    const um = new Float32Array(N), agua = new Float32Array(N), fora = P.forma === 'interior' ? .58 : .7, umid = (x, y) => { if (x < 0 || y < 0 || x > W - 1.01 || y > H - 1.01) return fora; const a = floor(x), b = floor(y), p = x - a, q = y - b, i = b * W + a; return (um[i] * (1 - p) + um[i + 1] * p) * (1 - q) + (um[i + W] * (1 - p) + um[i + W + 1] * p) * q };
    for (let j = 0; j < N; j++) { const i = ord[j], x = i % W, y = floor(i / W), px = x - vx * 1.5, py = y - vy * 1.5; let q = umid(px, py); if (e[i] <= 0) q += (1 - q) * .07; else { const X = cl(round(px), 0, W - 1), Y = cl(round(py), 0, H - 1), sobe = max(0, e[i] - max(0, e[Y * W + X])), c = min(q, q * (.010 + 3 * sobe)); q -= c * .7; q += (.5 - q) * .006; agua[i] = c } um[i] = q }
    const b = new Float32Array(N); for (let p = 0; p < 3; p++) { for (let i = 0; i < N; i++) { const x = i % W; let v = 0, n = 0; for (let d = -3; d <= 3; d++) { if (x + d >= 0 && x + d < W) { v += agua[i + d]; n++ } const k = i + d * W; if (k >= 0 && k < N) { v += agua[k]; n++ } } b[i] = v / n } agua.set(b) }
    const L = []; for (let i = 0; i < N; i++) if (e[i] > 0) L.push(agua[i]); L.sort((a, b) => a - b); const alto = L[floor(L.length * .9)] || 1, seca = { arido: .47, tropical: 1.15, frio: .95 }[P.clima] ?? 1;
    for (let i = 0; i < N; i++) { const u = (i % W) / W * A, v = floor(i / W) / H; chuva[i] = e[i] <= 0 ? 1 : cl((.16 + .5 * pow(agua[i] / alto, .7) + .42 * (um[i] - .45) + .30 * soma(n3, u * 3.4, v * 3.4 + 50, 3)) * P.chuva * seca) }
    G.calor = calor; G.chuva = chuva; G.umidade = um;
  }

  function nomeia(G, P, seed, Q) {
    const { W, H, N, e, CS } = G, bio = new Uint8Array(N), solo = new Uint8Array(N), decl = new Float32Array(N), n4 = MundoAltura.ruido(World.random(seed + 'praia'));
    for (let i = 0; i < N; i++) { const x = i % W, y = floor(i / W); if (e[i] > 0) { const a = e[x < W - 1 ? i + 1 : i], b = e[x ? i - 1 : i], c = e[y < H - 1 ? i + W : i], d = e[y ? i - W : i]; decl[i] = hypot(max(a, 0) - max(b, 0), max(c, 0) - max(d, 0)) / 2 } }
    for (let i = 0; i < N; i++) {
      const X = (i % W) * CS + 8, Y = floor(i / W) * CS + 8, E = e[i], s = decl[i]; if (E <= 0) { bio[i] = NUM.mar; solo[i] = 1; continue } if (G.lago[i]) { bio[i] = NUM.lago; solo[i] = 2; continue }
      const mar = Q.seaBank(X, Y), rb = Q.rbank(X, Y), doce = min(rb, Q.lakeBank(X, Y)), grande = rb < 90 ? Q.trecho(X, Y).r : 0, t = G.calor[i], r = cl(G.chuva[i] + .16 * max(0, 1 - max(0, doce) / 130)), faixa = 26 + 46 * (.5 + .5 * n4(X / 420, Y / 420)); let b;
      if (mar < faixa && s < .028 && E < .16 && doce > 16) b = 'praia';
      else if (mar < 100 && E < .13 && t > .6 && r > .4 && s < .022 && doce < 170) b = 'mangue';
      else if (E > .62 || E > .5 && t < .2 || s > .06 && E > .42) b = t < .17 ? 'neve' : 'cume';
      else if (s < .009 && doce < 80 && r > .62 && E < .3) b = t < .3 ? 'turfeira' : 'pantano';
      else if (doce < 24 + 2.4 * grande && s < .03 && t > .15) b = 'varzea';
      else if (t < .10) b = r > .24 ? 'neve' : 'tundra'; else if (t < .27) b = r > .25 ? 'taiga' : 'tundra';
      else if (t < .60) b = E > .44 ? 'campo-de-altitude' : r > .60 ? 'mata-umida' : r > .43 ? 'floresta' : r > .32 ? 'bosque' : r > .17 ? 'campo' : 'estepe';
      else b = r > .56 ? 'selva' : r > .43 ? 'mata-seca' : r > .28 ? 'savana' : r > .14 ? 'caatinga' : 'deserto';
      bio[i] = NUM[b]; solo[i] = b === 'cume' || s > .045 || b === 'caatinga' ? 0 : b === 'praia' || b === 'deserto' ? 1 : b === 'varzea' ? 3 : b === 'pantano' || b === 'mangue' || b === 'turfeira' ? 2 : (b === 'campo' || b === 'estepe') && s < .02 && r > .15 ? 4 : b === 'savana' && r < .36 ? 1 : 5;
    }
    // Mancha de até três pontos no meio de outra coisa some: seria só um borrão.
    const v4 = [1, -1, W, -W]; for (let p = 0; p < 2; p++) for (let i = W + 1; i < N - W - 1; i++) { const a = bio[i]; if (a <= 1 || bio[i - 1] === a || bio[i + 1] === a) continue; const viz = v4.map(d => bio[i + d]); if (viz.some(v => v === a)) continue; const c = viz.find((v, k) => v > 1 && viz.indexOf(v) !== k); if (c) bio[i] = c }
    G.bio = bio; G.solo = solo; G.decl = decl;
  }
  // Degraus: a altura arredondada para cima. Antes disso, uma alisada leve só na terra, para não sobrar degrau de um ponto só.
  const grau = v => v <= 0 ? 0 : min(16, max(1, Math.ceil(v * 14)));
  function alisa(G) { const { W, H, N, e } = G; for (let p = 0; p < 2; p++) { const o = e.slice(); for (let i = W; i < N - W; i++) { const x = i % W; if (!x || x === W - 1 || o[i] <= 0) continue; let v = 4 * o[i], n = 4; for (const k of [i - 1, i + 1, i - W, i + W]) if (o[k] > 0) { v += o[k]; n++ } e[i] = v / n } } }
  function degraus(G) {
    const { W, H, N, e } = G, d = new Uint8Array(N); for (let i = 0; i < N; i++) d[i] = grau(e[i]);
    G.deg = d;
  }

  function gera(cfg, w, h) {
    const seed = cfg.seed, G = MundoAltura.altura(cfg, w, h), P = G.P; G.seed = seed; MundoAgua.erode(G, seed); clima(G, P, seed); MundoAgua.bacias(G, G, P); MundoAgua.rios(G, G); const Q = MundoAgua.perguntas(G, w, h); nomeia(G, P, seed, Q); alisa(G); degraus(G); const M = MundoAltura.massas(G.e, G.W, G.H);
    const { W, H, CS } = G, c = (x, y) => min(H - 1, max(0, floor(y / CS))) * W + min(W - 1, max(0, floor(x / CS))), suave = D => MundoAgua.le(D, W, H, CS), eS = suave(G.e), tS = suave(G.calor), cS = suave(G.chuva), umS = (x, y) => cl(cS(x, y) + .2 * max(0, 1 - max(0, Q.fresh(x, y)) / 200));
    const bioma = (x, y, todos) => { const n = NOMES[G.bio[c(x, y)]]; return todos ? n : DEPOIS[n] || n }, biome = (x, y) => FAMILIA[NOMES[G.bio[c(x, y)]]];
    const terras = M.tam.map((n, id) => ({ id, n })).sort((a, b) => b.n - a.n), total = terras.reduce((v, t) => v + t.n, 0) || 1, caixa = new Map(terras.map(t => [t.id, { x0: 1e9, x1: 0, y0: 1e9, y1: 0 }])); for (let i = 0; i < G.N; i++) if (M.de[i] >= 0) { const b = caixa.get(M.de[i]), x = (i % W) * CS + 8, y = floor(i / W) * CS + 8; b.x0 = min(b.x0, x); b.x1 = max(b.x1, x); b.y0 = min(b.y0, y); b.y1 = max(b.y1, y) }
    // Ilha: terra com menos de um quarto da maior. Os dois continentes não são ilhas um do outro.
    const ilhas = terras.filter(t => t.n < min(.25 * terras[0].n, 1100 * G.N / 37920)).map((t, k) => { const b = caixa.get(t.id); return { id: k, massa: t.id, x: round((b.x0 + b.x1) / 2), y: round((b.y0 + b.y1) / 2), rx: round((b.x1 - b.x0) / 2 + 8), ry: round((b.y1 - b.y0) / 2 + 8), n: t.n } }), porMassa = new Map(ilhas.map(I => [I.massa, I]));
    const islandOf = (x, y) => { const k = M.de[c(x, y)]; if (k >= 0) return porMassa.get(k) || null; for (const I of ilhas) if (((x - I.x) / I.rx) ** 2 + ((y - I.y) / I.ry) ** 2 < 1.6) return I; return null };
    const deg = (x, y) => G.deg[c(x, y)], degrauEm = (x, y) => { const g = grau(eS(x, y)); return G.mexe && g ? max(1, g + G.mexe(x, y)) : g }, alt = (x, y) => G.mexe ? eS(x, y) + G.mexe(x, y) / 14 : eS(x, y);
    function relevo(x, y) { const i = c(x, y), X = i % W, Y = floor(i / W), d = G.deg[i]; if (!d) return 'mar'; let lo = 99, hi = 0, s = 0, n = 0; for (let b = -6; b <= 6; b += 2) for (let a = -6; a <= 6; a += 2) { const p = X + a, q = Y + b; if (p < 0 || q < 0 || p >= W || q >= H) continue; const v = G.deg[q * W + p]; lo = min(lo, v); hi = max(hi, v); s += v; n++ } const m = s / n; return lo === 0 && d >= 3 ? 'falésia' : hi - lo <= 1 ? d >= 6 ? 'chapada' : 'planície' : d - m > 1.2 ? d >= 8 ? 'serra' : 'morro' : m - d > 1.2 ? 'vale' : d >= 8 ? 'serra' : 'encosta' }
    const raso = (x, y) => { if (Q.rbank(x, y) > 3 || Q.lakeBank(x, y) <= 2 || Q.seaBank(x, y) <= 2) return false; const t = Q.trecho(x, y); return !!t && t.r < MundoAgua.RASO };
    const bankFundo = (x, y) => { const m = min(Q.lakeBank(x, y), Q.seaBank(x, y)), b = Q.rbank(x, y); if (b >= m || b > 40) return min(b, m); return min(m, Q.trecho(x, y).r < MundoAgua.RASO ? 1e6 : b) };
    const L = []; for (let i = 0; i < G.N; i++) if (G.e[i] > 0) L.push(G.decl[i]); L.sort((a, b) => a - b); const ingreme = max(.012, min(.045, L[floor(L.length * .97)] || 0)), pedregoso = (x, y) => { const i = c(x, y), b = NOMES[G.bio[i]]; return G.e[i] > 0 && (b === 'cume' || b === 'deserto' || G.decl[i] >= ingreme) };
    // Boca de caverna: em face de barranco, de preferência alta.
    const gruta = (x, y) => { const d = deg(x, y); let v = 0; for (const [a, b] of MundoAgua.VIZ) v = max(v, deg(x + a * 28, y + b * 28) - d); return .5 * v + .3 * eS(x, y) + 4 * G.decl[c(x, y)] };
    // Começo justo (seção 11): a menos de 500 px, água doce, comida de dois tipos, lenha e chão plano.
    const COMIDA = { floresta: 1, varzea: 1.2, campo: .8, selva: 1.1, savana: .6, bosque: 1, pantano: .6, praia: .5, taiga: .35, caatinga: .35, cume: .05, neve: .02, deserto: .06, lago: .4, mangue: .8, turfeira: .3, 'mata-seca': .7, 'mata-umida': .9, estepe: .5, tundra: .12, 'campo-de-altitude': .4 }, notas = new Map();
    function olha(x, y) { const k = c(x, y); let r = notas.get(k); if (r) return r; const tipos = new Map(); let comida = 0, lenha = 0, terra = 0, seco = 0; for (let a = 0; a < 12; a++) for (const d of [130, 270, 420]) { const X = x + d * cos(a * .5236), Y = y + d * .85 * sin(a * .5236); if (X < 0 || Y < 0 || X > w || Y > h || Q.seaBank(X, Y) < 0) continue; terra++; const b = bioma(X, Y); comida += COMIDA[b] || 0; lenha += (MATA[b] || [0])[0]; tipos.set(b, (tipos.get(b) || 0) + 1) } let agua = max(0, Q.fresh(x, y)); if (agua > 300) agua = 1e4; let alt = 0; for (const [a, b] of MundoAgua.VIZ) alt = max(alt, abs(deg(x + a * 60, y + b * 60) - deg(x, y))); r = { agua, comida: comida / 36, lenha: lenha / 36, terra: terra / 36, tipos: [...tipos].filter(([b, n]) => n > 1 && (COMIDA[b] || 0) > .3).length, alt, frio: tS(x, y) < .16 }; notas.set(k, r); return r }
    const nota = r => (r.agua > 300 ? -1.2 : r.agua < 30 ? .1 : .5 - r.agua / 900) + 1.1 * min(1, r.comida) + .6 * min(.5, r.lenha) + .12 * min(3, r.tipos) + .3 * r.terra - .22 * max(0, r.alt - 1) - (r.frio ? .7 : 0);
    const chao = (x, y) => Q.bank(x, y) > 40 && x > 130 && y > 130 && x < w - 130 && y < h - 130;
    function pousa(x, y) { let b = [round(x), round(y)], bv = -1e9; for (let d = 0; d <= 1200 && bv < .4; d += 60) for (let a = 0; a < (d ? 12 : 1); a++) { const X = round(x + d * cos(a * .5236)), Y = round(y + d * sin(a * .5236)); if (!chao(X, Y)) continue; const v = nota(olha(X, Y)) - d / 900; if (v > bv) { bv = v; b = [X, Y] } } return b }
    function pontosDePartida(n) {
      const r = World.random(seed + 'partida'), C = [], tam = new Map(terras.map(t => [t.id, t.n])); for (let y = 150; y < h - 140; y += 90) for (let x = 150; x < w - 140; x += 90) { const X = round(x + 60 * (r() - .5)), Y = round(y + 60 * (r() - .5)); if (!chao(X, Y) || tam.get(M.de[c(X, Y)]) < 420) continue; C.push({ x: X, y: Y, v: nota(olha(X, Y)) + .12 * r() - .5 * min(2, faltas(olha(X, Y)).length), massa: M.de[c(X, Y)] }) }
      if (!C.length) { const [x, y] = pousa(w / 2, h / 2); return [{ x, y }] } C.sort((a, b) => b.v - a.v); const ok = q => !faltas(olha(q.x, q.y)).length, sorte = C[floor(pow(r(), 1.5) * min(C.length, max(3, C.length * .12)))], L = [ok(sorte) ? sorte : C.find(ok) || sorte], nota0 = L[0];
      // Os dois primeiros povos trocam um lugar com falta por um sem falta, se houver. Metade perto do primeiro povo, metade onde a terra for boa; em dois continentes, os dois lados têm gente.
      while (L.length < n) { const longe = L.length % 2 === 0, outro = P.forma === 'dois' && L.length === 2 ? terras.slice(0, 2).find(t => t.id !== nota0.massa)?.id : null; let b = null, bv = -1e9, bom = null, bomv = -1e9; for (const q of C) { const d = min(...L.map(p => hypot(p.x - q.x, p.y - q.y))); if (d < 330 || outro != null && q.massa !== outro) continue; const v = q.v - (longe ? 0 : hypot(q.x - nota0.x, q.y - nota0.y) / 1100) - (!longe && q.massa !== nota0.massa ? 2 : 0); if (v > bv) { bv = v; b = q } if (L.length === 1 && v > bomv && ok(q)) { bomv = v; bom = q } } if (!b) break; L.push(L.length === 1 && bom && !ok(b) ? bom : b) } return L.map(p => ({ x: p.x, y: p.y }));
    }
    function faltas(r) { const A = []; if (r.agua > 300) A.push('pouca água doce perto'); if (r.comida < .35 || r.tipos < 2) A.push('pouca comida perto'); if (r.lenha < .12) A.push('pouca lenha'); if (r.frio) A.push('frio forte'); if (r.alt > 2) A.push('chão muito inclinado'); return A }
    const aviso = L => [...new Set(L.slice(0, 2).flatMap(p => faltas(olha(p.x, p.y))))];
    return { ...Q, G, plano: P, degrauEm, grau, MATA, FERT, raso, bankFundo, pedregoso, gruta, pousa, pontosDePartida, aviso, olha, nota, fracTerra: total / G.N, bioma, biome, relevo, elev: (x, y) => cl(.22 + .62 * eS(x, y)), alt, deg, moist: umS, temp: (x, y) => cl(tS(x, y)), chuvaMedia: cS, solo: (x, y) => SOLOS[G.solo[c(x, y)]], declive: (x, y) => G.decl[c(x, y)], massa: (x, y) => M.de[c(x, y)], terras: terras.map(t => ({ ...t, parte: t.n / total })), islands: ilhas, island: (x, y) => { const k = M.de[c(x, y)]; return k >= 0 && porMassa.has(k) }, islandOf, lakes: G.lagos, rios: G.rios, fords: MundoAgua.vaus(G, seed, cfg) };
  }
  // Árvores por bioma: chance de vingar e parte que dá fruta.
  const MATA = { floresta: [1, .27], varzea: [.6, .62], campo: [.22, .5], cume: [.03, .1], selva: [1, .5], pantano: [.55, .3], taiga: [.75, .07], savana: [.16, .35], deserto: [.02, .5], praia: [.04, .5], bosque: [.5, .42], caatinga: [.14, .45], neve: [.05, .03], mangue: [.8, .05], turfeira: [.08, .05], 'mata-seca': [.65, .3], 'mata-umida': [1, .15], estepe: [.03, .2], tundra: [.01, 0], 'campo-de-altitude': [.05, .1], lago: [0, 0], mar: [0, 0] };
  // Quanto cada solo soma ao rendimento do lote.
  const FERT = { 'raso e pedregoso': -.35, arenoso: -.22, argiloso: .05, 'lama de rio': .2, 'terra preta': .3, comum: 0 };
  const nome = b => ROTULO[b] || b;
  return { gera, nome, NOMES, FAMILIA, DEPOIS, SOLOS, FORMAS: MundoAltura.FORMAS, CLIMAS: MundoAltura.CLIMAS };
})();
