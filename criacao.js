/* criacao.js — Domesticar aos poucos, e planta que melhora com os anos (MV-34, #941; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §31). Só no mundo novo (cfg.mundo=2). cfg.criacao=0 desliga.
     CONHECER   quem passa tempo perto de um bando sem atacar aprende o jeito do bicho (a.trato). Caçar daquele bando desfaz.
     CUIDAR     ato de seguir o bando, espantar fera e abrir capim. Ensina depressa e já serve: quem conhece o bicho o caça melhor e o amansa com menos tentativas.
     FILHOTE    quem acha uma cria pode levá-la viva para junto de casa em vez de matá-la. Cresce mansa com quem a criou.
     AMANSAR    economy.js já amansa; aqui a chance passa a depender de quem conhece o bicho e do quanto ele já é manso.
     GERAÇÕES   filhote de cercado herda mansidão dos pais e, às vezes, um pouco mais. Bicho mais manso dá mais leite, ovo e lã, e foge menos.
     NÃO DÁ     em cada mundo, algumas espécies não cruzam presas. Só se descobre tentando.
     FUGA       cercado ruim deixa bicho escapar. Ele volta ao mato com a mansidão que herdou, e a passa aos filhotes de lá.
     PLANTA     quem replanta perto de casa usa a semente da melhor árvore que conhece: a cada geração a fruta aumenta um pouco.
   Medidas em s.tot.dm_*. */
