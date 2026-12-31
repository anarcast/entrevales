/* arapuca.js — Armadilha de urso em qualquer ponto seco ou dentro da caverna (CV-9, #559; SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE §9).
   A eficácia vem de o urso passar por ali: por minuto com urso a menos de 60 px, 2% em campo aberto, 25% na caverna; 60% quando ele entra ou sai da hibernação.
   NINGUÉM SABE: a.arapucaSaber.{aberto,caverna} = {t,a} (tentativas e acertos). Todos começam em (1 + a)/(10 + t), igual para os dois lugares;
   muda pela própria armadilha, por ver a presa e por ouvir quem mora junto.
   QUEM NÃO FOI AVISADO SE FERE. Marcar (mais .3 de trabalho) deixa a armadilha visível a todos; avisar quem mora junto ou é do grupo também protege.
   Urso morto na caverna: carne e pele viram estoque dela, mesmo acima do limite. Fora, carcaça no chão como a da caça.
   cfg.armadilhaUrso=0 desliga. Medidas: s.tot.arapuca*. */
var Arapuca = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, MADEIRA = 2, PEDRA = 1, PERTO = 60, VIDA = 30;
  const P = { aberto: .02, caverna: .25, hiberna: .6 };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y), tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const on = s => s.cfg.armadilhaUrso !== 0;
  const urso = n => n && !n.dead && n.species === 'urso' && !n.pen && n.wild !== false;
  const lista = s => s.arapucas ??= [];
  const saber = (a, l) => (a.arapucaSaber ??= { aberto: { t: 0, a: 0 }, caverna: { t: 0, a: 0 } })[l];
  const esperado = (a, l) => { const k = saber(a, l); return (1 + k.a) / (10 + k.t) };
  function anota(a, l, pegou, peso = 1) { const k = saber(a, l); k.t += peso; if (pegou) k.a += peso }
  // Quem ouve aproxima o que sabe do que o outro viveu; o ouvido pesa menos que o vivido (um quinto da diferença).
  function ouve(b, a) { for (const l of ['aberto', 'caverna']) { const x = saber(a, l), y = saber(b, l); y.t += .2 * max(0, x.t - y.t); y.a += .2 * max(0, x.a - y.a) } }
  const ve = (s, x, y, r = 200) => s.agents.filter(a => !a.dead && a.adult && hypot(a.x - x, a.y - y) < r);
  const conhece = (p, a) => p.marcada || p.dono === a.id || p.sabe.has(a.id);
  const ursos = s => (s.world.animals || []).filter(urso);
  // Onde a pessoa vê motivo: perto de um urso que ela enxerga (350 px). Na caverna vazia ao lado dele, ou no chão entre ele e a casa.
  function lugares(s, a) {
    const n = ursos(s).filter(n => dist(a, n) < 350).sort((x, y) => dist(a, x) - dist(a, y))[0];
    if (!n || !a.cave) return [];
    const out = [];
    const c = s.world.caves.filter(c => !c.dead && !c.closed && c !== a.cave && !s.agents.some(b => !b.dead && b.cave === c) && dist(n, c) < 250).sort((x, y) => dist(n, x) - dist(n, y))[0];
    if (c) out.push({ lugar: 'caverna', site: c, urso: n });
    const chao = { x: (n.x + a.cave.x) / 2, y: (n.y + a.cave.y) / 2 };
    if (!s.world.cellAt?.(chao.x, chao.y)?.water) out.push({ lugar: 'aberto', site: chao, urso: n });
    return out.filter(o => !lista(s).some(p => dist(p, o.site) < PERTO));
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.pregnant || s.frame < (a.arapucaAt || 0)) return;
    a.arapucaAt = s.frame + FPM / 2;
    if (CavernaUso.available(a, 'w') < MADEIRA || CavernaUso.available(a, 's') < PEDRA || lista(s).filter(p => p.dono === a.id).length >= 2) return;
    for (const o of lugares(s, a)) {
      const perigo = .6 + min(1.5, a.threat || 0) + (dist(o.urso, a.cave) < 250 ? 1 : 0), carne = .5 * (ctx.V.m || .5) * min(6, o.urso.meat || 4);
      const marca = (a.solidarity ?? .5) > .4, t = marca ? 1.3 : 1;
      const v = esperado(a, o.lugar) * 3 * (perigo + carne) - ctx.work(t) - ctx.travel(o.site) - MADEIRA * (ctx.V.w || .2) * .5 - PEDRA * (ctx.V.s || .2) * .5;
      if (v > 0) ctx.consider({ kind: 'armarUrso', site: o.site, lugar: o.lugar, marca, t }, v);
    }
  }
  function finish(s, a, t) {
    if (!on(s) || dist(a, t.site) > PERTO || CavernaUso.available(a, 'w') < MADEIRA || CavernaUso.available(a, 's') < PEDRA) return 0;
    for (const [k, q] of [['w', MADEIRA], ['s', PEDRA]]) s.acc.input[k] = (s.acc.input[k] || 0) + s.econ.use(a, k, q);
    lista(s).push({ x: t.site.x, y: t.site.y, c: t.lugar === 'caverna' ? t.site : null, lugar: t.lugar, dono: a.id, desde: s.frame, marcada: !!t.marca, sabe: new Set(), quase: false });
    tally(s, 'arapucaArmada_' + t.lugar); if (t.marca) tally(s, 'arapucaMarcada');
    a.detail = 'Armou uma armadilha de urso' + (t.marca ? ' e deixou marca.' : '.'); return 1;
  }
  const label = (s, a, t) => ['Armando uma armadilha de urso ' + (t.lugar === 'caverna' ? 'na caverna' : 'no mato'), 'build'];
  function mata(s, p, n) {
    n.dead = true; n.cause = 'caça'; s.acc.kills = (s.acc.kills || 0) + 1; tally(s, 'kills'); tally(s, 'arapucaUrso_' + p.lugar);
    const carne = n.meat || 0, pele = Nature.SPECIES?.[n.species]?.hide || 0, dono = s.all[p.dono];
    if (n.hibernating) { n.hibernating = false; if (n.hcave?.status === 'hibernating') n.hcave.status = null; n.hcave = null }
    if (p.c) {
      for (const [k, q] of [['m', carne], ['pe', pele]]) if (q > 0) { p.c.stock[k] = (p.c.stock[k] || 0) + q; s.acc.produced[k] = (s.acc.produced[k] || 0) + q }
    } else (s.rangedPiles ??= []).push({ kind: 'carcass', owner: p.dono, x: n.x, y: n.y, amount: carne, until: s.frame + 1200 });
    const viu = ve(s, p.x, p.y); if (dono && !dono.dead && !viu.includes(dono)) viu.push(dono);
    for (const a of viu) anota(a, p.lugar, true, a === dono ? 1 : .5);
    s.emit('predator', p.dono, 'Um urso caiu numa armadilha ' + (p.c ? 'dentro de uma caverna.' : 'no mato.'), 2, p.x, p.y);
  }
  // A armadilha de entrada de works.js (só defendia) é o mesmo objeto: urso que passa pela boca cai nela como numa da caverna e gasta uma carga.
  function entradas(s, mudou) {
    for (const w of s.works || []) {
      if (w.type !== 'armadilha' || !w.done || w.dead || !(w.charges ?? 4)) continue;
      const n = ursos(s).find(n => dist(n, w) < PERTO); if (!n) continue;
      const c = s.world.caves.find(c => !c.dead && dist(c, w) < 45) || null;
      if (s.rng() < (c && mudou.has(n) ? P.hiberna : P.caverna)) { w.charges = max(0, (w.charges ?? 4) - 1); tally(s, 'arapucaEntrada'); mata(s, { x: w.x, y: w.y, c, lugar: 'caverna', dono: typeof w.owner === 'number' ? w.owner : -1 }, n) }
    }
  }
  function minute(s) {
    if (!on(s)) return;
    // Quem sai ou entra na hibernação passa pela boca: guarda-se o estado anterior de cada urso.
    const mudou = new Set();
    for (const n of ursos(s)) { const h = !!n.hibernating; if (n.arapucaH !== undefined && n.arapucaH !== h) mudou.add(n); n.arapucaH = h }
    entradas(s, mudou);
    const l = lista(s); if (!l.length) return;
    for (let i = l.length - 1; i >= 0; i--) {
      const p = l[i], dono = s.all[p.dono];
      // Avisar: quem mora junto ou é do grupo e está perto do dono fica sabendo, e ouve o que ele já aprendeu.
      if (dono && !dono.dead && (dono.solidarity ?? .5) > .2) for (const b of s.agents)
        if (b !== dono && !b.dead && dist(b, dono) < 40 && (b.cave === dono.cave || dono.group >= 0 && b.group === dono.group || (dono.ties.get(b.id) || 0) > .5)) { if (!p.sabe.has(b.id)) ouve(b, dono); p.sabe.add(b.id) }
      const n = ursos(s).find(n => dist(n, p) < PERTO);
      if (n) {
        p.quase = true;
        const chance = p.c && mudou.has(n) ? P.hiberna : P[p.lugar];
        if (s.rng() < chance) { mata(s, p, n); l.splice(i, 1); continue }
      }
      const vitima = s.agents.find(a => !a.dead && dist(a, p) < 14 && !conhece(p, a));
      if (vitima && s.rng() < .3) {
        tally(s, 'arapucaFerido'); p.sabe.add(vitima.id); Life.hurt(s, vitima, 12 + 10 * s.rng(), 'armadilha');
        if (!vitima.dead && typeof Health !== 'undefined') Health.wound(s, vitima, 10);
        if (!vitima.dead && dono && !dono.dead) Social.grudge(vitima, dono.id, .5);
        l.splice(i, 1); continue;
      }
      if (s.frame - p.desde > VIDA * FPM) {
        // Só conta como tentativa fracassada o que o dono pode julgar: a armadilha venceu sem pegar.
        if (dono && !dono.dead) anota(dono, p.lugar, false);
        l.splice(i, 1);
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { abertas: t.arapucaArmada_aberto || 0, naCaverna: t.arapucaArmada_caverna || 0, ursosAbertos: t.arapucaUrso_aberto || 0, ursosNaCaverna: t.arapucaUrso_caverna || 0, feridos: t.arapucaFerido || 0, marcadas: t.arapucaMarcada || 0 } };
  const KINDS = new Set(['armarUrso']);
  return { KINDS, on, options, finish, label, minute, lugares, esperado, anota, ouve, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'arapuca', ordem: 134, mod: Arapuca });
