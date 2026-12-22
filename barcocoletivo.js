/* barcocoletivo.js — Barco de uso comum (#134, parte). Canoa e barco à vela ficam na caverna de um dono; quem tem laço forte com ele (>=.6)
   ou é do mesmo grupo e mora a menos de 320 px do abrigo do barco também navega com ele (empréstimo), sem tirar o barco do dono. O dono continua
   a usá-lo; o uso alheio desgasta: a cada travessia emprestada o barco perde .0015 (lançado em acc.lost) e o dono ganha um favor (laço +.02).
   Barco.level(s,a): 0 sem barco, 1 canoa, 2 barco à vela. Cache por agente a cada ~64 quadros. cfg.barcoComum=0 desliga (só o próprio barco vale).
   Sem s.rng. Não faz: tripulação com carga somada (fica no #134). */
const Barco = (() => {
  'use strict';
  const own = (s, a) => ((s.cfg.barcoVela !== 0 && ((a.stock.vl || 0) + (a.cave?.stock.vl || 0)) >= 1) ? 2 : ((a.stock.cn || 0) + (a.cave?.stock.cn || 0)) >= 1 ? 1 : 0);
  function level(s, a) {
    const mine = own(s, a);
    if (mine === 2 || s.cfg.barcoComum === 0 || !a.cave) return mine;
    const c = a._barco;
    if (c && s.frame - c.f < 64) return Math.max(mine, c.l);
    let l = 0, host = null;
    for (const b of s.agents) {
      if (b === a || b.dead || !b.adult || !b.cave || b.cave === a.cave) continue;
      const lv = own(s, b); if (lv <= l) continue;
      if (Math.hypot(b.cave.x - a.cave.x, b.cave.y - a.cave.y) > 320) continue;
      if ((a.ties?.get(b.id) || 0) >= .6 || (a.group >= 0 && a.group === b.group)) { l = lv; host = b; }
    }
    a._barco = { f: s.frame, l, host: host?.id };
    return Math.max(mine, l);
  }
  // Chamado ao concluir uma travessia: o dono do barco emprestado ganha o favor e o barco desgasta.
  function used(s, a) {
    if (s.cfg.barcoComum === 0 || own(s, a) || !a._barco?.host) return;
    const h = s.all[a._barco.host]; if (!h || h.dead) return;
    for (const k of ['vl', 'cn']) { const st = h.cave.stock[k] >= 1 ? h.cave.stock : h.stock[k] >= 1 ? h.stock : null; if (st) { const x = Math.min(st[k], .0015); st[k] -= x; (s.acc.lost[k] = (s.acc.lost[k] || 0) + x); break; } }
    if (a.ties && h.ties) { a.ties.set(h.id, (a.ties.get(h.id) || 0) + .02); h.ties.set(a.id, (h.ties.get(a.id) || 0) + .02); }
    const T = s.tot ??= {}; T.barcoEmprestado = (T.barcoEmprestado || 0) + 1;
  }
  // Quem está sobre a água com barco emprestado paga o desgaste (a cada ~3 s de jogo, uma vez por travessia contínua).
  function minute(s) {
    if (s.cfg.barcoComum === 0 || s.tick % 2) return;
    for (const a of s.agents) {
      if (a.dead || !a._barco?.host || !s.world.wet?.(a.x, a.y)) continue;
      if (s.frame - (a._barcoU ?? -1e9) < 600) continue;
      a._barcoU = s.frame; used(s, a);
    }
  }
  // Carga que o barco leva por quem está sobre a água (#134): canoa 3 e barco à vela 6 unidades acima do que mãos e mochila levam, mais 2 por tripulante
  // (até 2) que esteja a menos de 40 px, também sobre a água e com o mesmo barco ao alcance. Fora da água vale 0. cfg.barcoCarga=0 desliga.
  function carga(s, a) {
    if (s.cfg.barcoCarga === 0 || !s.world.wet?.(a.x, a.y)) return 0;
    const lv = level(s, a); if (!lv) return 0;
    let crew = 0;
    for (const b of s.agents) { if (b === a || b.dead || !b.adult || Math.hypot(b.x - a.x, b.y - a.y) > 40 || !s.world.wet?.(b.x, b.y)) continue; if (++crew >= 2) break }
    const c = (lv === 2 ? 6 : 3) + 2 * crew, T = s.tot ??= {}; T.barcoCarga = (T.barcoCarga || 0) + 1;
    return c;
  }
  const summary = s => ({ emprestimos: s.tot?.barcoEmprestado || 0 });
  return { level, used, minute, carga, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Barco', ordem: 100, mod: Barco });