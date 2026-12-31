/* mofo.js — Mofo e roedor no celeiro (SPEC Sobrevivência S13, #324).
   Grão guardado (g trigo, y feijão) em caverna ou fundo EXPOSTO perde parte quando chove, e um pouco para roedor quando o estoque é grande. Por minuto:
   mofo = .004·umidade·exposição·estoque, umidade = (chuva da região − .45)/.55 (0 abaixo de .45; deserto nunca); exposição: caverna nível 0 = 1, nível ≥1 = .65;
   fundo construído = .7, com abrigo (shelter>0) = .35; se o local tem silo (site.silo, S8 #319, ainda não existe) ×.1. Roedor = .0006·exposição·max(0, estoque−4).
   O que sai vai para s.acc.lost[k] (conservação) e s.tot.mofoPerda/roedorPerda. Não toca o que o agente leva consigo. Silo, secar, salgar e selar (S8/S9) reduzem a exposição
   quando existirem; hoje "secado/salgado" não é rastreado por grão, então só a estrutura protege. A regra local "não guardar grão úmido" só pode vir do mecanismo de regras (não criada aqui).
   cfg.mofo=0 desliga. Sem s.rng. */
const Mofo = (() => {
  'use strict';
  const GRAIN = ['g', 'y'];
  const T = s => s.tot ??= {};
  function exposure(site, s) {
    if (site.silo) return .1 * (site.kind === 'fund' ? .7 : 1);
    if (site.kind === 'fund') return (site.shelter > 0 ? .35 : .7) + .3 * FundoGrupo.open(s, site); // sem cerca, tão exposto quanto a toca
    return ((site.level || 0) >= 1 ? .65 : 1) * (1 - (site.seco || 0));
  }
  function minute(s) {
    if (s.cfg.mofo === 0 || typeof Climate === 'undefined' || !Climate.at) return;
    const sites = new Set([...(s.world.caves || []), ...(s.world.camps || []), ...(s.world.funds || [])]);
    if(typeof Estantes!=='undefined')Estantes.each(s,(stock,o)=>sites.add({...o,stock,x:o.x??o.a?.x,y:o.y??o.a?.y}));
    for (const c of sites) {
      if (!c.stock || c.dead || c.abandoned && !c.stock.g) continue;
      const ex = exposure(c, s), rain = Climate.at(s, c.x, c.y).rain, wet = Math.max(0, (rain - .45) / .55);
      for (const k of GRAIN) {
        const st = c.stock[k] || 0; if (st < .05) continue;
        const mold = .004 * wet * ex * st, rat = (typeof Especies !== 'undefined' && Especies.on(s) ? 0 : .0006) * ex * Math.max(0, st - 4), x = Math.min(st, mold + rat);
        if (x <= 1e-6) continue;
        c.stock[k] -= x; s.acc.lost[k] = (s.acc.lost[k] || 0) + x;
        const t = T(s); t.mofoPerda = (t.mofoPerda || 0) + Math.min(x, mold); t.roedorPerda = (t.roedorPerda || 0) + Math.max(0, x - mold);
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { mofo: +(t.mofoPerda || 0).toFixed(3), roedor: +(t.roedorPerda || 0).toFixed(3) } };
  return { minute, summary, exposure };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Mofo', ordem: 100, mod: Mofo });