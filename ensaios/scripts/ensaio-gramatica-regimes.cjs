/* Ensaio da gramática dos regimes de redistribuição (docs/planos/SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md).
   Não usa o motor: testa a linguagem, antes de alguém pô-la no jogo.
   Uso (da raiz): node ensaios/scripts/ensaio-gramatica-regimes.cjs            confere tudo e sai com erro se algo falhar
                  node ensaios/scripts/ensaio-gramatica-regimes.cjs --tabelas  imprime em Markdown as tabelas da especificação
   O que confere:
     1. cada regime do catálogo se escreve na gramática, volta ao mesmo texto e obedece às regras de boa formação;
     2. cada razão para tirar depende de um dado que nenhuma outra usa (a diferença essencial);
     3. em cenas sorteadas, ninguém recebe menos que zero e nunca sai mais do que há;
     4. não há dois regimes com a mesma ficha;
     5. toda peça é usada por algum regime. */
'use strict';
const EPS = 1e-9, { min, max, abs } = Math;

/* ---------- as peças ---------- */
const ENTRA = { dar: 'dar', dever: 'dever', devolver: 'devolver', depositar: 'depositar', vender: 'vender', tomado: 'ser tomado', trabalhar: 'trabalhar no pote' };
const SAI = { pertencer: 'pertencer', precisar: 'precisar', contribuir: 'contribuir', posicao: 'ter um papel', vez: 'ter a vez', parte: 'ter uma parte', pagar: 'pagar', finalidade: 'servir a um fim' };
const ACERTA = { olhar: 'olhar o pote', costume: 'repetir', ordem: 'ordem', proposta: 'propostas', valor: 'valor que muda', trato: 'trato a dois' };
const MANDA = { costume: 'costume', todos: 'todos', delegado: 'delegado', guardiao: 'quem guarda', partes: 'donos de partes', chefe: 'um só', fora: 'centro de fora' };
const GUARDA = { todos: 'de todos', centro: 'de quem manda', partes: 'dos donos de partes', depositante: 'de quem deixou', sagrado: 'de ninguém' };
const PROVA = ['vista', 'memoria', 'testemunha', 'objeto', 'registro', 'conferido'];
const FORA = { fechado: 'fechado', dadiva: 'dádiva', troca: 'troca', tributo: 'tributo', conta: 'conta entre fundos', encaixe: 'fundo de fundos' };

/* ---------- a linguagem das saídas ----------
   E := razão[/partilha][:nota] | N% E (teto do que há) | depois(E, E…) | peso(n E, n E…) | ambos(E, E) | escolhe(E, E) | se(cond, E, E)
        | bens(bem:E, …, resto:E) | dentro(E, E) | potes(E entre fundos, E dentro de cada um) */
