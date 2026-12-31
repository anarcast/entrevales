/* fogo.js — Níveis de fogo e barreiras (aceiros) (SPEC §26, Issue #63).
   O fogo de árvores já existia (life.js: ignite/fires, com secura por região em s.dryAt). Aqui:
   1. Nível 0–4 de cada foco (0 = apagado; 1 brasa; 2 chama; 3 alastrando; 4 incêndio), pela secura do lugar,
      pelo combustível que resta na árvore e por quantos focos há em volta. Fogo.level(s,t).
   2. Propagação: a chance de passar a uma árvore vizinha (já calculada em life.js) é multiplicada por:
      - intensidade: nível 1 ×0,8, nível 2 ×1, nível 3 ×1,3, nível 4 ×1,6;
      - barreira na célula de destino: água, vala ou canal (agua.js) e chão pavimentado (estrada nível 2) param o fogo;
        só um incêndio nível 4 salta, com ×0,25;
      - mato rasteiro: célula com o mato limpo (veg baixo diante do máximo) propaga menos, até ×0,4. Limpar mato,
        pavimentar e cavar vala já são ações do mundo; aqui só passam a valer como aceiro.
   As fagulhas de fogueira de madeira (e a fogueira de pedra sem fagulha) já existem em fogueiras.js (#71, Claude 2); não se repetem aqui.
   Não há vento no modelo; a umidade entra pela secura (s.dryAt). Fica pendente o vento como campo do clima.
   cfg.fireLevels=0 desliga (multiplicador 1: trajetória idêntica à antiga). */
const Fogo = (() => {
  'use strict';
  const on = s => (s.cfg.fireLevels ?? 1) > 0;
  const T = s => s.tot ??= {};
  const MUL = [0, .8, 1, 1.3, 1.6];
  const near = (a, b, R) => Math.abs(a.x - b.x) < R && Math.abs(a.y - b.y) < R && Math.hypot(a.x - b.x, a.y - b.y) < R;
  function level(s, t) {
    if (!t || !(t.burning > 0)) return 0;
    if (t._lvF === s.frame) return t._lv;
    const dry = typeof s.dryAt === 'function' ? s.dryAt(t) : 1;
    const fuel = t.max > 0 ? Math.min(1, (t.stock || 0) / t.max) : .5;
    let n = 0; for (const u of s.fires) if (u !== t && near(u, t, 70)) n++;
    const I = dry * (.5 + fuel) * (1 + .15 * Math.min(6, n));
    const L = I < .6 ? 1 : I < 1.1 ? 2 : I < 1.7 ? 3 : 4;
    t._lvF = s.frame; t._lv = L;
    return L;
  }
  function blocked(s, c) {
    const W = s.world;
    return !!(c.water || c.ditch || c.canal || c.aceiro || W.road?.[W.cellOf(c.x, c.y)] >= 2);
  }
  // Multiplicador da chance de o foco t passar à árvore u (1 quando desligado).
  function spreadMul(s, t, u) {
    if (!on(s)) return 1;
    const L = level(s, t), c = s.world.cellAt(u.x, u.y);
    let m = MUL[L] || 1;
    if (c && blocked(s, c)) { if (L < 4) { T(s).fireBlocked = (T(s).fireBlocked || 0) + 1; return 0 } m *= .25 }
    if (c && c.vegMax > 0) m *= .4 + .6 * Math.min(1, (c.veg || 0) / c.vegMax);
    if (typeof Mata !== 'undefined') m *= Mata.fogo(s, c); // moita fechada leva o fogo mais longe (MV-10)
    return m;
  }
  function summary(s) { const t = T(s); return { focos: s.fires?.length || 0, niveis: (s.fires || []).reduce((o, f) => (o[level(s, f)]++, o), [0, 0, 0, 0, 0]), barrados: t.fireBlocked || 0 } }
  return { level, spreadMul, summary, blocked };
})();
