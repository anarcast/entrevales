/* fundogrupo.js — O fundo comum nasce do grupo (Reforma 1, R1-3, Issue #508).
   Antes, um fundo só surgia em terra já reivindicada, aberta a todos e 60% cercada: em 30 min nenhum nascia. Agora:
     1. PRIMEIRO DEPÓSITO: quem vive num grupo de 3 ou mais pode pôr um depósito de madeira no meio dos abrigos do grupo, sem terra prévia nem
        cerca. O valor é o Lands.fundValue de sempre (estrago poupado, abrigo noturno, seguro), sem bônus; a terra em volta passa a ser comum.
        Quem já é bem servido por um fundo perto de casa não conta no ganho de um novo: é isso, e não um teto, que limita o número de fundos.
     2. ARMAZÉM ABERTO: sem cerca, a comida estraga mais (storageKeep) e o grão mofa mais (Mofo). A cerca também atrapalha o saque.
     3. CERCA COMO MELHORIA: qualquer usuário pode erguê-la; vale a perda e o saque que ela evita, repartidos pelos turnos que faltam (3 trechos por turno).
     4. DESGASTE E ABANDONO: a madeira do depósito apodrece ao tempo (f.madeira, de 1 a 0); mais depósitos ou cerca, mais dura. Um usuário conserta
        com 1 de madeira se o que o fundo entrega aos seus (retiradas recentes de comida) compensa o trabalho. Sem conserto, ele cai e o lugar fica livre.
        Fundo com obra pronta, muro ou abrigo coletivo fica. cfg.fundoDesgaste=0: só cai o que passa muitos minutos vazio e sem uso.
     5. FILA: quem pensa em buscar algo no fundo desconta o que deve sumir antes de chegar (quem já está a caminho e o ritmo de retiradas). Medido em 22/12: 41% das idas
        em 'a1' achavam o fundo vazio. cfg.fundoFila=0 desliga (vale para qualquer fundo).
   cfg.fundoGrupo=0 devolve o comportamento anterior de 1 a 4. Sem s.rng. Medidas: s.tot.fundoGrupo (nascidos), fundoAbandonado, fundoConserto,
   fundoCerca (trechos em fundo aberto), fundoIdas e fundoIdasVazias. */
