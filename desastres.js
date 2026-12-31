/* desastres.js — Desastre com causa, sinal e resto (MV-42; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §38 e §20). Só no mundo novo (cfg.mundo=2). cfg.desastres=0 desliga; cfg.dureza (0 a 2, padrão 1) muda a frequência; cfg.vulcao=0 deixa os vulcões calmos.
   Seca, cheia, geada, tempestade, deslizamento, avalanche e fogo já existem (climate.js, estacoes.js, encosta.js, fogo-mata.js). Aqui entram os que faltavam:
     NEVASCA     causa: frio forte com umidade. Sinal: o vento vira. Resto: neve funda, que vira água no degelo.
     GAFANHOTO   causa: chuva depois de seca, em capim alto. Sinal: bandos pequenos. Come roça e capim, anda com o vento. Resto: esterco.
     INVERNO QUE NÃO ACABA  causa: cinza de vulcão ou anos ruins. Sinal: céu baço. Atinge o mapa; é raro.
     TREMOR      só em terra de serra ou de vulcão. Sinal: os bichos fogem antes. Resto: encostas rachadas.
     ERUPÇÃO     só onde há vulcão. Sinal: tremores seguidos. Resto: cinza que esfria o ano e aduba o chão.
   SABER  quem viveu um desastre liga o sinal a ele, ou não; quem sabe conta a quem mora junto. Sabendo, a pessoa se recolhe, faz fumaça na roça ou sai para o aberto.
   Medidas em s.tot.de_*. */
