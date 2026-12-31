/* cobrauso.js — Quem fez o poço, a ponte ou a oficina pode cobrar pelo uso, e deve conservar (CT-8, #652; SPEC_CUSTOS_TRANSACAO_E_REIFICACAO §6.2).
   Terra e moinho já tinham as duas metades (normasdono.js, regradono.js). Aqui, para o que se usa e se gasta:
   COBRAR     quem fez a obra, e vê gente de fora usando, pede um pouco de comida por uso. Na oficina a taxa já existia (ferraria.js); só faltava o dever.
   PAGAR      acerta-se quando os dois se encontram, de mão em mão. Cada um decide: paga quem confia, aceita hierarquia e vê a coisa bem cuidada; não paga
              quem tem fome. Quem se recusa fica malvisto por quem cobra. Ninguém é barrado aqui.
   CONSERVAR  é o espelho: quem cobra pode prometer manter a coisa, e a promessa pesa quando pensa em consertar. Prometeu e deixou 5 min estragada: a promessa
              acaba, e quem pagou desconfia. Se há mais recusas que pagamentos, a cobrança cai.
   Sem s.rng. cfg.cobraUso=0 desliga. Medidas: s.tot.cobraUso_*. */
var CobraUso = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, TAXA = .1, REVE = 12 * FPM, KINDS = new Set(['cobrarUso', 'prometerCuidar']);
  const on = s => s.cfg.cobraUso !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y), tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['cobraUso_' + k] = (t['cobraUso_' + k] || 0) + n };
  const nome = o => o.kind === 'well' ? 'o poço' : o.kind === 'smithy' ? 'a oficina' : 'a ponte', viva = (s, id) => { const a = s.all[id]; return a && !a.dead ? a : null };
  const coisas = s => [...(s.wat?.wells || []), ...(s.fer?.list || []), ...(s.works || []).filter(w => w.type === 'ponte' && w.done && w.bridge && s.world.bridges.includes(w.bridge))].filter(o => !o.dead);
  function dono(s, o) { if (o.kind !== 'work') return viva(s, o.owner); let b = null, v = 0; for (const [id, h] of o.builders || []) if (h > v && viva(s, id)) { v = h; b = s.all[id] } return b }
  const estado = o => o.kind === 'well' ? o.q / max(.01, o.q0) : (o.kind === 'work' ? o.bridge.integrity : o.integrity) ?? 1;
  const deFora = (o, d, b) => b !== d && b.cave !== d.cave && !(b.group >= 0 && b.group === d.group) && !o.builders?.has?.(b.id) && !o.contributors?.has(b.id);
  const taxa = o => o.kind === 'smithy' ? 0 : TAXA, cobra = o => o.cobra ??= { cobrando: o.kind === 'smithy', cuida: false, usos: new Map(), pagou: 0, negou: 0, pagantes: new Set() };
  const recentes = (s, o) => [...(o.cobra?.usos || [])].filter(([, u]) => s.frame - u.f < 20 * FPM);
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || s.frame < (a.cobraAt || 0)) return; a.cobraAt = s.frame + FPM;
    for (const o of coisas(s)) {
      if (dono(s, o) !== a || dist(a, o) > 700) continue; const C = cobra(o), n = recentes(s, o).length;
      if (!C.cobrando && n && !((C.parado || 0) > s.frame)) ctx.consider({ kind: 'cobrarUso', site: o, t: .15 }, ctx.gain('f', taxa(o) * 3 * n) + .5 * ((a.strategy?.claim ?? .5) - .5) + .4 * (1 - estado(o)) - .4 * (a.solidarity ?? .5) - ctx.work(.15) - ctx.travel(o));
      if (C.cobrando && !C.cuida && n) ctx.consider({ kind: 'prometerCuidar', site: o, t: .15 }, .15 * min(4, C.negou) + .4 * (a.solidarity ?? .5) + .1 * min(3, n) - .25 - ctx.work(.15) - ctx.travel(o));
      if (C.cuida && estado(o) < .7) { // a palavra dada pesa em consertar
        const v = .35 + .1 * min(5, n) + .8 * (1 - estado(o)), w = (a.stock.w || 0) + (a.cave?.stock?.w || 0);
        if (o.kind === 'well') ctx.consider({ kind: 'tendwell', site: o, t: .3 }, v - ctx.work(.3) - ctx.travel(o));
        else if (o.kind === 'smithy' && w >= .3) ctx.consider({ kind: 'tendsmithy', site: o, t: .4 }, v - ctx.work(.4) - ctx.travel(o));
        else if (o.kind === 'work' && w >= 1.2) ctx.consider({ kind: 'mendbridge', site: { ...s.world.cabeceira(o.bridge), kind: 'spot', uid: 'br' + o.bridge.y }, bridge: o.bridge, t: .45 }, v - ctx.work(.45) - ctx.travel(o.bridge) - .6 * (ctx.V.w ?? .3));
      }
    }
  }
  function finish(s, a, t) {
    const o = t.site; if (!on(s) || !o || o.dead || dono(s, o) !== a) return 0; const C = cobra(o);
    if (t.kind === 'cobrarUso') { if (C.cobrando) return 0; Object.assign(C, { cobrando: true, pagou: 0, negou: 0, desde: s.frame }); C.pagantes.clear(); for (const u of C.usos.values()) u.deve = 0; tally(s, 'cobra'); a.detail = 'Passou a cobrar de quem é de fora por usar ' + nome(o) + '.'; s.emit('rule', a.id, a.name + ' passou a cobrar de quem é de fora por usar ' + nome(o) + '.', 1, o.x, o.y); return 1 }
    if (C.cuida || !C.cobrando) return 0; C.cuida = true; C.ruim = null; tally(s, 'promete'); a.detail = 'Prometeu conservar ' + nome(o) + ' para quem paga.'; s.emit('rule', a.id, a.name + ' prometeu conservar ' + nome(o) + ' para quem paga.', 1, o.x, o.y); return 1;
  }
  const paga = (s, b, d, o) => Social.rel(b, d.id) - .5 + .3 * min(1, b.ties.get(d.id) || 0) + .3 * ((b.cul?.[4] ?? .5) - .5) + (o.cobra.cuida ? .25 : 0) + .3 * (estado(o) - .6) - (b.energy < 45 || s.econ.foodOf(b.stock) < .3 ? .4 : 0) > 0;
  // Alguém de fora usou. Devolve nada; só anota o que ficaria devendo.
  function usou(s, o, b, d) { const C = cobra(o), u = C.usos.get(b.id) ?? { deve: 0 }; u.f = s.frame; if (C.cobrando) u.deve = min(4 * TAXA, u.deve + taxa(o)); C.usos.set(b.id, u) }
  function minute(s) {
    if (!on(s)) return;
    for (const o of coisas(s)) {
      const d = dono(s, o); if (!d) continue; const C = cobra(o);
      if (o.kind === 'work') { for (const b of s.agents) if (!b.dead && b.adult && dist(b, o.bridge) < 60 && deFora(o, d, b)) usou(s, o, b, d) }
      else for (const [id, f] of o.users || []) { const b = viva(s, id); if (b && s.frame - f < FPM && deFora(o, d, b)) usou(s, o, b, d) }
      for (const [id, u] of C.usos) {
        const b = viva(s, id); if (!b || s.frame - u.f > 30 * FPM) { C.usos.delete(id); continue } if (!C.cobrando || !(u.deve > .05) || dist(b, d) > 90) continue;
        if (paga(s, b, d, o)) { const k = s.econ.FOOD.find(k => !s.econ.unit(k) && (b.stock[k] || 0) >= u.deve), x = k ? s.econ.give(b, d, k, u.deve) : 0; if (!(x > 0)) continue; C.pagou++; C.pagantes.add(id); tally(s, 'pagou'); tally(s, 'comida', x); Social.observe(s, d, id, true, .2) }
        else { C.negou++; tally(s, 'negou'); Social.observe(s, d, id, false, .3) } u.deve = 0;
      }
      if (C.cuida) {
        if (estado(o) >= .5) C.ruim = null; else if (s.frame - (C.ruim ??= s.frame) > 5 * FPM) { C.cuida = false; C.ruim = null; tally(s, 'descumpriu'); for (const id of new Set([...C.pagantes, ...(o.kind === 'smithy' ? C.usos.keys() : [])])) { const b = viva(s, id); if (b) Social.observe(s, b, d.id, false, .5) } s.emit('rule', d.id, d.name + ' prometeu conservar ' + nome(o) + ' e não conservou.', 0, o.x, o.y) }
      }
      if (C.cobrando && o.kind !== 'smithy' && C.negou >= 3 && C.negou > C.pagou && s.frame - C.desde > REVE) { C.cobrando = C.cuida = false; C.parado = s.frame + REVE; tally(s, 'largou'); s.emit('rule', d.id, d.name + ' desistiu de cobrar por ' + nome(o) + ': mais gente se recusava do que pagava.', 0, o.x, o.y) }
    }
  }
  const label = (s, a, t) => [(t.kind === 'cobrarUso' ? 'Passando a cobrar por ' : 'Prometendo conservar ') + (t.site ? nome(t.site) : 'uma obra'), 'fence'];
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('cobraUso_')).map(([k, v]) => [k.slice(9), +v.toFixed(2)]));
  return { KINDS, on, options, finish, minute, label, coisas, dono, estado, usou, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'cobrauso', ordem: 312, mod: CobraUso });
