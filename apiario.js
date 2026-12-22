/* apiario.js — Apicultura: manejo de colmeia (SPEC §11.4/§15.1, #175 parcial).
   Tarefa `apiary`: quem tem madeira (>=1) e uma colmeia silvestre (depósito res 'i' sem dono) a menos de 380 px monta um apiário nela: gasta 1 de madeira
   (caixa e fumaça), a colmeia ganha dono (d.apiary = id; reivindicação em d.claims e a.claims, como terra e obra), perde a maior parte da picada (sting x .25) e regenera
   mais depressa (x1.6). O mel do apiário rende x1.3 no extract (Flores.melMult, flores.js; o mesmo rende .6–1.4 pela floração). Valor: .1 + .4·valor do mel
   (ctx.V.i) menos trabalho e viagem; cai com mais apiários já feitos pelo agente. cfg.apiario=0 desliga. A madeira gasta vai em s.acc.input.w (conservação). Sem sentido
   se a colmeia já tem dono. Não feito: cera e selos de tabuleta, enxame, doença de abelha, venda do mel como bem de comércio próprio. */
const Apiario = (() => {
  'use strict';
  const { min, max, hypot } = Math;
  const KINDS = new Set(['apiary']);
  const T = s => s.tot ??= {};
  function options(s, a, ctx) {
    if (s.cfg.apiario === 0 || !a.adult || a.pregnant || Life.isNight(s) || (a.stock.w || 0) < 1) return;
    if ((a.apiaries || 0) >= 3) return;
    let best = null, bd = 380;
    for (const o of s.objects.values()) {
      if (o.res !== 'i' || o.apiary != null || o.removed || (o.stock || 0) < (o.max || 1) * .3) continue;
      const d = hypot(o.x - a.x, o.y - a.y); if (d < bd) { bd = d; best = o }
    }
    if (!best) return;
    const worth = ctx.V?.i ?? .1;
    const v = .1 + .4 * min(1.5, worth) * (.7 + .3 * min(1, (best.stock || 0) / (best.max || 1))) / (1 + .6 * (a.apiaries || 0)) - ctx.work(.4) - ctx.travel(best);
    ctx.consider({ kind: 'apiary', site: best, t: .4 }, v);
  }
  function finish(s, a, t) {
    const d = t.site;
    if (!d || d.apiary != null || d.removed || (a.stock.w || 0) < 1) return 0;
    const x = s.econ.use(a, 'w', 1); s.acc.input.w = (s.acc.input.w || 0) + x;
    d.apiary = a.id; d.sting = (d.sting || 0) * .25; d.regen = (d.regen || .05) * 1.6;
    (d.claims ??= new Map()).set(a.id, (d.claims.get(a.id) || 0) + 1); a.claims?.add(d.uid);
    a.apiaries = (a.apiaries || 0) + 1;
    const tt = T(s); tt.apiarios = (tt.apiarios || 0) + 1;
    a.detail = 'Montou um apiário numa colmeia.';
    s.emit('build', a.id, a.name + ' montou um apiário.', 1, d.x, d.y);
    return 0;
  }
  const label = () => ['Montando apiário', 'work'];
  const summary = s => ({ apiarios: (s.tot || {}).apiarios || 0 });
  return { options, finish, label, KINDS, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Apiario', ordem: 100, mod: Apiario });