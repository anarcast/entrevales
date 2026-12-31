/* mata.js — Mata com corpo: capim, moita e copa em cada lote de 48 px (MV-10, #912; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §16 e §21).
   Só no mundo novo (cfg.mundo=2); cfg.mata=0 desliga.
     CAPIM   é o pasto que já existia (c.veg). A moita fechada rouba espaço dele.
     MOITA   (c.moita, 0 a 1) cresce onde há luz e ninguém passa, come, planta ou queima. Acima de 0,6 é matagal: anda-se a 0,82 do passo, cansa 1,5 vez, arranha quem corre
             descoberto e pega fogo mais rápido. Abaixo de 0,5 reabre.
     COPA    (c.copa, 0 a 1) é a sombra das árvores vivas do lote e dos vizinhos. Sombra forte segura a moita: mata velha é aberta por baixo.
   A SUCESSÃO sai disso, sem roteiro: chão nu, capim, moita, mata nova (semente de árvore viva por perto), mata velha.
   ABRIR: passar muito, plantar, queimar, soltar bicho que pasta, ou roçar de propósito quem perde tempo ali (ato 'rocar').
   Medidas em s.tot.mata_*. */
var Mata = (() => {
  'use strict';
  const { min, max, floor, exp, abs, round } = Math, FPM = 120, FECHA = .6, ABRE = .5, CRESCE = 16 * FPM, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  // Até onde a moita vai em cada chão, com luz plena. Campo, savana e deserto ficam abertos pela seca, pelo solo e pelo pasto.
  const TETO = { floresta: .85, selva: 1, bosque: .75, varzea: .7, pantano: .6, caatinga: .65, taiga: .45, savana: .35, campo: .25, praia: .1, deserto: .08, cume: .1, neve: .05, mangue: .8, turfeira: .3, 'mata-seca': .7, 'mata-umida': .9, estepe: .12, tundra: .08, 'campo-de-altitude': .15 };
  const on = s => !!s.world.novo && s.cfg.mata !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['mata_' + k] = (t['mata_' + k] || 0) + n };
  const teto = (W, c) => c.vegMax0 > 0 ? TETO[W.bioma(c.x, c.y)] ?? .3 : 0, luz = c => 1 - .75 * c.copa, alvo = (W, c) => c.tetoMoita * cl((luz(c) - .2) / .35);
  const viz = (W, c) => { const L = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) { const q = c.c + dc < 0 || c.c + dc >= W.cols ? null : W.cells[(c.r + dr) * W.cols + c.c + dc]; if (q) L.push(q) } return L };
  function init(s) {
    if (!on(s)) return; const W = s.world; for (const c of W.cells) { c.arvs = []; c.vegMax0 = c.vegMax; c.copa = c.moita = 0; c.tetoMoita = teto(W, c) } for (const t of W.trees) W.cellAt(t.x, t.y).arvs.push(t);
    sombra(s); for (const c of W.cells) { c.moita = alvo(W, c) * (.8 + .2 * Math.sin(c.id * 1.7)); limita(c) } passagem(s); for (const c of W.cells) c.fechado && tally(s, 'fechadosInicio');
  }
  // Sombra: cada árvore adulta do lote vale 0,45; as dos lotes vizinhos, 0,12. Muda vale conforme cresce.
  const porte = t => t.removed || t.burning > 0 ? 0 : t.regrow > 0 ? cl(1 - t.regrow / CRESCE) : 1;
  function sombra(s) { const W = s.world; for (const c of W.cells) { let v = 0; for (const t of c.arvs) v += porte(t); c.pes = v } for (const c of W.cells) { if (!(c.vegMax0 > 0)) continue; let v = .45 * c.pes; for (const q of c.viz ??= viz(W, c)) v += .12 * q.pes; c.copa = cl(v) } }
  const limita = c => { c.vegMax = c.vegMax0 * (1 - .45 * c.moita); if (c.veg > c.vegMax) c.veg = c.vegMax };
  // Passa para a grade de andar os lotes que fecharam ou abriram.
  function passagem(s) {
    const W = s.world, L = W.ladeira; let mudou = 0; for (const c of W.cells) { const f = c.moita >= FECHA || !!c.fechado && c.moita > ABRE; if (f !== !!c.fechado) { c.fechado = f; mudou++ } }
    if (!mudou || !L) return mudou; const { gc, GS } = W; let trocou = 0; for (let k = 0; k < L.chao.length; k++) { const f = W.cellAt(k % gc * GS + GS / 2, floor(k / gc) * GS + GS / 2).fechado, e = f ? 1.8 : 0; if (L.pesa('mata', k, e)) trocou++ } if (trocou) W.refaz(); return mudou;
  }
  function minute(s) {
    if (!on(s)) return; const W = s.world, grow = s.cfg.growth || 1; sombra(s); const pasta = new Map(); for (const n of W.animals) if (!n.dead && Nature.DIET[n.species] === 'pasto') { const c = W.cellAt(n.x, n.y); pasta.set(c, (pasta.get(c) || 0) + (n.species === 'cabra' ? .14 : .05)) }
    let fechados = 0, velha = 0, capoeira = 0; for (const c of W.cells) {
      if (!(c.vegMax0 > 0)) continue; const k = W.cellOf(c.x, c.y), g = cl(s.grow ? s.grow(c) : .7), A = alvo(W, c); let m = c.moita;
      if (c.crop || c.tilled > 0) m *= .3; else if (c.arvs.some(t => t.burning > 0)) m *= .1; else { const v = c.viz ??= viz(W, c); let sem = 0; for (const q of v) sem += q.moita; m += m < A ? .8 * g * grow * (m + .03 + .12 * sem / 8) * (1 - m / A) : -.12 * (m - A) }
      const pisa = W.traffic[k] || 0; if (pisa > 4) m *= 1 - min(.6, pisa / 90); if (W.road[k]) m *= .5; const b = pasta.get(c); if (b && c.veg < .4 * c.vegMax) m -= b; c.moita = cl(m); limita(c);
      // Mata nova: um lugar de árvore vazio, no meio da moita, recebe semente de árvore viva por perto.
      if (c.moita > .35 && !c.crop && !(c.fence > 0) && !W.road[k]) for (const t of c.arvs) if (t.removed && !(t.burning > 0) && s.frame - (t.removedAt || 0) > 2 * FPM && s.rng() < .05 * g * grow) { const mae = [c, ...c.viz].flatMap(q => q.arvs).filter(u => u !== t && porte(u) === 1); if (!mae.length) continue; const u = mae[floor(s.rng() * mae.length)]; t.removed = false; t.burnt = false; t.type = u.type; t.max = u.type === 'fruit' ? 7 : 8; t.stock = 0; t.regrow = CRESCE; t.planter = null; t.brotou = true; tally(s, 'brotou') }
      if (c.fechado) fechados++; if (c.copa > .7) velha++; else if (c.moita > .5) capoeira++;
    }
    const n = passagem(s); if (n) tally(s, 'viradas', n); const T = s.tot; T.mata_fechados = fechados; T.mata_velha = velha; T.mata_capoeira = capoeira; for (const a of s.agents) if (a.mato) { for (const [k, v] of a.mato) v < 4 ? a.mato.delete(k) : a.mato.set(k, v * .85) }
  }
  // Quem anda no matagal: guarda quanto perdeu ali; correndo descoberto, se arranha.
  function anda(s, a) {
    if (!on(s)) return 1; const c = s.world.cellAt(a.x, a.y); if (!c.fechado) return 1; tally(s, 'passos'); if (a.adult) (a.mato ??= new Map()).set(c.id, (a.mato.get(c.id) || 0) + 1);
    if (a.running && s.rng() < .006 && !(a.climate && (s.protect?.(a, a.climate)?.cold || 0) > .35)) { tally(s, 'arranhoes'); Life.hurt(s, a, .6, 'mato') } return (a.stock.cr || 0) > .5 ? .4 : 1;
  }
  const fogo = (s, c) => on(s) && c ? .75 + .8 * c.moita : 1, limpa = (s, c) => on(s) && c ? .45 * c.moita : 0; // quanto o fogo corre mais; quanto a mais custa plantar
  // Roçar: quem sente que perde tempo num lote fechado o abre. Vale o tempo que ele calcula poupar nos próximos dez minutos.
  const KINDS = new Set(['rocar']);
  function options(s, a, x) {
    if (!on(s) || !a.adult || !a.mato?.size || a.pregnant) return; let b = null, v = 0; for (const [k, n] of a.mato) { const c = s.world.cells[k]; if (c.fechado && n > v) { v = n; b = c } } if (!b || v < 40) return;
    const t = .5 * (.6 + b.moita) / (1 + .5 * s.econ.toolTier(a, 'axe')), poupa = 10 * .15 * v / FPM * .18; x.consider({ kind: 'rocar', site: b, t }, x.work(poupa) - x.work(t) - x.travel(b));
  }
  function finish(s, a, t) { const c = t.site; if (!c.fechado && c.moita < .3) { a.detail = 'O mato já estava aberto.'; return 0 } c.moita *= .25; a.mato?.delete(c.id); if (s.econ.toolTier(a, 'axe')) s.econ.wearTool(s, a, 'axe', .05); tally(s, 'rocados'); a.detail = 'Roçou o matagal e abriu passagem.'; return 1 }
  const label = () => ['Roçando o matagal', 'wood'];
  // Para o desenho: moitas em pontos fixos do lote, mais quanto mais fechado.
  function desenha(c, vista) { const n = round(4 * c.moita); if (!n) return; const L = c.moitas ??= Array.from({ length: 4 }, (_, i) => { const h = (c.id * 73 + i * 151) % 997; return { type: 'bush', x: round(c.x - 20 + h % 40), y: round(c.y - 18 + (h * 7) % 38), variant: h % 38 } }); for (let i = 0; i < n; i++) vista(L[i]) }
  const diz = c => c.moita == null ? '' : c.copa > .7 ? c.moita > .5 ? 'mata fechada' : 'mata velha, aberta por baixo' : c.fechado ? 'matagal' : c.moita > .35 ? 'capoeira' : c.copa > .3 ? 'mata rala' : 'capim';
  return { on, init, minute, anda, fogo, limpa, KINDS, options, finish, label, desenha, diz, alvo, TETO };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Mata', ordem: 90, mod: Mata });
