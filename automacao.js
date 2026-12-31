/* automacao.js — Engenho: uma máquina que mói sozinha com a força do moinho ou da caldeira (#49, parte "automação").
   A obra `engenho` (works.js) fica ao lado de uma fonte de força (a mesma de eletricidade.js: moinho d'água rodando, moinho de vento, caldeira com lenha no abrigo do dono).
   A cada 10 min, se está alimentada e o dono é vivo, sabe uma receita de moer (op 'moer') e tem os insumos no abrigo, o engenho faz UM lote sem ninguém ao lado:
   gasta e produz pela mesma conta da tarefa de processar (technic.js: insumos de r.amt×lote, saída r.y×lote×(.8+.35·habilidade) do dono), sem tempo do dono. Caldeira gasta .25
   de lenha por lote (acc.input.w). A máquina só substitui o ATO repetitivo; quem decide o que moer continua sendo o dono, ao guardar grão no abrigo. Sem rng.
   Contadores s.tot.autoLotes, autoSaida (produzido), autoHorasPoupadas (tempo de mão que o lote teria custado, r.t×lote). cfg.automacao=0 desliga.
   DESGASTE: cada lote tira .02 x lote da integridade (w.inteiro). Abaixo de .1 o engenho para (autoQuebra). Abaixo de .35 quem ganha com ele (o dono) pode consertar:
   .8 de madeira e .1 de pedra, lançados em acc.input (autoReparo). cfg.engenhoDesgaste=0 volta ao engenho que não se gasta. Os números copiam os do moinho (moinhotempo.js).
   NÃO feito: outras receitas (só moer), vários donos, trabalho em série encadeado, o coeficiente de trabalho L. Lote máximo 1,5 e passo de 10 min são palpites meus. */
var Automacao = (() => {
  'use strict';
  const { hypot, min } = Math, LENHA = .25, LOTE = 1.5, GASTO = .02, MADEIRA = .8, PEDRA = .1, CONSERTO = 1.2;
  const KINDS = new Set(['repararengenho']);
  const gasta = s => s.cfg.engenhoDesgaste !== 0;
  const on = s => s.cfg.automacao !== 0;
  const T = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const moer = (s, a) => { for (const id of a.tech || []) { const r = s.tech.byId.get(id); if (r?.op === 'moer' && r.ins.every((k, i) => CavernaUso.available(a, k) >= r.amt[i])) return r; } return null; };
  function minute(s) {
    if (!on(s) || s.tick % 10 || typeof Eletricidade === 'undefined') return;
    const E = s.econ;
    for (const w of s.works) {
      if (w.type !== 'engenho' || !w.done || w.dead) continue;
      const o = s.all[w.owner]; if (!o || o.dead) continue;
      w.inteiro ??= 1; if (gasta(s) && w.inteiro < .1) continue;
      const f = Eletricidade.fonte(s, w); if (!f) continue;
      const r = moer(s, o); if (!r) continue;
      if (f.tipo === 'vapor' && (o.cave?.stock.w || 0) < LENHA) continue;
      const scale = min(LOTE, ...r.ins.map((k, i) => E.unit(k) ? 1 : CavernaUso.available(o, k) / r.amt[i]));
      if (!(scale > .2)) continue;
      if (f.tipo === 'vapor') { const x = E.use(o, 'w', LENHA); s.acc.input.w += x; }
      for (let i = 0; i < r.ins.length; i++) { const k = r.ins[i]; if (r.keep.includes(i)) continue; const x = E.use(o, k, r.amt[i] * scale); s.acc.input[k] += x; }
      const n = E.produce(s, o, r.out, r.y * scale * (.8 + .35 * E.sk(o, 'k')));
      r.uses++; if (gasta(s)) { w.inteiro = Math.max(0, w.inteiro - GASTO * scale); if (w.inteiro < .1) { T(s, 'autoQuebra'); s.emit('destroy', null, 'O engenho de moer de ' + o.name + ' gastou as peças e parou.', 1, w.x, w.y); } }
      T(s, 'autoLotes'); T(s, 'autoSaida', n); T(s, 'autoHorasPoupadas', r.t * scale);
    }
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult) return;
    if (gasta(s) && (a.energy ?? 100) >= 35) for (const w of s.works) {
      if (w.type !== 'engenho' || !w.done || w.dead || w.owner !== a.id || !(w.inteiro < .35)) continue;
      if (CavernaUso.available(a, 'w') < MADEIRA || CavernaUso.available(a, 's') < PEDRA) continue;
      // Vale o tempo de mão que os lotes até o próximo conserto poupariam, descontados o material, o trabalho e a ida.
      const r = [...a.tech || []].map(id => s.tech.byId.get(id)).find(x => x?.op === 'moer'); if (!r) continue;
      const v = ctx.work(r.t * (1 - w.inteiro) / GASTO * .5) - ctx.work(CONSERTO) - ctx.travel(w) - (MADEIRA * (ctx.V.w || 0) + PEDRA * (ctx.V.s || 0)) * .6;
      ctx.consider({ kind: 'repararengenho', site: w, t: CONSERTO }, v);
    }
    if (!a.designs || a.designs.has('engenho') || !moer(s, a)) return;
    const perto = (s.works || []).some(w => w.done && !w.dead && ['moinho', 'moinhoVento', 'caldeira'].includes(w.type) && (w.owner === a.id || dist(w, a.cave) < 260));
    if (perto) Works.conceive(s, a, 'engenho', 'ao moer sempre o mesmo grão e ver a roda girando sozinha');
  }
  function finish(s, a, t) {
    const w = t.site; if (!on(s) || !w || w.dead || !w.done || dist(w, a) > 110 || !((w.inteiro ?? 1) < .35)) return 0;
    if (CavernaUso.available(a, 'w') < MADEIRA || CavernaUso.available(a, 's') < PEDRA) return 0;
    s.acc.input.w += s.econ.use(a, 'w', MADEIRA); s.acc.input.s += s.econ.use(a, 's', PEDRA); w.inteiro = 1; T(s, 'autoReparo');
    s.emit('build', a.id, a.name + ' consertou o engenho de moer.', 1, w.x, w.y); a.detail = 'Consertou o engenho.'; return 1;
  }
  const label = () => ['Consertando o engenho', 'build'];
  const summary = s => { const t = s.tot || {}; return { quebras: t.autoQuebra || 0, reparos: t.autoReparo || 0, lotes: t.autoLotes || 0, saida: +(t.autoSaida || 0).toFixed(2), horasPoupadas: +(t.autoHorasPoupadas || 0).toFixed(2) } };
  return { KINDS, minute, options, finish, label, summary, on };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Automacao', ordem: 100, mod: Automacao });