/* base.js — Extensão da Base por presentes (SPEC §20.4, #103; Gudeman).
   Quem distribui o fundo do grupo (polity.js 'redistribute') e vê, a menos de 200 px do fundo, um estranho com fome (energia <55, sem grupo ou de outro grupo, comida <.8)
   dá-lhe um presente do fundo: .5 de alimento (do estoque do fundo para o estranho; conservação intacta). Aceitar insere o receptor na rede de redistribuição:
   a.baseGuest[g.id] = {n, last}; enquanto n>=1 e o último presente tem menos de 40 min, o convidado entra também entre os necessitados do grupo (Base.guests em needyAt).
   Com 3 presentes aceitos, quem não tem grupo se une ao grupo (a.group=g.id, laço .4 com o líder; a base e a escala crescem); quem é de outro grupo continua convidado (aliança frouxa),
   com laço +.04 com o doador. Presente recusado: quem tem rancor >=1,2 do doador ou é do grupo em guerra com o doador não aceita. cfg.base=0 desliga. Sem s.rng.
   s.tot.baseDados, baseUnioes. NÃO feito: o presente de aldeias inteiras e a fissão (§20.4). Limiares são palpites meus. */
const Base = (() => {
  'use strict';
  const { hypot, min } = Math;
  const FPM = 120, WIN = 40 * FPM;
  const T = s => s.tot ??= {};
  const FOODS = ['f', 'g', 'm', 'r', 'y', 't', 'n', 'e'];
  const foodOf = (s, a) => { let n = 0; for (const k of FOODS) n += a.stock[k] || 0; return n };
  const isGuest = (s, b, g) => { const r = b.baseGuest?.[g.id]; return !!r && r.n >= 1 && s.frame - r.last < WIN };
  // Convidados que a lista de necessitados do grupo deve incluir (perto do fundo).
  function guests(s, g, f, a) {
    if (s.cfg.base === 0) return [];
    return s.agents.filter(b => !b.dead && b !== a && b.group !== g.id && isGuest(s, b, g) && b.energy < 60 && hypot(b.x - f.x, b.y - f.y) < 500 && foodOf(s, b) < .8);
  }
  // Chamado ao fim de 'redistribute': um presente do fundo ao estranho mais necessitado perto.
  function gift(s, a, g, f) {
    if (s.cfg.base === 0 || s.econ.foodOf(f.stock) < 1) return 0;
    let best = null;
    for (const b of s.agents) {
      if (b.dead || !b.adult || b.group === g.id || b.energy >= 55 || foodOf(s, b) >= .8 || hypot(b.x - f.x, b.y - f.y) > 200) continue;
      if ((b.grudge?.get(a.id) || 0) >= 1.2) continue;
      if (b.group >= 0 && s.pol?.wars?.some(w => !w.over && ((w.a === b.group && w.b === g.id) || (w.b === b.group && w.a === g.id)))) continue;
      if (!best || b.energy < best.energy) best = b;
    }
    if (!best) return 0;
    let amt = .5, got = 0;
    for (const k of FOODS) { const x = min(amt, f.stock[k] || 0); if (x <= 1e-9) continue; f.stock[k] -= x; best.stock[k] = (best.stock[k] || 0) + x; amt -= x; got += x; if (amt <= 1e-9) break }
    if (got <= 0) return 0;
    const r = (best.baseGuest ??= {})[g.id] ??= { n: 0, last: 0 };
    r.n++; r.last = s.frame; T(s).baseDados = (T(s).baseDados || 0) + 1;
    if (typeof Social !== 'undefined') Social.tie(best, a, .04);
    if (r.n >= 3 && best.group < 0) {
      best.group = g.id; g.members.push(best.id); T(s).baseUnioes = (T(s).baseUnioes || 0) + 1;
      const L = s.all[g.leader]; if (L && typeof Social !== 'undefined') Social.tie(best, L, .4);
      s.emit('rule', best.id, best.name + ' aceitou os presentes do fundo e passou a fazer parte do grupo ' + (g.name || g.id) + '.', 1, f.x, f.y);
    }
    return got;
  }
  const summary = s => ({ presentes: (s.tot || {}).baseDados || 0, unioes: (s.tot || {}).baseUnioes || 0 });
  return { guests, gift, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Base', ordem: 100, mod: Base });