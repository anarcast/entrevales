/* Vizinhança e zona lida do uso (R2-12, Issue #537; Myrdal, causação acumulativa: onde já há mais, chega mais).
   Até aqui a casa nova (mudança, polity.js migrateSpot) ia para o primeiro chão livre sorteado em volta do povoado de destino.
   1. Onde morar: com cfg.vizinhanca ligado, quem se muda sorteia até 10 lugares livres (mesmas regras de antes) e fica com o
      que mais vale para si: fogueira acesa e usada a até 150 px, poço pronto a até 150, praça pronta a até 200, casa de comércio
      a até 250, parentes e laços fortes a até 200 px (até 3 de cada), menos a lotação (mais de 2 abrigos a menos de 100 px) e a
      beira úmida do rio (mofo e cheia; margem a menos de 50 px). Os pesos são uma ordem de preferência, não um valor somado a
      outras tarefas: a decisão de se mudar continua em polity.js.
   2. Índice de aglomeração (Clark e Evans): distância média de cada abrigo habitado ao vizinho mais próximo, dividida pela
      esperada se os mesmos abrigos estivessem espalhados ao acaso no mapa. R < 1 = juntos; R > 1 = espaçados. Medido a cada
      5 min em s.vizinhanca e s.tot.vizR (último valor).
   3. Zona lida do uso (cfg.zonaLida): três ou mais usos iguais juntos (abrigos habitados a menos de 120 px uns dos outros =
      moradia; templo ou praça prontos = ritual; casa de comércio = comércio; oficina coletiva = oficina) fora de qualquer zona
      do mesmo tipo viram uma zona de planejamento.js sem autor (by: null). A partir daí ela vale como as outras: quem decide
      segue ou não, a adesão é medida e a zona que ninguém segue cai. Virar regra votada fica para quando a gramática de regras
      tiver o verbo de permissão (R2-3).
   Nada material muda de mão. cfg.vizinhanca=0 volta ao sorteio antigo; cfg.zonaLida=0 desliga só as zonas lidas.
   Medidas: s.tot.vizMudancas, vizEscolha (soma do valor do lugar escolhido), vizR, zonaLidaN, zonaLida_<uso>. */
