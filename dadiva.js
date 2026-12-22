/* Dádiva direta (Issue #601, ligada a #595). Até aqui só se dava comida dentro de planos de produção (partilha combinada);
   quem tinha comida na mão e via um parente ou vizinho do grupo com fome não tinha como levar uma porção. Agora tem a opção 'gift':
   levar até 1 unidade do que carrega ao abrigo de um membro do grupo ou laço com fome (a menos de 500 px).
   O valor segue a utilidade esperada de quem dá, com interdependência: porção × (simpatia × valor da comida para quem recebe
   − valor da comida para quem dá) − trabalho − viagem, com simpatia = cultura de partilha (cul[3]) × (.5 + .5·laço).
   Ninguém dá por regra: só compensa quando a fome do outro pesa mais que a própria perda. O objetivo ideológico de partilha
   (Ideology.bias, #595) e a crença na doutrina somam no consider como em qualquer tarefa; Reify.act conta o ato com testemunha.
   Ao entregar: laço +.1, quem recebe observa quem deu (reputação), a.given sobe, fluxo 'gift'. cfg.dadiva=0 desliga.
   Medidas: s.tot.dadivaN, s.tot.dadivaQtd. */
const Dadiva = (() => {
  'use strict';
  const { min, max, hypot } = Math;
  const KINDS = new Set(['gift']);
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const foodAll = (s, b) => s.econ.foodOf(b.stock) + s.econ.foodOf(b.cave.stock);
  // O que dar: o alimento que a pessoa mais carrega na mão (só o que está consigo, não o que ficou no abrigo).
  function pick(s, a) {
    let best = null, q = 0;
    for (const k of s.econ.FOOD) if ((a.stock[k] || 0) > q) { q = a.stock[k]; best = k }
    return best && q >= .3 ? { r: best, q: min(1, q) } : null;
  }
  function options(s, a, ctx) {
    if (s.cfg.dadiva === 0 || !a.adult || a.dead || !a.cave || a.energy < 35) return;
    const g = pick(s, a); if (!g) return;
    const mine = foodAll(s, a) / max(1, a.household || 1);
    if (mine < 2) return; // quem mal se sustenta não pensa em dar
    const cands = [];
    for (const b of s.agents) {
      if (b === a || b.dead || !b.cave || b.cave === a.cave) continue;
      const tie = a.ties?.get(b.id) || 0;
      if (!(a.group >= 0 && b.group === a.group) && tie < .3) continue;
      if (hypot(b.cave.x - a.x, b.cave.y - a.y) > 500) continue;
      const theirs = foodAll(s, b) / max(1, b.household || 1);
      if (theirs > 1.2 && b.energy > 45) continue;
      cands.push({ b, tie, need: theirs });
    }
    if (!cands.length) return;
    cands.sort((x, y) => x.need - y.need);
    const vSelf = ctx.V[g.r] || ctx.V.f || .2, sharing = a.cul?.[3] ?? .5;
    for (const { b, tie } of cands.slice(0, 3)) {
      const Vb = s.econ.values(b), vThem = Vb[g.r] || Vb.f || .2;
      const sym = sharing * (.5 + .5 * min(1, tie));
      const v = g.q * (sym * vThem - vSelf) - ctx.work(.15) - ctx.travel(b.cave);
      ctx.consider({ kind: 'gift', site: b.cave, to: b.id, r: g.r, n: g.q, t: .15 }, v);
    }
  }
  function finish(s, a, t) {
    const b = s.all[t.to];
    if (!b || b.dead || !b.cave || hypot(a.x - b.cave.x, a.y - b.cave.y) > 80) { a.detail = 'Não chegou a entregar a dádiva.'; return 0 }
    const x = s.econ.give(a, b.cave, t.r, min(t.n, a.stock[t.r] || 0));
    if (x <= 1e-9) { a.detail = 'Não tinha mais o que dar.'; return 0 }
    s.acc.flows.gift = (s.acc.flows.gift || 0) + x;
    a.given = (a.given || 0) + x;
    Social.tie(a, b, .1);
    Social.observe(s, b, a.id, true, .3);
    tally(s, 'dadivaN'); tally(s, 'dadivaQtd', x);
    a.detail = 'Levou ' + x.toFixed(1) + ' de comida para ' + b.name + '.';
    if (s.rng() < .15) s.emit('gift', a.id, a.name + ' levou comida para ' + b.name + ', que passava fome.', 0, b.cave.x, b.cave.y);
    return 1;
  }
  const label = (s, a, t) => ['Levando comida para ' + (s.all[t.to]?.name || 'alguém'), 'deliver'];
  function summary(s) { const t = s.tot || {}; return { dadivas: t.dadivaN || 0, quantidade: +(t.dadivaQtd || 0).toFixed(2) } }
  return { KINDS, options, finish, label, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Dadiva', ordem: 100, mod: Dadiva });