const REPARTE = { igual: 1, proporcional: 1, perdas: 1, prioridade: 1, fila: 1, sorteio: 1 };
const PADRAO = { pertencer: 'igual', precisar: 'igual', contribuir: 'proporcional', posicao: 'prioridade', vez: 'fila', parte: 'proporcional', pagar: 'prioridade', finalidade: 'prioridade' };
function parse(txt) {
  let i = 0; const S = txt.replace(/\s+/g, ' ').trim();
  const sp = () => { while (S[i] === ' ') i++ };
  const word = () => { sp(); const m = /^[a-zà-úç_]+/i.exec(S.slice(i)); if (!m) throw Error('esperava palavra em ' + i + ': ' + txt); i += m[0].length; return m[0] };
  const eat = c => { sp(); if (S[i] !== c) throw Error('esperava "' + c + '" em ' + i + ': ' + txt); i++ };
  const num = () => { sp(); const m = /^\d+(\.\d+)?/.exec(S.slice(i)); if (!m) return null; i += m[0].length; return +m[0] };
  function E() {
    const n = num(); if (n != null) { eat('%'); return { op: 'teto', n, a: [E()] } }
    const w = word(); sp();
    if (S[i] !== '(') {
      if (!SAI[w]) throw Error('razão desconhecida: ' + w);
      const e = { t: w }; if (S[i] === '/') { i++; e.r = word(); if (!REPARTE[e.r]) throw Error('partilha desconhecida: ' + e.r) }
      if (S[i] === '[') { const j = S.indexOf(']', i); e.nota = S.slice(i + 1, j); i = j + 1 }
      return e;
    }
    i++; const e = { op: w, a: [] };
    for (;;) {
      if (w === 'peso') { const k = num(); (e.w ??= []).push(k); e.a.push(E()) }
      else if (w === 'bens') { const k = word(); eat(':'); (e.k ??= []).push(k); e.a.push(E()) }
      else if (w === 'se' && !e.cond) e.cond = word();
      else e.a.push(E());
      sp(); if (S[i] === ',') { i++; continue } eat(')'); break;
    }
    const need = { depois: [2, 9], peso: [2, 9], ambos: [2, 2], escolhe: [2, 2], se: [2, 2], bens: [2, 9], dentro: [2, 2], potes: [2, 2] }[w];
    if (!need || e.a.length < need[0] || e.a.length > need[1]) throw Error('junção mal formada: ' + w);
    return e;
  }
  const e = E(); sp(); if (i < S.length) throw Error('sobrou texto: ' + S.slice(i)); return e;
}
const show = e => e.t ? e.t + (e.r ? '/' + e.r : '') + (e.nota ? '[' + e.nota + ']' : '')
  : e.op === 'teto' ? e.n + '% ' + show(e.a[0])
  : e.op + '(' + (e.cond ? e.cond + ', ' : '') + e.a.map((x, i) => (e.w ? e.w[i] + ' ' : '') + (e.k ? e.k[i] + ':' : '') + show(x)).join(', ') + ')';
const titles = e => e.t ? [e.t] : e.a.flatMap(titles);
const joins = e => e.t ? [] : [...(e.op === 'teto' ? [] : [e.op]), ...e.a.flatMap(joins)];

