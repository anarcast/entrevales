/* riscos.js — Riscos no fundo da caverna (CV-7, #557; SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE §6). Só com cavernasEscassas=1.
   AR: cada nível tem 12. Quem desce gasta 1/min (tocha, mais 1,5); repõe 4/min na galeria e 1,5 no fundo; fechada, nada.
   DESABAMENTO grave: cresce com o que já se cavou e com a profundidade; escora reduz a um quinto. Fere e pode fechar a boca (Tampa: quem está dentro fica preso).
   MORCEGOS: parte das cavernas de prof 3. Luz os agita: mordida, às vezes raiva. Guano (gu) dá mal do pulmão.
   SABER: ninguém calcula o perigo antes de ver ou ouvir. a.medoCaverna (caverna → peso) sai do acidente, passa em casa e pesa em explorar e minerar.
   ESCORAR: quem conhece o perigo pode gastar 2 de madeira numa escora. cfg.riscosCaverna=0 desliga. Medidas: s.tot.risco*. */
var Riscos = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, AR = 12, MADEIRA = 2, VE = 140;
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y), tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const on = s => s.cfg.cavernasEscassas === 1 && s.cfg.riscosCaverna !== 0;
  const morcegos = c => (c.prof || 1) >= 3 && [...String(c.uid)].reduce((v, x) => v * 31 + x.charCodeAt(0) >>> 0, 7) % 3 > 0;
  const medo = (s, a, c) => on(s) ? a.medoCaverna?.get(c.uid) || 0 : 0;
  function aprende(a, c, x) { const m = a.medoCaverna ??= new Map(); m.set(c.uid, min(2, max(m.get(c.uid) || 0, x))) }
  function testemunhas(s, c, x) { for (const b of s.agents) if (!b.dead && dist(b, c) < VE) aprende(b, c, x) }
  // Ar do nível depois de repor o que entrou desde a última descida.
  function ar(s, c, n) {
    const A = (c.ar ??= {})[n] ??= { v: AR, f: s.frame };
    if (!c.closed) A.v = min(AR, A.v + (n >= 2 ? 1.5 : 4) * (s.frame - A.f) / FPM);
    A.f = s.frame; return A;
  }
  // Chamado por gruta.js e mineracao-caverna.js ao fim de cada descida (n = nível, t = duração em minutos).
  function desceu(s, a, c, n, t, minerou) {
    if (!on(s) || !c || !n || a.dead) return;
    const tocha = s.econ.toolTier(a, 'torch') > 0, A = ar(s, c, n);
    A.v = max(0, A.v - t * (1 + (tocha ? 1.5 : 0)));
    if (A.v < .35 * AR) { a.energy = max(0, a.energy - 4); aprende(a, c, .4); tally(s, 'riscoArBaixo') }
    if (A.v <= 0) { tally(s, 'riscoSemAr'); testemunhas(s, c, 1.5); Life.hurt(s, a, 25, 'asfixia'); if (a.dead) return }
    const cavado = c.cavado?.[n] || 0;
    if (s.rng() < (minerou ? .006 : .003) * n * (1 + min(8, cavado) / 4) * (c.escora ? .2 : 1)) {
      tally(s, 'riscoDesabamento'); testemunhas(s, c, 1.5);
      s.emit('death', a.id, a.name + ' foi apanhado por um desabamento numa caverna.', 2, c.x, c.y);
      const fecha = s.rng() < .3; c.escora = 0;
      Life.hurt(s, a, 15 + 45 * s.rng(), 'desabamento'); if (!a.dead && typeof Health !== 'undefined') Health.wound(s, a, 12);
      if (fecha && typeof Tampa !== 'undefined' && Tampa.on(s)) { Tampa.desaba(s, c); tally(s, 'riscoPreso') }
      if (a.dead) return;
    }
    // Fumaça de um fogo aceso junto à boca espanta os morcegos enquanto durar.
    if (tocha && morcegos(c) && !(s.fires || []).some(f => dist(f, c) < 60) && s.rng() < .1) {
      tally(s, 'riscoMorcego'); aprende(a, c, .5); Life.hurt(s, a, 3, 'morcego');
      if (!a.dead && typeof Health !== 'undefined') { Health.wound(s, a, 4); if (s.rng() < .05 && Health.expose(s, a, 'raiva', 2)) tally(s, 'riscoRaiva') }
    }
  }
  function guano(s, a, q) { if (on(s) && typeof Health !== 'undefined' && s.rng() < .2 && Health.expose(s, a, 'pulmao', .2 * q)) tally(s, 'riscoPulmao') }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.pregnant || a.preso || !a.medoCaverna?.size || CavernaUso.available(a, 'w') < MADEIRA) return;
    for (const c of s.world.caves) {
      const m = a.medoCaverna.get(c.uid); if (!m || c.escora || c.closed || c.dead || c.status || dist(a, c) > 480) continue;
      const interesse = (a.cave === c ? 1 : 0) + (a.grutas?.get(c.uid)?.bens?.length ? .6 : 0);
      const v = m * (.3 + interesse) - ctx.work(1) - ctx.travel(c) - ctx.access(c).cost - MADEIRA * (ctx.V.w || .2) * .5;
      if (v > 0) ctx.consider({ kind: 'escorar', site: c, t: 1 }, v);
    }
  }
  function finish(s, a, t) {
    const c = t.site; if (!on(s) || c.escora || c.closed || dist(a, c) > 60 || CavernaUso.available(a, 'w') < MADEIRA) return 0;
    s.acc.input.w = (s.acc.input.w || 0) + s.econ.use(a, 'w', MADEIRA); c.escora = 1; tally(s, 'riscoEscora');
    a.detail = 'Escorou a galeria de uma caverna.'; return 1;
  }
  const label = () => ['Escorando uma galeria', 'build'];
  // Preso: o ar da entrada acaba (um só aguenta uns 96 minutos). E quem mora junto, ou é chegado, ouve o que se viu.
  function minute(s) {
    if (!on(s)) return;
    const presos = new Map();
    for (const a of s.agents) if (!a.dead && a.preso) (presos.get(a.preso) || presos.set(a.preso, []).get(a.preso)).push(a);
    for (const [c, l] of presos) {
      const A = ar(s, c, 0); A.v = max(0, A.v - l.length / 8);
      if (A.v <= 0) for (const a of l) { tally(s, 'riscoSemAr'); Life.hurt(s, a, 12, 'asfixia') }
    }
    for (const a of s.agents) {
      if (a.dead || !a.medoCaverna) continue;
      for (const b of s.agents) if (b !== a && !b.dead && dist(a, b) < 40 && (b.cave === a.cave || (a.ties.get(b.id) || 0) > .5))
        for (const [k, v] of a.medoCaverna) if (!b.medoCaverna?.has(k)) (b.medoCaverna ??= new Map()).set(k, v * .6);
    }
  }
  const summary = s => { const t = s.tot || {}; return { arBaixo: t.riscoArBaixo || 0, semAr: t.riscoSemAr || 0, desabamentos: t.riscoDesabamento || 0, presos: t.riscoPreso || 0, morcegos: t.riscoMorcego || 0, raiva: t.riscoRaiva || 0, pulmao: t.riscoPulmao || 0, escoras: t.riscoEscora || 0 } };
  const KINDS = new Set(['escorar']);
  return { KINDS, on, options, finish, label, minute, desceu, guano, medo, ar, morcegos, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'riscos', ordem: 133, mod: Riscos });
