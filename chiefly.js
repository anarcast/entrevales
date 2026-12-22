/* chiefly.js — Chiefly Due: tributo do chefe reificado e redistribuição obrigatória (SPEC §20.2.3, #102; Sahlins, Gudeman).
   Só há chefia quando o grupo trata o grupo como ente real: Reify.has(s, g.id, 'group:'+g.id, THETA_PLENO) (>=.55) e o líder está vivo. A cada 30 min o chefe recolhe
   .25 de alimento de cada membro adulto que tenha mais de 6 (agente→agente, tabuleta em stock.tb não é necessária: o tributo fica no estoque do chefe). Em seguida deve
   redistribuir: devolve a membros com energia <60 e pouca comida (<.8) uma parcela share = .3 + .6·solidariedade do chefe do que recolheu, em porções de .5.
   Se devolve menos de 50% do que recolheu, cada membro tributado ganha rancor .15 contra o chefe nesse ciclo e, com rancor >=1,2, desliga-se do grupo (deserção).
   g.chiefly = {tomado, devolvido, ciclos}. Sem s.rng. s.tot.chiefTributo, chiefDevolvido, chiefDesercao. cfg.chiefly=0 desliga.
   NÃO feito: o chefe pagar também armas e celeiro de emergência (só redistribui comida). Limiares são palpites meus. */
const Chiefly = (() => {
  'use strict';
  const { min, max } = Math;
  const FOODS = ['f', 'g', 'm', 'r', 'y', 't', 'n', 'e'];
  const T = s => s.tot ??= {};
  const food = a => { let n = 0; for (const k of FOODS) n += a.stock[k] || 0; return n };
  function take(from, to, amt) {
    let got = 0;
    for (const k of FOODS) { const x = min(amt - got, from.stock[k] || 0); if (x <= 1e-9) continue; from.stock[k] -= x; to.stock[k] = (to.stock[k] || 0) + x; got += x; if (amt - got <= 1e-9) break }
    return got;
  }
  function minute(s) {
    if (s.cfg.chiefly === 0 || s.tick % 30 || typeof Reify === 'undefined') return;
    for (const g of s.groups) {
      const L = s.all[g.leader]; if (!L || L.dead || g.members.length < 4) continue;
      if (!Reify.has(s, g.id, 'group:' + g.id, Reify.THETA_PLENO)) continue;
      const C = g.chiefly ??= { tomado: 0, devolvido: 0, ciclos: 0 };
      const tributed = []; let taken = 0;
      for (const id of g.members) { const b = s.all[id]; if (!b || b.dead || b === L || !b.adult || food(b) <= 6) continue; const x = take(b, L, .25); if (x > 0) { taken += x; tributed.push(b) } }
      if (taken <= 0) continue;
      T(s).chiefTributo = (T(s).chiefTributo || 0) + taken; C.tomado += taken; C.ciclos++;
      const share = .3 + .6 * (L.solidarity ?? .5);
      let due = taken * share, back = 0;
      const needy = g.members.map(id => s.all[id]).filter(b => b && !b.dead && b !== L && b.energy < 60 && food(b) < .8).sort((x, y) => x.energy - y.energy);
      for (const b of needy) { if (due <= 1e-9) break; const x = take(L, b, min(.5, due)); due -= x; back += x }
      C.devolvido += back; T(s).chiefDevolvido = (T(s).chiefDevolvido || 0) + back;
      if (back < .5 * taken) {
        for (const b of tributed) {
          if (typeof Social !== 'undefined') Social.grudge(b, L.id, .15);
          if ((b.grudge?.get(L.id) || 0) >= 1.2 && b.group === g.id) { b.group = -1; g.members = g.members.filter(i => i !== b.id); T(s).chiefDesercao = (T(s).chiefDesercao || 0) + 1 }
        }
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { tributo: +(t.chiefTributo || 0).toFixed(2), devolvido: +(t.chiefDevolvido || 0).toFixed(2), desercoes: t.chiefDesercao || 0 } };
  return { minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Chiefly', ordem: 100, mod: Chiefly });