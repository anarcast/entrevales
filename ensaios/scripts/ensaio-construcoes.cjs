/* Ensaio das construções com função escolhida (docs/planos/SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md, Parte II).
   Modelos de brinquedo, com números ilustrativos: NÃO são do motor e não dizem como o jogo vai ficar.
   Servem para três coisas: conferir que o ganho sai do que há no lugar, e nunca do nome dado a ele; achar onde o tamanho para de ajudar;
   e mostrar que o erro de quem aprimora é possível e custa.
   Uso (da raiz): node ensaios/scripts/ensaio-construcoes.cjs            confere e sai com erro se algo falhar
                  node ensaios/scripts/ensaio-construcoes.cjs --tabelas  imprime as tabelas da especificação */
'use strict';
const { min, max, abs, round, sqrt, ceil, exp, floor } = Math, EPS = 1e-9;
let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, zera = n => { seed = n };
const sum = a => a.reduce((v, x) => v + x, 0), med = a => sum(a) / max(1, a.length), clamp = (x, l = 0, h = 1) => min(h, max(l, x));
const vg = (x, d = 1) => String(round(x * 10 ** d) / 10 ** d).replace('.', ','), pct = x => round(x * 100) + '%';
const fail = [], ok = (c, m) => { if (!c) fail.push(m) }, T = [];
const tabela = (nome, cab, linhas) => T.push('#### ' + nome, '', '| ' + cab.join(' | ') + ' |', '|' + '---|'.repeat(cab.length), ...linhas.map(l => '| ' + l.join(' | ') + ' |'), '');

/* O VOCABULÁRIO. Cada ato é uma fila de passos. Um passo leva horas, e certas funções do lugar encurtam essas horas (peso = fração poupada quando a função
   está inteira). Alguns passos gastam coisas: se não estão na estante, alguém vai buscar. Nenhum passo pergunta como o lugar se chama. */
const BUSCA = 2; // horas para sair, achar e trazer o que falta
const ATOS = {
  tratar: { nome: 'tratar doente', passos: [
    { h: .5, f: { 'conduzir água': .3, deitar: .3 } },
    { h: 1, f: { 'segurar fogo': .3, conter: .3, medir: .1 }, item: 'erva' },
    { h: 1, f: { deitar: .3, clarear: .2, separar: .1 } }] },
  cozinhar: { nome: 'cozinhar para muitos', passos: [
    { h: .6, f: { apoiar: .3, esmagar: .2, 'conduzir água': .2 }, item: 'comida' },
    { h: 1.4, f: { 'segurar fogo': .4, conter: .3, ventilar: .1 }, item: 'lenha' }] },
  fabricar: { nome: 'fabricar peça', passos: [
    { h: .5, f: { arrumar: .4, medir: .2 }, item: 'madeira' },
    { h: 1.5, f: { apoiar: .3, prender: .2, clarear: .2 } }] },
  forjar: { nome: 'fundir e forjar', passos: [
    { h: 1, f: { 'segurar fogo': .4, ventilar: .3 }, item: 'carvão' },
    { h: 1, f: { ancorar: .4, prender: .1, 'conduzir água': .1 }, item: 'barra' }] },
  anotar: { nome: 'receber notícia e anotar', passos: [
    { h: .4, f: { reunir: .3, clarear: .1 } },
    { h: .8, f: { apoiar: .3, arrumar: .3, clarear: .1 }, item: 'argila' }] },
  vender: { nome: 'vender e trocar', passos: [
    { h: .8, f: { expor: .5, reunir: .2 }, item: 'mercadoria' },
    { h: .5, f: { medir: .5, apoiar: .2 } }] },
  ensinar: { nome: 'ensinar', passos: [
    { h: 1.5, f: { reunir: .3, clarear: .2, apoiar: .2 } }] },
  guardar: { nome: 'guardar comida', passos: [
    { h: .5, f: { arrumar: .4, elevar: .2, vedar: .2, medir: .1 } }] },
  dormir: { nome: 'dormir', passos: [
    { h: 3, f: { deitar: .2, vedar: .2, separar: .1, 'segurar fogo': .1 } }] }
};
const APOIO = { roça: { nome: 'apoiar a roça', passos: [{ h: 1, f: { arrumar: .3, vedar: .3, cobrir: .2, medir: .1 }, item: 'semente' }] } };
const TODOS = { ...ATOS, ...APOIO };
// Tempo de um ato num lugar que oferece certas funções (0 a 1) e tem certas coisas na estante.
function tempo(ato, tem = {}, estante = {}) {
  let t = 0; for (const p of TODOS[ato].passos) { t += p.h * (1 - sum(Object.entries(p.f).map(([k, w]) => w * (tem[k] || 0)))); if (p.item && !estante[p.item]) t += BUSCA } return t;
}
const pede = ato => [...new Set(TODOS[ato].passos.flatMap(p => Object.keys(p.f)))];
const cheia = ato => Object.fromEntries(TODOS[ato].passos.filter(p => p.item).map(p => [p.item, 1]));
const com = fs => Object.fromEntries(fs.map(f => [f, 1]));
for (const a in TODOS) for (const p of TODOS[a].passos) ok(sum(Object.values(p.f)) <= .9 + EPS, a + ': um passo não pode sumir');

