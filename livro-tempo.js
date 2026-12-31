/* livro-tempo.js — O tempo verdadeiro (TC-1, #786; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §49 e §66).
   conselhos.js reparte o tempo de cada pessoa entre os bens conforme o gosto dela, e por isso erra muito no que é trabalhoso e pouco valioso.
   Este livro anota o tempo onde ele acontece: quando a pessoa sai para uma tarefa, quando chega, quando acaba, quanto ficou parada
   conversando no meio e o que saiu das mãos dela. Cada linha é uma tarefa: {a, tipo, saiu, chegou, acabou, fala, bens, fim, refaz}.
     fim: 'feita' · 'vazia' (acabou sem render bem) · 'largada' (foi interrompida).
     falhar  = vazia ou largada, num tipo de tarefa que costuma render bem;
     refazer = repetir a mesma tarefa, no mesmo alvo, até um minuto depois de falhar nela;
     voltar  = levar e guardar o que se fez, que no jogo é uma tarefa à parte (deliver, store).
   Só anota: nada decide por ele, não sorteia e não move bem nenhum. cfg.livroTempo=0 desliga. Medidas: LivroTempo.resumo(s).
   Não inclui os insumos nem o gasto da ferramenta (49.3, passos 4 a 7): é só a mão de quem fez. */
