/* Promessa condicional (R2-5, parte M6, Issue #530; Bowles e Schelling). "Ponho X se N puserem." Até aqui cada pessoa avaliava
   a obra coletiva sozinha, contando os vizinhos como ajuda incerta (.3 × solidariedade cada, works.js collectiveProject):
   obra que ninguém faria sozinho não começava. Agora há a ação 'prometer': prometer h horas de trabalho numa obra aberta, ou
   numa obra que ainda não existe mas que a pessoa conhece (templo, praça, casa de comércio) no lugar comum de casa (Works.place).
   - Cada promessa traz o próprio N, o número de promessas (contando a própria) a partir do qual ela vale: começa em
     1 + 4·(1 − solidariedade)·(1 − laço médio com quem já prometeu) e cai até 2 pontos quanto mais a obra vale para quem
     promete diante do que ele costuma ganhar (perda evitada). Fica entre 1 e 6.
   - Valor de prometer: a chance de o quadro chegar a N (promessas + 1 sobre N) × o que a obra vale (mesma escala do horizonte
     do Valor, como no patrocínio) × a parte das horas que faltam que as promessas cobrem, menos as horas prometidas e o caminho.
   - Quando o número de promessas alcança o N de alguém, a promessa dele vale (fica firme). Promessa firme conta como ajuda
     certa (1 em vez de .3 × solidariedade) na conta de todos os outros (gancho em collectiveProject): contribuir passa a
     compensar porque os outros vão contribuir (jogo de confiança). Num quadro sem obra, a primeira promessa firme abre a obra.
   - Promessa não firme some em 5 min (vencida). Firme tem 20 min para ser cumprida em turnos de trabalho na obra; quem não
     cumpre é visto pelos outros que prometeram (reputação, Social.observe) e o laço com eles cai.
   Prometer é falar: perto do lugar (200 px) a pessoa promete de passagem quando o compromisso tem valor positivo, sem gastar
   uma decisão (cfg.promessaFala=0 exige sempre ir até lá como tarefa, que disputa com as outras pelo valor inteiro).
   Nada material passa de mão: só horas prometidas. cfg.promessa=0 desliga.
   Medidas: s.tot.promessaN, promessaFirme, promessaVencida, promessaCumprida, promessaQuebrada, promessaAbriu, promessaAval,
   promessaMelhor (melhor valor − vAvg de quem decide). */
