/* tampa.js — Tampar, derrubar a boca e reabrir cavernas (CV-8, #558; SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE §8).
   Só com cavernas escassas e posse física (cavernasEscassas=1 e cavernaPosse=1). c.closed = {modo:'tampa'|'queda', por, desde, motivo, falta, pedra, quem}.
   TAMPAR: 3 pedras, que ficam na própria caverna (c.stock.s) e voltam ao reabrir. DERRUBAR: picareta, mais trabalho e risco de se ferir.
   FICA LÁ: bens, mortos e quem estiver dentro (a.preso = caverna). Preso só cava, descansa, dorme e come o que tem ou o que há ali. Quem morava e estava fora acampa.
   MOTIVOS, cada um calculado por quem decide: 'urso' (prender o que hiberna perto de casa), 'esconder' (bens numa caverna sua onde não mora),
   'negar' (abrigo de um inimigo) e 'sepultar' (parente que morreu ali). 'Evitar acidente' espera os riscos da CV-7 (#557), e o ar também.
   TRANCAR GENTE é agressão grave: rancor de quem ficou preso, dos parentes e do grupo; rixa entre grupos; se alguém morre preso, quem fechou é o matador.
   REABRIR: 'cavar', de dentro ou de fora. Queda pede muito trabalho, e sozinho rende um terço. Quem sabe do bloqueio: testemunhas, quem morava e quem passa perto.
   ADAPTADO: ninguém começa tarefa numa caverna fechada, mesmo sem ter visto o bloqueio (evita viagem perdida). Urso trancado segue hibernando até reabrirem.
   cfg.tamparCavernas=0 desliga. Medidas: s.tot.tampa_<motivo>, tampaQueda, tampaPresos, tampaMortos, tampaReaberta. */
