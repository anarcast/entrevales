/* ladeira.js — Custo do chão e da ladeira (MV-8, #910; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §12).
   Só no mundo novo (cfg.mundo=2); cfg.ladeira=0 desliga. Subir um degrau reduz o passo à metade, descer a 0,7 (curva de Tobler, um degrau = inclinação 0,2).
   O chão pesa pelo esforço medido com gente andando (Soule e Goldman 1972): o passo cai com a raiz e o cansaço com o número inteiro. Calçada anula o chão. */
var Ladeira = (() => {
  'use strict';
  const { floor, min, max, sqrt, abs, hypot, ceil } = Math;
  // Passo ao cruzar 0, 1, 2 ou 3+ degraus de uma vez. Dois já é com as mãos; três é quase parede, só quando não há outra passagem.
  const SOBE = [1, .5, .15, .05], DESCE = [1, .7, .25, .08], VAO = 16, PLANO = 1.2;
  const passo = dh => dh > 0 ? SOBE[min(3, dh)] : DESCE[min(3, -dh)], EXTRA = [-3, -2, -1, 0, 1, 2, 3].map(d => VAO * (1 / passo(d) - 1)), extra = dh => EXTRA[max(-3, min(3, dh)) + 3];
  // Esforço por chão; o mato ralo (1,2) é o terreno comum do jogo e vale passo 1.
  const ESFORCO = { selva: 1.5, pantano: 1.8, mangue: 1.8, turfeira: 1.8, praia: 2.1, neve: 1.6 };
  const esforcoDe = (b, G, x, y) => b === 'deserto' ? (G.solo(x, y) === 'arenoso' ? 2.1 : PLANO) : ESFORCO[b] || PLANO;
  function monta(G, GS, gc, gr, road) {
    const N = gc * gr, esforco = new Float32Array(N).fill(PLANO), chao = new Float32Array(N).fill(1), dg = new Int8Array(N), base = new Float32Array(N), custo = new Float32Array(N * 9), D = G.degrauEm;
    // Camadas que mudam durante a partida (mato, neve, lama): vale o chão mais custoso.
    const camadas = {}, pesa = (nome, c, e) => { const A = camadas[nome] ??= new Float32Array(N); if (A[c] === e) return false; A[c] = e; let v = base[c]; for (const k in camadas) if (camadas[k][c] > v) v = camadas[k][c]; if (v === esforco[c]) return false; poe(c, v); return true };
    const poe = (c, e) => { esforco[c] = e; chao[c] = sqrt(PLANO / e) };
    for (let c = 0; c < N; c++) { const x = c % gc * GS + GS / 2, y = floor(c / gc) * GS + GS / 2; dg[c] = D(x, y); base[c] = esforcoDe(G.bioma(x, y), G, x, y); poe(c, base[c]) }
    // Passagens feitas por gente na encosta (terra-mexida.js): degraus, escada, corda.
    const Z = { passos: [], zigue: false }, passagem = (x, y) => { for (const p of Z.passos) if (abs(p.x - x) < 26 && abs(p.y - y) < 26) return p; return null };
    // Trilha em zigue-zague (MV-17): o caminho muito pisado vira a encosta de lado e cobra só 60% da subida de um degrau. Nasce do uso; barranco não ganha.
    const ZIGUE = .6, trilha = (x, y) => Z.zigue && road[min(gr - 1, max(0, floor(y / GS))) * gc + min(gc - 1, max(0, floor(x / GS)))] > 0, passoTrilha = dh => 1 / (1 + ZIGUE * (1 / passo(dh) - 1));
    // Soma do que a ladeira cobra num trecho reto, em pontos a cada 16 px.
    function sobe(x0, y0, x1, y1) { const n = max(1, ceil(hypot(x1 - x0, y1 - y0) / VAO - .2)); let a = D(x0, y0), v = 0; for (let k = 1; k <= n; k++) { const X = x0 + (x1 - x0) * k / n, Y = y0 + (y1 - y0) * k / n, b = D(X, Y); if (b !== a) { const p = Z.passos.length ? passagem(X, Y) : null; v += p ? min(extra(b - a), VAO * abs(b - a) * (1 / p.passo - 1)) : extra(b - a) * (abs(b - a) === 1 && trilha(X, Y) ? ZIGUE : 1) } a = b } return v }
    const barranco = new Uint8Array(N * 9), PESO = 60; // quem não escala evita barranco como quem evita uma volta de 60 casas
    const temBarranco = (x0, y0, x1, y1) => { const n = max(1, ceil(hypot(x1 - x0, y1 - y0) / VAO - .2)); let a = D(x0, y0); for (let k = 1; k <= n; k++) { const X = x0 + (x1 - x0) * k / n, Y = y0 + (y1 - y0) * k / n, b = D(X, Y); if (abs(b - a) > 1 && !passagem(X, Y)?.carga) return true; a = b } return false };
    function celula(c) { const p = c % gc, q = floor(c / gc), x = p * GS + GS / 2, y = q * GS + GS / 2; for (let dq = -1; dq <= 1; dq++) for (let dp = -1; dp <= 1; dp++) { const P = p + dp, Q = q + dq; const i = c * 9 + (dq + 1) * 3 + dp + 1; if (!dp && !dq || P < 0 || Q < 0 || P >= gc || Q >= gr) { custo[i] = barranco[i] = 0; continue } custo[i] = sobe(x, y, x + dp * GS, y + dq * GS) / GS; barranco[i] = temBarranco(x, y, x + dp * GS, y + dq * GS) ? PESO : 0 } }
    for (let c = 0; c < N; c++) celula(c);
    // Quanto custa ir reto de p a q, em passos de chão comum: serve para não 'puxar o fio' por cima do morro.
    function reta(p, q, vel, pesado) { const L = hypot(q.x - p.x, q.y - p.y), n = max(1, ceil(L / VAO)); let v = 0; for (let k = 0; k < n; k++) { const t = (k + .5) / n; v += L / n / vel(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t) } return v + sobe(p.x, p.y, q.x, q.y) + (pesado && temBarranco(p.x, p.y, q.x, q.y) ? PESO * GS : 0) }
    // Estimativa a olho, para escolher aonde ir: soma os degraus à vista na linha reta, com teto, porque quase sempre se contorna.
    function olho(a, b, d) { const n = max(1, ceil(d / GS)); let v = 0, m = 0, u = -1; for (let k = 0; k <= n; k++) { const t = k / n, c = min(gr - 1, max(0, floor((a.y + (b.y - a.y) * t) / GS))) * gc + min(gc - 1, max(0, floor((a.x + (b.x - a.x) * t) / GS))); if (u >= 0 && dg[c] !== dg[u]) v += dg[c] > dg[u] ? (dg[c] - dg[u]) * EXTRA[4] : (dg[u] - dg[c]) * EXTRA[2]; m += road[c] ? 1 : 1 / chao[c]; u = c } return min(.8 * d, v) + d * (m / (n + 1) - 1) }
    const refaz = (c, x, y) => { dg[c] = D(x, y); celula(c) };
    return { extra, refaz, passagem, get passos() { return Z.passos }, set passos(v) { Z.passos = v }, set zigue(v) { Z.zigue = v }, trilha, passoTrilha, base, pesa, esforco, chao, custo, barranco, reta, olho, dg, poe, celula, sobe, degrau: (p, q) => D(q.x, q.y) - D(p.x, p.y) };
  }
  // Passo de quem anda: olha 8 px para trás e 8 px para a frente no próprio caminho.
  function anda(s, a, t) {
    const L = s.world.ladeira; if (!L) return 1; const T = s.tot ??= {}, d = t.dist || 1, dh = t.dist > 6 ? L.degrau(t.path(max(0, t.travelled - VAO / 2) / d), t.path(min(1, (t.travelled + VAO / 2) / d))) : 0, c = s.world.cellOf(a.x, a.y);
    // Cansaço do chão: correr (1,75 vez mais depressa) cobra .0042 a mais; andar no chão comum fica perto de .0024, e o chão ruim multiplica isso.
    if (!s.world.road[c] && L.esforco[c] > PLANO) { const e = .0024 * (L.esforco[c] / PLANO - 1); a.extra += e; T.chaoEsforco = (T.chaoEsforco || 0) + e }
    const ps = dh && L.passos.length ? L.passagem(a.x, a.y) : null; if (ps) { a.degrau = dh; T.ladeiraPassagem = (T.ladeiraPassagem || 0) + 1; return max(passo(dh), ps.passo) * (typeof Mata !== 'undefined' ? Mata.anda(s, a) : 1) }
    if (abs(dh) > 1 && s.cfg.escalar !== 0) { a.stamina = max(0, a.stamina - .35); if (abs(a.degrau || 0) < 2 && cai(s, a, t, dh)) { a.degrau = dh; return 0 } }
    a.degrau = dh; if (dh) T[dh > 0 ? 'ladeiraSobe' : 'ladeiraDesce'] = (T[dh > 0 ? 'ladeiraSobe' : 'ladeiraDesce'] || 0) + 1; T.andou = (T.andou || 0) + 1; if (abs(dh) === 1 && L.trilha(a.x, a.y)) { T.ladeiraTrilha = (T.ladeiraTrilha || 0) + 1; return L.passoTrilha(dh) * (typeof Mata !== 'undefined' ? Mata.anda(s, a) : 1) } return passo(dh) * (typeof Mata !== 'undefined' ? Mata.anda(s, a) : 1);
  }
  // Escalar e cair (MV-9, #911; §13). cfg.escalar=0 desliga a queda e a cautela.
  const prat = a => 1 + 3 * (1 - Math.exp(-(a.exp.escalar || 0) / 25)); // só pratica quem escala; ninguém nasce sabendo
  const corda = (s, a) => { for (const c of [a.stock, a.carry]) for (const k in c) if (c[k] >= .5 && s.econ.GOODS[k]?.props?.rope) return true; return false };
  // Não escala: velho, carga grande, carroça, filho de colo ou quem caiu feio há pouco. Se não houver outro caminho, vai assim mesmo.
  const pesado = (s, a) => !!s.world.ladeira && s.cfg.escalar !== 0 && (a.age >= 60 || (a.stock.cr || 0) > .5 || s.econ.quantity(a.carry) > 4 || (a.lactating || 0) > s.frame || (a.sequela?.locomocao || 0) > .2 || (a.receioAltura || 0) > s.frame);
  function risco(s, a, dh) {
    const c = Climate.at(s, a.x, a.y), chuva = c.event === 'tempestade' ? 3 : (c.rain > .75 ? 2 : 1) * (c.temp < .25 ? 1.5 : 1), noite = Life.isNight(s) ? s.econ.toolTier(a, 'torch') ? 1.4 : 2 : 1;
    return .015 * (abs(dh) - 1) * min(3, chuva) * (1 + min(1, s.econ.quantity(a.carry) / 8)) * noite * (2 - min(1, (a.stamina ?? 100) / 100)) * (pesado(s, a) ? 1.5 : 1) / prat(a) / (corda(s, a) ? 5 : 1);
  }
  function cai(s, a, t, dh) {
    const T = s.tot ??= {}; T.escaladas = (T.escaladas || 0) + 1; const p = risco(s, a, dh); T.riscoQueda = (T.riscoQueda || 0) + p; a.exp.escalar = (a.exp.escalar || 0) + 1; if (s.rng() >= p) return false;
    const dano = (abs(dh) - 1) * (6 + 16 * s.rng()); T.quedas = (T.quedas || 0) + 1; a.running = false; a.walking = false; a.wait = 60 + floor(3 * dano); a.stamina = max(0, a.stamina - 20);
    t.travelled = max(0, t.travelled + (dh > 0 ? -14 : 12)); // cai para o lado de baixo
    if (dano > 11) { a.receioAltura = s.frame + 20 * 120; if (a.hp > dano) s.emit('queda', a, a.name + ' caiu de um barranco e se machucou.', 0, a.x, a.y) } Life.hurt(s, a, dano, 'barranco'); if (a.dead) T.mortesQueda = (T.mortesQueda || 0) + 1; return true;
  }
  return { pesado, risco, monta, anda, passo, extra, SOBE, DESCE, PLANO };
})();
