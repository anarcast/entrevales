/* cabeca.js — A cabeça do planejador (RF-14, #731; SPEC_FUNDO_COMUM_REVISAO_REGIMES.md §6).
   Antes, conselhos.js ordenava os bens por uma conta (harmonia) que não recebia quem planeja: trocar a pessoa mudava o desvio, não o plano, e bem que
   acabou deixava de ser retirado e parecia não faltar. Agora quem planeja decide, a cada minuto, em cinco passos:
     1 ACREDITO  o estoque que sabe (relatos.js), quem encontrou há pouco e o que lhe disseram; nada do que não viu nem ouviu.
     2 FALTA     falta × importância, bem a bem. Ida à toa ao fundo é pedido não atendido: quem a fez conta a quem planeja, quando se encontram.
     3 QUERO     o objetivo que a pessoa já tem (ideology.js). Soma-se o objetivo do fundo que ela atende (objetivos.js).
     4 POSSO     pedir produção, consultar, propor reserva (descontos.js) ou não mexer: o que espera ganhar menos o que custa a todos. Poucos assuntos
                 por vez; o número cai com a sobrecarga. Pensar toma tempo.
     5 DEU CERTO três minutos depois compara a falta de antes com a de agora, e guarda que parte da falta cada medida costuma resolver.
   Traços, cada um num ponto da conta (tracos): repartir (cultura, igualdade, solidariedade) = peso dos outros contra o meu; estranhos (igualdade) = peso de
   quem não é parente nem do grupo; prazo (Valor.horizonte) = por quanto tempo à frente se mede a falta; medo (aperto vivido) = comida própria; gosto (o que
   vale para mim hoje, com ofício e vivência); ideia (objetivo). diferenca diz qual deles explica dois planos diferentes. O interesse próprio segue no desvio.
   Não cria ação nem bem. Sem s.rng. cfg.cabeca=0 volta à harmonia. Medidas: s.tot.cab_*. */
