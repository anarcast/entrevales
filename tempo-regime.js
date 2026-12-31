/* tempo-regime.js — O que cada regime poupa e o que ele custa (RF-25, #742; SPEC_FUNDO_COMUM_REVISAO_REGIMES.md §6).
   Três partes, todas tiradas do que aconteceu. Nenhum regime recebe bônus nem desconto.
   1. CONTA. O tempo de lidar com os outros, por pessoa e por fundo, em nove atos: procurar com quem trocar, discutir preço, medir, vigiar,
      cobrar, reunir, andar à toa, levar pedido, anotar. Vem do livro de tempo (livro-tempo.js) e das conversas que prendem as pessoas.
      Em cada fundo, o minuto dos membros vai para a regra que vigorou nele. relato(s) compara com o acesso livre.
   2. VOTO. Quando uma prova de regra acaba (conselhos.js, trialEnd), cada membro compara a própria vida antes e durante: a comida que
      juntou por minuto, ao valor que ela tem para ele, menos o tempo que gastou lidando com os outros, ao valor do tempo dele. Quem melhorou
      quer ficar, quem piorou quer largar. Precisa de dois membros que viveram os dois períodos; sem eles, vale a conta antiga.
      Ninguém vê o tempo nem a despensa dos outros. A duração da prova e a data de rever são da RF-9 (#726).
   3. MEDO. Oficina, silo, moinho e canal dependem do trabalho dos outros. Quem ajudou numa obra que parou confia menos que a próxima
      termine; quem viu terminar confia mais. Só pesa na parte que cabe aos outros, e sem experiência nada muda.
   Não sorteia e não move bens. cfg.tempoRegime=0 volta à partida de antes. */