/* ---------- repartir quando o pedido passa do que há ---------- */
function split(claims, stock, how, key) {
  const n = claims.length, tot = claims.reduce((v, x) => v + x, 0), out = Array(n).fill(0);
  if (tot <= stock + EPS) return claims.slice();
  if (how === 'proporcional') return claims.map(c => c * stock / tot);
  if (how === 'igual' || how === 'perdas') { // igual: cada um até r; perdas: todos perdem o mesmo
    let lo = 0, hi = max(...claims);
    for (let k = 0; k < 80; k++) { const r = (lo + hi) / 2, x = claims.reduce((v, c) => v + (how === 'igual' ? min(c, r) : max(0, c - r)), 0); if ((x > stock) === (how === 'igual')) hi = r; else lo = r }
    return claims.map(c => how === 'igual' ? min(c, lo) : max(0, c - hi));
  }
  let left = stock; // fila, prioridade e sorteio: uma ordem, e quem vem antes leva o que pediu
  for (const i of claims.map((_, i) => i).sort((a, b) => key[b] - key[a] || a - b)) { out[i] = min(left, claims[i]); left -= out[i] }
  return out;
}
/* Quanto cada razão deixa pedir. Além do que a pessoa quer (quer) e do que há (stock), cada uma lê UM dado próprio (DADO). */
const DADO = { pertencer: 'membro', precisar: 'falta', contribuir: 'saldo', posicao: 'papel', vez: 'espera', parte: 'quota', pagar: 'oferta', finalidade: 'uso' };
const CLAIM = {
  pertencer: p => p.membro ? p.quer : 0,
  precisar: p => p.falta,
  contribuir: p => min(p.quer, p.saldo),
  posicao: p => p.papel,
  vez: p => p.quer,
  parte: (p, S, P) => S * p.quota / max(EPS, P.reduce((v, q) => v + q.quota, 0)),
  pagar: p => min(p.quer, p.oferta),
  finalidade: p => p.uso
};
const KEY = { vez: 'espera', posicao: 'papel', pagar: 'oferta', finalidade: 'uso' };
function run(e, S, P, cx) { // devolve o que cada pessoa leva
  const zero = () => P.map(() => 0), add = (a, b) => a.map((x, i) => x + b[i]), sum = a => a.reduce((v, x) => v + x, 0);
  if (e.t) { const c = P.map(p => max(0, CLAIM[e.t](p, S, P))), r = e.r || PADRAO[e.t]; return split(c, S, r, P.map((p, i) => r === 'sorteio' ? cx.sorte[i] : p[KEY[e.t] || 'espera'])) }
  switch (e.op) {
    case 'teto': return run(e.a[0], S * e.n / 100, P, cx);
    case 'depois': { let out = zero(), left = S; for (const x of e.a) { const g = run(x, left, P, cx); out = add(out, g); left = max(0, S - sum(out)) } return out }
    case 'peso': { const W = sum(e.w); return e.a.reduce((o, x, i) => add(o, run(x, S * e.w[i] / W, P, cx)), zero()) }
    case 'ambos': { const a = run(e.a[0], S, P, cx), b = run(e.a[1], S, P, cx); return a.map((x, i) => min(x, b[i])) }
    case 'escolhe': { const a = run(e.a[0], S, P, cx), b = run(e.a[1], S, P, cx), m = a.map((x, i) => max(x, b[i])); return split(m, S, 'proporcional', []) }
    case 'se': return run(e.a[cx[e.cond] ? 0 : 1], S, P, cx);
    case 'bens': return run(e.a[max(0, e.k.indexOf(cx.bem))] , S, P, cx);
    case 'dentro': { const I = P.map(p => ({ ...p, quer: p.membro ? p.quer : 0, falta: p.membro ? p.falta : 0, saldo: p.membro ? p.saldo : 0, papel: p.membro ? p.papel : 0, quota: p.membro ? p.quota : 0, oferta: p.membro ? p.oferta : 0, uso: p.membro ? p.uso : 0 }));
      const a = run(e.a[0], S, I, cx), O = P.map((p, i) => p.membro ? { ...I[i], quer: 0, falta: 0, saldo: 0, papel: 0, quota: 0, oferta: 0, uso: 0 } : p); return add(a, run(e.a[1], max(0, S - sum(a)), O, cx)) }
    case 'potes': { const G = [...new Set(P.map(p => p.pote))], F = G.map(g => { const m = P.filter(p => p.pote === g), f = { pote: g, membro: true, espera: max(...m.map(p => p.espera)) }; for (const k of ['quer', 'falta', 'saldo', 'papel', 'quota', 'oferta', 'uso']) f[k] = sum(m.map(p => p[k])); return f });
      const fs = run(e.a[0], S, F, { ...cx, sorte: F.map((_, i) => cx.sorte[i]) }), out = zero();
      G.forEach((g, gi) => { const ix = P.map((p, i) => p.pote === g ? i : -1).filter(i => i >= 0), r = run(e.a[1], fs[gi], ix.map(i => P[i]), { ...cx, sorte: ix.map(i => cx.sorte[i]) }); ix.forEach((i, j) => { out[i] = r[j] }) }); return out }
  }
  throw Error('junção desconhecida ' + e.op);
}

/* ---------- o catálogo ----------
   nome | família | entra | sai | acerta | manda: quem faz a regra > quem aplica | guarda | prova | fora */
