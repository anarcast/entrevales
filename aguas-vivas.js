/* aguas-vivas.js — Peixe por lugar, piracema, berçário e marisco (MV-24, #931; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §24).
   Só no mundo novo (cfg.mundo=2). cfg.aguasVivas=0 desliga.
     LUGAR     cada cardume é de rio, lago, praia rasa ou mar aberto, com tempo próprio de repor. O mar aberto repõe mais, mas fica longe.
     PIRACEMA  nos primeiros minutos da primavera o peixe do rio de baixo sobe, cardume a cardume. Quem chega à metade de cima desova. Armadilha de peixe de lado a lado barra parte da subida.
     BERÇÁRIO  mangue e pântano com planta em pé criam peixe novo para a água perto dali. Quem os derruba perde a pesca alguns minutos depois.
     MARISCO   comida da praia: pouca, segura e sempre ali. Em praia suja por muita gente, adoece.
   O peixe que sobe sai de um cardume e entra em outro: s.tot.av_subiu. Medidas em s.tot.av_*. */
var AguasVivas = (() => {
  'use strict';
  const { min, max, abs, hypot, exp } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['marisco']);
  const on = s => !!s.world.novo && s.cfg.aguasVivas !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['av_' + k] = (t['av_' + k] || 0) + n };
  const REPOE = { rio: 1, lago: .85, 'praia rasa': 1.05, 'mar aberto': 1.4 };
  const lugar = (W, d) => { const N = W.novo, l = N.lakeBank(d.x, d.y), r = N.rbank(d.x, d.y), m = N.seaBank(d.x, d.y); return l <= r && l <= m ? 'lago' : r <= m ? 'rio' : W.bankFundo && m < -60 ? 'mar aberto' : 'praia rasa' };
  function init(s) {
    if (!on(s)) return; const W = s.world, B = W.cells.filter(c => ['mangue', 'pantano'].includes(W.novo.bioma(c.x, c.y)) && c.arable); s.aguas = { rios: new Map(), praias: [], fase: 0 };
    for (const d of W.deposits) if (d.res === 'p') { d.lugar = lugar(W, d); d.regen0 = d.regen; d.max0 = d.max; d.cria = 1; d.viveiro = B.filter(c => hypot(c.x - d.x, c.y - d.y) < 420).slice(0, 60); if (d.lugar === 'rio') { const t = W.novo.trecho(d.x, d.y), R = t?.s?.R; if (R) { d.largo = t.r; if (!s.aguas.rios.has(R)) s.aguas.rios.set(R, []); s.aguas.rios.get(R).push(d) } } }
    for (const L of s.aguas.rios.values()) L.sort((a, b) => b.largo - a.largo); // de baixo (largo) para cima
    for (const c of W.cells) if (c.arable && W.novo.bioma(c.x, c.y) === 'praia') { c.marisco = .8; s.aguas.praias.push(c) }
  }
  const barra = (s, d) => { let v = 0; for (const x of s.tech?.devices || []) if (!x.dead && x.dep === d) v += x.type === 'cerco' ? .6 : x.type === 'covo' ? .2 : 0; return min(.9, v) };
  function minute(s) {
    if (!on(s)) return; const A = s.aguas, m = s.frame / FPM % 36, sobe = m < 6;
    for (const d of s.world.deposits) if (d.res === 'p' && d.lugar) {
      // Berçário: a conta do que está em pé chega ao cardume aos poucos (metade em uns 5 minutos).
      if (d.viveiro.length) { let v = 0; for (const c of d.viveiro) v += c.crop || c.tilled > 0 ? 0 : cl(.4 * (c.veg || 0) / (c.vegMax0 || c.vegMax || 1) + .6 * max(c.copa || 0, c.moita || 0)); d.cria += .13 * (.7 + 1.3 * v / d.viveiro.length - d.cria) }
      d.regen = d.regen0 * REPOE[d.lugar] * d.cria * (sobe && d.alto ? 1.5 : 1);
    }
    // Piracema.
    if (sobe) for (const L of A.rios.values()) { if (L.length < 2) continue; for (let i = L.length - 2; i >= 0; i--) { const a = L[i], b = L[i + 1]; b.alto = i + 1 >= L.length / 2; b.max = max(b.max, 1.7 * b.max0); const x = min(.16 * max(0, a.stock - .3 * a.max0), b.max - b.stock); if (x <= 0) continue; const p = barra(s, a), y = x * (1 - p); a.stock -= y; b.stock += y; tally(s, 'subiu', y); if (p) tally(s, 'barrado', x * p) } }
    else if (A.fase) for (const L of A.rios.values()) for (let i = L.length - 1; i > 0; i--) { const b = L[i], a = L[i - 1]; b.alto = false; if (b.max > b.max0) { b.max = max(b.max0, b.max - .15 * b.max0); const x = max(0, b.stock - b.max), y = min(x, max(0, a.max - a.stock)); b.stock -= x; a.stock += y; tally(s, 'desceu', y); if (x > y) tally(s, 'foiProMar', x - y) } }
    A.fase = 1; for (const c of A.praias) c.marisco = cl(c.marisco + .05 * (.1 + c.marisco) * (1 - c.marisco));
  }
  const livre = (s, a) => max(0, s.econ.hand(a) - s.econ.load(a.stock));
  function options(s, a, x) {
    if (!on(s) || !s.aguas.praias.length || livre(s, a) < .2) return; let b = null, bv = 0; for (const c of s.aguas.praias) { const d = hypot(c.x - a.x, c.y - a.y); if (c.marisco < .15 || d > 340) continue; const v = c.marisco * exp(-d / 200); if (v > bv) { bv = v; b = c } }
    if (b) x.consider({ kind: 'marisco', site: { x: b.x, y: b.y, kind: 'spot', uid: 'marisco' }, t: .25 }, .45 * min(1, b.marisco) * x.V.p - x.work(.25) - x.travel(b));
  }
  function finish(s, a, t) { const c = s.world.cellAt(t.site.x, t.site.y); if (!(c.marisco > .05)) return 0; const g = min(livre(s, a), .45 * c.marisco); c.marisco = max(0, c.marisco - .5 * g); s.econ.produce(s, a, 'p', g); tally(s, 'marisco', g); let n = 0; for (const b of s.agents) if (abs(b.cave?.x - c.x) < 260 && abs(b.cave?.y - c.y) < 260) n++; if (n > 25 && s.rng() < .004 * (n - 25)) { Health.expose(s, a, 'disenteria', .4); tally(s, 'mariscoSujo') } a.detail = 'Catou marisco na praia.'; return g }
  const label = () => ['Catando marisco', 'fish'];
  return { on, KINDS, init, minute, options, finish, label, lugar };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'AguasVivas', ordem: 99, mod: AguasVivas });