/* 1. DE ONDE VEM O GANHO. A mesma sala, com o nome "casa de saúde", em situações diferentes. Três pessoas tratam. Juntas, uma pode seguir de um doente
   a outro sem trocar de tarefa: trocar de passo custa ,2 h. Ir à casa do doente custa ,6 h; na sala, quem anda é o doente. */
const TROCA = .2;
function sala({ visita = false, f = [], est = false, juntos = false }) {
  const P = TODOS.tratar.passos, t = tempo('tratar', com(f), est ? cheia('tratar') : {});
  return t + (visita ? .6 : 0) + (juntos ? TROCA * .3 : TROCA * P.length);
}
const saude = pede('tratar'), loja = pede('vender');
const casos = [['ir à casa de cada doente', { visita: true }], ['só o nome na porta', {}], ['nome e três pessoas que tratam', { juntos: true }], ['nome e aparelhos, estante vazia', { f: saude }],
  ['nome e ervas na estante', { est: true }], ['ervas e aparelhos de comércio', { est: true, f: loja }], ['ervas e aparelhos de saúde', { est: true, f: saude }],
  ['ervas, aparelhos de saúde e três pessoas', { est: true, f: saude, juntos: true }]];
const R1 = casos.map(([n, c]) => [n, sala(c)]);
tabela('De onde vem o ganho', ['A sala tem', 'Horas por doente', 'Doentes por dia de 8 h, com três pessoas'], R1.map(([n, t]) => [n, vg(t, 2), vg(24 / t)]));
ok(abs(sala({}) - (tempo('tratar') + TROCA * 3)) < EPS, 'o nome não pode dar ganho próprio');
ok(sala({ f: saude }) < sala({}), 'sem estoque o aparelho ainda ajuda um pouco');
ok(sala({ est: true, f: loja }) > sala({ est: true, f: saude }), 'aparelho de comércio não pode servir tanto quanto o de saúde');
ok(sala({ est: true, f: loja }) <= sala({ est: true }), 'aparelho errado não atrapalha por si');

/* 2. APARELHO QUE SERVE A OUTRO FIM. Uma sala equipada para o ato da linha é usada para o ato da coluna, com a estante certa. Que fração do ganho possível ela dá? */
const nomes = Object.keys(TODOS);
const ganho = (de, para) => { const e = cheia(para), z = tempo(para, {}, e), c = tempo(para, com(pede(para)), e); return (z - tempo(para, com(pede(de)), e)) / (z - c) };
tabela('Aparelho que serve a outro fim', ['Equipada para ↓ usada para →', ...nomes.map(n => TODOS[n].nome)], nomes.map(a => ['**' + TODOS[a].nome + '**', ...nomes.map(b => a === b ? '·' : pct(ganho(a, b)))]));
for (const a of nomes) { ok(abs(ganho(a, a) - 1) < EPS, a + ' deveria servir a si'); for (const b of nomes) ok(ganho(a, b) >= -EPS && ganho(a, b) <= 1 + EPS, a + '→' + b) }

