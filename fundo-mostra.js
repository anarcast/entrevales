/* fundo-mostra.js — Mostrar como cada fundo funciona (RF-12, #729; SPEC_FUNDO_COMUM_REVISAO_REGIMES.md §6).
   A escolha de regra é feita bem a bem, mas a tela, os marcos e o monitor liam um rótulo só, que quase não muda. Aqui se responde, bem a bem:
   quem decide, o que dá direito a tirar, desde quando, quando será revisto, e em que informação quem decide se apoia (de quando é e quem contou).
   O nome do regime ("planejador central", "fichas de trabalho") aparece no fim, como leitura do que está valendo. A frase do direito vem de potes.js.
   SÓ LÊ. A única coisa guardada é C.decisoes, a lista das últimas votações (anota, chamada por conselhos.js), que nenhuma decisão consulta.
   cfg.fundoMostra=0 volta à tela, aos marcos e ao monitor de antes. Com 0 ou 1 a partida é idêntica. */
var FundoMostra = (() => {
  'use strict';
  const { max, round, ceil } = Math, FPM = 120, GUARDA = 24;
  const on = s => s.cfg.fundoMostra !== 0 && typeof Potes !== 'undefined';
  const nome = (s, id) => id == null || !s.all[id] ? 'alguém' : s.all[id].name + (s.all[id].dead ? ' (que já morreu)' : '');
  const bem = k => k === 'resto' ? 'Todo o resto' : typeof Economy !== 'undefined' && Economy.GOODS[k]?.name || k;
  const faz = (s, frame) => { const m = max(0, (s.frame - frame) / FPM); return m < 1 ? 'agora há pouco' : 'há ' + round(m) + ' min' };
  const falta = m => m <= 0 ? 'a qualquer momento' : 'em ' + ceil(m) + ' min';
  const num = x => (round(x * 10) / 10).toString().replace('.', ',');

  // conselhos.js conta aqui o que foi votado. bem: null = vale para o fundo inteiro.
  function anota(s, C, x) {
    if (!on(s)) return;
    const L = C.decisoes ??= []; L.push({ frame: s.frame, ...x }); if (L.length > GUARDA) L.shift();
  }
  // Os regimes adotados de um fundo, por bem, sem contar a prova em andamento. Marcos e monitor usam estes.
  const adotados = (s, C) => Potes.regimes(s, C, false);
  const bensCom = (s, C, r) => Object.entries(adotados(s, C)).filter(x => x[1] === r).map(x => x[0]);
  const rotulo = (s, C) => { const R = adotados(s, C), so = Object.keys(R).length === 1; return Object.entries(R).sort((a, b) => (a[0] === 'resto') - (b[0] === 'resto')).map(([k, r]) => (so ? '' : bem(k).toLowerCase() + ': ') + Conselhos.NOME[r]).join(' · ') };

  // Quem decidiu a regra de um bem, e quando. Um bem que voltou por voto à regra geral aparece junto do resto.
  function origem(s, C, k) {
    const d = (C.decisoes || []).filter(x => x.adotado && (k === 'resto' ? x.bem == null : x.bem === k)).at(-1);
    if (!d) return C.forced ? 'foi fixada na configuração da partida' : 'vale desde que o fundo existe; ninguém a votou';
    return dita(s, d) + porque(d);
  }
  // RF-25: o que os que viveram a prova sentiram.
  const porque = d => { const v = d.vivido; if (!v) return ''; const t = v.tempo / FPM * 100; return '; ' + v.sim + ' de ' + v.de + ' acharam a vida melhor na prova' + (Math.abs(t) >= .2 ? ' (' + (t < 0 ? 'menos ' : 'mais ') + num(Math.abs(t)) + ' minutos em cada 100 lidando com os outros)' : '') };
  const dita = (s, d) => (d.delegado ? nome(s, d.por) + ' decidiu em nome dos outros' : (d.votantes || 1) + ' pessoas presentes votaram') + ', ' + faz(s, d.frame);
  function voltaram(s, C, R) {
    if (C.forced || s.cfg.regimePorBem === 0) return '';
    return Object.keys(C.goodRegimes || {}).filter(k => !R[k]).map(k => { const d = (C.decisoes || []).filter(x => x.adotado && x.bem === k).at(-1); return d ? '; ' + bem(k).toLowerCase() + ' voltou a ela: ' + dita(s, d) : '' }).join('');
  }
  function quemDecide(s, C) {
    const R = Potes.regimes(s, C), plano = Object.keys(R).filter(k => R[k] === 'plano'), L = [];
    if (plano.length) L.push(C.planner != null ? nome(s, C.planner) + ' planeja ' + (plano.includes('resto') ? 'o fundo' : plano.map(k => bem(k).toLowerCase()).join(', ')) + (C.tenure ? ' há ' + C.tenure + ' min' : '') + (C.entrenched ? ', e não larga o posto' : '') : 'procuram alguém para planejar');
    if (C.forced) L.push('a regra está fixada na configuração, ninguém a vota');
    else if (s.cfg.regimePorBem === 0) L.push('os membros que estiverem perto, por voto');
    else L.push(C.decisoes?.length && C.decisoes.at(-1).delegado ? 'a regra de cada bem foi deixada para ' + nome(s, C.decisoes.at(-1).por) + ', em quem a maioria confia' : 'a regra de cada bem é votada pelos membros que estiverem perto');
    return L.join('; ');
  }
  // conselhos.js conversa sobre os bens a cada 4 min, se houver ao menos dois membros e nenhuma prova correndo.
  function revisao(s, C) {
    if (C.forced) return 'não será revista';
    if (s.cfg.regimePorBem !== 0 && C.trial) return falta((C.trial.until - s.frame) / FPM) + ', quando acaba a prova';
    if (C.mem.size < 2) return 'só quando houver ao menos dois membros';
    return falta(4 - (s.tick + C.id) % 4) + ', se houver gente perto e algo a ganhar';
  }
  function saber(s, C, a) { // o último relato que a pessoa tem do fundo
    const r = Relatos.report(a, 'fundo:' + C.id); if (!r) return null;
    const via = r.source?.startsWith('tabuleta:') || r.record ? 'leu numa tabuleta' : !r.hops && r.author === a.id ? 'viu com os próprios olhos' : 'ouviu de ' + nome(s, r.via) + (r.author !== r.via ? ', que soube por ' + nome(s, r.author) : '');
    return { a, r, idade: (s.frame - r.frame) / FPM, texto: via + ' ' + faz(s, r.frame), acha: s.econ.FOOD.reduce((v, k) => v + (r.values[k] || 0), 0) };
  }
  function informacao(s, f, C) {
    if (typeof Relatos === 'undefined' || !Relatos.on(s)) return 'todos sabem exatamente o que há (os relatos estão desligados)';
    const L = [...C.mem].map(id => s.all[id]).filter(a => a && !a.dead), S = L.map(a => saber(s, C, a)).filter(Boolean).sort((x, y) => x.idade - y.idade);
    const plano = Object.values(Potes.regimes(s, C)).includes('plano') && C.planner != null ? s.all[C.planner] : null, x = plano ? S.find(y => y.a === plano) : S[0];
    if (!x) return (plano ? plano.name + ' planeja sem nunca ter visto nem ouvido o que há aqui' : 'nenhum membro viu nem ouviu o que há aqui');
    const ha = s.econ.foodOf(f.stock), sem = L.length - S.length;
    return (plano ? '' : 'quem sabe mais é ') + x.a.name + (plano ? ', que planeja, ' : ', que ') + x.texto + '. Acha que há ' + num(x.acha) + ' de comida; há ' + num(ha) + (sem ? '. ' + (sem === 1 ? 'Um membro não sabe' : sem + ' membros não sabem') + ' nada' : '');
  }
  // Tudo o que a janela diz: [[título, frase], …] e, por bem, {bem, direito, desde, nome, prova}.
  function ler(s, f) {
    const C = Conselhos.of(s, f); if (!C) return null;
    const R = Potes.regimes(s, C); // uma prova de volta à regra geral também aparece
    if (C.trial && s.cfg.regimePorBem !== 0 && !C.forced) R[C.trial.good] = C.trial.regime;
    const regra = Potes.doFundo(s, f).find(x => x.id === 'fundo').regra, dentro = regra.sai.op === 'dentro' ? regra.sai.a[0] : regra.sai;
    const doBem = k => { if (dentro.op !== 'bens') return dentro; const i = dentro.k.indexOf(k); return dentro.a[i < 0 ? dentro.k.indexOf('resto') : i] };
    const bens = Object.keys(R).sort((a, b) => (a === 'resto') - (b === 'resto')).map(k => {
      const prova = C.trial?.good === k && s.cfg.regimePorBem !== 0 && !C.forced;
      return { bem: Object.keys(R).length === 1 ? 'Todos os bens' : bem(k), direito: Potes.diz(doBem(k)), antes: prova ? Conselhos.NOME[C.trial.current] : null, desde: origem(s, C, k) + (k === 'resto' ? voltaram(s, C, R) : ''), nome: Conselhos.NOME[R[k]], prova };
    });
    return { bens, avisos: regra.avisos || [], linhas: [['Quem decide', quemDecide(s, C)], ['Próxima revisão', revisao(s, C)], ['O que se sabe do estoque', informacao(s, f, C)]] };
  }
  const seguro = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), Maiu = t => t[0].toUpperCase() + t.slice(1);
  function painel(s, f) {
    const x = on(s) ? ler(s, f) : null; if (!x) return '';
    const Q = typeof QuadroFundo !== 'undefined' && QuadroFundo.on(s); // o quadro já disse quem decide, e o nome do regime fica só na análise
    return x.linhas.filter(l => !Q || l[0] !== 'Quem decide').map(([k, t]) => `<p class="subtle"><b>${seguro(k)}:</b> ${seguro(Maiu(t))}.</p>`).join('') +
      x.bens.map(b => `<p class="subtle"><b>${seguro(Maiu(b.bem))}</b> · quem pode tirar: ${seguro(b.direito)}. <b>De onde vem a regra:</b> ${b.prova ? 'está em prova; antes valia ' + seguro(b.antes) : seguro(b.desde)}.${Q ? '' : ` <i>Parece: ${seguro(b.nome)}.</i>`}</p>`).join('') + x.avisos.map(a => `<p class="subtle">⚠ ${seguro(Maiu(a))}.</p>`).join('') + (typeof TempoRegime !== 'undefined' ? TempoRegime.noFundo(s, f) : '') + (typeof MapaFundo !== 'undefined' ? MapaFundo.noFundo(s, f, seguro) : '') +
      (typeof CasaAdmin !== 'undefined' ? CasaAdmin.noFundo(s, f, seguro) : '');
  }
  return { on, anota, adotados, bensCom, rotulo, ler, painel, bem };
})();
