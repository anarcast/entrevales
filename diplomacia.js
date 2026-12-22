/* diplomacia.js — O que vem depois do tributo e da aliança entre Estados (SPEC Pactos inter-Estados, #182).
   Quem decide tributo e aliança é só tributo.js (s.est.tributos, s.est.aliancas). Este módulo lê esses registros e acrescenta:
   ajuda       a cada 10 min, se um dos aliados está em guerra e o outro não, o governante do que está em paz envia .4 de comida ao outro
               (de agente para agente), e os dois Estados ganham legitimidade +.005.
   anexação    a cada 60 min de tributo pago, o Estado que paga perde .01 de legitimidade. Com 3 desses ciclos e legitimidade <.2 ele se dissolve
               no que recebe: os grupos passam para ele, a sede some e os policiais ficam livres. Não há voto: é a queda de quem não se sustenta.
   Contadores s.tot.dipAjuda, dipAnexacao. cfg.diplomacia=0 desliga; sem tributo.js (cfg.tributo=0) não há o que ler. Sem s.rng.
   NÃO feito: a união voluntária por voto. Limiares são palpites. */
const Diplomacia = (() => {
  'use strict';
  const { min, max } = Math;
  const T = s => s.tot ??= {};
  function move(s, from, to, amt) {
    let got = 0; for (const k of s.econ.FOOD) { if (amt - got <= 1e-9) break; got += s.econ.give(from, to, k, amt - got); } return got;
  }
  // Os dois Estados têm grupos em guerra aberta um com o outro?
  const foes = (s, A, B) => !!s.pol?.wars?.some(w => !w.over && (A.groups.has(w.a) && B.groups.has(w.b) || A.groups.has(w.b) && B.groups.has(w.a)));
  // O Estado tem algum grupo em guerra com gente de fora?
  const warring = (s, st) => !!s.pol?.wars?.some(w => !w.over && st.groups.has(w.a) !== st.groups.has(w.b));
  function annex(s, weak, strong) {
    for (const g of weak.groups) strong.groups.add(g);
    weak.groups = new Set(); weak.dead = true; if (weak.seat) s.objects.delete(weak.seat.uid);
    for (const id of weak.enforcers || []) if (s.all[id]?.enforcer === weak.id) s.all[id].enforcer = null;
    for (const t of s.est.tributos) if (t.from === weak.id || t.to === weak.id) t.done = true;
    T(s).dipAnexacao = (T(s).dipAnexacao || 0) + 1;
    s.emit('rule', strong.ruler, 'O Estado de ' + s.all[weak.ruler].name + ' foi anexado ao de ' + s.all[strong.ruler].name + ' depois de pagar tributo.', 1, strong.seat.x, strong.seat.y);
  }
  function minute(s) {
    if (s.cfg.diplomacia === 0 || s.tick % 10 || typeof Estado === 'undefined') return;
    const by = new Map(Estado.alive(s).filter(st => s.all[st.ruler] && !s.all[st.ruler].dead).map(st => [st.id, st]));
    for (const al of s.est?.aliancas || []) {
      const A = by.get(al.a), B = by.get(al.b); if (al.done || !A || !B) continue;
      const wA = warring(s, A), wB = warring(s, B); if (wA === wB) continue;
      const src = wA ? B : A, dst = wA ? A : B, x = move(s, s.all[src.ruler], s.all[dst.ruler], .4);
      if (x > 0) { T(s).dipAjuda = (T(s).dipAjuda || 0) + x; src.legit = min(1, src.legit + .005); dst.legit = min(1, dst.legit + .005); }
    }
    for (const t of s.est?.tributos || []) {
      const weak = by.get(t.from), strong = by.get(t.to);
      if (t.done || !weak || !strong || weak.dead || strong.dead || !(t.paid > (t.pagoCiclo || 0)) || s.frame - (t.ciclo ?? t.since) < 60 * 120) continue;
      t.ciclo = s.frame; t.pagoCiclo = t.paid; t.ciclos = (t.ciclos || 0) + 1; weak.legit = max(0, weak.legit - .01);
      if (t.ciclos >= 3 && weak.legit < .2) annex(s, weak, strong);
    }
  }
  const summary = s => { const t = s.tot || {}; return { ajuda: +(t.dipAjuda || 0).toFixed(2), anexacoes: t.dipAnexacao || 0 }; };
  return { minute, summary, foes };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Diplomacia', ordem: 100, mod: Diplomacia });
