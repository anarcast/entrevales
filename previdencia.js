/* previdencia.js — Previdência e normas sobre idosos e doentes. Nada vale de saída: quem usa um fundo, um grupo ou os súditos de um Estado
   VOTAM cada norma, de tempos em tempos, e podem revogá-la depois. Cada um vota pela própria situação (idade, doença, sequela, quem o ampara),
   pelos parentes e próximos que precisam, pelo gosto pela partilha (cul[3]) e contra o que lhe custaria.
   Por que custa menos que um pacto: uma votação vale para todos os presentes, sem barganha nem cobrança par a par, e a condição (ser velho
   ou estar doente) se vê sem conferir. Quem não tem grupo também pode abrir um fundo com parentes e próximos quando algum deles precisa.
   Normas:
     acesso      (fundo) velho ou doente com fome saca uma ração mesmo sem a contribuição mínima nem a cota do regime do fundo;
                 'universal' vale para qualquer usuário; 'contributivo' só para quem já pôs algo naquele fundo;
     prioridade  (fundo, grupo) na redistribuição, velhos e doentes com pouca comida vêm primeiro;
     contribuir  (fundo, grupo, Estado) parte da colheita de comida vai ao fundo (norma 'deposit' comum, cumprida ou não como as outras);
     repartir    (grupo, Estado) parte da reserva vai a velho ou doente sem comida (norma 'aid' comum): previdência sem fundo;
     pensao      (Estado) o governante paga ração a súdito velho ou doente sem comida, do que tem.
   A comida só muda de dono (conservação intacta). Sem s.rng. cfg.previdencia=0 desliga tudo.
   Medidas: s.tot.prevVotos, prevAdota, prevRevoga, prevRacao, prevPensao, prevPrioridade, prevFundoCirculo. */