/* 3. ALTURA. Um telhado e um terreno servem a todos os andares. A base tem de aguentar o peso de cima; a escada toma tempo de quem sobe. */
function altura(n) { const teto = 6, chao = 4, parede = 5, base = 3 * n ** 1.6, escada = 1.2 * (n - 1); return { mat: (teto + base + parede * n + escada) / n, chao: chao / n, sobe: .05 * (n - 1) / 2 } }
tabela('Altura', ['Andares', 'Material por cômodo', 'Chão ocupado por cômodo', 'Subida média, em horas'], [1, 2, 3, 4, 6, 8].map(n => { const x = altura(n); return [n, vg(x.mat), vg(x.chao), vg(x.sobe, 2)] }));
const hb = [1, 2, 3, 4, 5, 6, 7, 8].reduce((b, n) => altura(n).mat < altura(b).mat ? n : b, 1); ok(hb > 1 && hb < 8, 'a altura mais barata deveria ficar no meio: ' + hb);

/* 4. TAMANHO. Um serviço em um só lugar com k cômodos ou espalhado em k casas de um cômodo. Juntar poupa aparelho (um serve a até 4 cômodos), sobra de estante
   (a folga cresce com a raiz) e troca de tarefa. Juntar custa caminhada de quem vem de longe, recado entre quem trabalha e contágio. Gente = quantas pessoas moram por área. */
function custo(k, casas, dens) {
  const por = k / casas, atos = k * 6, raio = sqrt(k * 6 / dens / casas); // cada cômodo atende 6 por dia
  const aparelho = casas * ceil(por / 4) * 6, folga = casas * 2.5 * sqrt(por), troca = atos * TROCA * 3 / min(3, por), anda = atos * .35 * raio, recado = casas * .12 * por * (por - 1), contagio = casas * .1 * por ** 1.7;
  return { total: (aparelho + folga + troca + anda + recado + contagio) / atos, aparelho: aparelho / atos, anda: anda / atos, recado: recado / atos };
}
const TAM = [1, 2, 4, 8, 12, 24];
tabela('Tamanho', ['Cômodos com o mesmo fim no mesmo prédio', 'Povoado apertado', 'Povoado comum', 'Casas espalhadas'], TAM.map(p => [p, ...[24, 6, 1.2].map(d => vg(custo(24, 24 / p, d).total, 2))]));
const melhor = d => TAM.reduce((b, p) => custo(24, 24 / p, d).total < custo(24, 24 / b, d).total ? p : b, 1);
ok(melhor(24) > 1 && melhor(24) < 24, 'o tamanho bom deveria ficar no meio'); ok(melhor(1.2) <= melhor(24), 'gente espalhada pede lugar menor'); T.push('Menor custo por atendimento: ' + [24, 6, 1.2].map(melhor).join(', ') + ' cômodos.', '');

/* 5. ESTANTE. Sessenta dias, procura sorteada, entrega a cada 6 dias. O que se guarda estraga 2% ao dia. Conta de fecho: entrou = usado + estragado + resta. */
function estante(cap, vol = 4, dias = 60, ent = 6) {
  let e = 0, ent0 = 0, usa = 0, perde = 0, falta = 0, ped = 0;
  for (let d = 0; d < dias; d++) {
    if (d % ent === 0) { const x = max(0, cap - e); e += x; ent0 += x }
    let q = 0; for (let i = 0; i < vol * 2; i++) if (rnd() < .5) q++;
    ped += q; const u = min(q, e); e -= u; usa += u; falta += q - u; const r = e * .02; e -= r; perde += r;
  }
  ok(abs(ent0 - usa - perde - e) < 1e-8, 'a estante não fecha'); return { at: usa / ped, perde: perde / max(EPS, ent0), falta: falta / ped };
}
const mediaE = (cap, vol) => { zera(77); const L = Array.from({ length: 200 }, () => estante(cap, vol)); return { at: med(L.map(x => x.at)), perde: med(L.map(x => x.perde)) } };
const tCom = sala({ est: true, f: saude }), tSem = sala({ f: saude });
tabela('Estante', ['Cabe na estante (procura média entre entregas: 24)', 'Pedidos atendidos com o que havia', 'Estragou', 'Horas por doente, em média'],
  [0, 8, 16, 24, 32, 48, 72].map(c => { const x = c ? mediaE(c, 4) : { at: 0, perde: 0 }; return [c, pct(x.at), pct(x.perde), vg(x.at * tCom + (1 - x.at) * tSem, 2)] }));
ok(mediaE(48, 4).at > mediaE(24, 4).at && mediaE(72, 4).perde > mediaE(24, 4).perde, 'mais estante atende mais e estraga mais');
const junta = mediaE(112, 16).at, sep = mediaE(28, 4).at; ok(junta > sep, 'uma estante para quatro salas deveria faltar menos'); T.push('Quatro salas, 28 cada: ' + pct(sep) + ' atendidos. Uma estante de 112 para as quatro: ' + pct(junta) + '.', '');