const CATALOGO = `
Cota do fundo (atual: livre)|no jogo|dar|pertencer|olhar|costume>costume|todos|vista|fechado
Fichas (atual)|no jogo|dar,dever|depois(contribuir, precisar)|ordem|todos>todos|todos|registro|conta
Plano (atual)|no jogo|dar,dever|pertencer|ordem|todos>delegado|todos|memoria|fechado
Rodadas de proposta (atual: jfi)|no jogo|dar,dever|contribuir[esforço]|proposta,valor|todos>todos|todos|memoria|fechado
Panela da casa|casa e aldeia|trabalhar|depois(precisar, pertencer)|olhar|costume>costume|todos|vista|dadiva
Partilha da caça (Hadza)|casa e aldeia|dever|depois(posicao, precisar)|olhar|costume>todos|todos|vista|troca
Mutirão com festa (minka)|casa e aldeia|dar,trabalhar|contribuir[quem veio]|trato|costume>guardiao|centro|vista|fechado
Homem de renome|casa e aldeia|dar,devolver|finalidade[festa e renome]|trato|costume>chefe|centro|testemunha|dadiva
Água por turno (huerta)|casa e aldeia|dever|vez|costume|todos>delegado|todos|vista|fechado
Sorte do pinhal (Soria)|casa e aldeia|trabalhar|pertencer/sorteio|costume|todos>delegado|todos|testemunha|troca
Eira com quinhões (jajmani)|casa e aldeia|trabalhar|depois(posicao, parte)|costume|costume>costume|partes|vista|fechado
Caixa rotativa|casa e aldeia|dever|vez/sorteio|costume|todos>todos|todos|testemunha|fechado
Socorro mútuo|casa e aldeia|dever|ambos(contribuir, precisar)|costume|todos>delegado|todos|registro|fechado
Banco de cereais da aldeia|casa e aldeia|devolver,dever|ambos(pertencer, precisar)|costume|todos>delegado|todos|registro|fechado
Chefia (Havaí)|antigos|dever,trabalhar|depois(finalidade[campos, guerra, templo], posicao)|costume,ordem|chefe>guardiao|centro|testemunha|dadiva,tributo
Armazéns incas|antigos|trabalhar|depois(finalidade[exército e obras], posicao, precisar)|ordem|fora>delegado|centro|conferido|encaixe,dadiva
Celeiros e templos do Egito|antigos|dever,trabalhar|depois(finalidade[oferenda e obra], posicao)|ordem,costume|fora>guardiao|sagrado|conferido|encaixe,troca
Rodízio das províncias (Ur III)|antigos|dever|potes(vez, posicao)|costume,ordem|fora>delegado|centro|conferido|encaixe,conta
Palácio de Micenas|antigos|dever,tomado|finalidade[oficinas e festas]|ordem|chefe>guardiao|centro|registro|dadiva,troca
Bem doado para sempre (waqf)|antigos|dar|finalidade[o que o doador quis]|costume|costume>guardiao|sagrado|registro|fechado
Tesouro da comunidade (zakat)|antigos|dever|depois(precisar, 12% posicao, finalidade)|costume|costume>delegado|todos|registro|fechado
Celeiro de preço estável (China antiga)|antigos|vender,dever|se(fome, precisar, pagar)|valor|fora>guardiao|centro|conferido|encaixe,troca
Despojo repartido|antigos|tomado|depois(posicao, contribuir)|costume|costume>chefe|todos|vista|dadiva
Planejamento soviético|Estado moderno|trabalhar|bens(meios:finalidade[meta], consumo:pagar)|ordem|fora>chefe|centro|conferido|encaixe,troca
Equipe da comuna chinesa|Estado moderno|trabalhar|depois(25% finalidade[Estado, semente, reserva], peso(70 precisar, 30 contribuir))|ordem|fora>delegado|todos|conferido|encaixe
Cota por casa e duas vias (China)|Estado moderno|dever,vender|finalidade[abastecer a cidade]|ordem,valor|fora>guardiao|centro|conferido|encaixe,troca
Autogestão iugoslava|Estado moderno|trabalhar|depois(finalidade[investir e uso social], contribuir)|valor,trato|todos>delegado|todos|registro|troca,tributo
Plano indicativo (França)|Estado moderno|depositar|ambos(parte, finalidade)|proposta,valor|fora>delegado|depositante|registro|troca
Licença por desempenho (Japão)|Estado moderno|vender|ambos(contribuir, finalidade)|proposta,trato|fora>delegado|centro|conferido|troca
Racionamento por pontos|Estado moderno|vender,dever|depois(precisar[o básico], pertencer[pontos])|valor|fora>guardiao|centro|registro|troca
Previdência pública|Estado moderno|dever|precisar|costume|fora>delegado|todos|registro|encaixe
Socialismo de Lange|modelos de plano|trabalhar|bens(meios:pagar, consumo:peso(80 contribuir, 20 pertencer))|valor|fora>delegado|todos|registro|troca
Plano em horas (Cockshott)|modelos de plano|trabalhar|depois(finalidade[uso comum], precisar, contribuir)|ordem,valor|todos>delegado|todos|conferido|encaixe
Coordenação negociada (Devine)|modelos de plano|trabalhar,vender|bens(meios:finalidade, consumo:pagar)|proposta,valor|delegado>delegado|todos|registro|troca
Economia participativa (parecon)|sem Estado|trabalhar|depois(precisar, contribuir[esforço])|proposta,valor|todos>todos|todos|registro|encaixe
Comunismo de conselhos (GIK)|sem Estado|trabalhar|depois(finalidade[repor e ampliar], pertencer[o que é grátis], contribuir)|trato,valor|todos>todos|todos|conferido|conta,encaixe
Comunalismo (Bookchin)|sem Estado|trabalhar|depois(finalidade[obras da comuna], precisar)|proposta|todos>delegado|todos|testemunha|encaixe
Comunismo em rede (Apolito)|sem Estado|dar,trabalhar|potes(precisar, precisar)|olhar,proposta|todos>todos|todos|registro|encaixe
Loja do tempo (Warren)|sem Estado|vender|pagar[custo]|valor,trato|guardiao>guardiao|centro|registro|troca
Bolsa de trabalho (Owen)|sem Estado|depositar|contribuir[nota que passa adiante]|valor|delegado>guardiao|todos|objeto|conta
Crédito mútuo (LETS)|sem Estado|devolver|contribuir[pode ficar devendo]|trato|todos>guardiao|todos|registro|conta
Banco mútuo (Greene)|sem Estado|depositar,devolver|parte[do que penhorou]|trato|todos>guardiao|partes|registro|conta,troca
Mutualismo de hoje e anarquismo de mercado|sem Estado|trabalhar,depositar|bens(terra:ambos(pertencer, finalidade[usar]), resto:contribuir)|trato,valor|todos>delegado|todos|registro|troca,conta
Cooperativa de consumo (Rochdale)|comerciais|vender,depositar|depois(10% finalidade[ensino e reserva], 5% parte, contribuir[por compra])|valor|todos>delegado|todos|registro|troca
Sociedade por partes|comerciais|depositar|parte|valor|partes>delegado|partes|registro|troca
Oficina com salário|comerciais|trabalhar,vender|depois(contribuir[salário], parte[a sobra])|ordem,valor|partes>chefe|partes|registro|troca
Guarda de bens alheios|comerciais|depositar|contribuir[o que deixou]|trato|guardiao>guardiao|depositante|objeto|troca
Celeiro com vales (Egito grego)|comerciais|depositar,devolver,dever|escolhe(contribuir, pagar)|valor|fora>guardiao|depositante|conferido|conta,troca
Consignação|comerciais|depositar|pagar|trato|guardiao>guardiao|depositante|registro|troca
Casa de compensação|comerciais|depositar|potes(contribuir, contribuir)|trato|partes>delegado|depositante|conferido|conta,encaixe
Banco central|comerciais|depositar,devolver|se(crise, ambos(parte[garantia], precisar), contribuir)|valor|fora>delegado|centro|conferido|conta,encaixe
Banco de alimentos com cotas|comerciais|dar|potes(pagar[moeda interna], precisar)|valor|delegado>delegado|todos|registro|encaixe
`, POTES = `
Fundo comum (conselhos.js, social.js)|já no motor|dar,dever|se(plano, pertencer, depois(contribuir, precisar))|olhar,ordem|todos>delegado|todos|memoria|conta
Distribuição do grupo (polity.js, partilha.js)|já no motor|dar|precisar|costume|todos>delegado|todos|vista|fechado
Ajuda a velhos e doentes (previdencia.js)|já no motor|dever|precisar[velho ou doente]|costume|todos>costume|todos|memoria|fechado
Conta de ração (conta-racao.js)|já no motor|dar|contribuir[passa adiante]|costume|costume>costume|todos|objeto|conta
Tributo do chefe (chiefly.js)|já no motor|dever|precisar[com fome]|costume|chefe>chefe|centro|vista|fechado
Imposto e guardas (estado.js)|já no motor|dever|posicao[guarda e prefeito]|valor|chefe>chefe|centro|vista|encaixe,tributo
Tributo entre Estados (tributo.js)|já no motor|tomado|posicao[governante]|costume|fora>chefe|centro|vista|tributo
Reserva entre amigos (reserva.js)|já no motor|dar|ambos(precisar, contribuir)|costume|costume>costume|todos|memoria|fechado
Obra com patrono (patrocinio.js)|já no motor|dar|contribuir[horas de obra]|trato|chefe>chefe|centro|memoria|fechado
Ração de campanha (campanha.js)|já no motor|dar|posicao[soldado]|costume|costume>costume|todos|vista|fechado
Botim (exercito.js)|já no motor|tomado|depois(finalidade[famílias dos mortos], posicao)|costume|chefe>chefe|centro|vista|fechado
Terra em quinhões (quinhao.js)|já no motor|dar|ambos(pertencer[por boca], finalidade[plantar])|costume|costume>costume|todos|vista|fechado
Bens deixados à venda (consignacao.js)|já no motor|depositar|pagar|trato|guardiao>guardiao|depositante|registro|troca
`;
const ler = txt => txt.trim().split('\n').map(l => { const [nome, fam, en, sai, ac, m, g, pr, fo] = l.split('|'), [mr, ma] = m.split('>'); return { nome, fam, entra: en.split(','), txt: sai, sai: parse(sai), acerta: ac.split(','), faz: mr, aplica: ma, guarda: g, prova: pr, fora: fo.split(',') } });
const CAT = ler(CATALOGO), JOGO = ler(POTES);

