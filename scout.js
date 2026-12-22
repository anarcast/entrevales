/* scout.js — Tarefa de exploração (scout), ligada ao traço `strategy.explore` (PLANO_MUNDO Fase E, #171).
   Quem tem explore > .5 (ou curiosidade alta) pode sair de casa só para ver o que há além do que conhece: escolhe um ponto seco a 140–420 px da
   caverna, em direção de células ainda desconhecidas (a.know), vai e volta (a tarefa termina lá; a volta é o próximo plano). Ganho: marca as
   células arráveis em 90 px como conhecidas, com a fertilidade percebida com ruído (a.know vira informação de fato, antes só vinha de colher/plantar) e
   mais chance de ver bichos/depósitos (a.know de depósitos já cresce no uso). Custo: só trabalho leve e viagem (o risco de predador NÃO está implementado).
   Valor: .12 + .5·(explore − .5)·novidade − trabalho − viagem; só quando está com folga (sem fome, de dia). cfg.scout=0 desliga.
   Não é uma ação obrigatória: quem não explora (explore ≤ .5) quase nunca sai (valor negativo). */
const Scout = (() => {
  'use strict';
  const { min, max, hypot, cos, sin, PI, abs } = Math;
  const KINDS = new Set(['scout']);
  const T = s => s.tot ??= {};
  function pick(s, a) {
    const W = s.world, h = a.cave; if (!h) return null;
    let best = null, bn = -1;
    for (let i = 0; i < 6; i++) {
      const ang = s.rng() * 2 * PI, r = 140 + s.rng() * 280;
      const x = h.x + cos(ang) * r, y = h.y + sin(ang) * r;
      if (x < 20 || y < 20 || x > (W.w || W.width || 1e9) - 20 || y > (W.h || W.height || 1e9) - 20) continue;
      if (W.dry && !W.dry(x, y)) continue;
      const cell = W.cellAt?.(x, y); if (!cell) continue;
      let unk = 0, tot = 0;
      for (const c of W.cells) { if (!c.arable || hypot(c.x - x, c.y - y) > 90) continue; tot++; if (!a.know.has(c.id)) unk++ }
      const nov = tot ? unk / tot : (a.know.has(cell.id) ? 0 : .5);
      if (nov > bn) { bn = nov; best = { x, y, kind: 'spot', nov } }
    }
    return best;
  }
  function options(s, a, ctx) {
    if (s.cfg.scout === 0 || !a.adult || a.pregnant || Life.isNight(s) || (a.energy ?? 100) < 40) return;
    const ex = a.strategy?.explore ?? .5;
    if (ex <= .5 && (a.curiosity || .6) < 1.1) return;
    if (a.scoutAt != null && s.frame - a.scoutAt < 25 * 120) return;
    const spot = pick(s, a); if (!spot || spot.nov < .25) return;
    const v = .12 + .5 * max(0, ex - .5) * spot.nov + .1 * max(0, (a.curiosity || .6) - .8) * spot.nov - ctx.work(.3) - ctx.travel(spot);
    ctx.consider({ kind: 'scout', site: spot, t: .3 }, v);
  }
  function finish(s, a, t) {
    const sp = t.site, W = s.world; a.scoutAt = s.frame;
    let n = 0;
    for (const c of W.cells) {
      if (!c.arable || hypot(c.x - sp.x, c.y - sp.y) > 90 || a.know.has(c.id)) continue;
      const w = .5; a.know.set(c.id, { sum: (c.fert * (.8 + .4 * s.rng())) * w, n: w }); n++;
    }
    const tt = T(s); tt.scouts = (tt.scouts || 0) + 1; tt.scoutCells = (tt.scoutCells || 0) + n;
    a.detail = 'Explorou ' + n + ' lote' + (n === 1 ? '' : 's') + ' novos além de casa.';
    if (n > 0 && s.rng() < .2) s.emit('explore', a.id, a.name + ' explorou terras novas.', 1, sp.x, sp.y);
    return 0;
  }
  const label = () => ['Explorando além de casa', 'work'];
  const summary = s => ({ explorados: (s.tot || {}).scouts || 0, lotes: (s.tot || {}).scoutCells || 0 });
  return { options, finish, label, KINDS, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Scout', ordem: 100, mod: Scout });