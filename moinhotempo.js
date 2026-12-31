/* moinhotempo.js — O moinho no tempo: vazão, cheia, desgaste e moleiro (SPEC Moinho, Parte 3; MO-3, Issue #402).
   VAZÃO     a chuva da região move a roda: pouca água, moagem lenta; abaixo de .25 a roda para. Evento de seca corta mais da metade da força.
   CHEIA     enquanto o rio está cheio (climate.flood), a roda pode quebrar a cada minuto; mais se a madeira está velha, menos com moleiro no posto.
   DESGASTE  a pedra perde o corte com o que mói (w.corte) e precisa ser picada, gastando .1 de pedra; a madeira apodrece (w.madeira), e abaixo de .1 quebra.
             O conserto gasta .8 de madeira. O material sai do estoque de quem conserta e vai para acc.input.
   MOLEIRO   quem assume o posto por 3 min mantém a roda acertada (sem ele, −20% de força) e fica com 3% da farinha dos outros.
   FILA      quem chega com gente moendo espera, e a espera entra na conta de moer ali ou em casa.
   Ninguém é nomeado: cada tarefa é aceita por quem ganha mais com ela do que com o resto. Só o moinho d'água existe; animal e vento são da MO-2 (#401).
   cfg.moinhoTempo=0 devolve o moinho que sempre gira e não se gasta. Medidas: s.tot.moinhoQuebra, moinhoReparo, moinhoPicada, moinhoTurno, moinhoParado. */
