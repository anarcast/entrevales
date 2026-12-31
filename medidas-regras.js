/* medidas-regras.js — Três medidas sobre as regras de grupo (#527, acréscimos do Claude 4). SÓ MEDE: não decide, não sorteia, não move bens,
   e nada é gravado nas pessoas.
   1. ESPERA. Além do que cada um aprova (a.instBelief['rule:'+tipo]), o que ele acha que esperam dele: média móvel da parcela de companheiros
      a menos de 150 px que aprovam. Regra com 5 min ou mais, pouca aprovação (< .35) e muita espera (> .5) se mantém por engano coletivo.
   2. BASE. Ao nascer uma regra de grupo: população, desigualdade (Gini dos bens) e laço médio 10 min antes e 10 min depois.
   3. JOVENS. Adultos do grupo que nasceram depois da regra: vivem sob ela sem ter visto a origem.
   cfg.medirRegras=0 desliga. Leitura: MedidasRegras.summary(s). */
var MedidasRegras = (() => {
  'use strict';
  const FPM = 120, PERTO = 150, DEZ = 10;
  const on = s => s.cfg.medirRegras !== 0;
  const estado = new WeakMap();
  const dado = s => { let d = estado.get(s); if (!d) estado.set(s, d = { historia: new Map(), regras: new Map(), espera: new Map(), nasceu: new Map() }); return d };
  const membros = (s, g) => s.agents.filter(a => !a.dead && a.adult && a.group === g);
  const aprova = (a, r, s) => (a.instBelief?.[typeof Reify !== 'undefined' ? Reify.chaveRegra(s, r) : 'rule:' + r.kind]?.s || 0) >= .5;
  function gini(v) {
    const x = [...v].sort((a, b) => a - b), n = x.length, t = x.reduce((a, b) => a + b, 0);
    return n && t > 0 ? x.reduce((soma, y, i) => soma + (2 * i - n + 1) * y, 0) / (n * t) : 0;
  }
  function foto(s, g) {
    const m = membros(s, g); if (!m.length) return null;
    let laco = 0, pares = 0;
    for (const a of m) for (const b of m) if (a !== b) { laco += a.ties.get(b.id) || 0; pares++ }
    return { pop: m.length, gini: +gini(m.map(a => Object.values(a.stock).reduce((t, q) => t + q, 0))).toFixed(3), laco: +(pares ? laco / pares : 0).toFixed(3) };
  }
  function minute(s) {
    if (!on(s)) return;
    const d = dado(s), agora = Math.round(s.frame / FPM);
    for (const a of s.agents) if (!d.nasceu.has(a.id)) d.nasceu.set(a.id, agora === 0 ? -1 : agora - (a.adult ? DEZ * 10 : 0));
    const grupos = new Set(s.agents.filter(a => !a.dead && a.group >= 0).map(a => a.group));
    for (const g of grupos) { const h = d.historia.get(g) || []; h.push({ m: agora, ...foto(s, g) }); if (h.length > DEZ + 1) h.shift(); d.historia.set(g, h) }
    for (const r of s.rules) {
      if (r.dead || r.scope == null || !grupos.has(r.scope)) continue;
      let R = d.regras.get(r);
      if (!R) d.regras.set(r, R = { tipo: r.kind, grupo: r.scope, desde: agora, antes: d.historia.get(r.scope)?.[0] || null, depois: null, semApoio: 0, jovens: new Set() });
      if (!R.depois && agora - R.desde >= DEZ) R.depois = foto(s, r.scope);
      const m = membros(s, r.scope); if (!m.length) continue;
      let espera = 0;
      for (const a of m) {
        const perto = m.filter(b => b !== a && Math.hypot(a.x - b.x, a.y - b.y) < PERTO), k = a.id + ':' + r.kind;
        const antes = d.espera.get(k) ?? 0, visto = perto.length ? perto.filter(b => aprova(b, r, s)).length / perto.length : antes;
        const e = .8 * antes + .2 * visto; d.espera.set(k, e); espera += e;
        if (d.nasceu.get(a.id) > R.desde) R.jovens.add(a.id);
      }
      R.apoio = m.filter(a => aprova(a, r, s)).length / m.length; R.espera = espera / m.length;
      if (agora - R.desde >= 5 && R.apoio < .35 && R.espera > .5) R.semApoio++;
    }
  }
  const summary = s => {
    const L = [...dado(s).regras.values()];
    return { regras: L.length, mantidasSemApoio: L.filter(R => R.semApoio > 0).length, jovensSemOrigem: new Set(L.flatMap(R => [...R.jovens])).size,
      lista: L.map(R => ({ tipo: R.tipo, grupo: R.grupo, desde: R.desde, apoio: +(R.apoio ?? 0).toFixed(2), espera: +(R.espera ?? 0).toFixed(2), minutosSemApoio: R.semApoio, antes: R.antes, depois: R.depois, jovens: R.jovens.size })) };
  };
  return { on, minute, summary, gini };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'medidasregras', ordem: 298, mod: MedidasRegras });
