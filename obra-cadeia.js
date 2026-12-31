/* obra-cadeia.js — Obra em cadeia e cuidado comum (MV-39; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §35 e §36). Só no mundo novo (cfg.mundo=2). cfg.obraCadeia=0 desliga.
     CADEIA    diques do mesmo trecho, patamares da mesma encosta e açudes vizinhos seguram uns aos outros. Quando um cai, os colados a ele perdem força.
     CUIDAR    quem se serve de uma obra pode reforçá-la antes de ela ruir. Cada um pesa o que perderia, e também quantos dos outros têm cuidado: cuidado puxa cuidado, descuido puxa descuido.
     DESCUIDO  se cai, quem cuidou e perdeu pode reclamar de quem se servia e nunca ajudou (danos.js).
   Nada obriga ninguém: há obra que dura gerações e obra que cai em minutos. Medidas em s.tot.ca_*. */
var ObraCadeia = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, KINDS = new Set(['cuidarObra']), JANELA = 12 * FPM, on = s => !!s.world.novo && s.cfg.obraCadeia !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['ca_' + k] = (t['ca_' + k] || 0) + n }, dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const LIGA = { dique: 170, acude: 170, patamar: 74, funil: 0, cisterna: 0, sebe: 110, fosso: 0, mare: 0, canteiro: 0 };
  const todas = s => [...(s.solo?.obras || []), ...(s.lugarObras?.L || [])].filter(o => o.pronta);
  // Quem se serve: tem roça ao alcance, ou mora ao lado.
  function usa(s, o) { const L = []; for (const a of s.agents) { if (!a.adult) continue; const r = o.r || 120; if ((a.rocas || []).some(c => dist(c, o) < r) || o.casa && a.cave === o.casa || (o.tipo === 'cisterna' || o.tipo === 'sebe') && a.cave && dist(a.cave, o) < 110) L.push(a) } return L }
  function init(s) { if (on(s)) s.cadeia = { vivas: new Map() } }
  const reciproco = (s, o, a) => { const U = o.usam || [], n = U.filter(b => b !== a).length; if (!n) return .5; let k = 0; for (const b of U) if (b !== a && s.frame - (o.cuidou?.get(b.id) ?? -1e9) < JANELA) k++; return k / n };
  function minute(s) {
    if (!on(s)) return; const V = s.cadeia.vivas, A = todas(s), agora = new Set(A); for (const o of A) { if (!V.has(o)) V.set(o, { em: s.frame }); o.usam = usa(s, o) }
    for (const [o, v] of [...V]) {
      if (agora.has(o)) continue; V.delete(o); const min_ = (s.frame - v.em) / FPM; tally(s, 'caiu'); s.tot.ca_duroMax = max(s.tot.ca_duroMax || 0, min_); const R = LIGA[o.tipo] || 0; if (R) for (const q of A) if (q.tipo === o.tipo && dist(q, o) < R) { q.int = max(.02, q.int - .18); tally(s, 'puxou') }
      const U = (o.usam || []).filter(a => !a.dead), fez = U.filter(a => o.cuidou?.has(a.id) || o.de === a.id || o.fez?.has?.(a.id)), nao = U.filter(a => !fez.includes(a)); if (U.length > 1 && fez.length && nao.length) for (const f of fez) { const b = nao[Math.floor(s.rng() * nao.length)]; if (s.rng() < .6) { Danos.note(s, 'descuido', f, .8, b); Social.observe?.(s, f, b.id, false, .08); tally(s, 'queixas') } }
    }
    let mx = 0, cuidadas = 0; for (const [o, v] of V) { mx = max(mx, (s.frame - v.em) / FPM); if (o.cuidou?.size) cuidadas++ } s.tot.ca_vivas = V.size; s.tot.ca_vivaMax = mx; s.tot.ca_cuidadas = cuidadas;
  }
  const MAT = { dique: 'w', acude: 's', patamar: 's', cisterna: 's', sebe: 'w', funil: 's', fosso: 'w', mare: 's', canteiro: 'w' };
  function options(s, a, x) {
    if (!on(s) || !a.adult || a.energy < 35 || Life.isNight(s)) return; let b = null, bv = 0; for (const [o] of s.cadeia.vivas) {
      if (o.int > .8 || !o.usam?.includes(a) || dist(o, a) > 420) continue; const k = MAT[o.tipo] || 'w'; if ((a.stock[k] || 0) + (a.cave?.stock?.[k] || 0) < .3) continue; const perda = (a.rocas || []).filter(c => dist(c, o) < (o.r || 120)).length * .9 + (o.casa === a.cave ? 1 : .4), r = reciproco(s, o, a), v = perda * (1 - o.int) * (.35 + .9 * r + .5 * (a.solidarity ?? .5)) - .3 * (x.V[k] || .3); if (v > bv) { bv = v; b = o } }
    if (b) x.consider({ kind: 'cuidarObra', site: { x: b.x, y: b.y, kind: 'spot', uid: 'cuidarObra' }, o: b, t: .4 }, bv - x.work(.4) - x.travel(b));
  }
  function finish(s, a, t) { const o = t.o, k = MAT[o.tipo] || 'w'; if (!s.cadeia.vivas.has(o)) return 0; let q = s.econ.draw(a.stock, k, .3); if (q < .3 && a.cave?.stock) q += s.econ.draw(a.cave.stock, k, .3 - q); if (q < .1) return 0; s.acc.input[k] += q; o.int = min(1, o.int + 1.1 * q); (o.cuidou ??= new Map()).set(a.id, s.frame); tally(s, 'cuidou'); a.detail = 'Reforçou uma obra de que muitos se servem.'; for (const b of s.agents) if (b !== a && o.usam?.includes(b) && dist(a, b) < 160) Social.observe?.(s, b, a.id, true, .06); return 1 }
  const label = () => ['Cuidando de uma obra comum', 'hammer'];
  return { on, KINDS, init, minute, options, finish, label, usa, reciproco };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'ObraCadeia', ordem: 109, mod: ObraCadeia });
