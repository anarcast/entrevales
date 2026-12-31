/* vigia.js — Vigilância de qualquer bem, com turnos que surgem do cansaço (RE-14A, Issue #398; SPEC_VIGILANCIA_FAUNA_CAPACIDADE.md, Eixo I,
   com SPEC_ADAPTACAO_REFORMA.md). Estende a tarefa 'guard' que já existe (economy.js); não cria outro sistema de guarda.
   O QUE SE VIGIA: a roça e o rebanho próprios, de parente ou do grupo, e o fundo comum de quem depende dele. Só bens que podem sofrer perda no
     motor (furto, javali, fera, saque). O valor é a perda esperada que o turno evita: valor do bem × risco percebido × atenção de quem vigia ×
     o que ainda está descoberto, menos trabalho, viagem e o que a pessoa deixaria de fazer no tempo do turno (a.vAvg).
   RISCO PERCEBIDO: perdas já sofridas, invasões ao bem, estranhos e bichos à vista, saques recentes, em chance por minuto. Um javali dentro da roça
     sem cerca destrói ~.4 lote/min (medido em 22/12: 12 javalis, 31 de 42 lotes em 6 min). Sem nenhum sinal o risco é quase zero.
   TURNO: dura o que a pessoa aguenta (1 a 2,5 min, por energia e fôlego). O cansaço de vigiar (a.vigilia, 0 a 1) sobe no posto e some fora dele; fome,
     cansaço ou sono encerram o turno. Posto coberto vale menos para os outros e volta a valer quando fica vago: é daí que sai o revezamento.
   ATENÇÃO (0 a 1): cai com a distância, o escuro (tocha ou fogueira ajudam) e o cansaço. Pesa na resistência a quem invade, na chance de o furto
     ser visto e na de espantar javali ou fera a até 155 px. Vigia longe, no escuro ou exausto falha.
   cfg.vigiaBens=0 devolve o comportamento anterior. Medidas: s.tot.vigiaTurnos, vigiaMin, vigiaEspantou, vigiaFalhou. */
