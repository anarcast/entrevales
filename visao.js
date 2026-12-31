/* visao.js — Enxergar com relevo e mato, e o mapa na cabeça (MV-11 e MV-12, #913 e #914; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §14 e §15).
   Só no mundo novo (cfg.mundo=2). cfg.visao=0 desliga; 1 = jazida e bicho; 2 (padrão) = também fruta e lenha.
     A CONTA   alcance = 260 px × luz × tempo × (1 + 0,06 por degrau acima do alvo). No caminho do olhar, chão mais alto esconde e o mato deixa passar só uma parte: exp(−soma de k × comprimento).
     LOTES     a cada 30 quadros cada pessoa olha em volta por 14 raios. O lote notado fica no mapa da cabeça, com quando foi visto e quanta fruta havia.
     BICHO     notado conforme a sobra do olhar, o tamanho, o movimento e a atenção; quem deixou de ver ainda procura ali por um minuto e meio.
     DOIS LADOS a fera também precisa enxergar, ouvir ou farejar a presa; o bicho arisco percebe tarde quem vem pelo mato; o perigo só assusta quem o nota.
     CONTAR    numa conversa, quem sabe de lugar com fruta ou lenha conta alguns, se se entendem e confiam. Filho cresce sabendo o que a casa sabe.
     EXPLORAR  (ato 'reconhecer') ir ver um pedaço que não se conhece vale mais para quem conhece pouco lugar de comida e para quem é curioso.
   Medidas em s.tot.ve_*. */
