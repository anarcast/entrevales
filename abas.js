/* abas.js — As dez abas da Análise (E2, #563; docs/planos/PLANO_MENU_E_ANALISE.md §4). Só leitura: não muda nada da partida.
   Toda aba tem a mesma forma: uma ou duas frases, até quatro números com a direção, um gráfico com seletor, até seis momentos e "Ver detalhes" fechado.
   Os quadros antigos continuam todos em "Ver detalhes" (analysis.js); `det` diz quais cabem em cada tema. Os números vêm de Panorama.MEDIDAS e os momentos de
   Panorama.resumo: quem criar mecânica nova declara a família lá e ela aparece aqui sem mexer neste arquivo.
   As frases saem de regra fixa sobre os números; com menos de cinco minutos de partida, dizem que é cedo. */
var Abas = (() => {
  'use strict';
  const { max, min, abs, floor, round } = Math;
  // med: medidas de Panorama.MEDIDAS (a primeira abre o gráfico). temas: temas de Panorama.familia. det: abas antigas, pela posição.
  const LISTA = [
    { nome: 'Panorama', pergunta: 'O que aconteceu nesta partida?', med: ['pop', 'comida', 'energia', 'grupos'], temas: null, det: [19, 14] },
    { nome: 'Gente', pergunta: 'A população vai bem?', med: ['pop', 'nasc', 'mort', 'doentes', 'energia'], temas: ['Convivência'], det: [4, 18] },
    { nome: 'Trabalho e saber', pergunta: 'De que vivem? O que sabem?', med: ['tecnicas', 'comida', 'lavoura', 'animais', 'estrago'], temas: ['Comida e natureza', 'Técnica e saber'], det: [0, 5, 17] },
    { nome: 'Trocas e riqueza', pergunta: 'Como as coisas circulam? Quem fica com mais?', med: ['trocas', 'gini', 'moeda'], temas: ['Trocas'], det: [12, 1] },
    { nome: 'Grupos e normas', pergunta: 'Quem está com quem? O que se combina?', med: ['pactos', 'regras', 'grupos', 'fundos'], temas: ['Grupos e regras'], det: [2, 15, 16, 9] },
    { nome: 'Poder e guerra', pergunta: 'Quem manda? Há Estado ou guerra?', med: ['roubos', 'agress', 'guerras', 'status'], temas: ['Poder e guerra'], det: [3, 10, 11, 6] },
    { nome: 'Cultura e língua', pergunta: 'Quem se entende com quem?', med: ['linguas', 'grupos'], temas: ['Crença e língua'], so: ['lingua'], det: [7, 4] },
    { nome: 'Crença e moral', pergunta: 'Em que acreditam? O que é sagrado?', med: ['ritos', 'relig'], temas: ['Crença e língua'], fora: ['lingua'], det: [13, 14] },
    { nome: 'Lugar', pergunta: 'O que construíram?', med: ['obras', 'fundos', 'lavoura'], temas: ['Obras', 'O lugar'], det: [8, 5] },
    { nome: 'Comparar', pergunta: '', med: [], temas: [], det: [20], direto: true }];
  // Quadro que ninguém pôs num tema aparece no Panorama, para nada ficar fora de alcance.
  const detalhes = (g, total) => g ? LISTA[g].det : [...LISTA[0].det, ...Array.from({ length: total }, (_, i) => i).filter(i => !LISTA.some(a => a.det.includes(i)))];
  const med = k => Panorama.MEDIDAS.find(m => m[0] === k), cl = v => Number.isFinite(v) ? v : 0;
  // Mudança nos últimos dez minutos (ou desde o começo, se a partida é mais curta). Só conta como mudança se passa de um décimo e do mínimo da medida.
  function rumo(serie, m) {
    const fim = cl(serie.at(-1)), i = max(0, serie.length - 11), antes = cl(serie[i]), d = fim - antes;
    return { fim, antes, d, desde: i + 1, dir: abs(d) < max(m[2] ? .02 : 1, abs(antes) * .1) ? 0 : d > 0 ? 1 : -1 };
  }
  const seta = r => r.dir > 0 ? '▲' : r.dir < 0 ? '▼' : '=';
  function frase(m, r, n) {
    const v = x => n(x, m[2]), nome = m[1];
    if (m[3]) return r.d > 0 ? `${nome}: ${v(r.fim)} desde o começo, ${v(r.d)} do minuto ${r.desde} para cá.` : `${nome}: ${v(r.fim)} desde o começo, nenhuma novidade desde o minuto ${r.desde}.`;
    return r.dir ? `${nome}: ${r.dir > 0 ? 'subiu' : 'caiu'} de ${v(r.antes)} para ${v(r.fim)} desde o minuto ${r.desde}.` : `${nome}: sem grande mudança desde o minuto ${r.desde} (${v(r.fim)}).`;
  }
  const familias = (R, a) => (R || []).filter(r => (!a.temas || a.temas.includes(r.tema)) && (!a.so || a.so.includes(r.id)) && !a.fora?.includes(r.id));
  // Até seis primeiras vezes do tema, das mais novas para as mais antigas. O que já existia no minuto 1 não é momento.
  const momentos = (R, a) => familias(R, a).filter(r => r.estado === 'fez' && r.min > 1).sort((x, y) => y.min - x.min).slice(0, 6);
  // História em até oito capítulos de mesma duração: o que começou, quem nasceu e morreu, guerras.
  function capitulos(H, R) {
    const T = H.length; if (T < 8) return []; const k = min(8, max(4, floor(T / 10))), out = [];
    for (let c = 0; c < k; c++) {
      const de = floor(c * T / k), ate = floor((c + 1) * T / k), P = H.slice(de, ate), soma = f => P.reduce((v, m) => v + cl(m[f]), 0), a = cl(H[max(0, de - 1)].population), b = cl(P.at(-1).population);
      const novo = (R || []).filter(r => r.estado === 'fez' && r.min > max(1, de) && r.min <= ate).map(r => r.nome.toLowerCase()), g = soma('warsStarted'), t = [];
      if (novo.length) t.push('Começou: ' + novo.slice(0, 4).join(', ') + (novo.length > 4 ? ' e mais ' + (novo.length - 4) : ''));
      if (g) t.push(g === 1 ? 'uma guerra' : g + ' guerras'); t.push(`nasceram ${soma('births')} e morreram ${soma('deaths')}`); t.push(b === a ? `continuaram ${b} pessoas` : `foram de ${a} para ${b} pessoas`);
      out.push({ de: de + 1, ate, texto: t.join('; ') + '.' });
    }
    return out;
  }
  function alertas(H) {
    const T = H.length, u = H.at(-1), out = []; if (T < 5) return out; const i = max(0, T - 11), a = cl(H[i].population), b = cl(u.population), fim = H.slice(-15);
    if (a && b < a * .9) out.push(`A população caiu de ${a} para ${b} desde o minuto ${i + 1}.`);
    if (cl(u.energy) < 40) out.push(`Muita gente com fome: energia média de ${round(cl(u.energy))} em 100.`);
    if (T >= 15 && !fim.some(m => m.births > 0)) out.push('Ninguém nasceu nos últimos 15 minutos.');
    if (b && cl(u.food) < b * .5) out.push('Quase não há comida guardada: menos de meia porção por pessoa.');
    return out;
  }
  function painel(s, g, medida, { help, n, safe }) {
    const a = LISTA[g], H = s.history || []; if (a.direto) return '';
    if (!H.length) return `<section class="an-block"><h3>${a.pergunta}</h3>${help('A primeira leitura sai ao fim do primeiro minuto.')}</section>`;
    const F = Panorama.ficha(s).serie, R = Panorama.resumo(s), M = a.med.map(med).filter(Boolean), r = M.map(m => rumo(F[m[0]], m)), cedo = H.length < 5;
    const fam = familias(R, a), fez = fam.filter(x => x.estado === 'fez').length, mo = momentos(R, a), sel = M.find(m => m[0] === medida) || M[0];
    const ordem = M.map((m, i) => i).sort((x, y) => abs(r[y].dir) - abs(r[x].dir) || x - y);
    const leitura = cedo ? `Ainda é cedo para concluir: só ${H.length} ${H.length === 1 ? 'minuto' : 'minutos'} de partida.` : ordem.slice(0, 2).map(i => frase(M[i], r[i], n)).join(' ');
    let h = `<section class="an-block"><h3>${a.pergunta}</h3><p style="margin:8px 0">${leitura}${fam.length > 1 ? ` Das ${fam.length} coisas acompanhadas ${g ? 'neste tema' : 'na partida'}, ${fez} já ${fez === 1 ? 'aconteceu' : 'aconteceram'}.` : ''}</p>
      <div class="an-inset">${M.slice(0, 4).map((m, i) => `<div>${m[1]}<b>${n(r[i].fim, m[2])} <span title="${r[i].dir > 0 ? 'subindo' : r[i].dir < 0 ? 'descendo' : 'sem grande mudança'}" aria-label="${r[i].dir > 0 ? 'subindo' : r[i].dir < 0 ? 'descendo' : 'sem grande mudança'}">${cedo ? '' : seta(r[i])}</span></b></div>`).join('')}</div></section>`;
    if (!g) {
      const A = alertas(H), C = capitulos(H, R);
      if (A.length) h += `<section class="an-block"><h3>Atenção</h3>${A.map(x => `<p style="margin:6px 0">${x}</p>`).join('')}</section>`;
      if (C.length) h += `<section class="an-block"><h3>A história até aqui</h3>${C.map(c => `<p style="margin:8px 0"><b>Minutos ${c.de} a ${c.ate}</b><br>${safe(c.texto)}</p>`).join('')}</section>`;
      h += `<section class="an-block"><h3>Por tema</h3>${LISTA.slice(1, -1).map((b, i) => { const m = med(b.med[0]), q = rumo(F[m[0]], m), f = familias(R, b); return `<div class="an-line"><button type="button" data-ir="${i + 1}">${b.nome}</button><span style="text-align:right">${m[1]}: ${n(q.fim, m[2])}${cedo ? '' : ' ' + seta(q)}${f.length ? ` · ${f.filter(x => x.estado === 'fez').length} de ${f.length} coisas aconteceram` : ''}</span></div>` }).join('')}</section>`;
    }
    h += `<section class="an-block"><div class="an-head"><select data-ab="medida" aria-label="Assunto do gráfico" class="an-title">${M.map(m => `<option value="${m[0]}" ${m === sel ? 'selected' : ''}>${m[1]}${m[3] ? ' (soma)' : ''}</option>`).join('')}</select></div>
      <div class="an-plot" data-grafico="${sel[0]}" tabindex="0" role="group" aria-label="${sel[1]} por minuto. Use as setas para consultar o gráfico."></div></section>`;
    return h + `<section class="an-block"><h3>Momentos importantes</h3>${mo.map(x => `<div class="an-line"><span>${safe(x.nome)}</span><span style="opacity:.75">minuto ${x.min}</span></div>`).join('') || help(cedo ? 'Ainda não há.' : 'Nada novo neste tema depois do primeiro minuto.')}</section>`;
  }
  function desenha(fora, s, plot) {
    const el = fora.querySelector('[data-grafico]'); if (!el) return; const m = med(el.dataset.grafico), v = Panorama.ficha(s).serie[m[0]];
    plot(el, [[m[1], '#f6c453', x => x.v]], v.map((x, i) => ({ tick: i + 1, v: x })), [], null);
  }
  const on = s => typeof Panorama !== 'undefined' && s.cfg.panorama !== 0;
  return { LISTA, on, detalhes, painel, desenha, rumo, capitulos, alertas, momentos };
})();
