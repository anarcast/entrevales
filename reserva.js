/* reserva.js — Reserva agrícola mútua (SPEC §21.3, #98).
   Quem tem laço forte (≥.45) com outros dois ou mais forma, sem que ninguém mande, uma reserva comum de grão: na fartura (colheita boa, clima favorável,
   despensa com mais de 5 de comida por morador) deposita .15 do que passa de 5; na seca, no inverno ou numa clima ruim (s.grow < .55 ou estação fria),
   quem é depositante e está com menos de 1 de comida por morador saca até .6 por vez, no máximo o que depositou ao longo do tempo (+.3 de adiantamento).
   O saque sem depósito é recusado (tally reservaNegado): não é seguro, é esmola. A reserva perde .1%/min por podridão. Registra s.tot.reservaDeposito,
   reservaSaque, reservaNegado, reservaPerda e s.reservas (lista). cfg.reserva=0 desliga. Sem s.rng.
   Não é regime escolhido: cada reserva nasce de depósitos de quem tem laços, e some quando esvazia. */
const Reserva = (() => {
  'use strict';
  const { min, max } = Math;
  const T = s => s.tot ??= {};
  const tally = (s, k, n = 1) => { const t = T(s); t[k] = (t[k] || 0) + n };
  const hh = a => max(1, a.household || 1);
  const food = (s, a) => s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock);
  function circle(s, a) {
    const ids = [];
    for (const [id, t] of a.ties || []) { if (t >= .45) { const b = s.all[id]; if (b && !b.dead && b.adult && b !== a) ids.push(id) } }
    return ids;
  }
  function find(s, a, ids) {
    s.reservas ??= [];
    for (const r of s.reservas) if (r.dep.has(a.id) || ids.some(i => r.dep.has(i))) return r;
    return null;
  }
  function minute(s) {
    if (s.cfg.reserva === 0 || s.tick % 5) return;
    s.reservas ??= [];
    const ag = s.agents.filter(a => !a.dead && a.adult);
    let gr = 0; for (const a of ag) gr += s.grow ? s.grow(a) : 1; gr /= max(1, ag.length);
    const lean = gr < .55;
    for (const r of s.reservas) { const l = r.g * .005; r.g -= l; tally(s, 'reservaPerda', l); if (s.acc?.lost) s.acc.lost.g = (s.acc.lost.g || 0) + l }
    for (const a of ag) {
      const ids = circle(s, a); if (ids.length < 2) continue;
      const f = food(s, a), n = hh(a);
      let r = find(s, a, ids);
      if (!lean && f > 5 * n && (a.stock.g || 0) + (a.cave.stock.g || 0) > .5) {
        const x = min(.15 * (f - 5 * n), .6);
        const kk = (a.stock.g || 0) >= x ? a.stock : a.cave.stock;
        const g = s.econ.use ? s.econ.use(a, 'g', x) : 0;
        if (g > 0) {
          if (!r) { r = { g: 0, dep: new Map(), draw: new Map() }; s.reservas.push(r) }
          r.g += g; r.dep.set(a.id, (r.dep.get(a.id) || 0) + g); tally(s, 'reservaDeposito', g);
        }
      } else if ((lean || f < 1 * n) && f < 1 * n && r) {
        const credit = (r.dep.get(a.id) || 0) + .3 - (r.draw.get(a.id) || 0);
        if (credit <= 0 || !r.dep.has(a.id)) { tally(s, 'reservaNegado'); continue }
        const x = min(.6, r.g, credit); if (x < .05) continue;
        r.g -= x; a.stock.g = (a.stock.g || 0) + x; r.draw.set(a.id, (r.draw.get(a.id) || 0) + x); tally(s, 'reservaSaque', x);
      }
    }
    s.reservas = s.reservas.filter(r => r.g > .02 || r.dep.size > 0 && r.g > 0);
  }
  const summary = s => { const t = s.tot || {}; return { reservas: (s.reservas || []).length, estoque: +(s.reservas || []).reduce((v, r) => v + r.g, 0).toFixed(2), deposito: +(t.reservaDeposito || 0).toFixed(2), saque: +(t.reservaSaque || 0).toFixed(2), negado: t.reservaNegado || 0 } };
  return { minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Reserva', ordem: 100, mod: Reserva });