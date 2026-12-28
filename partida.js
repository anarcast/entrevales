/* partida.js — Condições de partida por pessoa (Menu E5, #566).
   Põe campos no menu (globalThis.EntrevalesMenu, lido por catalogo-menu.js) e os aplica uma vez, no início da partida,
   depois que moral.js, relig.js e works.js criaram os traços de cada pessoa. Só mexe em pessoas, saberes e crenças:
   nunca cria Estado, mercado ou regime.
   • Trabalho e saber: começar sem receitas (cfg.knowledgeZero, que já existia no motor e não aparecia) e parte dos adultos
     que começa sabendo escrever (inicioEscrita: a.writing_system e fala 5, como nos cenários de teste).
   • Temperamento: desloca, para todos, a disciplina para planos longos (strategy.discipline), a ousadia (boldness, ×(1+d))
     e a aversão à desigualdade (moralVec.equality).
   • Crença e moral: desloca a fé (a.faith), os cinco fundamentos morais (moralVec) e três eixos da religião (religVec:
     deuses que vigiam a moral, proselitismo, natureza sagrada). Cada pessoa continua diferente: soma-se d ao valor dela.
   Tudo em 0 (o padrão) não toca em nada: a partida é a mesma de hoje. Quem escreve é sorteado por um gerador próprio
   (semente + '-partida'), sem gastar o sorteio do mundo.
   • Técnicas escolhidas (inicioTec_*): todos os adultos já sabem cada uma das marcadas, além do que saberiam por acaso.
     Com "Começar sem receitas", sabem só as marcadas.
   • Preferência pelos seus (inicioSeus): diminui o quanto cada pessoa aceita estranhos (a.cul[5]).
   • Grupos: cfg.groups[i].inicio = {comida, madeira, pedra, lanca (por adulto), fala, fe, moral_*, relig_*, tec:[chaves]} e
     cfg.groups[j].rel[i] (i<j), de -1 (rixa: rancor, laços ruins e rixa entre os grupos) a 1 (aliados: laços e boa fama).
     Nenhuma guerra, pacto ou aliança é criada: isso continua a ser decidido por eles.
   Reservas entram antes da primeira medida (economy.js, create), como estoque inicial do mundo: a conta fecha sem lançamento.
   Traços entre 0 e 1 ficam presos a [0, 1]. */