var Tampa = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, PEDRA = 3, OUVE = 140, VE = 480;
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y), tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const KINDS = new Set(['tampar', 'derrubar', 'cavar']);
  const on = s => s.cfg.cavernasEscassas === 1 && s.cfg.tamparCavernas !== 0 && CavernaUso.on(s);
  const fechada = c => c?.kind === 'cave' && !!c.closed;
  const mora = (s, c) => s.agents.filter(b => b.cave === c);
  const dentro = (s, c) => s.agents.filter(b => b.dentro?.caverna === c);
  const presos = (s, c) => s.agents.filter(b => b.preso === c);
  // Tarefa que esbarra num bloqueio: preso só faz o que cabe ali; de fora não se alcança caverna fechada nem quem está nela.
  function barra(a, o) {
    if (a.preso) return !(o.kind === 'cavar' && o.site === a.preso || (o.kind === 'sleep' || o.kind === 'rest' || o.kind === 'pause') && (!o.site || o.site === a.preso));
    return fechada(o.site) && o.kind !== 'cavar' || !!o.site?.preso;
  }
  const riqueza = (c, V) => { let v = 0; for (const [k, n] of Object.entries(c.stock)) { const q = n - (k === 's' ? c.closed?.pedra || 0 : 0); if (q > .05) v += (V[k] || .2) * min(3, q) } return v };
  // ---------- por que fechar ----------
  function motivo(s, a, c, ctx) {
    const gente = mora(s, c), la = dentro(s, c), casa = dist(a.cave, c), out = [];
    if (!gente.length && !la.length) {
      const viu = typeof Gruta !== 'undefined' ? Gruta.sabe(a, c)?.urso : null;
      if (c.status === 'hibernating' && casa < 450 && (viu != null && s.frame - viu < 120 * FPM || dist(a, c) < 110))
        out.push(['urso', 1.6 * (1.3 - (a.boldness ?? .5)) * (1 + .25 * min(4, a.kids?.length || 0)) + .15 * min(6, ctx.food || 0)]);
      const dono = Social.owner(s, c);
      if (!c.status && dono?.id === a.id && a.cave !== c) out.push(['esconder', .6 * riqueza(c, ctx.V) * min(1, .15 + (a.threat || 0) + .2 * min(3, a.grudge.size))]);
      if (!c.status && a.cave !== c) for (const g of s.graves) if (g.id != null && dist(g, c) < 26 && Life.kin(a, s.all[g.id])) { out.push(['sepultar', 2.2 * (a.solidarity ?? .5) + 1]); break }
    }
    if (!c.status && !gente.includes(a) && !la.includes(a)) {
      let odio = 0; for (const b of gente) odio = max(odio, a.grudge.get(b.id) || 0);
      if (odio > 1.2) {
        // Quem está de fora vê ou ouve quem está dentro só de perto.
        const v = dist(a, c) < OUVE ? la : []; let pena = 0;
        for (const b of v) pena += (a.grudge.get(b.id) || 0) > 1.2 ? -.4 : (b.adult ? 2 : 4) * (.3 + (a.solidarity ?? .5));
        out.push(['negar', .7 * min(6, odio) * (.4 + (a.boldness ?? .5)) - .8 * (a.solidarity ?? .5) - pena]);
      }
    }
    return out.sort((x, y) => y[1] - x[1])[0];
  }
  // ---------- por que reabrir ----------
  function resgate(a, l) {
    let v = 0;
    for (const b of l) v += (Life.kin(a, b) ? 6 : max(4 * (a.ties.get(b.id) || 0), a.group >= 0 && a.group === b.group ? 1.5 : .8 * (a.solidarity ?? .5))) - 1.5 * (a.grudge.get(b.id) || 0);
    return min(10, v);
  }
  const ritmo = (s, a, c) => (a.strength || 1) * (1 + .4 * s.econ.toolTier(a, 'pick')) * (c.closed.modo === 'queda' && ![...c.closed.quem].some(([id, f]) => id !== a.id && s.frame - f < 3 * FPM) ? .35 : 1);
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.pregnant || a.preso) return;
    if (s.frame < (a.tampaAt || 0)) return; a.tampaAt = s.frame + FPM / 2;
    const pedra = CavernaUso.available(a, 's') >= PEDRA, pic = s.econ.toolTier(a, 'pick') > 0;
    for (const c of s.world.caves) {
      if (c.dead || dist(a, c) > VE) continue;
      if (c.closed) {
        if (!a.tampas?.has(c.uid)) continue;
        const F = c.closed, l = dist(a, c) < OUVE || a.tampas.get(c.uid) ? presos(s, c) : [], meu = F.por === a.id && s.frame - F.desde < 20 * FPM;
        let v = resgate(a, l);
        if (!meu) v += (Social.owner(s, c)?.id === a.id ? .5 * riqueza(c, ctx.V) : 0) + (a.cave.camp && !mora(s, c).length ? .8 : 0);
        if (c.status === 'hibernating') v -= 3;
        v -= ctx.access(c).cost + ctx.travel(c) + ctx.work(.6) * min(4, max(1, F.falta / (.6 * ritmo(s, a, c))));
        if (v > 0) ctx.consider({ kind: 'cavar', site: c, t: .6 }, v);
        continue;
      }
      if (!pedra && !pic) continue;
      const m = motivo(s, a, c, ctx); if (!m) continue;
      const v = m[1] - ctx.access(c).cost - ctx.travel(c);
      if (pedra) ctx.consider({ kind: 'tampar', site: c, t: .7, motivo: m[0] }, v - ctx.work(.7) - PEDRA * (ctx.V.s || .2) * .5);
      if (pic) ctx.consider({ kind: 'derrubar', site: c, t: 1.2, motivo: m[0] }, 1.15 * v - ctx.work(1.2) - .8 * (1 - .5 * (a.boldness ?? .5)));
    }
  }
  // Quem está preso só escolhe entre cavar e descansar (economy.js choose).
  function escolhe(s, a) {
    const c = a.preso, aqui = { x: a.x, y: a.y }, base = { t: 0, dest: aqui, main: true };
    if (!a.adult || !Life.canWork(a) || a.energy < 12) return Life.isNight(s) ? { ...base, kind: 'sleep', site: null, dur: Life.untilMorning(s) } : { ...base, kind: 'rest', site: null, dur: 60 };
    if (a.stamina != null && a.stamina < 15) return { ...base, kind: 'pause', site: null, dur: 90 };
    return { ...base, kind: 'cavar', site: c, t: .6, dur: 100, q: 1 };
  }
  // Tarefa vinda de fora da escolha (fila, resposta a ataque): barra também. true = a pessoa espera este quadro.
  function segura(s, a, solta) {
    if (a.preso && a.preso.closed == null) a.preso = null;
    const t = a.task; if (!t || !barra(a, t)) return false;
    if (t.kind === 'deliver' && t.parcel) for (const [r, n] of Object.entries(t.parcel.goods)) a.stock[r] += s.econ.draw(a.carry, r, n);
    solta(s, a, t); a.task = null; a.queue.length = 0; a.wait = 12; a.walking = false; return true;
  }
  // ---------- fechar ----------
  function acampa(s, c, l) {
    if (!l.length) return;
    const W = s.world, h = l.find(a => a.adult) || l[0]; let p = { x: h.x, y: h.y };
    for (let i = 0; i < 12; i++) { const g = (h.id + i) * 2.39996, x = c.x + Math.cos(g) * 110, y = c.y + Math.sin(g) * 110; if (x > 30 && x < W.w - 30 && y > 45 && y < W.h - 30 && W.bank(x, y) > 20 && !W.blockAt(x, y, null, 1)) { p = { x, y }; break } }
    const camp = { ...p, id: -(s.all.length + W.camps.length + 1), uid: 'tampa' + s.frame + '_' + h.id, kind: 'cave', type: 'camp', camp: true, stock: s.econ.bag(), level: 0, owner: h, abandoned: false };
    W.camps.push(camp); s.register(camp); for (const a of l) a.cave = camp;
  }
  function culpa(s, a, l) {
    const g = new Set();
    for (const b of l) {
      Conduct.attacked(s, a, b, b); b.threat = max(b.threat || 0, 1);
      for (const w of s.agents) if (w !== a) { const f = w === b ? 2 : Life.kin(w, b) ? 1.5 : w.group >= 0 && w.group === b.group ? .6 : 0; if (f && (w === b || w.tampas?.has(b.preso.uid))) { Social.grudge(w, a.id, f); Social.observe(s, w, a.id, false, f) } }
      if (a.group >= 0 && b.group >= 0 && a.group !== b.group) g.add(b.group);
    }
    for (const x of g) { const k = Social.key2(a.group, x); s.feuds.set(k, (s.feuds.get(k) || 0) + 1.5) }
  }
  function fecha(s, a, t) {
    const c = t.site; if (c.closed || c.dead || c.camp || dist(a, c) > 60) return 0;
    let pedra = 0;
    if (t.kind === 'tampar') { if (CavernaUso.available(a, 's') < PEDRA) return 0; pedra = s.econ.use(a, 's', PEDRA); c.stock.s += pedra }
    else { if (!(s.econ.toolTier(a, 'pick') > 0)) return 0; s.econ.wearTool(s, a, 'pick', .5); if (s.rng() < .15) Life.hurt(s, a, 6 + 14 * s.rng(), 'desabamento'); if (a.dead) return 0 }
    const l = dentro(s, c).filter(b => b !== a), queda = t.kind === 'derrubar';
    c.closed = { modo: queda ? 'queda' : 'tampa', por: a.id, desde: s.frame, motivo: t.motivo, falta: queda ? 8 : 1.5, pedra, quem: new Map() };
    s.tampaN = (s.tampaN || 0) + 1;
    for (const b of l) { b.preso = c; if (b.task) { s.release?.(b, b.task); b.task = null } b.queue.length = 0; b.x = b.px = c.x; b.y = b.py = c.y; saber(b, c, true) }
    const fora = mora(s, c).filter(b => !b.preso); for (const b of fora) saber(b, c, l.length > 0);
    for (const b of s.agents) if (dist(b, c) < OUVE + 15) saber(b, c, l.length > 0);
    acampa(s, c, fora);
    tally(s, 'tampa_' + t.motivo); if (queda) tally(s, 'tampaQueda');
    if (l.length) { tally(s, 'tampaPresos', l.length); culpa(s, a, l) }
    const POR = { urso: ' para prender o urso que dorme ali', esconder: ' para esconder o que guarda ali', negar: ' para negar abrigo a um inimigo', sepultar: ' como sepultura' }[t.motivo] || '';
    s.emit(l.length ? 'attack' : 'build', a.id, a.name + (queda ? ' derrubou a boca de uma caverna' : ' tampou uma caverna com pedras') + POR + (l.length ? ', com ' + l.length + (l.length > 1 ? ' pessoas presas' : ' pessoa presa') + ' dentro' : '') + '.', l.length || 1, c.x, c.y);
    a.detail = (queda ? 'Derrubou a boca de uma caverna' : 'Tampou uma caverna') + POR + '.'; return 1;
  }
  // Desabamento natural (riscos.js): o mesmo bloqueio, sem culpado.
  function desaba(s, c) {
    if (c.closed) return;
    const l = dentro(s, c);
    c.closed = { modo: 'queda', por: null, desde: s.frame, motivo: 'queda', falta: 8, pedra: 0, quem: new Map() }; s.tampaN = (s.tampaN || 0) + 1;
    for (const b of l) { b.preso = c; if (b.task) { s.release?.(b, b.task); b.task = null } b.queue.length = 0; b.x = b.px = c.x; b.y = b.py = c.y; saber(b, c, true) }
    for (const b of s.agents) if (dist(b, c) < OUVE + 15) saber(b, c, l.length > 0);
    acampa(s, c, mora(s, c).filter(b => !b.preso));
  }
  const saber = (a, c, gente) => { (a.tampas ??= new Map()).set(c.uid, gente) };
  function abre(s, c, a) {
    const l = presos(s, c), F = c.closed; c.closed = null; s.tampaN = max(0, s.tampaN - 1);
    for (const b of l) { b.preso = null; if (b.task) { s.release?.(b, b.task); b.task = null } if (a && a !== b && a.id !== F.por && dist(a, c) < 60) for (const id of F.quem.keys()) if (id !== b.id && id !== F.por) Social.observe(s, b, id, true, 1.5) }
    for (const b of s.agents) b.tampas?.delete(c.uid);
    tally(s, 'tampaReaberta'); s.emit('build', a?.id ?? null, (a?.name || 'Alguém') + ' reabriu uma caverna' + (l.length ? ' e soltou quem estava preso' : '') + '.', max(1, l.length), c.x, c.y);
  }
  function finish(s, a, t) {
    if (t.kind !== 'cavar') return fecha(s, a, t);
    const c = t.site, F = c.closed; if (!F || a.preso !== c && dist(a, c) > 60) return 0;
    F.falta -= t.t * ritmo(s, a, c); F.quem.set(a.id, s.frame); if (s.econ.toolTier(a, 'pick') > 0) s.econ.wearTool(s, a, 'pick', .2);
    a.detail = 'Cavou o bloqueio de uma caverna.'; if (F.falta <= 0) abre(s, c, a); return 1;
  }
  const label = (s, a, t) => t.kind === 'cavar' ? [a.preso ? 'Preso na caverna, cavando a saída' : 'Desobstruindo uma caverna', 'mine'] : t.kind === 'tampar' ? ['Tampando uma caverna', 'build'] : ['Derrubando a boca de uma caverna', 'mine'];
  // Quem morre preso morre por mão de quem fechou.
  function culpado(s, a) { const p = s.all[a.preso?.closed?.por]; tally(s, 'tampaMortos'); return p && p !== a && !p.dead ? p : null }
  function minute(s) {
    if (!s.tampaN) return;
    for (const c of s.world.caves) {
      if (!c.closed) continue;
      const l = presos(s, c);
      for (const a of l) {
        for (const id of a.kids || []) { const k = s.all[id]; if (k && !k.dead && !k.preso && !k.adult && dist(k, c) < 12) k.preso = c } // quem nasce ali
        if (a.cave !== c) { let q = .5 - s.econ.foodOf(a.stock); for (const k of s.econ.FOOD) { if (q <= .05) break; const n = min(q, c.stock[k] || 0); if (n > 0) { a.stock[k] += s.econ.draw(c.stock, k, n); q -= n } } }
      }
      for (const a of s.agents) if (!a.preso && a.adult && dist(a, c) < OUVE) saber(a, c, l.length > 0);
    }
  }
  // Pedras na boca: pilha arrumada na tampa, entulho mais largo na queda; some aos poucos enquanto cavam.
  function desenhar(ctx, c) {
    const q = c.closed.modo === 'queda', n = Math.ceil((q ? 14 : 9) * max(.25, min(1, c.closed.falta / (q ? 8 : 1.5)))), X = Math.round(c.x), Y = Math.round(c.y), COR = ['#8b8f96', '#74777e', '#a0a4aa', '#676a70'];
    for (let i = 0; i < n; i++) {
      const l = q ? 5 : 3, f = Math.floor(i / l), k = i % l, d = q ? (i * 7 % 3) - 1 : 0, w = q ? 4 + i % 3 : 6;
      const x = X - l * 3 + k * 6 + (f % 2 ? 2 : 0), y = Y - 3 - f * 5 + d;
      ctx.fillStyle = '#3f4146'; ctx.fillRect(x, y, w + 1, 6); ctx.fillStyle = COR[(i * 5 + f) % 4]; ctx.fillRect(x, y, w, 5); ctx.fillStyle = '#c2c6cb'; ctx.fillRect(x + 1, y, w - 3, 1);
    }
  }
  function summary(s) { const t = s.tot || {}, r = {}; for (const m of ['urso', 'esconder', 'negar', 'sepultar']) r[m] = t['tampa_' + m] || 0; return { fechadas: s.world.caves.filter(c => c.closed).length, presos: s.agents.filter(a => a.preso).length, motivos: r, quedas: t.tampaQueda || 0, trancados: t.tampaPresos || 0, mortos: t.tampaMortos || 0, reabertas: t.tampaReaberta || 0 } }
  return { KINDS, on, fechada, barra, motivo, options, escolhe, segura, desaba, finish, label, culpado, minute, desenhar, summary, presos };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Tampa', ordem: 262, mod: Tampa });
