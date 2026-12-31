/* potes.js — Uma ficha para qualquer pote (OR-1, #717; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §4 e §15.1).
   Pote é onde bens de várias pessoas ficam misturados e saem por uma regra comum. O jogo tem treze, cada um com a sua regra no código.
   Aqui cada um ganha uma ficha no mesmo formato: por que se põe, o que dá direito a tirar, quem decide, como se sabe.
   Este módulo SÓ LÊ. Nenhuma decisão, sorteio ou estoque passa por ele, e nada fica gravado na partida.
   - ler(texto) e texto(regra): a linguagem das saídas de §4.2, ida e volta.
   - conta(regra, quanto há, pessoas, situação): quanto cada um levaria. É a conta do ensaio-gramatica-regimes.cjs.
   - recusas(ficha): o que contradiz os fatos (§4.4, `E`) e o que só merece aviso (`W`).
   - frases(ficha): a ficha em português, para quem nunca viu o código.
   - todos(s) e doFundo(s, f): os potes vivos na partida, com a ficha lida do que cada módulo faz AGORA (norma votada, regime por bem, escrita).
   A ficha diz o que o jogo faz, e não o que devia fazer: quando ela contradiz a gramática, aparece como ponto fraco.
   Limites: boicote do grupo, vigia que barra e saque à força não entram; são o que acontece em volta da regra.
   cfg.fichaPote=0 tira a leitura da tela. Com 0 ou 1 a partida é idêntica. */
