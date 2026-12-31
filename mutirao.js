/* mutirao.js — Casa erguida por vários e dono por cômodo (resto da CO-6, #771; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §26.2).
   Casa só se erguia de uma vez, por uma pessoa com todo o material na mão, e tinha um dono só. Agora quem sabe fazer uma casa com mais de um cômodo
   (taipa, sobrado ou a planta que desenhou, predio.js) pode ABRIR a obra junto de onde mora; ela fica aberta e recebe partes.
     ABRIR     só quem tem a planta e onde ainda não há casa aberta. Vale o que a casa aliviaria do aperto e do frio que a pessoa sente, contando a ajuda incerta
               dos que moram ali e também sentem aperto (meia ajuda × solidariedade, como em capital-coletivo.js). Quem tem tudo na mão ainda pode erguer sozinho.
     PÔR       quem mora ali leva material ou trabalha, se para si compensa. Com duas pessoas ou mais já na obra, o que fica acima do térreo não custa o dobro (IÇAR, predio.js).
     DIVIDIR   pronta, os cômodos vão para quem pôs, na proporção de horas e material (.75 h por unidade, a tabela do §26.2), um a um ao que está mais por receber.
               Quem pôs menos de meio cômodo não fica com nenhum: mora melhor, como todos dali, mas sem título. Quem projetou não leva nada por ter tido a ideia.
     DONO      de cômodo pode alugar (aluguel.js) e subir mais um andar, cujos cômodos ficam com quem o subiu; na morte, os cômodos passam ao herdeiro.
     LARGAR    vinte minutos sem ninguém pôr nada, a obra se perde, com o que se pôs nela (já lançado como insumo).
   Não proíbe ninguém de entrar. Sem s.rng. cfg.mutirao=0 desliga. Medidas: s.tot.mut_*. */