var TempoRegime = (() => {
  'use strict';
  const { min, max } = Math, FPM = 120, JANELA = 6, GUARDA = 14, MEIA = 48 * FPM, PARADA = 12 * FPM;
  const on = s => s.cfg.tempoRegime !== 0 && typeof LivroTempo !== 'undefined' && LivroTempo.on(s);
  const NOME = { procurar: 'procurando com quem trocar', preco: 'combinando trocas e pactos', medir: 'conferindo o que recebe', vigiar: 'vigiando', cobrar: 'cobrando', reunir: 'em reunião', toa: 'andando à toa', pedido: 'levando pedidos e perguntas', anotar: 'anotando e lendo contas' };
  const ATOS = Object.keys(NOME);
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };

  // ---------- 1. Conta ----------
  function ato(s, a, k, n) { if (on(s) && a.adult) { const m = a.trMin ??= {}; m[k] = (m[k] || 0) + n } }
  const CONVERSA = { busca: 'procurar', reuniao: 'reunir', cobranca: 'cobrar' };
  const fala = (s, a, n, tipo) => ato(s, a, CONVERSA[tipo] || 'preco', n);
  const TAREFA = [['procurar', /^market$/], ['vigiar', /^(guard|duty|checkGroupTreaty|inspectInfo)$/], ['cobrar', /^(redeem|sanctionRaid)$/], ['reunir', /^(consultFund|mapCouncil|plan)$/],
    ['pedido', /^(askInfo|requestInfo|replyInfo|reportGroupTreaty)$/], ['anotar', /^(write(?!.*Manual)|read|cart|archive|bookRation|mintRation|makePactNote|transferCouncilToken)/]];
  const tarefa = k => TAREFA.find(x => x[1].test(k))?.[0];
  const IDA = /^(fund|tirarEstante|claimRation)$/; // foi buscar: se voltou sem nada, andou à toa
  // Uma tarefa acabou (livro-tempo.js). A conversa do meio já foi contada em fala().
  function linha(s, a, e) {
    if (!on(s) || !e.adulto) return;
    const k = tarefa(e.tipo), q = max(0, e.q - e.fala); if (k) return ato(s, a, k, q);
    if (IDA.test(e.tipo)) { if (!(e.got > .035)) ato(s, a, 'toa', q) }
    else if (LivroTempo.ramo(e.tipo) !== 'descanso' && (e.fim === 'largada' || e.fim === 'vazia' && a.livroFalha?.frame === e.acabou)) ato(s, a, 'toa', max(0, (e.chegou ?? e.acabou) - e.saiu - e.falaIr));
  }
  const despensa = (s, a) => s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave?.stock || {}) / max(1, a.household || 1);
  const chave = (s, C) => { const R = new Set(Object.values(Potes.regimes(s, C))); R.delete('livre'); return [...R].sort().join('+') || 'livre' };
  function minute(s) {
    if (!on(s)) return;
    const T = s.tempoRegime ??= { fundos: {}, gente: { pm: 0, atos: {} } }, passou = new Map();
    for (const a of s.agents) {
      if (a.dead || !a.adult) { a.trMin = null; continue }
      const m = a.trMin || {}; let q = 0; for (const k in m) { m[k] = max(0, m[k]); q += m[k] } // a conferência sai do tempo de combinar
      (a.trVida ??= []).push({ f: s.frame, q, c: despensa(s, a) }); if (a.trVida.length > GUARDA) a.trVida.shift();
      a.trMin = null; passou.set(a.id, m); soma(T.gente, m);
    }
    if (typeof Potes !== 'undefined') for (const C of Object.values(s.cons?.F || {})) {
      const f = s.world.funds[C.id]; if (!f?.built || !C.mem?.size) continue;
      const X = (T.fundos[C.id] ??= {})[chave(s, C)] ??= { pm: 0, atos: {} }; for (const id of C.mem) { const m = passou.get(id); if (m) soma(X, m) }
    }
    obras(s);
  }
  function soma(X, m) { X.pm++; for (const k in m) X.atos[k] = (X.atos[k] || 0) + m[k] }

  // ---------- 2. Voto ----------
  // A vida de uma pessoa antes e durante: comida por minuto e quadros por minuto. null = não viveu os dois períodos.
  function vida(a, desde) {
    const V = a.trVida || [], A = V.filter(x => x.f <= desde && x.f > desde - JANELA * FPM), D = V.filter(x => x.f > desde); if (A.length < 3 || D.length < 3) return null;
    const ritmo = L => (L.at(-1).c - L[0].c) / (L.length - 1), media = L => L.reduce((v, x) => v + x.q, 0) / L.length;
    return { comida: ritmo(D) - ritmo(A), tempo: media(D) - media(A) };
  }
  function juizo(s, a, desde) {
    const v = vida(a, desde); if (!v) return null; const V = a.lastV || s.econ.values(a);
    return { ...v, valor: (V.f || 0) * v.comida - Custos.quadro(a) * v.tempo };
  }
  // Os que viveram a prova dizem se ela fica. x é C.trial, com 6 minutos de duração.
  function julga(s, C, ms, x) {
    if (!on(s)) return null;
    const J = ms.map(a => juizo(s, a, x.desde ?? x.until - JANELA * FPM)).filter(Boolean); if (J.length < 2) return null;
    const med = k => J.reduce((v, j) => v + j[k], 0) / J.length, sim = J.filter(j => j.valor > 0).length;
    tally(s, 'provaVivida'); if (sim > J.length / 2) tally(s, 'provaVividaFica');
    return { sim, de: J.length, comida: med('comida'), tempo: med('tempo'), ganho: max(-1, min(1, med('valor'))) };
  }

  // ---------- 3. Medo de depender dos outros ----------
  const lembra = a => a.trObras;
  function guarda(s, a, k) { const o = a.trObras ??= { ok: 0, ruim: 0, f: s.frame }, v = Math.pow(.5, (s.frame - o.f) / MEIA); o.ok *= v; o.ruim *= v; o[k]++; o.f = s.frame; tally(s, k === 'ok' ? 'obraConfianca' : 'obraDecepcao') }
  // chance = a que o jogo já calculava; dep = parte da obra que cabe aos outros (0 a 1).
  function confia(s, a, chance, dep) {
    const o = on(s) && lembra(a); if (!o || !(dep > 0)) return chance;
    const v = Math.pow(.5, (s.frame - o.f) / MEIA), ok = o.ok * v, ruim = o.ruim * v, c = min(1, chance);
    return chance + ((c * 2 + ok) / (2 + ok + ruim) - c) * min(1, dep);
  }
  function obras(s) { // uma obra de vários acabou, ou ficou parada: quem pôs a mão nela guarda isso
    const M = s.trObras ??= new Map(), vivos = new Set();
    const ve = (w, gente, feito, passo) => {
      vivos.add(w.uid); const o = M.get(w.uid) || M.set(w.uid, { passo, f: s.frame, fim: null, gente: [] }).get(w.uid); o.gente = gente; o.muitos ||= gente.length > 1; if (passo !== o.passo) { o.passo = passo; o.f = s.frame }
      if (feito && o.fim !== 'ok') acaba(o, 'ok'); else if (!feito && !o.fim && s.frame - o.f >= PARADA) acaba(o, 'ruim');
    };
    const acaba = (o, k) => { o.fim = k; if (o.muitos || k === 'ruim') for (const id of o.gente) { const a = s.all[id]; if (a && !a.dead) guarda(s, a, k) } };
    for (const w of s.works || []) if (w.builders?.size && (Works.DESIGNS[w.type]?.collective || Works.DESIGNS[w.type]?.capital)) ve(w, [...w.builders.keys()], !!w.done && !w.dead, (w.level || 0) * 1e3 + (w.prog?.h || 0) + Object.values(w.paid || {}).reduce((v, x) => v + x, 0));
    for (const d of s.wat?.ditches || []) if (!d.dead && d.builders?.size) ve(d, [...d.builders], !!d.built, d.done);
    for (const [uid, o] of M) if (!vivos.has(uid)) { if (!o.fim) acaba(o, 'ruim'); M.delete(uid) }
  }

  // ---------- Ler ----------
  const NPM = X => Object.fromEntries(ATOS.map(k => [k, X.pm ? (X.atos[k] || 0) / X.pm / FPM * 100 : 0])); // minutos em cada 100 minutos de uma pessoa
  function junta(s, id = null) { const R = {}; for (const [f, K] of Object.entries(s.tempoRegime?.fundos || {})) if (id == null || +f === id) for (const k in K) { const X = R[k] ??= { pm: 0, atos: {} }; X.pm += K[k].pm; for (const j in K[k].atos) X.atos[j] = (X.atos[j] || 0) + K[k].atos[j] } return R }
  const num = x => (Math.round(x * 10) / 10).toString().replace('.', ',');
  const lista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L.at(-1);
  // "por pessoa, em cada 100 minutos: menos 4 combinando trocas e pactos e mais 2,5 anotando e lendo contas". Só com 60 minutos vividos em cada lado.
  function compara(X, base) {
    if (!X || !base || X.pm < 60 || base.pm < 60) return null; const A = NPM(X), B = NPM(base);
    const D = ATOS.map(k => [k, A[k] - B[k]]).filter(x => Math.abs(x[1]) >= .2).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 4), dif = ATOS.reduce((v, k) => v + A[k] - B[k], 0);
    return { dif, frase: D.length ? 'em cada 100 minutos de uma pessoa, ' + lista(D.map(([k, d]) => (d < 0 ? 'menos ' : 'mais ') + num(Math.abs(d)) + ' ' + NOME[k])) : 'quase o mesmo tempo que no acesso livre' };
  }
  const nomeRegra = k => k.split('+').map(r => Conselhos.NOME[r] || r).join(' e ');
  function relato(s, id = null) { const R = junta(s, id); return Object.entries(R).filter(([k]) => k !== 'livre').map(([k, X]) => ({ regra: nomeRegra(k), pm: X.pm, ...compara(X, R.livre) })) }
  function noFundo(s, f) {
    if (!on(s)) return ''; const X = junta(s, f.id), t = Object.values(X).reduce((v, x) => (v.pm += x.pm, Object.keys(x.atos).forEach(k => v.atos[k] = (v.atos[k] || 0) + x.atos[k]), v), { pm: 0, atos: {} }); if (t.pm < 30) return '';
    const A = NPM(t), top = ATOS.filter(k => A[k] >= .2).sort((x, y) => A[y] - A[x]).slice(0, 3), r = relato(s, f.id).filter(x => x.frase);
    return `<p class="subtle"><b>Tempo lidando com os outros:</b> em cada 100 minutos, um membro passa ${num(ATOS.reduce((v, k) => v + A[k], 0))}${top.length ? ': ' + lista(top.map(k => num(A[k]) + ' ' + NOME[k])) : ''}.</p>` + r.map(x => `<p class="subtle"><b>Com ${x.regra}:</b> ${x.frase}.</p>`).join('');
  }
  function painel(s, { help, n, safe }) {
    if (!on(s)) return ''; const R = junta(s), K = Object.keys(R).sort((a, b) => (b === 'livre') - (a === 'livre') || R[b].pm - R[a].pm); if (!K.length) return '';
    const T = K.map(k => NPM(R[k])), v = x => x < .05 ? '–' : n(x, 1), Maiu = t => t[0].toUpperCase() + t.slice(1);
    return `<section class="an-block an-gap"><h3>O tempo que cada regra poupa ou gasta</h3>${help('Minutos que um membro de fundo passa lidando com os outros, em cada 100 minutos da vida dele, conforme a regra que valia no fundo. São momentos e fundos diferentes: a diferença pode vir de outra coisa.')}
      <table><tr><th></th>${K.map(k => `<th>${safe(Maiu(nomeRegra(k)))}</th>`).join('')}</tr>${ATOS.map(a => `<tr><td>${safe(Maiu(NOME[a]))}</td>${T.map(t => `<td>${v(t[a])}</td>`).join('')}</tr>`).join('')}
      <tr><td><b>Ao todo</b></td>${T.map(t => `<td><b>${v(ATOS.reduce((x, a) => x + t[a], 0))}</b></td>`).join('')}</tr><tr><td>Minutos vividos</td>${K.map(k => `<td>${R[k].pm}</td>`).join('')}</tr></table>
      ${relato(s).filter(x => x.frase).map(x => `<p>Com ${safe(x.regra)}: ${safe(x.frase)}.</p>`).join('') || help('Ainda não há 60 minutos vividos com outra regra para comparar com o acesso livre.')}</section>`;
  }
  const summary = s => ({ gente: s.tempoRegime?.gente, regras: relato(s), provas: s.tot?.provaVivida || 0, ficaram: s.tot?.provaVividaFica || 0, obrasBoas: s.tot?.obraConfianca || 0, obrasParadas: s.tot?.obraDecepcao || 0 });
  return { on, ato, fala, linha, minute, vida, juizo, julga, confia, relato, compara, noFundo, painel, summary, ATOS, NOME };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'TempoRegime', ordem: 110, mod: TempoRegime });
