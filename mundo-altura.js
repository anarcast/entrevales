/* mundo-altura.js — A forma da terra (MV-2, #899; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §3 a §5 e §9).
   Só trabalha com cfg.mundo=2. A semente sorteia um PLANO (forma da terra, clima geral, força do relevo, vento, chuva) e dele sai uma grade de alturas, em pontos de 16 px:
   massa de terra + ondulação + cordilheiras em faixas. Altura <= 0 é mar. Nada aqui diz "montanha": isso é nome que se dá depois, olhando as alturas.
   O plano pode ser escolhido: cfg.forma, cfg.clima, cfg.relevo (0 a 1), cfg.chuvas (0,5 a 1,5). Em branco, a semente decide.
   Cada assunto tem sorteio próprio (semente + nome), para que mexer num não mude os outros.
   "Dois continentes" é conferido: se a segunda maior terra não tiver 25% do total, o canal alarga e tenta de novo. */
var MundoAltura = (() => {
  'use strict';
  const { floor, min, max, abs, hypot, pow, sin, cos, PI } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, CS = 16;
  const FORMAS = { continente: 'continente', dois: 'dois continentes', arquipelago: 'arquipélago', ilha: 'ilha grande', costa: 'costa', peninsula: 'península', interior: 'interior sem mar', marInterno: 'mar interno' };
  const CLIMAS = { temperado: 'temperado', tropical: 'tropical', frio: 'frio', arido: 'árido', gradiente: 'frio de um lado, quente do outro' };
  // Ruído de gradiente, girado: não deixa o relevo alinhado com a grade.
  function ruido(r) {
    const P = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256), ang = r() * 6.2832, ca = cos(ang), sa = sin(ang);
    for (let i = 0; i < 256; i++) { P[i] = i; const t = r() * 6.2832; gx[i] = cos(t); gy[i] = sin(t) } for (let i = 255; i > 0; i--) { const j = floor(r() * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const s = t => t * t * t * (t * (t * 6 - 15) + 10), g = (a, b, dx, dy) => { const k = P[P[a & 255] + (b & 255)]; return gx[k] * dx + gy[k] * dy };
    return (X, Y) => { const x = X * ca - Y * sa + 91.7, y = X * sa + Y * ca + 47.3, a = floor(x), b = floor(y), u = x - a, v = y - b, su = s(u), sv = s(v), p = g(a, b, u, v), q = g(a + 1, b, u - 1, v), m = g(a, b + 1, u, v - 1), n = g(a + 1, b + 1, u - 1, v - 1); return 1.6 * ((p + (q - p) * su) * (1 - sv) + (m + (n - m) * su) * sv) };
  }
  const soma = (n, x, y, o = 4) => { let v = 0, a = .5, t = 0; for (let k = 0; k < o; k++) { v += a * n(x, y); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5 } return v / t };
  const crista = (n, x, y, o = 4) => { let v = 0, a = .5, t = 0; for (let k = 0; k < o; k++) { v += a * (1 - min(1, abs(n(x, y)) * 1.7)); t += a; x = x * 2.1 + 5.3; y = y * 2.1 + 31; a *= .5 } return v / t };

  function plano(cfg) {
    const r = World.random(cfg.seed + 'plano'), sorteia = L => L[floor(r() * L.length)], F = Object.keys(FORMAS), C = Object.keys(CLIMAS), f = sorteia(F), c = sorteia(C), rel = .1 + .9 * r(), ch = .7 + .6 * r();
    return { forma: FORMAS[cfg.forma] ? cfg.forma : f, clima: CLIMAS[cfg.clima] ? cfg.clima : c, relevo: cfg.relevo != null ? cl(+cfg.relevo || 0) : rel, chuva: cfg.chuvas != null ? cl(+cfg.chuvas || 0, .3, 1.7) : ch, vento: r() * 2 * PI, eixo: r() * PI, frio: r() * 2 * PI, tamanho: r() };
  }
  // Massas de terra (vizinhos de lado): devolve o número de cada ponto e o tamanho de cada massa.
  function massas(e, W, H) {
    const N = W * H, de = new Int32Array(N).fill(-1), tam = [], st = []; for (let a = 0; a < N; a++) { if (e[a] <= 0 || de[a] >= 0) continue; const id = tam.length; let n = 0; de[a] = id; st.push(a); while (st.length) { const i = st.pop(), x = i % W; n++; if (x > 0 && e[i - 1] > 0 && de[i - 1] < 0) { de[i - 1] = id; st.push(i - 1) } if (x < W - 1 && e[i + 1] > 0 && de[i + 1] < 0) { de[i + 1] = id; st.push(i + 1) } if (i >= W && e[i - W] > 0 && de[i - W] < 0) { de[i - W] = id; st.push(i - W) } if (i < N - W && e[i + W] > 0 && de[i + W] < 0) { de[i + W] = id; st.push(i + W) } } tam.push(n) }
    return { de, tam };
  }
  function ergue(cfg, P, W, H, canal, dif) {
    const N = W * H, e = new Float32Array(N), A = W / H, rn = k => ruido(World.random(cfg.seed + 'altura' + k)), n1 = rn(1), n2 = rn(2), n3 = rn(3), n4 = rn(4), n5 = rn(5), r = World.random(cfg.seed + 'terras' + (dif || '')), ce = cos(P.eixo), se = sin(P.eixo), F = P.forma, ilhas = [];
    if (F === 'arquipelago') { const k = 5 + floor(r() * 7); for (let t = 0; ilhas.length < k && t < 200; t++) { const q = [(r() - .5) * A * .84, (r() - .5) * .66, .085 + .125 * r() * r() + .03 * r()]; if (ilhas.every(i => hypot(i[0] - q[0], i[1] - q[1]) > (i[2] + q[2]) * .95)) ilhas.push(q) } } else if (F === 'ilha') ilhas.push([(r() - .5) * .15, (r() - .5) * .1, .25 + .13 * P.tamanho]);
    const meia = F === 'dois' ? A / 2 * abs(ce) + .5 * abs(se) : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x / W - .5) * A, v = y / H - .5, wx = u + .10 * n3(u * 2.6 + 3, v * 2.6), wy = v + .10 * n3(u * 2.6, v * 2.6 + 8), borda = min((x + .5) / W, 1 - (x + .5) / W) * A, bordaY = min((y + .5) / H, 1 - (y + .5) / H), edge = min(borda, bordaY); let m;
      if (F === 'interior') m = .55;
      else if (F === 'costa') m = .30 + .55 * P.tamanho * .5 + (wx * cos(P.frio * 3) / A + wy * sin(P.frio * 3)) * 1.7;
      else if (F === 'marInterno') m = min(.5, (hypot(wx / A * 1.35, wy * 1.2) - (.17 + .12 * P.tamanho) + .20 * soma(n2, u * 2.4 + 70, v * 2.4, 3)) * 3);
      else if (F === 'peninsula') { const co = cos(P.frio * 3), si = sin(P.frio * 3), d = wx * co / A + wy * si, q = abs(-wx * si / A + wy * co), larg = .13 + .10 * P.tamanho; m = .5 - (d > -.16 ? max(0, q - larg - .10 * max(0, d)) * 3.4 * cl((d + .16) * 5) : 0) - max(0, d - .30) * 3 }
      else if (F === 'arquipelago' || F === 'ilha') { m = -.4; for (const [a, b, z] of ilhas) m = max(m, min(.42, (z - hypot((wx - a) * (F === 'ilha' ? .72 : 1), wy - b)) * 2.6)) }
      else if (F === 'continente') m = min(.5, (.80 + .12 * P.tamanho - pow(pow(abs(wx / A * 2), 2.1) + pow(abs(wy * 2), 2.1), 1 / 2.1) + .42 * soma(n2, u * 1.9 + 70, v * 1.9, 3)) * 2);
      else m = .5;
      let b = m + .34 * soma(n1, u * 3, v * 3, 5);
      if (F === 'dois') { const d = abs(wx * ce + wy * se + .16 * soma(n2, u * 2.2, v * 2.2, 2)); b = min(b, (d - canal) * 4) }
      if (F !== 'interior' && F !== 'costa' && F !== 'marInterno' && F !== 'peninsula') b = min(b, (edge - .035 - .09 * (1 + soma(n2, u * 3 + 40, v * 3, 4))) * 5);
      if (F === 'interior') b = max(b, .06);
      const faixa = cl(.38 + 1.5 * soma(n2, u * 1.5 + 9, v * 1.5, 3)), cume = pow(cl(crista(n4, u * 2.3, v * 2.3, 4) * 1.18), 2.6) * faixa * P.relevo;
      e[y * W + x] = b <= 0 ? b * .6 : b * .26 + cume * 1.5 * cl(b * 3.2) + .03 * (1 + soma(n3, u * 8, v * 8, 4)) + (.012 + .05 * P.relevo) * max(0, soma(n5, u * 13, v * 13, 3)) * cl(b * 6);
    }
    return e;
  }
  // Uma terra menor que 12 pontos vira mar raso: não dá para viver nela e só atrapalha os caminhos.
  function limpa(e, W, H) { const M = massas(e, W, H); for (let i = 0; i < e.length; i++) if (e[i] > 0 && M.tam[M.de[i]] < 12) e[i] = -.02; return M }
  function altura(cfg, w, h) {
    const P = plano(cfg), W = Math.ceil(w / CS), H = Math.ceil(h / CS); let e, canal = .05;
    for (let t = 0; t < 8; t++) { e = ergue(cfg, P, W, H, canal, t); const M = limpa(e, W, H); if (P.forma !== 'dois') { if (M.tam.reduce((v, n) => v + n, 0) > W * H * .12) break; continue } const T = [...M.tam].sort((a, b) => b - a), soma = T.reduce((v, n) => v + n, 0); if (T.length > 1 && T[1] > .25 * soma) break; canal += .012; if (t % 3 === 2) P.eixo += .7 }
    return { P, W, H, CS, N: W * H, e, canal };
  }
  return { plano, altura, massas, ruido, soma, FORMAS, CLIMAS, CS, cl };
})();
