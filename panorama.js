/* Panorama da partida (#565, etapa E4 de docs/planos/PLANO_MENU_E_ANALISE.md).
   Duas leituras para a Análise: "O que aconteceu" (e o que ficou só na ideia ou nem apareceu) e "Comparar" duas partidas.
   Só observa: não sorteia, não muda decisão alguma. Usa os pontos de leitura que já existem (s.probe para as opções de cada
   pessoa, s.probePact para os acordos), os contadores de s.tot, os marcos e o histórico por minuto. cfg.panorama=0 desliga.

   Família nova: Panorama.familia({id,tema,nome,...}) no arquivo do próprio módulo, com qualquer combinação de
     acoes   tipos de tarefa: feita quando s.tot.fin_<tipo> conta uma conclusão; pensada quando alguém a pesou;
     pactos  tipos de acordo: feito quando assinado; pensado quando as partes o avaliaram;
     tot     contadores de s.tot;   marcos  ids de marcos.js;
     soma(m) quanto o minuto fechado acrescentou;   ver(s) número atual (cumulativo ou nível);
     ideia(s) alguém sabe como se faz;   fez:false  as ações só servem de "pensada" (a conclusão pode ser um fracasso). */
const Panorama = (() => {
  'use strict';
  const FPM = 120, GRANDE = .3, GUARDA = 'entrevales.partidas', MAXG = 8;
  const obra = (...t) => s => (s.works || []).filter(w => w.done && t.includes(w.type)).length;
  const sabe = (...t) => s => s.agents.some(a => t.some(k => a.designs?.has?.(k) || a.devKnow?.has?.(k)));
  const FAM = [];
  const familia = f => { if (!FAM.some(x => x.id === f.id)) FAM.push(f) };
  const F = (tema, id, nome, o) => familia({ tema, id, nome, ...o });

  // ---------- Famílias ----------
  F('Comida e natureza', 'colher', 'Colher e catar', { acoes: ['gather'] });
  F('Comida e natureza', 'cacar', 'Caçar', { acoes: ['hunt'] });
  F('Comida e natureza', 'plantar', 'Plantar e colher roças', { acoes: ['plant', 'harvest'] });
  F('Comida e natureza', 'adubar', 'Adubar a terra', { acoes: ['compost', 'fertilize'] });
  F('Comida e natureza', 'domar', 'Domesticar animais', { acoes: ['tame'], fez: false, tot: ['tame'] });
  F('Comida e natureza', 'armadilha', 'Usar armadilhas', { acoes: ['install', 'collect'] });
  F('Comida e natureza', 'abelhas', 'Criar abelhas', { acoes: ['apiary'] });
  F('Comida e natureza', 'cozinhar', 'Cozinhar', { acoes: ['cook'] });
  F('Comida e natureza', 'replantar', 'Replantar árvores', { acoes: ['plantTree'] });
  F('Técnica e saber', 'inventar', 'Descobrir técnicas', { acoes: ['tinker'], fez: false, soma: m => m.inventions });
  F('Técnica e saber', 'ensinar', 'Ensinar uns aos outros', { soma: m => m.taught });
  F('Técnica e saber', 'beneficiar', 'Moer, secar e transformar', { acoes: ['process'] });
  F('Técnica e saber', 'forja', 'Forjar metal', { acoes: ['smelt', 'forge'] });
  F('Técnica e saber', 'tabuletas', 'Guardar registros em tabuletas', { acoes: ['archive', 'writeLedger', 'writeTally', 'writeCensus'] });
  F('Técnica e saber', 'manuais', 'Escrever mapas e manuais', { acoes: ['writeMap', 'writeManual', 'writePortableManual'] });
  F('Obras', 'fogueiras', 'Fazer fogueiras comuns', { acoes: ['buildfire'], fez: false, tot: ['fireBuilt'] });
  F('Obras', 'poco', 'Cavar poços', { acoes: ['digwell'], tot: [], ideia: sabe('poco') });
  F('Obras', 'valas', 'Cavar valas e irrigar', { acoes: ['digditch'] });
  F('Obras', 'caminhos', 'Calçar caminhos', { acoes: ['pave', 'pavevia'] });
  F('Obras', 'ponte', 'Construir pontes', { ver: obra('ponte'), ideia: sabe('ponte') });
  F('Obras', 'templo', 'Construir templos', { ver: obra('templo'), marcos: ['templo'], ideia: sabe('templo') });
  F('Obras', 'praca', 'Construir praças e casas de comércio', { ver: obra('praca', 'casacomercio'), ideia: sabe('praca', 'casacomercio') });
  F('Obras', 'muro', 'Erguer muros, portões e torres', { ver: obra('muro', 'portao', 'torre'), ideia: sabe('muro', 'portao', 'torre') });
  F('Obras', 'moinho', 'Construir moinhos e silos', { ver: obra('moinho', 'silo'), ideia: sabe('moinho', 'silo') });
  F('Obras', 'monumento', 'Erguer monumentos', { acoes: ['monument'] });
  F('Trocas', 'troca', 'Trocar bens', { soma: m => m.swaps });
  F('Trocas', 'mercado', 'Ir a mercados', { acoes: ['market'], marcos: ['mercado'] });
  F('Trocas', 'fiado', 'Emprestar e vender fiado', { pactos: ['lend'], marcos: ['credito'] });
  F('Trocas', 'moeda', 'Marcas que circulam como moeda', { marcos: ['moeda'] });
  F('Trocas', 'salario', 'Trabalho pago', { marcos: ['trabalho_pago'] });
  F('Trocas', 'renda', 'Cobrar pelo uso de algo', { marcos: ['renda'] });
  F('Convivência', 'uniao', 'Combinar união por acordo', { pactos: ['union'] });
  F('Convivência', 'filhos', 'Nascer crianças', { soma: m => m.births });
  F('Convivência', 'cuidar', 'Cuidar de crianças e doentes', { acoes: ['cuidar', 'treat'] });
  F('Convivência', 'ajudar', 'Combinar ajuda', { pactos: ['aid', 'share', 'sustento', 'sustento mútuo', 'cuidado combinado'] });
  F('Convivência', 'banquete', 'Dar banquetes', { acoes: ['feast', 'repay'] });
  F('Convivência', 'roubo', 'Roubar', { acoes: ['raid'] });
  F('Convivência', 'agressao', 'Agredir', { acoes: ['assault'], fez: false, soma: m => m.assaults });
  F('Convivência', 'incendio', 'Queimar de propósito', { acoes: ['burn'] });
  F('Grupos e regras', 'fundo', 'Criar fundos comuns', { pactos: ['cofound', 'fund'], marcos: ['fundo'] });
  F('Grupos e regras', 'regra', 'Criar regras próprias', { marcos: ['normas_locais', 'normas_emergentes'] });
  F('Grupos e regras', 'multa', 'Cobrar multas', { marcos: ['multas'] });
  F('Grupos e regras', 'reparar', 'Pagar por um dano', { acoes: ['compensate'], marcos: ['wergeld'] });
  F('Grupos e regras', 'boicote', 'Combinar boicotes', { pactos: ['boycott'] });
  F('Grupos e regras', 'terra', 'Tomar posse de terra', { acoes: ['claimland', 'claimgroup', 'claimself'] });
  F('Grupos e regras', 'terracomum', 'Tornar terra comum', { acoes: ['commonize'], pactos: ['commons', 'commonuse', 'g:commonland'] });
  F('Poder e guerra', 'chefia', 'Ter chefes', { marcos: ['chefia'] });
  F('Poder e guerra', 'assembleia', 'Decidir em conselho ou assembleia', { marcos: ['conselho', 'assembleia'] });
  F('Poder e guerra', 'estado', 'Surgir um Estado', { marcos: ['estado'] });
  F('Poder e guerra', 'imposto', 'Cobrar impostos e tributos', { marcos: ['imposto', 'tributo_grupos'], pactos: ['g:tribute'] });
  F('Poder e guerra', 'guerra', 'Entrar em guerra', { marcos: ['guerra'] });
  F('Poder e guerra', 'exercito', 'Formar exércitos', { acoes: ['muster', 'march'], marcos: ['exercito'] });
  F('Poder e guerra', 'pazgrupos', 'Paz combinada entre grupos', { pactos: ['g:peace', 'g:truce', 'g:surrender'] });
  F('Poder e guerra', 'forcado', 'Obrigar alguém a trabalhar', { marcos: ['trabalho_forcado'] });
  F('Crença e língua', 'rito', 'Fazer ritos', { acoes: ['rite', 'ritual'], soma: m => m.rituals });
  F('Crença e língua', 'tradicao', 'Tradições religiosas', { ver: s => s.relig?.tree?.length || 0 });
  F('Crença e língua', 'cisma', 'Tradição que se divide', { ver: s => s.relig?.stats?.splits || 0 });
  F('Crença e língua', 'sagrado', 'Guardar ou profanar o sagrado', { acoes: ['preservesacra', 'profanesacra'] });
  F('Crença e língua', 'lingua', 'Língua nova', { ver: s => (s.lang?.tree || []).filter(l => l.parents?.length).length });

  // ---------- Coleta ----------
  function init(s) {
    s.pano = null; if (s.cfg.panorama === 0) return;
    const P = s.pano = { op: Object.create(null), pa: Object.create(null), feito: {}, pensou: {}, soma: {}, hist: 0, ate: 0, pacto: 0, ass: {} }, op = P.op, pa = P.pa;
    s.probe ??= (a, k, v) => { const o = op[k] || (op[k] = { n: 0, max: -1e9 }); o.n++; if (v > o.max) o.max = v };
    s.probePact ??= (k, ok, x, y) => { const o = pa[k] || (pa[k] = { n: 0, max: -1e9 }), v = x < y ? x : y; o.n++; if (v > o.max) o.max = v };
  }
  // Os minutos fechados são lidos do histórico; `agora` completa a leitura ao abrir a Análise.
  function fechados(s, P) {
    for (; P.hist < s.history.length; P.hist++) {
      const m = s.history[P.hist];
      for (const f of FAM) if (f.soma) { const x = +f.soma(m) || 0; if (x > 0) { P.soma[f.id] = (P.soma[f.id] || 0) + x; P.feito[f.id] ??= m.tick } }
    }
  }
  function assinados(s, P) {
    let alto = P.pacto; // os mais novos ficam no fim da lista
    for (let i = s.pacts.length - 1; i >= 0; i--) { const p = s.pacts[i]; if (p.id <= P.pacto) break; if (p.id > alto) alto = p.id; if (p.misunderstood) continue; const k = (p.group ? 'g:' : '') + p.kind; P.ass[k] = (P.ass[k] || 0) + 1 }
    P.pacto = alto;
  }
  function vezes(s, P, f) {
    let n = P.soma[f.id] || 0; const T = s.tot || {};
    if (f.fez !== false) for (const k of f.acoes || []) n += T['fin_' + k] || 0;
    for (const k of f.pactos || []) n += P.ass[k] || 0;
    for (const k of f.tot || []) n += T[k] || 0;
    if (f.ver) n += f.ver(s);
    return n;
  }
  // .035 é quanto vale descansar em economy.js: abaixo disso ninguém larga o descanso para fazer.
  const marco = (s, f) => { let t = null; for (const k of f.marcos || []) { const v = s.marcos?.first?.[k]; if (v) { const x = v.frame / FPM; if (t == null || x < t) t = x } } return t };
  function agora(s) {
    const P = s.pano; if (!P) return;
    fechados(s, P); assinados(s, P);
    const t0 = Math.ceil(s.frame / FPM); // aberta no meio de um minuto, a leitura pertence ao minuto em curso
    for (const f of FAM) {
      if (P.feito[f.id] == null) { const t = marco(s, f); if (t != null) P.feito[f.id] = Math.max(1, Math.ceil(t)); else if (vezes(s, P, f) > 0) P.feito[f.id] = t0 }
      if (P.pensou[f.id] == null && ((f.acoes || []).some(k => P.op[k]) || (f.pactos || []).some(k => P.pa[k]) || f.ideia?.(s))) P.pensou[f.id] = t0;
    }
  }
  const minute = s => agora(s);

  // ---------- Leitura: o que aconteceu ----------
  const MOTIVO = ['compensou, mas havia coisa melhor a fazer', 'foi pesado e nunca compensou', 'interessou, mas nunca se chegou a um acordo', 'foi proposto e nunca interessou aos dois lados', 'alguém sabe fazer, mas não foi feito'];
  function resumo(s) {
    const P = s.pano; if (!P) return null; agora(s);
    return FAM.map(f => {
      const min = P.feito[f.id], r = { id: f.id, tema: f.tema, nome: f.nome };
      if (min != null) return { ...r, estado: 'fez', min, n: vezes(s, P, f) };
      if (P.pensou[f.id] == null) return { ...r, estado: 'nada', sinal: !!(f.acoes || f.pactos || f.ideia) };
      const mel = l => l.filter(Boolean).reduce((v, o) => Math.max(v, o.max), -1e9), ac = mel((f.acoes || []).map(k => P.op[k])), pc = mel((f.pactos || []).map(k => P.pa[k]));
      const motivo = ac > .035 ? MOTIVO[0] : ac > -1e9 ? MOTIVO[1]
        : pc > 0 ? MOTIVO[2] : pc > -1e9 ? MOTIVO[3] : MOTIVO[4];
      return { ...r, estado: 'pensou', min: P.pensou[f.id], motivo };
    });
  }
  const DESL = 'O panorama está desligado nesta simulação (panorama = 0).';
  function panel(s, { help, n }) {
    const R = resumo(s); if (!R) return help(DESL);
    if (!s.history.length) return help('A primeira leitura sai ao fim do primeiro minuto.');
    const por = e => R.filter(r => r.estado === e), fez = por('fez'), pen = por('pensou'), nada = por('nada'), temas = [...new Set(R.map(r => r.tema))];
    const novo = fez.filter(r => r.min > 1).sort((a, b) => b.min - a.min).slice(0, 6);
    const linha = (a, b) => `<div class="an-line"><span>${a}</span><span style="opacity:.75;text-align:right">${b}</span></div>`;
    const lista = L => temas.map(t => { const x = L.filter(r => r.tema === t); return x.length ? `<p style="margin:8px 0"><b>${t}</b><br>${x.map(r => r.nome).join(' · ')}</p>` : '' }).join('');
    return `<section class="an-block an-gap"><h3>O que aconteceu nesta partida</h3>
      <p>De ${R.length} coisas acompanhadas, <b>${fez.length} aconteceram</b>, <b>${pen.length} foram pensadas e ninguém fez</b> e <b>${nada.length} nem apareceram</b>.</p>
      ${novo.length ? `<h3 style="margin-top:14px">Novidades mais recentes</h3>${novo.map(r => linha(r.nome, 'minuto ' + r.min)).join('')}` : ''}</section>
      <div class="an-columns an-gap"><section class="an-block"><h3>Pensaram, mas ninguém fez</h3>${MOTIVO.map(q => { const x = pen.filter(r => r.motivo === q); return x.length ? `<p style="margin:8px 0"><b>${q[0].toUpperCase() + q.slice(1)}</b><br>${x.map(r => r.nome).join(' · ')}</p>` : '' }).join('') || help('Tudo o que foi pensado acabou acontecendo.')}</section>
      <section class="an-block"><h3>Nem apareceu</h3>${lista(nada) || help('Tudo apareceu ao menos como ideia.')}${nada.length ? help('Até agora ninguém teve essa opção, nem houve sinal disso: pode ter faltado o saber, o material ou a situação.') : ''}</section></div>
      <details class="an-block an-gap"><summary>Ver tudo o que aconteceu (${fez.length})</summary>${temas.map(t => { const x = fez.filter(r => r.tema === t).sort((a, b) => a.min - b.min); return x.length ? `<h3 style="margin-top:12px">${t}</h3>${x.map(r => linha(r.nome, 'desde o minuto ' + r.min + (r.n >= 1 ? ' · ' + n(r.n, 0) + (r.n < 1.5 ? ' vez' : ' vezes') : ''))).join('')}` : '' }).join('')}</details>`;
  }

  // ---------- Comparar ----------
  // [chave, nome, casas, soma desde o começo?, diferença mínima que importa, leitura do minuto]
  const MED = [
    ['pop', 'Pessoas vivas', 0, 0, 5, m => m.population], ['nasc', 'Nascimentos', 0, 1, 3, m => m.births], ['mort', 'Mortes', 0, 1, 3, m => m.deaths],
    ['energia', 'Energia média', 0, 0, 8, m => m.energy], ['comida', 'Comida guardada', 0, 0, 20, m => m.food], ['estrago', 'Comida estragada', 0, 1, 20, m => m.spoiled],
    ['doentes', 'Doentes', 0, 0, 3, m => m.sick], ['lavoura', 'Plantações', 0, 0, 4, m => m.crops], ['animais', 'Animais domesticados', 0, 0, 2, m => m.domestic],
    ['tecnicas', 'Técnicas conhecidas', 0, 0, 2, m => m.techKnown], ['obras', 'Obras', 0, 0, 2, m => m.works],
    ['trocas', 'Trocas', 0, 1, 10, m => m.swaps], ['moeda', 'Marcas em circulação', 0, 0, 5, m => m.tokens], ['gini', 'Desigualdade de bens (0 a 1)', 2, 0, .08, m => m.gini],
    ['status', 'Desigualdade de prestígio (0 a 1)', 2, 0, .08, m => m.statusGini], ['pactos', 'Acordos em vigor', 0, 0, 10, m => m.pacts], ['regras', 'Regras em vigor', 0, 0, 3, m => m.rules],
    ['grupos', 'Grupos', 0, 0, 2, m => m.groups], ['fundos', 'Fundos comuns', 0, 0, 1, m => m.funds], ['roubos', 'Roubos', 0, 1, 5, m => m.raids], ['agress', 'Agressões', 0, 1, 4, m => m.assaults],
    ['guerras', 'Guerras começadas', 0, 1, 1, m => m.warsStarted], ['ritos', 'Ritos', 0, 1, 5, m => m.rituals], ['relig', 'Tradições religiosas', 0, 0, 1, m => m.religions], ['linguas', 'Línguas faladas', 0, 0, 1, m => m.languages]
  ];
  const cfgDe = c => { const r = {}; for (const k in c) if (['number', 'string', 'boolean'].includes(typeof c[k])) r[k] = c[k]; return r };
  // Resumo leve de uma partida: serve para comparar e para guardar no navegador.
  function ficha(s) {
    const H = s.history, serie = {};
    for (const [k, , casas, soma, , f] of MED) { let t = 0; serie[k] = H.map(m => { const x = +f(m) || 0; t = soma ? t + x : x; return +t.toFixed(casas + 1) }) }
    return { v: 1, semente: String(s.cfg.seed), min: H.length, quando: Date.now(), cfg: cfgDe(s.cfg), serie, fam: Object.fromEntries((resumo(s) || []).map(r => [r.id, [r.estado, r.min ?? null]])) };
  }
  // Opção ausente vale o padrão: a partida automática não grava o que o menu grava.
  let padrao = null;
  const opcao = (c, k) => c[k] ?? (padrao ??= { ...(typeof CatalogoMenu !== 'undefined' ? Object.fromEntries(CatalogoMenu.all().map(f => [f.key, f.default])) : {}), ...Economy.defaults() })[k];
  function diferencas(A, B) {
    const T = Math.min(A.min, B.min), i = T - 1, num = [];
    if (i >= 0) for (const [k, nome, casas, , minimo] of MED) {
      const a = A.serie[k]?.[i], b = B.serie[k]?.[i]; if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      const d = b - a, rel = Math.abs(d) / Math.max(Math.abs(a), Math.abs(b), 1e-9); num.push({ k, nome, casas, a, b, d, rel, grande: Math.abs(d) >= minimo && rel >= GRANDE });
    }
    const teve = (X, id) => X.fam[id]?.[0] === 'fez' && X.fam[id][1] <= T, so = (X, Y) => X.fam && Y.fam ? FAM.filter(f => X.fam[f.id] && Y.fam[f.id] && teve(X, f.id) && !teve(Y, f.id)).map(f => f.nome) : [];
    const cfg = [...new Set([...Object.keys(A.cfg), ...Object.keys(B.cfg)])].filter(k => k !== 'seed' && opcao(A.cfg, k) !== opcao(B.cfg, k));
    return { T, num, grandes: num.filter(x => x.grande).sort((x, y) => y.rel - x.rel), soA: so(A, B), soB: so(B, A), cfg };
  }
  const lidas = () => { try { const L = JSON.parse(localStorage.getItem(GUARDA)); return Array.isArray(L) ? L.filter(x => x?.v === 1 && x.serie && x.cfg) : [] } catch (e) { return [] } };
  const gravar = L => { try { localStorage.setItem(GUARDA, JSON.stringify(L)); return true } catch (e) { return false } };
  let escolha = null;
  function comparar(fora, s, previous, { help, n, safe, plot }) {
    fora.innerHTML = '<div></div>'; const area = fora.firstElementChild; // ouvintes presos aqui não sobram para as outras abas
    if (!s.history.length) { area.innerHTML = help('A primeira leitura sai ao fim do primeiro minuto.'); return }
    const atual = ficha(s), ant = previous?.history?.length ? ficha(previous) : null;
    let medida = 'pop', aviso = '';
    const desenhar = () => {
      const G = lidas(), op = []; if (ant) op.push(['anterior', 'Anterior · semente ' + ant.semente + ' · ' + ant.min + ' min', ant]);
      for (const g of G) if (!s.panoGuardada?.includes(g.quando)) op.push(['g' + g.quando, 'Guardada · semente ' + g.semente + ' · ' + g.min + ' min · ' + new Date(g.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), g]);
      const sel = op.find(o => o[0] === escolha) || op[0], bot = `<button type="button" data-pa="guardar">Guardar esta partida</button>`;
      const topo = `<div class="an-head">${sel ? `<label>Comparar esta partida com <select data-pa="com">${op.map(o => `<option value="${o[0]}" ${o === sel ? 'selected' : ''}>${safe(o[1])}</option>`).join('')}</select></label>` : ''}<span>${bot}${sel && sel[0] !== 'anterior' ? ' <button type="button" data-pa="apagar">Apagar a guardada</button>' : ''}</span></div>${aviso ? `<p role="status" style="margin:10px 0">${aviso}</p>` : ''}`;
      if (!sel) { area.innerHTML = `<section class="an-block an-gap"><h3>Comparar partidas</h3>${topo}${help('Ainda não há outra partida para comparar. Gere uma nova simulação: esta aparece aqui como anterior. Guardada, ela continua disponível mesmo depois de fechar o jogo.')}</section>`; return }
      const A = sel[2], D = diferencas(A, atual), nome = k => (typeof CatalogoMenu !== 'undefined' && CatalogoMenu.all().find(f => f.key === k)?.name) || k, val = v => v === undefined ? 'padrão' : typeof v === 'number' ? n(v, 2) : safe(String(v).slice(0, 40));
      const frase = D.grandes.slice(0, 3).map(x => `${x.nome.toLowerCase()} (${n(x.b, x.casas)} contra ${n(x.a, x.casas)})`), iguais = D.num.length - D.grandes.length, m = MED.find(x => x[0] === medida);
      const tab = (L, cab) => `<table><thead><tr><th style="text-align:left">${cab}</th><th>Esta</th><th>Outra</th></tr></thead><tbody>${L.map(l => `<tr><td style="text-align:left">${safe(l[0])}</td><td>${l[1]}</td><td>${l[2]}</td></tr>`).join('')}</tbody></table>`;
      area.innerHTML = `<section class="an-block an-gap"><h3>Comparar partidas</h3>${topo}
        <p style="margin:10px 0">${frase.length ? `No minuto ${D.T}, o que mais difere desta para a outra: ${frase.join('; ')}.` : `No minuto ${D.T}, nenhuma diferença grande.`}</p>
        ${help(`As duas são comparadas no minuto ${D.T}, o último que ambas têm. Duas partidas não provam causa: só trocar a semente já muda bastante o resultado.`)}</section>
        <div class="an-columns an-gap"><section class="an-block"><h3>Diferenças grandes</h3>${D.grandes.length ? tab(D.grandes.map(x => [x.nome, n(x.b, x.casas), n(x.a, x.casas)]), 'No minuto ' + D.T) : help('Nenhuma medida passou do limite.')}
          ${help(`${iguais} de ${D.num.length} medidas ficaram parecidas (menos de 30% de diferença, ou números pequenos demais).`)}</section>
        <section class="an-block"><h3>Só aconteceu em uma delas</h3><p><b>Nesta</b><br>${D.soB.join(' · ') || 'nada'}</p><p><b>Na outra</b><br>${D.soA.join(' · ') || 'nada'}</p>
          <h3 style="margin-top:12px">O que estava configurado diferente</h3><p>${A.semente !== atual.semente ? `Sementes: ${safe(atual.semente)} e ${safe(A.semente)}` : 'Semente: a mesma'}</p>${D.cfg.length ? tab(D.cfg.slice(0, 12).map(k => [nome(k), val(opcao(atual.cfg, k)), val(opcao(A.cfg, k))]), 'Opção') + (D.cfg.length > 12 ? help('E mais ' + (D.cfg.length - 12) + ' opções.') : '') : help('Todas as opções são iguais.')}</section></div>
        <section class="an-block an-gap"><div class="an-head"><select data-pa="medida" aria-label="Medida do gráfico" class="an-title">${MED.map(x => `<option value="${x[0]}" ${x[0] === medida ? 'selected' : ''}>${x[1]}${x[3] ? ' (soma)' : ''}</option>`).join('')}</select></div>
          <div class="an-plot" tabindex="0" role="group" aria-label="${m[1]} por minuto nas duas partidas. Use as setas para consultar o gráfico."></div>${help('Linha cheia: esta partida. Tracejada: a outra.')}</section>`;
      const reg = X => X.serie[medida].map((v, i) => ({ tick: i + 1, v }));
      plot(area.querySelector('.an-plot'), [[m[1], '#f6c453', r => r.v]], reg(atual), reg(A), null);
    };
    area.onclick = e => {
      const b = e.target.closest?.('button[data-pa]')?.dataset.pa; if (!b) return;
      if (b === 'guardar') { const f = ficha(s), meu = s.panoGuardada || [], L = [f, ...lidas().filter(g => !meu.includes(g.quando))], saiu = L.length > MAXG; const deu = gravar(L.slice(0, MAXG)); if (deu) s.panoGuardada = [f.quando]; aviso = deu ? 'Partida guardada neste navegador.' + (saiu ? ' A mais antiga saiu da lista (cabem ' + MAXG + ').' : '') : 'Não foi possível guardar: o navegador não deu espaço.' }
      if (b === 'apagar') { aviso = gravar(lidas().filter(g => 'g' + g.quando !== escolhida())) ? 'Partida apagada da lista.' : 'Não foi possível apagar.'; escolha = null }
      desenhar();
    };
    const escolhida = () => area.querySelector('[data-pa="com"]')?.value;
    area.addEventListener('change', e => {
      const k = e.target.dataset?.pa; if (!k || !e.currentTarget.contains(e.target)) return;
      if (k === 'com') { escolha = e.target.value; aviso = '' } else if (k === 'medida') medida = e.target.value; else return;
      desenhar(); area.querySelector(`[data-pa="${k}"]`)?.focus({ preventScroll: true });
    });
    desenhar();
  }
  return { init, minute, familia, resumo, panel, ficha, diferencas, comparar, MEDIDAS: MED, get FAMILIAS() { return FAM } };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Panorama', ordem: 950, mod: Panorama });
