/* Ensaio das regras em volta do pote (docs/planos/SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md, seções 7 a 11, 15 e 16).
   Modelos de brinquedo, com números ilustrativos: NÃO são do motor e não dizem como o jogo vai ficar.
   Servem para duas coisas: conferir as contas que não podem falhar (nada nasce do nada, saldos fecham) e mostrar que a regra
   muda o resultado com as mesmas pessoas e os mesmos bens.
   Uso (da raiz): node ensaios/scripts/ensaio-regras-do-pote.cjs            confere e sai com erro se algo falhar
                  node ensaios/scripts/ensaio-regras-do-pote.cjs --tabelas  imprime as tabelas da especificação */
'use strict';
const { min, max, abs, round } = Math, EPS = 1e-9;
let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, zera = n => { seed = n };
const nrm = () => { let v = 0; for (let i = 0; i < 12; i++) v += rnd(); return v - 6 };
const sum = a => a.reduce((v, x) => v + x, 0), f1 = x => String(round(x * 10) / 10).replace('.', ','), pct = x => round(x * 100) + '%';
const fail = [], ok = (c, m) => { if (!c) fail.push(m) }, T = [];
const tabela = (nome, cab, linhas) => T.push('#### ' + nome, '', '| ' + cab.join(' | ') + ' |', '|' + '---|'.repeat(cab.length), ...linhas.map(l => '| ' + l.join(' | ') + ' |'), '');

/* 1. SAIR. Vinte pessoas produzem de 0,6 a 1,6 (média 1,1). Uma parte do que se faz é repartida por igual, o resto fica com quem fez.
   Forno, canal e celeiro comuns rendem "obra" a cada um que está dentro. Quem sai produz sozinho e perde 0,1 na mudança.
   Sai quem ganha mais fora; a conta se refaz até ninguém mais querer sair. */
function sair(igual, obra, leva) {
  let P = Array.from({ length: 20 }, (_, i) => .6 + i / 19);
  for (let k = 0; k < 40; k++) {
    const m = sum(P) / max(1, P.length), fica = P.filter(p => igual * m + (1 - igual) * p + obra >= p - .1 + (leva ? obra : 0) - EPS);
    if (fica.length === P.length || !fica.length) { P = fica; break } P = fica;
  }
  return { n: P.length, m: P.length ? sum(P) / P.length : 0 };
}
tabela('Sair', ['Reparte por igual', 'O que a obra comum rende a cada um', 'Quem sai leva', 'Ficam (de 20)', 'O que faz, em média, quem ficou'],
  [[1, 0, 0], [1, .3, 0], [1, .6, 0], [1, .6, 1], [.5, 0, 0], [.5, .3, 0], [.5, .3, 1]].map(([i, o, l]) => { const x = sair(i, o, l); return [i === 1 ? 'tudo' : 'metade', f1(o), l ? 'a sua parte da obra' : 'nada', x.n, x.n ? f1(x.m) : '·'] }));
ok(sair(1, .6, 0).n >= sair(1, .3, 0).n && sair(1, .3, 0).n >= sair(1, 0, 0).n, 'obra comum deveria segurar gente');
ok(sair(.5, 0, 0).n >= sair(1, 0, 0).n, 'repartir menos deveria segurar quem faz mais');
ok(sair(1, .6, 1).n <= sair(1, .6, 0).n, 'poder levar a parte não pode segurar mais');

/* 2. DECIDIR. Uma proposta traz a cada um um ganho ou perda sorteado; em metade dos casos ela é boa para o conjunto.
   Tempo: quem fala é ouvido por todos os presentes (1 por falante e por ouvinte). O delegado conhece seis pessoas; o chefe, só a si. */