const Promessa = (() => {
  'use strict';
  const { min, max, round, hypot } = Math, FPM = 120, WAIT = 5 * FPM, DUE = 20 * FPM, H = .8;
  const KINDS = new Set(['prometer']);
  const FOUNDS = ['templo', 'praca', 'casacomercio'];
  const on = s => s.cfg.promessa !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const clamp = (x, l, h) => min(h, max(l, x));
  const hOf = w => (w.hm || 1) * Works.DESIGNS[w.type].h;
  const needH = w => max(0, hOf(w) * (w.level + 1) - w.prog.h);
  const worth = (s, a, type, B) => typeof Valor !== 'undefined' && Valor.on(s) && s.cfg.valorColetiva !== 0
    ? B / (2 * (type === 'praca' || type === 'moinho' ? 20 : 5)) * Valor.horizonte(s, a) * (.6 + .4 * (a.solidarity ?? .5)) : B;
  // Quadros de promessas: um por obra aberta (w.pledges) ou por obra ainda por abrir (s.pledgeBoards, tipo + lugar).
  const boards = s => s.pledgeBoards ??= [];
  const boardAt = (s, type, p) => boards(s).find(b => !b.work && b.type === type && dist(b, p) < 500) || null;
  const listOf = (s, target) => target.pledges ??= [];
  function N(s, a, list, value) {
    let tie = 0, n = 0; for (const q of list) { tie += min(1, a.ties?.get(q.id) || 0); n++ }
    const tb = n ? tie / n : 0, sol = a.solidarity ?? .5;
    const relief = min(2, max(0, value) / (5 * max(.5, a.vAvg ?? 1)));
    return clamp(round(1 + 4 * (1 - sol) * (1 - tb) - relief), 1, 6);
  }
  function consider(s, a, ctx, target, type, hours, site, B) {
    const list = listOf(s, target); if (list.some(q => q.id === a.id)) return;
    const value = worth(s, a, type, B), n = N(s, a, list, value), k = list.length + 1;
    const reach = min(1, k / n), cover = min(1, k * H / max(.1, hours));
    // Prometer é falar: quem já está perto do lugar promete de passagem, sem gastar uma decisão, quando o compromisso tem
    // valor esperado positivo (o que a obra lhe rende se o quadro fechar, menos as horas que terá de dar). De longe, ir até lá
    // para prometer é uma tarefa como as outras e disputa com elas.
    const vFree = reach * (value * cover - ctx.work(H));
    tally(s, 'promessaAval'); const T = s.tot; T.promessaMelhorFala = max(T.promessaMelhorFala ?? -1e9, vFree);
    if (s.cfg.promessaFala !== 0 && vFree > 0 && dist(a, site) < 200) { pledge(s, a, { target, type, n }); tally(s, 'promessaFala'); return }
    const v = vFree - ctx.travel(site) - ctx.work(.05);
    T.promessaMelhor = max(T.promessaMelhor ?? -1e9, v - (a.vAvg ?? 0));
    ctx.consider({ kind: 'prometer', site, target, type, n, t: .05 }, v);
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.dead || !a.cave || a.energy < 30) return;
    for (const w of s.works) {
      if (w.done || w.dead || dist(w, a.cave) > 500) continue;
      const D = Works.DESIGNS[w.type]; if (!D?.collective || D.capital) continue;
      const h = needH(w); if (h < .3) continue;
      const B = Works.pub(s, a, w.type, w, ctx); if (!(B > 0)) continue;
      consider(s, a, ctx, w, w.type, h, w.type === 'ponte' ? s.world.shore(a, w) : w, B);
    }
    const pl = Works.place?.(s, a); if (!pl) return;
    for (const type of FOUNDS) {
      if (!a.designs?.has(type)) continue;
      if (s.works.some(w => w.type === type && !w.dead && dist(w, pl) < 500)) continue;
      if (type === 'templo' && s.temples.some(T => dist(T, pl) < 500)) continue;
      const B = Works.pub(s, a, type, pl, ctx); if (!(B > 0)) continue;
      let b = boardAt(s, type, pl);
      if (!b) b = { type, x: pl.x, y: pl.y, site: pl, pledges: [], virtual: true };
      consider(s, a, ctx, b, type, Works.DESIGNS[type].h, b.site, B);
    }
  }
  const finish = (s, a, t) => pledge(s, a, t);
  function pledge(s, a, t) {
    let target = t.target;
    if (target.virtual) {
      const old = boardAt(s, t.type, target);
      if (old) target = old; else { delete target.virtual; boards(s).push(target) }
    }
    if (target.done || target.dead) return 0;
    const list = listOf(s, target); if (list.some(q => q.id === a.id)) return 0;
    list.push({ id: a.id, n: t.n, left: H, born: s.frame, firm: false, until: s.frame + WAIT });
    tally(s, 'promessaN');
    // Quem alcança o próprio N fica firme.
    let firmNow = 0;
    for (const q of list) if (!q.firm && list.length >= q.n) { q.firm = true; q.until = s.frame + DUE; firmNow++; tally(s, 'promessaFirme') }
    a.detail = 'Prometeu trabalhar na obra se ' + max(0, t.n - 1) + ' outros prometerem.';
    // Quadro sem obra: a primeira promessa firme abre a obra pela rotina de quem a começa (Works.finish 'found').
    if (!target.kind && list.some(q => q.firm)) {
      const n0 = s.works.length;
      if (Works.finish(s, a, { kind: 'found', site: target.site, design: target.type, t: .3 }) && s.works.length > n0) {
        const w = s.works[s.works.length - 1];
        if (w.type === target.type) { w.pledges = list; target.work = w; tally(s, 'promessaAbriu') }
      }
    }
    if (firmNow && s.rng() < .3) s.emit('build', a.id, list.length + ' pessoas se comprometeram a trabalhar juntas numa obra (' + (Works.DESIGNS[t.type]?.name || t.type) + ').', 0, a.x, a.y);
    return 1;
  }
  // Ajuda certa na conta de quem avalia a obra: cada promessa firme de outra pessoa, ainda por cumprir, vale .7 a mais
  // do que a ajuda incerta de um vizinho (1 em vez de cerca de .3).
  function sure(s, a, w, site, type) {
    if (!on(s)) return 0;
    const list = w ? w.pledges : boardAt(s, type, site)?.pledges; if (!list?.length) return 0;
    let n = 0; for (const q of list) if (q.firm && q.left > 0 && q.id !== a.id && s.frame <= q.until && !s.all[q.id]?.dead) n += .7;
    return n;
  }
  // Turno de horas na obra: abate o que a pessoa prometeu.
  function shift(s, a, w, t) {
    if (!on(s) || t.give || !w.pledges) return;
    const q = w.pledges.find(q => q.id === a.id && q.firm && q.left > 0); if (!q) return;
    q.left -= t.t; if (q.left <= 1e-9) { q.left = 0; tally(s, 'promessaCumprida') }
  }
  function sweep(s, list, done) {
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i], a = s.all[q.id];
      if (!a || a.dead) { list.splice(i, 1); continue }
      if (q.firm && q.left <= 0) { list.splice(i, 1); continue }
      if (!done && s.frame <= q.until) continue;
      list.splice(i, 1);
      if (!q.firm) { tally(s, 'promessaVencida'); continue }
      if (done) continue; // a obra terminou antes: nada a cobrar
      tally(s, 'promessaQuebrada');
      for (const r of list) { const b = s.all[r.id]; if (!b || b.dead) continue; Social.observe?.(s, b, a.id, false, .3); Social.tie(a, b, -min(.05, a.ties?.get(b.id) || 0)) }
    }
  }
  function minute(s) {
    if (!on(s)) return;
    for (const w of s.works) if (w.pledges?.length) sweep(s, w.pledges, w.done || w.dead);
    const B = boards(s);
    for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (b.work) { B.splice(i, 1); continue } sweep(s, b.pledges, false); if (!b.pledges.length) B.splice(i, 1) }
  }
  const label = (s, a, t) => ['Prometendo trabalhar numa obra se outros prometerem', 'build'];
  function summary(s) { const t = s.tot || {}; return { promessas: t.promessaN || 0, firmes: t.promessaFirme || 0, vencidas: t.promessaVencida || 0, cumpridas: t.promessaCumprida || 0, quebradas: t.promessaQuebrada || 0, abriu: t.promessaAbriu || 0 } }
  return { KINDS, options, finish, label, minute, sure, shift, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Promessa', ordem: 102, mod: Promessa });