/* 6. LONGE DA ROÇA. Uma casa de apoio guarda ferramenta, semente e colheita. Sem ela, cada turno na roça leva as idas e voltas até a morada (distância 6). Com ela, até a casa. */
function apoio(d, lotes, equip) {
  const turnos = lotes * 5, horaRoca = 2, vel = .15, casa = 6;
  const sem = turnos * (horaRoca + 2 * casa * vel), comA = turnos * (horaRoca * (equip ? .9 : 1) + 2 * vel * (min(d, casa) * .7 + casa * .3));
  const cuida = 6 + (equip ? 5 : 0); return (sem - comA - cuida) / sem;
}
tabela('Longe da roça', ['Distância da casa até os lotes', '2 lotes, casa simples', '6 lotes, casa simples', '12 lotes, casa simples', '12 lotes, casa equipada'], [0, 1, 2, 4, 6].map(d => [d, ...[[2, 0], [6, 0], [12, 0], [12, 1]].map(([l, e]) => { const x = apoio(d, l, e); return (x < 0 ? '−' : '') + pct(abs(x)) })]));
ok(apoio(0, 6, 1) > apoio(4, 6, 1), 'perto deveria valer mais'); ok(apoio(6, 2, 0) < 0, 'longe e com pouca roça deveria dar prejuízo');

/* 7. QUEM ESCOLHE O APARELHO. Doze funções possíveis, a sala faz um ato, cabem seis aparelhos. Cada um escolhe com o que sabe. Média de 600 salas. */
const FUN = [...new Set(nomes.flatMap(pede))];
const QUEM = {
  'quem trabalha ali': (v) => FUN.map(f => [f, v[f] + (rnd() - .5) * .25]),
  'quem usa o serviço': (v, p) => FUN.map(f => [f, .45 * v[f] + (p.includes(f) ? .1 : 0) + (rnd() - .5) * .4]),
  'encarregado que ouviu contar': (v) => FUN.map(f => [f, v[f] + (rnd() - .5) * .8]),
  'encarregado longe, sem notícia': () => FUN.map(f => [f, rnd()]),
  'quem copia o vizinho de outro ofício': (v, p, o) => FUN.map(f => [f, (o[f] || 0) + (rnd() - .5) * .25]),
  'meta de "seis aparelhos", os mais baratos': (v, p, o, c) => FUN.map(f => [f, -c[f]])
};
function escolhe(quem) {
  const L = [], C = [];
  for (let k = 0; k < 600; k++) {
    zera(500 + 31 * k); rnd(); const ato = nomes[floor(rnd() * nomes.length)], out = nomes[(nomes.indexOf(ato) + 1 + floor(rnd() * (nomes.length - 1))) % nomes.length];
    const val = a => { const e = cheia(a), z = tempo(a, {}, e); return Object.fromEntries(FUN.map(f => [f, (z - tempo(a, { [f]: 1 }, e)) / z * 3])) };
    const c = Object.fromEntries(FUN.map(f => [f, .5 + rnd()])), N = QUEM[quem](val(ato), pede(ato), val(out), c).sort((x, y) => y[1] - x[1]).slice(0, 6).map(x => x[0]);
    const e = cheia(ato), z = tempo(ato, {}, e), b = tempo(ato, com(pede(ato)), e); L.push((z - tempo(ato, com(N), e)) / (z - b)); C.push(sum(N.map(f => c[f])));
  } return { g: med(L), c: med(C), zero: L.filter(x => x < .2).length / L.length };
}
const R7 = Object.keys(QUEM).map(q => [q, escolhe(q)]);
tabela('Quem escolhe o aparelho', ['Quem escolhe', 'Parte do ganho possível', 'Material gasto', 'Salas quase sem ganho'], R7.map(([q, x]) => [q, pct(x.g), vg(x.c), pct(x.zero)]));
ok(R7[0][1].g > R7[2][1].g && R7[2][1].g > R7[3][1].g, 'saber mais deveria acertar mais');

/* 8. INCÔMODOS. O que cada uso solta e o que cada um não suporta. O par é bom se um poupa caminhada ao outro, ruim se um atrapalha o outro. Dezoito cômodos em três prédios;
   dois ocupantes trocam de lugar se nenhum dos dois perde (com acordo) ou, na outra coluna, se a soma melhora, porque quem ganha pode compensar quem perde. Nenhuma zona é dada. */