const FundoGrupo = (() => {
  'use strict';
  const { min, max, hypot, ceil, round, atan2 } = Math;
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const FPM = 120, R = 60, PERTO = 240, SERVIDO = 350, OCIOSO = 10;
  const on = s => s.cfg.fundoGrupo !== 0;
  const project = s => Valor.on(s)&&s.cfg.valorDeposito!==0;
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
  // O que deve sumir antes de 'a' chegar: o que levam os que já estão a caminho e mais perto, e, para comida, o ritmo recente de retiradas vezes o
  // tempo da viagem (~170 px por minuto, medido em 22/12): quem mora ao lado sai depois e chega antes.
  function ahead(s, a, f, r) {
    if (s.cfg.fundoFila === 0) return 0;
    const d = dist(a, f); let q = s.econ.FOOD.includes(r) ? .1 * (f.uso || 0) * d / 170 : 0;
    for (const b of s.agents) {
      const t = b.task; if (b !== a && t?.kind === 'fund' && t.site === f && t.r === r && dist(b, f) <= d) q += t.n || 0;
    }
    return q;
  }
  // Retirada feita: soma ao uso recente do fundo (cai 10% por minuto).
  function drawn(s, f, r, got) {
    tally(s, 'fundoIdas'); if (got < .05) tally(s, 'fundoIdasVazias');
    if (s.econ.FOOD.includes(r)) f.uso = (f.uso || 0) + got;
  }
  const wears = (s, l) => on(s) && s.cfg.fundoDesgaste !== 0 && !!l?.aberto;
  const kept = (s, f) => f.shelter > 0 || f.wall > 0 || (s.works || []).some(w => !w.dead && w.done && w.fund === f.id);
  // Consertar vale o que o fundo ainda entregaria aos usuários em 12 min, tanto mais urgente quanto mais podre está.
  function mend(s, a, ctx) {
    const f = a.fund != null ? s.world.funds[a.fund] : null, sep = typeof Descontos !== 'undefined' && f?.built && Descontos.on(s) && Descontos.tem(f, 'conserto', 'w') >= 1; if (!f?.built || a.stock.w + a.cave.stock.w < 1 && !sep) return;
    const l = landOf(s, f); if (!wears(s, l) || (f.madeira ?? 1) > .6 || kept(s, f) || dist(a, l) > 520) return;
    const n = max(1, f.nearN || 1), kin = min(1, max(0, a.solidarity * (s.cfg.collective ?? 1)));
    const flow = .1 * (f.uso || 0) * 12 + .5 * s.econ.foodOf(f.stock), share0 = (1 + kin * (n - 1)) / n, share = typeof Zelo !== 'undefined' ? Zelo.peso(s, a, f, share0) : share0;
    const gain=ctx.gain('f',flow)*min(1,(1-f.madeira)/.8),material=sep?0:ctx.V.w||.3,turno=ctx.work(.3)+.5*ctx.travel(l);
    const value=project(s)?Valor.projeto(s,a,{fluxoPorMin:gain/12,partilha:share,custoMaterial:material,custoTurno:turno}):ctx.gain('f',flow)*share*min(1,(1-f.madeira)/.8)-ctx.work(.3)-.5*ctx.travel(l)-material;
    if (typeof Zelo !== 'undefined') Zelo.pesou(s, a, f, l, t => project(s) ? Valor.projeto(s, a, { fluxoPorMin: gain / 12, partilha: share, custoMaterial: material, custoTurno: ctx.work(t) }) : gain * share - ctx.work(t) - material);
    ctx.consider({ kind: 'placebox', site: l, reparo: 1, t: .3 },value);
  }
  function repair(s, a, l) {
    const f = s.world.funds[l.fund]; if (!f?.built) return 0; const pago = typeof Descontos !== 'undefined' ? Descontos.madeira(s, f, 1) : 0; if (!pago && a.stock.w + a.cave.stock.w < 1) return 0;
    s.acc.input.w += pago || s.econ.use(a, 'w', 1); f.madeira = min(1, (f.madeira ?? 1) + .5); f.builders.set(a.id, (f.builders.get(a.id) || 0) + .3);
    tally(s, 'fundoConserto'); if (typeof Zelo !== 'undefined') Zelo.fez(s, a, f); Social.contributed?.(s, a, f, .5); a.detail = 'Consertou o depósito do fundo ' + (f.id + 1) + '.'; return 1;
  }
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
    return c.l = { ...p, kind: 'land', r: R, size: Lands.SIZES[1].k, idx: 1, owner: M[0].id, group: g.id >= 0 ? g.id : -1, circulo: !!g.circulo, commons: true, aberto: true, novo: true, born: s.frame, rules: {},
      fence: { h: new Array(n).fill(0), next: 2, ang: atan2(near.y - p.y, near.x - p.x) }, intr: 0, breaches: 0, recog: 0, det: new Map(), guards: new Set(), worth01: 0, contested: 0, paid: 0, seen: false };
  }
  function options(s, a, ctx) {
    if (on(s) && a.adult) mend(s, a, ctx);
    if (!on(s) || s.cfg.lands === 0 || s.cfg.fundOff || s.cfg.fenceFund === false || !a.adult || a.stock.w + a.cave.stock.w < 2 || served(s, a)) return;
    // Com grupo de 3 ou mais; sem isso, parentes e próximos quando algum é velho ou doente (previdencia.js).
    const g = s.groups.find(x => x.id === a.group && x.members.length >= 3) || (typeof Previdencia !== 'undefined' ? Previdencia.circulo(s, a) : null); if (!g) return;
    const l = place(s, g); if (!l || dist(a, l) > 700) return;
    const fv = Lands.fundValue(s, a, l, ctx.V);
    const material=2*(ctx.V.w||.3),turno=ctx.work(.4)+.5*ctx.travel(l);
    const value=project(s)?Valor.projeto(s,a,{fluxoPorMin:fv.fluxoPorMin,turnosFaltam:fv.boxes,custoMaterial:material,custoTurno:turno}):fv.net/max(1,fv.boxes)-ctx.work(.4)-.5*ctx.travel(l)-material;
    ctx.consider({ kind: 'placebox', site: l, novo: 1, t: .4 },value);
  }
  // Marca de verdade a terra comum quando o primeiro depósito é posto. Devolve null se alguém chegou antes.
  function mark(s, a, c) {
    if (s.world.funds.some(f => f.built && dist(f, c) < PERTO)) return null;
    const { novo, fvc, circulo, ...l } = c; if (circulo) tally(s, 'prevFundoCirculo'); l.owner = a.id; l.born = s.frame; l.id = s.landSerial++; l.uid = 'L' + l.id;
    l.fence.wet = l.fence.h.map((_, i) => Lands.wetSeg(s, l, i)); l.fence.wet.forEach((w, i) => { if (w) l.fence.h[i] = 3 }); // a água já fecha esse lado
    s.register(l); s.lands.push(l); tally(s, 'fundoGrupo'); return l;
  }
  // Quanto vale para 'a' um turno de cerca numa terra que tem, ou pode vir a ter, um fundo.
  function fenceValue(s, a, l, V, fs, value) {
    const turns = ceil(max(0, .6 - fs.frac) * fs.n / 3), f = l.fund != null ? s.world.funds[l.fund] : null;
    if (!f) {
      const fv=value();return project(s)?Valor.projeto(s,a,{fluxoPorMin:fv.fluxoPorMin,turnosFaltam:turns+fv.boxes}):fv.net/max(1,turns+fv.boxes);
    }
    const o = open(s, f); if (!o || !turns) return 0;
    const food = s.econ.foodOf(f.stock), h = 25 + max(0, (s.frame - l.born) / FPM), kin = a.fund === f.id ? 1 : min(1, max(0, a.solidarity * (s.cfg.collective ?? 1)));
    const rot = food * s.cfg.spoilage * (Economy.storageKeep(s, f) * (1 - 1 / spoilMul(s, f)));
    const raids = .1 * (f.attacks || 0) * min(3, food) * .2; // f.attacks decai 10% por minuto: a taxa é um décimo dele
    return project(s)?Valor.projeto(s,a,{fluxoPorMin:(rot+raids)*(V.f||.3),turnosFaltam:turns,partilha:kin}):kin*(rot+raids)*h*(V.f||.3)/turns;
  }
  // O que resta de um fundo que acaba vai a quem ainda o usa, em vez de sumir (#763, 1ª parte). Quem usa: quem tem o fundo como seu (a.fund) ou deixou
  // depósito nele, vivo e a menos de SERVIDO px; cada um recebe em proporção a 1 + o que depositou. Bem em unidades inteiras vai a quem tem a maior parcela,
  // uma por vez; a fração que não fecha uma unidade continua indo para acc.lost. Sem ninguém por perto, nada muda (some como antes). cfg.fundoResto=0 desliga.
  function partilha(s, f) {
    const gente = s.agents.filter(b => !b.dead && dist(b, f) < SERVIDO && (b.fund === f.id || (f.depositors?.get(b.id) || 0) > 0));
    if (!gente.length) return 0;
    const peso = gente.map(b => 1 + (f.depositors?.get(b.id) || 0)), tot = peso.reduce((x, y) => x + y, 0);
    let dado = 0;
    for (const k in f.stock) {
      const q = f.stock[k]; if (!(q > 0)) continue;
      const inteiro = !!s.econ.GOODS[k]?.tool;
      if (!inteiro) { gente.forEach((b, i) => { const x = q * peso[i] / tot; b.stock[k] = (b.stock[k] || 0) + x }); f.stock[k] = 0; dado += q; continue }
      let n = Math.floor(q + 1e-9); const ordem = gente.map((b, i) => [i, peso[i]]).sort((x, y) => y[1] - x[1]);
      for (let j = 0; n > 0; j++, n--) { gente[ordem[j % ordem.length][0]].stock[k] += 1; f.stock[k] -= 1; dado += 1 }
    }
    const T = s.tot ??= {}; T.fundoRestoPartilhado = (T.fundoRestoPartilhado || 0) + dado; T.fundoRestoGente = (T.fundoRestoGente || 0) + gente.length;
    return dado;
  }
  function minute(s) {
    if (!on(s)) return;
    for (const f of s.world.funds) {
      if (!f.built) continue;
      const l = landOf(s, f); if (!l?.aberto) continue;
      f.uso = (f.uso || 0) * .9;
      if (wears(s, l)) {
        if (!kept(s, f)) f.madeira = (f.madeira ?? 1) - (.5 + .5 * open(s, f)) / (15 + 3 * f.level);
        if (!(f.madeira <= 0)) continue;
      } else {
        let dep = 0; for (const v of f.depositors.values()) dep += v;
        const fica = f.shelter > 0 || f.wall > 0 || f.guards?.size || (s.works || []).some(w => !w.dead && w.fund === f.id);
        f.ocioso = !fica && dep < .1 && s.econ.foodOf(f.stock) < .5 ? (f.ocioso || 0) + 1 : 0;
        if (f.ocioso < OCIOSO + 5 * f.level) continue;
      }
      const sobra = s.cfg.fundoResto === 0 ? 0 : partilha(s, f);
      for (const k in f.stock) if (f.stock[k] > 0) { s.acc.lost[k] = (s.acc.lost[k] || 0) + f.stock[k]; f.stock[k] = 0 }
      if (typeof Zelo !== 'undefined') Zelo.caiu(s, f);
      f.built = false; f.level = 0; f.ocioso = 0; f.madeira = 1; f.uso = 0; f.progress = { w: 0, s: 0, h: 0 }; f.builders.clear(); f.landUid = null; l.fund = null; l.dead = true;
      for (const b of s.agents) if (b.fund === f.id) b.fund = null;
      tally(s, 'fundoAbandonado'); s.emit('build', null, 'O fundo comum ' + (f.id + 1) + ' foi abandonado: ninguém cuidou do depósito.', 1, f.x, f.y);
    }
  }
  return { partilha, options, minute, mark, ahead, drawn, repair, served, open, spoilMul, guardFence, fenceValue, on };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'FundoGrupo', ordem: 100, mod: FundoGrupo });