const JEITOS = {
  'todos de acordo': { t: n => 2 * n * n, v: g => g.every(x => x > -.3) },
  'ninguém com objeção grave': { t: n => n * n, v: g => g.every(x => x > -1.6) },
  'maioria': { t: n => 5 * n + n, v: g => g.filter(x => x > 0).length * 2 > g.length },
  'cinco sorteados': { t: () => 25, v: g => sum(g.slice(0, 5)) > 0 },
  'delegado': { t: () => 6, v: g => sum(g.slice(0, 6)) + nrm() * .8 > 0 },
  'um só': { t: () => 0, v: g => g[0] > 0 }
};
function decidir(nome, n, vezes = 4000) {
  zera(97 + n); const J = JEITOS[nome]; let boa = 0, boaSim = 0, ma = 0, maSim = 0, feridos = 0, sim = 0;
  for (let k = 0; k < vezes; k++) {
    const rumo = rnd() < .5 ? .35 : -.35, g = Array.from({ length: n }, () => rumo + nrm() * .8), bom = sum(g) > 0, passa = J.v(g);
    if (bom) { boa++; if (passa) boaSim++ } else { ma++; if (passa) maSim++ } if (passa) { sim++; feridos += g.filter(x => x < -1).length / n }
  }
  return { boa: boaSim / boa, ma: maSim / ma, feridos: sim ? feridos / sim : 0, tempo: J.t(n) };
}
const D = {}; for (const j in JEITOS) D[j] = [6, 30].map(n => decidir(j, n));
tabela('Decidir', ['Como decide', 'Boas que passam: 6 pessoas', '30 pessoas', 'Ruins que passam: 6 pessoas', '30 pessoas', 'Tempo gasto: 6 pessoas', '30 pessoas'],
  Object.keys(JEITOS).map(j => [j, pct(D[j][0].boa), pct(D[j][1].boa), pct(D[j][0].ma), pct(D[j][1].ma), D[j][0].tempo, D[j][1].tempo]));
ok(D['todos de acordo'][1].boa < D['todos de acordo'][0].boa, 'o acordo de todos deveria travar mais no grupo grande');
ok(D['maioria'][1].boa > D['um só'][1].boa, 'a maioria deveria acertar mais que um só');

/* 3. COBRAR. Trinta pessoas. A maioria cumpre enquanto vir bastante gente cumprindo, cada uma com o seu limite. Algumas só cumprem se a pena esperada
   passar do ganho. De vez em quando alguém está em aperto e falha sem querer. Pena pesada em quem falhou por aperto ofende: sobe o limite dela.
   Como o resultado depende muito desses números, sorteio 400 povos diferentes e comparo as penas nos mesmos povos. */
const PENAS = { 'nenhuma': () => 0, 'leve sempre': () => .5, 'pesada já na primeira': () => 6, 'em degraus': n => [0, .5, 1.5, 4, 8][min(4, n)] };
function povo(k) { zera(1000 + 37 * k); return { sabidos: 1 + Math.floor(rnd() * 5), base: .1 + rnd() * .4, larg: .2 + rnd() * .4, aperto: .02 + rnd() * .13, ofende: rnd() * .4, ganho: .2 + rnd() * .8 } }
function cobrar(pena, w, confere, k, vezes = 50) {
  zera(7000 + k); const N = 30, P = Array.from({ length: N }, (_, i) => ({ lim: i < N - w.sabidos ? w.base + w.larg * i / N : null, faltas: 0 })); let visto = .9, fim = 0;
  for (let t = 0; t < vezes; t++) {
    const C = P.map(p => { const aperto = rnd() < w.aperto; return { p, aperto, cumpre: !aperto && (p.lim == null ? confere / N * pena(p.faltas) > w.ganho : visto >= p.lim) } }), L = C.map((_, i) => i);
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[L[i], L[j]] = [L[j], L[i]] }
    for (const i of L.slice(0, confere)) if (!C[i].cumpre) { const p = C[i].p; if (C[i].aperto && p.lim != null && pena(p.faltas) > 2) p.lim += w.ofende; p.faltas++ }
    const r = C.filter(x => x.cumpre).length / N; visto = .7 * visto + .3 * r; if (t >= vezes - 10) fim += r / 10;
  }
  return fim;
}
const Q = {}; for (const [k, p] of Object.entries(PENAS)) Q[k] = [6, 15].map(c => { const v = Array.from({ length: 400 }, (_, i) => cobrar(p, povo(i), c, i)); return { v, m: sum(v) / v.length, ruiu: v.filter(x => x < .3).length / v.length } });
tabela('Cobrar', ['Pena', 'Cumprem, na média: conferindo 6 de 30', 'Povos em que quase ninguém cumpre mais', 'Conferindo 15 de 30', 'Povos em que quase ninguém cumpre mais'], Object.keys(Q).map(k => [k, pct(Q[k][0].m), pct(Q[k][0].ruiu), pct(Q[k][1].m), pct(Q[k][1].ruiu)]));
ok(Q['em degraus'][1].m >= Q['nenhuma'][1].m - .02, 'degraus não deveriam piorar');