/* ---------- boa formação ---------- */
function flaws(r) {
  const T = new Set(titles(r.sai)), q = PROVA.indexOf(r.prova), E = [], W = [];
  for (const [v, D] of [[r.entra, ENTRA], [r.acerta, ACERTA], [[r.faz, r.aplica], MANDA], [[r.guarda], GUARDA], [r.fora, FORA]]) for (const x of v) if (!D[x]) E.push('peça desconhecida: ' + x);
  if (q < 0) E.push('prova desconhecida: ' + r.prova);
  if (r.entra.includes('depositar') && !['contribuir', 'parte', 'pagar'].some(t => T.has(t))) E.push('quem deposita precisa poder reaver');
  if (T.has('pagar') && !r.acerta.some(x => ['valor', 'trato', 'costume'].includes(x)) && !(r.fora.includes('troca'))) E.push('pagar pede uma medida');
  if (r.acerta.includes('ordem') && ['costume'].includes(r.aplica)) E.push('ordem pede quem a dê');
  if (r.entra.includes('tomado') && !['chefe', 'fora', 'partes'].includes(r.faz) && r.aplica !== 'chefe') E.push('tomar pede quem tome');
  if (r.guarda === 'sagrado' && T.has('parte')) E.push('o que é de ninguém não tem dono de parte');
  if (r.fora.includes('conta') && q < 3) E.push('conta entre fundos pede objeto ou registro');
  if ((T.has('contribuir') || T.has('parte')) && q < 3) W.push('sem escrita: a contribuição ou a parte valem só pelo que se vê e se lembra');
  if (q === 1 && r.acerta.includes('proposta')) W.push('rodadas de proposta só de memória');
  return { E, W };
}