var Previdencia = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, CADA = 6, RACAO = .8;
  const on = s => s.cfg.previdencia !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const clamp = x => min(1, max(0, x));
  const food = (s, a) => s.econ.foodOf(a.stock) + (a.cave ? s.econ.foodOf(a.cave.stock) : 0);
  const mal = a => max(typeof Health !== 'undefined' ? Health.sick(a) : 0, a.pcd || 0);
  const vuln = (s, a) => Life.senescence(a) >= .3 || mal(a) >= .3;
  // Quanto a pessoa espera precisar: o que já sente hoje ou a idade que se aproxima, menos o amparo que tem.
  const risco = (s, a) => clamp(max(1.5 * Life.senescence(a), (a.age - 25) / 25 * .5, mal(a))) * (1 - .6 * Life.careSupport(s, a));
  function proximos(s, a) {
    let v = 0;
    for (const b of s.agents) if (b !== a && !b.dead && vuln(s, b) && (Life.kin(a, b) || (a.ties?.get(b.id) || 0) >= .5)) v = max(v, 1 - .5 * Life.careSupport(s, b));
    return v * (a.solidarity ?? .5);
  }
  const contribuiu = (a, f) => { const L = a.ledger?.[f.id]?.sum; for (const k in L || {}) if (L[k] > 0) return true; return false };
  const NOMES = {
    acesso: { universal: 'ração do fundo para todo velho ou doente com fome', contributivo: 'ração do fundo para o velho ou doente que já contribuiu' },
    prioridade: 'velhos e doentes recebem primeiro na partilha', contribuir: 'parte da colheita vai ao fundo',
    repartir: 'parte da reserva vai a velho ou doente sem comida', pensao: 'o governante paga ração a velho ou doente sem comida'
  };

  // Voto de uma pessoa numa norma de sim ou não (>0 é sim). 'n' é a fração de velhos e doentes entre os votantes.
  function utilidade(s, a, norma, r, k, n) {
    const apto = !vuln(s, a), aperto = food(s, a) < 2 ? .15 : 0, igual = (a.cul?.[3] ?? .5) - .5;
    switch (norma) {
      case 'prioridade': return r + .5 * k + .3 * igual - .25 - (apto ? aperto : 0);
      case 'contribuir': return .9 * r + .6 * k + .3 * igual - (apto ? .2 + aperto : 0);
      case 'repartir': return r + .8 * k + .3 * igual + .1 * (a.solidarity ?? .5) - (apto ? .25 + aperto + .2 * n : 0);
      case 'pensao': return r + .6 * k + .2 * (a.cul?.[4] ?? .5) - .2 - .2 * n;
    }
    return 0;
  }
  // Peso do voto: 1 mais a deferência de partilha que os outros votantes dão à pessoa (como em partilha.js).
  const peso = (V, b) => { let w = 1; for (const o of V) w += o.defer?.partilha?.get(b.id) || 0; return w };
  function maioria(V, W, fn, quorum) {
    let sim = 0, tot = 0; V.forEach((a, i) => { tot += W[i]; if (fn(a) > 0) sim += W[i] });
    return sim > tot * quorum;
  }
  function avisa(s, corpo, texto, x, y) { s.emit('give', null, corpo + ' ' + texto + '.', 1, x, y) }

  // ---------- Votações ----------
  function votaSimples(s, C, norma, V, W, D, n, quorum, onde) {
    const sim = maioria(V, W, a => { const d = D.get(a.id); return utilidade(s, a, norma, d.r, d.k, n) }, quorum);
    tally(s, 'prevVotos');
    if (sim === !!C.normas[norma]) return;
    if (sim) { C.normas[norma] = true; tally(s, 'prevAdota'); avisa(s, C.nome, 'aprovou: ' + NOMES[norma], onde?.x, onde?.y) }
    else { delete C.normas[norma]; tally(s, 'prevRevoga'); avisa(s, C.nome, 'revogou: ' + NOMES[norma], onde?.x, onde?.y) }
  }
  // Acesso ao fundo: três saídas (nenhuma, universal, contributivo), vence a de maior peso.
  function votaAcesso(s, C, f, V, W, D, n) {
    const score = { nenhum: 0, universal: 0, contributivo: 0 };
    V.forEach((a, i) => {
      const { r, k } = D.get(a.id), apto = !vuln(s, a), pos = contribuiu(a, f), igual = (a.cul?.[3] ?? .5) - .5, aperto = food(s, a) < 2 ? .15 : 0;
      const u = { nenhum: 0, universal: r + .6 * k + .3 * igual - (apto ? .1 + .35 * n + aperto : 0), contributivo: (pos ? r : .3 * r) + .3 * k - .2 * igual - (apto ? .05 + .15 * n + .5 * aperto : 0) };
      let best = 'nenhum'; for (const c in u) if (u[c] > u[best]) best = c;
      score[best] += W[i];
    });
    let win = C.normas.acesso || 'nenhum'; for (const c in score) if (score[c] > score[win]) win = c;
    tally(s, 'prevVotos');
    if (win === (C.normas.acesso || 'nenhum')) return;
    if (win === 'nenhum') { delete C.normas.acesso; tally(s, 'prevRevoga'); avisa(s, C.nome, 'revogou a ração de velhos e doentes', f.x, f.y) }
    else { C.normas.acesso = win; tally(s, 'prevAdota'); avisa(s, C.nome, 'aprovou: ' + NOMES.acesso[win], f.x, f.y) }
  }
  function corpo(s, key, nome) { const P = s.prev ??= {}; const C = P[key] ??= { key, normas: {}, regras: {} }; C.nome = nome; return C }
  // Normas cumpridas pela máquina comum de normas (social.js): registra ou retira uma regra por escopo.
  function regras(s, C, escopos, lugar) {
    const quer = {};
    for (const [norma, kind, frac, label] of [['contribuir', 'deposit', .1, 'Contribuir com 10% da colheita para velhos e doentes'], ['repartir', 'aid', .1, 'Repartir 10% da reserva com velho ou doente sem comida']]) {
      if (!C.normas[norma]) continue;
      for (const sc of escopos) quer[kind + ':' + sc] = { kind, frac, extra: { label, scope: sc, res: 'food', prev: true, ...(lugar != null ? { site: lugar } : {}) } };
    }
    for (const k in C.regras) if (!quer[k]) { const r = C.regras[k]; s.rules = s.rules.filter(x => x !== r); delete C.regras[k] }
    for (const k in quer) if (!C.regras[k] || !s.rules.includes(C.regras[k])) C.regras[k] = Social.register(s, quer[k].kind, quer[k].frac, true, quer[k].extra);
  }
  function eleitorado(s, V) {
    const D = new Map(V.map(a => [a.id, { r: risco(s, a), k: proximos(s, a) }]));
    return { D, W: V.map(a => peso(V, a)), n: V.filter(a => vuln(s, a)).length / V.length };
  }
  function fundo(s, f) {
    const V = s.agents.filter(a => !a.dead && a.adult && (a.fund === f.id || (a.cave && dist(a.cave, f) < 260)));
    if (V.length < 3) return;
    const C = corpo(s, 'f' + f.id, 'Quem usa o fundo ' + (f.id + 1)), { D, W, n } = eleitorado(s, V);
    votaAcesso(s, C, f, V, W, D, n);
    votaSimples(s, C, 'prioridade', V, W, D, n, .5, f);
    votaSimples(s, C, 'contribuir', V, W, D, n, .5, f);
    regras(s, C, [null], f.id);
  }
  function grupo(s, g) {
    const V = g.members.map(i => s.all[i]).filter(a => a && !a.dead && a.adult);
    if (V.length < 3) return;
    const C = corpo(s, 'g' + g.id, g.name), { D, W, n } = eleitorado(s, V), q = typeof Regras !== 'undefined' ? Regras.quorum(s, g) : .5;
    votaSimples(s, C, 'repartir', V, W, D, n, q);
    if (s.world.funds.some(f => f.built && f.group === g.id)) { votaSimples(s, C, 'prioridade', V, W, D, n, q); votaSimples(s, C, 'contribuir', V, W, D, n, q) }
    else { delete C.normas.prioridade; delete C.normas.contribuir }
    regras(s, C, [g.id]);
  }
  // No Estado de força (bandido, imposição) decide o governante; nos demais, a maioria dos súditos.
  function estado(s, st) {
    const R = s.all[st.ruler]; if (!R || R.dead) return;
    const sub = s.agents.filter(a => !a.dead && a.adult && a !== R && Estado.stateOf(s, a) === st);
    if (sub.length < 3) return;
    const V = st.origin === 'bandido' || st.origin === 'imposicao' ? [R] : sub;
    const C = corpo(s, 'e' + st.id, st.name), { D, W, n } = eleitorado(s, V);
    // Quem decide sozinho não recebe o que aprova: no lugar do próprio risco pesa a legitimidade que lhe falta.
    if (V.length === 1) D.get(R.id).r = 1 - (st.legit ?? .5);
    const fracao = V.length === 1 ? sub.filter(a => vuln(s, a)).length / sub.length : n;
    for (const norma of ['pensao', 'repartir', 'contribuir']) votaSimples(s, C, norma, V, W, D, fracao, .5, st.seat);
    regras(s, C, [...st.groups]);
  }
  function pensoes(s, st, C) {
    const R = s.all[st.ruler]; if (!R || R.dead || !C?.normas.pensao) return;
    for (const a of s.agents) {
      if (a === R || a.dead || !a.adult || !vuln(s, a) || food(s, a) >= 1 || Estado.stateOf(s, a) !== st) continue;
      let left = min(RACAO, food(s, R) - 2);
      if (left < .1) return;
      for (const k of s.econ.FOOD) { if (left <= 1e-9) break; const x = s.econ.use(R, k, left); a.stock[k] += x; left -= x; tally(s, 'prevPensao', x) }
    }
  }
  function minute(s) {
    if (!on(s)) return;
    const m = Math.round(s.frame / FPM);
    for (const f of s.world.funds) if (f.built && (m + f.id) % CADA === 0) fundo(s, f);
    for (const g of s.groups || []) if (!g.dead && (m + g.id + 2) % CADA === 0) grupo(s, g);
    const E = typeof Estado !== 'undefined' ? (s.est?.states || []).filter(st => !st.dead) : [];
    for (const st of E) { if ((m + st.id + 4) % CADA === 0) estado(s, st); if (m % 2 === 0) pensoes(s, st, s.prev?.['e' + st.id]) }
    // Corpo que acabou leva as suas normas.
    for (const key in s.prev) {
      const id = +key.slice(1), vivo = key[0] === 'f' ? s.world.funds[id]?.built : key[0] === 'g' ? s.groups.some(g => g.id === id && !g.dead) : E.some(st => st.id === id);
      if (vivo) continue;
      for (const r of Object.values(s.prev[key].regras)) s.rules = s.rules.filter(x => x !== r);
      delete s.prev[key];
    }
  }

  // ---------- Ganchos ----------
  const norma = (s, f, n) => s.prev?.['f' + f.id]?.normas[n];
  // O fundo reconhece este saque como direito de velho ou doente?
  function direito(s, a, f) {
    if (!on(s) || !s.prev) return false;
    const x = norma(s, f, 'acesso');
    return !!x && a.adult && vuln(s, a) && food(s, a) < 1 && (x === 'universal' || contribuiu(a, f));
  }
  // social.js allow: ração por minuto, descontado o que já sacou. 0 = vale a regra de sempre.
  function racao(s, a, f, r, sacado, known=null) {
    if (!s.econ.FOOD.includes(r) || !direito(s, a, f)) return 0;
    return min((known||f.stock)[r]||0, max(0, RACAO - sacado));
  }
  // polity.js needyAt: com a norma, velhos e doentes com pouca comida entram e vêm primeiro.
  function ordena(s, g, f, a, lista) {
    if (!on(s) || !(norma(s, f, 'prioridade') || s.prev?.['g' + g.id]?.normas.prioridade)) return lista;
    const P = g.members.map(i => s.all[i]).filter(b => b && b !== a && !b.dead && b.adult && vuln(s, b) && dist(b, f) < 500 && s.econ.foodOf(b.stock) < .8).sort((x, y) => x.energy - y.energy);
    if (!P.length) return lista;
    tally(s, 'prevPrioridade');
    return P.concat(lista.filter(b => !P.includes(b))).slice(0, 4);
  }
  // fundogrupo.js: sem grupo, parentes e próximos vizinhos bastam, se algum deles (ou a própria pessoa) é velho ou doente.
  function circulo(s, a) {
    if (!on(s) || !a.cave) return null;
    const M = [a, ...s.agents.filter(b => b !== a && !b.dead && b.adult && b.cave && dist(a.cave, b.cave) < 300 && (Life.kin(a, b) || (a.ties?.get(b.id) || 0) >= .5))];
    return M.length >= 3 && M.some(b => vuln(s, b)) ? { id: -2 - a.id, members: M.map(b => b.id), circulo: true } : null;
  }
  function summary(s) {
    const t = s.tot || {}, normas = {};
    for (const C of Object.values(s.prev || {})) for (const k in C.normas) { const n = C.key[0] + ':' + k + (k === 'acesso' ? ':' + C.normas[k] : ''); normas[n] = (normas[n] || 0) + 1 }
    return { votos: t.prevVotos || 0, adotadas: t.prevAdota || 0, revogadas: t.prevRevoga || 0, saquesComDireito: t.prevRacao || 0, pensao: +(t.prevPensao || 0).toFixed(2), prioridade: t.prevPrioridade || 0, fundosDeCirculo: t.prevFundoCirculo || 0, normas };
  }
  return { minute, vuln, direito, racao, ordena, circulo, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Previdencia', ordem: 283, mod: Previdencia });
