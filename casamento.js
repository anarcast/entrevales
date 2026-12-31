/* casamento.js — Residência e herança pelo casamento (SPEC Demografia §4/D3, #264).
   Hoje, quando o dono da caverna morre, quem herda é o coabitante adulto mais velho (life.js die), e a terra (s.lands[].owner) fica no nome do morto. Aqui a sucessão
   passa pelo ACORDO: quem tem pacto de união (pacto individual com cláusula exclusive, o mesmo de Social.unionPact) com o morto e está vivo herda caverna e terras
   (cônjuge, "com acordo"); sem cônjuge pactuado, herda o filho adulto mais velho, depois o coabitante (regra antiga). Parceiro ou parceira SEM pacto que coabitava e não
   é parente do morto não tem direito: se o herdeiro não o aceita (laço do herdeiro com ele <.3), perde o abrigo e vai para a caverna do laço mais forte, com os filhos
   menores, guardando ressentimento do herdeiro ("sem acordo a viúva perde o abrigo", custo de transação alto). Terras do morto passam ao mesmo herdeiro.
   Saídas: s.tot.herdaConjuge, herdaFilho, herdaCoabit, herdaTerra, viuvaSemAbrigo. cfg.casamentoHeranca=0 desliga (volta à regra antiga, que fica em life.js).
   Sem s.rng. Não feito: busca de parceiro com custo no court (economy.js), parentLandUid. */
const Casamento = (() => {
  'use strict';
  const T = s => s.tot ??= {};
  function spouse(s, a) {
    for (const p of s.pacts) {
      if (p.ga != null || p.gb != null) continue;
      if (p.a !== a.id && p.b !== a.id) continue;
      if (![...(p.ta || []), ...(p.tb || [])].some(c => c.verb === 'exclusive')) continue;
      const o = s.all[p.a === a.id ? p.b : p.a];
      if (o && !o.dead && o.adult) return o;
    }
    return null;
  }
  // Com posse por reivindicação (caverna-uso.js, #553) a caverna não tem dono: quem herda a reivindicação do morto sobre ela é o cônjuge que mora ali,
  // se há acordo de casamento. Lido ANTES de os pactos do morto acabarem (social.js, death). null = segue a regra geral (filho, laço).
  function daCaverna(s, a) {
    if (s.cfg.casamentoHeranca === 0 || !CavernaUso.on(s)) return null;
    const v = spouse(s, a); return v && v.cave === a.cave ? v : null;
  }
  // Escolhe o herdeiro e já aplica o desfecho (terra, abrigo da viúva). Devolve o herdeiro ou null.
  function succeed(s, a) {
    if (s.cfg.casamentoHeranca === 0) return undefined;
    const cave = a.cave, tot = T(s);
    const co = s.agents.filter(b => b.cave === cave && b !== a);
    let heir = spouse(s, a), kind = 'herdaConjuge';
    if (!heir) {
      const kids = (a.kids || []).map(id => s.all[id]).filter(k => k && !k.dead && k.adult).sort((x, y) => y.age - x.age);
      heir = kids[0] || null; kind = 'herdaFilho';
    }
    if (!heir) { heir = co.slice().sort((x, y) => (y.adult - x.adult) || (y.age - x.age))[0] || null; kind = 'herdaCoabit' }
    if (!heir) return null;
    tot[kind] = (tot[kind] || 0) + 1;
    // Terras do morto passam ao herdeiro (lands.js só olha l.owner).
    for (const l of s.lands || []) if (!l.dead && l.owner === a.id && l.group == null) { l.owner = heir.id; tot.herdaTerra = (tot.herdaTerra || 0) + 1 }
    // Parceiro sem pacto, adulto, coabitante, não parente do morto e não herdeiro: depende de o herdeiro aceitá-lo.
    if (cave.owner === a) for (const w of co) {
      if (w === heir || !w.adult || (typeof Life.kin === 'function' && Life.kin(a, w))) continue;
      if ((a.ties?.get(w.id) || 0) < .45) continue;
      const bond = Social.rel(heir, w.id) * .5 + (heir.ties?.get(w.id) || 0) * .5;
      if (bond >= .3) continue;
      let best = null, bw = 0; for (const [j, v] of w.ties || []) { const b = s.all[j]; if (b && !b.dead && b.adult && b.cave !== cave && v > bw) { bw = v; best = b } }
      if (!best) continue;
      w.cave = best.cave; for (const k of co) if (!k.adult && k.mother === w.id) k.cave = best.cave;
      Social.grudge?.(w, heir.id, 1); tot.viuvaSemAbrigo = (tot.viuvaSemAbrigo || 0) + 1;
    }
    return heir;
  }
  // Custo de busca de parceiro (SPEC §4/D3, #264): cortejar um desconhecido ou um estranho custa mais do que alguém já ligado (laço, familiaridade, mesma cultura);
  // pesa no valor da opção 'court' em economy.js. .05·(1+2·estranhamento)·(1 − metade se há laço) + .03 se nunca se encontraram (sem a.contactHistory). cfg.buscaParceiro=0 desliga.
  function searchCost(s, a, y) {
    if (s.cfg.buscaParceiro === 0 || !y) return 0;
    const tie = (a.ties?.get(y.id) || 0) > .2, known = tie || a.contactHistory?.has(y.id);
    const c = .05 * (1 + 2 * Life.estrangement(a, y)) * (tie ? .5 : 1) + (known ? 0 : .03);
    const T = s.tot ??= {}; T.buscaParceiroN = (T.buscaParceiroN || 0) + 1; T.buscaParceiroSoma = (T.buscaParceiroSoma || 0) + c;
    return c;
  }
  const summary = s => { const t = s.tot || {}; return { conjuge: t.herdaConjuge || 0, filho: t.herdaFilho || 0, coabitante: t.herdaCoabit || 0, terra: t.herdaTerra || 0, viuvaSemAbrigo: t.viuvaSemAbrigo || 0 } };
  return { succeed, daCaverna, spouse, searchCost, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Casamento', ordem: 100, mod: Casamento });