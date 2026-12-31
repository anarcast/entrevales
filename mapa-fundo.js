/* mapa-fundo.js — RF-22 (#739): o mapa de quem planeja o fundo.
   Cada membro de um fundo guarda o que VIU, por pedaço de terra de 200 px (a.vistos): quanto havia de cada bem, quando, e quem estava ali.
   Nada disto lê o mundo à distância: só entra no mapa o que alguém viu (até 140 px) ou ouviu, com data, autor e quantas bocas passou.
     1. CONTAR: em conversa, membros do mesmo fundo contam o que sabem; quase tudo a quem junta o mapa (o planejador ou, sem ele, quem lidera o grupo), pouco aos outros. Quem achou muito de algo e tem pouca solidariedade, ou mágoa de quem ouve,
        ESCONDE. Se outro contar o mesmo lugar e disser que o viu ali, quem ouve descobre e confia menos nele.
     2. ONDE BUSCAR: a ordem do fundo passa a levar um lugar do mapa. Longe dali, o encarregado só tem a palavra do mapa: vai (idaMapa) e confere.
        Se havia, colhe ali; se o mapa era velho, perdeu a viagem, confia menos no mapa, e a notícia do vazio volta por conversa.
     3. ONDE CONSTRUIR e PARA ONDE EXPANDIR: quem planeja escolhe um pedaço perto e um longe pelo que sabe; quem ouviu dele tende a construir e a morar ali.
        A ferraria do grupo procura minério pelo mapa, e não pela verdade.
     4. PEDIR QUE VEJAM: quem planeja pede a alguém ao lado que vá ver o pedaço vazio (ou mais velho) mais próximo do fundo.
   Sem s.rng. cfg.mapaFundo=0 desliga tudo. Medidas: s.tot.mapa* . */
