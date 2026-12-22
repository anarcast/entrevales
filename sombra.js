/* sombra.js — Sombra ecológica da pesca (SPEC Reforma Estrutural, Eixo 3 / RE-3, #375).
   Perto do limiar de Allee do cardume (nature.js allee), o valor de pescar cai de forma contínua com o quadrado da folga:
   u = clamp((x − allee)/(2·allee), 0, 1), fator = u² (x = fração percebida do cardume; x=3·allee ou mais não desconta; x ≤ allee vale quase nada).
   O agente decide pelo que PERCEBE ou LEMBRA: a menos de 260 px lê a fração (com erro de até ±.05 fixo por agente×cardume); longe, usa a última leitura; nunca visto = sem desconto.
   Quem passa fome (energia < 40) desconta menos o desconto: pode pescar, não é proibição. a.escassezPesca (0..1) guarda a escassez percebida do cardume mais usado.
   A trégua de pesca (conduct.js, lowfish) passa a ser proposta pela fração percebida, não pelo estoque exato. cfg.sombra=0 devolve o comportamento anterior. */
const Sombra = (() => {
  'use strict';
  const T = s => s.tot ??= {};
  const bias = (a, d) => { const h = Math.sin((a.id + 1) * 12.9898 + (d.uid?.length ? [...String(d.uid)].reduce((x, c) => x + c.charCodeAt(0), 0) : 1) * 78.233) * 43758.5453; return ((h - Math.floor(h)) - .5) * .1; };
  // fração percebida do cardume (null = nunca visto)
  function seen(s, a, d) {
    const m = a.cardumes ??= new Map();
    if (Math.hypot(a.x - d.x, a.y - d.y) < 260) { const f = Math.max(0, Math.min(1, d.stock / d.max + bias(a, d))); m.set(d.uid, f); return f; }
    return m.has(d.uid) ? m.get(d.uid) : null;
  }
  const raw = (x, al) => { const u = Math.max(0, Math.min(1, (x - al) / (2 * al))); return u * u; };
  function factor(s, a, d) {
    if (s.cfg.sombra === 0 || !d.allee || d.res !== 'p') return 1;
    const x = seen(s, a, d); if (x == null) return 1;
    const f = raw(x, d.allee);
    const hunger = Math.max(0, Math.min(1, (40 - (a.energy ?? 100)) / 40));
    const out = Math.max(.03, f + (1 - f) * .8 * hunger);
    if (f < .5) { a.escassezPesca = 1 - f; const t = T(s); t.sombraDesconto = (t.sombraDesconto || 0) + 1; }
    return out;
  }
  // o cardume parece baixo para o agente? (usado para propor a trégua de pesca)
  function low(s, a, d) {
    if (s.cfg.sombra === 0) return d.stock < d.max * .45;
    const x = seen(s, a, d); return x != null && x < d.allee * 3.2;
  }
  // Armadilha de peixe (covo, cerco) deixa de trabalhar sozinha sem limite (#600): o dono pesa a comida de hoje contra o cardume de amanhã pela
  // mesma conta da sombra (fração percebida, desconto menor com fome). Levanta quando o valor cai abaixo de .3 e volta a abrir acima de .55.
  // Nada de piso automático: com dono ausente, morto ou que nunca viu o cardume, a armadilha segue aberta, e esgotar a lagoa continua possível.
  // cfg.sombraArmadilha=0 (ou cfg.sombra=0) devolve o funcionamento sem pausa.
  function armadilhaAberta(s, d) {
    if (s.cfg.sombra === 0 || s.cfg.sombraArmadilha === 0) return true;
    const dep = d.dep, o = s.all[d.owner];
    if (!dep || !dep.allee || dep.res !== 'p' || !o || o.dead) return true;
    const x = seen(s, o, dep); if (x == null) return true;
    const f = raw(x, dep.allee), hunger = Math.max(0, Math.min(1, (40 - (o.energy ?? 100)) / 40));
    const v = Math.max(.03, f + (1 - f) * .8 * hunger), t = T(s);
    if (d.levantada) {
      if (v >= .55) { d.levantada = false; t.armadilhaAberta = (t.armadilhaAberta || 0) + 1; return true }
      t.armadilhaMinLevantada = (t.armadilhaMinLevantada || 0) + 1; return false;
    }
    if (v < .3) { d.levantada = true; t.armadilhaLevantada = (t.armadilhaLevantada || 0) + 1; return false }
    return true;
  }
  const summary = s => ({ descontos: (s.tot || {}).sombraDesconto || 0 });
  return { factor, low, seen, armadilhaAberta, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Sombra', ordem: 100, mod: Sombra });