var Partida = (() => {
  'use strict';
  const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x));
  const desloca = (key, tab, name, help, family) => ({ key, tab, name, type: 'range', unit: '%', family, min: -.5, max: .5, step: .05, default: 0, help: help + ' Zero mantém como hoje.' });
  const MORAL = [['reciprocity', 'Reciprocidade'], ['honor', 'Honra'], ['purity', 'Pureza'], ['equality', 'Igualdade'], ['obedience', 'Obediência']];
  const RELIG = [['moralizing', 'Deuses que vigiam a moral'], ['proselytism', 'Proselitismo'], ['eco_sacred', 'Natureza sagrada']];
  const CAMPOS = [
    { key: 'knowledgeZero', tab: 'trabalho', name: 'Começar sem receitas', type: 'toggle', unit: '?', family: 'saber', numeric: true, default: 0,
      help: 'Ligado, ninguém sabe nenhuma técnica no início: tudo tem de ser descoberto. Desligado, cada um sabe algumas, como hoje.' },
    { key: 'inicioEscrita', tab: 'trabalho', name: 'Adultos que sabem escrever', type: 'range', unit: '%', family: 'saber', min: 0, max: 1, step: .05, default: 0,
      help: 'Parte dos adultos que começa sabendo escrever, sorteada. Zero é como hoje: a escrita tem de surgir.' },
    desloca('inicioFuturo', 'temperamento', 'Valorizar o futuro', 'Soma à disciplina de cada pessoa para planos de longo prazo.', 'temperamento'),
    desloca('inicioRisco', 'temperamento', 'Gosto pelo risco', 'Multiplica a ousadia de cada pessoa por 1 + o valor.', 'temperamento'),
    desloca('inicioDesigual', 'temperamento', 'Aversão à desigualdade', 'Soma ao peso que cada pessoa dá à igualdade.', 'temperamento'),
    desloca('inicioFe', 'crenca', 'Força da crença', 'Soma à fé de cada pessoa.', 'crenca'),
    ...MORAL.filter(([k]) => k !== 'equality').map(([k, n]) => desloca('inicioMoral_' + k, 'crenca', 'Moral: ' + n.toLowerCase(), 'Soma ao peso que cada pessoa dá a este fundamento moral.', 'moral')),
    ...RELIG.map(([k, n]) => desloca('inicioRelig_' + k, 'crenca', n, 'Desloca este eixo da religião de cada pessoa.', 'crenca'))
  ];
  const TECNICAS = [['secar', ['f'], 'Secar frutas'], ['secar', ['m'], 'Secar carne'], ['assar', ['m'], 'Assar carne'], ['assar', ['p'], 'Assar peixe'],
    ['defumar', ['m'], 'Defumar carne'], ['defumar', ['p'], 'Defumar peixe'], ['moldar', ['a'], 'Moldar argila'], ['trancar', ['j'], 'Trançar junco'],
    ['amarrar', ['w', 'j'], 'Amarrar madeira com junco'], ['carbonizar', ['w'], 'Fazer carvão']]
    .map(([op, ins, name]) => ({ id: op + '_' + ins.join(''), op, ins, name }));
  CAMPOS.push(desloca('inicioSeus', 'temperamento', 'Preferência pelos seus', 'Diminui o quanto cada pessoa aceita estranhos.', 'temperamento'),
    ...TECNICAS.map(t => ({ key: 'inicioTec_' + t.id, tab: 'trabalho', name: t.name, type: 'toggle', unit: '?', family: 'tecnica', numeric: true, default: 0,
      help: 'Todos os adultos já sabem no início.' })));
  CAMPOS.push({ key: 'heresia', tab: 'crenca', name: 'Heresia e dissidentes', type: 'toggle', unit: '?', family: 'crenca', numeric: true, default: 1,
    help: 'Ligado, um templo com clero pode punir quem se afasta do credo, se esse credo vigia a moral. Desligado, ninguém é punido por isso.' });
  // Campos de cada grupo. t: 'num' (por adulto) ou 'desl' (soma ao valor de cada pessoa).
  const GRUPO = [['comida', 'Comida por adulto', 'num', 8], ['madeira', 'Madeira por adulto', 'num', 8], ['pedra', 'Pedra por adulto', 'num', 8], ['lanca', 'Lanças de madeira por adulto', 'num', 2],
    ['fe', 'Força da crença', 'desl'], ...MORAL.map(([k, n]) => ['moral_' + k, n, 'desl']), ...RELIG.map(([k, n]) => ['relig_' + k, n, 'desl'])]
    .map(([k, name, t, max]) => ({ k, name, t, max: max ?? .5, min: t === 'num' ? 0 : -.5 }));
  const BEM = { comida: 'f', madeira: 'w', pedra: 's', lanca: 'lw' };
  (globalThis.EntrevalesMenu ??= []).push(...CAMPOS);

  const d = (s, k) => Number(s.cfg[k]) || 0;
  function ensina(s, as, id) {
    const t = TECNICAS.find(x => x.id === id), G = s.econ.GOODS;
    if (!t || !Technic.OPS[t.op]?.need(...t.ins.map(k => G[k].props || {}))) return;
    const r = Technic.recipe(s, t.op, t.ins, null, true); if (r) for (const a of as) Technic.learn(s, a, r, null, true);
  }
  // Remover o grupo i do menu: as relações dos que vêm depois mudam de lugar.
  function tiraGrupo(grupos, i) { grupos.splice(i, 1); for (let j = i; j < grupos.length; j++) grupos[j].rel?.splice(i, 1) }
  function confere(g, i) {
    const erro = m => { throw new Error('Grupo ' + (i + 1) + ': ' + m) }, I = g.inicio, num = (v, a, b) => v == null || Number.isFinite(v) && v >= a && v <= b;
    if (I != null) {
      if (typeof I !== 'object' || Array.isArray(I)) erro('"inicio" precisa ser um objeto.');
      for (const f of GRUPO) if (!num(I[f.k], f.min, f.max)) erro('"' + f.k + '" precisa estar entre ' + f.min + ' e ' + f.max + '.');
      if (!num(I.fala, 1, 5)) erro('"fala" precisa estar entre 1 e 5.');
      if (I.tec != null && (!Array.isArray(I.tec) || I.tec.some(x => !TECNICAS.some(t => t.id === x)))) erro('há uma técnica desconhecida.');
    }
    if (g.rel != null && (!Array.isArray(g.rel) || g.rel.length > i || g.rel.some(v => !num(v, -1, 1)))) erro('"rel" precisa ter um valor de -1 a 1 para cada grupo anterior.');
  }
  function grupos(s) {
    const defs = s.cfg.groups || [];
    if (!defs.some(g => g.inicio && Object.keys(g.inicio).length || g.rel?.some(v => v))) return;
    const T = s.tot ??= {}, gente = defs.map((_, i) => { const g = s.groups.find(x => x.initial && x.def === i); return g ? g.members.map(id => s.all[id]).filter(a => a && !a.dead) : [] });
    defs.forEach((g, i) => {
      const I = g.inicio; if (!I) return;
      const ad = gente[i].filter(a => a.adult);
      for (const a of gente[i]) {
        if (I.fe && a.faith != null) a.faith = clamp(a.faith + I.fe);
        if (a.moralVec) for (const [k] of MORAL) { const x = I['moral_' + k]; if (x) a.moralVec[k] = clamp(a.moralVec[k] + x) }
        if (a.religVec) for (const [k] of RELIG) { const x = I['relig_' + k]; if (x) a.religVec[k] = clamp(a.religVec[k] + x) }
      }
      for (const a of ad) {
        if (I.fala) a.langSkill = I.fala;
        for (const k in BEM) { const n = k === 'lanca' ? Math.floor(I[k] || 0) : I[k] || 0; if (n > 0) { const c = k === 'lanca' ? a.stock : a.cave.stock; c[BEM[k]] = (c[BEM[k]] || 0) + n; T.partidaBens = (T.partidaBens || 0) + n } }
      }
      for (const id of I.tec || []) ensina(s, ad, id);
    });
    defs.forEach((g, j) => (g.rel || []).forEach((v, i) => {
      const A = gente[i], B = gente[j]; if (!v || i >= j || !A?.length || !B.length) return;
      T.partidaRelacoes = (T.partidaRelacoes || 0) + 1;
      if (v < 0) { const key = Social.key2(A[0].group, B[0].group); s.feuds.set(key, (s.feuds.get(key) || 0) - 2 * v) }
      for (const a of A) for (const b of B) {
        if (!a.adult || !b.adult) continue;
        Social.tie(a, b, (v < 0 ? .8 : .5) * v);
        if (v < 0) { Social.grudge(a, b.id, -.5 * v); Social.grudge(b, a.id, -.5 * v) }
        else { Social.observe(s, a, b.id, true, v); Social.observe(s, b, a.id, true, v) }
      }
    }));
  }
  function init(s) {
    grupos(s);
    const c = s.cfg, ativos = CAMPOS.filter(f => f.key.startsWith('inicio') && d(s, f.key) !== 0);
    if (!ativos.length) return;
    const T = s.tot ??= {};
    T.partidaCampos = ativos.length;
    const vivos = s.agents.filter(a => !a.dead);
    const fu = d(s, 'inicioFuturo'), ri = d(s, 'inicioRisco'), fe = d(s, 'inicioFe'), seus = d(s, 'inicioSeus');
    for (const t of TECNICAS) if (d(s, 'inicioTec_' + t.id)) ensina(s, vivos.filter(a => a.adult), t.id);
    for (const a of vivos) {
      if (fu && a.strategy) a.strategy.discipline = clamp((a.strategy.discipline ?? .5) + fu);
      if (ri && a.boldness != null) a.boldness = Math.max(.05, a.boldness * (1 + ri));
      if (seus && a.cul) a.cul[5] = clamp(a.cul[5] - seus);
      if (fe && a.faith != null) a.faith = clamp(a.faith + fe);
      if (a.moralVec) for (const [k] of MORAL) {
        const x = k === 'equality' ? d(s, 'inicioDesigual') : d(s, 'inicioMoral_' + k);
        if (x) a.moralVec[k] = clamp(a.moralVec[k] + x);
      }
      if (a.religVec) for (const [k] of RELIG) { const x = d(s, 'inicioRelig_' + k); if (x) a.religVec[k] = clamp(a.religVec[k] + x) }
    }
    const esc = clamp(d(s, 'inicioEscrita'));
    if (esc > 0) {
      const rng = World.random(c.seed + '-partida'), adultos = vivos.filter(a => a.adult);
      let n = 0;
      for (const a of adultos) if (rng() < esc) { a.writing_system = true; a.langSkill = 5; n++ }
      T.partidaEscrevem = n;
    }
  }
  return { init, CAMPOS, GRUPO, TECNICAS, confere, tiraGrupo };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Partida', ordem: 900, mod: Partida });