const Vizinhanca = (() => {
  'use strict';
  const { min, max, abs, hypot, sqrt } = Math, FPM = 120;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.vizinhanca !== 0;
  const homes = s => {
    const out = new Set();
    for (const a of s.agents) if (!a.dead && a.cave && !a.cave.abandoned) out.add(a.cave);
    return [...out];
  };
  function score(s, a, p) {
    const W = s.world;
    let v = 0;
    for (const h of s.hearths || []) {
      if (h.dead || !h.lit || abs(h.x - p.x) > 150 || dist(h, p) > 150) continue;
      let n = 0; for (const t of h.users?.values() || []) if (s.frame - t < 30 * FPM) n++;
      v = max(v, .5 * min(3, n) / 3); // a melhor fogueira, não a soma
    }
    let well = 0, plaza = 0, trade = 0;
    for (const w of s.works) {
      if (!w.done || w.dead) continue;
      const d = dist(w, p);
      if (w.type === 'poco' && d < 150) well = .4;
      else if (w.type === 'praca' && d < 200) plaza = .5;
      else if (w.type === 'casacomercio' && d < 250) trade = .4;
    }
    v += well + plaza + trade;
    let kin = 0, close = 0, crowd = 0;
    const seen = new Set();
    for (const b of s.agents) {
      if (b === a || b.dead || !b.cave || b.cave === a.cave || seen.has(b.id)) continue;
      const d = dist(b.cave, p); if (d > 200) continue;
      seen.add(b.id);
      if (typeof Life !== 'undefined' && Life.kin?.(a, b)) kin++;
      else if ((a.ties?.get(b.id) || 0) > .5) close++;
    }
    v += .3 * min(3, kin) + .15 * min(3, close);
    for (const c of homes(s)) if (c !== a.cave && abs(c.x - p.x) < 100 && dist(c, p) < 100) crowd++;
    v -= .25 * max(0, crowd - 2);
    if (W.bank && W.bank(p.x, p.y) < 50) v -= .2;
    return v;
  }
  // Chamado por polity.js migrateSpot: candidatos = lugares livres sorteados pela regra antiga; devolve o melhor para a.
  function pick(s, a, cands) {
    let best = null, bv = -1e9;
    for (const p of cands) { const v = score(s, a, p); if (v > bv) { bv = v; best = p } }
    if (best) { tally(s, 'vizMudancas'); tally(s, 'vizEscolha', bv) }
    return best;
  }
  function index(s) {
    const H = homes(s), n = H.length; if (n < 3) return null;
    let sum = 0;
    for (const c of H) { let m = 1e9; for (const d of H) if (d !== c) { const x = dist(c, d); if (x < m) m = x } sum += m }
    const W = s.world, area = (W.w || 1) * (W.h || 1);
    return { R: (sum / n) / (.5 / sqrt(n / area)), n };
  }
  const USEOF = { praca: 'ritual', templo: 'ritual', casacomercio: 'comércio', ferrariaColetiva: 'oficina' };
  function readZones(s) {
    if (s.cfg.zonaLida === 0 || typeof Planning === 'undefined' || s.cfg.planning === 0) return;
    const p = Planning.P(s), zones = p.zones;
    const groups = { moradia: homes(s).map(c => ({ x: c.x, y: c.y })), ritual: [], 'comércio': [], oficina: [] };
    for (const w of s.works) { const u = USEOF[w.type]; if (u && w.done && !w.dead) groups[u].push({ x: w.x, y: w.y }) }
    for (const T of s.temples || []) groups.ritual.push({ x: T.x, y: T.y });
    for (const use in groups) {
      const pts = groups[use]; if (pts.length < 3) continue;
      const R0 = Planning.USES[use], capU = 2 + Math.floor(s.agents.length / 14);
      for (const c of pts) {
        const near = pts.filter(q => abs(q.x - c.x) < 120 && dist(q, c) < 120); if (near.length < 3) continue;
        const x = near.reduce((v, q) => v + q.x, 0) / near.length, y = near.reduce((v, q) => v + q.y, 0) / near.length;
        if (zones.filter(z => !z.dead && z.lida && z.use === use).length >= capU) break;
        if (zones.some(z => !z.dead && z.use === use && hypot(z.x - x, z.y - y) < z.r * 1.1)) continue;
        const z = { id: p.serial++, uid: 'Z' + p.serial, kind: 'zone', x: Math.round(x), y: Math.round(y), use, r: R0, by: null, group: null,
          planner: false, q: .5, born: s.frame, seed: { rs: 1, score: .5, n: 0 }, inN: 0, outN: 0, adh: .5, lida: true };
        s.register(z); zones.push(z);
        tally(s, 'zonaLidaN'); tally(s, 'zonaLida_' + use);
        s.emit('build', null, 'O uso juntou ' + near.length + ' ' + (use === 'moradia' ? 'moradas' : 'lugares de ' + use) + ' num só canto: passou a ser visto como zona de ' + use + '.', 0, z.x, z.y);
      }
    }
  }
  function minute(s, m) {
    if (!on(s)) return;
    const k = Math.round(s.frame / FPM);
    if (k % 5 !== 0) return;
    const r = index(s); if (r) { s.vizinhanca = r; (s.tot ??= {}).vizR = +r.R.toFixed(4) }
    readZones(s);
  }
  function summary(s) { const t = s.tot || {}; return { mudancas: t.vizMudancas || 0, R: t.vizR ?? null, zonasLidas: t.zonaLidaN || 0 } }
  return { pick, score, index, minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Vizinhanca', ordem: 268, mod: Vizinhanca });
