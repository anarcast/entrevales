/* flores.js — Floração sazonal e sinergia com o apiário (SPEC §15.1/§11.4, #130, parcial).
   Não há recurso "flor" separado: florescem os depósitos vivos de plantas que dão flor (ervas z, pimenteiras/aromáticas q, anileiras ta, urucuzeiros tu, açafroas tj,
   algodoal al, feijão y). A floração segue a estação (s.climate.season: primavera 1, verão .85, outono .35, inverno .1) e o estoque do depósito (stock/max).
   Colmeias (res 'i') rendem mais com flores perto (<170 px): mult = .6 + .8·min(1, floração_soma/4), ou seja .6 (sem flor) a 1.4 (muita flor em primavera/verão).
   Sem rng. s.tot.melFlorN/melFlorSoma mede a média do multiplicador aplicado. cfg.floresMel=0 desliga (mult 1). Não feito: usos de ornamento/rito (cul), tingimento de
   bandeira, cera para selos, flores por bioma além do que as plantas já têm. */
const Flores = (() => {
  'use strict';
  const RES = new Set(['z', 'q', 'ta', 'tu', 'tj', 'al', 'y', 'fl']);
  const SEASON = [1, .85, .35, .1];
  let cache = { frame: -1, list: [] };
  function blooms(s) {
    if (cache.frame === s.frame - s.frame % 120 && cache.s === s) return cache.list;
    const list = [];
    for (const o of s.objects.values()) if (o.res && RES.has(o.res) && o.living !== false && !o.removed && o.max > 0 && o.stock > 0) list.push(o);
    cache = { frame: s.frame - s.frame % 120, s, list };
    return list;
  }
  function bloom(s, d) {
    const season = SEASON[s.climate?.season ?? 0] ?? .5;
    let sum = 0;
    for (const o of blooms(s)) { const dx = o.x - d.x, dy = o.y - d.y; if (dx * dx + dy * dy < 170 * 170) sum += Math.min(1, o.stock / o.max) * season }
    return sum;
  }
  function melMult(s, d) {
    if (s.cfg.floresMel === 0 || !d || d.res !== 'i') return 1;
    const m = (.6 + .8 * Math.min(1, bloom(s, d) / 4)) * (d.apiary != null && s.cfg.apiario !== 0 ? 1.3 : 1), T = s.tot ??= {};
    T.melFlorN = (T.melFlorN || 0) + 1; T.melFlorSoma = (T.melFlorSoma || 0) + m;
    return m;
  }
  // Flores silvestres (res 'fl'): o estoque sobe e desce com a estação. Fora da primavera e do verão o teto cai (outono .35, inverno .1 do máximo + .15 de resto), então
  // quem colhe no inverno acha pouco. cfg.floresSazonal=0 desliga o teto. Os usos (remédio em health.js, colar em technic enfeitar, corante tingir 'rosa', mel) surgem pelas regras comuns.
  function minute(s) {
    if (s.cfg.floresSazonal === 0 || s.tick % 5) return;
    const k = .15 + .85 * (SEASON[s.climate?.season ?? 0] ?? .5);
    for (const o of s.world.deposits) if (o.res === 'fl' && o.stock > o.max * k) o.stock = o.max * k;
  }
  const summary = s => { const T = s.tot || {}; return { colheitas: T.melFlorN || 0, multMedio: T.melFlorN ? T.melFlorSoma / T.melFlorN : null } };
  return { melMult, bloom, minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Flores', ordem: 100, mod: Flores });