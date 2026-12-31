/* relevo-poder.js — O relevo muda o que custa sair e o que custa alcançar; quem mora embaixo pode reclamar de quem mora em cima (MV-37 e MV-38; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §36 e §20).
   Só no mundo novo (cfg.mundo=2). cfg.relevoPoder=0 desliga tudo; cfg.queixas=0 desliga só as queixas.
     ALCANÇAR  quem governa cobra e protege menos onde o caminho até a casa é ruim: serra, volta grande, rio sem vau. Em chão plano nada muda.
     SAIR      quem tem lugar bom e fácil por perto escapa de parte da cobrança e se muda com menos peso. Quem está fechado por serra, mar ou deserto aguenta mais.
     QUEIXA    água suja rio abaixo e encosta que desceu porque cortaram a mata de cima entram no livro de danos (danos.js) como qualquer outro dano, se a vítima ligar o que sofreu a quem fez.
               O remédio, se houver, é o grupo que escolhe: não desmatar, fazer fossa, reparar ou nada.
     FOSSA     quem adoeceu ou ouviu queixa pode cavar uma fossa: a casa suja bem menos a água (sede.js).
   Medidas em s.tot.rp_*. */
var RelevoPoder = (() => {
  'use strict';
  const { min, max, abs, hypot, cos, sin, round } = Math, FPM = 120, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['fossa']), LEMBRA = 20 * FPM;
  const on = s => !!s.world.novo && !!s.world.ladeira && s.cfg.relevoPoder !== 0, queixa = s => on(s) && s.cfg.queixas !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['rp_' + k] = (t['rp_' + k] || 0) + n };
  function init(s) { if (on(s)) s.relevo = { custo: new Map(), saida: new Map(), v: 0 } }
  // Quanto custa ir de p a q pelo melhor caminho, em passos de chão comum.
  function custo(s, p, q) {
    const W = s.world, C = s.relevo.custo, a = W.cellOf(p.x, p.y), b = W.cellOf(q.x, q.y), k = a < b ? a * 1e6 + b : b * 1e6 + a, g = C.get(k); if (g && s.frame - g.f < 12 * FPM) return g.v; const d = hypot(p.x - q.x, p.y - q.y); let v = 6 * d; const r = W.walk({ x: p.x, y: p.y }, { x: q.x, y: q.y });
    if (!r.stuck && r.points) { v = 0; for (let i = 1; i < r.points.length; i++) { const A = r.points[i - 1], B = r.points[i], c = W.cellOf((A.x + B.x) / 2, (A.y + B.y) / 2), L = hypot(B.x - A.x, B.y - A.y); v += L / (W.ladeira.chao[c] || 1) + W.ladeira.sobe(A.x, A.y, B.x, B.y) } } v = min(v, 6 * d); if (C.size > 900) C.clear(); C.set(k, { v, f: s.frame }); return v;
  }
  // 1 em chão aberto; menos quando o caminho é mais custoso que a linha reta.
  const alcance = (s, de, ate) => { if (!on(s) || !s.relevo || !de || !ate) return 1; const d = hypot(de.x - ate.x, de.y - ate.y); return d < 60 ? 1 : cl(1.35 * d / max(1, custo(s, de, ate)), .3, 1) };
  // Facilidade de ir embora: das oito direções, a melhor soma de lugar bom com caminho fácil. Perto de 1 em terra aberta e fértil; perto de 0 em vale fechado.
  function saida(s, h) {
    if (!on(s) || !s.relevo || !h) return .5; const W = s.world, k = W.cellAt(h.x, h.y).id, g = s.relevo.saida.get(k); if (g && s.frame - g.f < 15 * FPM) return g.v; const L = []; for (let i = 0; i < 8; i++) { const x = h.x + 520 * cos(i * .785), y = h.y + 520 * sin(i * .785); if (x < 60 || y < 70 || x > W.w - 60 || y > W.h - 60 || W.bank(x, y) < 20) { L.push(0); continue } L.push(cl((W.novo.nota(W.novo.olha(x, y)) + .3) / 1.8) * cl(1.35 * 520 / max(1, custo(s, h, { x, y })), 0, 1)) } L.sort((a, b) => b - a); const v = cl(.6 * L[0] + .4 * L[1]); s.relevo.saida.set(k, { v, f: s.frame }); return v;
  }
  // Parte do tributo que se consegue tirar de alguém: o que o cobrador alcança, vezes o que a pessoa não consegue evitar indo embora.
  function cobra(s, st, a) { if (!on(s)) return 1; const A = alcance(s, st.seat, a.cave), S = saida(s, a.cave), f = A * cl(1.2 - .45 * S, .7, 1.2); tally(s, 'cobrancas'); tally(s, 'alcanceSoma', A); tally(s, 'saidaSoma', S); return f }
  const protege = (s, st, v) => on(s) ? alcance(s, st.seat, v.cave || v) : 1;
  // Mudar de povoado: o caminho de verdade pesa.
  const mudar = (s, a, dest) => { if (!on(s)) return 0; const d = hypot(a.cave.x - dest.x, a.cave.y - dest.y); return .0012 * max(0, custo(s, a.cave, dest) - 1.3 * d) };
  // ---------- Queixas ----------
  function after(s, a, t, got) { if (!queixa(s) || !t.site) return; if (t.kind === 'clear' && t.site.kind === 'tree' || t.kind === 'gather' && got > 0 && t.r === 'w') { const c = s.world.cellAt(t.site.x, t.site.y); c.cortou = { id: a.id, f: s.frame } } }
  const entende = (s, a) => (a.sabeRachadura ? .3 : 0) + .25 * (a.curiosity ?? .8) + .25 * (a.traits?.attention ?? .5);
  function reclama(s, vit, autor, ato, valor) { Danos.note(s, ato, vit, valor, autor); vit.grudge?.set(autor.id, min(3, (vit.grudge.get(autor.id) || 0) + .12 * valor)); tally(s, 'queixa_' + ato); if (vit.queixou !== autor.id) { vit.queixou = autor.id; s.emit('conflict', vit.id, vit.name + (ato === 'agua' ? ' reclama que ' + autor.name + ' suja a água rio acima.' : ' reclama que ' + autor.name + ' cortou a mata da encosta que desceu.'), 1, vit.x, vit.y) } }
  // Chamado por encosta.js quando a encosta desce.
  function deslizou(s, c, b, donos) {
    if (!queixa(s)) return; let autor = null; const W = s.world; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = W.cellAt(c.x + i * 48, c.y + j * 48), k = q.cortou; if (k && s.frame - k.f < LEMBRA && (!autor || k.f > autor.f)) autor = k } if (!autor) return; const A = s.all[autor.id]; if (!A || A.dead) return;
    const V = new Set(donos); for (const x of s.agents) if (x.adult && x.cave && hypot(x.cave.x - b.x, x.cave.y - b.y) < 80) V.add(x); for (const x of V) if (x && !x.dead && x !== A && x.cave !== A.cave && s.rng() < entende(s, x)) reclama(s, x, A, 'encosta', 1.5);
  }
  // Água suja: a casa de cima no mesmo rio que mais pesa.
  function agua(s, a, forca) {
    if (!queixa(s) || typeof Sede === 'undefined' || !s.sede) return; const f = Sede.ponto(s, a.cave || a); if (!f || f.tipo !== 'rio' || s.rng() > entende(s, a)) return; const G = new Map(); for (const b of s.agents) { if (!b.adult || !b.cave || b.cave === a.cave || b.cave.latrina) continue; const p = Sede.ponto(s, b.cave); if (p && p.tipo === 'rio' && p.R === f.R && p.k < f.k && p.d < 160 && hypot(b.cave.x - a.cave.x, b.cave.y - a.cave.y) < 520) { const g = G.get(b.cave) || { n: 0, b }; g.n++; G.set(b.cave, g) } } let m = null; for (const g of G.values()) if (!m || g.n > m.n) m = g; if (m) reclama(s, a, m.b.cave.owner && !m.b.cave.owner.dead ? m.b.cave.owner : m.b, 'agua', forca);
  }
  // ---------- Fossa ----------
  function options(s, a, x) { if (!queixa(s) || !a.adult || !a.cave || a.cave.latrina || a.cave.camp && !a.cave.owner || a.energy < 35) return; const q = a.vontadeFossa || 0; if (q > .2) x.consider({ kind: 'fossa', site: { x: a.cave.x + 40, y: a.cave.y + 14, kind: 'spot', uid: 'fossa' }, t: .7 }, .9 * q * (.5 + (a.solidarity ?? .5)) - x.work(.7) - x.travel(a.cave)) }
  function finish(s, a, t) { if (a.cave.latrina) return 0; a.cave.latrina = s.frame; tally(s, 'fossas'); s.emit('build', a.id, a.name + ' cavou uma fossa longe da água.', 1, a.x, a.y); a.detail = 'Cavou uma fossa.'; return 1 }
  const label = () => ['Cavando uma fossa', 'hammer'];
  function minute(s) {
    if (!on(s)) return; const V = s.terra?.serialAltura || 0; if (V !== s.relevo.v) { s.relevo.v = V; s.relevo.custo.clear(); s.relevo.saida.clear() } if (!queixa(s)) return;
    for (const a of s.agents) { if (!a.adult || !a.cave) continue; a.vontadeFossa = .985 * (a.vontadeFossa || 0); const D = a.receioAgua; if (D && (D.rio > .25 || D.lago > .25) && s.rng() < .03 * (a.strategy?.invent ?? .5)) a.vontadeFossa = min(1, a.vontadeFossa + .4); if (s.sede && a.sabeFossa == null && s.agents.some(b => b !== a && b.cave?.latrina && abs(b.cave.x - a.x) < 90 && abs(b.cave.y - a.y) < 90) && s.rng() < .1) { a.sabeFossa = true; a.vontadeFossa = min(1, a.vontadeFossa + .3) } }
    for (const d of s.danos || []) if (d.ato === 'agua' && s.frame - d.f < FPM && d.autor >= 0) { const b = s.all[d.autor]; if (b && !b.dead) b.vontadeFossa = min(1.2, (b.vontadeFossa || 0) + .25 * (b.solidarity ?? .5)) }
    if (typeof Sede !== 'undefined' && s.sede && s.frame % (3 * FPM) === 0) for (const a of s.agents) if (a.adult && a.cave && s.rng() < .15) { const f = Sede.ponto(s, a.cave); if (f && f.tipo === 'rio' && f.d < 220 && Sede.sujo(s, f) > .3) agua(s, a, .5) }
    if (s.frame % (6 * FPM) === 0) { let v = 0, n = 0, mi = 1; for (const h of new Set(s.agents.map(a => a.cave).filter(Boolean))) { const q = saida(s, h); v += q; n++; mi = min(mi, q) } s.tot.rp_saidaMedia = n ? v / n : 0; s.tot.rp_saidaMin = mi }
  }
  return { on, KINDS, init, minute, options, finish, label, alcance, saida, cobra, protege, mudar, after, deslizou, agua, custo };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'RelevoPoder', ordem: 108, mod: RelevoPoder });
