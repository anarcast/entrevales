/* elite.js — Interesse material da elite na coesão do grupo (SPEC §19.5.2, #110).
   O líder de um grupo (g.leader) vive de renda de proteção e prestígio que crescem com a escala do grupo: stake = min(1,(n−1)/12) (n = membros vivos).
   Quando o grupo está ameaçado (ameaça = média de a.threat+a.danger dos membros, mais .5 em guerra aberta; clamp 0..1) o líder:
   (1) pesa mais, nas próprias decisões, vigiar e defender: +.30·stake·ameaça em 'guard', +.15·stake·ameaça em 'contribute' de obra e 'muster' (EliteCoesao.bias, via consider);
   (2) paga guardas: a cada 10 min, com ameaça >.3 e mais de 8 de comida, dá .3 de alimento a um membro em 'guard' (de agente para agente), que lhe retribui com laço +.03.
   Grupo sem ameaça ou líder sem grupo não muda. Sem s.rng. s.tot.eliteGuarda/elitePago. cfg.elite=0 desliga.
   NÃO feito: fissão por cota abusiva (§19.5.4). Limiares são palpites meus. */
const EliteCoesao = (() => {
  'use strict';
  const { min, max } = Math;
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const FOODS = ['f', 'g', 'm', 'r', 'y', 't', 'n', 'e'];
  const T = s => s.tot ??= {};
  const stats = (s, a) => {
    if (a.group == null || a.group < 0) return null;
    const c = a._elite; if (c && s.frame - c.f < 120) return c.v;
    const g = s.groups.find(x => x.id === a.group); let v = null;
    if (g && g.leader === a.id) {
      let n = 0, th = 0;
      for (const id of g.members) { const m = s.all[id]; if (!m || m.dead) continue; n++; th += (m.threat || 0) + (m.danger || 0) }
      const war = s.pol?.wars?.some(w => !w.over && (w.a === g.id || w.b === g.id)) ? .5 : 0;
      v = { g, n, stake: min(1, (n - 1) / 12), threat: clamp((n ? th / n : 0) + war) };
    }
    a._elite = { f: s.frame, v }; return v;
  };
  function bias(s, a, o) {
    if (s.cfg.elite === 0) return 0;
    const e = stats(s, a); if (!e || e.threat <= 0) return 0;
    const k = e.stake * e.threat;
    if (o.kind === 'guard') return .3 * k;
    if (o.kind === 'muster' || (o.kind === 'contribute' && o.work?.type === 'muro')) return .15 * k;
    return 0;
  }
  const food = a => { let n = 0; for (const k of FOODS) n += (a.stock[k] || 0) + (a.cave?.stock[k] || 0); return n };
  function minute(s) {
    if (s.cfg.elite === 0 || s.tick % 10) return;
    for (const g of s.groups) {
      const L = s.all[g.leader]; if (!L || L.dead) continue;
      const e = stats(s, L); if (!e || e.threat <= .3 || food(L) <= 8) continue;
      const guard = g.members.map(id => s.all[id]).find(m => m && !m.dead && m !== L && m.task?.kind === 'guard');
      if (!guard) continue;
      let amt = .3;
      for (const k of FOODS) for (const st of [L.stock, L.cave?.stock]) {
        if (!st || amt <= 1e-9) continue;
        const x = min(amt, st[k] || 0); if (x <= 1e-9) continue;
        st[k] -= x; guard.stock[k] = (guard.stock[k] || 0) + x; amt -= x; T(s).elitePago = (T(s).elitePago || 0) + x;
      }
      if (amt < .3) { T(s).eliteGuarda = (T(s).eliteGuarda || 0) + 1; if (typeof Social !== 'undefined') Social.tie(guard, L, .03) }
    }
  }
  const summary = s => ({ guardas: (s.tot || {}).eliteGuarda || 0, pago: +((s.tot || {}).elitePago || 0).toFixed(2) });
  return { bias, minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'EliteCoesao', ordem: 100, mod: EliteCoesao });