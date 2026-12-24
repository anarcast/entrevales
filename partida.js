/* partida.js — Condições de partida por pessoa (Menu E5, #566, parte 1).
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
   (semente + '-partida'), sem gastar o sorteio do mundo. Nenhum bem é dado aqui; nada entra ou sai da contabilidade.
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
  (globalThis.EntrevalesMenu ??= []).push(...CAMPOS);

  const d = (s, k) => Number(s.cfg[k]) || 0;
  function init(s) {
    const c = s.cfg, ativos = CAMPOS.filter(f => f.key !== 'knowledgeZero' && d(s, f.key) !== 0);
    if (!ativos.length) return;
    const T = s.tot ??= {};
    T.partidaCampos = ativos.length;
    const vivos = s.agents.filter(a => !a.dead);
    const fu = d(s, 'inicioFuturo'), ri = d(s, 'inicioRisco'), fe = d(s, 'inicioFe');
    for (const a of vivos) {
      if (fu && a.strategy) a.strategy.discipline = clamp((a.strategy.discipline ?? .5) + fu);
      if (ri && a.boldness != null) a.boldness = Math.max(.05, a.boldness * (1 + ri));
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
  return { init, CAMPOS };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Partida', ordem: 900, mod: Partida });