/* 4. CORRIDA. O pote deve 160 a 40 pessoas (4 cada), tem 100 na mão e 60 emprestados, que voltam como 66 se ninguém os chamar antes; chamados
   às pressas, voltam 30. Dez pessoas precisam mesmo do seu hoje; as outras vêm por medo. */
function corrida(jeito) {
  const n = 40, quer = 4, precisa = 10; let mao = 100, fora = 60, dado = Array(n).fill(0), entrou = 0, custo = 0; const ordem = Array.from({ length: n }, (_, i) => (i * 17) % n); // quem precisa: 0..9
  if (jeito === 'fila') { mao += 30; entrou += 30; fora = 0; for (const i of ordem) { const x = min(quer, mao); dado[i] = x; mao -= x } }
  if (jeito === 'parte igual') { const x = mao / n; dado = dado.map(() => x); mao = 0 }
  if (jeito === 'fechar') { /* ninguém recebe hoje */ }
  if (jeito === 'primeiro quem precisa') { for (let i = 0; i < precisa; i++) { dado[i] = quer; mao -= quer } }
  if (jeito === 'socorro de fora') { mao += 60; entrou += 60; for (let i = 0; i < n; i++) { dado[i] = quer; mao -= quer } custo = 63 }
  const hoje = dado.slice(); if (fora) { mao += 66; entrou += 66; fora = 0 } mao -= custo;
  const deve = dado.map(x => quer - x), paga = min(1, max(0, mao) / max(EPS, sum(deve))); dado = dado.map((x, i) => x + deve[i] * paga); mao -= sum(deve) * paga;
  ok(abs(100 + entrou - custo - sum(dado) - mao) < 1e-6, 'corrida ' + jeito + ': a conta não fecha');
  return { faltou: sum(hoje.slice(0, precisa).map(x => quer - x)), total: sum(dado), perdeu: dado.filter(x => x < quer - 1e-6).length, vivo: jeito !== 'fila' };
}
const CJ = ['fila', 'parte igual', 'fechar', 'primeiro quem precisa', 'socorro de fora'];
tabela('Corrida', ['O que o fundo faz', 'Faltou hoje a quem precisava (de 40)', 'Pago no fim (de 160)', 'Gente que perdeu algo', 'O fundo segue'], CJ.map(j => { const x = corrida(j); return [j, f1(x.faltou), f1(x.total), x.perdeu, x.vivo ? 'sim' : 'não'] }));

/* 5. ACERTO. Fundos que se devem. Três jeitos: levar cada dívida, acertar de dois em dois, acertar todos num lugar. O saldo final é o mesmo. */
function acerto(n) {
  zera(300 + n); const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : round(rnd() * 10))), S = V.map((l, i) => sum(l) - sum(V.map(r => r[i]))); // S>0: deve
  let bruto = 0, vb = 0, par = 0, vp = 0; const sp = Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (V[i][j]) { bruto += V[i][j]; vb++ }
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const d = V[i][j] - V[j][i]; if (d) { par += abs(d); vp++; sp[i] += d; sp[j] -= d } }
  ok(abs(sum(S)) < EPS && sp.every((x, i) => abs(x - S[i]) < EPS), 'acerto: saldos diferentes');
  return { bruto, vb, par, vp, centro: sum(S.filter(x => x > 0)), vc: S.filter(x => x).length };
}
tabela('Acerto', ['Fundos', 'Levar cada dívida: bens · viagens', 'De dois em dois', 'Todos num lugar'], [3, 6, 12].map(n => { const x = acerto(n); ok(x.centro <= x.par && x.par <= x.bruto, 'acerto não encurtou'); return [n, x.bruto + ' · ' + x.vb, x.par + ' · ' + x.vp, x.centro + ' · ' + x.vc] }));

/* 6. FEDERAÇÃO. Quatro fundos de 10 pessoas, que comem 10 por safra. A colheita média é 12; um fundo tem terra pobre (9). Seca de um lugar só, ou de todos.
   Sobe: nada, um quinto do que passar do consumo, ou tudo o que passar. O centro socorre quem faltou, na proporção da falta. */
