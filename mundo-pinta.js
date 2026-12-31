/* mundo-pinta.js — O chão do mundo novo (MV-5, #902; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §5.2). Só com cfg.mundo=2; o mapa antigo usa o pintor de world.js.
   A altura não empurra nada na tela: o relevo aparece na borda entre dois pontos de altura diferente. Vizinho de trás mais alto: face do barranco (5 px por degrau, até 15) e sombra embaixo.
   Dos lados, linha grossa; vizinho da frente mais alto, só a beirada. Beirada de cima clara, para ler "alto" e não "caminho". A cor da face mostra o solo.
   Todo acaso aqui é função do lugar (sorte(x,y)), sem sorteio em sequência: por isso dá para repintar só um pedaço, igual ao que era (pedaco). */
var MundoPinta = (() => {
  'use strict';
  const { floor, min, max, abs, hypot, round, sin, cos } = Math, CS = 16, cl = (v, a = 0, b = 255) => v < a ? a : v > b ? b : v;
  const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  // Tom de base e quatro manchas de cada bioma.
  const CHAO = {
    campo: ['#b3cd67', '#bcd26a', '#c5d771', '#a9c862', '#cbd877'], floresta: ['#7db151', '#74aa4d', '#86ba55', '#6aa149', '#5f9846'], bosque: ['#98c25c', '#8fba57', '#a4cb63', '#86b452', '#aed069'],
    varzea: ['#86c27a', '#7cbb77', '#92ca84', '#74b571', '#9fd08a'], pantano: ['#6e9a6e', '#628f66', '#7aa676', '#5a8a64', '#6f9070'], selva: ['#4f8f3e', '#468637', '#5a9a45', '#3f7d34', '#4c8a3c'],
    savana: ['#cfc46c', '#c6ba63', '#d8cd78', '#bfb35d', '#ddd283'], caatinga: ['#cdb27e', '#c4a872', '#d6bd8a', '#b99c67', '#c9b98a'], deserto: ['#e8d08c', '#dfc47c', '#f0dc9f', '#d9bb70', '#ecd696'],
    taiga: ['#8fae88', '#86a680', '#9bb894', '#7b9b78', '#a5bf9c'], neve: ['#e9eff2', '#dfe8ee', '#f4f8fa', '#d3dfe8', '#ffffff'], cume: ['#a39a88', '#968d7c', '#b0a795', '#8a8171', '#bcb4a2'], praia: ['#f0dda6', '#e8d397', '#f6e6b8', '#e2cb8b', '#f3e2b0'],
    mangue: ['#6d8f63', '#628559', '#789a6c', '#577a52', '#7f9b70'], turfeira: ['#8c8c66', '#81805c', '#989771', '#757553', '#a1a07b'], 'mata-seca': ['#a8ad5c', '#9ca252', '#b4b868', '#8f964a', '#bdbf72'], 'mata-umida': ['#5f9d58', '#56944f', '#6aa863', '#4d8947', '#73ae6a'], estepe: ['#cfc88a', '#c6be7f', '#d8d196', '#bcb375', '#ddd7a0'], tundra: ['#b3b9a0', '#a9b096', '#bdc3ab', '#9ea58b', '#c6cbb6'], 'campo-de-altitude': ['#aec07c', '#a4b773', '#b8c987', '#99ad69', '#c1d092'], lago: ['#48c6c3', '#48c6c3', '#48c6c3', '#48c6c3', '#48c6c3'], mar: ['#36a8c6', '#36a8c6', '#36a8c6', '#36a8c6', '#36a8c6']
  };
  const TINTA = Object.fromEntries(Object.entries(CHAO).map(([k, L]) => [k, L.map(hex)]));
  const FACE = { 'raso e pedregoso': [140, 130, 118], arenoso: [205, 172, 110], argiloso: [158, 104, 74], 'lama de rio': [138, 100, 72], 'terra preta': [112, 84, 64], comum: [150, 114, 80] }, GELO = [168, 192, 208];
  function sorte(x, y, k = 0) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
  function mancha(x, y, e, k) { const u = x / e, v = y / e, a = floor(u), b = floor(v), p = u - a, q = v - b, s = p * p * (3 - 2 * p), t = q * q * (3 - 2 * q); return (sorte(a, b, k) * (1 - s) + sorte(a + 1, b, k) * s) * (1 - t) + (sorte(a, b + 1, k) * (1 - s) + sorte(a + 1, b + 1, k) * s) * t }
  const MAR = [[0, [170, 238, 222]], [-5, [143, 227, 214]], [-16, [110, 212, 210]], [-45, [85, 198, 207]], [-115, [54, 168, 198]], [-240, [39, 136, 180]], [-420, [30, 112, 158]]], RIO = [[-1, [120, 221, 208]], [-3, [72, 198, 195]], [-6, [56, 183, 195]], [-11, [46, 166, 190]], [-20, [38, 148, 178]]], SAL = [[-3, [236, 232, 220]], [-10, [196, 222, 214]], [-1e9, [140, 200, 196]]];
  const tom = (T, b) => { for (const [l, c] of T) if (b > l) return c; return T.at(-1)[1] };

  // Pinta de (x0,y0) a (x1,y1), múltiplos de 16.
  function pedaco(ctx, o, x0, y0, x1, y1) {
    x0 = max(0, floor(x0 / CS) * CS); y0 = max(0, floor(y0 / CS) * CS); x1 = min(o.w, Math.ceil(x1 / CS) * CS); y1 = min(o.h, Math.ceil(y1 / CS) * CS); const L = x1 - x0, A = y1 - y0; if (L <= 0 || A <= 0) return;
    const img = ctx.createImageData(L, A), D = img.data, G = o.novo.G, { W, H, deg } = G, at = (a, b) => deg[min(H - 1, max(0, b)) * W + min(W - 1, max(0, a))], N = Mundo.NOMES, V = o.novo;
    const poe = (x, y, r, g, b) => { if (x < x0 || y < y0 || x >= x1 || y >= y1) return; const i = ((y - y0) * L + x - x0) * 4; D[i] = r; D[i + 1] = g; D[i + 2] = b; D[i + 3] = 255 }, vez = (x, y, k) => { if (x < x0 || y < y0 || x >= x1 || y >= y1) return; const i = ((y - y0) * L + x - x0) * 4; D[i] = cl(D[i] * k); D[i + 1] = cl(D[i + 1] * k); D[i + 2] = cl(D[i + 2] * k) };
    // 1. Chão e água, em quadradinhos de 2 px.
    for (let cy = floor(y0 / CS); cy * CS < y1; cy++) for (let cx = floor(x0 / CS); cx * CS < x1; cx++) {
      const X0 = cx * CS, Y0 = cy * CS, bc = V.bank(X0 + 8, Y0 + 8), seco = bc > 26, d = at(cx, cy);
      for (let y = Y0; y < Y0 + CS; y += 2) for (let x = X0; x < X0 + CS; x += 2) {
        let c, k = 1; const b = seco ? 99 : V.bank(x + 1, y + 1);
        if (b < 2) {
          const sb = V.seaBank(x + 1, y + 1), lb = V.lakeBank(x + 1, y + 1), t = .5 + .5 * mancha(x, y, 9, 3);
          if (sb < 1 && sb <= lb) { const w = min(1, -sb / 30); c = tom(MAR, sb - w * (.34 * -sb + 14) * (mancha(x, y, 90, 4) + .5 * mancha(x, y, 21, 21) - .75) - w * .10 * -sb * (sorte(x >> 1, y >> 1, 22) - .5)); k = .97 + .06 * t; if (sb > -7 && sb < 1 && mancha(x, y, 11, 5) > .56) c = [240, 252, 246] }
          else if (lb < 1 && lb < V.rbank(x + 1, y + 1) + 2) { const Lg = V.lagoDe(x, y); c = tom(Lg?.sal ? SAL : RIO, lb + 1.5 * (t - .75)); k = .97 + .06 * t }
          else { const f = -b; c = b > 0 ? [116, 92, 66] : tom(RIO, b + .8 * (t - .75)); k = .96 + .07 * t; if (f > 7 && sorte(x >> 2, y >> 1, 6) < .05) c = [120, 214, 220] }
        } else {
          // A fronteira entre biomas é rendada: cada pedacinho olha um pouco para o lado.
          const jx = x + 26 * (mancha(x, y, 13, 7) - .5) + 10 * (sorte(x >> 2, y >> 2, 8) - .5), jy = y + 26 * (mancha(x, y, 13, 9) - .5) + 10 * (sorte(x >> 2, y >> 2, 10) - .5); let bi = N[G.bio[min(H - 1, max(0, floor(jy / CS))) * W + min(W - 1, max(0, floor(jx / CS)))]]; if (bi === 'mar') bi = 'praia'; else if (bi === 'lago') bi = 'varzea'; bi = Mundo.DEPOIS[bi] || bi; const T = TINTA[bi], m = mancha(x, y, 34, 11) * .7 + mancha(x, y, 9, 12) * .3;
          c = T[m < .3 ? 3 : m < .43 ? 1 : m < .58 ? 0 : m < .7 ? 2 : 4]; k = (.89 + .017 * d) * (.975 + .05 * sorte(x, y, 13)); if (b < 6) { c = V.seaBank(x, y) < 8 ? [236, 217, 160] : b < 4 ? [126, 98, 66] : [121, 180, 77] }
        }
        const r = c[0] * k, g = c[1] * k, z = c[2] * k; poe(x, y, r, g, z); poe(x + 1, y, r, g, z); poe(x, y + 1, r, g, z); poe(x + 1, y + 1, r, g, z);
      }
    }
    // 2. Bordas do relevo, tiradas da altura contínua: o barranco faz curva em vez de seguir a grade.
    const M = 9, bw = L / 2 + 8, bh = A / 2 + M + 4, B = new Uint8Array(bw * bh); for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) B[j * bw + i] = V.degrauEm(x0 + (i - 4) * 2 + 1, y0 + (j - M) * 2 + 1);
    const poe2 = (x, y, r, g, z) => { poe(x, y, r, g, z); poe(x + 1, y, r, g, z); poe(x, y + 1, r, g, z); poe(x + 1, y + 1, r, g, z) }, vez2 = (x, y, k) => { vez(x, y, k); vez(x + 1, y, k); vez(x, y + 1, k); vez(x + 1, y + 1, k) };
    for (let j = 0; j < A / 2; j++) for (let i = 0; i < L / 2; i++) {
      const k = (j + M) * bw + i + 4, h = B[k]; if (!h) continue; const w = B[k - 1], e = B[k + 1], n = B[k - bw], s = B[k + bw]; let face = 0, q = 0, sombra = 0; for (let d = 1; d <= 8; d++) { const g = B[k - d * bw] - h; if (g <= 0) continue; const alt = min(7, round(2.5 * g)); if (d <= alt) { face = alt; q = d; break } if (!sombra && d <= alt + 2) sombra = d - alt }
      if (!face && !sombra && w === h && e === h && n === h && s === h) continue; const x = x0 + 2 * i, y = y0 + 2 * j; if (V.bank(x + 1, y + 1) < 3) continue;
      const cor = () => { const c = min(H - 1, max(0, floor((y - 2 * q) / CS))) * W + min(W - 1, floor(x / CS)); return N[G.bio[c]] === 'neve' ? GELO : FACE[Mundo.SOLOS[G.solo[c]]] || FACE.comum };
      if (face) { const F = cor(), v = (1.04 - .46 * q / face) * (sorte(x >> 2, y >> 1, 15) < .22 ? .84 : 1) * (sorte(x >> 1, y >> 1, 19) < .12 ? 1.12 : 1); poe2(x, y, F[0] * v, F[1] * v, F[2] * v) }
      else if (s < h) poe2(x, y, 240, 236, 188); // beirada de cima, onde o chão cai para a frente
      else if (w > h || B[k - 2] > h) { const F = cor(), v = w > h ? .68 : .8; poe2(x, y, F[0] * v, F[1] * v, F[2] * v) } else if (e > h) { const F = cor(); poe2(x, y, F[0] * 1.1, F[1] * 1.1, F[2] * 1.1) }
      else if (s > h) vez2(x, y, .74); else if (e < h || w < h) vez2(x, y, 1.12); else if (sombra) vez2(x, y, .76 + .1 * sombra);
    }
    ctx.putImageData(img, x0, y0); enfeita(ctx, o, x0, y0, x1, y1);
  }
  // 3. Miudezas de cada bioma, uma chance por quadradinho de 14 px.
  function enfeita(ctx, o, x0, y0, x1, y1) {
    const V = o.novo, P = 14, rect = (x, y, a, b, k) => { ctx.fillStyle = k; ctx.fillRect(round(x), round(y), a, b) };
    for (let j = floor(y0 / P); j * P < y1; j++) for (let i = floor(x0 / P); i * P < x1; i++) {
      const s = k => sorte(i, j, 30 + k), x = round(i * P + 13 * s(0)), y = round(j * P + 13 * s(1)); if (x < x0 || y < y0 + 8 || x >= x1 - 4 || y >= y1 - 3) continue; const q = s(2), sb = V.seaBank(x, y);
      if (sb < -8) { if (q < .12) rect(x, y, 2 + floor(5 * s(3)), 1, sb < -60 ? s(4) < .5 ? '#4cc0d8' : '#1f7aa8' : '#c9f5ea'); continue } if (V.bank(x, y) < 5) continue;
      const b = V.bioma(x, y), v = s(5); if (b === 'neve') { if (q < .3) rect(x, y, 2 + floor(4 * v), 1, '#c9d8e4'); else if (q < .34) rect(x, y, 3, 2, '#9aa6ae'); continue } if (b === 'praia') { if (q < .16) rect(x, y, 1 + floor(2 * v), 1, '#cdb27a'); else if (q < .19) rect(x, y, 2, 2, v < .5 ? '#fff6e2' : '#f2b7a0'); else if (q < .2) rect(x, y, 6, 1, '#9b7a52'); continue }
      if (b === 'cume') { if (q < .45) rect(x, y, 2 + floor(3 * v), 1 + floor(2 * v), v < .5 ? '#7a725f' : '#d4cba6'); continue } if (b === 'deserto') { if (q < .3) rect(x, y, 4 + floor(5 * v), 1, v < .5 ? '#f6e7b6' : '#cfb26c'); else if (q < .315) { rect(x, y - 6, 2, 7, '#5d8a3e'); rect(x - 2, y - 4, 2, 2, '#5d8a3e'); rect(x + 2, y - 5, 2, 3, '#6d9a48') } continue }
      if (b === 'caatinga') { if (q < .2) rect(x, y, 3, 1, v < .5 ? '#a98a5a' : '#e0cda0'); else if (q < .26) { rect(x, y - 7, 2, 8, '#58824a'); rect(x - 3, y - 5, 1, 3, '#58824a'); rect(x - 3, y - 3, 4, 1, '#58824a'); rect(x + 3, y - 6, 1, 4, '#6b9455'); rect(x + 1, y - 3, 3, 1, '#6b9455') } else if (q < .36) { rect(x, y - 3, 1, 4, '#8b6f47'); rect(x - 1, y - 4, 1, 2, '#8b6f47'); rect(x + 1, y - 5, 1, 2, '#9b7d52') } continue }
      if (b === 'pantano') { if (q < .24) rect(x, y, 4 + floor(5 * v), 1, '#3f8a8c'); else if (q < .36) { rect(x, y - 6, 1, 6, '#4e7a3e'); rect(x, y - 7, 1, 2, '#7a5232'); rect(x + 2, y - 4, 1, 4, '#5a8846') } continue } if (b === 'taiga') { if (q < .16) rect(x, y, 3, 1, '#e9f1ee'); else if (q < .3) rect(x, y, 2, 2, '#6f8f6a'); continue }
      if (b === 'savana' && q < .4) { rect(x, y - 3, 1, 4, '#e6d680'); rect(x + 2, y - 2, 1, 3, '#b8a452'); continue } if (b === 'selva' && q < .5) { rect(x, y, 3, 2, v < .5 ? '#2f6a2b' : '#6aa84d'); if (q < .04) rect(x + 1, y - 1, 2, 2, '#f06b9a'); continue }
      if (b === 'varzea' && q < .14) { rect(x, y - 5, 1, 6, '#447e45'); rect(x + 1, y - 7, 1, 7, '#8cb643'); continue }
      if (q > .9) { const t = ['#fff7c1', '#ffda5e', '#fffcef', '#ffc586', '#d4b3ff'][floor(5 * v)]; rect(x, y, 1, 3, '#598e44'); rect(x - 1, y, 3, 1, t); rect(x, y - 1, 1, 1, t); rect(x, y, 1, 1, '#ea9136') } else if (q < .42) { rect(x, y, 2, 2, v < .5 ? '#699f42' : '#89b246'); rect(x + 3, y - 2, 1, 2, '#80b34d'); if (q < .12) rect(x, y - 2, 1, 1, '#dbed75') }
    }
  }
  function vaus(ctx, o) {
    for (const f of o.fords) for (let u = -f.vao; u <= f.vao; u += 3) for (let v = -14; v <= 14; v += 3) { const x = round(f.x + f.nx * u - f.ny * v), y = round(f.y + f.ny * u + f.nx * v), q = sorte(x, y, 60); if (o.bank(x, y) > 1 || abs(v) > 8 + 7 * q) continue; ctx.fillStyle = q < .2 ? '#c4b68f' : q < .32 ? '#8d8473' : q < .38 ? '#e4fbf2' : '#93d6c4'; ctx.fillRect(x - 2, y - 2, q < .32 ? 4 : 5, q < .32 ? 3 : 5) }
  }
  function ponte(ctx, p) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.ny, p.nx)); const m = round(p.vao); ctx.fillStyle = '#182b4c55'; ctx.fillRect(-m, 6, 2 * m, 8); ctx.fillStyle = '#3d2420'; ctx.fillRect(-m, -9, 2 * m, 18); ctx.fillStyle = '#b57d48'; for (let x = -m + 1; x < m - 1; x += 4) ctx.fillRect(x, -7, 3, 14); ctx.fillStyle = '#5a3527'; ctx.fillRect(-m, -10, 2 * m, 2); ctx.fillRect(-m, 8, 2 * m, 2); ctx.restore() }
  function paint(o) {
    const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const ctx = c.getContext('2d', { alpha: false }); for (let y = 0; y < o.h; y += 320) pedaco(ctx, o, 0, y, o.w, min(o.h, y + 320));
    vaus(ctx, o); for (const p of o.bridges) ponte(ctx, p);
    for (const p of o.paths) for (let q = 0; q < 26; q++) { const a = 6.2832 * sorte(q, p.x, 70), d = p.rx * Math.sqrt(sorte(q, p.y, 71)); ctx.fillStyle = ['#d9b878', '#e5c88c', '#c9a767'][q % 3]; ctx.fillRect(round(p.x + d * cos(a)), round(p.y + .72 * d * sin(a)), 4, 2) }
    ctx.fillStyle = '#164f441a'; for (const t of o.trees) { ctx.beginPath(); ctx.ellipse(t.x + 7, t.y - 1, 19, 6, 0, 0, 6.2832); ctx.fill() }
    // Pontos de brilho na água, que app.js pisca.
    for (let y = 12; y < o.h; y += 34) for (let x = 12; x < o.w; x += 34) { const X = round(x + 26 * sorte(x, y, 72)), Y = round(y + 26 * sorte(x, y, 73)); if (sorte(x, y, 74) < .35 && o.bank(X, Y) < -4) o.water.push({ x: X, y: Y, t: 6.28 * sorte(x, y, 75) }) }
    for (const R of o.rios) for (let k = 2; k < R.pts.length; k += 3) { const p = R.pts[k]; if (p.r > 4) o.water.push({ x: round(p.x + (p.r - 3) * (sorte(k, R.id, 76) * 2 - 1)), y: round(p.y), t: 6.28 * sorte(k, R.id, 77) }) }
    return c;
  }
  return { paint, pedaco, ponte, sorte, mancha, CHAO };
})();
