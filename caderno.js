/* caderno.js — O caderno de técnicas do grupo na tela (TC-20, #804, parte livre; SPEC_ONTOLOGIA §48.5 e §66).
   Na janela do fundo, três respostas: com que se mede valor aqui, de onde isso veio e quem mede com outra coisa. Depois, de onde veio o valor de cada bem,
   e os modos de contar e organizar que os do lugar sabem: quem teve a ideia, por que porta chegou, quem faz, quanto tempo já custou.
     TEMPO GASTO    minutos de quem descobriu, ensinou, leu, gravou e usou (Tecnicas chama gasto).
     TEMPO PERDIDO  parte do tempo de cada um em tarefas que não renderam ou foram refeitas (LivroTempo chama linha), nos últimos minutos. Compara-se antes de
                    usar e agora, ao lado de quem não usa. Não prova que foi a técnica: só mostra o que mudou.
     TEORIA         a semelhança com teorias conhecidas aparece só na análise. prova(s) diz quantas teorias convivem em cada fundo e se chegaram juntas.
   SÓ LÊ: guarda a.caderno e a.cadTempo, que nenhuma decisão consulta, e não sorteia. cfg.caderno=0 desliga; com 0 ou 1 a partida é idêntica. */
var Caderno = (() => {
  'use strict';
  const { max, round, hypot, pow } = Math, FPM = 120, MEIA = 8 * FPM, MIN = 2 * FPM, on = s => s.cfg.caderno !== 0;
  const PORTA = { aperto: 'de um aperto sentido', reflexao: 'de uma conversa', viu: 'de ver ou ouvir', costume: 'do costume', ensino: 'de quem ensinou', leitura: 'da leitura' };
  // De onde a ideia é conhecida fora do jogo. null: prática antiga, sem autor. Módulo novo pode acrescentar a sua.
  const TEORIA = { 'cartao-puxa': 'Fábrica que puxa (Ohno)', 'monte-de-folga': 'Etapa mais lenta (Goldratt)', 'avisar-o-que-foge': 'Cibernética (Beer)', 'olhar-sem-aviso': 'Cibernética (Beer)', 'horas-mao': 'Conta em horas (Cockshott)',
    'chamar-quem-faz': 'Rede de contratos (organização)', 'tarefa-a-vista': 'Rastro no lugar (estigmergia)', 'dois-cadernos': 'Partidas dobradas (contabilidade)', 'acertar-em-roda': 'Banco mútuo (Proudhon)', 'riscar-turno': null, 'pedir-reposicao': null, 'medida-combinada': null };
  const usam = (s, f) => s.agents.filter(a => !a.dead && a.adult && (a.fund === f.id || f.group >= 0 && a.group === f.group));
  const nome = (s, id) => s.all[id]?.name || 'alguém', bem = (s, k) => (s.econ.GOODS[k]?.name || k).toLowerCase(), num = (x, d = 1) => x.toFixed(d).replace('.', ',');
  const faz = (s, t) => { const m = max(0, (s.frame - t) / FPM); return m < 1 ? 'agora há pouco' : 'há ' + round(m) + ' min' }, lista = (L, n = 3) => L.length <= n ? L.join(', ') : L.slice(0, n).join(', ') + ' e mais ' + (L.length - n);

  // ---------- Anotar ----------
  const taxa = x => x && x.q >= MIN ? x.perdeu / x.q : null;
  function gasto(s, a, id, minutos, usou = false) {
    if (!on(s) || !a || !(minutos > 0)) return; const c = (a.caderno ??= {})[id] ??= { gasto: 0, usos: 0, desde: null, antes: null };
    c.gasto += minutos; if (usou) { c.usos++; if (c.desde == null) { c.desde = s.frame; c.antes = taxa(a.cadTempo) } }
  }
  function linha(s, a, e, rende) {
    if (!on(s) || !e.adulto || !(e.q > 0) || typeof LivroTempo === 'undefined' || LivroTempo.ramo(e.tipo) === 'descanso') return;
    const x = a.cadTempo ??= { q: 0, perdeu: 0, t: s.frame }, d = pow(.5, (s.frame - x.t) / MEIA); x.t = s.frame; x.q = x.q * d + e.q; x.perdeu = x.perdeu * d + (rende && e.fim !== 'feita' || e.refaz ? e.q : 0);
  }

  // ---------- Ler: com que se mede ----------
  function medida(s, f) {
    const U = usam(s, f), u = typeof UnidadeConta !== 'undefined' && UnidadeConta.on(s) ? UnidadeConta.unitOf(s, 'fund', f.id) : null, casa = typeof Registro !== 'undefined' && s.cfg.registro !== 0 ? Registro.casaComTabela(s, f) : null, o = casa?.mandate.o, T = typeof Tecnicas !== 'undefined' && Tecnicas.on(s);
    const horas = T ? U.filter(a => Tecnicas.grau(a, 'horas-mao') >= 3) : [], de = [];
    if (u) de.push('ninguém combinou medir em ' + bem(s, u.good) + ': é o que mais passa pelo fundo');
    if (casa) de.push('há uma tabela em argila a ' + round(hypot(casa.x - f.x, casa.y - f.y)) + ' passos, gravada por ' + nome(s, o?.quem) + ' ' + faz(s, casa.mandate.frame) + (o?.copiadoDe ? ', refeita sobre uma mais velha' : ', com o que viu trocarem'));
    if (horas.length) de.push(lista(horas.map(a => a.name)) + (horas.length > 1 ? ' contam' : ' conta') + ' as horas de cada coisa');
    // Quem discorda: em que bem cada um fechou a conta da última troca.
    const por = {}; let sem = 0; for (const a of U) { const x = [...(a.unidadesConhecidas?.values() || [])].at(-1); if (!x || s.frame - x.when > 30 * FPM) sem++; else (por[x.good] ??= []).push(a.name) }
    const outros = Object.entries(por).filter(([k]) => k !== u?.good).sort((a, b) => b[1].length - a[1].length), n = outros.reduce((v, x) => v + x[1].length, 0);
    return { u: u?.good || null, de, outros, n, com: U.length - sem, sem, U };
  }
  // De onde veio cada valor. A comida vale 1 por definição da conta do jogo.
  function valores(s, f, n = 6) {
    if (typeof ContasRacao === 'undefined') return []; const R = typeof LivroTempo !== 'undefined' && LivroTempo.on(s) ? LivroTempo.resumo(s).bens : [], base = R.find(b => b.k === 'f' && b.n >= 5), L = [];
    for (const k of s.econ.KEYS) {
      if (s.econ.FOOD.includes(k)) continue; const N = (s.prices?.[k] || []).filter(x => s.frame - x.frame < 30 * FPM && x.p > 0).length; if (!(f.stock[k] > .05) && N < 3) continue; const t = R.find(b => b.k === k && b.n >= 5), g = typeof Registro !== 'undefined' && s.cfg.registro !== 0 ? Registro.linha(s, f, k) : null;
      L.push({ k, tem: f.stock[k] || 0, vale: ContasRacao.price(s, k), trocas: N, trabalho: t && base ? t.min / base.min : null, tabela: g?.valor ?? null });
    }
    return L.sort((a, b) => b.tem * b.vale - a.tem * a.vale || b.trocas - a.trocas).slice(0, n);
  }

  // ---------- Ler: o que sabem ----------
  const media = L => L.length ? L.reduce((v, x) => v + x, 0) / L.length : null;
  function saber(s, f) {
    if (typeof Tecnicas === 'undefined' || !Tecnicas.on(s)) return []; const U = usam(s, f), R = s.tecnicas?.rows || {}, out = [];
    for (const [id, r] of Object.entries(R)) {
      const Q = U.filter(a => Tecnicas.grau(a, id) >= 1); if (!Q.length) continue; const faz = Q.filter(a => Tecnicas.grau(a, id) >= 3), entende = Q.filter(a => Tecnicas.grau(a, id) === 2), portas = {}, V = new Set();
      for (const a of Q) { const x = Tecnicas.ficha(a, id); portas[x.porta] = (portas[x.porta] || 0) + 1; if (x.grau >= 2) V.add(Tecnicas.vid(x.versao)) }
      const C = U.map(a => a.caderno?.[id]).filter(Boolean), quem = U.filter(a => a.caderno?.[id]?.antes != null && taxa(a.cadTempo) != null), nao = U.filter(a => a.caderno?.[id]?.desde == null).map(a => taxa(a.cadTempo)).filter(x => x != null);
      out.push({ id, nome: Tecnicas.DEFS.get(id)?.nome || id, autor: r.autor, primeira: r.primeira, daqui: Q.some(a => a.id === r.autor), faz: faz.map(a => a.name), entende: entende.map(a => a.name), ouviu: Q.length - faz.length - entende.length, portas, versoes: V.size, manual: Tecnicas.temManual(s, id), congelada: r.congelada,
        gasto: C.reduce((v, c) => v + c.gasto, 0), usos: C.reduce((v, c) => v + c.usos, 0), desde: C.reduce((v, c) => c.desde == null ? v : v == null ? c.desde : Math.min(v, c.desde), null), antes: media(quem.map(a => a.caderno[id].antes)), agora: media(quem.map(a => taxa(a.cadTempo))), nao: media(nao), n: quem.length });
    }
    return out.sort((a, b) => b.faz.length - a.faz.length || b.usos - a.usos);
  }

  // ---------- Mostrar ----------
  const seguro = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), Maiu = t => t ? t[0].toUpperCase() + t.slice(1) : t, p = (k, t) => `<p class="subtle"><b>${seguro(k)}:</b> ${seguro(Maiu(t))}.</p>`;
  const perde = x => num(10 * x) + ' de cada 10 min';
  function texto(s, t) {
    const L = [t.autor == null ? 'ninguém sabe de quem foi a ideia' : 'ideia de ' + nome(s, t.autor) + (t.daqui ? '' : ', de fora') + ' ' + faz(s, t.primeira), 'chegou aqui ' + Object.entries(t.portas).sort((a, b) => b[1] - a[1]).map(([k]) => PORTA[k] || k).join(' e ')];
    L.push(t.faz.length ? lista(t.faz) + (t.faz.length > 1 ? ' fazem' : ' faz') : 'ninguém faz ainda'); if (t.entende.length) L.push(lista(t.entende) + (t.entende.length > 1 ? ' entendem' : ' entende')); if (t.ouviu) L.push(t.ouviu + ' só ' + (t.ouviu > 1 ? 'ouviram' : 'ouviu') + ' falar');
    if (t.versoes > 1) L.push(t.versoes + ' jeitos diferentes de fazer'); if (t.manual) L.push('está escrita em argila'); if (t.congelada) L.push('ninguém mais sabe melhorá-la');
    let r = L.join('; '); if (t.gasto > 0) r += '. Já custou ' + num(t.gasto) + ' min de trabalho' + (t.usos ? ', em ' + t.usos + (t.usos > 1 ? ' usos' : ' uso') : '');
    if (t.n) r += '. Quem usa perde ' + perde(t.agora) + ' em tarefa que não rende; antes perdia ' + num(10 * t.antes) + (t.nao != null ? '; quem não usa, ' + num(10 * t.nao) : ''); return r;
  }
  function painel(s, f) {
    if (!on(s) || !f.built) return ''; const M = medida(s, f), V = valores(s, f), T = saber(s, f);
    const disc = !M.com ? 'ainda não se sabe, ninguém daqui trocou nada nos últimos 30 min' : !M.n ? 'ninguém, entre os que trocaram há pouco' : M.n + ' de ' + M.com + (M.n > 1 ? ' fecharam' : ' fechou') + ' a última troca noutra medida: ' + M.outros.slice(0, 3).map(([k, L]) => bem(s, k) + ' (' + lista(L, 2) + ')').join(', ') + (M.outros.length > 3 ? ' e outras' : '');
    return p('Com que se mede valor', M.u ? 'em ' + bem(s, M.u) : 'ainda não há medida, quase nada passou por aqui') + (M.de.length ? p('De onde veio', M.de.join('; ')) : '') + p('Quem mede diferente', disc) +
      (V.length ? `<details><summary>De onde veio cada valor</summary>${V.map(v => `<p class="subtle"><b>${seguro(Maiu(bem(s, v.k)))}</b> vale ${num(v.vale, 2)} de comida: ${v.trocas ? v.trocas + (v.trocas > 1 ? ' trocas vistas' : ' troca vista') + ' nos últimos 30 min' : 'ninguém trocou há pouco, é uma estimativa'}${v.tabela != null ? `; na tabela em argila, ${num(v.tabela, 2)}` : ''}${v.trabalho != null ? `; dá ${num(v.trabalho)} vezes o trabalho das frutas` : ''}.</p>`).join('')}</details>` : '') +
      (T.length ? T.slice(0, 5).map(t => p('Sabem ' + t.nome, texto(s, t))).join('') + (T.length > 5 ? `<p class="subtle">E mais ${T.length - 5} modos.</p>` : '') : p('Modos de contar e organizar', 'ninguém daqui descobriu nem aprendeu nenhum ainda'));
  }
  // Quantas teorias convivem em cada fundo, só entre o que alguém dali já fez, e se chegaram de uma vez (todas em dois minutos).
  function prova(s) {
    return s.world.funds.filter(f => f.built).map(f => { const T = saber(s, f).filter(t => t.faz.length && t.usos), por = {}; for (const t of T) { const k = TEORIA[t.id]; if (k) por[k] = Math.min(por[k] ?? 1e9, t.desde ?? s.frame) } const D = Object.values(por); return { fundo: f.id, teorias: Object.keys(por), deUmaVez: D.length > 1 && max(...D) - Math.min(...D) < 2 * FPM, passa: D.length >= 3 && max(...D) - Math.min(...D) >= 2 * FPM } });
  }
  function analise(s, { row, help, safe }) {
    if (!on(s)) return ''; const P = prova(s).filter(x => x.teorias.length); return `<section class="an-block an-gap"><h3>Com que teorias se parece</h3>${help('Semelhança vista por quem estuda a partida. As pessoas não conhecem estes nomes. Conta só o que alguém do fundo já faz.')}${P.map(x => row('Fundo ' + (x.fundo + 1) + (x.deUmaVez ? ' · chegaram juntas' : ''), safe(x.teorias.join(' · ')))).join('') || help('Nenhum fundo pratica ainda um modo parecido com uma teoria conhecida.')}</section>`;
  }
  const summary = s => { const P = prova(s); return { fundos: P.length, comTeoria: P.filter(x => x.teorias.length).length, comTres: P.filter(x => x.passa).length } };
  return { on, gasto, linha, medida, valores, saber, painel, prova, analise, summary, TEORIA };
})();