var Mutirao = (() => {
  'use strict';
  const { min, max, ceil, hypot } = Math, FPM = 120, UNI = .75, LARGA = 20 * FPM, KINDS = new Set(['abrirCasa', 'erguerCasa']);
  const on = s => s.cfg.mutirao !== 0 && Predio.on(s), dist = (a, b) => hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => min(h, max(l, x)), des = k => Works.DESIGNS[k];
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['mut_' + k] = (t['mut_' + k] || 0) + n }, nome = w => des(w.type).name;
  const aberta = (s, c) => s.works.find(w => w.mutirao && !w.done && !w.dead && w.home === c), faltaMat = w => Object.entries(des(w.type).cost).map(([k, n]) => [k, max(0, n - (w.paid[k] || 0))]).filter(x => x[1] > .02);
  // Horas: a planta conta quem ergue sozinho; com duas pessoas na obra, o que é içado custa a metade.
  const emDois = key => { const p = Predio.ler(key), D = des(key); return p && p.A > 1 ? UNI * D.parts.reduce((v, x) => v + x[1], 0) / D.h : 1 }, maos = w => [...w.poe.values()].filter(x => x.h > 0).length;
  const ritmo = (w, a) => { const k = [...w.poe].filter(([id, x]) => id !== a.id && x.h > 0).length; return k ? 1 / emDois(w.type) : 1 };
  // Quem mora ali, sente aperto e pode ajudar.
  const ajuda = (s, a, c) => 1 + s.agents.reduce((v, b) => v + (b !== a && !b.dead && b.adult && b.cave === c ? .5 * (b.solidarity ?? .5) : 0), 0);
  // O que um passo na obra vale para a: o alívio que ela sentiria, repartido pelos turnos que faltam entre os que devem ajudar.
  function valor(s, a, ctx, key, w, t) {
    const D = des(key), F = Predio.falta(s, a), fluxo = Predio.alivio(s, a, D.capBonus, D.frio ?? .25, F); if (fluxo <= 0) return null; let mat = 0, viag = 0; for (const [k, n] of Object.entries(D.cost)) { const q = max(0, n - (w?.paid[k] || 0)); mat += q * (ctx.V[k] ?? .1); viag += ceil(q / 3) }
    const gente = ajuda(s, a, a.cave), h = max(0, D.h * (w?.hm || 1) - (w?.prog.h || 0)) * (gente > 1.5 ? emDois(key) : 1), turnos = max(1, viag + ceil(h / (.8 * max(.2, s.econ.sk(a, 'b'))))), feito = w ? Works.progress(w) : 0;
    return Valor.projeto(s, a, { fluxoPorMin: fluxo, vida: 60, turnosFaltam: max(1, turnos / gente), custoMaterial: mat / gente, chanceTerminar: clamp(.55 + .25 * gente / turnos + .2 * feito), custoTurno: ctx.work(t) + ctx.travel(w || a.cave) });
  }
  function planta(s, a) { if (a.casaPlano && a.designs.has(a.casaPlano) && Predio.ler(a.casaPlano)) return a.casaPlano; const tem = k => s.works.some(w => w.done && !w.dead && w.home === a.cave && w.type === k); if (a.designs.has('sobrado') && !tem('sobrado') && tem('taipa')) return 'sobrado'; if (a.designs.has('taipa') && !tem('taipa') && tem('palhoca')) return 'taipa'; return null }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.pregnant || a.dentro || !a.cave || !a.designs) return; const w = aberta(s, a.cave);
    if (!w) { const key = a.designs.size && planta(s, a); if (!key || s.frame < (a.mutAt || 0)) return; a.mutAt = s.frame + FPM; const v = valor(s, a, ctx, key, null, .3); if (v != null && v > 0) ctx.consider({ kind: 'abrirCasa', site: a.cave, design: key, t: .3 }, v); return }
    let give = null, n = 0; for (const [k, q] of faltaMat(w)) { const x = min(q, 3, CavernaUso.available(a, k)); if (x > n + 1e-9) { n = x; give = k } }
    if (give && n > .05) { const v = valor(s, a, ctx, w.type, w, .25); if (v != null) ctx.consider({ kind: 'erguerCasa', site: w, obra: w, give, n, t: .25 }, v - n * (ctx.V[give] ?? .1) * .25) }
    const h = des(w.type).h * (w.hm || 1) - w.prog.h; if (h > .02) { const t = min(.8, h / ritmo(w, a) / max(.2, s.econ.sk(a, 'b'))), v = valor(s, a, ctx, w.type, w, t); if (v != null) ctx.consider({ kind: 'erguerCasa', site: w, obra: w, t }, v) }
  }
  const label = (s, a, t) => [t.kind === 'abrirCasa' ? 'Marcando o lugar de uma casa' : t.give ? 'Levando material para a casa' : 'Erguendo a casa com os vizinhos', 'build'];
  function finish(s, a, t) { return t.kind === 'abrirCasa' ? abre(s, a, t.design) : poe(s, a, t) }
  function abre(s, a, key) {
    if (!on(s) || !des(key) || aberta(s, a.cave)) return 0; const p = Predio.ler(key), G = p ? Predio.lugar(s, a, key) : Works.placeDry(s, a.cave, (a.id * 37 % 5 - 2) * 7); if (!G) { a.detail = 'Não havia chão livre para a obra.'; return 0 }
    const w = Works.make(s, key, G.x, G.y, { home: a.cave, owner: a.id, starter: a.id, mutirao: true, poe: new Map(), ultimo: s.frame, ...(p ? { lotes: G.lotes } : {}) }); tally(s, 'aberta'); a.detail = 'Marcou o lugar da casa.'; s.emit('build', a.id, a.name + ' marcou o lugar de uma ' + nome(w) + ' e espera a ajuda de quem mora ali.', 1, w.x, w.y); return 1;
  }
  function poe(s, a, t) {
    const w = t.obra; if (!w || w.done || w.dead || w.home !== a.cave) return 0; const antes = Works.progress(w), c = w.poe.get(a.id) || { h: 0, m: 0 }; let got = 0;
    if (t.give) { const q = min(t.n, max(0, des(w.type).cost[t.give] - w.paid[t.give])); got = s.econ.use(a, t.give, q); if (got <= 0) { a.detail = 'O material já não fazia falta.'; return 0 } s.acc.input[t.give] = (s.acc.input[t.give] || 0) + got; w.paid[t.give] += got; c.m += got; a.detail = 'Levou material para a casa.' }
    else { const x = min(t.t * s.econ.sk(a, 'b') * ritmo(w, a), max(0, des(w.type).h * (w.hm || 1) - w.prog.h)); if (x <= 0) return 0; w.prog.h += x; got = t.t; c.h += t.t; a.exp.b = (a.exp.b || 0) + t.t; a.detail = 'Trabalhou na casa.' }
    w.poe.set(a.id, c); w.builders.set(a.id, parte(c)); w.ultimo = s.frame; tally(s, t.give ? 'material' : 'horas', got); if (typeof ContaHoras !== 'undefined') ContaHoras.capitalBuild(s, a, 'obra', w.type, max(0, Works.progress(w) - antes));
    if (!faltaMat(w).length && w.prog.h >= des(w.type).h * (w.hm || 1) - .02) pronta(s, w); return got;
  }
  const parte = c => c.h + UNI * c.m;
  // Cada cômodo vai a quem está mais por receber. Devolve um dono por cômodo.
  function divide(L, n) { const T = L.reduce((v, x) => v + x[1], 0), D = [], tem = new Map(); if (!(T > 0)) return D; const C = L.filter(x => x[1] / T * n >= .5 - 1e-9), Q = C.length ? C : [L.reduce((b, x) => x[1] > b[1] ? x : b)]; for (let i = 0; i < n; i++) { const g = Q.reduce((b, x) => x[1] / T * n - (tem.get(x[0]) || 0) > b[1] / T * n - (tem.get(b[0]) || 0) + 1e-9 ? x : b); D.push(g[0]); tem.set(g[0], (tem.get(g[0]) || 0) + 1) } return D }
  function pronta(s, w) {
    w.done = true; s.wstats.built++; const L = [...w.poe].map(([id, c]) => [id, parte(c)]).filter(([id]) => s.all[id] && !s.all[id].dead), chefe = L.reduce((b, x) => x[1] > b[1] ? x : b, L[0]);
    if (Predio.ler(w.type)) Predio.built(s, s.all[w.starter] ?? s.all[chefe[0]], w, { lotes: w.lotes }); const S = Predio.salas(s, w); w.donos = divide(L, S ? S.length : 1); w.owner = w.donos[0]; const n = new Set(w.donos).size; tally(s, 'pronta'); tally(s, 'gente', L.length); if (n > 1) tally(s, 'variosDonos');
    s.emit('build', w.owner, 'Ergueram uma ' + nome(w) + ': ' + L.length + (L.length === 1 ? ' pessoa pôs' : ' pessoas puseram') + ' a sua parte; ' + (n === 1 ? 'os cômodos ficaram com ' + s.all[w.owner].name : 'os cômodos ficaram com ' + n + ' donos') + '.', 1, w.x, w.y);
  }
  function minute(s) { if (!on(s)) return; for (const w of s.works.filter(w => w.mutirao && !w.done && !w.dead && s.frame - w.ultimo > LARGA)) { w.dead = true; s.works.splice(s.works.indexOf(w), 1); s.objects.delete(w.uid); tally(s, 'largada'); s.emit('build', null, 'Largaram a obra de uma ' + nome(w) + '; o que se pôs nela se perdeu.', 1, w.x, w.y) } }
  // ---------- donos ----------
  const dono = (w, i) => w.donos?.[i] ?? w.owner, temParte = (w, id) => w.owner === id || !!w.donos?.includes(id);
  function subiu(w, a, K) { if (w.donos) { while (w.donos.length < Predio.ler(w.type).A * K - K) w.donos.push(w.owner); for (let i = 0; i < K; i++) w.donos.push(a.id) } }
  function herda(s, a, heir) { for (const w of s.works) if (w.donos?.includes(a.id)) { w.donos = w.donos.map(id => id === a.id ? heir ? heir.id : -1 : id); tally(s, 'herdada') } }
  function texto(s, w) { if (w.mutirao && !w.done) return 'Obra aberta a quem mora ali: ' + w.poe.size + (w.poe.size === 1 ? ' pessoa já pôs' : ' pessoas já puseram') + ' a sua parte.'; if (!w.donos) return ''; const C = new Map(); for (const id of w.donos) C.set(id, (C.get(id) || 0) + 1); return 'Cômodos: ' + [...C].map(([id, n]) => (s.all[id]?.name || 'sem dono') + ' ' + n).join(', ') + '.' }
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('mut_')).map(([k, v]) => [k.slice(4), +v.toFixed(2)]));
  return { on, KINDS, options, label, finish, minute, valor, planta, aberta, divide, dono, temParte, subiu, herda, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Mutirao', ordem: 281, mod: Mutirao });
