/* quinhao.js — Quinhões de uso na terra comum (R2-6 a, #531; Gudeman: a cota de uso do que dura).
   A terra de um grupo (ou aberta a todos, l.commons) é repartida em lotes de uso por casa, revistos a cada 12 min.
   • Quem conta: as casas (abrigos) dos de dentro, para terra de grupo; para terra aberta, as casas a até r+150 do centro.
     Cada casa pesa pelas bocas que tem (gente viva no abrigo).
   • Aperto: crowd = min(2, .5·bocas / lotes aráveis livres de bloqueio). Com terra de sobra o quinhão quase não pesa;
     não há portão: o peso cresce com o aperto. Com uma casa só, não há o que repartir.
   • Cota: lotes ∝ bocas, dados do mais perto para o mais longe de cada casa (a mais perto escolhe primeiro).
   • Espelho, recolher: a casa que não plantou nada no próprio quinhão desde a última revisão perde metade da cota,
     que volta para as outras. Quem planta mantém os lotes que já tinha, se ainda cabem na cota.
   • Uso: ao avaliar uma roça (agro.js), cada lote no quinhão de outra casa viva custa (.35 + .4·conformidade)·aperto;
     no da própria casa vale +.15·aperto (a colheita não será disputada). Média pelos lotes da roça. Ninguém é impedido.
   Contadores: s.tot.quinhaoRev, quinhaoLotes, quinhaoCasas, quinhaoProprio, quinhaoAlheio, quinhaoRecolhe.
   cfg.quinhao=0 desliga. */
