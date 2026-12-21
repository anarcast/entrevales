/* protecao.js — Proteção a fogueiras e celeiros em terra reconhecida de um grupo (SPEC §27.5, Issue #59).
   Nada aqui cria território. A terra conta como reconhecida para um grupo G só onde já há sinal no mundo:
   uma bandeira viva de G cobrindo o lugar (Claims.flagsNear), com força dada pela própria bandeira.
   O que ganha proteção: fundo (celeiro comum) e fogueira acesa. Caverna conta quando tem fogueira acesa a até 120 px.
   Para quem é de fora de G, atacar (saque) ou atear fogo ao lado desses lugares custa mais. O custo é maior para quem
   pratica a norma "não usar o que outro grupo reivindica" (grespect), porque reconhece a terra.
   O custo entra em Social.raidCost e Social.arsonCost, uma linha em cada. Quem é do próprio grupo não muda.
   cfg.groupLandGuard=0 desliga (volta ao comportamento antigo). Não usa s.rng. */
const Protecao = (() => {
  'use strict';
  const on = s => (s.cfg.groupLandGuard ?? 1) > 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const T = s => s.tot ??= {};
  const litNear = (s, o, R) => (s.hearths || []).some(h => h && h.lit && Math.abs(h.x - o.x) < R && Math.abs(h.y - o.y) < R && dist(h, o) < R);
  // Lugar que vale proteger: fundo, fogueira acesa, ou caverna com fogueira acesa ao lado.
  function guarded(s, o) {
    if (!o) return false;
    if (o.kind === 'fund' || (o.kind === 'hearth' && o.lit)) return true;
    if (o.kind === 'cave') return litNear(s, o, 120);
    return false;
  }
  // Claims.covers (§27.5): grupo e força da terra reconhecida que cobre o lugar (bandeira viva), ou null.
  function covers(s, o) {
    if (!o || typeof Claims === 'undefined' || !s.flags?.length) return null;
    let best = null;
    for (const [f, d] of Claims.flagsNear(s, o)) {
      const w = (f.strength || 0) * (1 - d / f.radius);
      if (w > 0 && (!best || w > best.w)) best = { group: f.group, w };
    }
    return best;
  }
  // Custo a mais para quem é de fora: até ~0,9 × pressão (o dobro se a pessoa pratica grespect).
  function penalty(s, a, o) {
    if (!on(s) || !guarded(s, o)) return 0;
    const cv = covers(s, o); if (!cv || cv.group === a.group) return 0;
    const knows = typeof Social !== 'undefined' && Social.hasRule(s, 'grespect', a) ? 1 : .5;
    return .9 * s.cfg.pressure * knows * Math.min(1, cv.w);
  }
  // s.tot.landGuardRaid/Fire contam avaliações de alvo em que a proteção pesou (não ataques feitos).
  function raidPenalty(s, a, site) { const p = penalty(s, a, site); if (p > 0) { const t = T(s); t.landGuardRaid = (t.landGuardRaid || 0) + 1 } return p }
  // Fogo numa árvore ao lado de fundo/fogueira protegidos (até 150 px).
  function arsonPenalty(s, a, tree) {
    if (!on(s) || !tree) return 0;
    let best = 0;
    for (const f of s.world?.funds || []) if (f.built && dist(f, tree) < 150) best = Math.max(best, penalty(s, a, f));
    for (const h of s.hearths || []) if (h.lit && dist(h, tree) < 150) best = Math.max(best, penalty(s, a, h));
    if (best > 0) { const t = T(s); t.landGuardFire = (t.landGuardFire || 0) + 1 }
    return best;
  }
  return { guarded, covers, penalty, raidPenalty, arsonPenalty };
})();
