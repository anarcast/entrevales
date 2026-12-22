/* pote.js — Pote evaporativo (SPEC Sobrevivência S4, Issue #315). Dois vasos de argila cozida, um dentro do outro, com areia molhada no meio.
   FÍSICA: a água evapora e esfria a comida guardada no abrigo. Quanto mais quente e seco o ar, mais esfria e mais depressa seca; em lugar frio ou
     úmido quase não adianta. Sem água o efeito é zero. Cabe pouca comida (CABE): num estoque grande, só essa parte dura mais.
   ÁGUA: alguém da casa busca no poço ou no rio (tarefa 'buscagua') e molha a areia (tarefa 'molhar'). Os dois passos são decisões por valor: a comida
     que deixa de estragar até secar de novo, menos trabalho e caminhada.
   SABER: ninguém nasce sabendo e não sai do sorteio de invenções. Vem por faísca (Descoberta.spark) de quem tem vaso cozido molhado por perto e vê
     comida estragar em lugar quente e seco; passa por ver o pote, por ensino e pelos caminhos que já existem para instalações.
   cfg.pote=0 desliga. Medidas: s.tot.poteMolhado, poteAgua, potePoupou. */
const Pote = (() => {
  'use strict';
  const { min, max, hypot, cos, sin } = Math;
  const KINDS = new Set(['buscagua', 'molhar']);
  const CABE = 8, HORIZ = 12;
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const on = s => s.cfg.pote !== 0 && !!s.climate;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const at = (s, home) => s.tech.devices.find(d => !d.dead && d.type === 'pote' && d.home === home);
  // Quanto o ar daqui esfria um vaso molhado (0 a 1). Faixa posta sobre o clima medido em 22/12 (3 sementes, 48 min): secura mediana .74 e
  // 95% em 1,2; temperatura mediana .48. Dá ~.2 num dia comum e perto de 1 num dia quente e seco.
  function air(s, p) {
    const c = Climate.at(s, p.x, p.y);
    return clamp((s.dryAt(p) - .5) / .7) * clamp((c.temp - .25) / .4);
  }
  const evap = (s, p) => .1 * s.dryAt(p) * (.5 + Climate.at(s, p.x, p.y).temp);
  // Comida do abrigo que apodrece: quantidade e perda de valor por minuto se nada for feito.
  function perish(s, home, V) {
    const G = s.econ.GOODS; let n = 0, v = 0;
    for (const k of s.econ.FOOD) { const q = home.stock[k] || 0; if (q > 0) { n += q; if (V) v += q * (V[k] ?? V.f ?? .4) * s.cfg.spoilage * (G[k].rot || 0); } }
    return { n, v: v * Economy.storageKeep(s, home) };
  }
  const COOL = .65;
  // Multiplicador da perda no abrigo (technic.js storeOf).
  function keep(s, site) {
    if (!on(s)) return 1;
    const d = at(s, site); if (!d || !(d.agua > 0) || d.integrity < .25) return 1;
    return 1 - COOL * air(s, site) * min(1, d.agua / .3) * min(1, CABE / max(.01, perish(s, site).n));
  }
  // Água mais próxima: poço em uso ou margem de rio/lago a até 420 px.
  function source(s, home) {
    const c = home._agua; if (c && s.frame - c.f < 600) return c.p;
    let best = null, bd = 420;
    if (typeof Agua !== 'undefined') for (const w of Agua.wells(s)) if (w.q > .35) { const d = hypot(w.x - home.x, w.y - home.y); if (d < bd) { bd = d; best = w; } }
    const W = s.world;
    for (let k = 0; k < 16; k++) for (let r = 30; r < bd; r += 15) {
      const x = home.x + r * cos(k * Math.PI / 8), y = home.y + r * sin(k * Math.PI / 8);
      if (x < 20 || y < 40 || x > W.w - 20 || y > W.h - 20) break;
      if (W.fresh(x, y) < 26) { bd = r; best = { x, y, kind: 'spot', uid: 'spotA' }; break; }
    }
    home._agua = { f: s.frame, p: best }; return best;
  }
  // Ganho por minuto de manter o pote molhado, já sem o que a comida perderia.
  const gain = (s, home, V) => { const p = perish(s, home, V); return p.v / keep(s, home) * COOL * air(s, home) * min(1, CABE / max(.01, p.n)); };
  // Lugar e valor de montar um (technic.js placeFor e deviceWorth).
  const place = (s, a) => !on(s) || at(s, a.cave) || !source(s, a.cave) ? null : { site: a.cave, x: a.cave.x + 14, y: a.cave.y + 20, home: a.cave };
  function worth(s, a, ctx) {
    const w = source(s, a.cave); if (!w) return 0;
    const fetch = ctx.work(.15) + ctx.work(.1) + 2 * .0031 * hypot(w.x - a.cave.x, w.y - a.cave.y);
    return max(0, gain(s, a.cave, ctx.V) - fetch * evap(s, a.cave)) * HORIZ * .55;
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult) return;
    const d = at(s, a.cave); if (!d || (d.agua || 0) > .35) return;
    const save = gain(s, a.cave, ctx.V) * (1 - (d.agua || 0)) / evap(s, a.cave);
    if (a.jarro > s.frame) { ctx.consider({ kind: 'molhar', site: a.cave, pote: d, t: .1 }, save - ctx.work(.1) - ctx.travel(a.cave)); return; }
    if (d.busca > s.frame) return; // alguém da casa já foi buscar
    const w = source(s, a.cave); if (!w) return;
    ctx.consider({ kind: 'buscagua', site: w, pote: d, t: .15 }, save - ctx.work(.15) - ctx.work(.1) - ctx.travel(w) - .0031 * hypot(w.x - a.cave.x, w.y - a.cave.y));
  }
  function finish(s, a, t) {
    const d = t.pote; if (!d || d.dead) return 0;
    if (t.kind === 'buscagua') { a.jarro = s.frame + 480; d.busca = s.frame + 360; a.detail = 'Encheu um vaso de água para o pote.'; tally(s, 'poteAgua'); return 1; }
    if (!(a.jarro > s.frame)) return 0;
    a.jarro = 0; d.busca = 0; d.agua = 1; a.detail = 'Molhou a areia do pote.'; tally(s, 'poteMolhado'); return 1;
  }
  const label = (s, a, t) => t.kind === 'buscagua' ? ['Buscando água para o pote', 'take'] : ['Molhando o pote evaporativo', 'tool'];
  function minute(s) {
    if (!on(s)) return;
    const G = s.econ.GOODS;
    for (const d of s.tech.devices) if (!d.dead && d.type === 'pote' && d.agua > 0) {
      const k = keep(s, d.home), p = perish(s, d.home, null);
      if (k < 1) tally(s, 'potePoupou', p.n * s.cfg.spoilage * (1 - k));
      d.agua = max(0, d.agua - evap(s, d));
    }
    // Faísca: vaso cozido em casa, comida que estraga, ar quente e seco e água por perto.
    if (typeof Descoberta === 'undefined') return;
    for (const a of s.agents) {
      if (a.dead || !a.adult || a.devKnow?.has('pote')) continue;
      const q = air(s, a.cave); if (q < .25) continue;
      let pot = 0; for (const k of s.econ.KEYS) { const p = G[k].props; if (p?.fired && p.C >= .5) pot += (a.stock[k] || 0) + (a.cave.stock[k] || 0); }
      if (pot < .5 || perish(s, a.cave, null).n < 1 || !source(s, a.cave)) continue;
      if (Descoberta.spark(s, a, 'dev:pote', 'vaso úmido que esfria a água ao vento, em lugar quente e seco', 1.5 * q))
        s.emit('invent', a.id, a.name + ' percebeu que o vaso molhado esfria o que está dentro.', 1, a.x, a.y);
    }
  }
  function summary(s) { const t = s.tot || {}, l = (s.tech?.devices || []).filter(d => !d.dead && d.type === 'pote'); return { potes: l.length, molhados: l.filter(d => d.agua > 0).length, sabem: s.agents.filter(a => !a.dead && a.devKnow?.has('pote')).length, buscas: t.poteAgua || 0, regas: t.poteMolhado || 0, comidaPoupada: +(t.potePoupou || 0).toFixed(2) }; }
  return { KINDS, options, finish, label, minute, summary, keep, place, worth, air, at, source };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Pote', ordem: 100, mod: Pote });