// var, não const: agro.js pode avaliar roças antes deste arquivo rodar (typeof num const ainda não iniciado dá erro).
var Quinhao = (() => {
  'use strict';
  const { min, max, hypot, floor, round } = Math;
  const T = s => s.tot ??= {};
  const tally = (s, k, n = 1) => { const t = T(s); t[k] = (t[k] || 0) + n };
  const on = s => s.cfg.quinhao !== 0 && s.cfg.lands !== 0;
  const PER = 12;
  const conf = a => a.conformity ?? a.cul?.[2] ?? .5;
  const VIVAS = new WeakMap();
  const casaViva = (s, uid) => { let v = VIVAS.get(s); if (!v || v.at !== s.frame) { v = { at: s.frame, set: new Set() }; for (const b of s.agents) if (!b.dead && b.cave?.uid) v.set.add(b.cave.uid); VIVAS.set(s, v) } return v.set.has(uid) };

  function casas(s, l) {
    const H = new Map();
    for (const a of s.agents) {
      if (a.dead || !a.cave?.uid) continue;
      const de = l.group != null ? (a.group === l.group || a.adopt?.has(l.group)) : hypot(a.cave.x - l.x, a.cave.y - l.y) < l.r + 150;
      if (!de) continue;
      const h = H.get(a.cave.uid) || { uid: a.cave.uid, x: a.cave.x, y: a.cave.y, bocas: 0 };
      h.bocas++; H.set(a.cave.uid, h);
    }
    return [...H.values()];
  }

  function revisar(s, l) {
    const W = s.world, cells = [];
    for (const c of W.cells) {
      if (!c.arable || c.removed || hypot(c.x - l.x, c.y - l.y) >= l.r) continue;
      if (c.block?.some(o => !o.removed)) continue;
      cells.push(c);
    }
    const old = l.quinhao || null;
    // limpa o que esta terra tinha dado
    if (old) for (const c of W.cells) if (c.quinhao?.land === l.uid) c.quinhao = null;
    const H = casas(s, l);
    if (H.length < 2 || !cells.length) { l.quinhao = null; return }
    const bocas = H.reduce((v, h) => v + h.bocas, 0);
    const crowd = min(2, .5 * bocas / cells.length);
    // uso desde a última revisão: a casa plantou no próprio quinhão?
    const usou = new Set();
    if (old) for (const [cu, hu] of old.cells) { const c = W.cells[cu], p = c?.crop && s.all[c.crop.planter]; if (p && p.cave?.uid === hu) usou.add(hu) }
    for (const h of H) {
      h.cota = cells.length * h.bocas / bocas;
      if (old && old.casas.has(h.uid) && !usou.has(h.uid)) { h.cota *= .5; tally(s, 'quinhaoRecolhe') }
    }
    const sobra = cells.length - H.reduce((v, h) => v + h.cota, 0), ativos = H.filter(h => !(old && old.casas.has(h.uid) && !usou.has(h.uid)));
    const pesoAt = ativos.reduce((v, h) => v + h.bocas, 0);
    if (sobra > 0 && pesoAt > 0) for (const h of ativos) h.cota += sobra * h.bocas / pesoAt;
    for (const h of H) h.cota = round(h.cota);
    const dado = new Map(), conta = new Map(H.map(h => [h.uid, 0]));
    const idx = c => c.r * s.agro.cols + c.c, inCells = new Set(cells);
    // quem usou mantém os lotes que já tinha, até a cota
    if (old) for (const [cu, hu] of old.cells) {
      const h = H.find(x => x.uid === hu);
      if (!h || !usou.has(hu) || conta.get(hu) >= h.cota) continue;
      const c = W.cells[cu]; if (!c || !inCells.has(c)) continue;
      dado.set(cu, hu); conta.set(hu, conta.get(hu) + 1);
    }
    // o resto, do lote mais perto de cada casa para o mais longe
    const pares = [];
    for (const c of cells) for (const h of H) pares.push([hypot(c.x - h.x, c.y - h.y), c, h]);
    pares.sort((p, q) => p[0] - q[0]);
    for (const [, c, h] of pares) {
      const cu = idx(c);
      if (dado.has(cu) || conta.get(h.uid) >= h.cota) continue;
      dado.set(cu, h.uid); conta.set(h.uid, conta.get(h.uid) + 1);
    }
    for (const [cu, hu] of dado) W.cells[cu].quinhao = { land: l.uid, casa: hu, crowd };
    l.quinhao = { at: s.tick, crowd, casas: new Set(H.map(h => h.uid)), cells: dado };
    tally(s, 'quinhaoRev'); tally(s, 'quinhaoLotes', dado.size); tally(s, 'quinhaoCasas', H.length);
    T(s).quinhaoAperto = max(T(s).quinhaoAperto || 0, crowd);
  }

  // conta, a cada revisão, onde as roças vivas da terra estão: no quinhão de quem plantou ou no de outra casa
  function contar(s, l) {
    if (!l.quinhao) return;
    for (const [cu, hu] of l.quinhao.cells) {
      const c = s.world.cells[cu], p = c?.crop && s.all[c.crop.planter];
      if (!p || c.crop.sown < s.frame - PER * 120) continue;
      tally(s, p.cave?.uid === hu ? 'quinhaoProprio' : 'quinhaoAlheio');
    }
  }

  function minute(s) {
    if (!on(s) || s.tick % PER) return;
    for (const l of s.lands || []) {
      if (l.dead) { if (l.quinhao) { for (const c of s.world.cells) if (c.quinhao?.land === l.uid) c.quinhao = null; l.quinhao = null } continue }
      if (l.group == null && !l.commons) continue;
      contar(s, l); revisar(s, l);
    }
  }

  // ajuste no valor de uma roça (agro.js): média, pelos lotes, do custo de usar o quinhão alheio e do ganho de usar o próprio
  function plant(s, a, cells) {
    if (!on(s) || !cells?.length) return 0;
    let v = 0, n = 0;
    for (const c of cells) {
      const q = c.quinhao; if (!q) continue;
      n++;
      if (q.casa === a.cave?.uid) v += .15 * q.crowd;
      else if (casaViva(s, q.casa)) v -= (.35 + .4 * conf(a)) * q.crowd;
    }
    return n ? v / cells.length : 0;
  }

  const summary = s => { const t = s.tot || {}; return { rev: t.quinhaoRev || 0, proprio: t.quinhaoProprio || 0, alheio: t.quinhaoAlheio || 0, recolhe: t.quinhaoRecolhe || 0 } };
  return { minute, plant, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Quinhao', ordem: 112, mod: Quinhao });
