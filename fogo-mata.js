/* fogo-mata.js — O fogo do capim: palha, vento e ladeira (MV-25, #932; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §21).
   Só no mundo novo (cfg.mundo=2). cfg.fogoMata=0 desliga; cfg.fireSpread multiplica a força, como no fogo das árvores.
     PALHA     capim e folha que secam no tempo seco e apodrecem no molhado. Bicho que pasta deixa menos.
     CORRE     de lote em lote, conforme a palha, a secura, o vento do dia e a ladeira: sobe depressa, desce devagar. Água, estrada, aceiro, neve e lote queimado há pouco seguram.
     DEIXA     cinza que aduba, capim novo que atrai bicho e pouca palha. Por isso fogo pequeno e frequente evita o grande. O jogo não conta isso a ninguém.
     GENTE     quem vê caça num lugar queimado há pouco pode ligar as duas coisas e passar a queimar de propósito, no tempo que achar melhor. Quem vê, aprende.
   Medidas em s.tot.fm_*. */
var FogoMata = (() => {
  'use strict';
  const { min, max, abs, hypot, cos, sin, atan2, round } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['queimarMato']);
  const on = s => !!s.world.novo && s.cfg.fogoMata !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['fm_' + k] = (t['fm_' + k] || 0) + n }, PALHA = { savana: 1.4, caatinga: 1.2, estepe: 1.2, campo: 1, bosque: .9, 'mata-seca': 1.7, floresta: .7, taiga: .8, selva: .35, 'mata-umida': .35, varzea: .4, pantano: .15, mangue: .05, turfeira: .3, tundra: .3 };
  const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function init(s) { if (!on(s)) return; const W = s.world, b = W.novo.plano?.vento ?? 0; s.fogoMata = { arde: [], vento: b, base: b, forca: .5 }; for (const c of W.cells) { c.fPalha = c.arable ? PALHA[W.novo.bioma(c.x, c.y)] ?? .2 : 0; c.palha = .25 * min(1, c.fPalha) } }
  const barra = (s, c) => !c.arable || c.crop || c.tilled > 0 || c.aceiro || c.ditch || c.canal || c.neve > .4 || s.world.road[s.world.cellOf(c.x, c.y)] >= 2 || s.frame - (c.queimou ?? -1e9) < 3 * FPM;
  function acende(s, c, de) { if (c.arde > 0 || barra(s, c) || c.palha < .08) return false; c.arde = 60 + 60 * c.palha; c.fogoForte = c.palha; c.queimou = s.frame; s.fogoMata.arde.push(c); if (de != null) { tally(s, 'focos'); s.fogoMata.lotes = 0; if (c.palha > .3) s.emit('fire', null, de, 1, c.x, c.y) } s.fogoMata.lotes++; s.tot.fm_maior = max(s.tot.fm_maior || 0, s.fogoMata.lotes); tally(s, 'lotes'); return true }
  // Chance, a cada 10 quadros, de o fogo passar do lote c ao lote v.
  function corre(s, c, v, dx, dy) { const F = s.fogoMata, W = s.world, dh = W.novo.degrauEm(v.x, v.y) - W.novo.degrauEm(c.x, c.y), w = 1 + 1.2 * F.forca * cos(atan2(dy, dx) - F.vento); return cl(.2 * v.palha * min(1, .4 + c.fogoForte) * (s.dryAt ? s.dryAt(v) : 1) * max(.1, w) * (dh > 0 ? 1 + .6 * min(2, dh) : dh < 0 ? .6 : 1) * (1 + .4 * (v.moita || 0)) * (s.cfg.fireSpread ?? 1) / hypot(dx, dy), 0, .8) }
  function every10(s) {
    if (!on(s)) return; const F = s.fogoMata, W = s.world, C = W.cells; for (const t of s.fires) if (t.burning > 0 && s.rng() < .05) { const c = W.cellAt(t.x, t.y); if (c.palha > .15) acende(s, c, null) }
    if (!F.arde.length) return; for (let i = F.arde.length - 1; i >= 0; i--) {
      const c = F.arde[i], q = c.fogoForte; c.arde -= 10; for (const [dx, dy] of VIZ) { const p = c.c + dx, r = c.r + dy; if (p < 0 || r < 0 || p >= W.cols || r >= W.rows) continue; const v = C[r * W.cols + p]; if (!(v.arde > 0) && !barra(s, v) && s.rng() < corre(s, c, v, dx, dy)) acende(s, v, null) }
      for (const t of c.arvs || []) if (!t.removed && !(t.burning > 0) && !(t.regrow > 0) && s.rng() < .03 * q * q) { t.fireGen = 2; if (Life.ignite(s, t, 6, null)) tally(s, 'arvores') }
      for (const a of s.agents) if (!a.dentro && abs(a.x - c.x) < 24 && abs(a.y - c.y) < 24) { if (q > .25) Life.hurt(s, a, 1.2 * q, 'fogo'); if (a.task && a.task.kind === 'sleep') a.task = null; a.viuFogo = s.frame }
      for (const n of W.animals) if (!n.dead && !n.pen && abs(n.x - c.x) < 70 && abs(n.y - c.y) < 70) { const k = hypot(n.x - c.x, n.y - c.y) || 1; n.tx = cl(n.x + 150 * (n.x - c.x) / k, 30, W.w - 30); n.ty = cl(n.y + 150 * (n.y - c.y) / k, 50, W.h - 30) }
      if (c.arde <= 0) { F.arde.splice(i, 1); c.arde = 0; c.veg *= .2; if (c.moita != null) c.moita *= 1 - .8 * min(1, q + .3); c.palha = .03; if (c.N != null) c.N = min(1.6, c.N + .1 * q); if (c.miudo != null) c.miudo *= .5; if (q > .6) c.fert = max(.05, c.fert - .02) }
    }
  }
  function minute(s) {
    if (!on(s)) return; const F = s.fogoMata, W = s.world; F.vento = F.vento + .5 * (s.rng() - .5) - .1 * Math.atan2(sin(F.vento - F.base), cos(F.vento - F.base)); F.forca = cl(.8 * F.forca + .25 * s.rng()); let soma = 0, k = 0;
    for (const c of W.cells) { if (!c.fPalha) continue; if (c.crop || c.tilled > 0) { c.palha *= .5; continue } const r = Climate.at(s, c.x, c.y), seco = max(0, .55 - r.rain); c.palha = cl(c.palha + .16 * c.fPalha * seco * (.7 * (c.veg || 0) / (c.vegMax0 || 1) + .5 * (c.moita || 0) + .3 * (c.copa || 0)) - .09 * max(0, r.rain - .45) * c.palha * 4); soma += c.palha; k++ }
    s.tot.fm_palha = soma / max(1, k); // Raio em capim seco: cai em qualquer lote; só pega onde há palha e secura.
    { const c = W.cells[Math.floor(s.rng() * W.cells.length)]; if (c.palha > .2 && s.rng() < .5 * c.palha * (s.dryAt ? s.dryAt(c) : 1) * (s.cfg.fireSpread ?? 1)) acende(s, c, 'Um raio pôs fogo no mato seco.') }
    const A = []; for (const c of W.cells) if (c.queimou && s.frame - c.queimou < 9 * FPM && s.frame - c.queimou > 1.5 * FPM) A.push(c); if (!A.length) return;
    // O capim novo chama quem pasta; quem passa e vê bicho ali pode juntar as duas coisas.
    for (const n of W.animals) if (!n.dead && n.wild && Nature.DIET[n.species] === 'pasto' && s.rng() < .12) { let b = null, bd = 330; for (const c of A) { const d = hypot(c.x - n.x, c.y - n.y); if (d < bd && c.veg > .2 * c.vegMax) { bd = d; b = c } } if (b) { n.tx = b.x; n.ty = b.y; tally(s, 'atraiu') } }
    for (const a of s.agents) if (a.adult && !a.sabeQueimar) { const c = A.find(c => abs(c.x - a.x) < 130 && abs(c.y - a.y) < 130); if (c && W.animals.some(n => !n.dead && n.wild && Nature.DIET[n.species] === 'pasto' && hypot(n.x - c.x, n.y - c.y) < 90) && s.rng() < .04 * (.4 + (a.strategy?.invent ?? .5))) { a.sabeQueimar = true; tally(s, 'ideias'); if (a.adult) s.emit('discover', a.id, a.name + ' notou que o bicho volta para onde o mato queimou.', 0, a.x, a.y) } }
  }
  // O que se espera ganhar: caça que volta e menos palha perto de casa. O medo de perder casa e roça conta contra.
  function options(s, a, x) {
    if (!on(s) || !a.sabeQueimar || !a.adult || !s.econ.toolTier(a, 'torch') || s.fogoMata.arde.length || s.fires.length) return; const W = s.world, c0 = W.cellAt(a.x, a.y); let b = null; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const c = W.cells[(c0.r + j) * W.cols + c0.c + i]; if (!c || abs(c.c - c0.c) > 4 || barra(s, c) || c.palha < .15) continue; if (!b || c.palha > b.palha) b = c } if (!b) return;
    const seco = s.dryAt ? s.dryAt(b) : 1, perigo = b.palha * seco * s.fogoMata.forca; let perto = 0; for (const c of W.cells) if (c.crop && hypot(c.x - b.x, c.y - b.y) < 170) perto++; const casa = a.cave && hypot(a.cave.x - b.x, a.cave.y - b.y) < 110 ? 1 : 0;
    x.consider({ kind: 'queimarMato', site: b, t: .2 }, 1.1 * x.V.m * min(1, b.palha * 1.6) * (.5 + (1 - Math.exp(-(a.exp?.h || 0) / 6))) - perigo * (1.2 * casa + .5 * min(6, perto)) - x.work(.2) - x.travel(b));
  }
  function finish(s, a, t) { const c = t.site; if (!acende(s, c, a.name + ' pôs fogo no mato.')) return 0; tally(s, 'deProposito'); for (const b of s.agents) if (b !== a && b.adult && !b.sabeQueimar && hypot(b.x - a.x, b.y - a.y) < 160 && s.rng() < .15) b.sabeQueimar = true; a.detail = 'Queimou o mato seco.'; return 1 }
  const label = () => ['Queimando o mato seco', 'fire'];
  function desenha(ctx, s, vista) { if (!on(s) || !s.fogoMata) return; for (const c of s.world.cells) { if (!c.queimou || !vista(c.x, c.y)) continue; const d = s.frame - c.queimou; if (c.arde > 0) for (let k = 0; k < 7; k++) { const x = round(c.x - 20 + (c.id * 7 + k * 13) % 40), y = round(c.y - 16 + (c.id * 11 + k * 17) % 36), h = 5 + (s.frame / 4 + k * 3 | 0) % 6; ctx.fillStyle = '#e8622a'; ctx.fillRect(x - 2, y - h, 4, h); ctx.fillStyle = '#ffd35a'; ctx.fillRect(x - 1, y - (h >> 1), 2, h >> 1) } else if (d < 5 * FPM) { ctx.globalAlpha = .42 * (1 - d / (5 * FPM)); ctx.fillStyle = '#2b2422'; for (let k = 0; k < 9; k++) ctx.fillRect(round(c.x - 22 + (k * 17) % 40), round(c.y - 20 + (k * 11) % 38), 8, 5); ctx.globalAlpha = 1 } } }
  return { on, KINDS, init, every10, minute, options, finish, label, desenha, acende };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'FogoMata', ordem: 100, mod: FogoMata });