var Potes = (() => {
  'use strict';
  const { min, max, round } = Math, EPS = 1e-9;
  const on = s => s.cfg.fichaPote !== 0;

  /* ---------- as peças ---------- */
  const ENTRA = { dar: 'dá porque quer', dever: 'põe porque é a regra', devolver: 'devolve o que levou', depositar: 'deixa guardado, e continua sendo seu', vender: 'vende para o pote', tomado: 'é obrigado a entregar', trabalhar: 'trabalha ali, e o que faz já nasce no pote' };
  const SAI = { pertencer: 'quem é daqui', precisar: 'quem está precisando', contribuir: 'quem ajudou, conforme o que pôs', posicao: 'quem tem um cargo', vez: 'quem está na vez', parte: 'quem é dono de uma parte', pagar: 'quem pagar', finalidade: 'o que serve ao objetivo combinado' };
  const DEVE = { pertencer: 'quem é daqui', poder: 'quem tem mais condição', recebeu: 'quem já recebeu', posicao: 'quem tem o cargo', vez: 'quem está na vez', parte: 'quem é dono de uma parte', combinou: 'quem combinou', ofereceu: 'quem se oferece', causou: 'quem causou o estrago' };
  const MIRA = { hoje: 'comer hoje', safra: 'chegar à próxima safra', obra: 'fazer obra que dura', geracao: 'deixar algo aos filhos' };
  const RESPONDE = { pessoa: 'cada um por si', casa: 'a casa inteira', turma: 'a turma', todos: 'todos juntos' };
  const DENTRO = { mora: 'quem mora por perto e usa', nasce: 'quem nasceu ou casou aqui', aceito: 'quem foi aceito', paga: 'quem pagou a entrada', trabalha: 'quem trabalha aqui', sujeito: 'quem está sob esse mando, querendo ou não', aberto: 'qualquer pessoa' };
  const SAIDA = { nada: 'não leva nada', pos: 'leva o que é seu e ainda está lá', parte: 'leva a sua parte, ou a vende', deve: 'só sai depois de pagar o que deve', preso: 'não pode sair por vontade própria' };
  const ACERTA = { olhar: 'cada um olha o que há e se segura', costume: 'repete-se o de sempre', ordem: 'alguém manda mudar', proposta: 'fazem-se propostas até acertar', valor: 'muda-se o valor das coisas', trato: 'acerta-se de pessoa a pessoa' };
  const MANDA = { costume: 'o costume', todos: 'os membros, juntos', delegado: 'alguém escolhido pelos outros', guardiao: 'quem guarda os bens', partes: 'os donos de partes', chefe: 'uma pessoa só', fora: 'alguém de fora' };
  const GUARDA = { todos: 'de todos', centro: 'de quem manda', partes: 'dos donos de partes', depositante: 'de quem deixou', sagrado: 'de ninguém' };
  const PROVA = { vista: 'pelo que se vê', memoria: 'pelo que se lembra', testemunha: 'por testemunha', objeto: 'por uma marca ou objeto que se mostra', registro: 'pelo que está escrito', conferido: 'pelo que está escrito e outro confere' };
  const FORA = { fechado: 'não se liga a outros', dadiva: 'dá e recebe presentes', troca: 'troca com gente de fora', tributo: 'paga ou recebe tributo', conta: 'tem contas com outros potes', encaixe: 'junta-se a outros num pote maior' };
  const MARCA = { passa: 'pode ser passado a outra pessoa', deve: 'dá para tirar um pouco antes de pôr', vence: 'perde valor se não for usado', acaba: 'some quando é usado', rende: 'cresce se ficar parado', garantia: 'algo fica preso até devolver' };
  const REPARTE = { igual: 'todos levam o mesmo', proporcional: 'cada um leva a mesma fração do que pediu', perdas: 'cada um deixa de levar o mesmo tanto', prioridade: 'uns vêm antes dos outros', fila: 'um depois do outro', sorteio: 'por sorteio' };
  const PADRAO = { pertencer: 'igual', precisar: 'igual', contribuir: 'proporcional', posicao: 'prioridade', vez: 'fila', parte: 'proporcional', pagar: 'prioridade', finalidade: 'prioridade', poder: 'proporcional', recebeu: 'proporcional', combinou: 'proporcional', ofereceu: 'proporcional', causou: 'proporcional' };
  const SITUACAO = { fome: 'na fome', seca: 'na seca', guerra: 'na guerra', crise: 'na crise', colheita: 'na colheita' };
  const NIVEL = Object.keys(PROVA), LADOS = { depois: [2, 9], peso: [2, 9], ambos: [2, 2], escolhe: [2, 2], se: [2, 2], bens: [2, 99], dentro: [2, 2], potes: [2, 2] };

  /* ---------- a linguagem: texto e volta ----------
     E := razão[/partilha][{marca,…}][[nota]] | N% E | depois(E,…) | peso(n E,…) | ambos(E,E) | escolhe(E,E) | se(situação,E,E) | bens(bem:E,…,resto:E) | dentro(E,E) | potes(E,E) */
  function ler(txt) {
    let i = 0; const S = String(txt).replace(/\s+/g, ' ').trim();
    const erro = m => { throw Error(m + ' em ' + i + ': ' + S) }, sp = () => { while (S[i] === ' ') i++ };
    const pega = re => { sp(); const m = re.exec(S.slice(i)); if (m) i += m[0].length; return m && m[0] };
    const word = () => pega(/^[a-zà-úç_][\wà-úç]*/i) || erro('esperava palavra'), eat = c => { sp(); if (S[i] !== c) erro('esperava "' + c + '"'); i++ }, num = () => { const x = pega(/^\d+(\.\d+)?/); return x == null ? null : +x };
    const ate = c => { const j = S.indexOf(c, i); if (j < 0) erro('faltou "' + c + '"'); const x = S.slice(i + 1, j); i = j + 1; return x };
    function E() {
      const n = num(); if (n != null) { eat('%'); return { op: 'teto', n, a: [E()] } }
      const w = word(); sp();
      if (S[i] !== '(') {
        if (!SAI[w] && !DEVE[w]) erro('razão desconhecida: ' + w);
        const e = { t: w };
        if (S[i] === '/') { i++; e.r = word(); if (!REPARTE[e.r]) erro('partilha desconhecida: ' + e.r) }
        if (S[i] === '{') { e.marcas = ate('}').split(',').map(x => x.trim()); for (const m of e.marcas) if (!MARCA[m]) erro('marca desconhecida: ' + m) }
        if (S[i] === '[') e.nota = ate(']');
        return e;
      }
      if (!LADOS[w]) erro('junção desconhecida: ' + w);
      i++; const e = { op: w, a: [] };
      for (; ;) {
        if (w === 'peso') { (e.w ??= []).push(num() ?? erro('esperava peso')); e.a.push(E()) }
        else if (w === 'bens') { const k = word(); eat(':'); (e.k ??= []).push(k); e.a.push(E()) }
        else if (w === 'se' && !e.cond) { e.cond = word(); if (!SITUACAO[e.cond]) erro('situação desconhecida: ' + e.cond) }
        else e.a.push(E());
        sp(); if (S[i] === ',') { i++; continue } eat(')'); break;
      }
      if (e.a.length < LADOS[w][0] || e.a.length > LADOS[w][1]) erro('junção mal formada: ' + w);
      return e;
    }
    const e = E(); sp(); if (i < S.length) erro('sobrou texto'); return e;
  }
  const texto = e => e.t ? e.t + (e.r ? '/' + e.r : '') + (e.marcas?.length ? '{' + e.marcas.join(',') + '}' : '') + (e.nota ? '[' + e.nota + ']' : '')
    : e.op === 'teto' ? e.n + '% ' + texto(e.a[0])
      : e.op + '(' + (e.cond ? e.cond + ', ' : '') + e.a.map((x, i) => (e.w ? e.w[i] + ' ' : '') + (e.k ? e.k[i] + ':' : '') + texto(x)).join(', ') + ')';
  const razoes = e => e.t ? [e.t] : e.a.flatMap(razoes);

  /* ---------- a conta ---------- */
  const soma = a => a.reduce((v, x) => v + x, 0);
  function reparte(pede, ha, como, chave) {
    const n = pede.length, tot = soma(pede), out = Array(n).fill(0);
    if (tot <= ha + EPS) return pede.slice();
    if (como === 'proporcional') return pede.map(c => c * ha / tot);
    if (como === 'igual' || como === 'perdas') {
      let lo = 0, hi = max(...pede);
      for (let k = 0; k < 80; k++) { const r = (lo + hi) / 2, x = pede.reduce((v, c) => v + (como === 'igual' ? min(c, r) : max(0, c - r)), 0); if ((x > ha) === (como === 'igual')) hi = r; else lo = r }
      return pede.map(c => como === 'igual' ? min(c, lo) : max(0, c - hi));
    }
    let resta = ha;
    for (const i of pede.map((_, i) => i).sort((a, b) => chave[b] - chave[a] || a - b)) { out[i] = min(resta, pede[i]); resta -= out[i] }
    return out;
  }
  // Cada razão lê UM fato da pessoa, além do que ela quer. Nos deveres, `quer` são os turnos livres e `ha`, os que faltam fazer.
  const PEDE = {
    pertencer: p => p.membro ? p.quer : 0, precisar: p => p.falta, contribuir: p => min(p.quer, p.saldo), posicao: p => p.papel, vez: p => p.quer,
    parte: (p, S, P) => S * p.quota / max(EPS, P.reduce((v, q) => v + q.quota, 0)), pagar: p => min(p.quer, p.oferta), finalidade: p => p.uso,
    poder: p => min(p.quer, p.sobra), recebeu: p => min(p.quer, p.tirou), combinou: p => min(p.quer, p.trato), ofereceu: p => min(p.quer, p.promessa), causou: p => min(p.quer, p.dano)
  };
  const CHAVE = { vez: 'espera', posicao: 'papel', pagar: 'oferta', finalidade: 'uso' }, FATOS = ['quer', 'falta', 'saldo', 'papel', 'quota', 'oferta', 'uso', 'sobra', 'tirou', 'trato', 'promessa', 'dano'];
  function conta(e, S, P, cx = {}) {
    const nada = () => P.map(() => 0), mais = (a, b) => a.map((x, i) => x + b[i]), de = (x, S2, P2 = P, c2 = cx) => conta(x, S2, P2, c2);
    if (e.t) { const c = P.map(p => max(0, PEDE[e.t](p, S, P) || 0)), r = e.r || PADRAO[e.t]; return reparte(c, S, r, P.map((p, i) => r === 'sorteio' ? cx.sorte?.[i] ?? 0 : p[CHAVE[e.t] || 'espera'] || 0)) }
    const [A, B] = e.a;
    switch (e.op) {
      case 'teto': return de(A, S * e.n / 100);
      case 'depois': { let out = nada(), resta = S; for (const x of e.a) { out = mais(out, de(x, resta)); resta = max(0, S - soma(out)) } return out }
      case 'peso': { const W = soma(e.w); return e.a.reduce((o, x, i) => mais(o, de(x, S * e.w[i] / W)), nada()) }
      case 'ambos': { const a = de(A, S), b = de(B, S); return a.map((x, i) => min(x, b[i])) }
      case 'escolhe': { const a = de(A, S), b = de(B, S); return reparte(a.map((x, i) => max(x, b[i])), S, 'proporcional', []) }
      case 'se': return de(cx[e.cond] ? A : B, S);
      case 'bens': { let i = e.k.indexOf(cx.bem); if (i < 0) i = e.k.indexOf('resto'); return i < 0 ? nada() : de(e.a[i], S) }
      case 'dentro': {
        const zera = p => { const q = { ...p }; for (const k of FATOS) q[k] = 0; return q }, a = de(A, S, P.map(p => p.membro ? p : zera(p)));
        return mais(a, de(B, max(0, S - soma(a)), P.map(p => p.membro ? zera(p) : p)));
      }
      case 'potes': {
        const G = [...new Set(P.map(p => p.pote))], F = G.map(g => { const m = P.filter(p => p.pote === g), f = { pote: g, membro: true, espera: max(...m.map(p => p.espera || 0)) }; for (const k of FATOS) f[k] = soma(m.map(p => p[k] || 0)); return f });
        const sorte = cx.sorte || [], fs = de(A, S, F, { ...cx, sorte: F.map((_, i) => sorte[i]) }), out = nada();
        G.forEach((g, gi) => { const ix = P.map((p, i) => p.pote === g ? i : -1).filter(i => i >= 0), r = de(B, fs[gi], ix.map(i => P[i]), { ...cx, sorte: ix.map(i => sorte[i]) }); ix.forEach((i, j) => { out[i] = r[j] }) });
        return out;
      }
    }
    throw Error('junção desconhecida ' + e.op);
  }

  /* ---------- a ficha (§4.5) ---------- */
  const tipos = {};
  const arvore = t => typeof t === 'string' ? tipos[t] ??= ler(t) : t;
  // Escrita curta: ficha({entra:'dar,dever', sai:'precisar', …}). Os campos vazios são os que o pote não tem.
  function ficha(o) {
    const L = x => Array.isArray(x) ? x : x.split(',');
    return { dentro: { t: o.dentro }, sair: o.sair, guarda: o.guarda, entra: L(o.entra).map(t => ({ t })), sai: arvore(o.sai), deve: arvore(o.deve), responde: o.responde, mira: L(o.mira), acerta: L(o.acerta), faz: o.faz, aplica: o.aplica, prova: o.prova, fora: L(o.fora) };
  }
  // O que a gramática recusa (E) e o que só merece aviso (W). Nove recusas, na ordem de §4.4.
  function recusas(r) {
    const T = new Set(razoes(r.sai)), D = new Set(razoes(r.deve)), q = NIVEL.indexOf(r.prova), en = new Set(r.entra.map(x => x.t)), E = [], W = [];
    for (const [v, M] of [[[...en], ENTRA], [[...T], SAI], [[...D], DEVE], [r.acerta, ACERTA], [[r.faz, r.aplica], MANDA], [[r.guarda], GUARDA], [r.fora, FORA], [r.mira, MIRA], [[r.responde], RESPONDE], [[r.dentro.t], DENTRO], [[r.sair], SAIDA], [[r.prova], PROVA]]) for (const x of v) if (!M[x]) E.push('peça desconhecida: ' + x);
    if (en.has('depositar') && !['contribuir', 'parte', 'pagar'].some(t => T.has(t))) E.push('quem deixa algo guardado não tem como receber de volta');
    if (T.has('pagar') && !r.acerta.some(x => ['valor', 'trato', 'costume'].includes(x)) && !r.fora.includes('troca')) E.push('é preciso pagar, mas não há como saber quanto');
    if (r.acerta.includes('ordem') && r.aplica === 'costume') E.push('há ordens, mas ninguém para levá-las');
    if (en.has('tomado') && !['chefe', 'fora', 'partes'].includes(r.faz) && r.aplica !== 'chefe') E.push('os bens são tomados, mas ninguém os toma');
    if (r.guarda === 'sagrado' && T.has('parte')) E.push('os bens não são de ninguém, e mesmo assim alguém teria uma parte');
    if (r.fora.includes('conta') && q < 3) E.push('há contas com outros potes, mas nada anotado');
    if (D.has('recebeu') && q < 1) E.push('quem recebeu fica devendo, mas ninguém guarda a lembrança');
    if ((r.dentro.t === 'sujeito' || r.sair === 'preso') && ![r.faz, r.aplica].some(x => ['chefe', 'fora', 'guardiao', 'partes'].includes(x))) E.push('ninguém pode sair, mas não há quem segure');
    if (r.sair === 'parte' && !T.has('parte') && !D.has('parte')) E.push('quem sai leva a sua parte, mas não existem partes');
    const longo = r.mira.some(x => x === 'obra' || x === 'geracao');
    if (longo && !['finalidade', 'posicao', 'contribuir', 'precisar', 'parte', 'pagar'].some(x => T.has(x)) && !D.has('combinou')) W.push('a obra demora, e não está dito do que vive quem trabalha nela');
    if (longo && q < 2) W.push('o plano longo só existe na memória de alguém');
    if (r.dentro.t === 'aberto' && T.has('pertencer')) W.push('como qualquer um é de dentro, ser daqui não separa ninguém');
    if (['pos', 'parte', 'deve'].includes(r.sair) && q < 2) W.push('quem sai leva o que é seu, mas não há prova de quanto é');
    if ((T.has('contribuir') || T.has('parte')) && q < 3) W.push('quanto cada um pôs vale só pelo que se vê e se lembra');
    if (q === 1 && r.acerta.includes('proposta')) W.push('as propostas ficam só na memória');
    return { E, W };
  }

  /* ---------- em português ---------- */
  const junta = (L, e = ' e ') => L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + e + L.at(-1);
  const bemNome = k => k === 'resto' ? 'todo o resto' : typeof Economy !== 'undefined' && Economy.GOODS?.[k]?.name || k;
  // Uma razão com nota diz a nota no lugar da frase geral: "quem está velho ou doente e com fome".
  function diz(e, nomes = SAI) {
    if (e.t) return (e.nota || nomes[e.t]) + (e.r && e.r !== PADRAO[e.t] && !e.nota ? ' (' + REPARTE[e.r] + ')' : '') + (e.marcas?.length ? ' (esse direito ' + junta(e.marcas.map(m => MARCA[m])) + ')' : '');
    const [a, b] = e.a, d = x => diz(x, nomes);
    switch (e.op) {
      case 'teto': return 'até ' + e.n + '% do que há: ' + d(a);
      case 'depois': return 'primeiro, ' + d(a) + e.a.slice(1).map(x => '; do que sobrar, ' + d(x)).join('');
      case 'peso': return e.a.map((x, i) => round(100 * e.w[i] / soma(e.w)) + '% para ' + d(x)).join('; ');
      case 'ambos': return 'só quem cumpre as duas condições: ' + d(a) + '; e também ' + d(b);
      case 'escolhe': return d(a) + ', ou ' + d(b) + ', o que for melhor para a pessoa';
      case 'se': return SITUACAO[e.cond] + ', ' + d(a) + '; no resto do tempo, ' + d(b);
      case 'bens': return e.k.map((k, i) => [k, d(e.a[i])]).reduce((L, [k, t]) => { const x = L.find(y => y[1] === t); if (x) x[0].push(k); else L.push([[k], t]); return L }, []).map(([K, t]) => junta(K.map(bemNome)) + ': ' + t).join('. ');
      case 'dentro': return 'para os de dentro, ' + d(a) + '. Para os de fora, ' + d(b);
      case 'potes': return 'entre os grupos, ' + d(a) + '; dentro de cada um, ' + d(b);
    }
    return '';
  }
  const Maiu = t => t ? t[0].toUpperCase() + t.slice(1) : t;
  function frases(r) {
    const L = [['Como os bens entram', 'cada um ' + junta(r.entra.map(x => ENTRA[x.t]), ' ou ')], ['Quem pode tirar', diz(r.sai)],
    ['Quem deve ajudar', diz(r.deve, DEVE) + (r.responde === 'pessoa' ? '' : '; responde ' + RESPONDE[r.responde])],
    ['Quem faz a regra', r.faz === r.aplica ? r.faz === 'costume' ? 'ninguém em especial: é o costume' : MANDA[r.faz] + (r.faz === 'todos' ? ', que também a põem em prática' : ', que também a põe em prática') : MANDA[r.faz] + (r.aplica === 'costume' ? '; na prática, cada um a segue por conta própria' : '; quem a põe em prática é ' + MANDA[r.aplica])],
    ['Quando algo dá errado', junta(r.acerta.map(x => ACERTA[x]), '; ')], ['De quem são os bens', GUARDA[r.guarda]], ['Quem é de dentro', DENTRO[r.dentro.t] + '. Quem sai ' + SAIDA[r.sair]],
    ['Para que serve primeiro', junta(r.mira.map(x => MIRA[x]), '; depois, ')], ['Como se sabe quem tem direito', PROVA[r.prova]], ['Ligação com outros', junta(r.fora.map(x => FORA[x]))]];
    return L.map(([k, t]) => [k, Maiu(t) + '.']);
  }

  /* ---------- os treze potes ----------
     `base` é a ficha do pote quando nada foi votado. `vivos` acha os que existem agora e corrige a ficha pelo que está valendo. */
  const livre = f => { // social.js allow, sem regime: quem chega tira, com o teto e a contribuição mínima do fundo
    const c = f.quota?.cap ?? 1, m = f.quota?.min ?? 0, v = { t: 'vez', nota: c < 1 ? 'quem chega antes, cada um até esse limite por minuto' : 'quem chega antes leva o que quiser' }, t = c < 1 ? { op: 'teto', n: round(100 * c), a: [v] } : v;
    return m > 0 ? { op: 'ambos', a: [{ t: 'contribuir', nota: 'quem pôs ali ao menos ' + round(100 * m) + '% do que fez daquele bem' }, t] } : t;
  };
  const REGIME = { // conselhos.js allow
    fichas: s => ler('depois(contribuir{' + ((s.cfg.tokenDecay ?? .97) < 1 ? 'vence,' : '') + 'acaba}[quem trabalhou, conforme as horas anotadas], precisar[quem não tem horas e quase não consegue trabalhar, e só comida])'),
    plano: (s, C) => ler(C.planner != null && C.skim > 0 ? 'depois(pertencer[cada casa, conforme o número de bocas], posicao[quem planeja, que fica com um pouco mais])' : 'pertencer[cada casa, conforme o número de bocas]'),
    jfi: () => ler('contribuir[quem propôs e teve o pedido aceito, conforme o esforço que os colegas viram]')
  };
  const conselho = (s, f) => s.cfg.councils === 0 || s.cfg.councils === false ? null : s.cons?.F?.[f.id] || null;
  function regimes(s, f, prova = true) { // {bem: regime} com 'resto', como conselhos.js regimeFor; prova=false deixa de fora o que está só em teste
    const C = conselho(s, f); if (!C) return { resto: 'livre' };
    const R = { resto: C.regime }; if (s.cfg.regimePorBem === 0 || C.forced) return R;
    for (const k in C.goodRegimes || {}) if (C.goodRegimes[k]) R[k] = C.goodRegimes[k];
    if (prova && C.trial) R[C.trial.good] = C.trial.regime;
    for (const k in R) if (k !== 'resto' && R[k] === R.resto) delete R[k];
    return R;
  }
  // Votado não é o mesmo que valendo: com a escrita ligada, fichas pedem suporte e plano e propostas pedem a ordem do minuto. Sem isso, conselhos.js
  // devolve null até para os membros, e volta a valer a regra da cota.
  const escrita = s => typeof ConselhosEscrita !== 'undefined' && ConselhosEscrita.on(s);
  function valendo(s, C, r, k) {
    if (r === 'livre' || !escrita(s)) return true;
    if (r === 'fichas') return ConselhosEscrita.hasTokens(s, C);
    const p = r === 'plano' ? C.writtenPlan : C.writtenJfi;
    return !!p && p.until > s.frame && p.people.size > 0 && (k === 'resto' || p.keys.has(k)) && (!p.record || ConselhosEscrita.valid(s, p.record));
  }
  const daNorma = (s, f, k) => (s.rules || []).some(r => r.kind === k && (r.site == null || r.site === f.id) && (r.scope == null || r.scope === f.group));
  function fundo(s, f) {
    const C = conselho(s, f), V = regimes(s, f), R = Object.fromEntries(Object.entries(V).map(([k, r]) => [k, valendo(s, C, r, k) ? r : 'livre'])), falhou = new Set(Object.keys(V).filter(k => R[k] !== V[k]).map(k => V[k]));
    for (const k in R) if (k !== 'resto' && R[k] === R.resto) delete R[k];
    const usa = new Set(Object.values(R)), L = livre(f), so = usa.size === 1 && usa.has('livre');
    const porBem = Object.entries(R).sort((a, b) => (a[0] === 'resto') - (b[0] === 'resto')).map(([k, r]) => [k, r === 'livre' ? L : REGIME[r](s, C)]);
    // conselhos.js só responde pelos membros: quem é de fora cai na regra da cota.
    const regra = porBem.length > 1 ? { op: 'bens', k: porBem.map(x => x[0]), a: porBem.map(x => x[1]) } : porBem[0][1];
    const temFicha = usa.has('fichas'), anotado = !so && escrita(s) && (!usa.has('plano') || !!C.writtenPlan.record) && (!usa.has('jfi') || !!C.writtenJfi.record);
    const x = ficha({
      entra: usa.has('plano') || usa.has('jfi') || daNorma(s, f, 'deposit') ? 'dar,dever' : 'dar', sai: 'precisar',
      deve: usa.has('plano') ? 'poder[quem produz melhor o que falta]' : usa.has('jfi') ? 'combinou' : 'ofereceu',
      acerta: [...new Set([so && 'olhar', temFicha && 'valor', usa.has('plano') && 'ordem', usa.has('jfi') && 'proposta', usa.has('jfi') && 'valor'].filter(Boolean))],
      faz: so ? 'costume' : C.entrenched ? 'delegado' : 'todos', aplica: usa.has('plano') ? 'delegado' : so ? 'costume' : 'todos',
      guarda: 'todos', prova: anotado ? 'registro' : so && !(f.quota?.min > 0) ? 'vista' : 'memoria',
      fora: C?.fed != null ? temFicha ? 'encaixe,conta' : 'encaixe' : 'fechado', mira: f.mira?.estado === 'anda' ? 'hoje,obra' : 'hoje', responde: 'pessoa', dentro: C?.porta?.regra === 'aceito' ? 'aceito' : so && !(f.quota?.min > 0) ? 'aberto' : 'mora', sair: C?.porta?.leva ? 'pos' : 'nada'
    });
    x.sai = so ? L : { op: 'dentro', a: [regra, L] };
    if (falhou.size) x.avisos = [...falhou].map(r => 'o grupo votou por ' + { fichas: 'fichas de trabalho, mas não há nenhuma anotada', plano: 'um planejador, mas não há ordem que valha agora', jfi: 'propostas em rodadas, mas não há acordo que valha agora' }[r] + '; enquanto isso, vale a regra de quem chega antes');
    return x;
  }
  const grupo = (s, id) => (s.groups || []).find(g => g.id === id && !g.dead) || null, vivo = (s, id) => { const a = id == null ? null : s.all[id]; return a && !a.dead ? a : null };
  const fundos = s => s.world.funds.filter(f => f.built), nomeFundo = f => 'fundo ' + (f.id + 1);
  const DOENTE = 'quem está velho ou doente, e com fome';
  const TREZE = [
    { id: 'fundo', nome: 'Fundo comum', arquivo: 'conselhos.js, social.js', on: () => true,
      base: { entra: 'dar', sai: 'vez[quem chega antes leva o que quiser]', acerta: 'olhar', faz: 'costume', aplica: 'costume', guarda: 'todos', prova: 'vista', fora: 'fechado', deve: 'ofereceu', mira: 'hoje', responde: 'pessoa', dentro: 'aberto', sair: 'nada' },
      vivos: s => fundos(s).map(f => ({ de: nomeFundo(f), fundo: f.id, regra: fundo(s, f) })) },
    { id: 'distribuicao', nome: 'Distribuição do grupo', arquivo: 'polity.js, partilha.js', on: () => true,
      base: { entra: 'dar', sai: 'precisar[os mais famintos do grupo, até quatro por vez]', acerta: 'costume', faz: 'todos', aplica: 'delegado', guarda: 'todos', prova: 'vista', fora: 'fechado', deve: 'ofereceu', mira: 'hoje', responde: 'pessoa', dentro: 'aceito', sair: 'nada' },
      vivos(s) {
        return fundos(s).flatMap(f => {
          const g = grupo(s, f.group); if (!g) return [];
          const c = s.cfg.partilhaVoto === 0 ? null : g.partilha, r = c === 'igual' ? 'pertencer/fila[os do grupo, começando por quem recebeu há mais tempo]' : c === 'trabalho' ? 'contribuir/prioridade[os do grupo, começando por quem mais pôs]' : this.base.sai;
          const antes = s.cfg.previdencia !== 0 && (s.prev?.['f' + f.id]?.normas.prioridade || s.prev?.['g' + g.id]?.normas.prioridade);
          return [{ de: g.name + ', do ' + nomeFundo(f), fundo: f.id, grupo: g.id, regra: ficha({ ...this.base, sai: antes ? 'depois(precisar[os velhos e doentes do grupo com pouca comida], ' + r + ')' : r, prova: c === 'trabalho' ? 'memoria' : 'vista' }) }];
        });
      } },
    { id: 'ajuda', nome: 'Ajuda a velhos e doentes', arquivo: 'previdencia.js', on: s => s.cfg.previdencia !== 0,
      base: { entra: 'dever', sai: 'precisar[' + DOENTE + ']', acerta: 'costume', faz: 'todos', aplica: 'costume', guarda: 'todos', prova: 'memoria', fora: 'fechado', deve: 'poder[quem colheu ou tem reserva]', mira: 'hoje', responde: 'casa', dentro: 'aceito', sair: 'nada' },
      vivos(s) {
        return Object.values(s.prev || {}).filter(C => ['acesso', 'contribuir', 'repartir', 'pensao'].some(n => C.normas[n])).map(C => {
          const n = C.normas, id = +C.key.slice(1), f = C.key[0] === 'f', st = C.key[0] === 'e' ? (s.est?.states || []).find(x => x.id === id) : null, so = st && (st.origin === 'bandido' || st.origin === 'imposicao');
          return { de: C.nome, fundo: f ? id : null, grupo: C.key[0] === 'g' ? id : null, estado: st ? id : null, regra: ficha({ ...this.base, entra: n.contribuir || n.repartir || n.pensao ? 'dever' : 'dar',
            sai: n.acesso === 'contributivo' ? 'ambos(contribuir[quem já pôs algo ali], precisar[' + DOENTE + '])' : this.base.sai, deve: n.contribuir || n.repartir ? this.base.deve : n.pensao ? 'posicao[quem governa]' : 'ofereceu',
            faz: so ? 'chefe' : 'todos', aplica: so || n.pensao ? 'chefe' : 'costume', guarda: st && !n.repartir ? 'centro' : 'todos', dentro: f ? 'mora' : st ? 'sujeito' : 'aceito' }) };
        });
      } },
    { id: 'racao', nome: 'Conta de ração', arquivo: 'conta-racao.js', on: s => s.cfg.contaRacaoReforma !== 0 && s.cfg.racaoConta !== 0 && s.cfg.contaFundo !== 0,
      base: { entra: 'dar', sai: 'contribuir[quem pôs no fundo e pediu para anotar a ração]', acerta: 'costume', faz: 'costume', aplica: 'costume', guarda: 'todos', prova: 'memoria', fora: 'fechado', deve: 'ofereceu', mira: 'hoje', responde: 'pessoa', dentro: 'aberto', sair: 'pos' },
      vivos(s) {
        return fundos(s).flatMap(f => {
          const vale = (s.tokens || []).some(t => !t.dead && t.authority?.type === 'fund' && t.authority.id === f.id), conta = [...f.contas?.values() || []].some(q => q.ration > 1e-6);
          return !vale && !conta ? [] : [{ de: nomeFundo(f), fundo: f.id, regra: ficha(vale ? { ...this.base, sai: 'contribuir{passa,acaba}[quem traz a ração anotada ou a marca que vale uma ração]', prova: 'objeto', fora: 'conta' } : this.base) }];
        });
      } },
    { id: 'chefe', nome: 'Tributo do chefe', arquivo: 'chiefly.js', on: s => s.cfg.chiefly !== 0,
      base: { entra: 'dever', sai: 'depois(60% precisar[os do grupo que estão com fome], posicao[o chefe, que fica com o resto])', acerta: 'costume', faz: 'chefe', aplica: 'chefe', guarda: 'centro', prova: 'vista', fora: 'fechado', deve: 'poder[quem tem muita comida na mão]', mira: 'hoje', responde: 'pessoa', dentro: 'aceito', sair: 'nada' },
      vivos(s) {
        return (s.groups || []).filter(g => !g.dead && g.chiefly?.ciclos > 0 && vivo(s, g.leader)).map(g => ({ de: g.name, grupo: g.id, regra: ficha({ ...this.base, sai: this.base.sai.replace('60%', round(100 * (.3 + .6 * (s.all[g.leader].solidarity ?? .5))) + '%') }) }));
      } },
    { id: 'imposto', nome: 'Imposto e guardas', arquivo: 'estado.js', on: s => s.cfg.estado !== 0,
      base: { entra: 'dever,devolver', sai: 'depois(precisar[quem está com fome e tem como produzir, emprestado e com juro], posicao[os guardas, e quem governa fica com o resto])', acerta: 'costume', faz: 'chefe', aplica: 'chefe', guarda: 'centro', prova: 'vista', fora: 'fechado', deve: 'poder[quem tem comida de sobra]', mira: 'hoje', responde: 'pessoa', dentro: 'sujeito', sair: 'nada' },
      vivos(s) {
        return (s.est?.states || []).filter(st => !st.dead && vivo(s, st.ruler)).map(st => {
          const pre = (s.est.munis || []).some(m => !m.dead && vivo(s, m.mayor) && m.mayor !== st.ruler && s.agents.some(a => a._muni === m.id && Estado.stateOf(s, a) === st)), P = (s.est.tributos || []).some(t => !t.done && (t.from === st.id || t.to === st.id));
          const L = [pre && 'posicao[os prefeitos, com uma parte do que saiu do seu lugar]', s.cfg.credito !== 0 && 'precisar[quem está com fome e tem como produzir, emprestado e com juro]', 'posicao[os guardas, e quem governa fica com o resto]'].filter(Boolean);
          return { de: st.name || 'governo de ' + s.all[st.ruler].name, estado: st.id, regra: ficha({ ...this.base, entra: s.cfg.credito === 0 ? 'dever' : 'dever,devolver', sai: L.length > 1 ? 'depois(' + L.join(', ') + ')' : L[0], prova: st.origin === 'escribas' ? 'registro' : 'vista', fora: [pre && 'encaixe', P && 'tributo'].filter(Boolean).join() || 'fechado' }) };
        });
      } },
    { id: 'tributo', nome: 'Tributo entre Estados', arquivo: 'tributo.js', on: s => s.cfg.tributo !== 0 && s.cfg.estado !== 0,
      base: { entra: 'tomado', sai: 'posicao[quem governa o Estado mais forte]', acerta: 'costume', faz: 'fora', aplica: 'chefe', guarda: 'centro', prova: 'vista', fora: 'tributo', deve: 'posicao[quem governa o Estado mais fraco]', mira: 'hoje', responde: 'pessoa', dentro: 'sujeito', sair: 'preso' },
      vivos(s) { const N = id => { const st = (s.est.states || []).find(x => x.id === id); return st?.name || 'um Estado' }; return (s.est?.tributos || []).filter(t => !t.done).map(t => ({ de: N(t.from) + ' paga a ' + N(t.to), estado: t.to, regra: ficha(this.base) })) } },
    { id: 'reserva', nome: 'Reserva entre amigos', arquivo: 'reserva.js', on: s => s.cfg.reserva !== 0,
      base: { entra: 'depositar', sai: 'ambos(precisar[quem está quase sem comida], contribuir{deve}[quem já guardou ali, até o tanto que guardou])', acerta: 'costume', faz: 'costume', aplica: 'costume', guarda: 'todos', prova: 'memoria', fora: 'fechado', deve: 'poder[quem está na fartura]', mira: 'safra', responde: 'pessoa', dentro: 'aceito', sair: 'nada' },
      vivos(s) { return (s.reservas || []).filter(r => r.g > .02).map(r => ({ de: junta([...r.dep.keys()].map(id => s.all[id]?.name).filter(Boolean).slice(0, 3)) || 'amigos', pessoas: [...r.dep.keys()], regra: ficha(this.base) })) } },
    { id: 'patrono', nome: 'Obra com patrono', arquivo: 'patrocinio.js', on: s => s.cfg.patrocinio !== 0,
      base: { entra: 'dar', sai: 'contribuir[quem trabalha na obra, uma refeição por hora]', acerta: 'trato', faz: 'chefe', aplica: 'chefe', guarda: 'centro', prova: 'memoria', fora: 'fechado', deve: 'combinou[quem prometeu a comida]', mira: 'obra', responde: 'pessoa', dentro: 'aberto', sair: 'nada' },
      vivos(s) { return (s.works || []).filter(w => !w.done && !w.dead && w.patron && s.frame <= w.patron.until && vivo(s, w.patron.id)).map(w => ({ de: 'comida prometida por ' + s.all[w.patron.id].name, obra: w, regra: ficha(this.base) })) } },
    { id: 'campanha', nome: 'Ração de campanha', arquivo: 'campanha.js', on: s => s.cfg.campanha !== 0 && s.cfg.exercito !== 0,
      base: { entra: 'dar', sai: 'posicao[os soldados reunidos no fundo, do que passa da reserva de quem ficou]', acerta: 'costume', faz: 'costume', aplica: 'costume', guarda: 'todos', prova: 'vista', fora: 'fechado', deve: 'ofereceu', mira: 'hoje', responde: 'turma', dentro: 'aceito', sair: 'nada' },
      vivos(s) { return (s.armies?.list || []).filter(x => !x.over && x.patio != null && s.world.funds[x.patio]?.built).map(x => ({ de: (grupo(s, x.g)?.name || 'exército') + ', no ' + nomeFundo(s.world.funds[x.patio]), fundo: x.patio, grupo: x.g, regra: ficha(this.base) })) } },
    { id: 'botim', nome: 'Botim da guerra', arquivo: 'exercito.js', on: s => s.cfg.exercito !== 0,
      base: { entra: 'tomado', sai: 'posicao[quem comanda, com um quinto do que cada soldado tomou]', acerta: 'costume', faz: 'costume', aplica: 'chefe', guarda: 'centro', prova: 'vista', fora: 'fechado', deve: 'ofereceu', mira: 'hoje', responde: 'turma', dentro: 'aceito', sair: 'nada' },
      vivos(s) { return (s.armies?.list || []).filter(x => !x.over && x.loot > 0).map(x => ({ de: 'exército de ' + (grupo(s, x.g)?.name || 'um grupo'), grupo: x.g, regra: ficha(x.lost > 0 ? { ...this.base, sai: 'depois(finalidade[os filhos de quem morreu na luta, quando o exército se desfaz], posicao[quem comanda, com um quinto do que cada soldado tomou])' } : this.base) })) } },
    { id: 'quinhao', nome: 'Terra em quinhões', arquivo: 'quinhao.js', on: s => s.cfg.quinhao !== 0 && s.cfg.lands !== 0,
      base: { entra: 'dar', sai: 'ambos(pertencer{vence}[as casas daqui, conforme o número de bocas], finalidade[só para plantar])', acerta: 'costume', faz: 'costume', aplica: 'costume', guarda: 'todos', prova: 'vista', fora: 'fechado', deve: 'pertencer', mira: 'safra', responde: 'casa', dentro: 'mora', sair: 'nada' },
      vivos(s) { return (s.lands || []).filter(l => !l.dead && l.quinhao).map(l => ({ de: l.name || (grupo(s, l.group) ? 'terra de ' + grupo(s, l.group).name : 'terra aberta a todos'), terra: l, grupo: l.group ?? null, regra: ficha(this.base) })) } },
    { id: 'consignacao', nome: 'Bens deixados à venda', arquivo: 'consignacao.js', on: s => s.cfg.consignacao !== 0,
      base: { entra: 'depositar', sai: 'pagar[quem compra no mercado; quem deixou recebe o mínimo combinado e quem guarda fica com a diferença]', acerta: 'trato', faz: 'guardiao', aplica: 'guardiao', guarda: 'depositante', prova: 'registro', fora: 'troca', deve: 'combinou', mira: 'hoje', responde: 'pessoa', dentro: 'aberto', sair: 'pos' },
      vivos(s) { const K = new Map(); for (const c of s.consig?.list || []) if (!c.done && vivo(s, c.K)) K.set(c.K, c); return [...K.values()].map(c => ({ de: 'guardados por ' + s.all[c.K].name, casa: c.H, regra: ficha(this.base) })) } }
  ];

  // Todos os potes vivos: [{id, nome, arquivo, de, regra, …}].
  const todos = s => TREZE.flatMap(P => P.on(s) ? P.vivos(s).map(x => ({ id: P.id, nome: P.nome, arquivo: P.arquivo, ...x })) : []);
  const doFundo = (s, f) => todos(s).filter(x => x.fundo === f.id);

  /* ---------- na tela ---------- */
  const seguro = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fraco = r => { const { E, W } = recusas(r), L = [...r.avisos || [], ...E, ...W]; return L.length ? 'Pontos fracos: ' + L.join('; ') + '.' : '' };
  // A janela é redesenhada a toda hora: guarda o que a pessoa abriu, para não fechar sozinho. Fora da partida.
  const abertos = new Set(); let ouve = false;
  function ouvir() {
    if (ouve || typeof document === 'undefined') return; ouve = true;
    document.addEventListener('toggle', e => { const k = e.target?.dataset?.pote; if (k) abertos[e.target.open ? 'add' : 'delete'](k) }, true);
  }
  // Janela de um lugar: a frase principal de cada regra que vale ali, com o resto a um clique.
  function painel(s, L, titulo) {
    if (!on(s) || !L.length) return '';
    ouvir();
    return `<hr><div class="infoLine"><span>${seguro(titulo)}</span></div>` + L.map(x => {
      const F = frases(x.regra), p = fraco(x.regra), k = seguro(x.id + ':' + x.de), tira = F[1][1][0].toLowerCase() + F[1][1].slice(1);
      return `<details data-pote="${k}" style="margin:6px 0"${abertos.has(x.id + ':' + x.de) ? ' open' : ''}><summary style="cursor:pointer"><b>${seguro(x.nome)}</b> · quem pode tirar: ${seguro(tira)}</summary>${F.filter((_, i) => i !== 1).map(([k, t]) => `<p class="subtle"><b>${seguro(k)}:</b> ${seguro(t)}</p>`).join('')}${p ? `<p class="subtle">⚠ ${seguro(p)}</p>` : ''}</details>`;
    }).join('');
  }
  const noFundo = (s, f) => painel(s, doFundo(s, f), 'As regras que valem aqui');
  // Aba de análise: os treze, com o que está valendo e quantos existem.
  function analise(s, { help, safe }) {
    if (!on(s)) return '';
    const V = todos(s), linhas = TREZE.map(P => {
      const L = V.filter(x => x.id === P.id), G = new Map();
      for (const x of L) { const k = frases(x.regra)[1][1]; (G.get(k) ?? G.set(k, []).get(k)).push(x) }
      if (!L.length) return `<tr style="opacity:.6"><td>${safe(P.nome)}</td><td>${P.on(s) ? 'nenhum agora' : 'desligado'}</td><td style="text-align:left">${safe(frases(ficha(P.base))[1][1])}</td><td style="text-align:left">${safe(frases(ficha(P.base))[3][1])}</td><td>–</td></tr>`;
      return [...G].map(([t, X]) => `<tr><td>${safe(P.nome)}</td><td title="${safe(X.map(x => x.de).join(' · '))}">${X.length === 1 ? safe(X[0].de) : X.length + ' lugares'}</td><td style="text-align:left">${safe(t)}</td><td style="text-align:left">${safe(frases(X[0].regra)[3][1])}</td><td style="text-align:left">${safe(fraco(X[0].regra).replace('Pontos fracos: ', '') || '–')}</td></tr>`).join('');
    }).join('');
    return `<section class="an-block an-gap"><h3>O que é de vários, e com que regra se tira</h3><div class="an-funds"><table><thead><tr><th style="text-align:left">O quê</th><th>Onde</th><th style="text-align:left">Quem pode tirar</th><th style="text-align:left">Quem faz a regra</th><th style="text-align:left">Pontos fracos</th></tr></thead><tbody>${linhas}</tbody></table></div>${help('Lido do que está valendo neste momento. Em cinza, o que ainda não existe nesta partida e como funcionaria. Só observa: nada disso decide a simulação.')}</section>`;
  }
  return { on, ler, texto, conta, razoes, ficha, recusas, frases, diz, todos, doFundo, regimes, noFundo, analise, painel, TREZE, SAI, DEVE, ENTRA, PROVA, MARCA };
})();
