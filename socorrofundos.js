/* socorrofundos.js — "Nossos dois fundos se socorrem": pacto só sobre o fundo (RF-23, #740; SPEC_FUNDO_COMUM_REVISAO_REGIMES).
   COMBINAR   quem usa um fundo e teme que ele falte (está baixo, ou já passou falta) procura alguém de outro fundo que conhece. Os dois lados votam entre os que
              usam cada fundo: aceita quem confia no outro lado mais do que teme carregar o fundo alheio. Dura 40 min.
   SOCORRER   vale quando o parceiro tem menos de .4 de comida por pessoa e aqui há mais de 1. Alguém daqui tira metade da sobra (até o que uma pessoa carrega),
              leva a pé e entrega lá. Quem leva é gente: pode comer no caminho ou não chegar, e então responde com a sua fama.
   ESPELHO    quem foi socorrido deve socorrer: se depois tem sobra e deixa o parceiro na falta por 6 min, o acordo acaba e os de lá passam a desconfiar.
   Nada é criado: o que sai de um fundo está com quem carrega ou no outro. Sem s.rng. cfg.socorroFundos=0 desliga. Medidas: s.tot.socorro_*. */
var SocorroFundos = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, FALTA = .4, SOBRA = 1, CARGA = 2.45, PRAZO = 40 * FPM, ENTREGA = 6 * FPM, ESPERA = 6 * FPM;
  const on = s => s.cfg.socorroFundos !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['socorro_' + k] = (t['socorro_' + k] || 0) + n };
  const usam = (s, f) => s.agents.filter(a => !a.dead && a.adult && a.fund === f.id), porPessoa = (s, f, n) => s.econ.foodOf(f.stock) / max(1, n);
  const pactos = s => s.socorroF ??= [], entre = (s, f, g) => pactos(s).find(p => p.fs.includes(f.id) && p.fs.includes(g.id)), fundo = (s, id) => { const f = s.world.funds[id]; return f?.built ? f : null };
  const diz = (s, f, texto, quem) => s.events.push({ frame: s.frame, tick: s.tick, type: 'pact', agent: quem?.id ?? -1, text: 'Fundo ' + (f.id + 1) + ': ' + texto });
  // Aceita quem confia nos de lá que conhece mais do que teme sustentá-los; quem já passou falta quer mais.
  function quer(a, la) {
    let v = 0, n = 0; for (const b of la) if (a.rep.has(b.id) || a.ties.has(b.id)) { v += Social.rel(a, b.id) + .3 * min(1, a.ties.get(b.id) || 0); n++ }
    return (n ? v / n : .45) + .25 * min(1, a.aperto || 0) + .2 * ((a.solidarity ?? .5) - .5) > .5;
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || s.frame < (a.socorroAt || 0)) return; a.socorroAt = s.frame + FPM;
    const L = a.levaSocorro; if (L) { const g = fundo(s, L.para); if (g) ctx.consider({ kind: 'entregarSocorro', site: g, t: .1 }, .6 + .8 * (a.solidarity ?? .5) + (ctx.V.f || 0) * .2 - .9 * (a.social?.betray ?? .3) - ctx.travel(g)); return }
    const f = a.fund != null ? fundo(s, a.fund) : null; if (!f) return; const meus = usam(s, f), tem = porPessoa(s, f, meus.length);
    for (const p of pactos(s)) {
      if (!p.fs.includes(f.id) || p.acaminho?.has(f.id)) continue; const g = fundo(s, p.fs[0] === f.id ? p.fs[1] : p.fs[0]); if (!g) continue;
      const n = usam(s, g).length; if (!n || tem <= SOBRA || porPessoa(s, g, n) >= FALTA) continue;
      const deve = p.deu[g.id] > p.deu[f.id] ? .3 : 0; // já nos socorreram mais do que nós a eles
      ctx.consider({ kind: 'levarSocorro', site: f, para: g.id, t: .15 }, .25 + .6 * (a.solidarity ?? .5) + deve - ctx.work(.15) - ctx.travel(f) - .5 * ctx.travel(g));
    }
    if (tem > 1.5 && !(a.aperto > .3) || meus.length < 2) return;
    let b = null, bv = 0; for (const x of s.agents) { if (x.dead || !x.adult || x.fund == null || x.fund === f.id || dist(a, x) > 420) continue; const g = fundo(s, x.fund); if (!g || entre(s, f, g) || (f.naoSocorro?.[g.id] || 0) > s.frame) continue; const v = Social.rel(a, x.id) + .3 * min(1, a.ties.get(x.id) || 0) - .4 * ctx.travel(x); if (v > bv) { bv = v; b = x } }
    if (b && bv > .5) ctx.consider({ kind: 'combinarSocorro', site: b, t: .25 }, .5 * (bv - .5) + .35 * max(0, 1.5 - tem) / 1.5 + .3 * min(1, a.aperto || 0) - ctx.work(.25) - ctx.travel(b));
  }
  function finish(s, a, t) {
    if (!on(s)) return 0;
    if (t.kind === 'combinarSocorro') {
      const b = t.site, f = fundo(s, a.fund), g = b && !b.dead ? fundo(s, b.fund) : null; if (!f || !g || f === g || entre(s, f, g) || dist(a, b) > 80) return 0;
      const A = usam(s, f), B = usam(s, g), sa = A.filter(x => quer(x, B)).length, sb = B.filter(x => quer(x, A)).length; tally(s, 'proposta');
      if (sa * 2 <= A.length || sb * 2 <= B.length) { (f.naoSocorro ??= {})[g.id] = (g.naoSocorro ??= {})[f.id] = s.frame + 12 * FPM; tally(s, 'recusa'); a.detail = 'O socorro entre os fundos não foi aceito.'; return 1 }
      pactos(s).push({ fs: [f.id, g.id], ate: s.frame + PRAZO, deu: { [f.id]: 0, [g.id]: 0 }, falta: {} }); tally(s, 'acordo'); Social.tie(a, b, .1); Social.tie(b, a, .1);
      diz(s, f, a.name + ' e ' + b.name + ' combinaram: este fundo e o fundo ' + (g.id + 1) + ' se socorrem na falta (' + sa + ' de ' + A.length + ' e ' + sb + ' de ' + B.length + ').', a); a.detail = 'Combinou socorro entre dois fundos.'; return 1;
    }
    if (t.kind === 'levarSocorro') {
      const f = t.site, g = fundo(s, t.para), p = g && entre(s, f, g), n = usam(s, f).length; if (!p || a.levaSocorro || p.acaminho?.has(f.id) || dist(a, f) > 110) return 0;
      let q = min(CARGA, (s.econ.foodOf(f.stock) - SOBRA * n) / 2); if (q < .2) return 0; const leva = {}; let total = 0;
      for (const k of s.econ.FOOD) { if (s.econ.unit(k)) continue; const x = min(q - total, f.stock[k] || 0); if (x > 1e-6) { f.stock[k] -= x; a.stock[k] += x; leva[k] = x; total += x } } if (!(total > 0)) return 0;
      a.levaSocorro = { de: f.id, para: g.id, leva, total, ate: s.frame + ENTREGA }; (p.acaminho ??= new Set()).add(f.id); tally(s, 'saiu', total);
      if (f.saidas) f.saidas.push({ frame: s.frame, quem: a.id, r: 'comida', qty: total, razao: 'socorro' }); a.detail = 'Leva comida para socorrer o fundo ' + (g.id + 1) + '.'; return 1;
    }
    const L = a.levaSocorro, g = t.site; if (!L || g.id !== L.para || dist(a, g) > 110) return 0; let x = 0;
    for (const k in L.leva) { const q = min(L.leva[k], a.stock[k] || 0); a.stock[k] -= q; g.stock[k] += q; x += q }
    fecha(s, a, L, x); return 1;
  }
  // Chegou (inteiro, em parte ou nada): acerta a conta do acordo e a fama de quem levou.
  function fecha(s, a, L, x) {
    const f = s.world.funds[L.de], g = s.world.funds[L.para], p = entre(s, f, g); a.levaSocorro = null; p?.acaminho?.delete(f.id); if (p) p.deu[f.id] += x; tally(s, 'chegou', x);
    const bem = x >= .7 * L.total; tally(s, bem ? 'entregue' : 'faltou');
    for (const b of [...usam(s, f), ...usam(s, g)]) if (b !== a && (hypot(b.x - g.x, b.y - g.y) < 260 || hypot(b.x - f.x, b.y - f.y) < 260)) Social.observe(s, b, a.id, bem, bem ? .4 : .8);
    if (x > 0) { diz(s, g, a.name + ' trouxe comida do fundo ' + (f.id + 1) + ' na falta.', a); a.detail = 'Entregou o socorro no fundo ' + (g.id + 1) + '.' } else diz(s, f, 'o socorro que ' + a.name + ' levava não chegou.', a);
  }
  function minute(s) {
    if (!on(s) || !s.socorroF?.length) return;
    for (const a of s.agents) if (a.levaSocorro && s.frame > a.levaSocorro.ate) fecha(s, a, a.levaSocorro, 0);
    s.socorroF = s.socorroF.filter(p => {
      const [f, g] = p.fs.map(id => fundo(s, id)); if (!f || !g || p.ate <= s.frame) { tally(s, 'venceu'); return false }
      // Quem levava morreu: o caminho fica livre de novo.
      if (p.acaminho?.size) for (const id of [...p.acaminho]) if (!s.agents.some(a => a.levaSocorro?.de === id && p.fs.includes(a.levaSocorro.para))) p.acaminho.delete(id);
      for (const [x, y] of [[f, g], [g, f]]) { // x deve a y, tem sobra, e y está na falta
        const X = usam(s, x), Y = usam(s, y), falha = X.length && Y.length && p.deu[y.id] > p.deu[x.id] && porPessoa(s, x, X.length) > SOBRA + .3 && porPessoa(s, y, Y.length) < FALTA && !p.acaminho?.has(x.id);
        if (!falha) { delete p.falta[x.id]; continue } p.falta[x.id] ??= s.frame; if (s.frame - p.falta[x.id] < ESPERA) continue;
        for (const b of Y) for (const c of X) if (b.rep.has(c.id) || b.ties.has(c.id)) Social.observe(s, b, c.id, false, .4);
        (y.naoSocorro ??= {})[x.id] = (x.naoSocorro ??= {})[y.id] = s.frame + 12 * FPM; tally(s, 'quebra'); diz(s, y, 'o fundo ' + (x.id + 1) + ' tinha sobra e não socorreu; o acordo acabou.', Y[0]); return false;
      }
      return true;
    });
  }
  const label = (s, a, t) => t.kind === 'combinarSocorro' ? ['Combinando socorro entre dois fundos', 'talk'] : [t.kind === 'levarSocorro' ? 'Pegando comida para socorrer outro fundo' : 'Entregando socorro a outro fundo', 'store'];
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('socorro_')).map(([k, v]) => [k, +v.toFixed(2)]));
  return { KINDS: new Set(['combinarSocorro', 'levarSocorro', 'entregarSocorro']), on, options, finish, minute, label, quer, usam, entre, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'socorroFundos', ordem: 307, mod: SocorroFundos });
