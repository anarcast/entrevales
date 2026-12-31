/* torre.js — Torre de vigia (SPEC Sobrevivência S7, Issue #318). Obra coletiva (8 madeiras e 3 pedras) com braseiro no alto.
   VISTA: à noite, com lenha no braseiro, enxerga até 350 px. Sem lenha não avisa ninguém. A lenha só queima à noite (~1 por 3 min de noite).
   AVISO: fera que chega perto de alguém da área é notada em parte das vezes e a pessoa escapa. Quem ataca um abrigo ou fundo da área encontra
     vizinhos acordados, que somam resistência (só os que barrariam aquele ataque pelas regras sociais que já existem). Não impede: encarece.
   VIGIA: com torre acesa, a norma de vigiar à noite pede menos gente, e o turno de vigia.js vale menos ali.
   QUEM CONCEBE: quem já tem muro no fundo e mesmo assim sofre ataques. Quem abastece decide por valor (perigo que sente × parte dele) e pode deixar apagar.
   cfg.torre=0 desliga. Medidas: s.tot.torreAviso, torreFalhou, torreLenha. */
const Torre = (() => {
  'use strict';
  const { min, max, hypot } = Math;
  const KINDS = new Set(['lenhatorre']);
  const R = 350, CHEIO = 3, FPM = 120, POR_MIN = .33;
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.torre !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const towers = s => on(s) && s.works ? s.works.filter(w => w.type === 'torre' && w.done && !w.dead) : [];
  // Torres acesas agora (a lista vale por um passo).
  function lit(s) {
    const c = s.torreCache; if (c && c.f === s.frame) return c.l;
    const l = on(s) && s.torreN && Life.isNight(s) ? towers(s).filter(w => (w.lenha || 0) > .02) : [];
    s.torreCache = { f: s.frame, l }; return l;
  }
  // Do alto se vê mais longe (MV-32): cada degrau acima do lugar olhado soma 12% de alcance, até 60%.
  const alcance = (s, w, p) => { const N = s.world.novo; return N && s.cfg.obrasLugar !== 0 ? R * (1 + min(.6, .12 * max(0, N.degrauEm(w.x, w.y) - N.degrauEm(p.x, p.y)))) : R };
  const over = (s, p) => lit(s).some(w => dist(w, p) < alcance(s, w, p));
  // Fera prestes a morder (economy.js bite): alguém deu o aviso a tempo? Quanto mais longe da torre, menos se vê.
  function warns(s, beast) {
    let miss = 1; for (const w of lit(s)) { const d = dist(w, beast); const r = alcance(s, w, beast); if (d < r) miss *= 1 - .7 * (1 - .6 * d / r); }
    if (miss === 1) return false;
    if (s.rng() < miss) { tally(s, 'torreFalhou'); return false; }
    tally(s, 'torreAviso'); return true;
  }
  // Saque à noite: vizinhos acordados pelo aviso (social.js access). 'blocks' é a regra social de quem barra quem.
  function wakes(s, a, obj, blocks) {
    if (!lit(s).some(w => dist(w, obj) < R && dist(w, a) < R)) return 0;
    const v = [];
    for (const g of s.agents) if (g !== a && !g.dead && g.adult && dist(g, obj) < 140 && Life.canFight(g) && !obj.guards?.has(g) && blocks(g)) v.push(.3 * g.strength);
    return v.sort((x, y) => y - x).slice(0, 4).reduce((x, y) => x + y, 0);
  }
  // A norma de vigiar à noite: com a torre acesa, metade das vezes a pessoa pode dormir.
  const enough = (s, f) => over(s, f) && s.rng() < .5;
  const fear = (s, a) => .6 * (a.danger || 0) + .6 * min(2, a.threat || 0) + .1 * min(3, s.pol?.recentRaids || 0);
  // Benefício próprio de ter a torre (works.js pub0).
  function worth(s, a, site) {
    if (!on(s)) return 0;
    const d = dist(a.cave, site), f = a.fund != null ? s.world.funds[a.fund] : null;
    const part = d < R ? 1 - .5 * d / R : f && dist(f, site) < R ? .4 : 0;
    return part * (fear(s, a) + .3 * min(2, f?.attacks || 0)) * (s.econ.GOODS.w ? 1 : 0);
  }
  function spotNear(s, f) {
    const W = s.world;
    for (const [dx, dy] of [[-72, 34], [72, 40], [-80, -30], [84, -34], [0, 78]]) {
      const x = f.x + dx, y = f.y + dy; if (x < 30 || y < 50 || x > W.w - 30 || y > W.h - 30 || W.bank(x, y) < 24) continue;
      const c = W.cellAt(x, y); if (c?.crop || W.caves.some(v => dist(v, { x, y }) < 40) || s.works.some(w => dist(w, { x, y }) < 34)) continue;
      return { x, y, kind: 'spot', uid: 'spotT' };
    }
    return null;
  }
  // Marcar o lugar (works.js collective).
  function found(s, a, ctx, pub, proposeFound) {
    if (!on(s) || !a.designs?.has('torre')) return;
    const f = a.fund != null ? s.world.funds[a.fund] : null;
    if (!f?.built || !(f.wall > 0) || s.works.some(w => w.type === 'torre' && !w.dead && dist(w, f) < 260)) return;
    const at = spotNear(s, f); if (!at) return;
    const B = pub(s, a, 'torre', at, ctx); proposeFound(s,a,ctx,{ kind: 'found', site: f, at, design: 'torre', t: .3 },B);
  }
  function options(s, a, ctx) {
    if (!on(s) || !s.torreN || !a.adult) return;
    const have = (a.stock.w || 0) + (a.cave.stock.w || 0); if (have < .5) return;
    for (const w of towers(s)) {
      const lack = CHEIO - (w.lenha || 0); if (lack < 1.5 || dist(w, a) > 500) continue;
      const n = min(have, lack, 1.5), noites = n / POR_MIN / 2;
      ctx.consider({ kind: 'lenhatorre', site: w, n, t: .15 }, worth(s, a, w) * .5 * min(1.5, noites) * (.5 + .5 * a.solidarity) - n * (ctx.V.w || .2) - ctx.work(.15) - ctx.travel(w));
    }
  }
  function finish(s, a, t) {
    const w = t.site; if (!w || w.dead || !w.done) return 0;
    const x = s.econ.use(a, 'w', min(t.n, CHEIO - (w.lenha || 0))); if (!(x > 0)) return 0;
    s.acc.input.w = (s.acc.input.w || 0) + x; w.lenha = (w.lenha || 0) + x; w.tending = a.id;
    tally(s, 'torreLenha', x); a.detail = 'Pôs lenha no braseiro da torre.'; return x;
  }
  const label = () => ['Abastecendo a torre de vigia', 'build'];
  function minute(s) {
    if (!on(s)) return;
    const l = towers(s); s.torreN = l.length;
    if (Life.isNight(s)) for (const w of l) if (w.lenha > 0) w.lenha = max(0, w.lenha - POR_MIN);
    const p = .012 * (s.cfg.innovation ?? 1);
    for (const a of s.agents) {
      if (a.dead || !a.adult || !a.designs || a.designs.has('torre') || a.fund == null) continue;
      const f = s.world.funds[a.fund]; if (!(f?.wall > 0) || fear(s, a) + .3 * (f.attacks || 0) < .35) continue;
      if (s.rng() < p * (a.curiosity || .6)) Works.conceive(s, a, 'torre', 'porque o muro não bastou');
    }
  }
  function summary(s) { const t = s.tot || {}, l = towers(s); return { torres: l.length, comLenha: l.filter(w => w.lenha > .02).length, avisos: t.torreAviso || 0, falhas: t.torreFalhou || 0, lenha: +(t.torreLenha || 0).toFixed(1), sabem: s.agents.filter(a => !a.dead && a.designs?.has('torre')).length }; }
  return { KINDS, options, finish, label, minute, summary, lit, over, warns, wakes, enough, worth, found, towers };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Torre', ordem: 100, mod: Torre });