var LivroTempo = (() => {
  'use strict';
  const { min, max } = Math, FPM = 120, GUARDA = 400;
  const on = s => s.cfg.livroTempo !== 0;
  const livro = s => s.livro ??= { tipo: {}, bem: {}, linhas: [], tarefas: 0, quadros: 0, solto: 0 };
  const alvo = t => (t.site?.uid ?? '') + '|' + (t.r ?? t.recipe?.id ?? t.recipe ?? '');
  const VOLTAR = new Set(['deliver', 'store']);
  // Para que serve o tempo que não vira bem. A ordem importa: vale a primeira que casar.
  const RAMOS = [
    ['descanso', 'Dormir e descansar', /^(sleep|rest|pause|idle|follow|roam|survive|shelter)$/],
    ['voltar', 'Levar e guardar', /^(deliver|store|porEstante|saveancestralember)$/],
    ['conviver', 'Namorar e brincar', /^(court|play|visit|cao|amansar)$/],
    ['retirar', 'Buscar no fundo e na estante', /^(fund|tirarEstante|claimRation|redeem|collect|cavePickup)$/],
    ['cuidar', 'Cuidar de gente e cozinhar', /^(care|treat|feedsick|sheltersick|cuidar|amparar|aid|cook|pedirSustento)$/],
    ['guerra', 'Brigar, tomar e fugir', /^(raid|muster|march|hit|surto|capture|assault|fundloot|roubarEstante|expelsick|killpcd|recolherDardo|municao)$|^combat|^shot/],
    ['vigiar', 'Vigiar e fiscalizar', /^(guard|duty|checkGroupTreaty|inspectInfo|sanctionRaid)$/],
    ['anotar', 'Escrever, ler e aprender', /^(write|read|cart|study|recite|archive|bookRation|mintRation|makePactNote|transferCouncilToken|apprentice|mapagruta|anotarHoras|publicarHoras|lerHoras|conferirHoras)/],
    ['reunir', 'Reunir, combinar e pedir', /^(feast|attend|ritual|rite|consultFund|mapCouncil|plan|market|askInfo|requestInfo|replyInfo|reportGroupTreaty|jointSupport|prometer|repay|redistribute|compensate|patrocinar|gift|sedaGift|burnoffer|contribute)$/],
    ['obra', 'Construir e consertar', /^(build|construct|found|foundfund|upgrade|fence|fenceland|repair|install|clear|adorn|monument|plaza|pave|pavevia|setpot|stove|mendbridge|dig|tendwell|tendsmithy|cleanditch|relight|feedfire|repararmoinho|picarmo|extinguish|aceiro|tampar|derrubar|cavar|prepareCave)/]
  ];
  const ramo = k => RAMOS.find(r => r[2].test(k))?.[0] || 'outros';

  // ---------- Anotar ----------
  function fecha(s, a, fim) {
    const e = a.livro; if (!e) return; a.livro = null;
    if (e.acabou == null) { e.acabou = a.dead && a.diedAt != null ? a.diedAt : s.frame; fim = 'largada' }
    const L = livro(s), q = e.q = e.acabou - e.saiu, ir = (e.chegou ?? e.acabou) - e.saiu, T = L.tipo[e.tipo] ??= { n: 0, q: 0, ir: 0, fazer: 0, fala: 0, nada: 0, qNada: 0, larga: 0, qLarga: 0, refaz: 0, qRefaz: 0, bens: {} };
    const rende = Object.keys(e.bens || {}); e.fim = fim = fim === 'largada' && !rende.length ? 'largada' : rende.length ? 'feita' : 'vazia';
    e.falaIr = min(e.falaIr, ir); e.fala = min(e.fala, q); // o combate pode encurtar uma conversa
    L.tarefas++; L.quadros += q; T.n++; T.q += q; T.fala += e.fala; T.ir += ir - e.falaIr; T.fazer += q - ir - max(0, e.fala - e.falaIr);
    if (fim === 'vazia') { T.nada++; T.qNada += q } else if (fim === 'largada') { T.larga++; T.qLarga += q }
    const f = a.livroFalha; e.refaz = !!f && f.tipo === e.tipo && f.alvo === e.alvo && e.saiu - f.frame <= FPM;
    if (e.refaz) { T.refaz++; T.qRefaz += q }
    a.livroFalha = rende.length || !Object.keys(T.bens).length ? null : { tipo: e.tipo, alvo: e.alvo, frame: e.acabou };
    if (e.adulto) for (const k of rende) { // o que nasce junto divide o tempo por igual; a escolha fica dita aqui
      const B = L.bem[k] ??= { n: 0, q: 0, un: 0 }; B.n++; B.q += q / rende.length; B.un += e.bens[k]; T.bens[k] = (T.bens[k] || 0) + q / rende.length;
    }
    if (typeof ContaHoras !== 'undefined') ContaHoras.linha(s, a, e);
    if (typeof TempoRegime !== 'undefined') TempoRegime.linha(s, a, e);
    if (typeof Caderno !== 'undefined') Caderno.linha(s, a, e, !!Object.keys(T.bens).length);
    L.linhas.push(e); if (L.linhas.length > GUARDA) L.linhas.splice(0, L.linhas.length - GUARDA);
  }
  function sai(s, a, t) {
    if (typeof Zelo !== 'undefined') Zelo.usou(s, a, t);
    if (!on(s)) return; if (a.livro) fecha(s, a);
    a.livro = { a: a.id, tipo: t.kind, alvo: alvo(t), saiu: s.frame, chegou: t.phase === 'work' ? s.frame : null, acabou: null, fala: 0, falaIr: 0, bens: null, adulto: !!a.adult };
  }
  const chega = (s, a) => { const e = a.livro; if (e && e.chegou == null && on(s)) e.chegou = s.frame };
  // A tarefa acabou ou foi largada; o que ela rendeu ainda vai ser anotado, até fim().
  const larga = (s, a) => { const e = a.livro; if (e && e.acabou == null) e.acabou = s.frame };
  const fim = (s, a) => { if (a.livro?.acabou != null) fecha(s, a, 'feita') };
  function fez(s, a, k, n) { const e = a.livro; if (e && n > 0 && on(s)) (e.bens ??= {})[k] = (e.bens[k] || 0) + n }
  // Ficou parado conversando n quadros, no meio de uma tarefa ou entre duas.
  function fala(s, a, n, tipo) {
    if (!on(s) || !(n > 0)) return; if (typeof TempoRegime !== 'undefined') TempoRegime.fala(s, a, n, tipo); const e = a.livro;
    if (e && e.acabou == null) { e.fala += n; if (e.chegou == null) e.falaIr += n } else livro(s).solto += n;
  }
  function minute(s) { if (on(s)) for (const a of s.all) if (a.livro && (a.dead || a.livro.acabou != null)) fecha(s, a, a.dead ? 'largada' : undefined) }

  // ---------- Ler ----------
  function resumo(s) {
    const L = livro(s), ramos = Object.fromEntries([...RAMOS.map(r => r[0]), 'produzir', 'outros', 'ir', 'fala', 'falhar', 'refazer'].map(k => [k, 0])), falhaBem = {};
    for (const [k, T] of Object.entries(L.tipo)) {
      const rende = Object.entries(T.bens), qb = rende.reduce((v, x) => v + x[1], 0), r = ramo(k), falha = rende.length ? T.qNada + T.qLarga : 0;
      if (r === 'descanso') { ramos.descanso += T.q; continue }
      // Cada quadro entra uma vez só: a caminhada e a conversa saem das tarefas que não falharam.
      const bom = T.q > 0 ? 1 - falha / T.q : 0; ramos.falhar += falha; ramos.fala += T.fala * bom; ramos[r === 'voltar' ? r : 'ir'] += T.ir * bom; ramos[r === 'outros' && rende.length ? 'produzir' : r] += T.fazer * bom; ramos.refazer += T.qRefaz;
      for (const [b, q] of rende) falhaBem[b] = (falhaBem[b] || 0) + falha * q / qb;
    }
    const lam = s.cons?.lambda || {}, bens = Object.entries(L.bem).map(([k, B]) => ({ k, n: B.n, un: B.un, min: B.q / B.un / FPM, comFalha: (B.q + (falhaBem[k] || 0)) / B.un / FPM, jogo: lam[k] ?? null })).sort((x, y) => y.n - x.n);
    const f = bens.find(b => b.k === 'f'); for (const b of bens) { b.real = f ? b.min / f.min : null; b.diz = f && b.jogo != null && f.jogo ? b.jogo / f.jogo : null }
    return { tarefas: L.tarefas, quadros: L.quadros, ramos, bens, solto: L.solto };
  }
  const NOME = { ...Object.fromEntries(RAMOS.map(r => [r[0], r[1]])), produzir: 'Produzir', outros: 'Outras tarefas', ir: 'Ir até o lugar', fala: 'Parar para conversar', falhar: 'Tentar e não conseguir' };
  function painel(s, { row, help, pct, n, safe }) {
    if (!on(s)) return ''; const R = resumo(s), util = R.quadros - R.ramos.descanso; if (!R.bens.length || !(util > 0)) return '';
    const v = x => x == null ? '–' : n(x, x < 1 ? 2 : 1);
    const linhas = Object.keys(NOME).filter(k => k !== 'descanso' && R.ramos[k] > 0).sort((a, b) => R.ramos[b] - R.ramos[a]).map(k => row(NOME[k], pct(R.ramos[k] / util))).join('');
    const bens = R.bens.filter(b => b.n >= 5).slice(0, 20).map(b => `<tr><td>${safe(s.econ.GOODS[b.k]?.name || b.k)}</td><td>${b.n}</td><td>${v(b.min)}</td><td>${v(b.comFalha)}</td><td>${v(b.real)}</td><td>${v(b.diz)}</td></tr>`).join('');
    return `<section class="an-block an-gap"><h3>Em que o tempo vai</h3>${help('Tempo de todos desde o início, fora dormir e descansar.')}${linhas}${row('Do que foi feito, refeito depois de falhar', pct(R.ramos.refazer / util))}</section>` +
      (bens ? `<section class="an-block an-gap"><h3>Quanto trabalho cada coisa dá</h3>${help('Minutos de um adulto por unidade, da saída até o bem na mão, sem contar os materiais gastos. As duas últimas colunas comparam com frutas: o tempo medido e a conta que os conselhos usam hoje. Só aparecem bens com cinco tarefas ou mais.')}<table><tr><th>Bem</th><th>Tarefas</th><th>Minutos por unidade</th><th>Com as tentativas que falharam</th><th>Medido (frutas = 1)</th><th>Conta dos conselhos (frutas = 1)</th></tr>${bens}</table></section>` : '');
  }
  return { on, sai, chega, larga, fim, fez, fala, minute, resumo, painel, ramo, livro };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'LivroTempo', ordem: 100, mod: LivroTempo });
