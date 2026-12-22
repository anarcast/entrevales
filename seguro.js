/* seguro.js — Seguro de disputa pago antecipado (SPEC Arbitragem e defesa privada/mútua, #179, parte).
   Quem teme ser roubado (a.threat+a.danger > .4) e tem comida de sobra (>=3) contrata um SEGURADOR: adulto a <350 px, com laço >=.3, que não é parente, tem >=6 de comida
   e atende até 4 clientes; vale o de maior prestígio (Life.prestige). Prêmio: .15 de um alimento a cada 10 min, de agente para agente. Se o segurado é roubado (Social.raided, loot>0),
   o segurador paga min(.5·loot, 1.5, o que tem acima de 2) em comida ao segurado e fica com rancor (.4) do agressor: a indenização é mutualidade privada, sem fundo comum.
   Rescinde se o segurador fica com <2 de comida, o laço cai a <.15 ou o segurado deixa de ter sobra. Conservação: só movimenta estoque entre agentes. Limiares são palpites meus.
   Contadores: s.tot.seguroApolices (contratos), seguroPremio, seguroPago, seguroSinistros. cfg.seguro=0 desliga. Sem s.rng. NÃO feito: defesa paga/rotativa (exercito.js; RE-14B, Claude 3). */
const Seguro = (() => {
  'use strict';
  const { hypot, min, max } = Math;
  const T = s => s.tot ??= {};
  const FOODS = ['f', 'g', 'm', 'r', 'y', 't', 'n', 'e'];
  const food = a => { let n = 0; for (const k of FOODS) n += (a.stock[k] || 0) + (a.cave?.stock[k] || 0); return n };
  function take(a, amt) { // tira de estoque pessoal e depois da caverna; devolve [{k,x}]
    const out = [];
    for (const k of FOODS) {
      for (const st of [a.stock, a.cave?.stock]) {
        if (!st || amt <= 1e-9) continue;
        const x = min(amt, st[k] || 0); if (x > 1e-9) { st[k] -= x; amt -= x; out.push([k, x]) }
      }
    }
    return out;
  }
  const clients = (s, m) => { let n = 0; for (const a of s.agents) if (!a.dead && a.seg === m.id) n++; return n };
  function minute(s) {
    if (s.cfg.seguro === 0 || s.tick % 10) return;
    for (const a of s.agents) {
      if (a.dead || !a.adult) continue;
      const m = a.seg != null ? s.all[a.seg] : null;
      if (m) {
        if (m.dead || food(m) < 2 || (a.ties?.get(m.id) || 0) < .15 || food(a) < 1) { a.seg = null; continue }
        const got = take(a, .15); let paid = 0;
        for (const [k, x] of got) { m.stock[k] = (m.stock[k] || 0) + x; paid += x }
        T(s).seguroPremio = (T(s).seguroPremio || 0) + paid;
        continue;
      }
      if ((a.threat || 0) + (a.danger || 0) <= .4 || food(a) < 3) continue;
      let best = null, bp = -1;
      for (const b of s.agents) {
        if (b === a || b.dead || !b.adult || hypot(b.x - a.x, b.y - a.y) > 350) continue;
        if ((a.ties?.get(b.id) || 0) < .3 || Life.kin(a, b) || food(b) < 6 || clients(s, b) >= 4) continue;
        const p = Life.prestige(b); if (p > bp) { bp = p; best = b }
      }
      if (best) { a.seg = best.id; T(s).seguroApolices = (T(s).seguroApolices || 0) + 1 }
    }
  }
  // Chamado de Social.raided: o segurador indeniza o segurado roubado.
  function claim(s, victim, aggressor, loot) {
    if (s.cfg.seguro === 0 || !(loot > 0) || victim?.seg == null) return;
    const m = s.all[victim.seg]; if (!m || m.dead) { victim.seg = null; return }
    const amt = min(.5 * loot, 1.5, max(0, food(m) - 2)); if (amt < .05) return;
    const got = take(m, amt); let tot = 0;
    for (const [k, x] of got) { victim.stock[k] = (victim.stock[k] || 0) + x; tot += x }
    const t = T(s); t.seguroPago = (t.seguroPago || 0) + tot; t.seguroSinistros = (t.seguroSinistros || 0) + 1;
    if (aggressor && Social.grudge) Social.grudge(m, aggressor.id, .4);
    if (Social.tie) Social.tie(m, victim, .04);
  }
  const summary = s => { const t = s.tot || {}; return { apolices: t.seguroApolices || 0, premio: +(t.seguroPremio || 0).toFixed(2), pago: +(t.seguroPago || 0).toFixed(2), sinistros: t.seguroSinistros || 0 } };
  return { minute, claim, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Seguro', ordem: 100, mod: Seguro });