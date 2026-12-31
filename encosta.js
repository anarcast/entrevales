/* encosta.js — O chão que escorre e as obras que o seguram (MV-19 e MV-20, #924 e #925; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §10, §19 e §20).
   Só no mundo novo com ladeira (cfg.mundo=2). cfg.encosta=0 desliga tudo; cfg.obrasChao=0 desliga só as obras.
     EROSÃO     chuva acima do comum em ladeira com pouca planta leva fertilidade para o lote de baixo e, no fim, para o rio. Nada some: o que sai dos lotes está em outro lote ou no leito.
     LEITO      rio com muita terra no fundo enche com menos chuva; a cheia lava parte e a espalha na várzea.
     SAL        regar no seco junta sal, que tira crescimento; chuva forte e chão com queda lavam.
     CAIR       encosta de 2 degraus, sem raiz e encharcada, primeiro racha (aviso), depois desce, com a roça e quem estiver ali. Neve funda com calor ou barulho vira avalanche.
     OBRAS      patamar segura terra e água; canteiro alto ergue a roça e deixa uma vala que aduba; dique guarda um trecho de várzea e joga a cheia rio abaixo; açude guarda chuva para a seca.
     SABER      a ideia vem de quem perdeu (terra, roça na cheia, colheita na seca) ou de ver a obra de outro. Quem escapou de um deslizamento passa a reconhecer a rachadura.
   Medidas em s.tot.en_*. */
