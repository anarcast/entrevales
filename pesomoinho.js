/* pesomoinho.js — O moleiro que rouba no peso (SPEC Moinho, Parte 4; MO-4, #403). O moleiro fica com 3% da farinha (moinhotempo.js); aqui ele pode tirar mais, calado.
   TIRAR A MAIS   até 8% além da parte dele. Puxa para isso a vontade de trapacear e a fome; segura o laço com o freguês e o medo de perder o posto, que
                  cresce com quem já desconfia. Ninguém é ladrão de nascença: o mesmo moleiro tira de um e não de outro.
   DESCONFIAR     o freguês percebe que rendeu pouco, tanto mais quanto mais vezes moeu ali. Pedra gasta também rende pouco: há suspeita injusta.
   PESAR NA FRENTE (espelho)  quem desconfia manda pesar à sua vista: gasta o tempo dos dois. Se o moleiro ia tirar a mais, é pego: má fama com o freguês e com
                  quem está perto, e perde o posto se os donos do moinho lhe dão razão. Se estava certo, a suspeita some e o moleiro ganha crédito.
   DEPOIS         quem foi roubado conta com a perda ao escolher onde moer; o moleiro pego não volta ao posto por 20 min.
   A farinha passa de mão (econ.give). Sem s.rng. cfg.moleiroPeso=0 desliga. Medidas: s.tot.peso_*. */
var PesoMoinho = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, TETO = .08, FORA = 20 * FPM, cl = x => max(0, min(1, x));
  const on = s => s.cfg.moleiroPeso !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['peso_' + k] = (t['peso_' + k] || 0) + n };
  const dado = (a, m) => { const M = a.pesoDe ??= new Map(); let d = M.get(m.id); if (!d) M.set(m.id, d = { vezes: 0, susp: 0, rouba: 0 }); return d };
  // Quanto este moleiro tiraria a mais deste freguês, agora.
  function vontade(s, m, a, d) {
    const medo = .5 * d.susp + (m.pegoPeso ? .3 : 0);
    return TETO * cl(1.1 * (m.social?.betray ?? .3) + .4 * max(0, 50 - m.energy) / 50 - .5 * min(1, m.ties.get(a.id) || 0) - .3 * (m.solidarity ?? .5) - medo);
  }
  // Chamado quando o freguês termina de moer: devolve a fração a mais que o moleiro leva.
  function pesa(s, w, a) {
    const m = s.all[w.moleiro]; if (!on(s) || !m || m === a) return 0;
    const d = dado(a, m), quer = vontade(s, m, a, d); d.vezes++;
    if (d.susp >= .5) {
      CustosTroca.hold(s, a, m, 12, 12, 'busca'); tally(s, 'conferiu');
      if (quer > .005) return pego(s, w, a, m, d, quer);
      d.susp = 0; d.rouba *= .5; Social.observe(s, a, m.id, true, .5); tally(s, 'honesto'); return 0;
    }
    // Rendeu pouco? Quem moeu muitas vezes sabe quanto a medida dá; a pedra gasta engana.
    const conhece = min(1, d.vezes / 5); d.susp = min(1, d.susp * .97 + quer / TETO * (.08 + .25 * conhece) + (w.corte < .5 ? .06 * conhece : 0));
    if (quer > 0) tally(s, 'roubou'); return quer;
  }
  function pego(s, w, a, m, d, quer) {
    d.susp = 0; d.rouba = quer; m.pegoPeso = s.frame; tally(s, 'pego'); Social.observe(s, a, m.id, false, 1.2); Social.grudge(a, m.id, .5);
    for (const b of s.agents) if (b !== a && b !== m && !b.dead && b.adult && hypot(b.x - w.x, b.y - w.y) < 170) Social.observe(s, b, m.id, false, .5);
    // Os donos decidem se ele fica: pesa o que pensam dele agora contra o que pensam de quem reclama.
    const L = typeof Moinho !== 'undefined' ? Moinho.owners(s, w).map(x => x.a).filter(x => x && x !== m) : [], tira = !L.some(x => x === a) && L.length ? L.filter(x => Social.rel(x, a.id) + .15 >= Social.rel(x, m.id)).length * 2 > L.length : true;
    if (tira) { w.moleiroAte = s.frame; (w.semPosto ??= new Map()).set(m.id, s.frame + FORA); tally(s, 'perdeuPosto') }
    s.emit('punish', a.id, a.name + ' pesou a farinha e viu que ' + m.name + ' tirava a mais no moinho' + (tira ? '; perdeu o posto.' : '.'), 1, w.x, w.y); return 0;
  }
  // O que o freguês conta perder no peso com o moleiro de agora, e se esta pessoa pode assumir o posto.
  const conta = (s, w, a) => on(s) ? a.pesoDe?.get(w.moleiro)?.rouba || 0 : 0;
  const barrado = (s, w, a) => on(s) && (w.semPosto?.get(a.id) || 0) > s.frame;
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('peso_')));
  return { on, vontade, pesa, conta, barrado, summary };
})();
