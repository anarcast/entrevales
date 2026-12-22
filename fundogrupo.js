/* fundogrupo.js — O fundo comum nasce do grupo (Reforma 1, R1-3, Issue #508).
   Antes, um fundo só surgia em terra já reivindicada, aberta a todos e 60% cercada: em 30 min nenhum nascia. Agora:
     1. PRIMEIRO DEPÓSITO: quem vive num grupo de 3 ou mais pode pôr um depósito de madeira no meio dos abrigos do grupo, sem terra prévia nem
        cerca. O valor é o Lands.fundValue de sempre (estrago poupado, abrigo noturno, seguro), sem bônus; a terra em volta passa a ser comum.
        Quem já é bem servido por um fundo perto de casa não conta no ganho de um novo: é isso, e não um teto, que limita o número de fundos.
     2. ARMAZÉM ABERTO: sem cerca, a comida estraga mais (storageKeep) e o grão mofa mais (Mofo). A cerca também atrapalha o saque.
     3. CERCA COMO MELHORIA: qualquer usuário pode erguê-la; vale a perda e o saque que ela evita, repartidos pelos turnos que faltam (3 trechos por turno).
     4. ABANDONO: depósito vazio e sem uso apodrece; quanto mais madeira tem, mais dura. O lugar fica livre.
   cfg.fundoGrupo=0 devolve o comportamento anterior. Sem s.rng. Medidas: s.tot.fundoGrupo (nascidos), fundoAbandonado, fundoCerca (trechos em fundo aberto). */