var Cabeca = (() => {
  'use strict';
  const { min, max, round } = Math, FPM = 120, LEMBRA = 6 * FPM, VE = 3 * FPM;
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x)), valor = h => .16 + 2.3 * Math.exp(-h / 2.8), FOME = valor(0) + 1; // a curva de Economy.values
  const on = s => s.cfg.cabeca !== 0 && !s.cfg.planAggregate; // o teste de Mises (planejador que só vê agregados) fica como era
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['cab_' + k] = (t['cab_' + k] || 0) + n };
  const de = a => a.cabeca ??= { ouvi: new Map(), rende: {}, feito: [] };
  const IDEIA = { rite: ['c', 'fl', 'vz', 'ce'], publicWork: ['w', 's', 'a'], exchange: ['c', 'l', 'sm'] };
  // ---------- pedidos ----------
  function vazio(s, a, f, k) { if (!on(s)) return; const M = a.idaVazia ??= new Map(); M.delete(f.id + '|' + k); M.set(f.id + '|' + k, s.frame); if (M.size > 12) M.delete(M.keys().next().value) }
  function meet(s, a, b) {
    if (!on(s) || !s.cons || !a.idaVazia?.size && !b.idaVazia?.size) return; if (Lang.intel(a, b) < .35) return;
    for (const [de1, P] of [[a, b], [b, a]]) for (const [key, t] of de1.idaVazia || []) {
      if (s.frame - t > LEMBRA) { de1.idaVazia.delete(key); continue } const [fid, k] = key.split('|'); if (s.cons.F[fid]?.planner !== P.id) continue;
      const O = de(P).ouvi, M = O.get(key) || new Map(); if (!M.has(de1.id)) tally(s, 'pedido'); M.set(de1.id, t); O.set(key, M);
    }
  }
  function pedidos(s, P, f) { // k → quem pediu, inclusive a própria pessoa
    const R = {}, junta = (key, id, t) => { const [fid, k] = key.split('|'); if (+fid === f.id && s.frame - t <= LEMBRA) (R[k] ??= new Set()).add(id) };
    for (const [key, t] of P.idaVazia || []) junta(key, P.id, t); for (const [key, M] of P.cabeca?.ouvi || []) for (const [id, t] of M) { if (s.frame - t > LEMBRA) M.delete(id); else junta(key, id, t) } return R;
  }
  // ---------- traços ----------
  function tracos(s, P, f = null) {
    const m = P.moralVec, igual = m?.equality ?? P.cul?.[3] ?? .5;
    return { repartir: clamp(((P.cul?.[3] ?? .5) + igual + (P.solidarity ?? .5)) / 3), estranhos: igual, prazo: clamp(3 * (typeof Valor !== 'undefined' ? Valor.horizonte(s, P) : 12) / 12, 1, 9),
      medo: min(1, P.aperto || 0), gosto: P.lastV || {}, ideia: P.ideologyGoal?.kind || null, alvo: f && typeof Objetivos !== 'undefined' ? Objetivos.bens(s, P, f) : null, passo: f && typeof Passos !== 'undefined' && Passos.on(s) ? k => Passos.falta(s, P, f, k) : null };
  }
  // O que sabe: estoque e gente. Os dois vêm só do que viu e ouviu.
  function sabe(s, P, f, C) {
    const viu = []; for (const [id, x] of P.contactHistory || []) { const b = s.all[id]; if (!b || b === P || b.dead || s.frame - x.last > 4 * FPM || !C.mem.has(id)) continue;
      viu.push({ id, perto: typeof Life !== 'undefined' && Life.kin(P, b) || P.group >= 0 && b.group === P.group, fome: b.energy < 60 ? clamp((60 - b.energy) / 40) : 0, mal: typeof Health !== 'undefined' ? clamp(Health.sick(b)) : 0 }) }
    return { estoque: typeof Relatos !== 'undefined' && Relatos.on(s) ? Relatos.stock(s, P, f) : f.stock, idade: typeof Relatos !== 'undefined' && Relatos.on(s) ? Relatos.age(s, Relatos.report(P, 'fundo:' + f.id)) : 0, viu, pediu: pedidos(s, P, f), grupo: id => { const b = s.all[id]; return id === P.id || !!b && (typeof Life !== 'undefined' && Life.kin(P, b) || P.group >= 0 && b.group === P.group) } };
  }
  // ---------- 2 e 3: falta × importância ----------
  function pesa(s, f, C, ms, K, T, N) {
    const F = s.econ.FOOD, tem = k => (N.estoque[k] || 0) + (C.inflow[k] || 0), meta = k => T.prazo * (C.draw[k] || 0) + .5;
    const temC = F.reduce((v, k) => v + tem(k), 0), metaC = T.prazo * F.reduce((v, k) => v + (C.draw[k] || 0), 0) + ms.length, faltaC = clamp(1 - temC / metaC);
    const quem = new Map(N.viu.map(v => [v.id, { ...v, w: v.perto ? 1 : T.estranhos }])); for (const k in N.pediu) for (const id of N.pediu[k]) if (!quem.has(id)) quem.set(id, { id, fome: 0, mal: 0, w: N.grupo(id) ? 1 : T.estranhos });
    let W = 0; for (const q of quem.values()) W += q.w;
    const R = {}; for (const a of ms) for (const k of K) R[k] = (R[k] || 0) + (a.rate?.[k] || 0); const topo = max(1e-6, ...Object.values(R));
    return K.map(k => {
      const com = F.includes(k), falta = max(com ? .5 * clamp(1 - tem(k) / meta(k)) + .5 * faltaC : clamp(1 - tem(k) / meta(k)), T.passo?.(k) || 0); let fome = 0, pedido = 0;
      for (const q of quem.values()) { if (com) fome += q.w * q.fome * FOME; else if (k === 'z') fome += q.w * q.mal * FOME; if (N.pediu[k]?.has(q.id)) pedido += q.w * valor(0) }
      const meu = (T.gosto[k] || 0) + (com ? T.medo * FOME : 0), ideia = IDEIA[T.ideia]?.includes(k) || T.alvo?.includes(k) ? T.gosto[k] || 0 : 0;
      const p = { meu: (1 - T.repartir) * meu, ideia, fome: W ? T.repartir * fome / W : 0, pedido: W ? T.repartir * pedido / W : 0 }, imp = p.meu + p.ideia + p.fome + p.pedido;
      return { k, falta, imp, partes: p, v: falta * imp * (.5 + .5 * (R[k] || 0) / topo) }; // o que quase ninguém sabe trazer rende metade do pedido
    }).sort((x, y) => y.v - x.v);
  }
  function chaves(s, f, C, ms, K, scope, N, T = null) {
    const S = new Set(K); for (const k in N.pediu) if (!scope || scope.includes(k)) S.add(k); if (!scope) for (const k of s.econ.FOOD) if (ms.some(a => a.rate?.[k] > .02)) S.add(k);
    if (!scope && T?.passo) for (const k of T.alvo || []) if (T.passo(k) > 0) S.add(k); // o bem do passo da vez entra na conta mesmo que o fundo nunca o tenha guardado
    return [...S].filter(k => s.econ.GOODS[k] && !s.econ.GOODS[k].inactive && !s.econ.TOOLS?.includes?.(k));
  }
  // ---------- 4 e 5 ----------
  const rende = (P, x) => P.cabeca?.rende[x] ?? .5;
  function confere(s, P, f, L) {
    const D = de(P), fica = []; for (const m of D.feito) { if (m.fund !== f.id) { if (s.frame - m.t < 3 * VE) fica.push(m); continue } if (s.frame - m.t < VE) { fica.push(m); continue }
      const agora = L.find(x => x.k === m.k)?.falta ?? 0, g = m.falta - agora; D.rende[m.ato] = +(.7 * rende(P, m.ato) + .3 * clamp(g / max(.05, m.falta))).toFixed(4); tally(s, g > 0 ? 'melhorou' : 'nao_melhorou') }
    D.feito = fica;
  }
  // Devolve os bens a pedir, do mais grave ao menos; lista vazia = desta vez não pede nada.
  function decide(s, P, f, C, ms, K, scope = null) {
    const N = sabe(s, P, f, C), T = tracos(s, P, f), L = pesa(s, f, C, ms, chaves(s, f, C, ms, K, scope, N, T), T, N), D = de(P); if (!L.length) return []; confere(s, P, f, L);
    const custo = .02 * (1 + C.load) ** 2, cabem = clamp(round(2 / max(.5, C.load)), 1, 3), duvida = clamp((isFinite(N.idade) ? N.idade : 8) / 8), pede = [];
    let ato = 'nada'; const nota = (a, x) => { if (!D.feito.some(m => m.fund === f.id && m.ato === a)) D.feito.push({ fund: f.id, ato: a, k: x.k, t: s.frame, falta: x.falta }) };
    for (const x of L.slice(0, cabem)) {
      // Cada saída promete resolver parte da falta. Consultar vale pela dúvida; propor reserva só serve à comida que sai mais do que entra.
      const op = [['pedir:' + x.k, x.v * rende(P, 'pedir:' + x.k) * (1 - .5 * duvida) - custo], ['consultar', typeof ConsultaFundo !== 'undefined' && ConsultaFundo.on(s) && s.frame - (C.consultations?.get(P.id)?.frame ?? -1e9) > 4 * FPM ? x.v * rende(P, 'consultar') * duvida * .5 - custo : -1],
        ['reserva', typeof Descontos !== 'undefined' && Descontos.on(s) && !f.desconto?.seca && s.econ.FOOD.includes(x.k) && (C.draw[x.k] || 0) > (C.inflow[x.k] || 0) ? x.v * rende(P, 'reserva') * .5 - custo : -1]].sort((p, q) => q[1] - p[1])[0];
      if (op[1] <= 0) continue; const a = op[0].split(':')[0]; if (ato === 'nada') ato = a; tally(s, a); nota(op[0], x);
      if (a === 'pedir') pede.push(x.k); else if (a === 'consultar') ConsultaFundo.schedule(s, P, f, C, true); else (P.sentiu ??= {}).seca = max(P.sentiu.seca || 0, clamp(x.v / FOME));
    }
    if (ato === 'nada') tally(s, 'nada'); P.busyUntil = max(P.busyUntil || 0, s.frame + 6 * min(cabem, L.length)); tally(s, 'planos');
    C.pensa = { por: P.id, t: s.frame, ato, topo: L.slice(0, 3).map(x => ({ k: x.k, v: +x.v.toFixed(3), falta: +x.falta.toFixed(2), porque: Object.entries(x.partes).sort((p, q) => q[1] - p[1])[0][0] })) }; return pede;
  }
  // Que traço explica dois planos diferentes? Troca um de cada vez no lugar do outro e vê qual muda o primeiro assunto (ou mais mexe na ordem).
  function diferenca(s, P, Q, f, C, ms, K) {
    const NP = sabe(s, P, f, C), NQ = sabe(s, Q, f, C), TP = tracos(s, P, f), TQ = tracos(s, Q, f), Z = [...new Set([...chaves(s, f, C, ms, K, null, NP), ...chaves(s, f, C, ms, K, null, NQ)])];
    const faz = (T, N) => pesa(s, f, C, ms, Z, T, N), a = faz(TP, NP), b = faz(TQ, NQ), pos = L => new Map(L.map((x, i) => [x.k, x.v / max(1e-9, L[0].v)])), pa = pos(a), causas = [];
    for (const t of [...Object.keys(TP), 'noticia']) { const L = t === 'noticia' ? faz(TP, NQ) : faz({ ...TP, [t]: TQ[t] }, NP), p = pos(L); causas.push({ traco: t, muda: L[0].k !== a[0].k, quanto: Z.reduce((v, k) => v + Math.abs((p.get(k) || 0) - (pa.get(k) || 0)), 0) }) }
    causas.sort((x, y) => y.muda - x.muda || y.quanto - x.quanto); return { um: a.slice(0, 3).map(x => x.k), outro: b.slice(0, 3).map(x => x.k), causa: causas[0].quanto > 1e-9 ? causas[0].traco : null, causas };
  }
  const PORQUE = { meu: 'o que falta a quem planeja', ideia: 'o objetivo de quem planeja', fome: 'gente que viu com fome ou doente', pedido: 'pedidos que ouviu' }, ATO = { pedir: 'pediu', consultar: 'foi perguntar', reserva: 'quer uma reserva', nada: 'não pediu nada' };
  function texto(s, f) { const C = s.cons?.F?.[f.id], p = C?.pensa; if (!on(s) || !p || p.por !== C.planner || s.frame - p.t > 3 * FPM || !p.topo.length) return []; const x = p.topo[0]; return [['Quem planeja se preocupa com', (s.econ.GOODS[x.k]?.name || x.k) + ' · ' + PORQUE[x.porque]], ['Nesta vez', ATO[p.ato]]] }
  const summary = s => { const o = {}; for (const k in s.tot || {}) if (k.startsWith('cab_')) o[k.slice(4)] = +s.tot[k].toFixed(2); return o };
  return { on, vazio, meet, pedidos, tracos, sabe, pesa, chaves, decide, diferenca, texto, summary };
})();