var Desastres = (() => {
  'use strict';
  const { min, max, abs, hypot, cos, sin, floor } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['recolher', 'fumaca', 'sairaberto']), on = s => !!s.world.novo && s.cfg.desastres !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['de_' + k] = (t['de_' + k] || 0) + n };
  const NOME = { nevasca: 'nevasca', gafanhoto: 'nuvem de gafanhotos', tremor: 'tremor de terra', erupcao: 'erupção' }, SINAL = { nevasca: 'o vento virou e gelou', gafanhoto: 'bandos de gafanhoto apareceram no capim', tremor: 'os bichos fugiram sem motivo', erupcao: 'a terra tremeu várias vezes' };
  const dureza = s => cl(+(s.cfg.dureza ?? 1), 0, 2);
  function init(s) { if (!on(s)) return; s.desastre = { L: [], seco: new Map(), inverno: +s.cfg.invernoLongo > 0 ? s.frame + 1 : 0, tremeu: 0, fumo: [] } }
  const perto = (a, d) => hypot(a.x - d.x, a.y - d.y) < d.r;
  function avisa(s, tipo, x, y, r, dura, mais) { s.desastre.L.push({ tipo, x, y, r, em: s.frame + FPM, ate: s.frame + FPM * (1 + dura), veio: false, ...mais }); tally(s, 'sinais'); for (const a of s.agents) if (hypot(a.x - x, a.y - y) < r) { (a.viuSinal ??= {})[tipo] = s.frame; if (a.sabeSinal?.has(tipo)) tally(s, 'leuSinal') } }
  const DE_CAPIM = new Set(['campo', 'estepe', 'savana', 'caatinga', 'deserto']);
  function nasce(s) {
    const W = s.world, D = s.desastre, k = dureza(s), V = s.vulcoes || []; if (!k) return;
    for (const r of s.climate.regions) {
      const c = W.cellAt(r.x, r.y), raio = max(W.w / s.climate.cw, W.h / s.climate.ch) * .55, seco = D.seco.get(r) || 0; let nuvem = false; if (r.rain < (r.normal ?? .5) * .7 || r.event === 'seca') D.seco.set(r, min(8, seco + 1)); else if (seco) { const L = W.cells.filter(q => q.arable && DE_CAPIM.has(q.bio ?? W.novo.bioma(q.x, q.y)) && abs(q.x - r.x) < raio && abs(q.y - r.y) < raio); if (seco >= 3 && r.rain > (r.normal ?? .5) && r.temp > .42 && L.length > 12) { const alto = L.reduce((v, q) => v + q.veg / (q.vegMax0 || 1), 0) / L.length; if (s.rng() < .22 * k * alto) { const q = L[floor(s.rng() * L.length)]; avisa(s, 'gafanhoto', q.x, q.y, 150, 4 + 3 * s.rng()); nuvem = true } } D.seco.set(r, nuvem ? 0 : max(0, seco - .5)) } // cada seca dá no máximo uma nuvem por região
     
      if (r.temp < .2 && r.rain > .36 && s.rng() < .035 * k) avisa(s, 'nevasca', r.x, r.y, raio, 1);
    }
    const alto = D.serra ??= W.cells.filter(c => c.arable && W.novo.degrauEm(c.x, c.y) >= 8); if (alto.length > 20 && s.rng() < .0025 * k) { const c = alto[floor(s.rng() * alto.length)]; avisa(s, 'tremor', c.x, c.y, 420, .5, { forca: .5 + .5 * s.rng() }) }
    if (s.cfg.vulcao !== 0) for (const v of V) { v.pressao = (v.pressao || 0) * .997 + .004 * s.rng(); if (s.rng() < .006 * k) { avisa(s, 'tremor', v.x, v.y, 360, .5, { forca: .4 }); v.tremores = (v.tremores || 0) + 1 } if (v.tremores >= 3 && s.rng() < .05 * k) { v.tremores = 0; avisa(s, 'erupcao', v.x, v.y, 330, 1.5) } }
    if (!D.inverno && s.rng() < .0006 * k) { D.inverno = s.frame + 9 * FPM * (1 + s.rng()); tally(s, 'invernoLongo'); s.emit('night', null, 'O céu ficou baço e o frio não vai embora.', 0) }
  }
  const PERTO_FUMO = 110;
  function age(s, d) {
    const W = s.world; if (d.tipo === 'gafanhoto') {
      const v = s.fogoMata?.vento ?? 0; if (d.veio) { d.x = cl(d.x + 70 * cos(v), 40, W.w - 40); d.y = cl(d.y + 70 * sin(v), 50, W.h - 40) } let comeu = 0; for (const c of W.cells) { if (!c.arable || hypot(c.x - d.x, c.y - d.y) > d.r) continue; if (s.desastre.fumo.some(f => hypot(f.x - c.x, f.y - c.y) < PERTO_FUMO)) { if (c.crop) tally(s, 'rocaSalva'); continue } if (c.veg > .05) { c.veg *= .6; comeu++ } if (c.crop && s.rng() < .5) { Lavoura.lost?.(s, c.crop.planter); c.crop = null; tally(s, 'rocaComida') } if (c.N != null) c.N = min(1.4, c.N + .02) } if (!comeu) d.ate = s.frame }
    else if (d.tipo === 'nevasca') { for (const c of W.cells) if (c.arable && abs(c.x - d.x) < d.r && abs(c.y - d.y) < d.r) c.neve = min(3, (c.neve || 0) + 1.1); const r = Climate.regionAt(s, d.x, d.y); if (r) { r.event = 'tempestade'; r.until = max(r.until, s.frame + FPM); r.anomT = max(-1.5, r.anomT - .5) } }
    else if (d.tipo === 'tremor') { if (d.feito) return; d.feito = true; s.desastre.tremeu = s.frame; for (const c of W.cells) if (c.arable && hypot(c.x - d.x, c.y - d.y) < d.r) { const z = s.solo?.baixo.get(c.id); if (z && z.dh >= 2 && s.rng() < .25 * d.forca) { c.racha = true; c.agua = max(c.agua || 0, .6) } } for (const a of s.agents) if (perto(a, d) && (a.dentro || a.task?.kind === 'sleep' && a.cave?.kind === 'cave') && s.rng() < .3 * d.forca) { tally(s, 'feridosTremor'); Life.hurt(s, a, 5 + 12 * s.rng() * d.forca, 'tremor') } for (const o of [...(s.solo?.obras || []), ...(s.lugarObras?.L || [])]) if (perto(o, d)) o.int = max(.02, o.int - .4 * d.forca) }
    else { if (d.feito) return; d.feito = true; for (const c of W.cells) { const q = hypot(c.x - d.x, c.y - d.y); if (!c.arable || q > 520) continue; if (q < 200) { if (c.crop) { Lavoura.lost?.(s, c.crop.planter); c.crop = null } c.veg = 0; c.palha = 0 } if (c.N != null) c.N = min(1.4, c.N + .3) } for (const a of s.agents) if (hypot(a.x - d.x, a.y - d.y) < 200 && !a.dentro) Life.hurt(s, a, 25 + 40 * s.rng(), 'erupção'); s.desastre.inverno = max(s.desastre.inverno, s.frame + 9 * FPM) }
  }
  function minute(s) {
    if (!on(s)) return; const D = s.desastre; nasce(s); D.fumo = D.fumo.filter(f => f.ate > s.frame);
    if (D.inverno) { if (+s.cfg.invernoLongo > 0) D.inverno = s.frame + FPM; if (s.frame >= D.inverno) { D.inverno = 0; s.emit('night', null, 'O céu clareou e o calor voltou.', 0) } else { for (const r of s.climate.regions) r.anomT = max(-1.6, min(r.anomT, 0) - .35); tally(s, 'minutosDeInverno') } }
    for (let i = D.L.length - 1; i >= 0; i--) {
      const d = D.L[i]; if (s.frame < d.em) { if (d.tipo === 'tremor' || d.tipo === 'erupcao') for (const n of s.world.animals) if (!n.dead && perto(n, d)) n.fleeing = 40; continue } if (!d.veio) { age(s, d); d.veio = true; tally(s, d.tipo); s.emit(d.tipo === 'nevasca' ? 'night' : 'destroy', null, 'Uma ' + NOME[d.tipo] + ' atingiu esta região.', 1, d.x, d.y); if (d.tipo === 'tremor') s.events.at(-1) && (s.events.at(-1).text = 'A terra tremeu nesta região.'); aprende(s, d) } else age(s, d); if (s.frame >= d.ate) D.L.splice(i, 1) }
    for (const a of s.agents) if (a.sabeSinal?.size) for (const b of s.agents) if (b !== a && b.cave === a.cave && b.age > 5 && s.rng() < .04) for (const k of a.sabeSinal) if (!b.sabeSinal?.has(k)) { (b.sabeSinal ??= new Set()).add(k); tally(s, 'contou'); break }
  }
  // Quem viu o sinal e depois o desastre pode ligar uma coisa à outra.
  function aprende(s, d) { for (const a of s.agents) { if (!perto(a, d)) continue; tally(s, 'viveram'); const v = a.viuSinal?.[d.tipo]; if (v && s.frame - v < 4 * FPM && !a.sabeSinal?.has(d.tipo) && a.age > 8 && s.rng() < .2 + .3 * (a.traits?.attention ?? .5)) { (a.sabeSinal ??= new Set()).add(d.tipo); tally(s, 'aprenderam'); if (s.rng() < .2) s.emit('discover', a.id, a.name + ' percebeu: ' + SINAL[d.tipo] + ', e depois veio o pior.', 1, a.x, a.y) } } }
  function options(s, a, x) {
    if (!on(s) || !s.desastre.L.length || !a.sabeSinal?.size) return; for (const d of s.desastre.L) {
      if (!a.sabeSinal.has(d.tipo) || !perto(a, { ...d, r: d.r + 60 })) continue;
      if (d.tipo === 'nevasca' && a.cave && !a.dentro) { const longe = hypot(a.x - a.cave.x, a.y - a.cave.y); x.consider({ kind: 'recolher', site: a.cave, t: .6 }, 1.2 + 4 * max(0, .6 - (a.warmth ?? .3)) - x.travel(a.cave) * .5 - (longe < 30 ? .8 : 0)) }
      else if (d.tipo === 'gafanhoto' && (a.rocas || []).length && (a.stock.w || 0) >= .5) { const c = a.rocas.find(c => c.crop && hypot(c.x - d.x, c.y - d.y) < d.r + 140 && !s.desastre.fumo.some(f => hypot(f.x - c.x, f.y - c.y) < 70)); if (c) x.consider({ kind: 'fumaca', site: { x: c.x, y: c.y, kind: 'spot', uid: 'fumaca' }, t: .3 }, 1.6 * a.rocas.length * (x.V.g || 1) - .5 * x.V.w - x.work(.3) - x.travel(c)) }
      else if ((d.tipo === 'tremor' || d.tipo === 'erupcao') && !d.veio) { const k = Math.atan2(a.y - d.y, a.x - d.x), r = d.tipo === 'erupcao' ? 280 : 40, p = { x: cl(a.x + r * cos(k), 40, s.world.w - 40), y: cl(a.y + r * sin(k), 50, s.world.h - 40) }; if (s.world.dry(p.x, p.y)) x.consider({ kind: 'sairaberto', site: { ...p, kind: 'spot', uid: 'aberto' }, t: .5 }, 6 - x.travel(p)) } }
  }
  function finish(s, a, t) { if (t.kind === 'recolher') { tally(s, 'recolheuSe'); a.detail = 'Ficou em casa: vem nevasca.'; return 1 } if (t.kind === 'sairaberto') { tally(s, 'saiuACeuAberto'); a.detail = 'Saiu para o aberto.'; return 1 } const q = s.econ.draw(a.stock, 'w', .5); if (q < .2) return 0; s.acc.input.w += q; s.desastre.fumo.push({ x: t.site.x, y: t.site.y, ate: s.frame + 3 * FPM }); tally(s, 'fumacas'); a.detail = 'Fez fumaça para espantar os gafanhotos.'; return 1 }
  const label = (s, a, t) => t.kind === 'recolher' ? ['Recolhido: vem nevasca', 'cave'] : t.kind === 'fumaca' ? ['Fazendo fumaça na roça', 'fire'] : ['Saindo para o aberto', 'walk'];
  function desenha(ctx, s, vista) {
    if (!on(s) || !s.desastre) return; const T = s.frame; for (const f of s.desastre.fumo) if (vista(f.x, f.y)) { ctx.fillStyle = 'rgba(190,190,190,.35)'; for (let k = 0; k < 8; k++) ctx.fillRect(f.x - 12 + (k * 13) % 30, f.y - ((T * .4 + k * 11) % 60), 8, 6) }
    for (const d of s.desastre.L) { if (!vista(d.x, d.y)) continue; if (d.tipo === 'gafanhoto') { ctx.fillStyle = 'rgba(72,84,30,.75)'; const n = d.veio ? 150 : 25; for (let k = 0; k < n; k++) { const a = k * 2.4 + T * .02, r = d.r * ((k * 37 % 100) / 100); ctx.fillRect(d.x + r * cos(a), d.y + r * sin(a) * .8, 3, 2) } } else if (d.tipo === 'nevasca' && d.veio) { ctx.fillStyle = 'rgba(245,250,255,.7)'; for (let k = 0; k < 160; k++) ctx.fillRect(d.x - d.r + (k * 97 + T * 3) % (2 * d.r), d.y - d.r + (k * 61 + T * 2) % (2 * d.r), 3, 2) } else if (d.tipo === 'erupcao' && d.veio) { ctx.fillStyle = 'rgba(70,62,62,.5)'; for (let k = 0; k < 40; k++) ctx.fillRect(d.x - 60 + (k * 31) % 120, d.y - 20 - (T * .8 + k * 17) % 160, 14, 10); ctx.fillStyle = '#e8602c'; for (let k = 0; k < 14; k++) ctx.fillRect(d.x - 14 + k * 2, d.y - 8 - (T + k * 7) % 26, 4, 4) } }
  }
  return { on, KINDS, init, minute, options, finish, label, desenha, dureza, NOME, avisa };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Desastres', ordem: 112, mod: Desastres });