const FundoGrupo = (() => {
  'use strict';
  const { min, max, hypot, ceil, round, atan2 } = Math;
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const FPM = 120, R = 60, PERTO = 240, SERVIDO = 350, OCIOSO = 10;
  const on = s => s.cfg.fundoGrupo !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const landOf = (s, f) => f?.landUid ? s.objects.get(f.landUid) : null;
  // Já tem um fundo perto de casa: outro depósito não lhe traz abrigo, seguro nem conservação novos.
  function served(s, b) { const f = b.fund != null ? s.world.funds[b.fund] : null; return !!f?.built && dist(b.cave, f) < SERVIDO }
  // Falta de cerca, de 1 (nenhuma) a 0 (60% dos trechos, o que antes se exigia). Só para fundo nascido do grupo.
  function open(s, f) {
    if (!on(s) || !f || f.kind !== 'fund') return 0;
    const l = f.novo || landOf(s, f); if (!l?.aberto) return 0;
    return 1 - min(1, Lands.fenceStat(l).frac / .6);
  }
  // Resistência que a cerca opõe a quem vem saquear: a mesma escala dos muros de obra (.35 por altura).
  function guardFence(s, f) {
    if (!on(s) || f.kind !== 'fund') return 0;
    const l = landOf(s, f); if (!l || l.dead) return 0;
    const fs = Lands.fenceStat(l); return .35 * fs.mean * fs.frac;
  }
  const spoilMul = (s, f) => 1 + .5 * open(s, f);
  // Lugar do depósito: o centro dos abrigos do grupo; se ali não dá, ao lado do abrigo mais central. Vale por um minuto.
  function place(s, g) {
    const m = Math.floor(s.frame / FPM), C = s.fundoGrupo ??= {}; let c = C[g.id]; if (c?.m === m) return c.l;
    c = C[g.id] = { m, l: null };
    const M = g.members.map(i => s.all[i]).filter(b => b && !b.dead && b.adult && b.cave); if (M.length < 3) return null;
    const mid = { x: M.reduce((v, b) => v + b.cave.x, 0) / M.length, y: M.reduce((v, b) => v + b.cave.y, 0) / M.length };
    const near = M.reduce((p, b) => dist(b.cave, mid) < dist(p.cave, mid) ? b : p).cave, W = s.world;
    const p = [mid, { x: near.x + 30, y: near.y + 20 }, { x: near.x - 30, y: near.y + 20 }].map(q => ({ x: round(q.x), y: round(q.y) }))
      .find(q => W.dry(q.x, q.y) && W.bank(q.x, q.y) >= 4 && !W.funds.some(f => f.built && dist(f, q) < PERTO) && !(typeof Sacra !== 'undefined' && Sacra.blocked(s, q.x, q.y, R)));
    if (!p) return null;
    const n = Lands.nseg(R);
    return c.l = { ...p, kind: 'land', r: R, size: Lands.SIZES[1].k, idx: 1, owner: M[0].id, group: g.id, commons: true, aberto: true, novo: true, born: s.frame, rules: {},
      fence: { h: new Array(n).fill(0), next: 2, ang: atan2(near.y - p.y, near.x - p.x) }, intr: 0, breaches: 0, recog: 0, det: new Map(), guards: new Set(), worth01: 0, contested: 0, paid: 0, seen: false };
  }
  function options(s, a, ctx) {
    if (!on(s) || s.cfg.lands === 0 || s.cfg.fundOff || s.cfg.fenceFund === false || !a.adult || a.group < 0 || a.stock.w + a.cave.stock.w < 2 || served(s, a)) return;
    const g = s.groups.find(x => x.id === a.group); if (!g || g.members.length < 3) return;
    const l = place(s, g); if (!l || dist(a, l) > 700) return;
    const fv = Lands.fundValue(s, a, l, ctx.V);
    ctx.consider({ kind: 'placebox', site: l, novo: 1, t: .4 }, fv.net / max(1, fv.boxes) - ctx.work(.4) - .5 * ctx.travel(l) - 2 * (ctx.V.w || .3));
  }
  // Marca de verdade a terra comum quando o primeiro depósito é posto. Devolve null se alguém chegou antes.
  function mark(s, a, c) {
    if (s.world.funds.some(f => f.built && dist(f, c) < PERTO)) return null;
    const { novo, fvc, ...l } = c; l.owner = a.id; l.born = s.frame; l.id = s.landSerial++; l.uid = 'L' + l.id;
    l.fence.wet = l.fence.h.map((_, i) => Lands.wetSeg(s, l, i)); l.fence.wet.forEach((w, i) => { if (w) l.fence.h[i] = 3 }); // a água já fecha esse lado
    s.register(l); s.lands.push(l); tally(s, 'fundoGrupo'); return l;
  }
  // Quanto vale para 'a' um turno de cerca numa terra que tem, ou pode vir a ter, um fundo.
  function fenceValue(s, a, l, V, fs, value) {
    const turns = ceil(max(0, .6 - fs.frac) * fs.n / 3), f = l.fund != null ? s.world.funds[l.fund] : null;
    if (!f) { const fv = value(); return fv.net / max(1, turns + fv.boxes) }
    const o = open(s, f); if (!o || !turns) return 0;
    const food = s.econ.foodOf(f.stock), h = 25 + max(0, (s.frame - l.born) / FPM), kin = a.fund === f.id ? 1 : min(1, max(0, a.solidarity * (s.cfg.collective ?? 1)));
    const rot = food * s.cfg.spoilage * (Economy.storageKeep(s, f) * (1 - 1 / spoilMul(s, f)));
    const raids = .1 * (f.attacks || 0) * min(3, food) * .2; // f.attacks decai 10% por minuto: a taxa é um décimo dele
    return kin * (rot + raids) * h * (V.f || .3) / turns;
  }
  // Depósito vazio e sem uso apodrece. Fundo com obra, muro ou abrigo coletivo fica.
  function minute(s) {
    if (!on(s)) return;
    for (const f of s.world.funds) {
      if (!f.built) continue;
      const l = landOf(s, f); if (!l?.aberto) continue;
      let dep = 0; for (const v of f.depositors.values()) dep += v;
      const kept = f.shelter > 0 || f.wall > 0 || f.guards?.size || (s.works || []).some(w => !w.dead && w.fund === f.id);
      f.ocioso = !kept && dep < .1 && s.econ.foodOf(f.stock) < .5 ? (f.ocioso || 0) + 1 : 0;
      if (f.ocioso < OCIOSO + 5 * f.level) continue;
      for (const k in f.stock) if (f.stock[k] > 0) { s.acc.lost[k] = (s.acc.lost[k] || 0) + f.stock[k]; f.stock[k] = 0 }
      f.built = false; f.level = 0; f.ocioso = 0; f.progress = { w: 0, s: 0, h: 0 }; f.builders.clear(); f.landUid = null; l.fund = null; l.dead = true;
      for (const b of s.agents) if (b.fund === f.id) b.fund = null;
      tally(s, 'fundoAbandonado'); s.emit('build', null, 'O fundo comum ' + (f.id + 1) + ' foi abandonado: ninguém guardava nada nele.', 1, f.x, f.y);
    }
  }
  return { options, minute, mark, served, open, spoilMul, guardFence, fenceValue, on };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'FundoGrupo', ordem: 100, mod: FundoGrupo });