var Encosta = (() => {
  'use strict';
  const { min, max, abs, hypot, floor, round } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['obrachao']), VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const on = s => !!s.world.novo && !!s.world.ladeira && s.cfg.encosta !== 0, obras = s => on(s) && s.cfg.obrasChao !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['en_' + k] = (t['en_' + k] || 0) + n };
  const alt = (s, c) => s.world.novo.degrauEm(c.x, c.y);
  function init(s) {
    if (!on(s)) return; const W = s.world; s.solo = { leito: new Map(), obras: [], serial: 0, baixo: new Map() }; for (const c of W.cells) { c.sal = 0; c.agua = 0 } for (const c of W.cells) if (c.arable) desceDe(s, c);
    // Sal tira crescimento; patamar, canteiro e açude seguram água na seca. Vale para tudo que já pergunta s.grow.
    const g = s.grow; s.grow = o => { const c = o.arable != null ? o : W.cellAt(o.x, o.y); let v = g(o); if (c.sal > .05) v *= 1 - .8 * min(1, c.sal); if (c.umido > s.frame && v < .9) v = min(.9, v * 1.25); return v }; W.growAt = s.grow;
  }
  // Para onde escorre: o vizinho mais baixo (guardado; refaz quando alguém muda a altura).
  function desceDe(s, c) { const W = s.world, h = alt(s, c); let b = null, bh = h; for (const [i, j] of VIZ) { const x = c.x + i * 48, y = c.y + j * 48; if (x < 0 || y < 0 || x > W.w || y > W.h) continue; const v = W.cellAt(x, y), q = v.arable ? alt(s, v) : h - 1; if (q < bh || !b && !v.arable && W.bank(v.x, v.y) < 26) { bh = q; b = v } } const r = b ? { b, dh: max(1, h - bh) } : null; s.solo.baixo.set(c.id, r); return r }
  // Leva terra: sai do que há agora e do que o lote tem de seu (c.base), senão a terra voltaria sozinha com o descanso.
  const tira = (c, x) => { x = min(x, c.base - .04, c.fert - .04); if (!(x > 0)) return 0; c.fert -= x; c.base -= x; return x }, ganha = (c, x) => { c.fert += x; c.base += x }, noLeito = (s, id, x) => s.solo.leito.set(id, (s.solo.leito.get(id) || 0) + x);
  const conta = s => s.world.cells.reduce((v, c) => v + c.base, 0) + [...s.solo.leito.values()].reduce((v, x) => v + x, 0);
  const raiz = c => cl((c.vegMax0 > 0 ? .35 * min(1, c.veg / (c.vegMax0 || 1)) : 0) + .7 * (c.copa || 0) + .45 * (c.moita || 0) + (c.crop ? .15 : 0));
  // ---------- Erosão ----------
  function escorre(s) {
    const W = s.world, S = s.solo, novo = []; for (const c of W.cells) {
      if (!c.arable) continue; const K = Climate.at(s, c.x, c.y), z = S.baixo.get(c.id), forte = max(0, K.rain - .45) * (K.event === 'tempestade' ? 3 : 1); c.agua = cl(c.agua * .8 + .45 * forte, 0, 2);
      if (c.sal > 0) c.sal = max(0, c.sal - .03 * max(0, K.rain - .45) * (z ? 2 : 1)); if (c.irrig > 0 && K.rain < .4) { c.sal = min(1, (c.sal || 0) + .012 * (.4 - K.rain) / .4 * (z ? .4 : 1)); if (c.sal > .1) tally(s, 'salgando') }
      if (!z || !forte) continue; const nu = 1 - raiz(c), x0 = min(.05, .012 * z.dh * forte * nu * nu * (c.patamar > .2 ? .12 : 1)) * c.fert; if (x0 < 1e-6) continue; const x = tira(c, x0); if (!x) continue; c.perdeu = (c.perdeu || 0) * .995 + x; tally(s, 'levou', x);
      if (z.b.arable) novo.push(z.b, x); else { const t = W.novo.trecho(z.b.x, z.b.y), id = t && t.borda < 60 ? t.s.R.id : -1; noLeito(s, id, x); tally(s, 'noRio', x) } }
    for (let i = 0; i < novo.length; i += 2) ganha(novo[i], novo[i + 1]);
  }
  // Leito raso: quanto a menos de chuva basta para o rio encher. estacoes.js pergunta.
  const leito = (s, id) => on(s) && s.solo ? min(.35, .05 * (s.solo.leito.get(id) || 0)) : 0;
  function lava(s, r) { const S = s.solo; if (!on(s) || !S) return; const v = .3 * (S.leito.get(r.id) || 0), L = r.lotes.filter(c => c.alagado); if (!v || !L.length) return; S.leito.set(r.id, S.leito.get(r.id) - v); for (const c of L) ganha(c, v / L.length) }
  // ---------- Deslizamento e avalanche ----------
  function cai(s) {
    const W = s.world, S = s.solo; for (const c of W.cells) {
      const z = S.baixo.get(c.id); if (!z || !c.arable || !(z.dh >= 2)) continue;
      if (c.racha) { if (c.agua < .35 || raiz(c) > .5) { c.racha = false; continue } if (s.rng() < .3) desliza(s, c, z.b); continue }
      if (c.agua > .75 && raiz(c) < .38 && !(c.patamar > .2) && s.rng() < .05 * (z.dh - 1)) { c.racha = true; tally(s, 'rachou') }
    }
    for (const c of W.cells) { const z = S.baixo.get(c.id); if (!(c.neve >= 2.4) || !z || z.dh < 2 || !z.b.arable) continue; const K = Climate.at(s, c.x, c.y), som = s.agents.some(a => a.task?.phase === 'work' && abs(a.x - c.x) < 140 && abs(a.y - c.y) < 140); if (raiz(c) > .5 || s.rng() > (K.temp > .28 ? .08 : 0) + (som ? .03 : 0)) continue; const v = c.neve - .5; c.neve = .5; z.b.neve = min(3, (z.b.neve || 0) + v); tally(s, 'avalanches'); atinge(s, z.b, 10 + 14 * s.rng(), 'avalanche'); s.emit('destroy', null, 'Uma avalanche desceu a encosta.', 0, z.b.x, z.b.y) }
  }
  function desliza(s, c, b) {
    { const donos = []; for (const q of [c, b]) if (q.crop && s.all[q.crop.planter]) donos.push(s.all[q.crop.planter]); if (typeof RelevoPoder!=='undefined') RelevoPoder.deslizou(s, c, b, donos) }
    c.racha = false; tally(s, 'deslizou'); const x = tira(c, .25 * c.fert); if (b.arable) ganha(b, x); else noLeito(s, -1, x); for (const q of [c, b]) { if (q.crop) { Lavoura.lost?.(s, q.crop.planter); q.crop = null } q.patamar = 0; q.moita = 0; if (q.veg) q.veg *= .3 }
    if (b.arable && typeof TerraMexida !== 'undefined' && TerraMexida.on(s)) TerraMexida.move(s, c, b); s.emit('destroy', null, 'Uma encosta sem raiz desceu com a chuva.', 0, c.x, c.y); atinge(s, b, 8 + 16 * s.rng(), 'deslizamento'); atinge(s, c, 4 + 8 * s.rng(), 'deslizamento');
  }
  function atinge(s, c, dano, causa) { for (const a of s.agents) { const d = max(abs(a.x - c.x), abs(a.y - c.y)); if (a.dead || d > 90 || a.dentro) continue; if (d < 30) { a.task = null; a.running = false; a.wait = 60; tally(s, 'atingidos'); Life.hurt(s, a, dano, causa) } if (!a.dead) { a.sabeRachadura = true; a.viuDano = min(6, (a.viuDano || 0) + 1) } } }
  // Quem sabe o que a rachadura quer dizer sai de cima dela.
  function foge(s) { for (const a of s.agents) { if (!a.sabeRachadura || a.dentro || !a.task || a.task.phase === 'walk') continue; const c = s.world.cellAt(a.x, a.y); if (!c.racha) continue; a.task = null; tally(s, 'saiuATempo') } }
  // ---------- Obras ----------
  const O = {
    patamar: { nome: 'um patamar na encosta', t: 1.1, dor: 'terra' }, canteiro: { nome: 'um canteiro alto com vala', t: .9, dor: 'cheia' }, dique: { nome: 'um dique', t: 1, dor: 'cheia', partes: 3 }, acude: { nome: 'um açude', t: 1.1, dor: 'seca', partes: 3 }
  };
  const meus = (s, a) => { const L = []; for (const u of a.claims?.keys?.() || []) { const c = s.objects.get(u); if (c?.arable) L.push(c) } for (const c of a.rocas || []) if (c.crop?.planter === a.id && !L.includes(c)) L.push(c); return L };
  function dores(s) {
    const R = new Map(); for (const c of s.world.cells) if (c.crop) { const a = s.all[c.crop.planter]; if (a && !a.dead) { if (!R.has(a)) R.set(a, []); R.get(a).push(c) } }
    for (const a of s.agents) { if (!a.adult) continue; const L = a.rocas = R.get(a) || [], D = a.dorChao ??= { terra: 0, cheia: 0, seca: 0 }; for (const k in D) D[k] *= .985; for (const c of L) { if ((c.perdeu || 0) > .02) D.terra += min(.3, 2 * c.perdeu); if (Climate.at(s, c.x, c.y).rain < .28) D.seca += .12 } if (!obras(s)) continue;
      for (const k in O) if (!a.sabeObra?.has(k)) { if (D[O[k].dor] > 1 && s.rng() < .04 * (s.cfg.innovation ?? 1) * (a.curiosity ?? .8) * min(2, D[O[k].dor])) sabe(s, a, k, true); else if (s.rng() < .1 * (a.curiosity ?? .8) && s.solo.obras.some(o => o.tipo === k && o.int > .2 && abs(o.x - a.x) < 100 && abs(o.y - a.y) < 100)) sabe(s, a, k, false) } }
  }
  const PORQUE = { terra: 'de ver a terra da roça descer com a chuva', cheia: 'depois de perder roça para a cheia', seca: 'depois de ver a roça secar' };
  function sabe(s, a, k, ideia) { (a.sabeObra ??= new Set()).add(k); tally(s, ideia ? 'ideias' : 'aprendeu'); if (ideia) s.emit('tinker', a.id, a.name + ' teve a ideia de fazer ' + O[k].nome + ', ' + PORQUE[O[k].dor] + '.', 1, a.x, a.y) }
  const obraEm = (s, k, x, y, r) => s.solo.obras.find(o => o.tipo === k && hypot(o.x - x, o.y - y) < r);
  function options(s, a, x) {
    if (!obras(s) || !a.adult || a.energy < 30 || Life.isNight(s) || !a.sabeObra?.size) return; const D = a.dorChao, L = a.rocas || [], pa = max(s.econ.toolTier(a, 'pick'), s.econ.toolTier(a, 'hoe')) ? 1 : 1.6, colhe = 2.4 * x.V.g * 3; // três colheitas nos próximos 25 minutos
    const quer = (k, site, v, mais) => { const t = O[k].t * pa * (mais?.obra ? .8 : 1); x.consider({ kind: 'obrachao', obra: k, site: { x: site.x, y: site.y, kind: 'spot', uid: 'obrachao' }, lote: site.uid, t, ...mais }, v - x.work(t) - x.travel(site)) };
    // Obra começada ou gasta de que a pessoa também se serve.
    for (const o of s.solo.obras) { if (o.int > .6 || !a.sabeObra.has(o.tipo) || hypot(o.x - a.x, o.y - a.y) > 320) continue; const n = L.filter(c => hypot(c.x - o.x, c.y - o.y) < o.r).length; quer(o.tipo, o, colhe * .2 * n + .35 * (a.solidarity ?? .5), { continua: o }); break }
    if (a.sabeObra.has('patamar')) { let b = null; for (const c of L) if (s.solo.baixo.get(c.id) && !(c.patamar > .4) && (!b || (c.perdeu || 0) > (b.perdeu || 0))) b = c; if (b) quer('patamar', b, colhe * (min(.5, 3 * (b.perdeu || 0)) + .08)) }
    if (a.sabeObra.has('canteiro') && typeof TerraMexida !== 'undefined' && TerraMexida.on(s)) { const c = L.find(c => (c.varzea || c.biome === 'pantano') && s.terra.M[c.id] < 1); if (c && vizinhoLivre(s, c)) quer('canteiro', c, colhe * (.3 * min(1, D.cheia) + .1) * c.fert) }
    if (a.sabeObra.has('dique')) { const V = L.filter(c => c.varzea); if (V.length && !obraEm(s, 'dique', V[0].x, V[0].y, 170)) quer('dique', V[0], colhe * .25 * min(1, D.cheia) * V.length / 3) }
    if (a.sabeObra.has('acude') && L.length && !obraEm(s, 'acude', L[0].x, L[0].y, 200)) { const z = s.solo.baixo.get(L[0].id); if (!z || z.dh < 2) quer('acude', L[0], colhe * .2 * min(1, D.seca) * L.length / 3) }
  }
  const vizinhoLivre = (s, c) => { for (const [i, j] of VIZ.slice(0, 4)) { const v = s.world.cellAt(c.x + i * 48, c.y + j * 48); if (v !== c && v.arable && !v.crop && !v.claims?.size && alt(s, v) > 1 && s.terra.M[v.id] > -2) return v } return null };
  function finish(s, a, t) {
    const k = t.obra, c = s.world.cellAt(t.site.x, t.site.y); if (typeof Social !== 'undefined') Social.record(s, a, 'build');
    if (t.continua) { const o = t.continua; if (!s.solo.obras.includes(o)) return 0; o.int = min(1, o.int + 1 / (O[k].partes || 1)); if (o.int > .95 && !o.pronta) { o.pronta = true; tally(s, 'pronta_' + k); s.emit('build', a.id, a.name + ' terminou ' + O[k].nome + '.', 1, o.x, o.y) } if (k === 'patamar') c.patamar = 1; a.detail = 'Trabalhou em ' + O[k].nome + '.'; tally(s, 'maos'); return 1 }
    if (k === 'canteiro') { const v = vizinhoLivre(s, c); if (!v) return 0; const planta = c.crop; if (!TerraMexida.move(s, v, c)) return 0; c.crop = planta; v.vala = true; c.canteiro = true } if (k === 'patamar') c.patamar = 1;
    const p = O[k].partes || 1, o = { uid: 'och' + ++s.solo.serial, tipo: k, x: c.x, y: c.y, lote: c.id, r: { patamar: 30, canteiro: 30, dique: 150, acude: 130 }[k], int: 1 / p, pronta: p === 1, q: 0, de: a.id }; s.solo.obras.push(o); tally(s, 'fez_' + k); s.emit('build', a.id, a.name + (p > 1 ? ' começou ' : ' fez ') + O[k].nome + '.', 1, c.x, c.y); a.detail = (p > 1 ? 'Começou ' : 'Fez ') + O[k].nome + '.'; return 1;
  }
  const label = (s, a, t) => [(t.continua ? 'Trabalhando em ' : 'Fazendo ') + O[t.obra].nome, 'build'];
  // Dique pronto guarda os lotes em volta até o rio passar de 1,6; acima disso rompe de uma vez.
  function guarda(s, r, c) { if (!obras(s) || !s.solo) return false; const o = s.solo.obras.find(o => o.tipo === 'dique' && o.pronta && o.int > .25 && hypot(o.x - c.x, o.y - c.y) < o.r); if (!o) return false; if (r.nivel > 1.2 + .4 * o.int) { o.int = 0; o.pronta = false; tally(s, 'diqueRompeu'); s.emit('destroy', null, 'A cheia rompeu um dique.', 1, o.x, o.y); return false } if (r.pai) r.pai.chega += .02; tally(s, 'loteGuardado'); return true }
  function gasta(s) {
    const W = s.world, S = s.solo; for (let i = S.obras.length - 1; i >= 0; i--) { const o = S.obras[i], c = W.cells[o.lote], K = Climate.at(s, o.x, o.y); o.int -= { patamar: .008, canteiro: .004, dique: .01, acude: .012 }[o.tipo] * (.4 + K.rain * (K.event === 'tempestade' ? 2 : 1));
      if (o.tipo === 'patamar') { c.patamar = o.int; if (K.rain > .3) c.umido = s.frame + 3 * FPM } else if (o.tipo === 'canteiro') { c.umido = s.frame + 2 * FPM; for (const [a, b] of VIZ.slice(0, 4)) { const v = W.cellAt(c.x + a * 48, c.y + b * 48); if (v.vala && c.N != null) { c.N = min(1.4, c.N + .01); break } } } else if (o.tipo === 'acude' && o.pronta) { o.q = cl(o.q + .25 * max(0, K.rain - .3) - .03 - .05 * max(0, K.temp - .6)); if (o.q > .1) for (const v of vizinhos(s, o)) v.umido = s.frame + 2 * FPM }
      if (o.int <= 0) { S.obras.splice(i, 1); tally(s, 'sumiu_' + o.tipo); if (o.tipo === 'patamar') { c.patamar = 0; const z = S.baixo.get(c.id); if (z?.b.arable && z.b.fert > .2) { const y = S.baixo.get(z.b.id), x = tira(z.b, .1 * z.b.fert); if (y?.b.arable) ganha(y.b, x); else noLeito(s, -1, x); tally(s, 'vizinhoSofreu') } } } }
  }
  const vizinhos = (s, o) => o.viz ??= s.world.cells.filter(c => c.arable && hypot(c.x - o.x, c.y - o.y) < o.r);
  function minute(s) { if (!on(s)) return; const V = s.terra?.serialAltura || 0; if (s.solo.vAlt !== V) { s.solo.vAlt = V; for (const c of s.world.cells) if (c.arable) desceDe(s, c) } escorre(s); cai(s); foge(s); dores(s); gasta(s); s.tot.en_obras = s.solo.obras.length }
  function desenha(ctx, s, vista) {
    if (!on(s) || !s.solo) return; for (const c of s.world.cells) if (c.racha && vista(c.x, c.y)) { ctx.fillStyle = '#3a2618'; for (let k = 0; k < 9; k++) ctx.fillRect(round(c.x - 20 + k * 4.5), round(c.y + 4 * Math.sin(k * 2.1 + c.id)), 5, 2) } else if (c.sal > .25 && vista(c.x, c.y)) { ctx.globalAlpha = .5 * min(1, c.sal); ctx.fillStyle = '#f3efe2'; for (let k = 0; k < 14; k++) ctx.fillRect(c.x - 22 + (k * 17 + c.id * 5) % 42, c.y - 22 + (k * 29 + c.id * 3) % 42, 3, 2); ctx.globalAlpha = 1 }
    for (const o of s.solo.obras) { if (!vista(o.x, o.y)) continue; const x = round(o.x), y = round(o.y); ctx.globalAlpha = .45 + .55 * cl(o.int); if (o.tipo === 'patamar') for (let k = 0; k < 3; k++) { ctx.fillStyle = '#6b4a2c'; ctx.fillRect(x - 23, y - 12 + k * 15, 46, 4); ctx.fillStyle = '#d8bd86'; ctx.fillRect(x - 23, y - 14 + k * 15, 46, 2) } else if (o.tipo === 'canteiro') { ctx.strokeStyle = '#4f9fb5'; ctx.lineWidth = 3; ctx.strokeRect(x - 22, y - 22, 44, 44) } else if (o.tipo === 'dique') { ctx.fillStyle = '#6b4a2c'; ctx.fillRect(x - 60, y + 20, 120, 7); ctx.fillStyle = '#a9824f'; ctx.fillRect(x - 60, y + 18, 120, 3) } else { ctx.fillStyle = '#6b4a2c'; ctx.beginPath(); ctx.ellipse(x, y + 34, 26, 13, 0, 0, 6.2832); ctx.fill(); ctx.fillStyle = o.q > .1 ? '#3d93b8' : '#9a7a52'; ctx.beginPath(); ctx.ellipse(x, y + 34, 22, 10, 0, 0, 6.2832); ctx.fill() } } ctx.globalAlpha = 1;
  }
  return { on, conta, KINDS, O, init, minute, options, finish, label, leito, lava, guarda, desenha };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Encosta', ordem: 97, mod: Encosta });
