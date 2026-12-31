/* mundo-agua.js — Para onde a água vai (MV-3, #900; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §3, §6).
   Recebe a grade de alturas de mundo-altura.js e o clima de mundo-bioma.js. Cada ponto recebe para onde escorre (Priority-Flood: Barnes, Lehman e Mulla, 2014); a chuva se soma morro
   abaixo e, passado um limite, é rio. Buraco que enche vira lago; no seco, o lago que perde tudo para o sol não tem saída e é salgado. Todo rio termina no mar, num lago, noutro rio, na
   borda do mapa ou some na secura (r.fim).
   Um rio é uma linha de pontos com meia-largura, vazão e queda. Meia-largura abaixo de RASO é riacho: atravessa-se a pé. Nos grandes há vaus onde o chão é plano e a água estreita.
   As distâncias até a água (bank, fresh, seaBank) têm o sentido de sempre: positivas em terra, negativas dentro d'água. */
var MundoAgua = (() => {
  'use strict';
  const { floor, min, max, abs, hypot, sqrt, pow, round } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, RASO = 7.5, FINO = 8, VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], VX = Int8Array.from(VIZ, v => v[0]), VY = Int8Array.from(VIZ, v => v[1]);

  // Cada ponto recebe o vizinho por onde a água sai e a altura até onde encheria.
  function escoa(G, seed) {
    const { W, H, N, e } = G, f = Float32Array.from(e), para = new Int32Array(N).fill(-1), feito = new Uint8Array(N), ordem = new Int32Array(N), hk = new Float32Array(N + 1), hv = new Int32Array(N + 1); let hn = 0, no = 0;
    const jit = G.jit ??= (() => { const r = World.random(seed + 'desempate'), n = MundoAltura.ruido(World.random(seed + 'curvas')), j = new Float32Array(N); for (let i = 0; i < N; i++) j[i] = .018 * (1 + n((i % W) / 6, floor(i / W) / 6)) + .005 * r(); return j })();
    const push = (k, v) => { let i = hn++; while (i > 0) { const j = (i - 1) >> 1; if (hk[j] <= k) break; hk[i] = hk[j]; hv[i] = hv[j]; i = j } hk[i] = k; hv[i] = v };
    const pop = () => { const r = hv[0], k = hk[--hn], v = hv[hn]; let i = 0; for (;;) { let l = 2 * i + 1; if (l >= hn) break; if (l + 1 < hn && hk[l + 1] < hk[l]) l++; if (hk[l] >= k) break; hk[i] = hk[l]; hv[i] = hv[l]; i = l } hk[i] = k; hv[i] = v; return r };
    for (let i = 0; i < N; i++) { const x = i % W, y = floor(i / W); if (e[i] <= 0 || x === 0 || y === 0 || x === W - 1 || y === H - 1) { feito[i] = 1; push(f[i], i) } }
    while (hn) { const i = pop(), x = i % W, y = floor(i / W); ordem[no++] = i; for (let q = 0; q < 8; q++) { const X = x + VX[q], Y = y + VY[q]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (feito[k]) continue; feito[k] = 1; para[k] = i; if (f[k] <= f[i]) f[k] = f[i] + 1e-5; push(f[k] + jit[k], k) } }
    return { f, para, ordem };
  }
  // A água cava o vale por onde passa muita: quatro passadas.
  function erode(G, seed) {
    const { N, e } = G; let F = escoa(G, seed); for (let p = 0; p < 4; p++) { const ar = new Float32Array(N).fill(1); for (let j = N - 1; j >= 0; j--) { const i = F.ordem[j]; if (F.para[i] >= 0) ar[F.para[i]] += ar[i] } for (let j = 0; j < N; j++) { const i = F.ordem[j], t = F.para[i]; if (t < 0 || e[i] <= 0) continue; const s = max(0, F.f[i] - F.f[t]); e[i] = max(e[i] - min(.55 * sqrt(ar[i] / 60) * s, .7 * s), .004) } F = escoa(G, seed) }
    G.F = F;
  }

  // Bacias: em chão plano onde a água se junta, o terreno afunda e vira lago. O número varia de nenhuma a muitas; no seco são poucas e as pequenas são oásis.
  function bacias(G, C, P) {
    const { W, H, N, e, F } = G, r = World.random(G.seed + 'bacias'), n = MundoAltura.ruido(World.random(G.seed + 'beira-lago')), ar = new Float32Array(N).fill(1); for (let j = N - 1; j >= 0; j--) { const i = F.ordem[j]; if (F.para[i] >= 0) ar[F.para[i]] += ar[i] }
    let terra = 0; for (let i = 0; i < N; i++) if (e[i] > 0) terra++; const alvo = round(pow(r(), 1.6) * 15 * terra / 30000 * (P.clima === 'arido' ? .5 : P.forma === 'interior' ? 1.5 : 1)), feitas = []; G.bacia = new Uint8Array(N);
    for (let t = 0; t < alvo * 40 && feitas.length < alvo; t++) {
      let b = -1, bn = -1; for (let q = 0; q < 14; q++) { const i = floor(r() * N); if (e[i] < .03 || e[i] > .6) continue; const v = min(1, ar[i] / 250) + .3 * r() - 4 * max(0, e[i] - .3); if (v > bn) { bn = v; b = i } } if (b < 0) continue;
      const x = b % W, y = floor(b / W), seco = C.calor[b] - C.chuva[b] > .3, R = seco && r() < .6 ? 2.6 + 1.2 * r() : 3.6 + 9 * r() * r(), al = .6 + .8 * r(), k = Math.ceil(R * 1.7) + 2; if (x < k + 2 || y < k + 2 || x > W - k - 3 || y > H - k - 3 || feitas.some(f => hypot(f.x - x, f.y - y) < f.R + R + 9)) continue;
      const dentro = (a, c) => hypot(a / al, c * al) / R + .38 * n((x + a) / 5, (y + c) / 5); let lo = 9, hi = 0, mar = false; for (let c = -k; c <= k; c++) for (let a = -k; a <= k; a++) { const i = (y + c) * W + x + a; if (e[i] <= 0) mar = true; else if (dentro(a, c) < 1.25) { lo = min(lo, e[i]); hi = max(hi, e[i]) } } if (mar || hi - lo > .11) continue;
      for (let c = -k; c <= k; c++) for (let a = -k; a <= k; a++) { const d = dentro(a, c), i = (y + c) * W + x + a; if (d < 1) { e[i] = max(.003, lo - .014 - .04 * (1 - d)); G.bacia[i] = 1 } else if (d < 1.25) e[i] = min(e[i], lo + .02 + .25 * (d - 1)) } feitas.push({ x, y, R });
    }
    if (feitas.length) G.F = escoa(G, G.seed);
  }

  function rios(G, C) {
    const { W, H, N, e, F } = G, esc = N / 37920, RIO = 62 * pow(esc, .6), vaz = new Float32Array(N), lago = new Uint8Array(N), rio = new Uint8Array(N);
    for (let i = 0; i < N; i++) vaz[i] = e[i] > 0 ? max(0, C.chuva[i] - .17 * C.calor[i]) : 0;
    const fundo = i => F.f[i] - e[i], perde = i => .9 * max(0, C.calor[i] - .35) * (1.15 - C.chuva[i]);
    for (let j = N - 1; j >= 0; j--) { const i = F.ordem[j]; if (e[i] <= 0) continue; if (fundo(i) > .012) vaz[i] = max(0, vaz[i] - 1.6 * perde(i)); else if (vaz[i] > RIO * .5) vaz[i] = max(0, vaz[i] - .9 * perde(i)); if (F.para[i] >= 0) vaz[F.para[i]] += vaz[i] }
    for (let i = 0; i < N; i++) if (e[i] > 0) { if (fundo(i) > .003 && G.bacia[i] || fundo(i) > .012 && vaz[i] > RIO * .10) lago[i] = 1; else if (vaz[i] > RIO) rio[i] = 1 }
    // Lago é bacia larga: tira os braços finos, que são rio.
    const cheio = lago.slice(), miolo = new Uint8Array(N); for (let i = W + 1; i < N - W - 1; i++) if (cheio[i]) { let n = 0; for (const [a, b] of VIZ) n += cheio[i + a + b * W]; if (n >= 7) miolo[i] = 1 } const naoLago = i => { lago[i] = 0; if (vaz[i] > RIO) rio[i] = 1 };
    for (let i = 0; i < N; i++) if (lago[i] && !miolo[i]) { const x = i % W, y = floor(i / W); let perto = false; for (const [a, b] of VIZ) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && miolo[Y * W + X]) { perto = true; break } } if (!perto) naoLago(i) }
    // Lagos: pontos vizinhos com o mesmo nível. Pequenos demais viram chão; sem saída no seco, salgados.
    const lagos = [], qual = new Int32Array(N).fill(-1), st = []; for (let a = 0; a < N; a++) { if (!lago[a] || qual[a] >= 0) continue; const L = { id: lagos.length, pts: [], nivel: F.f[a], sal: false, sai: -1 }; qual[a] = L.id; st.push(a); while (st.length) { const i = st.pop(), x = i % W, y = floor(i / W); L.pts.push(i); L.nivel = max(L.nivel, F.f[i]); for (const [u, v] of VIZ) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (lago[k] && qual[k] < 0) { qual[k] = L.id; st.push(k) } } } if (L.pts.length < 5) { for (const i of L.pts) { naoLago(i); qual[i] = -2 } continue } lagos.push(L) }
    for (const L of lagos) { let v = 0; for (const i of L.pts) { const t = F.para[i]; if (t >= 0 && qual[t] !== L.id && vaz[i] >= v) { v = vaz[i]; L.sai = t } } L.sal = v < RIO * .35 && L.pts.reduce((q, i) => q + C.calor[i] - C.chuva[i], 0) / L.pts.length > .28 && L.pts.length > 45; if (v < RIO) L.sai = -1 }
    // Rios: da foz para cima, seguindo sempre o ramo de mais água; os outros viram afluentes.
    const sobe = Array.from({ length: N }, () => null); for (let i = 0; i < N; i++) if (rio[i] && F.para[i] >= 0) (sobe[F.para[i]] ??= []).push(i); const R = [], fila = [];
    for (let i = 0; i < N; i++) if (rio[i]) { const t = F.para[i]; if (t < 0 || !rio[t]) fila.push([i, t < 0 ? 'borda' : e[t] <= 0 ? 'mar' : lago[t] ? 'lago' : 'some', t, -1]) }
    const n = MundoAltura.ruido(World.random(G.seed + 'meandro')), meia = v => cl(3.2 * pow(v / RIO, .62), 3, 36), CS = G.CS;
    for (let q = 0; q < fila.length; q++) { let [i, fim, t, pai] = fila[q]; const pts = [], id = R.length; if (t >= 0) pts.push(t); for (let k = i; k != null;) { pts.push(k); const S = sobe[k]; let b = null; for (const u of S || []) if (b == null || vaz[u] > vaz[b]) b = u; for (const u of S || []) if (u !== b) fila.push([u, 'rio', k, id]); k = b } if (pts.length < (fim === 'rio' ? 5 : 4)) continue;
      let L = pts.map(k => { const x = k % W, y = floor(k / W), m = 5 + 2 * meia(vaz[k]) * .5; return { x: x * CS + 8 + (rio[k] ? m * n(x / 3.1, y / 3.1) : 0), y: y * CS + 8 + (rio[k] ? m * n(x / 3.1 + 60, y / 3.1) : 0), v: vaz[k], r: meia(vaz[k]), h: max(0, e[k]) } }); if (t >= 0 && !rio[t]) L[0].r = L[1].r, L[0].v = L[1].v;
      for (let p = 0; p < 3; p++) L = L.map((b, k) => { const a = L[k - 1], c = L[k + 1]; return !a || !c ? b : { ...b, x: (a.x + 2 * b.x + c.x) / 4, y: (a.y + 2 * b.y + c.y) / 4 } }); const X = []; L.forEach((b, k) => { X.push(b); const c = L[k + 1]; if (c) X.push({ x: (b.x + c.x) / 2, y: (b.y + c.y) / 2, v: (b.v + c.v) / 2, r: (b.r + c.r) / 2, h: (b.h + c.h) / 2 }) });
      X.reverse(); let d = 0; X.forEach((b, k) => { if (k) d += hypot(b.x - X[k - 1].x, b.y - X[k - 1].y); b.d = d; if (k < 8) b.r *= .4 + .075 * k }); R.push({ id, pts: X, fim, pai, len: d, vazao: X.at(-1).v, seco: false }) }
    Object.assign(G, { vaz, lago, rio, lagos, qual, rios: R, RIO });
  }

  // Distância com sinal até uma linha de nível, por propagação do ponto de borda mais próximo. val>0 dentro.
  function distancia(val, W, H, CS) {
    const N = W * H, px = new Float32Array(N).fill(1e6), py = new Float32Array(N).fill(1e6), d = new Float32Array(N).fill(1e12), poe = (k, X, Y) => { if (X === px[k] && Y === py[k]) return; const x = (k % W) * CS + CS / 2, y = floor(k / W) * CS + CS / 2, q = (X - x) * (X - x) + (Y - y) * (Y - y); if (q < d[k]) { d[k] = q; px[k] = X; py[k] = Y } }; let ha = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, a = val[i]; for (let z = 0; z < 2; z++) { const u = 1 - z, v = z; if (x + u >= W || y + v >= H) continue; const k = i + u + v * W, b = val[k]; if (a > 0 === b > 0) continue; ha = true; const t = a / (a - b), X = (x + u * t) * CS + CS / 2, Y = (y + v * t) * CS + CS / 2; poe(i, X, Y); poe(k, X, Y) } }
    const D = new Float32Array(N); if (!ha) { D.fill(val[0] > 0 ? 1e6 : -1e6); return D }
    for (let p = 0; p < 2; p++) { for (let i = 0; i < N; i++) { const x = i % W; if (x) poe(i, px[i - 1], py[i - 1]); if (i >= W) { poe(i, px[i - W], py[i - W]); if (x) poe(i, px[i - W - 1], py[i - W - 1]); if (x < W - 1) poe(i, px[i - W + 1], py[i - W + 1]) } } for (let i = N - 1; i >= 0; i--) { const x = i % W; if (x < W - 1) poe(i, px[i + 1], py[i + 1]); if (i < N - W) { poe(i, px[i + W], py[i + W]); if (x < W - 1) poe(i, px[i + W + 1], py[i + W + 1]); if (x) poe(i, px[i + W - 1], py[i + W - 1]) } } }
    for (let i = 0; i < N; i++) D[i] = (val[i] > 0 ? 1 : -1) * sqrt(d[i]); return D;
  }
  const le = (D, W, H, CS) => (x, y) => { const u = cl(x / CS - .5, 0, W - 1.001), v = cl(y / CS - .5, 0, H - 1.001), a = floor(u), b = floor(v), p = u - a, q = v - b, i = b * W + a; return (D[i] * (1 - p) + D[i + 1] * p) * (1 - q) + (D[i + W] * (1 - p) + D[i + W + 1] * p) * q };

  function perguntas(G, w, h) {
    const { W, H, N, e, CS } = G, mar = le(distancia(e, W, H, CS), W, H, CS), vl = new Float32Array(N).fill(-1);
    for (const L of G.lagos) for (const i of L.pts) vl[i] = max(.002, G.F.f[i] - e[i]); for (const L of G.lagos) for (const i of L.pts) { const x = i % W, y = floor(i / W); for (const [a, b] of VIZ) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (!G.lago[k]) vl[k] = max(vl[k], min(-.002, L.nivel - e[k])) } }
    const lk = le(distancia(vl, W, H, CS), W, H, CS), semMar = !e.some(v => v <= 0), seaBank = semMar ? () => 1e6 : mar, nl = MundoAltura.ruido(World.random(G.seed + 'contorno')), lakeBank = G.lagos.length ? (x, y) => { const v = -lk(x, y); return v > 40 || v < -40 ? v : v + (9 * nl(x / 46, y / 46) + 3 * nl(x / 15, y / 15)) * (1 - abs(v) / 40) } : () => 1e6; // contorno irregular
    // Rios: cada quadradinho de 8 px sabe o trecho mais próximo; a distância sai exata dali.
    const A = [], fw = Math.ceil(w / FINO), fh = Math.ceil(h / FINO), FN = fw * fh, perto = new Int32Array(FN).fill(-1), dq = new Float32Array(FN).fill(1e9);
    for (const R of G.rios) for (let k = 1; k < R.pts.length; k++) A.push({ a: R.pts[k - 1], b: R.pts[k], R, k });
    const n = A.length, AX = new Float32Array(n), AY = new Float32Array(n), BX = new Float32Array(n), BY = new Float32Array(n), IL = new Float32Array(n), AR = new Float32Array(n); A.forEach(({ a, b }, j) => { AX[j] = a.x; AY[j] = a.y; BX[j] = b.x; BY[j] = b.y; IL[j] = 1 / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1); AR[j] = (a.r + b.r) / 2 });
    const t3 = new Float64Array(3), mede = (s, x, y) => { const { a, b } = s, dx = b.x - a.x, dy = b.y - a.y, t = cl(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)); t3[0] = hypot(a.x + dx * t - x, a.y + dy * t - y); t3[1] = a.r + (b.r - a.r) * t; t3[2] = t; return t3[0] - t3[1] };
    const poe = (k, s) => { if (s < 0 || s === perto[k]) return; const x = (k % fw) * FINO + 4, y = floor(k / fw) * FINO + 4, ax = AX[s], ay = AY[s], dx = BX[s] - ax, dy = BY[s] - ay, t = cl(((x - ax) * dx + (y - ay) * dy) * IL[s]), X = ax + dx * t - x, Y = ay + dy * t - y, v = sqrt(X * X + Y * Y) - AR[s]; if (v < dq[k]) { dq[k] = v; perto[k] = s } };
    A.forEach((s, j) => { const r = 12, x0 = max(0, floor((min(s.a.x, s.b.x) - r) / FINO)), x1 = min(fw - 1, floor((max(s.a.x, s.b.x) + r) / FINO)), y0 = max(0, floor((min(s.a.y, s.b.y) - r) / FINO)), y1 = min(fh - 1, floor((max(s.a.y, s.b.y) + r) / FINO)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) poe(y * fw + x, j) });
    if (A.length) for (let p = 0; p < 2; p++) { for (let i = 0; i < FN; i++) { const x = i % fw; if (x) poe(i, perto[i - 1]); if (i >= fw) { poe(i, perto[i - fw]); if (x) poe(i, perto[i - fw - 1]); if (x < fw - 1) poe(i, perto[i - fw + 1]) } } for (let i = FN - 1; i >= 0; i--) { const x = i % fw; if (x < fw - 1) poe(i, perto[i + 1]); if (i < FN - fw) { poe(i, perto[i + fw]); if (x < fw - 1) poe(i, perto[i + fw + 1]); if (x) poe(i, perto[i + fw - 1]) } } }
    const trecho = (x, y) => { if (!A.length) return null; const j = perto[min(fh - 1, max(0, floor(y / FINO))) * fw + min(fw - 1, max(0, floor(x / FINO)))]; let b = null, bv = 1e9, bt = 0, bc = 0, br = 0; for (let k = j - 1; k <= j + 1; k++) { const s = A[k]; if (!s || s.R !== A[j].R) continue; const v = mede(s, x, y); if (v < bv) { bv = v; b = s; bt = t3[2]; bc = t3[0]; br = t3[1] } } return { s: b, t: bt, borda: bv, meio: bc, r: br } };
    // Só a distância, sem criar objeto: é a pergunta mais feita do jogo.
    const rbank = A.length ? (x, y) => { const j = perto[min(fh - 1, max(0, floor(y / FINO))) * fw + min(fw - 1, max(0, floor(x / FINO)))]; let v = mede(A[j], x, y); if (v > 120) return v; const p = A[j - 1], q = A[j + 1]; if (p && p.R === A[j].R) v = min(v, mede(p, x, y)); if (q && q.R === A[j].R) v = min(v, mede(q, x, y)); return v } : () => 1e6;
    const lagoDe = (x, y) => { let b = null, bd = 1e9; const c = min(H - 1, max(0, floor(y / CS))) * W + min(W - 1, max(0, floor(x / CS))); if (G.qual[c] >= 0) return G.lagos[G.qual[c]]; for (const L of G.lagos) { const d = hypot(L.x - x, L.y - y) - max(L.rx, L.ry); if (d < bd) { bd = d; b = L } } return bd < 60 ? b : null };
    for (const L of G.lagos) { let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (const i of L.pts) { const x = (i % W) * CS + 8, y = floor(i / W) * CS + 8; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) } const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let b = L.pts[0], bd = 1e9; for (const i of L.pts) { const d = hypot((i % W) * CS + 8 - cx, floor(i / W) * CS + 8 - cy); if (d < bd) { bd = d; b = i } } L.x = (b % W) * CS + 8; L.y = floor(b / W) * CS + 8; L.rx = round((x1 - x0) / 2 + 8); L.ry = round((y1 - y0) / 2 + 8) }
    const fresh = (x, y) => min(rbank(x, y), lakeBank(x, y)), bank = (x, y) => min(rbank(x, y), lakeBank(x, y), seaBank(x, y));
    return { rbank, lakeBank, seaBank, fresh, bank, trecho, lagoDe, temMar: !semMar };
  }
  // Vaus: nos rios largos, onde o chão é plano e a água estreita. O riacho inteiro é raso.
  function vaus(G, seed, cfg) {
    const r = World.random(seed + 'vaus'), L = [], alvo = cfg.fords != null ? max(0, round(cfg.fords)) : 1e9, C = []; for (const R of G.rios) for (let k = 3; k < R.pts.length - 3; k++) { const p = R.pts[k]; if (p.r < RASO) continue; const q = abs(R.pts[k - 2].h - R.pts[k + 2].h); C.push({ R, k, p, nota: p.r + 260 * q + 4 * r() }) } C.sort((a, b) => a.nota - b.nota);
    for (const c of C) { if (L.length >= alvo) break; if (c.p.r > 24 || L.some(f => hypot(f.x - c.p.x, f.y - c.p.y) < (c.p.r < 14 ? 240 : 420))) continue; const a = c.R.pts[c.k - 2], b = c.R.pts[c.k + 2], g = hypot(b.x - a.x, b.y - a.y) || 1; L.push({ x: round(c.p.x), y: round(c.p.y), nx: -(b.y - a.y) / g, ny: (b.x - a.x) / g, vao: c.p.r + 4, r: c.p.r }) } return L;
  }
  return { escoa, erode, bacias, rios, perguntas, vaus, distancia, le, RASO, VIZ };
})();
