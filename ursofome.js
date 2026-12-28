/* ursofome.js — Fome de outono, sono econômico e fúria do urso (SPEC §24.6, Issue #80). Complementa urso.js (#81, Claude 2), que já faz a
   hibernação em caverna desabitada, a perda de 50% da comida solta e o despertar (primavera, provocado, fogo).
   - Hiperfagia (outono, season 2): urso selvagem e solto, sem estar saciado, sente o cheiro de comida solta (f, g, m, p) em caverna
     a até 400 px sem adulto a menos de 60 px, vai até lá e come (até .5/min): comida sai do estoque como perda (acc.lost) e vira
     saciedade do urso. Caverna vigiada, com gente por perto, não é saqueada.
   - Sono econômico: hibernando, o urso gasta 10% da comida de um bicho acordado (fator em nature.js); sem isso acordava faminto.
   - Fúria: o urso acordado por intrusão (n.enraged de urso.js) morde 1,8× (fator na mordida, economy.js) e persegue quem está a até 150 px
     da toca, ainda que saciado; quem passa disso fica fora do alcance e o urso volta para a entrada.
   cfg.bearHunger=0 desliga tudo (fatores 1, nenhum saque, nenhuma perseguição extra). Sem s.rng. Contadores s.tot.ursoSaque, ursoComeu, ursoFuria. */
const UrsoFome = (() => {
  'use strict';
  const FPM = 120, FOOD = ['f', 'g', 'm', 'p'], SMELL = 400, GUARD = 60, LEASH = 150, BITE = 1.8, EAT = .5;
  const hyp = Math.hypot, dist = (a, b) => hyp(a.x - b.x, a.y - b.y);
  const on = s => (s.cfg.bearHunger ?? 1) > 0;
  const T = s => s.tot ??= {};
  const tally = (s, k, n = 1) => { const t = T(s); t[k] = (t[k] || 0) + n };
  const bear = n => n && !n.dead && n.species === 'urso' && n.wild !== false && !n.pen;
  const angry = (s, n) => bear(n) && (n.enraged || 0) > s.frame;
  const loose = c => FOOD.reduce((v, k) => v + (c.stock?.[k] || 0), 0);
  function metab(s, n) { return on(s) && n.hibernating && n.species === 'urso' ? .1 : 1 }
  function biteMul(s, n) { return on(s) && angry(s, n) ? BITE : 1 }
  // Chamado na escolha de presa (economy.js): em fúria, a presa é quem está perto da toca, com ou sem fome.
  function fury(s, n) {
    if (!on(s) || !bear(n)) return;
    if (!angry(s, n)) { if (n.den) n.den = null; return }
    if (!n.den) { n.den = { x: n.x, y: n.y }; tally(s, 'ursoFuria') }
    let best = null, bd = LEASH;
    for (const a of s.agents) { if (a.dead || s.walled?.(a) || a.dentro && Dentro.escondida(a, n)) continue; const d = dist(a, n.den); if (d < bd) { bd = d; best = a } }
    n.prey = best;
    if (!best) { n.tx = n.den.x; n.ty = n.den.y }
  }
  function minute(s) {
    if (!on(s) || UrsoInvasao.on(s) || s.climate?.season !== 2) return;
    const W = s.world, m = s.acc;
    for (const n of W.animals) {
      if (!bear(n) || n.hibernating || angry(s, n) || (n.food ?? .5) >= .95) continue;
      let best = null, bd = SMELL;
      for (const c of W.caves) {
        if (c.status === 'hibernating' || c.closed || loose(c) < .3) continue;
        const d = dist(n, c); if (d >= bd) continue;
        if (s.agents.some(a => !a.dead && a.adult && dist(a, c) < GUARD)) continue;
        bd = d; best = c;
      }
      if (!best) { n.raid = null; continue }
      if (bd > 18) { n.tx = best.x; n.ty = best.y; continue }
      let want = Math.min(EAT, (1 - (n.food ?? .5)) / .4), ate = 0;
      for (const k of FOOD) { if (want <= 0) break; const x = Math.min(best.stock[k] || 0, want); if (x <= 0) continue; best.stock[k] -= x; want -= x; ate += x; if (m?.lost) m.lost[k] += x }
      n.food = Math.min(1, (n.food ?? .5) + .4 * ate);
      tally(s, 'ursoComeu', ate);
      if (n.raid !== best.id) {
        n.raid = best.id; tally(s, 'ursoSaque');
        const who = best.owner && !best.owner.dead ? ' de ' + best.owner.name : '';
        s.emit('predator', null, 'Um urso faminto revirou a caverna' + who + ' e comeu a comida guardada.', 1, best.x, best.y);
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { saques: t.ursoSaque || 0, comeu: +(t.ursoComeu || 0).toFixed(2), furias: t.ursoFuria || 0 } };
  return { minute, metab, biteMul, fury, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'UrsoFome', ordem: 100, mod: UrsoFome });