/* ---------- conferência ---------- */
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const scene = (n = 8) => ({ S: rnd() * 12, P: Array.from({ length: n }, (_, i) => ({ pote: i % 3, membro: rnd() < .8, quer: rnd() * 4, falta: rnd() * 3, saldo: rnd() * 5, papel: rnd() * 2, espera: rnd() * 9, quota: rnd(), oferta: rnd() * 4, uso: rnd() * 3 })), cx: { sorte: Array.from({ length: n }, rnd), fome: rnd() < .5, crise: rnd() < .5, bem: ['meios', 'consumo', 'terra', 'resto'][Math.floor(rnd() * 4)] } });
const fail = []; const ok = (c, m) => { if (!c) fail.push(m) };
const warn = [];
for (const r of CAT) { ok(show(parse(show(r.sai))) === show(r.sai), r.nome + ': o texto não volta igual'); const f = flaws(r); f.E.forEach(x => fail.push(r.nome + ': ' + x)); f.W.forEach(x => warn.push(r.nome + ': ' + x)) }
const foge = JOGO.flatMap(r => flaws(r).E.map(x => r.nome + ': ' + x)); // defeito do motor, não da gramática: vira aviso
let cenas = 0;
for (const r of [...CAT, ...JOGO]) for (let k = 0; k < 300; k++) { const { S, P, cx } = scene(), g = run(r.sai, S, P, cx), t = g.reduce((v, x) => v + x, 0); cenas++; ok(g.every(x => x >= -EPS && Number.isFinite(x)) && t <= S + 1e-6, r.nome + ': saiu ' + t + ' de ' + S) }
// A diferença essencial: muda um dado por vez e vê que razões mudam de resposta.
const DADOS = Object.values(DADO), dep = {};
for (const t in SAI) { dep[t] = {}; for (const d of DADOS) { let n = 0; for (let k = 0; k < 200; k++) { const { S, P, cx } = scene(), Q = P.map(p => ({ ...p })), j = Math.floor(rnd() * P.length); Q[j][d] = d === 'membro' ? !Q[j].membro : Q[j][d] * 3 + 1; const a = run({ t }, S * .5, P, cx), b = run({ t }, S * .5, Q, cx); if (a.some((x, i) => abs(x - b[i]) > 1e-7)) n++ } dep[t][d] = n } }
for (const t in SAI) for (const d of DADOS) ok((dep[t][d] > 0) === (DADO[t] === d), 'a razão ' + t + (dep[t][d] ? ' lê ' : ' não lê ') + d);
const sig = r => [r.entra.slice().sort(), show(r.sai).replace(/\[[^\]]*\]/g, ''), r.acerta.slice().sort(), r.faz, r.aplica, r.guarda, r.prova, r.fora.slice().sort()].map(String);
const pairs = []; for (let i = 0; i < CAT.length; i++) for (let j = 0; j < i; j++) { const a = sig(CAT[i]), b = sig(CAT[j]); pairs.push([a.filter((x, k) => x !== b[k]).length, CAT[j].nome, CAT[i].nome]) }
pairs.sort((a, b) => a[0] - b[0]); ok(pairs[0][0] > 0, 'dois regimes com a mesma ficha: ' + pairs[0].slice(1));
const use = {}; for (const r of CAT) for (const x of new Set([...r.entra.map(x => 'entra ' + x), ...titles(r.sai).map(x => 'sai ' + x), ...joins(r.sai).map(x => 'junta ' + x), ...r.acerta.map(x => 'acerta ' + x), 'manda ' + r.faz, 'manda ' + r.aplica, 'guarda ' + r.guarda, 'prova ' + r.prova, ...r.fora.map(x => 'fora ' + x)])) use[x] = (use[x] || 0) + 1;
for (const [p, D] of [['entra', ENTRA], ['sai', SAI], ['acerta', ACERTA], ['manda', MANDA], ['guarda', GUARDA], ['fora', FORA]]) for (const k in D) ok(use[p + ' ' + k], 'peça sem uso: ' + p + ' ' + k);
for (const k of ['depois', 'peso', 'ambos', 'escolhe', 'se', 'bens', 'potes']) ok(use['junta ' + k], 'junção sem uso: ' + k);
// 'dentro' não aparece no catálogo; testada à parte.
{ const { P, cx } = scene(), g = run(parse('dentro(precisar, pagar)'), 5, P, cx); ok(g.reduce((v, x) => v + x, 0) <= 5 + 1e-6, 'dentro') }

