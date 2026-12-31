/* tomafundo.js — Quem manda pode tomar o fundo, e os membros podem tirar o que é seu e sair (RF-23, #740).
   TOMAR      o chefe do grupo, quem governa o Estado ou quem oficia o templo anuncia que uma parte da comida que entra no fundo é sua, de 5% a 40%, conforme
              a ousadia e a solidariedade dele. Pesa o que ganharia, o gosto por mandar, a solidariedade e quantos ficariam contra. Quem usa o fundo responde ali: pela confiança, pelo quanto aceita
              hierarquia e pelo medo de quem tem tropa. Com mais gente contra do que a favor, não consegue, e fica malvisto.
   SAIR       quem é contra pode ir ao fundo, tirar a comida que ainda é sua pela conta do fundo, e deixar de usá-lo.
   DEVER      é o espelho: quem toma responde pela falta. Se um terço dos que usam passa fome e ele recebeu e nada devolveu, todos o aceitam menos. Devolver
              comida ao fundo na falta conta a favor. Quando a maioria já não aceita, ou ele deixa o cargo, o fundo volta a ser de quem o usa.
   A parte dele não anda sozinha: ele vai buscar. Sem s.rng. cfg.tomaFundo=0 desliga. Medidas: s.tot.toma_*. */
var TomaFundo = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, VOLTA = 6 * FPM, KINDS = new Set(['tomarFundo', 'cobrarFundo', 'devolverFundo', 'tirarMeu']);
  const on = s => s.cfg.tomaFundo !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y), tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['toma_' + k] = (t['toma_' + k] || 0) + n };
  const usam = (s, f) => s.agents.filter(a => !a.dead && a.adult && a.fund === f.id), fome = (s, a) => a.energy < 45 || s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock) < .5 * max(1, a.household || 1);
  const parteDe = a => Math.round(20 * (.05 + .35 * (a.boldness ?? .5) * (1 - (a.solidarity ?? .5)))) / 20; // o quanto ele pede
  const saldo = (f, a) => max(0, f.contas?.get(a.id)?.balance || 0);
  // Com que título a pessoa pode tomar este fundo, ou null.
  function titulo(s, a, f, U = usam(s, f)) {
    const g = a.group >= 0 ? s.groups.find(g => g.id === a.group) : null, deles = U.filter(b => b.group === a.group).length * 2 > U.length;
    if (g && deles && ['partilha', 'guerra', 'fala'].some(d => g.gov?.[d]?.mode === 'chefe' && g.gov[d].holders?.[0] === a.id)) return 'chefe';
    if (g && deles && (s.temples || []).some(t => !t.dead && t.group === g.id && t.officiant === a.id)) return 'templo';
    if (typeof Estado !== 'undefined' && Estado.stateOf) { const st = Estado.stateOf(s, a); if (st?.ruler === a.id && U.filter(b => b !== a && Estado.stateOf(s, b) === st).length * 2 > U.length) return 'Estado' }
    return null;
  }
  const tropa = (s, h) => min(1, s.agents.filter(b => !b.dead && b.army != null && b.army === h.army).length / 6);
  function aceita(s, b, h, S) {
    let t = .5; const D = b.defer?.partilha; if (D) for (const v of D.values()) t += v;
    return Social.rel(b, h.id) - .5 + .4 * (D?.get(h.id) || 0) / t + .4 * ((b.cul?.[4] ?? .5) - .5) + .3 * (h.army != null ? tropa(s, h) : 0) * (1 - (b.boldness ?? .5)) - .5 * (S?.parte ?? parteDe(h)) + .12 * min(3, S?.cumpriu || 0) - .2 * min(3, S?.faltou || 0) > 0;
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || s.frame < (a.tomaAt || 0)) return; a.tomaAt = s.frame + FPM; const f = a.fund != null ? s.world.funds[a.fund] : null; if (!f?.built) return; const S = f.senhor;
    if (S?.id === a.id) {
      const ha = s.econ.foodOf(f.stock), x = min(S.deve, ha, s.econ.hand(a) - s.econ.load(a.stock)); if (x > .4) ctx.consider({ kind: 'cobrarFundo', site: f, t: .1 }, ctx.gain('f', x) - ctx.work(.1) - ctx.travel(f));
      const U = usam(s, f), mal = U.filter(b => b !== a && fome(s, b)).length; if (mal * 3 >= U.length && s.econ.foodOf(a.stock) > 1) ctx.consider({ kind: 'devolverFundo', site: f, t: .1 }, .6 * (a.solidarity ?? .5) + .5 * mal / U.length * min(2, S.recebeu) - ctx.work(.1) - ctx.travel(f)); return;
    }
    if (S) { if (S.contra.has(a.id) && min(saldo(f, a), s.econ.foodOf(f.stock)) > .2) ctx.consider({ kind: 'tirarMeu', site: f, t: .1 }, ctx.gain('f', min(saldo(f, a), s.econ.hand(a))) + .3 * (.5 - Social.rel(a, S.id)) + .15 - ctx.work(.1) - ctx.travel(f)); return }
    if ((f.naoToma || 0) > s.frame) return; const U = usam(s, f); if (U.length < 4 || !titulo(s, a, f, U)) return;
    const contra = U.filter(b => b !== a && !aceita(s, b, a)).length / (U.length - 1); // o que ele imagina que diriam
    ctx.consider({ kind: 'tomarFundo', site: f, t: .3 }, ctx.gain('f', parteDe(a) * s.econ.foodOf(f.stock)) + .6 * ((a.cul?.[4] ?? .5) - .5) + .4 * ((a.boldness ?? .5) - .5) - .7 * (a.solidarity ?? .5) * contra - .8 * max(0, contra - .5) - ctx.work(.3) - ctx.travel(f));
  }
  const move = (s, de, para, q, tira) => { let n = 0; for (const k of s.econ.FOOD) { if (s.econ.unit(k)) continue; const x = min(q - n, de[k] || 0); if (x > 1e-6) { const g = tira ? s.econ.draw(de, k, x) : (de[k] -= x, x); para[k] += g; n += g; tira?.(k, g) } } return n };
  function finish(s, a, t) {
    const f = t.site; if (!on(s) || !f?.built || dist(a, f) > 110) return 0;
    if (t.kind === 'tomarFundo') {
      const U = usam(s, f), tipo = titulo(s, a, f, U); if (!tipo || f.senhor) return 0; const C = U.filter(b => b !== a && !aceita(s, b, a)), n = U.length - 1; tally(s, 'tentou'); for (const b of U) if (dist(b, f) < 260) b.busyUntil = max(b.busyUntil || 0, s.frame + 15);
      if (C.length * 2 > n) { f.naoToma = s.frame + 12 * FPM; tally(s, 'resistiram'); for (const b of C) Social.observe(s, b, a.id, false, .5); a.detail = 'Quis tomar o fundo ' + (f.id + 1) + ', e os que o usam não deixaram.'; s.emit('rule', a.id, a.name + ' quis tomar o fundo ' + (f.id + 1) + '; ' + C.length + ' de ' + n + ' foram contra.', 0, f.x, f.y); return 1 }
      f.senhor = { id: a.id, tipo, parte: parteDe(a), desde: s.frame, deve: 0, recebeu: 0, devolveu: 0, cumpriu: 0, faltou: 0, rever: s.frame + VOLTA, contra: new Set(C.map(b => b.id)) }; tally(s, 'tomou'); tally(s, 'tomou_' + tipo); a.detail = 'Tomou o fundo ' + (f.id + 1) + ': ' + Math.round(100 * f.senhor.parte) + '% da comida que entra é sua.';
      s.emit('rule', a.id, a.name + ' tomou o fundo ' + (f.id + 1) + ' como ' + (tipo === 'chefe' ? 'chefe' : tipo === 'templo' ? 'oficiante do templo' : 'governante') + '. ' + C.length + ' de ' + n + ' foram contra.', 1, f.x, f.y); return 1;
    }
    const S = f.senhor; if (!S) return 0;
    if (t.kind === 'tirarMeu') {
      if (!S.contra.has(a.id)) return 0; const x = move(s, f.stock, a.stock, min(saldo(f, a), max(0, s.econ.hand(a) - s.econ.load(a.stock))), (k, g) => { s.acc.flows.common += g; const antes = saldo(f, a); Social.take(s, a, f, k, g, true); const q = f.contas.get(a.id); if (q && saldo(f, a) > antes - g + 1e-9) q.balance = antes - g }); if (!(x > 0)) return 0; // o que leva sai da sua conta
      if (saldo(f, a) < .1) { S.contra.delete(a.id); a.fund = null; tally(s, 'saiu') } tally(s, 'levou', x); a.detail = 'Tirou do fundo o que era seu, porque ' + (s.all[S.id]?.name || 'outro') + ' o tomou.'; return 1;
    }
    if (S.id !== a.id) return 0;
    if (t.kind === 'cobrarFundo') { const x = move(s, f.stock, a.stock, min(S.deve, max(0, s.econ.hand(a) - s.econ.load(a.stock))), (k, g) => { s.acc.flows.common += g; Social.take(s, a, f, k, g, true) }); S.deve -= x; S.recebeu += x; tally(s, 'recebeu', x); a.detail = 'Buscou a sua parte no fundo que tomou.'; return x > 0 ? 1 : 0 }
    const antes = { ...a.stock }, x = move(s, a.stock, f.stock, (s.econ.foodOf(a.stock) - .5) / 2); if (!(x > 0)) return 0; for (const k of s.econ.FOOD) if (antes[k] - a.stock[k] > 1e-9) Social.put(s, a, f, k, antes[k] - a.stock[k]); S.devolveu += x; tally(s, 'devolveu', x); a.detail = 'Devolveu comida ao fundo na falta.'; return 1;
  }
  // Chamado por social.js (put): a parte de quem tomou é só anotada; ele tem de ir buscar.
  function entrou(s, a, f, k, q) { if (on(s) && f.senhor && a.id !== f.senhor.id && s.econ.FOOD.includes(k)) f.senhor.deve += f.senhor.parte * q }
  function minute(s) {
    if (!on(s)) return;
    for (const f of s.world.funds) {
      const S = f.senhor; if (!S) continue; const h = s.all[S.id], U = f.built ? usam(s, f) : []; tally(s, 'min'); const fim = (k, txt) => { f.senhor = null; f.naoToma = s.frame + 12 * FPM; tally(s, k); if (f.built) s.emit('rule', S.id, 'O fundo ' + (f.id + 1) + ' voltou a ser de quem o usa: ' + txt + '.', 1, f.x, f.y) };
      if (!f.built || !h || h.dead || !titulo(s, h, f, U)) { fim('acabou', (h?.name || 'quem o tomou') + ' já não manda'); continue } S.deve = min(S.deve, s.econ.foodOf(f.stock)); if (s.frame < S.rever) continue; S.rever = s.frame + VOLTA;
      const mal = U.filter(b => b !== h && fome(s, b)).length; if (mal * 3 >= U.length) { if (S.devolveu > 0) { S.cumpriu++; tally(s, 'cumpriu') } else if (S.recebeu > 0) { S.faltou++; tally(s, 'faltou'); for (const b of U) if (b !== h && fome(s, b)) Social.observe(s, b, h.id, false, .4) } }
      S.recebeu = S.devolveu = 0; const V = U.filter(b => b !== h), C = V.filter(b => !aceita(s, b, h, S)); S.contra = new Set(C.map(b => b.id)); if (C.length * 2 > V.length) fim('perdeu', C.length + ' de ' + V.length + ' já não aceitam ' + h.name);
    }
  }
  const label = (s, a, t) => ({ tomarFundo: ['Tomando o fundo comum', 'talk'], cobrarFundo: ['Buscando a sua parte no fundo tomado', 'store'], devolverFundo: ['Devolvendo comida ao fundo', 'store'], tirarMeu: ['Tirando do fundo o que é seu', 'store'] })[t.kind];
  const texto = (s, f) => on(s) && f.senhor ? s.all[f.senhor.id]?.name + ' tomou o fundo e fica com ' + Math.round(100 * f.senhor.parte) + '% da comida que entra; ' + f.senhor.contra.size + ' contra' : '';
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('toma_')).map(([k, v]) => [k.slice(5), +v.toFixed(2)]));
  return { KINDS, on, options, finish, minute, label, entrou, titulo, aceita, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'tomafundo', ordem: 311, mod: TomaFundo });