var Criacao = (() => {
  'use strict';
  const { min, max, abs, hypot, exp } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, on = s => !!s.world.novo && s.cfg.criacao !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['dm_' + k] = (t['dm_' + k] || 0) + n };
  const KINDS = new Set(['conviver', 'adotar']), SP = n => Nature.SPECIES[n.species] || {};
  function init(s) { if (!on(s)) return; const r = World.random(s.cfg.seed + 'cruza'), N = new Set(); for (const k of Object.keys(Nature.SPECIES).sort()) if (Nature.SPECIES[k].tame && !['cabra', 'ave'].includes(k) && r() < .28) N.add(k); s.criacao = { naoCruza: N, desde: null, maior: 0 } }
  const manso = n => n.manso || 0, saber = (a, sp) => a.trato?.[sp] || 0;
  // Multiplica a chance de amansar: 0,35 para quem nunca viu de perto, até 1,5 para quem conhece bem um bicho já manso ou filhote.
  const facil = (s, a, n) => on(s) ? min(1.5, (.35 + .75 * saber(a, n.species)) * (1 + .6 * manso(n)) * (n.age < 4 ? 1.35 : 1)) : 1;
  const cruza = (s, sp) => !on(s) || !s.criacao.naoCruza.has(sp), rende = (s, n) => on(s) ? .8 + .9 * manso(n) : 1;
  function nasce(s, b, pais) { if (!on(s)) return; const m = pais.reduce((v, p) => v + manso(p), 0) / max(1, pais.length); b.manso = cl(m + .035 + .05 * (s.rng() - .5)); b.geracao = 1 + max(0, ...pais.map(p => p.geracao || 0)); s.tot.dm_geracaoMax = max(s.tot.dm_geracaoMax || 0, b.geracao); s.tot.dm_mansoMax = max(s.tot.dm_mansoMax || 0, b.manso); tally(s, 'nasceuPreso') }
  function minute(s) {
    if (!on(s)) return; const A = s.world.animals, mansos = {}; for (const n of A) if (!n.dead && !n.wild && !n.cao) { mansos[n.species] = (mansos[n.species] || 0) + 1; const p = n.pen, firme = p ? p.kind === 'land' || (p.fence || 0) > .5 ? 1 : p.kind === 'stake' ? .8 : .45 : .5; if (s.rng() < .012 * (1 - manso(n)) * (1.2 - firme)) { n.wild = true; n.pen = null; n.tamer = null; n.claims?.clear?.(); n.lar = { x: n.x, y: n.y }; tally(s, 'fugiu') } }
    let mx = 0; for (const k in mansos) mx = max(mx, mansos[k]); s.tot.dm_presos = Object.values(mansos).reduce((v, n) => v + n, 0); if (mx >= 3) { s.criacao.desde ??= s.frame; s.tot.dm_rebanhoMin = max(s.tot.dm_rebanhoMin || 0, (s.frame - s.criacao.desde) / FPM) } else s.criacao.desde = null;
    for (const a of s.agents) { const T = a.trato ??= {}; for (const k in T) T[k] *= .996; if (!a.adult && !a.child) continue; for (const n of A) if (!n.dead && !n.cao && abs(n.x - a.x) < 90 && abs(n.y - a.y) < 90 && Nature.SPECIES[n.species]?.tame && a.task?.kind !== 'hunt') { T[n.species] = min(1, (T[n.species] || 0) + (n.wild ? .02 : .035)); break } if (a.task?.kind === 'hunt' && a.task.site?.species) T[a.task.site.species] = .93 * (T[a.task.site.species] || 0); if (a.mother != null && a.age < 14) { const m = s.all[a.mother]; if (m?.trato) for (const k in m.trato) if (m.trato[k] > (T[k] || 0)) T[k] = (T[k] || 0) + .02 } }
    // Bicho criado desde filhote acompanha quem o criou: vai para a casa nova ou para o cercado que a pessoa fizer.
    for (const n of A) if (n.criadoPor != null && !n.dead && !n.wild && n.pen?.kind === 'cave') { const a = s.all[n.criadoPor]; if (!a || a.dead || !a.cave) continue; let p = a.cave; for (const uid of a.claims?.keys?.() || []) { const o = s.objects.get(uid); if (o?.kind === 'plot' && o.fence > 0 && !o.dead && hypot(o.x - a.cave.x, o.y - a.cave.y) < 380) { p = o; break } } n.pen = p }
    // Cria de bicho fugido no mato herda parte da mansidão.
    for (const n of A) if (!n.dead && n.wild && n.age === 0 && n.manso == null) { let m = 0, k = 0; for (const o of A) if (o !== n && !o.dead && o.species === n.species && o.manso && abs(o.x - n.x) < 60) { m += o.manso; k++ } n.manso = k ? .6 * m / k : 0 }
  }
  // O que um bicho manso vale para esta pessoa, na mesma conta com que economy.js pesa amansar.
  const vivo = (V, n) => { const P = SP(n); return V.m * 1.3 + (P.milk ? .5 * V.m : 0) + (P.eggs ? .45 * V.m : 0) + (P.wool ? .3 * V.m : 0) + (P.draft ? .35 * (V.w + V.s) : 0) + (P.ride ? 2.4 + .9 * V.m : 0) };
  function options(s, a, x) {
    if (!on(s) || a.energy < 40 || !(a.adult || a.age > 9) || a.pregnant || Life.isNight(s)) return; let m = null, md = 280, f = null, fd = 280; for (const n of s.world.animals) { if (n.dead || !n.wild || n.cao || !SP(n).tame || SP(n).predator || abs(n.x - a.x) > 280 || abs(n.y - a.y) > 280 || typeof Visao !== 'undefined' && Visao.on(s) && !Visao.sabeBicho(s, a, n)) continue; const d = hypot(n.x - a.x, n.y - a.y); if (d < md && saber(a, n.species) < .95) { md = d; m = n } if (d < fd && a.adult && n.age < 3) { fd = d; f = n } }
    // Cuidar do bando: a parte da chance de amansar que se ganha, vezes o que o bicho renderia, mais o gosto de descobrir.
    if (m && s.frame - (a.conviveu ?? -1e9) > 2 * FPM) { const T = saber(a, m.species), d = SP(m).difficulty || 1, sobe = .75 * .22 * (1 - T); x.consider({ kind: 'conviver', site: m, t: .4 }, .55 / d * sobe * vivo(x.V, m) * 2 + .3 * (a.curiosity ?? .8) * (1 - T) - x.work(.4) * .5 - x.travel(m) - (SP(m).risk || 0) * .3) }
    if (f && a.cave && !s.world.animals.some(n => !n.dead && n.criadoPor === a.id && n.age < 9)) x.consider({ kind: 'adotar', site: f, t: .3 }, .6 * vivo(x.V, f) + .3 * (a.solidarity ?? .5) - .5 * x.V.f - x.work(.3) - x.travel(f) - (SP(f).risk || 0) * .4);
  }
  function finish(s, a, t) {
    const n = t.site, T = a.trato ??= {}; if (n.dead || !n.wild || hypot(n.x - a.x, n.y - a.y) > 110) return 0; if (t.kind === 'conviver') { a.conviveu = s.frame; T[n.species] = min(1, (T[n.species] || 0) + .22 * (1 - (T[n.species] || 0))); for (const w of s.world.animals) if (!w.dead && w.wild && SP(w).predator && hypot(w.x - n.x, w.y - n.y) < 170) { w.fleeing = 30; tally(s, 'espantouFera') } const c = s.world.cellAt(n.x, n.y); if (c.moita > .1) { c.moita *= .93; c.veg = min(c.vegMax ?? 1, (c.veg || 0) + .02) } tally(s, 'conviveu'); a.detail = 'Passou um tempo junto do bando de ' + SP(n).name + '.'; return 1 }
    if (s.rng() > .55 + .4 * saber(a, n.species) - .12 * (SP(n).difficulty || 1)) { n.fleeing = 30; tally(s, 'filhoteFugiu'); return 0 } n.wild = false; n.pen = a.cave; n.tamer = a.id; n.prey = null; n.criadoPor = a.id; n.toca = null; n.manso = max(manso(n), .15); T[n.species] = min(1, (T[n.species] || 0) + .2); Social.claim(s, a, n, 2.2); s.tot.tame = (s.tot.tame || 0) + 1; tally(s, 'filhotes'); s.emit('tame', a.id, a.name + ' levou para casa ' + Nature.animalName(n) + ' ainda filhote.', 1); a.detail = 'Levou um filhote para criar.'; return 1;
  }
  const label = (s, a, t) => t.kind === 'adotar' ? ['Pegando um filhote para criar', 'meat'] : ['Junto do bando, aprendendo o bicho', 'walk'];
  // Semente escolhida: a melhor árvore de fruta que a pessoa vê por perto passa seu tamanho adiante.
  function muda(s, a, t) { if (!on(s) || t.type !== 'fruit') return; let b = 0; for (const u of s.world.trees) if (u !== t && u.type === 'fruit' && !u.removed && abs(u.x - a.cave.x) < 260 && abs(u.y - a.cave.y) < 260) b = max(b, u.linha || 0); t.linha = cl(b + .05 + .06 * (s.rng() - .4), 0, .8); t.max *= 1 + t.linha; tally(s, 'mudas'); s.tot.dm_linhaMax = max(s.tot.dm_linhaMax || 0, t.linha) }
  return { on, KINDS, options, finish, label, init, minute, facil, cruza, rende, nasce, muda, manso };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Criacao', ordem: 106, mod: Criacao });