function federacao(sobe, geral, safras = 200) {
  zera(71); const R = [0, 0, 0, 0], media = [12.5, 12.5, 12.5, 9]; let C = 0, fome = 0, fomePobre = 0, entrou = 0, comeu = 0, deu = [0, 0, 0, 0], perdeu = 0;
  for (let t = 0; t < safras; t++) {
    const mal = rnd() < .25, onde = Math.floor(rnd() * 4), falta = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const h = media[i] * (mal && (geral || i === onde) ? .45 : 1); entrou += h; R[i] += h; const c = min(10, R[i]); R[i] -= c; comeu += c; falta[i] = 10 - c;
      const up = max(0, R[i]) * sobe; R[i] -= up; C += up; deu[i] += up;
    }
    const F = sum(falta), g = min(C, F); for (let i = 0; i < 4 && F > 0; i++) { const x = g * falta[i] / F; falta[i] -= x; comeu += x; deu[i] -= x } C -= g; fome += sum(falta); fomePobre += falta[3];
    for (let i = 0; i < 4; i++) { const p = max(0, R[i] - 6); R[i] -= p; perdeu += p } const p = max(0, C - 24); C -= p; perdeu += p; // o que passa do celeiro estraga
  }
  ok(abs(entrou - comeu - perdeu - sum(R) - C) < 1e-6, 'federação: a conta não fecha');
  return { fome: fome / safras, pobre: fomePobre / safras, rico: sum(deu.slice(0, 3)) / 3 / safras };
}
tabela('Federação', ['O que sobe', 'Seca num lugar só: falta por safra', 'Seca em todos', 'Falta no fundo pobre (seca num lugar)', 'O que cada fundo rico dá a mais do que recebe, por safra'],
  [['nada', 0], ['um quinto da sobra', .2], ['toda a sobra', 1]].map(([n, s]) => { const a = federacao(s, false), b = federacao(s, true); return [n, f1(a.fome), f1(b.fome), f1(a.pobre), f1(a.rico)] }));
ok(federacao(1, false).fome < federacao(0, false).fome, 'juntar deveria ajudar na seca de um lugar');

/* 7. CORRIGIR. Doze pessoas pediam 1 cada; a seca baixa o que há de 12 para 7. Metade precisa de 0,5 no mínimo e tem saldo pequeno (0,6); a outra metade tem saldo 1,4.
   Mede: vezes em que alguém saiu de mãos vazias por engano, quanto tempo levou, e quem ficou abaixo do mínimo no fim. */
function corrigir(jeito) {
  const n = 12, S = 7, saldo = i => i < 6 ? .6 : 1.4, minimo = i => i < 6 ? .5 : 0; let pede = Array(n).fill(1), vazio = 0, passo = 0, p = 1, conversa = 0, a = [];
  for (let t = 1; t <= 30; t++) {
    if (jeito === 'ordem' && t > 3) pede = pede.map((_, i) => max(minimo(i), S / n)).map((x, _, v) => x * S / sum(v)); // a notícia leva três vezes para chegar
    if (jeito === 'propostas') { let r = 0; while (sum(pede) > S + .02 && r < 60) { const e = S / sum(pede); pede = pede.map((x, i) => max(minimo(i), x * (1 - .5 * (1 - e)))); r++ } conversa += r * n }
    if (jeito === 'valor que muda') pede = pede.map((_, i) => min(1, saldo(i) / p));
    if (jeito === 'olhar o pote' && t > 1) pede = pede.map((x, i) => i % 3 ? max(minimo(i), x * .9) : x); // dois em cada três moram perto e se seguram
    let left = S; a = pede.map(x => { const y = min(left, x); left -= y; return y }).slice(); const pego = sum(a); ok(pego <= S + 1e-6, 'corrigir ' + jeito + ': saiu mais do que havia');
    const v = a.filter((x, i) => x < pede[i] - .05).length; vazio += v; if (jeito === 'valor que muda') p = max(.2, p * (1 + .6 * (sum(pede) - S) / S)); if (!v && !passo) passo = t; if (v) passo = 0;
  }
  return { vazio, passo, conversa, abaixo: a.filter((x, i) => x < minimo(i) - .02).length };
}
tabela('Corrigir', ['Como corrige', 'Viagens perdidas até acertar', 'Acertou na vez', 'Falas gastas', 'Abaixo do mínimo no fim'],
  ['costume', 'olhar o pote', 'ordem', 'propostas', 'valor que muda'].map(j => { const x = corrigir(j); return [j, x.vazio, x.passo || 'não acertou', x.conversa, x.abaixo] }));

if (process.argv.includes('--tabelas')) console.log(T.join('\n'));
if (fail.length) { console.error('FALHAS (' + fail.length + '):\n  ' + fail.slice(0, 20).join('\n  ')); process.exit(1) }
console.error('sete modelos de brinquedo: contas fecham');