var MapaFundo = (() => {
  'use strict';
  const FPM = 120, B = 200, VE = 140, CAP = 60, MEIA = 8, KINDS = new Set(['idaMapa', 'verLugar']);
  const OBRA = new Set(['found', 'digwell', 'buildsmithy', 'buildarchive', 'digditch', 'plan']), CRESCE = new Set(['settle', 'claimland', 'plant', 'migrate']);
  const COLHE = new Set(['gather', 'mine', 'extract']);
  const PESO = { f: 1, w: .7, s: .5, agua: .8, solo: .8 };
  const on = s => s.cfg.mapaFundo !== 0 && s.cfg.councils !== 0 && s.cfg.councils !== false;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), idade = (s, r) => Math.max(0, (s.frame - r.f) / FPM), frescor = (s, r) => Math.pow(.5, idade(s, r) / MEIA);
  const conta1 = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const bloco = (s, x, y) => Math.floor(y / B) * Math.ceil(s.world.w / B) + Math.floor(x / B);
  const centro = (s, b) => { const n = Math.ceil(s.world.w / B); return { x: Math.min(s.world.w - 30, (b % n + .5) * B), y: Math.min(s.world.h - 40, (Math.floor(b / n) + .5) * B) } };
  const fundoDe = (s, a) => { const f = a.fund != null ? s.world.funds[a.fund] : null, C = f?.built ? s.cons?.F?.[f.id] : null; return C?.mem?.has(a.id) ? { f, C } : null };
  const nivel = q => q >= 6 ? 2 : q >= .6 ? 1 : 0;

  // ---------- Ver ----------
  // Fontes do mundo repartidas por pedaço, uma vez por minuto (só para não percorrer o mundo inteiro por pessoa).
  function fontes(s) {
    if (s.mapaFontes?.tick === s.tick) return s.mapaFontes.m; const m = new Map(), W = s.world;
    const poe = (o, r) => { const b = bloco(s, o.x, o.y); let l = m.get(b); if (!l) m.set(b, l = []); l.push([o, r]) };
    for (const t of W.trees) if (!t.removed && !(t.regrow > 0) && !(t.burning > 0) && t.stock >= .08) poe(t, t.type === 'fruit' ? 'f' : 'w');
    for (const r of W.rocks || []) if (!r.removed && r.stock >= .1) poe(r, 's'); for (const d of W.deposits || []) if (d.stock >= .25) poe(d, d.res);
    s.mapaFontes = { tick: s.tick, m }; return m;
  }
  // O que se vê de onde se está. Nada visto de um bem é notícia também: o pedaço fica com zero daquele bem.
  function ve(s, a, quem = null) {
    const W = s.world, b0 = bloco(s, a.x, a.y), n = Math.ceil(W.w / B), F = fontes(s), R = {};
    for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) for (const [o, r] of F.get(b0 + dy * n + dx) || []) {
      const d = dist(a, o); if (d > VE || o.stock < .08 || o.regrow > 0 || o.removed) continue; const e = R[r] ??= { n: 0, x: o.x, y: o.y, m: 0 }; e.n += o.stock; if (o.stock > e.m) { e.m = o.stock; e.x = o.x; e.y = o.y }
    }
    const H = {}; for (const r in R) { const q = nivel(R[r].n); if (q) H[r] = { q, x: Math.round(R[r].x), y: Math.round(R[r].y) } }
    if (Math.abs(a.x - W.river(a.y)) < VE) H.agua = { q: 2, x: Math.round(a.x), y: Math.round(a.y) };
    const c = W.cellAt(a.x, a.y); if (c?.arable && c.fert > .55) H.solo = { q: c.fert > .8 ? 2 : 1, x: c.x, y: c.y };
    const velho = a.vistos?.get(b0), r = { b: b0, f: s.frame, autor: a.id, via: a.id, h: 0, R: H, quem: quem || s.agents.filter(p => p !== a && !p.dead && p.adult && p.fund === a.fund && dist(p, a) < VE).slice(0, 4).map(p => p.id) };
    if (velho && velho.via !== a.id && idade(s, velho) <= 10) confere(s, a, velho, H);
    guarda(a, r); return r;
  }
  function guarda(a, r) { const M = a.vistos ??= new Map(); M.delete(r.b); M.set(r.b, r); if (M.size > CAP) M.delete(M.keys().next().value) }
  // Quem confere com os olhos o que outro contou sabe se a fonte presta.
  function confere(s, a, r, H) {
    if (typeof InfoBusca === 'undefined') return; const K = Object.keys(r.R).filter(k => k !== 'agua' && k !== 'solo'); if (!K.length) return;
    InfoBusca.judge(s, a, 'lugar', 'pessoa:' + r.via, K.filter(k => H[k]).length / K.length, 1 / (1 + idade(s, r)));
  }

  // ---------- Contar ----------
  // Quem junta o mapa: o planejador do fundo; sem ele, quem lidera o grupo do fundo, se também o usa. Ninguém é nomeado só para isto.
  function guia(s, f, C) { const p = s.all[C.planner]; if (p && !p.dead) return p; const g = s.groups.find(g => g.id === f.group), l = g && s.all[g.leader]; return l && !l.dead && C.mem.has(l.id) ? l : null }
  // Achado bom, de primeira mão: o que se perde contando pesa mais para quem pensa pouco nos outros ou guarda mágoa de quem planeja.
  function esconde(s, a, p, r) {
    if (r.autor !== a.id || !Object.entries(r.R).some(([k, e]) => e.q === 2 && s.econ.GOODS[k])) return false;
    return (a.grudge?.get(p.id) || 0) > 1 || (a.solidarity ?? .5) < .35 && !(a.kin || []).includes?.(p.id);
  }
  function fala(s, a, p, max = 6) { // a conta a p
    let n = 0; for (const r of [...(a.vistos?.values() || [])].reverse()) {
      if (n >= max) break; if (idade(s, r) > 30 || r.h >= 4) continue;
      if (esconde(s, a, p, r)) { const E = a.mapaEsc ??= new Map(); if (!E.has(r.b)) conta1(s, 'mapaEscondeu'); E.set(r.b, s.frame); if (E.size > 20) E.delete(E.keys().next().value); continue }
      const v = p.vistos?.get(r.b); if (v && v.f >= r.f) continue;
      if (v && v.via !== p.id && v.via !== a.id && r.f - v.f <= 10 * FPM) confere(s, p, v, r.R);
      guarda(p, { ...r, via: a.id, h: r.h + 1 }); n++; conta1(s, 'mapaContado');
      for (const id of r.quem || []) { // "fulano estava lá": e fulano não tinha dito nada
        const q = s.all[id]; if (!q || q.dead || q === p || q === a || !((q.mapaEsc?.get(r.b) ?? -1) >= 0)) continue;
        q.mapaEsc.delete(r.b); Social.observe(s, p, q.id, false, .5); conta1(s, 'mapaEscondidoDescoberto');
        s.emit?.('rule', p.id, p.name + ' soube que ' + q.name + ' tinha achado um lugar bom e não contou.', 1, p.x, p.y);
      }
    }
  }
  function conta(s, a, b) {
    if (!on(s) || a.dead || b.dead || !a.adult || !b.adult || a.fund == null || a.fund !== b.fund) return;
    const F = fundoDe(s, a); if (!F || !F.C.mem.has(b.id) || Lang.intel(a, b) < .35) return; const G = guia(s, F.f, F.C);
    for (const [x, p] of [[a, b], [b, a]]) {
      if (Social.rel(p, x.id) >= .25) fala(s, x, p, p === G ? 6 : 2); // a quem junta o mapa conta-se tudo; a um companheiro, de passagem
      if (p === G && F.C.mapa && Social.rel(x, p.id) >= .25) x.mapaSabe = { ...F.C.mapa, fundo: F.f.id, por: p.id, ouviu: s.frame }; // e quem planeja diz onde quer casa e obra
    }
  }

  // ---------- Decidir ----------
  const fe = a => { const m = a.mapaFe; return m ? 2 * (1 + m.ok) / (2 + m.ok + m.ruim) : 1 }; // o que se aprendeu indo aonde o mapa mandou: 1 sem experiência
  const confia = (s, p, r) => r.via === p.id || typeof InfoBusca === 'undefined' ? 1 : InfoBusca.trust(s, p, 'lugar', 'pessoa:' + r.via) * 2;
  const vale = (s, p, r, k) => r.R[k] ? (r.R[k].q === 2 ? 1 : .45) * frescor(s, r) * Math.min(1.3, confia(s, p, r)) : 0;
  // Lugar que acompanha a ordem: o melhor que quem planeja conhece, descontada a distância e quem já foi mandado para lá.
  function lugar(s, C, a, good) {
    if (!on(s)) return null; const P = s.all[C.planner] && !s.all[C.planner].dead ? s.all[C.planner] : a; // na rodada entre todos, cada um usa o que sabe
    let best = null, bv = .12;
    const G = C.mapaMandados?.tick === s.tick ? C.mapaMandados : (C.mapaMandados = { tick: s.tick, n: {} });
    for (const r of P.vistos?.values() || []) {
      const v0 = vale(s, P, r, good); if (!v0) continue; const e = r.R[good], v = v0 / (1 + .35 * (G.n[r.b + good] || 0)) - .0009 * dist(a.cave || a, e); if (v > bv) { bv = v; best = { b: r.b, r: good, x: e.x, y: e.y, q: e.q, f: r.f, autor: r.autor, via: r.via, h: r.h, por: P.id, v: v0 } }
    }
    if (best) { G.n[best.b + good] = (G.n[best.b + good] || 0) + 1; conta1(s, 'mapaOrdens') } return best;
  }
  const soma = (s, p, r) => Object.keys(r.R).reduce((v, k) => v + (PESO[k] ?? (s.econ.GOODS[k] ? .4 : 0)) * vale(s, p, r, k), 0);
  function escolhe(s, f, C, P) {
    let obra = null, vo = .8, cresce = null, vc = 0, perto = 0, n = 0; const L = [];
    for (const r of P.vistos?.values() || []) { const c = centro(s, r.b), d = dist(c, f), v = soma(s, P, r); L.push([r, c, d, v]); if (d <= 300) { perto += v; n++ } }
    perto = n ? perto / n : 0;
    for (const [r, c, d, v] of L) {
      if (d <= 320 && d > 60 && v - d * .001 > vo) { vo = v - d * .001; obra = { r, c } }
      if (d > 320 && d <= 950 && v - perto - .0008 * d > Math.max(.3, vc)) { vc = v - perto - .0008 * d; cresce = { r, c } }
    }
    const faz = x => { if (!x) return null; const K = Object.keys(x.r.R).sort((p, q) => vale(s, P, x.r, q) - vale(s, P, x.r, p)), e = x.r.R[K[0]]; return { b: x.r.b, x: Math.round((x.c.x + e.x) / 2), y: Math.round((x.c.y + e.y) / 2), tem: K.slice(0, 3), f: x.r.f, autor: x.r.autor } };
    C.mapa = obra || cresce ? { obra: faz(obra), cresce: faz(cresce) } : null;
  }
  // Empurrão para quem ouviu: colher onde se foi ver, construir no lugar escolhido, morar e plantar para onde se quer crescer.
  function peso(s, a, o) {
    if (!o.site || o.site.x == null || KINDS.has(o.kind)) return 0; const i = a.mapaIda, m = a.mapaSabe, l = a.planOrder?.lugar, p = a.mapaPedido;
    if (COLHE.has(o.kind)) {
      const r = o.r || o.site.res || (o.site.kind === 'rock' ? 's' : o.site.type === 'fruit' ? 'f' : 'w');
      if (i && i.ate > s.frame && r === i.r && dist(i, o.site) < 160) return .3; if (l && a.planOrder.until > s.frame && r === l.r && dist(l, o.site) < 160 && dist(l, a) <= VE) return .3 * fe(a);
    }
    if (p && p.ate > s.frame && dist(p, o.site) < VE) return .4 * (a.solidarity ?? .5); // tendo o que fazer lá perto, aproveita e olha
    if (!m || m.fundo !== a.fund || s.frame - m.ouviu > 20 * FPM) return 0;
    if (m.obra && OBRA.has(o.kind) && dist(m.obra, o.site) < 160) return .25 * fe(a);
    if (m.cresce && CRESCE.has(o.kind) && dist(m.cresce, o.site) < 220) return .25 * fe(a); return 0;
  }
  // Minério para a ferraria: quem é de fundo com quem planeja escolhe pelo que ouviu ou viu; sem notícia nenhuma, fica como era.
  function minerio(s, a, ORE) {
    if (!on(s)) return undefined; const x = fundoDe(s, a), P = x && guia(s, x.f, x.C); if (!P) return undefined; let best = null, bd = 900;
    for (const p of P === a ? [a] : [a, P]) for (const r of p.vistos?.values() || []) for (const k in r.R) if (ORE[k]) { const e = r.R[k], d = dist(a.cave, e) / Math.max(.3, vale(s, p, r, k)); if (d < bd) { bd = d; best = { x: e.x, y: e.y, res: k, stock: e.q === 2 ? 6 : 1, doMapa: { f: r.f, autor: r.autor } } } }
    return best || undefined;
  }

  // ---------- Ir ver ----------
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.energy < 25) return; const o = a.planOrder?.lugar && typeof Conselhos !== 'undefined' ? Conselhos.orderOf(s, a) : null, l = o?.lugar;
    if (l && dist(a, l) > VE * .9 && !(a.mapaFoi?.b === l.b && a.mapaFoi.r === l.r && a.mapaFoi.f >= l.f)) {
      const ganho = ctx.gain(l.r, Math.min(ctx.free, 1.8)) * Math.min(1, l.v) * fe(a);
      ctx.consider({ kind: 'idaMapa', site: { x: l.x, y: l.y, kind: 'spot', uid: 'mapa-' + l.b }, lugar: l, t: .05 }, ganho + .3 * o.support * fe(a) - ctx.work(.4) - ctx.travel(l));
    }
    // Disse que ia: ir mantém a palavra diante de quem pediu; não ir até o prazo custa confiança.
    const p = a.mapaPedido; if (!p) return; const q = s.all[p.por]; if (p.ate < s.frame || !q || q.dead) { a.mapaPedido = null; if (q && !q.dead) { Social.observe(s, q, a.id, false, .25); conta1(s, 'mapaNaoFoi') } return }
    ctx.consider({ kind: 'verLugar', site: { x: p.x, y: p.y, kind: 'spot', uid: 'ver-' + p.b }, b: p.b, t: .1 }, (a.vAvg ?? 1) * (.7 + .6 * (a.solidarity ?? .5)) * Social.rel(a, q.id) + .25 * (a.strategy?.explore ?? .5) - ctx.work(.1) - ctx.travel(p) - (a.danger || 0) * .3);
  }
  function cumpre(s, a) { const q = s.all[a.mapaPedido?.por]; if (!a.mapaPedido) return; if (q && !q.dead) Social.observe(s, q, a.id, true, .25); a.mapaPedido = null; conta1(s, 'mapaFoiVer') }
  function finish(s, a, t) {
    if (!on(s) || dist(a, t.site) > 90) return 0; s.mapaFontes = null; const r = ve(s, a);
    if (t.kind === 'verLugar') { cumpre(s, a); a.detail = 'Foi ver um lugar que ninguém do fundo conhecia.'; return 1 }
    const l = t.lugar, ok = !!r.R[l.r], m = a.mapaFe ??= { ok: 0, ruim: 0 }; m.ok *= .9; m.ruim *= .9; m[ok ? 'ok' : 'ruim']++; a.mapaFoi = { b: l.b, r: l.r, f: s.frame };
    conta1(s, ok ? 'mapaIdaCerta' : 'mapaIdaPerdida'); conta1(s, ok ? 'mapaIdadeCerta' : 'mapaIdadePerdida', idade(s, l));
    if (ok) { a.mapaIda = { ...r.R[l.r], r: l.r, ate: s.frame + 2 * FPM }; a.detail = 'Achou o que o mapa do fundo dizia.' }
    else { a.detail = 'O mapa do fundo estava velho: não havia mais nada ali.'; const D = r.b !== l.b && a.vistos.get(l.b); if (r.b !== l.b) guarda(a, { ...r, b: l.b, R: D ? Object.fromEntries(Object.entries(D.R).filter(([k]) => k !== l.r)) : {} }) }
    return ok ? 1 : 0;
  }
  const label = (s, a, t) => [t.kind === 'idaMapa' ? 'Indo aonde o mapa manda' : 'Indo ver um lugar desconhecido', 'build'];

  // ---------- A cada minuto ----------
  function pede(s, f, C, P) {
    const W = s.world, n = Math.ceil(W.w / B), alvo = []; for (let y = B / 2; y < W.h; y += B) for (let x = B / 2; x < W.w; x += B) {
      const d = Math.hypot(x - f.x, y - f.y); if (d > 700 || W.bank(x, y) < 14) continue; const b = Math.floor(y / B) * n + Math.floor(x / B), r = P.vistos?.get(b), age = r ? idade(s, r) : 60; if (age < 15) continue; alvo.push({ b, x, y, v: d - 6 * Math.min(60, age) })
    }
    if (!alvo.length) return; alvo.sort((p, q) => p.v - q.v);
    const pedidos = new Set([...C.mem].map(i => s.all[i]?.mapaPedido?.b)); const l = alvo.find(x => !pedidos.has(x.b)); if (!l) return;
    const b = [...C.mem].map(i => s.all[i]).filter(b => b && b !== P && !b.dead && b.adult && !b.dentro && !b.mapaPedido && b.energy > 45 && b.task?.kind !== 'sleep' && dist(b, P) <= 65 && Lang.intel(b, P) >= .35 && (b.solidarity ?? .5) + Social.rel(b, P.id) >= .85).sort((x, y) => dist(x.cave || x, l) - dist(y.cave || y, l))[0];
    if (b) { b.mapaPedido = { por: P.id, b: l.b, x: l.x, y: l.y, ate: s.frame + 10 * FPM }; conta1(s, 'mapaPediu') }
  }
  function minute(s) {
    if (!on(s) || !s.cons?.F) return; const doFundo = new Map();
    for (const a of s.agents) if (!a.dead && a.adult && !a.dentro && fundoDe(s, a)) { let l = doFundo.get(a.fund); if (!l) doFundo.set(a.fund, l = []); l.push(a) }
    for (const [id, L] of doFundo) {
      const f = s.world.funds[id], C = s.cons.F[id]; 
      for (const a of L) {
        ve(s, a, L.filter(p => p !== a && dist(p, a) < VE).slice(0, 4).map(p => p.id)); if (a.mapaPedido && dist(a, a.mapaPedido) < VE * .8) cumpre(s, a);
        const t = a.task, l = a.planOrder?.lugar; if (!t?.site) continue; if (l && a.planOrder.until > s.frame && COLHE.has(t.kind)) conta1(s, dist(l, t.site) < 160 ? 'mapaColheLa' : 'mapaColheFora');
        if (a.mapaSabe?.obra && OBRA.has(t.kind)) conta1(s, dist(a.mapaSabe.obra, t.site) < 160 ? 'mapaObraLa' : 'mapaObraFora');
      }
     
      const P = guia(s, f, C); if (!P?.vistos) { C.mapa = null; continue } escolhe(s, f, C, P); if (!P.dentro && P.task?.kind !== 'sleep') pede(s, f, C, P);
    }
  }

  // ---------- Mostrar ----------
  const nomeBem = (s, k) => k === 'agua' ? 'água' : k === 'solo' ? 'terra boa' : s.econ.GOODS[k]?.name?.toLowerCase() || k;
  function ler(s, f) {
    const C = s.cons?.F?.[f.id], P = C && guia(s, f, C); if (!on(s) || !P?.vistos?.size) return null; const L = [...P.vistos.values()], deOutros = L.filter(r => r.autor !== P.id), nome = id => s.all[id]?.name || 'alguém';
    const ponto = x => x && { tem: x.tem.map(k => nomeBem(s, k)), quem: x.autor === P.id ? 'viu' : 'ouviu de ' + nome(x.autor), min: Math.round((s.frame - x.f) / FPM) };
    return { quem: P.name, lugares: L.length, deOutros: deOutros.length, velhos: L.filter(r => idade(s, r) > 15).length, obra: ponto(C.mapa?.obra), cresce: ponto(C.mapa?.cresce) };
  }
  function noFundo(s, f, seguro = String) {
    const x = ler(s, f); if (!x) return ''; const quando = m => m < 1 ? 'agora há pouco' : 'há ' + m + ' min', lugar = p => `lugar com ${p.tem.join(', ')}, que ${p.quem === 'viu' ? 'viu' : p.quem} ${quando(p.min)}`;
    return `<p class="subtle"><b>O que ${seguro(x.quem)} sabe do vale:</b> ${x.lugares} ${x.lugares > 1 ? 'pedaços' : 'pedaço'} de terra${x.deOutros ? ', ' + x.deOutros + ' por boca de outros' : ''}${x.velhos ? '; ' + x.velhos + ' com notícia velha' : ''}.` +
      (x.obra ? ` Quer obra num ${seguro(lugar(x.obra))}.` : '') + (x.cresce ? ` Quer crescer para um ${seguro(lugar(x.cresce))}.` : '') + '</p>';
  }
  const summary = s => { const t = s.tot || {}; return { contados: t.mapaContado || 0, escondidos: t.mapaEscondeu || 0, descobertos: t.mapaEscondidoDescoberto || 0, ordensComLugar: t.mapaOrdens || 0, idasCertas: t.mapaIdaCerta || 0, idasPerdidas: t.mapaIdaPerdida || 0, pedidos: t.mapaPediu || 0, foramVer: t.mapaFoiVer || 0, naoForam: t.mapaNaoFoi || 0, colheLa: t.mapaColheLa || 0, colheFora: t.mapaColheFora || 0, obraLa: t.mapaObraLa || 0, obraFora: t.mapaObraFora || 0 } };
  return { on, guia, KINDS, options, finish, label, minute, conta, lugar, peso, minerio, ve, ler, noFundo, summary, bloco, fala };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'MapaFundo', ordem: 228, mod: MapaFundo });