const SOLTA = { tratar: { contágio: 1 }, cozinhar: { fumaça: .5, cheiro: .3 }, forjar: { fumaça: 1, barulho: 1, faísca: 1 }, vender: { gente: 1, barulho: .3 }, ensinar: { barulho: .3 }, anotar: { gente: .4 }, guardar: {}, dormir: {}, fabricar: { barulho: .5 } };
const SOFRE = { tratar: { fumaça: .7, barulho: .5, gente: .3 }, cozinhar: { contágio: .8 }, forjar: {}, vender: { contágio: .5, fumaça: .4 }, ensinar: { barulho: .7, fumaça: .5, contágio: .6 }, anotar: { barulho: .3, faísca: .6 }, guardar: { faísca: 1, fumaça: .2, contágio: .4 }, dormir: { barulho: .8, fumaça: .7, contágio: 1, gente: .3 }, fabricar: { faísca: .5 } };
const PUXA = { 'tratar|guardar': .3, 'cozinhar|guardar': .7, 'cozinhar|dormir': .6, 'vender|guardar': .6, 'vender|anotar': .6, 'anotar|guardar': .6, 'forjar|fabricar': .8, 'ensinar|fabricar': .3, 'ensinar|dormir': .3, 'fabricar|vender': .5, 'tratar|cozinhar': .3 };
const par = (a, b) => { const l = sum(Object.entries(SOLTA[a]).map(([k, v]) => v * (SOFRE[b][k] || 0))) + sum(Object.entries(SOLTA[b]).map(([k, v]) => v * (SOFRE[a][k] || 0))); return (a === b ? .35 : 0) + (PUXA[a + '|' + b] || PUXA[b + '|' + a] || 0) - (a === b ? 0 : l) };
const USOS = ['dormir', 'dormir', 'dormir', 'dormir', 'cozinhar', 'cozinhar', 'guardar', 'guardar', 'guardar', 'tratar', 'tratar', 'vender', 'vender', 'anotar', 'forjar', 'fabricar', 'fabricar', 'ensinar'];
const TIPOS = Object.keys(ATOS), M = TIPOS.map(a => TIPOS.map(b => par(a, b)));
function arruma(k, paga) {
  zera(900 + 17 * k); rnd(); const L = USOS.map(u => [TIPOS.indexOf(u), rnd()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const v = (i, u, fora) => { let s = 0; const b = floor(i / 6) * 6; for (let j = b; j < b + 6; j++) if (j !== i && j !== fora) s += M[u][L[j]]; return s };
  const tot = () => sum(L.map((u, i) => v(i, u))) / 2, antes = tot();
  for (let n = 0; n < 1500; n++) {
    const i = floor(rnd() * 18), j = floor(rnd() * 18); if (floor(i / 6) === floor(j / 6)) continue;
    const di = v(j, L[i], j) - v(i, L[i]), dj = v(i, L[j], i) - v(j, L[j]), viz = -(v(i, L[i]) + v(j, L[j])) + v(i, L[j]) + v(j, L[i]);
    if (paga ? viz > EPS : di >= -EPS && dj >= -EPS && di + dj > EPS) [L[i], L[j]] = [L[j], L[i]];
  }
  return { L: L.map(x => TIPOS[x]), antes, depois: tot() };
}
const AR = [0, 1].map(p => Array.from({ length: 200 }, (_, k) => arruma(k, p)));
const junto = (a, b, p = 0) => med(AR[p].map(x => { let n = 0, t = 0; for (let i = 0; i < 18; i++) for (let j = i + 1; j < 18; j++) if (x.L[i] === a && x.L[j] === b || x.L[i] === b && x.L[j] === a) { t++; if (floor(i / 6) === floor(j / 6)) n++ } return n / t }));
const PARES = [['forjar', 'fabricar'], ['forjar', 'dormir'], ['tratar', 'dormir'], ['tratar', 'guardar'], ['vender', 'anotar'], ['vender', 'guardar'], ['cozinhar', 'dormir'], ['cozinhar', 'guardar'], ['ensinar', 'dormir'], ['vender', 'dormir']];
tabela('Quem acaba perto de quem', ['Par', 'Troca só com acordo dos dois', 'Quem ganha compensa quem perde'], PARES.map(([a, b]) => [ATOS[a].nome + ' × ' + ATOS[b].nome, pct(junto(a, b, 0)), pct(junto(a, b, 1))]));
ok(junto('forjar', 'dormir') < .29 && junto('forjar', 'fabricar') > .29, 'forja deveria se afastar de quem dorme'); ok(AR[1].every(x => x.depois >= x.antes - EPS), 'a troca não pode piorar a soma');
const formas = AR.map(A => new Set(A.map(x => [0, 1, 2].map(p => x.L.slice(p * 6, p * 6 + 6).sort().join()).sort().join('/'))).size);
T.push('Arranjos diferentes em 200 povoados: ' + formas.join(' com acordo; ') + ' com compensação. Soma do bem-estar: ' + vg(med(AR[0].map(x => x.antes))) + ' ao acaso, ' + AR.map(A => vg(med(A.map(x => x.depois)))).join(' e ') + '.', '');

/* 9. TURNOS E ESPECIALIZAÇÃO. A curva de prática é a do motor (economy.js, sk): rendimento = 1 + ,8·(1 − e^(−prática/7)). Dez pessoas, uma sala que pede um turno por dia, 60 dias.
   Um dia em dez, quem deveria vir não vem; então vai quem souber mais entre os outros. */
const pratica = x => 1 + .8 * (1 - exp(-x / 7));
function turno(quantos) {
  const X = Array(10).fill(0); zera(33); let y = 0, ruim = 9;
  for (let d = 0; d < 60; d++) { let q = d % quantos; if (d % 10 === 9) { const f = q; q = X.map((x, i) => i).filter(i => i !== f).sort((a, b) => X[b] - X[a])[0] } const r = pratica(X[q]); y += r; if (d > 20) ruim = min(ruim, r); X[q] += .3 }
  return { y: y / 60, ruim, sabem: X.filter(x => x >= 2).length };
}
const TU = [1, 2, 3, 5, 10].map(q => [q, turno(q)]);
tabela('Turnos', ['Pessoas no rodízio (de 10)', 'Rendimento médio', 'Pior dia depois do vigésimo', 'Praticaram sete turnos ou mais'], TU.map(([q, x]) => [q, vg(x.y, 2), vg(x.ruim, 2), x.sabem]));
ok(TU[0][1].y > TU[4][1].y, 'fixar deveria render mais na média');

/* 10. CASA DE ADMINISTRAÇÃO. O encarregado precisa de uma notícia por pessoa a cada poucos dias. Sem casa, ele anda atrás. Com estante na casa de tabuletas, metade chega por quem passa ali.
   Com casa própria, quase tudo chega, e alguém está sempre lá; ela custa zelo fixo. Horas por dia e por pessoa do grupo. */
const ADM = { 'andar e perguntar': n => .30 * n, 'estante na casa de tabuletas': n => .4 + .19 * n + .001 * n * n, 'casa própria, uma pessoa': n => 2.2 + .09 * n + .0014 * n * n, 'casa própria, três pessoas': n => 6.2 + .05 * n + .0002 * n * n };
const N10 = [6, 12, 25, 50, 100];
tabela('Administrar', ['Jeito', ...N10.map(n => n + ' pessoas')], Object.keys(ADM).map(j => [j, ...N10.map(n => { const v = ADM[j](n), b = min(...Object.values(ADM).map(g => g(n))); return (v === b ? '**' : '') + vg(v) + (v === b ? '**' : '') })]));
const adm = n => Object.keys(ADM).reduce((b, j) => ADM[j](n) < ADM[b](n) ? j : b); ok(adm(3) === 'andar e perguntar', 'grupo pequeno não precisa de casa: ' + adm(3)); ok(adm(100) === 'casa própria, três pessoas', 'grupo grande: ' + adm(100));
T.push('Vira: ' + (() => { let u = '', o = []; for (let n = 2; n <= 150; n++) { const a = adm(n); if (a !== u) { o.push(a + ' a partir de ' + n); u = a } } return o.join('; ') })() + '.', '');

if (process.argv.includes('--tabelas')) console.log(T.join('\n'));
if (fail.length) { console.error('FALHOU:\n- ' + fail.join('\n- ')); process.exit(1) }
console.log('tudo certo: ' + nomes.length + ' atos, ' + FUN.length + ' funções, contas da estante fecham');