const Vigia = (() => {
  'use strict';
  const { min, max, abs, exp, hypot, round } = Math;
  const FPM = 120, R = 155, CICLO = 1.7; // minutos entre duas decisões de um adulto (medido em 22/12: 41 decisões em 70 pessoas-minuto)
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const on = s => s.cfg.vigiaBens !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const near = (a, b, r) => abs(a.x - b.x) < r && abs(a.y - b.y) < r && hypot(a.x - b.x, a.y - b.y) < r;
  const ally = (a, b) => a === b || a.group >= 0 && a.group === b.group || Life.kin(a, b) || a.cave === b.cave;
  // Quem está de turno neste instante (a lista vale por um passo; begin/release mudam o conjunto só entre tarefas).
  function onDuty(s) {
    const c = s.vigiaCache;
    if (c && c.f === s.frame) return c.l;
    const l = s.agents.filter(g => !g.dead && g.task?.watch && g.task.phase === 'work');
    s.vigiaCache = { f: s.frame, l }; return l;
  }
  // Atenção de quem vigia sobre um ponto.
  function alert(s, g, at) {
    if (!on(s)) return 1;
    const d = hypot(g.x - at.x, g.y - at.y); if (d >= R) return 0;
    let luz = 1;
    if (Life.isNight(s)) luz = s.econ.toolTier(g, 'torch') || typeof Fogueiras !== 'undefined' && Fogueiras.lightAt?.(s, g, at) ? .75 : .35;
    return (1 - .7 * (d / R) ** 2) * luz * (1 - .6 * (g.vigilia || 0)) * (.5 + .5 * clamp((g.energy ?? 100) / 50));
  }
  // Chance de alguém de guarda no bem perceber o que se passa nele (sem guarda, 0).
  function seen(s, obj) {
    if (!on(s)) return obj.guards.size > 0;
    let miss = 1;
    for (const g of obj.guards) if (!g.dead) miss *= 1 - alert(s, g, obj);
    for (const g of onDuty(s)) if (!obj.guards.has(g) && cares(s, g, obj)) miss *= 1 - alert(s, g, obj);
    return miss < 1 && s.rng() < 1 - miss;
  }
  // O bem interessa a quem está de turno por perto? (a roça e o rebanho vizinhos, dele ou dos seus)
  function cares(s, g, obj) {
    const id = obj.kind === 'plot' ? obj.crop?.planter : obj.kind === 'animal' ? obj.tamer : null, o = id != null ? s.all[id] : null;
    return !!o && !o.dead && ally(g, o);
  }
  // Resistência extra de quem vigia o bem ao lado (social.js access). 'blocks' é a regra social de quem barra quem.
  function extra(s, a, obj, blocks) {
    if (!on(s) || obj.kind !== 'plot' && obj.kind !== 'animal') return 0;
    let v = 0;
    for (const g of onDuty(s)) if (g !== a && !obj.guards?.has(g) && near(g, obj, R) && cares(s, g, obj) && blocks(g)) v += .72 * g.strength * alert(s, g, obj);
    return v;
  }
  // Alguém de turno espanta o bicho que chegou ao bem?
  function repels(s, beast, obj) {
    if (!on(s)) return false;
    let miss = 1, who = null;
    for (const g of onDuty(s)) if (near(g, beast, R) && cares(s, g, obj)) { miss *= 1 - alert(s, g, beast); who ??= g; }
    if (!who) return false;
    if (s.rng() < miss) { tally(s, 'vigiaFalhou'); return false; }
    const k = Math.atan2(beast.y - who.y, beast.x - who.x), W = s.world;
    beast.tx = clamp(beast.x + Math.cos(k) * 160, 20, W.w - 20); beast.ty = clamp(beast.y + Math.sin(k) * 160, 40, W.h - 20); beast.prey = null;
    tally(s, 'vigiaEspantou'); return true;
  }
  const covered = (s, a, at) => { let miss = 1; for (const g of onDuty(s)) if (g !== a && near(g, at, R)) miss *= 1 - alert(s, g, at); return s.torreN && Torre.over(s, at) ? miss * .5 : miss; };
  // Duração do turno em minutos: o que a pessoa aguenta agora.
  const stamina = a => 1 + 1.5 * clamp(((a.energy ?? 100) - 45) / 50) * clamp((a.stamina ?? 100) / 100) * (1 - (a.vigilia || 0));
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.pregnant || (a.energy ?? 100) < 45 || (a.vigilia || 0) > .5 || !Life.canFight(a)) return;
    const W = s.world, V = ctx.V, Tmax = stamina(a);
    const strangers = at => { let n = 0; for (const b of s.agents) if (b !== a && !b.dead && b.adult && near(b, at, 200) && !ally(a, b)) n++; return n; };
    const beasts = (at, test, r = 120) => { let n = 0; for (const w of W.animals) if (!w.dead && w.wild && test(Nature.SPECIES[w.species] || {}) && near(w, at, r) && near(w, a, 380)) n++; return n; };
    const offer = (site, what, value, signs, paga = 0) => { // paga: quinhão de quem vigia o fundo (papelfundo.js)
      if ((value <= .05 || signs <= 0) && paga <= 0) return;
      // Perda esperada por minuto sem ninguém ali × atenção; o que passa do ciclo comum de uma tarefa custa o que a pessoa faria nele (a.vAvg). Fica a duração que mais vale.
      const save = value * (1 - exp(-signs)) * covered(s, a, site) * alert(s, Object.assign(Object.create(a), { x: site.x, y: site.y }), site), go = ctx.travel(site);
      let best = 0, T = 0;
      for (const x of Tmax > 1.2 ? [1, (1 + Tmax) / 2, Tmax] : [Tmax]) { const v = paga + save * x - ctx.work(.2 * x) - go - max(0, a.vAvg ?? .5) * max(0, x / CICLO - 1); if (v > best) { best = v; T = x; } }
      if (T) ctx.consider({ kind: 'guard', site, h: .2 * T, t: .2 * T, claim: what !== 'fundo', watch: round(T * FPM), what }, best);
    };
    // Roça: o quarteirão mais valioso (lotes a até 120 px) entre os da pessoa e dos seus; a cerca já segura o bicho, não o ladrão.
    const mine = [];
    for (const c of W.cells) if (c.crop && near(c, a, 360)) { const p = s.all[c.crop.planter]; if (p && !p.dead && ally(a, p)) mine.push([c, (p === a || p.cave === a.cave ? 1 : .35 + .3 * a.solidarity)]); }
    let best = null, bw = 0, open = false, br = 0, bl = 1;
    for (const [c] of mine) {
      let w = 0, u = 0, lots = 0, op = false, breach = 0;
      for (const [d, part] of mine) if (near(c, d, 120)) { u += part * (d.crop.yield || 2) * (.4 + .6 * clamp(d.crop.growth)); lots++; if ((d.fence || 0) < 1) op = true; breach += d.breached || 0; }
      w = ctx.gain(c.crop.good in V ? c.crop.good : 'g', u);
      if (w > bw) { bw = w; best = c; open = op; br = breach; bl = lots; }
    }
    if (best) offer(best, 'roça', bw, .02 * strangers(best) + .06 * min(3, br) + (open ? .04 * min(6, a.perdaLavoura || 0) + .4 * beasts(best, S => S.crops) / bl : 0));
    // Rebanho: bicho domesticado da pessoa ou dos seus.
    let herd = null, hv = 0;
    for (const n of W.animals) if (!n.dead && !n.wild && n.tamer != null && near(n, a, 360)) {
      const o = s.all[n.tamer]; if (!o || o.dead || !ally(a, o)) continue;
      const at = n.pen && n.pen.x != null ? n.pen : n; if (!at.guards) continue;
      hv += (o === a || o.cave === a.cave ? 1 : .35 + .3 * a.solidarity) * max(1, .6 * (n.meat || 2)); herd ??= at;
    }
    if (herd) offer(herd, 'rebanho', ctx.gain('m', hv), .02 * strangers(herd) + .06 * min(3, herd.breached || 0) + ((herd.fence || 0) < 1 ? .15 * min(3, beasts(herd, S => S.predator, 250)) : 0));
    // Fundo comum sem portão (com muro, o turno é de postos.js).
    const f = a.fund != null ? W.funds[a.fund] : null;
    if (f?.built && !(f.wall > 0) && near(f, a, 420)) {
      const n = max(1, s.agents.filter(b => !b.dead && b.fund === f.id).length);
      offer(f, 'fundo', ctx.gain('f', (typeof Relatos!=='undefined'&&Relatos.on(s)?Relatos.food(s,a,f):s.econ.foodOf(f.stock)) * (1 / n + .15 * a.solidarity)), .05 * min(5, s.pol?.recentRaids || 0) + .1 * min(3, f.attacks || 0) + .015 * strangers(f), typeof PapelFundo !== 'undefined' ? PapelFundo.motivo(s, a, f, ctx) : 0);
    }
  }
  // Começo do turno (economy.js choose): a tarefa dura o turno, não a fração de hora de trabalho.
  function start(s, o) { o.dur = o.watch; tally(s, 'vigiaTurnos'); }
  function minute(s) {
    if (!on(s)) return;
    for (const a of s.agents) {
      if (a.dead) continue;
      const t = a.task;
      if (t?.watch && t.phase === 'work') {
        tally(s, 'vigiaMin'); a.vigilia = min(1, (a.vigilia || 0) + .22);
        // Fome, exaustão ou sono: larga o posto, que fica vago para outro.
        if (a.energy < 32 || a.vigilia > .85 || (a.stamina ?? 100) < 12 || Life.isNight(s) && s.rng() < .5) { t.dur = min(t.dur, t.elapsed + 1); tally(s, 'vigiaLargou'); }
      } else if (a.vigilia) { a.vigilia *= t?.kind === 'sleep' ? .7 : .85; if (a.vigilia < .01) a.vigilia = 0; }
    }
  }
  function summary(s) { const t = s.tot || {}; return { deTurno: onDuty(s).length, turnos: t.vigiaTurnos || 0, minutos: t.vigiaMin || 0, espantou: t.vigiaEspantou || 0, falhou: t.vigiaFalhou || 0, largou: t.vigiaLargou || 0 }; }
  return { alert, seen, extra, repels, options, start, minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Vigia', ordem: 100, mod: Vigia });