var Visao = (() => {
  'use strict';
  const { min, max, floor, exp, hypot, abs, cos, sin, round } = Math, FPM = 120, ALCANCE = 260, RAIOS = 14, PASSO = 32, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const K = { caatinga: .001, taiga: .003, bosque: .002, floresta: .004, varzea: .002, pantano: .003, selva: .009, mangue: .007, 'mata-seca': .003, 'mata-umida': .007, turfeira: .001 }, FECHADO = .02, nivel = s => s.world.novo ? s.cfg.visao ?? 2 : 0, on = s => nivel(s) > 0, lugares = s => nivel(s) > 1;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['ve_' + k] = (t['ve_' + k] || 0) + n };
  // Quanto o mato de um lote tampa, por px de olhar.
  function mato(W, c) { let k = c.kBioma ??= K[W.bioma(c.x, c.y)] || 0; if (c.folha != null) k *= c.folha; return c.fechado ? FECHADO : c.copa == null ? k : k * (.35 + .65 * c.copa) + .006 * max(0, (c.moita || 0) - .3) }
  const luz = s => Life.isNight(s) ? floor(s.frame / (5 * FPM)) % 4 < 2 ? .25 : .4 : Life.isDusk(s) ? .7 : 1; // metade das noites tem lua
  function tempo(s, x, y) { if (typeof Climate === 'undefined' || !s.climate) return 1; const c = Climate.at(s, x, y); return c.event === 'tempestade' ? .4 : typeof Estacoes !== 'undefined' && Estacoes.neblina(s, x, y) ? .4 : c.rain > .75 ? .7 : 1 }
  // Quanto do olhar de p chega a q: 0 (não vê) a 1.
  function olho(s, p, q, claro = luz(s) * tempo(s, p.x, p.y)) {
    const W = s.world, d = hypot(p.x - q.x, p.y - q.y); if (d < 30) return 1; const h0 = W.alt(p.x, p.y) * 14, h1 = W.alt(q.x, q.y) * 14, alc = max(50, ALCANCE * claro * (1 + .06 * max(0, h0 - h1))); if (d > alc) return 0;
    const n = min(9, max(1, floor(d / 28))); let v = 0; for (let k = 1; k <= n; k++) { const t = k / (n + 1), x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; if (W.alt(x, y) * 14 > h0 + (h1 - h0) * t + .55) return 0; v += mato(W, W.cellAt(x, y)) } return exp(-v * d / n) * (1 - .4 * (d / alc) ** 2);
  }
  // ---------- O mapa na cabeça ----------
  const cabeca = a => a.mapa ??= { v: null, f: new Map() };
  function nota(s, a, c) { const M = cabeca(a); if (!M.v[c.id]) tally(s, 'lotes'); M.v[c.id] = max(1, s.frame); if (c.arvs) for (const t of c.arvs) if (t.type === 'fruit') { const v = t.removed || t.regrow > 0 ? 0 : t.stock; if (v < .08 && a.task?.site === t && a.task.kind === 'gather' && M.f.get(t.uid) > .5) tally(s, 'viagemPerdida'); M.f.set(t.uid, v) } }
  // Quem começa a vida adulta (ou a partida) sabe o que há em volta de casa; o resto da casa ensina o que sabe.
  function nasce(s, a) {
    const W = s.world, M = cabeca(a); M.v = new Int32Array(W.cells.length); for (const b of s.agents) if (b !== a && b.cave === a.cave && b.mapa?.v) { const V = b.mapa.v; for (let i = 0; i < V.length; i++) if (V[i] > M.v[i]) M.v[i] = V[i]; for (const [k, x] of b.mapa.f) M.f.set(k, x); }
    const R = 380, o = a.cave || a; for (const c of W.cells) if (abs(c.x - o.x) < R && abs(c.y - o.y) < R && hypot(c.x - o.x, c.y - o.y) < R) nota(s, a, c); jazidas(s, a, true);
  }
  function jazidas(s, a, casa) { a.spots ??= new Map(); const D = s.world.deposits || [], M = a.mapa.v; for (let i = 0; i < D.length; i++) { const d = D[i]; d._k ??= i; if (casa && a.cave && hypot(a.cave.x - d.x, a.cave.y - d.y) < 450) a.spots.set(d._k, s.frame) } }
  function olhaEmVolta(s, a) {
    const W = s.world, M = cabeca(a); if (!M.v) nasce(s, a); const claro = luz(s) * tempo(s, a.x, a.y), at = .4 + .6 * (a.traits?.attention ?? .6), h0 = W.alt(a.x, a.y) * 14, alc = max(60, ALCANCE * claro * (1 + .02 * h0)), g0 = s.rng() * 6.283;
    nota(s, a, W.cellAt(a.x, a.y)); for (let r = 0; r < RAIOS; r++) { const g = g0 + r * 6.283 / RAIOS, ux = cos(g), uy = sin(g); let passa = 1, topo = -9; for (let d = PASSO; d <= alc && passa > .06; d += PASSO) { const x = a.x + ux * d, y = a.y + uy * d; if (x < 0 || y < 0 || x >= W.w || y >= W.h) break; const c = W.cellAt(x, y), sobe = (W.alt(x, y) * 14 - h0 - .4) / d; if (sobe >= topo - .002 && (M.v[c.id] > s.frame - FPM || s.rng() < passa * at)) nota(s, a, c); topo = max(topo, sobe); passa *= exp(-PASSO * mato(W, c)) } }
    for (const d of W.deposits || []) if (abs(d.x - a.x) < 200 && abs(d.y - a.y) < 200 && d._k != null && !a.spots?.has(d._k) && s.rng() < .7 * at * olho(s, a, d, claro)) { (a.spots ??= new Map()).set(d._k, s.frame); tally(s, 'jazidas') }
    const B = a.bichos ??= new Map(); for (const n of W.animals) if (!n.dead && n.wild && abs(n.x - a.x) < 330 && abs(n.y - a.y) < 330) { const m = (n.fleeing > 0 ? 1.5 : .8) * (W.cellAt(n.x, n.y).neve > 1 ? 1.5 : 1), v = olho(s, a, n, claro) * m * (Nature.SPECIES[n.species]?.small ? .5 : 1) * at * (1 + .3 * (1 - exp(-(a.exp.h || 0) / 7))); if (s.rng() < v) { if (!B.has(n)) tally(s, 'bichos'); B.set(n, s.frame) } } for (const [n, f] of B) if (n.dead || s.frame - f > 1.5 * FPM) B.delete(n);
  }
  // ---------- Fumaça, som e se perder (MV-13, #915) ----------
  // Fumaça de dia e fogo de noite passam por cima do mato: vê-se até 900 px (o relevo e o tempo fechado encurtam). Mostra onde há gente e serve de marco.
  function fumacas(s) { const L = []; for (const h of Fogueiras.lit?.(s) || []) L.push({ x: h.x, y: h.y, casa: true }); for (const t of s.fires || []) if (t.burning > 0) L.push({ x: t.x, y: t.y, mata: true }); return L }
  function veFumaca(s, a, F) { const c = tempo(s, a.x, a.y); a.marco = null; for (const f of F) { const d = hypot(f.x - a.x, f.y - a.y); if (d > 900 * c || d < 60) continue; a.marco = f; const id = s.world.cellAt(f.x, f.y).id; if (!a.mapa.v[id]) { a.mapa.v[id] = 1; tally(s, 'fumaca') } } }
  // Machado, obra e luta se ouvem a até 300 px; morro no meio corta pela metade. Quem ouve sabe que há gente e lenha ali; bicho arisco foge.
  const BARULHO = { clear: 1, build: .8, assault: 1, repel: 1, fence: .7 };
  function sons(s) {
    const W = s.world; for (const a of s.agents) { const t = a.task; if (!t || t.phase !== 'work' || a.dentro) continue; const f = BARULHO[t.kind] || (t.kind === 'gather' && t.r === 'w' ? .9 : 0); if (!f || s.rng() > .3) continue; const id = W.cellAt(a.x, a.y).id;
      for (const b of s.agents) if (b !== a && b.mapa?.v && !b.mapa.v[id] && abs(b.x - a.x) < 300 && abs(b.y - a.y) < 300) { const d = hypot(b.x - a.x, b.y - a.y) * (abs(W.alt((a.x + b.x) / 2, (a.y + b.y) / 2) * 14 - W.alt(b.x, b.y) * 14) > 1.5 ? 2 : 1); if (d < 300 * f) { b.mapa.v[id] = max(1, s.frame); tally(s, 'som') } }
      for (const n of W.animals) if (!n.dead && n.wild && !Nature.SPECIES[n.species]?.predator && !(n.fleeing > 0) && abs(n.x - a.x) < 110 * f && abs(n.y - a.y) < 110 * f && s.rng() < .5) { const g = Math.atan2(n.y - a.y, n.x - a.x); n.tx = cl(n.x + cos(g) * 130, 20, W.w - 20); n.ty = cl(n.y + sin(g) * 130, 40, W.h - 20); n.fleeing = 20; tally(s, 'susto') } }
  }
  // Fora do que conhece, sem marco à vista, em mata fechada, deserto, neve ou tempo fechado: pode errar o rumo e dar uma volta antes de se achar.
  const CONFUSO = { selva: .6, deserto: .5, neve: .4, taiga: .15, floresta: .15 };
  function perde(s, a) {
    const t = a.task, W = s.world; if (!t || t.phase !== 'walk' || a.marco || t.perdeu || !(t.dist - t.travelled > 140) || t.aim) return; const c = W.cellAt(a.x, a.y); let novo = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!a.mapa.v[W.cellAt(a.x + i * 96, a.y + j * 96).id]) novo++; if (novo < 5) return;
    const p = .035 * ((CONFUSO[W.bioma(a.x, a.y)] || 0) + (c.fechado ? .4 : 0) + (1 - tempo(s, a.x, a.y)) + (Life.isNight(s) && !s.econ.toolTier(a, 'torch') ? .5 : 0)); if (s.rng() >= p) return;
    const fim = t.path(1), g = Math.atan2(fim.y - a.y, fim.x - a.x) + (s.rng() < .5 ? -1 : 1) * (.8 + s.rng()), d = 90 + 110 * s.rng(), q = { x: cl(a.x + cos(g) * d, 30, W.w - 30), y: cl(a.y + sin(g) * d, 40, W.h - 30) }; if (!W.dry(q.x, q.y) || W.landOf(q.x, q.y) !== W.landOf(a.x, a.y)) return;
    const A = W.walk({ x: a.x, y: a.y }, q), B = W.walk(q, { x: fim.x, y: fim.y }); if (!A.points || !B.points) return; t.path = W.poly([...A.points, ...B.points.slice(1)]); t.dist = t.path(0).dist; t.travelled = 0; t.perdeu = true; tally(s, 'perdeuRumo');
  }
  function every10(s) { if (!on(s)) return; const k = s.frame / 10 % 3; if (s.frame % 30 === 0) { sons(s); if (s.frame % 60 === 0) { const F = fumacas(s); for (const a of s.agents) if (a.mapa?.v && !a.dentro) veFumaca(s, a, F) } } for (const a of s.agents) if (a.id % 3 === k && a.mapa?.v && !a.dentro) perde(s, a); for (const a of s.agents) if (!a.dead && (a.adult || a.child) && a.id % 3 === k && !a.dentro && a.task?.kind !== 'sleep') olhaEmVolta(s, a) }
  // ---------- Perguntas dos outros módulos ----------
  const sabe = (s, a, o) => { const M = a.mapa?.v; return !M || M[(o._lote ??= s.world.cellAt(o.x, o.y).id)] > 0 };
  // Fruta que se espera achar: a que se viu, voltando aos poucos ao que é comum numa árvore.
  function espera(s, a, t) { const M = a.mapa; if (!M?.v || t.type !== 'fruit') return t.stock; const id = t._lote ??= s.world.cellAt(t.x, t.y).id, f = s.frame - M.v[id]; if (f < 60) return t.stock; const u = 1 - exp(-f / (6 * FPM)); return (M.f.get(t.uid) ?? .5 * t.max) * (1 - u) + .55 * t.max * u }
  const sabeBicho = (s, a, n) => !n.wild || !!a.bichos?.has(n), sabeJazida = (s, a, d) => d._k == null || d.temp || !!a.spots?.has(d._k);
  // A fera acha a presa pelo olho, pelo ouvido e pelo faro (até 90 px, sem depender do mato).
  // O cheiro de carne corre a favor do vento da semente: vai longe para um lado e quase nada para o outro.
  function fera(s, n, a) {
    const d = hypot(n.x - a.x, n.y - a.y), w = s.world.plano.vento || 0, favor = d ? ((n.x - a.x) * cos(w) + (n.y - a.y) * sin(w)) / d : 0, cheiro = a.stock?.m > 1 ? .8 * (1 - d / (130 + 110 * favor)) : 0, v = max(olho(s, n, a, max(.7, luz(s)) * tempo(s, n.x, n.y)), 1 - d / 90);
    if (s.rng() < max(v, cheiro)) { if (cheiro > v) tally(s, 'cheiro'); return true } tally(s, 'feraPerdeu'); return false;
  }
  const nota1 = (s, a, w) => olho(s, a, w) > .25 || hypot(a.x - w.x, a.y - w.y) < 40, arisco = (s, n, a) => s.rng() < .25 + .75 * olho(s, n, a); // o perigo que se nota; o bicho que percebe gente
  // ---------- Contar ----------
  function conta(s, a, b) {
    if (!lugares(s) || typeof Lang === 'undefined') return; const W = s.world; for (const [x, y] of [[a, b], [b, a]]) { if (!x.mapa?.v || !y.mapa?.v) continue; const p = cl(Lang.intel(x, y)) * cl(Social.rel(y, x.id)); if (s.rng() >= p) continue; let n = 0; for (let k = 0; k < 24 && n < 3; k++) { const t = W.trees[floor(s.rng() * W.trees.length)], id = t._lote ??= W.cellAt(t.x, t.y).id; if (t.removed || !x.mapa.v[id] || y.mapa.v[id] || hypot(t.x - y.x, t.y - y.y) > 700) continue; y.mapa.v[id] = x.mapa.v[id]; for (const u of W.cells[id].arvs || []) if (x.mapa.f.has(u.uid)) y.mapa.f.set(u.uid, x.mapa.f.get(u.uid)); n++; tally(s, 'contados') } }
  }
  // Distância média, a partir de casa, das três árvores com fruta mais próximas que a pessoa conhece (refeita a cada dois minutos).
  function longe(s, a) { const M = a.mapa; if (M.longeEm > s.frame - 2 * FPM) return M.longe; const o = a.cave || a, D = []; for (const u of M.f.keys()) { const t = s.objects.get(u); if (t && !t.removed && espera(s, a, t) > 1) D.push(hypot(t.x - o.x, t.y - o.y)) } D.sort((p, q) => p - q); while (D.length < 3) D.push(700); M.longeEm = s.frame; return M.longe = min(700, (D[0] + D[1] + D[2]) / 3) }
  // ---------- Reconhecer terreno ----------
  const KINDS = new Set(['reconhecer']);
  function options(s, a, x) {
    if (!on(s) || !a.adult || a.pregnant || !a.mapa?.v || Life.isNight(s) || a.energy < 25) return; const W = s.world, V = a.mapa.v; let b = null, bv = 0, melhor = 0; for (let k = 0; k < 6; k++) { const g = s.rng() * 6.283, d = 110 + s.rng() * 280, X = a.x + cos(g) * d, Y = a.y + sin(g) * d; if (X < 30 || Y < 40 || X > W.w - 30 || Y > W.h - 30 || !W.dry(X, Y)) continue; let n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const c = W.cellAt(X + i * 60, Y + j * 60); if (!V[c.id] && c.vegMax0 !== 0) n++ } if (n < 6) continue; const nota = n - 9 * x.travel({ x: X, y: Y, uid: 'rec' }); if (!b || nota > melhor) { melhor = nota; bv = n; b = { x: round(X), y: round(Y), kind: 'spot', uid: 'rec' } } } if (bv < 6) return;
    // Vale o caminho que poupa: seis idas à fruta nos próximos minutos, se achar uma mais perto que as que já conhece. A novidade em si vale o mesmo que nas grutas (gruta.js), para quem tem folga.
    const novo = bv / 25, poupa = 6 * .0031 * max(0, longe(s, a) - 150) * min(1.5, x.V.f); x.consider({ kind: 'reconhecer', site: b, t: .05 }, novo * (.5 * poupa + (a.curiosity ?? .9) * (.3 + 1.4 * (a.strategy?.explore ?? .5)) * cl((a.energy - 30) / 40)) - x.work(.05) - x.travel(b));
  }
  function finish(s, a) { olhaEmVolta(s, a); tally(s, 'reconheceu'); a.detail = 'Foi ver um lugar que não conhecia.'; return 1 }
  const label = () => ['Reconhecendo o terreno', 'explore'];
  function init(s) { if (!on(s)) return; (s.world.deposits || []).forEach((d, i) => d._k = i); for (const a of s.agents) nasce(s, a) }
  function minute(s) { if (!on(s)) return; const A = s.agents.filter(a => a.adult && a.mapa?.v); let n = 0; for (const a of A) { const V = a.mapa.v; let k = 0; for (let i = 0; i < V.length; i++) if (V[i]) k++; n += k } s.tot.ve_parteDoMapa = n / max(1, A.length) / s.world.cells.length }
  return { on, lugares, init, minute, every10, olho, sabe, espera, sabeBicho, sabeJazida, fera, nota1, arisco, conta, KINDS, options, finish, label, luz, tempo };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Visao', ordem: 95, mod: Visao });