// Quantos regimes simples (uma entrada, uma razão, um acerto…) passam na boa formação?
let all = 0, good = 0; for (const e in ENTRA) for (const t in SAI) for (const a in ACERTA) for (const f in MANDA) for (const ap in MANDA) for (const g in GUARDA) for (const p of PROVA) { all++; if (!flaws({ entra: [e], sai: { t }, acerta: [a], faz: f, aplica: ap, guarda: g, prova: p, fora: ['fechado'] }).E.length) good++ }

if (process.argv.includes('--tabelas')) {
  // As notas entre colchetes são só leitura; a conta não as usa.
  const L = [], nm = r => r.nome.replace(/ \(atual[^)]*\)/, '');
  const PT = { memoria: 'memória', posicao: 'posição', guardiao: 'guardião', dadiva: 'dádiva' }, pt = x => x.replace(/memoria|posicao|guardiao|dadiva/g, w => PT[w]);
  let fam = ''; for (const r of [...CAT, ...JOGO]) { if (r.fam !== fam) { fam = r.fam; L.push('', '**' + fam[0].toUpperCase() + fam.slice(1) + '**', '', '| Regime | Entra por | Sai por | Acerta por | Regra › aplicação | Bens | Prova | Para fora |', '|---|---|---|---|---|---|---|---|') } L.push('| ' + [nm(r), r.entra.join(', '), '`' + show(r.sai) + '`', r.acerta.join(', '), r.faz + ' › ' + r.aplica, r.guarda, r.prova, r.fora.join(', ')].map(pt).join(' | ') + ' |') }
  L.push('', '#### ENTRA × SAI (principal)', '', '| Entra \\ Sai | ' + Object.values(SAI).join(' | ') + ' |', '|---' + '|---'.repeat(Object.keys(SAI).length) + '|');
  for (const e in ENTRA) L.push('| **' + ENTRA[e] + '** | ' + Object.keys(SAI).map(t => { const n = CAT.filter(r => r.entra[0] === e && titles(r.sai).includes(t)).length; return n || '·' }).join(' | ') + ' |');
  const FATOS = { pertencer: ['quem é de dentro', (n, b) => n], precisar: ['como cada um está agora', (n, b) => n], contribuir: ['quanto cada um pôs e tirou de cada bem', (n, b) => n * b], posicao: ['quem tem cada papel', (n, b) => min(n, 6)], vez: ['a ordem', (n, b) => n], parte: ['de quem é cada parte e a quem passou', (n, b) => 2 * n], pagar: ['quanto um bem vale em outro', (n, b) => b * (b - 1) / 2], finalidade: ['para que serve, quanto falta e quanto pede cada uso', (n, b) => 3 * b] };
  L.push('', '#### Fatos a guardar', '', '| Razão | O que precisa saber | 8 pessoas, 4 bens | 25 pessoas, 12 bens | 60 pessoas, 12 bens |', '|---|---|---|---|---|');
  for (const t in SAI) L.push('| ' + SAI[t] + ' | ' + FATOS[t][0] + ' | ' + [[8, 4], [25, 12], [60, 12]].map(([n, b]) => FATOS[t][1](n, b)).join(' | ') + ' |');
  console.log(L.join('\n')); 
}
console.error(`regimes: ${CAT.length} | potes do motor: ${JOGO.length} | cenas: ${cenas} | pares: ${pairs.length}, menor diferença: ${pairs[0][0]} de 8 (${pairs.filter(p => p[0] === pairs[0][0]).map(p => p[1] + ' × ' + p[2]).join('; ')})`);
console.error(`simples possíveis: ${all}, bem formados: ${good} | com mais de uma razão no catálogo: ${CAT.filter(r => new Set(titles(r.sai)).size > 1).length}`);
console.error('avisos (' + warn.length + '):\n  ' + warn.join('\n  '));
if (foge.length) console.error('o motor foge da gramática (' + foge.length + '):\n  ' + foge.join('\n  '));
if (fail.length) { console.error('FALHAS (' + fail.length + '):\n  ' + fail.slice(0, 30).join('\n  ')); process.exit(1) } console.error('tudo certo');
