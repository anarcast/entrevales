/* pouso.js — Dar pouso e garantir a vaga paga (CV-3, #553; SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE §3.4). Só com cavernaPosse=1.
   DAR POUSO: à noite, quem tem lugar sobrando na sua caverna pode chamar alguém que está ali perto sem ter onde dormir. O convite vale por aquela
   noite e tira a resistência de quem guarda a entrada. Chama por pena, por laço ou pela paga; hesita com quem não conhece ou tem má fama.
   PAGA: o convidado deixa .3 de grão, lenha ou comida, ou guarda a entrada (urbano.js, lodged).
   VAGA GARANTIDA: quem pagou tem lugar também na noite seguinte; os outros de fora não podem ocupá-lo. ESPELHO: se dormir em outro lugar, a vaga
   se solta na hora, para ninguém ficar fora de uma cama vazia. Não vale contra quem mora ali.
   As normas "dar pouso" e "não dar pouso a estranho" usam o ato 'hospedar' (conduct.js). Sem sorteio. cfg.pouso=0 desliga. Medidas: s.tot.pouso_*. */
var Pouso = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, NOITE = 12 * FPM, PAGA = 30 * FPM, PERTO = 200;
  const on = s => CavernaUso.on(s) && s.cfg.pouso !== 0;
  const tally = (s, k) => { const t = s.tot ??= {}; t['pouso_' + k] = (t['pouso_' + k] || 0) + 1 };
  const vale = (M, id, s) => (M?.get(id) || 0) > s.frame;
  const convidado = (s, a, c) => on(s) && vale(c?.convite, a.id, s);
  const dorme = (b, c) => b.task?.kind === 'sleep' && b.task.site === c;
  // Lugares que sobram: camas menos os que moram e os já chamados.
  function sobra(s, c) {
    let n = CavernaUso.beds(c); for (const b of s.agents) if (!b.dead && CavernaUso.bedPerson(b) && (b.cave === c || vale(c.convite, b.id, s))) n--;
    return n;
  }
  const precisa = (s, b, c) => b.cave !== c && (!b.cave || b.cave.camp || b.cave.dead || b.cave.closed || hypot(b.x - b.cave.x, b.y - b.cave.y) > 480);
  const paga = b => ['g', 'w', 'f'].find(k => (b.stock[k] || 0) >= .3) || null;
  function options(s, a, ctx) {
    const c = a.cave; if (!on(s) || !a.adult || !c || c.camp || c.closed || c.status || c.owner !== a || !(Life.isNight(s) || Life.isDusk(s)) || s.frame < (a.pousoAt || 0) || !CavernaUso.near(a, c)) return;
    a.pousoAt = s.frame + FPM / 2; if (sobra(s, c) < 1) return;
    let best = null, bv = 0;
    for (const b of s.agents) {
      if (b === a || b.dead || !b.adult || hypot(b.x - a.x, b.y - a.y) > PERTO || b.task?.kind === 'sleep' || !precisa(s, b, c) || vale(c.convite, b.id, s)) continue;
      const fama = Social.rel(a, b.id), pena = (.2 + .5 * (a.solidarity ?? .5)) * (.5 + .5 * max(0, 70 - b.energy) / 70), k = paga(b);
      const v = pena + .25 * min(1, a.ties.get(b.id) || 0) + (k ? .3 * (ctx.V[k] || 0) : .03) - .7 * max(0, .6 - fama) - .1 - ctx.work(.1);
      if (v > bv) { bv = v; best = b }
    }
    if (best) ctx.consider({ kind: 'hospedar', site: c, guest: best.id, t: .1 }, bv);
  }
  function finish(s, a, t) {
    const c = t.site, b = s.all[t.guest]; if (!on(s) || !b || b.dead || c.owner !== a || sobra(s, c) < 1) return 0;
    (c.convite ??= new Map()).set(b.id, s.frame + NOITE); b.sleepDenied?.delete(c.uid); tally(s, 'convite');
    Social.observe(s, b, a.id, true, .5); Social.tie(b, a, .1); a.detail = 'Chamou ' + b.name + ' para dormir na sua caverna.';
    s.emit('cave', a.id, a.name + ' deu pouso a ' + b.name + '.', 1, c.x, c.y); return 1;
  }
  // Quem vai dormir como convidado combina a paga; urbano.js (lodged) a recebe de manhã.
  function chega(s, a, c) { if (convidado(s, a, c) && a.cave !== c) { const k = paga(a); a.lodge = { cave: c, mode: k ? 'rent' : 'guard', k } } }
  function pagou(s, a, c) { if (!on(s)) return; (c.vaga ??= new Map()).set(a.id, s.frame + PAGA); tally(s, 'garantida') }
  // Lugares que alguém de fora não pode tomar, porque foram pagos e o dono da vaga ainda pode vir.
  function reservados(s, a, c) {
    if (!on(s) || !c.vaga?.size || a.cave === c || vale(c.vaga, a.id, s)) return 0;
    let n = 0; for (const [id, ate] of c.vaga) { const b = s.all[id]; if (ate <= s.frame || !b || b.dead) { c.vaga.delete(id); continue } if (b.task?.kind !== 'sleep') n++ }
    return n;
  }
  const label = (s, a, t) => ['Chamando ' + (s.all[t.guest]?.name || 'alguém') + ' para dormir', 'talk'];
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('pouso_')));
  return { KINDS: new Set(['hospedar']), on, options, finish, label, convidado, chega, pagou, reservados, sobra, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'pouso', ordem: 304, mod: Pouso });
