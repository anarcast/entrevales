/* campanha.js — O custo de fazer guerra (SPEC §19.3 e §19.4, Issues #108 e #109). O exército, o alistamento e a marcha são de exercito.js; o voto é de polity.js.
   ESFORÇO: reunir-se, marchar e lutar em campanha gasta 1,4 vez a comida do mesmo trabalho em paz, e a lança se desgasta na marcha.
   PÁTIO: havendo um fundo do grupo por perto, é nele que os soldados se reúnem.
   RAÇÃO DO FUNDO: quem está no pátio recebe do fundo até 1,2 de comida para levar. Sai do que passa de .5 por membro que ficou: canhão ou manteiga.
   DESERÇÃO POR FOME: soldado fraco, sem comida consigo, larga o exército; menos provável quanto mais leal.
   CANSAÇO (w.cansaco[lado]): a comida que os soldados deixaram de produzir, por membro do grupo. Medido pela produção de quem ficou menos a de quem serve.
     Entra no voto de continuar a guerra. Guerra curta ou de poucos quase não cansa; mobilizar muita gente por muito tempo pesa.
   cfg.campanha=0 desliga. Medidas: s.tot.campRacao, campFome, campPatio. */
const Campanha = (() => {
  'use strict';
  const { min, max, hypot } = Math, HARD = new Set(['muster', 'march', 'raid', 'assault']), LEVA = 1.2, RESERVA = .5;
  const on = s => s.cfg.campanha !== 0 && s.cfg.exercito !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const effort = (s, a, t) => on(s) && HARD.has(t.kind) ? 1.4 : 1;
  const fundOf = (s, army) => { let b = null, bd = 600; for (const f of s.world.funds) if (f.built && f.group === army.g) { const d = dist(f, army.rally); if (d < bd) { bd = d; b = f; } } return b; };
  // A melhor lança que a pessoa leva consigo (as inventadas também contam).
  function spear(s, a) { let b = null, bt = 0; for (const k of s.econ.TOOLS) { const g = s.econ.GOODS[k], t = g.tool === 'spear' ? g.tier : g.tools?.spear || 0; if (t > bt && (a.stock[k] || 0) >= 1) { b = k; bt = t; } } return b; }
  function ration(s, army, men, f, members) {
    let free = s.econ.foodOf(f.stock) - RESERVA * (members - men.length);
    for (const a of men) {
      if (free <= .05) return;
      if (dist(a, f) > 160) continue;
      let want = min(free, LEVA - s.econ.foodOf(a.stock)); if (want < .05) continue;
      for (const k of s.econ.FOOD) {
        if (want <= 1e-6) break;
        const x = s.econ.whole(k, min(want, f.stock[k] || 0)); if (!(x > 1e-9)) continue;
        f.stock[k] -= x; a.stock[k] = (a.stock[k] || 0) + x; want -= x; free -= x; Social.take(s, a, f, k, x); tally(s, 'campRacao', x);
      }
    }
  }
  function minute(s) {
    if (!on(s) || !s.pol) return;
    for (const army of s.armies?.list || []) {
      if (army.over) continue;
      const g = s.groups.find(g => g.id === army.g); if (!g) continue;
      const f = fundOf(s, army), men = [...army.men].map(id => s.all[id]).filter(a => a && !a.dead);
      if (f && army.phase === 'muster' && army.patio == null) { army.patio = f.id; army.rally = { x: f.x, y: f.y + 20, kind: 'spot' }; tally(s, 'campPatio'); }
      if (f) ration(s, army, men, f, g.members.length);
      for (const a of men) {
        const k = army.phase === 'march' && spear(s, a); if (k) s.econ.wearUnit(a, k, .02);
        if (a.id === army.cmd || a.energy > 35 || s.econ.foodOf(a.stock) > .1) continue;
        if (s.rng() < .4 * (1 - .6 * (a.strategy?.loyal ?? .5))) {
          army.men.delete(a.id); a.army = null; tally(s, 'armDeserted'); tally(s, 'campFome');
          const c = s.all[army.cmd]; if (c && !c.dead && typeof Mobilizacao !== 'undefined') Mobilizacao.deserted(s, a, army, c);
        }
      }
      // Produção perdida: a de um adulto que ficou, menos a de quem serve.
      const home = g.members.map(id => s.all[id]).filter(a => a && !a.dead && a.adult && a.army == null); if (!home.length) continue;
      const mean = home.reduce((v, a) => v + (a.outE || 0), 0) / home.length, lost = men.reduce((v, a) => v + max(0, mean - (a.outE || 0)), 0);
      const w = army.war, side = w.a === army.g ? 'a' : 'b'; (w.cansaco ??= { a: 0, b: 0 })[side] += lost / max(1, g.members.length);
    }
  }
  // Peso no voto (polity.js): um de comida perdida por membro vale .3, o mesmo que um morto do lado de quem vota pesa contra a paz.
  const weary = (s, w, side) => on(s) ? .3 * (w.cansaco?.[side] || 0) : 0;
  function summary(s) { const t = s.tot || {}; return { racao: +(t.campRacao || 0).toFixed(2), desercaoFome: t.campFome || 0, patio: t.campPatio || 0, cansaco: (s.pol?.wars || []).map(w => w.cansaco && [+w.cansaco.a.toFixed(2), +w.cansaco.b.toFixed(2)]) }; }
  return { effort, minute, weary, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Campanha', ordem: 150, mod: Campanha });