const MoinhoTempo = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, SHIFT = 3, STOP = .25, CUT = .03, WOOD = .8, STONE = .1;
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const KINDS = new Set(['repararmoinho', 'picarmo', 'moleiro']);
  const on = s => s.cfg.moinhoTempo !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const mill = w => w && w.type === 'moinho' && w.done && !w.dead;
  const own = (a, k) => CavernaUso.available(a,k);
  function setup(w) { w.corte ??= 1; w.madeira ??= 1; w.giro ??= 0; w.giroA ??= 0; return w; }
  function flow(s, w) {
    if (!s.climate) return 1;
    const r = Climate.regionAt(s, w.x, w.y); return clamp((.35 + .9 * r.rain) * (r.event === 'seca' ? .45 : 1) * (w.aguaF ?? 1), 0, 1.15);
  }
  const tended = (s, w) => w.moleiroAte > s.frame && s.all[w.moleiro] && !s.all[w.moleiro].dead;
  const runs = (s, w) => !on(s) || !w.quebrado && flow(s, w) >= STOP;
  // Força em relação ao moinho ideal (1): água, corte da pedra e acerto da roda.
  const power = (s, w) => { setup(w); return flow(s, w) * (.5 + .5 * w.corte) * (tended(s, w) ? 1 : .8); };
  function time(s, w, a) {
    if (!on(s)) return .45;
    let q = 0; for (const b of s.agents) if (b !== a && !b.dead && b.task?.mill?.w === w) q++;
    return .45 / max(.2, power(s, w)) * (1 + .5 * q);
  }
  const yields = (s, w) => on(s) ? 1 + .25 * setup(w).corte : 1.25;
  const cut = (s, w, a) => on(s) && tended(s, w) && w.moleiro !== a.id ? CUT + (typeof PesoMoinho !== 'undefined' ? PesoMoinho.conta(s, w, a) : 0) : 0; // o que o freguês espera deixar ali
  function used(s, w, a, out, n) {
    if (!on(s)) return;
    setup(w); w.corte = max(0, w.corte - .02 * n); w.giroA += n;
    if(typeof ContaHoras!=='undefined')ContaHoras.capitalUse(s,a,w,'obra',w.type);
    const c = tended(s, w) && w.moleiro !== a.id ? CUT + (typeof PesoMoinho !== 'undefined' ? PesoMoinho.pesa(s, w, a) : 0) : 0; if (c) tally(s, 'moinhoMoleiroGanho', s.econ.give(a, s.all[w.moleiro], out, n * c));
  }
  function breakDown(s, w, why) { w.quebrado = why; tally(s, 'moinhoQuebra'); tally(s, 'moinhoQuebra_' + why); s.emit('destroy', null, why === 'cheia' ? 'A cheia quebrou a roda do moinho.' : 'A madeira do moinho apodreceu e a roda parou.', 1, w.x, w.y); }
  function minute(s) {
    if (!on(s)) return;
    for (const w of s.works) {
      if (!mill(w)) continue;
      setup(w); w.vazao = flow(s, w);
      if (!runs(s, w)) tally(s, 'moinhoParado'); else w.giro = .9 * w.giro + .1 * w.giroA;
      w.giroA = 0;
      if (w.quebrado) continue;
      const antesConta=w.madeira; w.madeira = max(0, w.madeira - .002 * (1 + (s.climate ? Climate.regionAt(s, w.x, w.y).rain : .5)));
      if(typeof ContaHoras!=='undefined')ContaHoras.capitalWear(s,w,antesConta-w.madeira);
      if (w.madeira < .1) breakDown(s, w, 'podre');
      else if (s.climate?.flood && s.rng() < .05 * (tended(s, w) ? .35 : 1) * (1.4 - w.madeira)) breakDown(s, w, 'cheia');
    }
  }
  // O que o moinho andando vale para esta pessoa: o que poupa no grão que ela tem, mais a parte dela na taxa.
  function stake(s, a, w, ctx) {
    let mine = 0, out = null;
    for (const id of a.tech || []) {
      const r = s.tech.byId.get(id); if (r?.op !== 'moer') continue;
      const n = min(4, ...r.ins.map((k, i) => r.keep.includes(i) ? 4 : own(a, k) / r.amt[i]));
      const v = n * max(0, ctx.gain(r.out, .25 * r.y) + ctx.work(r.t) - ctx.work(.45 * r.t)); out ??= r.out; if (v > mine) { mine = v; out = r.out; }
    }
    const list = typeof Moinho !== 'undefined' ? Moinho.owners(s, w) : [], me = list.find(x => x.a === a);
    const fee = me && out ? ctx.gain(out, w.giro * 10 * .08 * me.peso / max(1e-9, list.reduce((v, x) => v + x.peso, 0))) : 0;
    return { v: mine + fee, out };
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || (a.energy ?? 100) < 35) return;
    for (const w of s.works) {
      if (!mill(w) || hypot(w.x - a.x, w.y - a.y) > 400) continue;
      setup(w); const { v, out } = stake(s, a, w, ctx); if (!(v > 0)) continue;
      const go = ctx.travel(w);
      if ((w.quebrado || w.madeira < .35) && own(a, 'w') >= WOOD) ctx.consider({ kind: 'repararmoinho', site: w, t: 1.2 }, v * (w.quebrado ? 1 : 1 - w.madeira) - ctx.work(1.2) - go - WOOD * (ctx.V.w || 0) * .6 + (typeof NormasDono !== 'undefined' ? NormasDono.zelo(s, a, w) : 0));
      if (w.quebrado) continue;
      if (w.corte < .5 && own(a, 's') >= STONE) ctx.consider({ kind: 'picarmo', site: w, t: .6 }, v * .7 * (1 - w.corte) - ctx.work(.6) - go - STONE * (ctx.V.s || 0) * .6);
      if (!tended(s, w) && !(typeof PesoMoinho !== 'undefined' && PesoMoinho.barrado(s, w, a)) && runs(s, w) && w.giro > 0 && !Life.isNight(s)) {
        const lose = s.climate?.flood ? .05 * .65 * SHIFT * (1.4 - w.madeira) : 0;
        ctx.consider({ kind: 'moleiro', site: w, t: SHIFT }, v * (.2 + lose) + (out ? ctx.gain(out, w.giro * SHIFT * CUT) : 0) - ctx.work(SHIFT, .3) - go);
      }
    }
  }
  function finish(s, a, t) {
    const w = t.site; if (!on(s) || !mill(w) || hypot(w.x - a.x, w.y - a.y) > 110) return 0;
    setup(w);
    if (t.kind === 'repararmoinho') {
      if (own(a, 'w') < WOOD || !w.quebrado && w.madeira >= .35) return 0;
      s.acc.input.w += s.econ.use(a, 'w', WOOD); if(typeof ContaHoras!=='undefined')ContaHoras.capitalBuild(s,a,'obra',w.type,max(0,1-w.madeira)); w.madeira = 1; const was = w.quebrado; w.quebrado = null; tally(s, 'moinhoReparo'); if (was && typeof NormasDono !== 'undefined') NormasDono.consertou(s, a, w);
      s.emit('build', a.id, a.name + (was ? ' consertou o moinho.' : ' trocou a madeira velha do moinho.'), 1, w.x, w.y); a.detail = 'Consertou o moinho.'; return 1;
    }
    if (t.kind === 'picarmo') {
      if (own(a, 's') < STONE || w.corte >= .5) return 0;
      s.acc.input.s += s.econ.use(a, 's', STONE); w.corte = 1; tally(s, 'moinhoPicada'); a.detail = 'Picou a pedra do moinho.'; return 1;
    }
    if (tended(s, w)) return 0;
    w.moleiro = a.id; w.moleiroAte = s.frame + SHIFT * FPM; tally(s, 'moinhoTurno'); a.detail = 'Cuidou do moinho.'; return 1;
  }
  const label = (s, a, t) => [t.kind === 'repararmoinho' ? 'Consertando o moinho' : t.kind === 'picarmo' ? 'Picando a pedra do moinho' : 'Cuidando do moinho', 'build'];
  // Estado do moinho em palavras, para o painel do mapa.
  function describe(s, w) {
    if (!on(s) || !mill(w)) return null; setup(w);
    return { estado: w.quebrado ? (w.quebrado === 'cheia' ? 'quebrado pela cheia' : w.quebrado === 'fogo' ? 'queimado' : 'quebrado, madeira podre') : flow(s, w) < STOP ? 'parado por falta de água' : 'girando', agua: flow(s, w), corte: w.corte, madeira: w.madeira, moleiro: tended(s, w) ? w.moleiro : null };
  }
  function summary(s) { const t = s.tot || {}, L = (s.works || []).filter(mill); return { moinhos: L.length, girando: L.filter(w => runs(s, w)).length, quebras: t.moinhoQuebra || 0, reparos: t.moinhoReparo || 0, picadas: t.moinhoPicada || 0, turnos: t.moinhoTurno || 0, minParado: t.moinhoParado || 0 }; }
  return { KINDS, minute, options, finish, label, summary, runs, time, yields, cut, used, describe, flow, power };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'MoinhoTempo', ordem: 131, mod: MoinhoTempo });
