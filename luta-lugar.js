/* luta-lugar.js — Altura, mato e passagem na briga e na guerra (MV-41; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §11, §19 e §37). Só no mundo novo (cfg.mundo=2). cfg.lutaLugar=0 desliga.
     ALTURA   quem está acima leva vantagem de 8% por degrau, até três.
     TOCAIA   quem ataca saindo do mato fechado, ou à noite, contra alguém que não o viu chegar, começa na frente.
     CASA ALTA quem invade casa mais alta que ele encontra mais resistência.
     ESCADA QUE SE RECOLHE  escada e corda são de quem as fez. Se um inimigo do grupo está perto e ninguém de casa ficou embaixo, a escada sobe; quando o perigo passa, desce.
   A torre vê mais longe do alto (torre.js) e a neve funda segura quem marcha (ladeira.js). Medidas em s.tot.lu_*. */
var LutaLugar = (() => {
  'use strict';
  const { min, max, hypot } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, on = s => !!s.world.novo && s.cfg.lutaLugar !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['lu_' + k] = (t['lu_' + k] || 0) + n }, alt = (s, p) => s.world.novo.degrauEm(p.x, p.y), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const altura = (s, a, b) => 1 + .08 * cl(alt(s, a) - alt(s, b), -3, 3);
  function tocaia(s, a, b) { if (b.combat?.opponent === a || a.combat?.rounds > 0) return 1; const c = s.world.cellAt(a.x, a.y), mato = cl(.6 * (c.moita || 0) + .6 * (c.copa || 0)) * (c.folha ?? 1), noite = Life.isNight(s) && !s.econ.toolTier(a, 'torch') ? .35 : 0, dorme = b.task?.kind === 'sleep' ? .3 : 0; return 1 + .4 * cl(mato + noite + dorme) }
  // Quanto a mais vale a força de a contra b neste chão.
  function fator(s, a, b, golpe) { if (!on(s) || !b || a.dentro || b.dentro) return 1; const h = altura(s, a, b), t = golpe ? tocaia(s, a, b) : 1; if (golpe) { if (h > 1) tally(s, 'deCima'); else if (h < 1) tally(s, 'deBaixo'); if (t > 1.15) tally(s, 'tocaias') } return h * t }
  const casa = (s, a, obj) => { if (!on(s)) return 0; const d = alt(s, obj) - alt(s, a); return d > 0 ? .1 * min(4, d) : 0 };
  const inimigo = (s, a, b) => a.group >= 0 && b.group >= 0 && a.group !== b.group && ((s.pol?.wars || []).some(w => !w.over && (w.a === a.group && w.b === b.group || w.a === b.group && w.b === a.group)) || (a.grudge?.get(b.id) || 0) > 1.6);
  function minute(s) {
    if (!on(s) || !s.terra) return; for (const p of s.terra.passos) {
      if (p.tipo !== 'escada' && p.tipo !== 'corda') continue; const d = s.all[p.de]; if (!d || d.dead) { if (p.recolhida) solta(s, p); continue } let perigo = false, embaixo = false; const h = alt(s, d.cave || d); for (const b of s.agents) { if (dist(b, p) > 260) continue; if (b.adult && inimigo(s, d, b)) perigo = true; else if ((b.cave === d.cave || b.group >= 0 && b.group === d.group) && alt(s, b) < h && dist(b, p) < 160) embaixo = true }
      if (perigo && !embaixo && !p.recolhida) { p.recolhida = true; p.passoAntes = p.passo; p.passo = .02; TerraMexida.refaz(s, p.x, p.y); tally(s, 'recolheu'); s.emit('rule', d.id, d.name + ' recolheu a escada: há inimigo perto.', 1, p.x, p.y) } else if (!perigo && p.recolhida) solta(s, p) }
  }
  function solta(s, p) { p.recolhida = false; p.passo = p.passoAntes; TerraMexida.refaz(s, p.x, p.y); tally(s, 'soltou') }
  return { on, fator, casa, altura, tocaia, minute, inimigo };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'LutaLugar', ordem: 110, mod: LutaLugar });
