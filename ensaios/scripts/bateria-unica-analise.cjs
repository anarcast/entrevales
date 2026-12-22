/* Análise da bateria única (docs/planos/PLANO_BATERIA_UNICA.md, seção 5). Só lê os JSON.
   Uso, da raiz: node ensaios/scripts/bateria-unica-analise.cjs <pasta dos dados> <validade|efeitos|fatores|insumos> [arquivo.json]
     validade   uma linha por partida: tempo, erro contábil, números inválidos
     efeitos    medidas principais × 11 fatores: média das 12 diferenças ligado − desligado, faixa de 95% e p exato (Holm por medida)
     fatores    varredura descritiva: em cada fator, os contadores que mais mudam (sem correção; serve para achar, não para provar)
     insumos    matriz de insumos (A), raio espectral, trabalho por unidade e preço observado (#152)
   Em cada mundo a partida "b" inverte todos os fatores da "a"; no conjunto dos 12 mundos os outros fatores se cancelam. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { L, FATORES, PB } = require('./bateria-unica.cjs');
const [, , pasta, modo = 'validade', saida] = process.argv, nomes = Object.keys(FATORES);
const ler = id => { const f = path.join(pasta, id + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null };
const soma = L => L.reduce((v, x) => v + (+x || 0), 0), media = L => L.length ? soma(L) / L.length : NaN, r = (x, n = 2) => Number.isFinite(x) ? +x.toFixed(n) : null;
const S = j => j.extra.serie, tempo = (j, ...ks) => { const t = {}; for (const p of S(j)) for (const k in p.tempo) t[k] = (t[k] || 0) + p.tempo[k]; const tot = soma(Object.values(t)); return 100 * soma(Object.keys(t).filter(k => ks.some(q => q instanceof RegExp ? q.test(k) : q === k)).map(k => t[k])) / tot };
const mortes = (j, re) => soma(S(j).flatMap(p => Object.entries(p.vida.mortes).filter(([k]) => re.test(k)).map(([, v]) => v)));
// Fixadas no plano antes da rodada. "Mortes no inverno" virou mortes por frio: o ano dura 2 min e o registro é a cada 5.
const PRINCIPAIS = {
  'população final': j => j.serie.at(-1).pop,
  'energia média (5 a 60 min)': j => media(S(j).map(p => p.vida.energia)),
  'comida guardada por pessoa': j => media(S(j).map(p => p.comida.estoque / p.vida.pop)),
  'comida estragada (% da produção)': j => 100 * soma(S(j).map(p => p.comida.podridao)) / soma(S(j).map(p => p.comida.producao)),
  'furtos e saques': j => soma(S(j).map(p => p.comida.furtos)),
  'tempo livre (% do tempo adulto)': j => tempo(j, 'parado', 'rest'),
  'obras prontas': j => S(j).at(-1).obras.prontas,
  'mortes por frio': j => mortes(j, /frio|geada|hipoterm/),
  'técnicas perdidas': j => Object.values(j.extra.fim.tecnicas).filter(t => t.perdida != null).length
};
const pares = () => PB.map((lin, i) => { const n = 'F' + String(i + 1).padStart(2, '0'); return { lin, a: ler(n + 'a'), b: ler(n + 'b') } }).filter(p => p.a && p.b);
const dif = (P, f, k) => P.map(p => (p.lin[k] ? 1 : -1) * (f(p.a) - f(p.b))).filter(Number.isFinite);
function teste(d) { // troca de sinais exata e reamostragem com semente fixa
  const m = media(d), n = d.length; let c = 0; for (let b = 0; b < 1 << n; b++) { let v = 0; for (let i = 0; i < n; i++) v += b >> i & 1 ? d[i] : -d[i]; if (Math.abs(v / n) >= Math.abs(m) - 1e-9) c++ }
  let x = 12345; const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648, B = []; for (let i = 0; i < 4000; i++) { let v = 0; for (let q = 0; q < n; q++) v += d[Math.floor(rnd() * n)]; B.push(v / n) } B.sort((p, q) => p - q);
  return { m, lo: B[100], hi: B[3899], p: c / (1 << n), dp: Math.sqrt(soma(d.map(v => (v - m) ** 2)) / (n - 1)) };
}
const out = o => { if (saida) fs.writeFileSync(saida, JSON.stringify(o, null, 1)) };
if (modo === 'validade') for (const x of L) { const j = ler(x.id); console.log(x.id.padEnd(26), j ? [j.minutos + '/' + x.min, j.motivo, 'pop ' + j.serie.at(-1).pop, 'erro ' + j.errMax.toExponential(1), j.ficha.commit.slice(0, 7), j.minutos >= x.min && j.errMax <= 1e-8 && !S(j).some(p => p.vida.energia == null || p.comida.estoque == null) ? 'válida' : 'INVÁLIDA'].join('  ') : 'FALTA') }
if (modo === 'efeitos') {
  const P = pares(), R = {}; console.log(P.length + ' mundos\n');
  for (const m in PRINCIPAIS) { const f = PRINCIPAIS[m], T = nomes.map((n, k) => ({ n, ...teste(dif(P, f, k)) })), base = media(P.flatMap(p => [f(p.a), f(p.b)]));
    let ac = 0; [...T].sort((a, b) => a.p - b.p).forEach((t, i) => { ac = Math.max(ac, Math.min(1, t.p * (nomes.length - i))); t.holm = ac });
    const det = 2.8 * media(T.map(t => t.dp)) / Math.sqrt(P.length); R[m] = { base: r(base), detectavel: r(det), fatores: T.map(t => ({ fator: t.n, efeito: r(t.m), lo: r(t.lo), hi: r(t.hi), p: r(t.p, 3), holm: r(t.holm, 3) })) };
    console.log('## ' + m + ' · média ' + r(base) + ' · menor efeito que daria para ver ~' + r(det)); for (const t of [...T].sort((a, b) => a.p - b.p).slice(0, 4)) console.log('  ' + t.n.padEnd(14), String(r(t.m)).padStart(8), '[' + r(t.lo) + '; ' + r(t.hi) + ']', 'p=' + r(t.p, 3), 'Holm=' + r(t.holm, 3)) }
  out(R);
}
if (modo === 'fatores') {
  const P = pares(), J = P.flatMap(p => [p.a, p.b]), V = {}, por = (c, i, v) => { (V[c] ??= Array(J.length).fill(0))[i] = v };
  J.forEach((j, i) => { for (const k in j.tot) por('tot.' + k, i, j.tot[k]); for (const k in j.somas) por('acc.' + k, i, j.somas[k]); for (const k in j.marcos) por('marco.' + k, i, 1); const t = {}; for (const q of S(j)) for (const k in q.tempo) t[k] = (t[k] || 0) + q.tempo[k]; const tt = soma(Object.values(t)); for (const k in t) por('tempo%.' + k, i, 100 * t[k] / tt) });
  // Só entram contadores vistos em 4 partidas ou mais. A soma das 4.096 trocas de sinal é montada por duplicação.
  const chaves = Object.keys(V).filter(c => V[c].filter(x => x > 0).length >= 4), exato = d => { let L = [0]; for (const x of d) { const q = new Array(L.length * 2); for (let i = 0; i < L.length; i++) { q[2 * i] = L[i] + x; q[2 * i + 1] = L[i] - x } L = q } const m = Math.abs(soma(d)) - 1e-9; return L.filter(x => Math.abs(x) >= m).length / L.length };
  const R = {}; nomes.forEach((n, k) => { const T = []; for (const c of chaves) { const lig = P.map((p, i) => V[c][2 * i + (p.lin[k] ? 0 : 1)]), des = P.map((p, i) => V[c][2 * i + (p.lin[k] ? 1 : 0)]), p = exato(lig.map((x, i) => x - des[i])); if (p <= .02) T.push({ c, ligado: r(media(lig)), desligado: r(media(des)), p: r(p, 4) }) }
    T.sort((a, b) => a.p - b.p); R[n] = T; console.log('## ' + n + ' (' + T.length + ' de ' + chaves.length + ' com p ≤ 0,02; ao acaso se esperam ~' + Math.round(chaves.length * .02) + ')'); for (const t of T.slice(0, 24)) console.log('  ' + t.c.padEnd(30), 'ligado ' + t.ligado, '· desligado ' + t.desligado, '· p=' + t.p) }); out(R);
}
if (modo === 'insumos') {
  const O = {}, Pr = {}, F = L.filter(x => x.bloco !== 'V').map(x => ler(x.id)).filter(Boolean);
  for (const j of F) { for (const k in j.extra.fim.insumos) { const q = j.extra.fim.insumos[k], o = O[k] ??= { vezes: 0, min: 0, gasto: {}, feito: {} }; o.vezes += q.vezes; o.min += q.min; for (const c of ['gasto', 'feito']) for (const b in q[c]) o[c][b] = (o[c][b] || 0) + q[c][b] } for (const b in j.extra.fim.precos) { const p = Pr[b] ??= { n: 0, s: 0 }, q = j.extra.fim.precos[b]; p.n += q.n; p.s += q.n * q.media } }
  const X = {}, Z = {}, T = {}; for (const o of Object.values(O)) { const tot = soma(Object.values(o.feito)); for (const b in o.feito) { const w = o.feito[b] / tot; X[b] = (X[b] || 0) + o.feito[b]; T[b] = (T[b] || 0) + o.min * w; for (const i in o.gasto) (Z[i] ??= {})[b] = (Z[i][b] || 0) + o.gasto[i] * w } }
  const B = [...new Set([...Object.keys(X), ...Object.keys(Z)])], n = B.length, A = B.map(i => B.map(k => X[k] ? (Z[i]?.[k] || 0) / X[k] : 0)), l = B.map(b => X[b] ? T[b] / X[b] : 0);
  let v = B.map(() => 1), rho = 0; for (let t = 0; t < 500; t++) { const w = A.map(a => soma(a.map((x, k) => x * v[k])) + 1e-12); rho = Math.max(...w); v = w.map(x => x / rho) }
  let lam = [...l]; for (let t = 0; t < 500; t++) lam = B.map((_, k) => l[k] + soma(B.map((_, i) => A[i][k] * lam[i])));
  const T2 = B.map((b, k) => ({ bem: b, feito: r(X[b] || 0), trabalhoDireto: r(l[k], 3), trabalhoTotal: r(lam[k], 3), preco: Pr[b] ? r(Pr[b].s / Pr[b].n) : null, trocas: Pr[b]?.n || 0 }));
  console.log('operações', Object.keys(O).length, '· bens', n, '· raio espectral', rho.toFixed(4)); console.table(T2.filter(t => t.feito || t.trocas)); console.log('operações:', JSON.stringify(O)); out({ rho, bens: B, A, l, lam, tabela: T2, operacoes: O, precos: Pr });
}
