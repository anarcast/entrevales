/* regradono.js — O dono aprende: aperta, afrouxa, e pode trocar a proibição por "avise antes" (CT-8, #652; completa lands.js e normasdono.js).
   ESCADA     avise antes → uso exclusivo → proibido entrar. A taxa sobe ou desce um quarto por vez. Antes a regra da terra só se somava, e nunca mudava.
   REVER      a cada 6 min o dono compara: aperta se há muito uso de fora e tem pulso; afrouxa se já é aceito, se é solidário ou se a regra só é
              quebrada. Apertar custa a boa vontade de quem usava com respeito; afrouxar rende aceitação.
   AVISAR     quem precisa do que há na terra pode procurar o dono e pedir. Pedir reconhece o dono.
   RESPONDER  é o espelho: quem exige aviso deve resposta. O dono deixa por 10 min ou nega, conforme o laço e o aperto de quem pede. Negar três seguidos é
              não cumprir a parte dele: quem pediu passa a aceitá-lo menos. Quem tem a licença entra sem taxa, sem medo e sem culpa.
   Sem s.rng, nenhum bem muda de mão. cfg.regraDono=0 desliga. Medidas: s.tot.regraDono_*. */
var RegraDono = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, PRAZO = 10 * FPM, REVE = 6 * FPM;
  const on = s => s.cfg.regraDono !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const tally = (s, k) => { const t = s.tot ??= {}; t['regraDono_' + k] = (t['regraDono_' + k] || 0) + 1 };
  const aceito = (s, l) => typeof Direito !== 'undefined' ? Direito.aceito(s, l) : 0, comida = (s, a) => s.econ.foodOf(a.stock) + (a.cave ? s.econ.foodOf(a.cave.stock) : 0);
  const fecha = l => !!(l.rules.avisa || l.rules.excl || l.rules.noEntry), tem = (s, a, l) => on(s) && (l.licenca?.get(a.id) || 0) > s.frame;
  // O próximo degrau, ou null. A taxa só muda quando não há proibição a mexer.
  function degrau(l, sobe) {
    const r = l.rules; if (sobe) return r.noEntry ? (r.fee && r.fee < 1.2 ? 'taxa' : null) : r.excl ? 'noEntry' : r.avisa ? 'excl' : r.fee && r.fee < 1.2 ? 'taxa' : null;
    return r.noEntry ? (r.excl ? 'excl' : 'avisa') : r.excl ? 'avisa' : r.avisa ? 'livre' : r.fee ? 'taxa' : null;
  }
  // Quanto o dono quer apertar (positivo) ou afrouxar (negativo).
  function vontade(s, a, l) {
    const v = l.revista ?? { q: 0 }, quebra = min(3, (l.breaches || 0) - v.q) / 3, usa = min(2, (l.intr || 0) + .3 * [...l.det.values()].filter(f => s.frame - f < REVE).length) / 2; // quem recuou também conta: a regra segurou
    return .5 * usa * (.5 + (a.boldness ?? .5)) - .35 * aceito(s, l) - .4 * (a.solidarity ?? .5) * (1 - usa) - .25 * quebra * (1 - (a.boldness ?? .5));
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || !s.lands?.length || s.frame < (a.regraDonoAt || 0)) return; a.regraDonoAt = s.frame + FPM;
    let q = null, qv = 0;
    for (const l of s.lands) {
      if (l.dead || l.commons) continue;
      if (l.owner === a.id) {
        if (!Object.keys(l.rules).length || s.frame - (l.revista?.em ?? (l.revista = { em: s.frame, q: l.breaches || 0 }).em) < REVE) continue;
        const w = vontade(s, a, l), sobe = w > 0, passo = degrau(l, sobe); if (!passo) continue;
        ctx.consider({ kind: 'reverRegra', site: l, sobe, t: .1 }, 1.2 * Math.abs(w) - ctx.work(.1) - .5 * ctx.travel(l)); continue;
      }
      if (!fecha(l) || tem(s, a, l) || (l.negou?.get(a.id) || 0) > s.frame || dist(a, l) > l.r + 350 || Lands.insider(s, l, a)) continue;
      const o = s.all[l.owner]; if (!o || o.dead || dist(a, o) > 420 || !(l.det.has(a.id) || l.quis?.has(a.id))) continue; // só pede quem já recuou ou já usou sem avisar
      const v = .3 * (ctx.V.f || 0) + .35 * max(0, 1 - comida(s, a)) + .4 * (Social.rel(a, o.id) - .4) - ctx.work(.1) - ctx.travel(o); if (v > qv) { qv = v; q = l }
    }
    if (q) ctx.consider({ kind: 'pedirPassagem', site: s.all[q.owner], terra: q.uid, t: .1 }, qv);
  }
  function rever(s, a, l) {
    if (!l || l.dead || l.owner !== a.id || l.commons) return 0; const w = vontade(s, a, l), sobe = w > 0, p = degrau(l, sobe), r = l.rules; l.revista = { em: s.frame, q: l.breaches || 0 }; if (!p) return 0; let diz;
    if (p === 'taxa') { r.fee = +(r.fee * (sobe ? 1.25 : .8)).toFixed(2); if (r.fee < .12) delete r.fee; diz = r.fee ? (sobe ? 'aumentou' : 'baixou') + ' a taxa' : 'deixou de cobrar taxa' }
    else { if (sobe) delete r.avisa; else { delete r.noEntry; if (p !== 'excl') delete r.excl; if (p === 'livre') delete r.avisa } if (p !== 'livre') r[p] = true; diz = { excl: sobe ? 'passou a exigir uso exclusivo' : 'deixou de proibir a entrada, mas não o uso exclusivo', noEntry: 'proibiu a entrada', avisa: 'agora só pede que avisem antes', livre: 'não exige mais aviso' }[p] }
    if (!sobe && p !== 'taxa') l.solta = s.frame + 2 * REVE; // quem afrouxou não proíbe de novo logo em seguida
    if (sobe) { l.licenca?.clear(); Lands.waterDisputes(s, l) }
    if (typeof Direito !== 'undefined') for (const b of s.agents) if (!b.dead && b.adult && !Lands.insider(s, l, b)) { const m = b.direito?.get(l.uid); if (sobe && m) m.v *= .85; else if (!sobe && l.det.has(b.id)) Direito.marca(s, b, l, .08) }
    tally(s, sobe ? 'aperta' : 'afrouxa'); tally(s, (sobe ? 'sobe_' : 'desce_') + p); a.detail = 'Reviu a regra da terra: ' + diz + '.'; s.emit('fence', a.id, a.name + ' ' + diz + ' na sua terra.', 1, l.x, l.y); return 1;
  }
  function pedir(s, a, t) {
    const o = t.site, l = s.lands.find(l => l.uid === t.terra); if (!l || l.dead || !o || o.dead || l.owner !== o.id || !fecha(l) || dist(a, o) > 90) return 0; tally(s, 'pedido');
    const fome = comida(s, a) < .5 || a.energy < 45, v = Social.rel(o, a.id) + .3 * min(1, o.ties?.get(a.id) || 0) + (fome ? .3 * (o.solidarity ?? .5) : 0) - .12 * min(3, l.intr || 0) * (l.rules.noEntry ? 1.3 : 1) + (l.rules.avisa ? .15 : 0);
    if (typeof Direito !== 'undefined') Direito.marca(s, a, l, .1); // pedir é reconhecer
    if (v > .45) { (l.licenca ??= new Map()).set(a.id, s.frame + PRAZO); l.det.delete(a.id); l.nega = 0; tally(s, 'deixou'); Social.observe(s, a, o.id, true, .3); if (typeof Direito !== 'undefined') Direito.marca(s, a, l, .12); a.detail = o.name + ' deixou usar a terra por um tempo.' }
    else {
      (l.negou ??= new Map()).set(a.id, s.frame + PRAZO); (l.negados ??= new Set()).add(a.id); l.nega = (l.nega || 0) + 1; tally(s, 'negou'); Social.grudge(a, o.id, fome ? .4 : .15); a.detail = o.name + ' não deixou usar a terra.';
      if (l.nega >= 3) { l.nega = 0; tally(s, 'naoCumpre'); for (const id of l.negados) { const m = s.all[id]?.direito?.get(l.uid); if (m) m.v *= .6 } l.negados.clear(); s.emit('rule', a.id, o.name + ' exige aviso e nega a todos; quem pediu já não respeita tanto a terra.', 0, l.x, l.y) }
    } return 1;
  }
  const finish = (s, a, t) => !on(s) ? 0 : t.kind === 'reverRegra' ? rever(s, a, t.site) : pedir(s, a, t);
  const label = (s, a, t) => t.kind === 'reverRegra' ? ['Revendo a regra da terra', 'fence'] : ['Pedindo para usar a terra de ' + (t.site?.name || 'alguém'), 'talk'];
  // Uso de fora numa terra que só pede aviso (lands.js, used): quem não avisou é malvisto pelo dono, se ele vê.
  function semAviso(s, a, l, obj) { if (!on(s) || !fecha(l)) return; (l.quis ??= new Map()).set(a.id, s.frame); if (!l.rules.avisa) return; tally(s, 'semAviso'); const o = s.all[l.owner]; if (o && !o.dead && dist(o, obj) < 240) Social.observe(s, o, a.id, false, .4) }
  const segura = (s, l, k) => on(s) && k !== 'fee' && ((l.solta || 0) > s.frame || !!l.rules.avisa); // com aviso, a proibição volta pela revisão
  const usou = (s, a) => tally(s, 'usouLicenca');
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('regraDono_')).map(([k, v]) => [k.slice(10), v]));
  return { KINDS: new Set(['reverRegra', 'pedirPassagem']), on, options, finish, label, tem, usou, segura, semAviso, vontade, degrau, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'regradono', ordem: 308, mod: RegraDono });
