/* graoguarda.js — "Eu ponho o grão e você guarda": pacto entre duas pessoas sobre o fundo que as duas usam (RF-23, #740).
   COMBINAR   quem tem comida de sobra e teme pelo fundo procura alguém do mesmo fundo, que possa vigiar e tenha menos do que ele. O outro aceita se confia e
              se a comida lhe faz falta. Vale 40 min, contados em rodadas de 6 min.
   CUMPRIR    a cada rodada um leva ao fundo ao menos meia unidade de comida que carrega, e o outro fica ao menos um minuto de guarda no fundo.
   RECEBER    quem guardou pode tirar do fundo até metade do que o parceiro pôs por causa do trato.
   ESPELHO    se só um cumpriu na rodada, ele acaba o trato e desconfia do outro. Quem não pôs não é guardado; quem não guardou não come.
   Toda comida passa pela mão de alguém. Sem s.rng. cfg.graoGuarda=0 desliga. Medidas: s.tot.graoG_*. */
var GraoGuarda = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, PRAZO = 40 * FPM, RODADA = 6 * FPM, KINDS = new Set(['combinarGrao', 'porGrao', 'receberGuarda']);
  const on = s => s.cfg.graoGuarda !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y), tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['graoG_' + k] = (t['graoG_' + k] || 0) + n };
  const tratos = s => s.graoG ??= [], de = (s, a) => tratos(s).find(p => p.A === a.id || p.B === a.id), fundo = (s, id) => { const f = s.world.funds[id]; return f?.built ? f : null };
  const casa = (s, a) => (s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock)) / max(1, a.household || 1), usam = (s, f) => s.agents.filter(a => !a.dead && a.adult && a.fund === f.id).length;
  const guarda = a => a.adult && !a.pregnant && (a.energy ?? 100) >= 45 && Life.canFight(a), risco = (s, f) => min(1, .15 * min(5, s.pol?.recentRaids || 0) + .25 * min(3, f.attacks || 0));
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.fund == null || s.frame < (a.graoGAt || 0)) return; a.graoGAt = s.frame + FPM; const f = fundo(s, a.fund); if (!f) return; const p = de(s, a), Vf = ctx.V.f || 0;
    if (p) {
      if (p.f !== f.id) return; const o = s.all[p.A === a.id ? p.B : p.A], laço = Social.rel(a, o.id), palavra = .3 * laço + .2 * (1 - (a.social?.betray ?? .3));
      if (p.A === a.id) { if (p.pos < .5 && s.econ.foodOf(a.stock) > .9) ctx.consider({ kind: 'porGrao', site: f, t: .1 }, palavra + Vf * (1 / max(1, usam(s, f)) + .15 * (a.solidarity ?? .5)) - ctx.work(.1) - ctx.travel(f)) }
      else {
        if (p.credito > .2 && s.econ.foodOf(f.stock) > .2) ctx.consider({ kind: 'receberGuarda', site: f, t: .1 }, min(2, p.credito) * Vf - ctx.work(.1) - ctx.travel(f));
        if (p.guardou < 1 && p.pos >= .5 && guarda(a)) ctx.consider({ kind: 'guard', site: f, h: .5, t: .5, claim: false, watch: 1.2 * FPM }, palavra + .5 * p.pos * Vf - ctx.work(.5) - ctx.travel(f));
      } return;
    }
    const tenho = casa(s, a); if (tenho < 2 || risco(s, f) <= 0 || (a.semGrao || 0) > s.frame) return; let b = null, bv = 0;
    for (const x of s.agents) { if (x === a || x.dead || x.fund !== f.id || x.cave === a.cave || !guarda(x) || de(s, x) || dist(a, x) > 420) continue; const v = Social.rel(a, x.id) + .2 * min(1, a.ties.get(x.id) || 0) + .1 * (x.strength || 1) - .4 * ctx.travel(x); if (casa(s, x) < tenho && v > bv) { bv = v; b = x } }
    if (b && bv > .5) ctx.consider({ kind: 'combinarGrao', site: b, t: .15 }, risco(s, f) * Vf * s.econ.foodOf(f.stock) * (1 / max(1, usam(s, f)) + .15 * (a.solidarity ?? .5)) + .5 * (bv - .5) + .2 * min(1, (tenho - 2) / 4) - ctx.work(.15) - ctx.travel(b));
  }
  function finish(s, a, t) {
    if (!on(s)) return 0; const f = fundo(s, a.fund); if (!f) return 0;
    if (t.kind === 'combinarGrao') {
      const b = t.site; if (!b || b.dead || b.fund !== f.id || de(s, a) || de(s, b) || dist(a, b) > 80) return 0; tally(s, 'proposta');
      const quer = Social.rel(b, a.id) - .5 + .5 * max(0, 1 - casa(s, b) / 2) - .15 * (1 - min(1, b.boldness ?? .5));
      if (quer <= 0) { a.semGrao = s.frame + RODADA; tally(s, 'recusa'); a.detail = b.name + ' não quis guardar o fundo em troca de comida.'; return 1 }
      tratos(s).push({ A: a.id, B: b.id, f: f.id, ate: s.frame + PRAZO, vence: s.frame + RODADA, pos: 0, guardou: 0, credito: 0 }); tally(s, 'trato'); Social.tie(a, b, .1); Social.tie(b, a, .1);
      s.emit('pact', a.id, a.name + ' põe comida no fundo ' + (f.id + 1) + ' e ' + b.name + ' o guarda.', 1, f.x, f.y); a.detail = 'Combinou: põe o grão, e ' + b.name + ' guarda.'; return 1;
    }
    const p = de(s, a); if (!p || p.f !== f.id || dist(a, f) > 110) return 0;
    if (t.kind === 'porGrao') {
      let q = min(1.5, s.econ.foodOf(a.stock) - .4), pos = 0; if (p.A !== a.id || q < .3) return 0;
      for (const k of s.econ.FOOD) { if (s.econ.unit(k)) continue; const x = min(q - pos, a.stock[k] || 0); if (x > 1e-6) { a.stock[k] -= x; f.stock[k] += x; Social.put(s, a, f, k, x); pos += x } }
      p.pos += pos; p.credito += pos / 2; tally(s, 'pos', pos); a.detail = 'Pôs no fundo a comida do trato.'; return pos > 0 ? 1 : 0;
    }
    if (p.B !== a.id) return 0; let q = min(p.credito, max(0, s.econ.hand(a) - s.econ.load(a.stock))), tirou = 0;
    for (const k of s.econ.FOOD) { if (s.econ.unit(k)) continue; const x = min(q - tirou, f.stock[k] || 0); if (x > 1e-6) { const g = s.econ.draw(f.stock, k, x); a.stock[k] += g; s.acc.flows.common += g; Social.take(s, a, f, k, g, true); tirou += g } }
    const conta = f.contas?.get(p.A); if (conta) conta.balance -= tirou; // sai do que o parceiro tinha a receber
    p.credito -= tirou; tally(s, 'recebeu', tirou); a.detail = 'Recebeu do fundo a parte de quem guarda.'; return tirou > 0 ? 1 : 0;
  }
  function minute(s) {
    if (!on(s) || !s.graoG?.length) return;
    s.graoG = s.graoG.filter(p => {
      const f = fundo(s, p.f), a = s.all[p.A], b = s.all[p.B]; if (!f || a.dead || b.dead || a.fund !== p.f || b.fund !== p.f || s.frame >= p.ate) { tally(s, 'fim'); return false }
      if (f.guards.has(b)) { p.guardou++; tally(s, 'minGuarda') } if (s.frame < p.vence) return true;
      const A = p.pos >= .5, B = p.guardou >= 1, saiu = (x, y, txt) => { Social.observe(s, x, y.id, false, .5); tally(s, 'quebra'); s.emit('rule', x.id, x.name + ' acabou o trato do fundo: ' + y.name + ' ' + txt + '.', 0, f.x, f.y); return false };
      if (A && !B) return saiu(a, b, 'não guardou'); if (B && !A) return saiu(b, a, 'não pôs a comida'); if (!A && !B) { tally(s, 'largado'); return false }
      Social.observe(s, a, b.id, true, .4); Social.observe(s, b, a.id, true, .4); tally(s, 'rodada'); p.pos = p.guardou = 0; p.vence = s.frame + RODADA; return true;
    });
  }
  const label = (s, a, t) => ({ combinarGrao: ['Combinando quem põe e quem guarda', 'talk'], porGrao: ['Levando ao fundo a comida do trato', 'store'], receberGuarda: ['Recebendo pela guarda do fundo', 'store'] })[t.kind];
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('graoG_')).map(([k, v]) => [k.slice(6), +v.toFixed(2)]));
  return { KINDS, on, options, finish, minute, label, de, risco, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'graoguarda', ordem: 310, mod: GraoGuarda });
