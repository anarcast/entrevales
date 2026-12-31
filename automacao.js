/* automacao.js — Engenho: uma máquina que mói sozinha com a força do moinho ou da caldeira (#49, parte "automação").
   A obra `engenho` (works.js) fica ao lado de uma fonte de força (a mesma de eletricidade.js: moinho d'água rodando, moinho de vento, caldeira com lenha no abrigo do dono).
   A cada 10 min, se está alimentada e o dono é vivo, sabe uma receita de moer (op 'moer') e tem os insumos no abrigo, o engenho faz UM lote sem ninguém ao lado:
   gasta e produz pela mesma conta da tarefa de processar (technic.js: insumos de r.amt×lote, saída r.y×lote×(.8+.35·habilidade) do dono), sem tempo do dono. Caldeira gasta .25
   de lenha por lote (acc.input.w). A máquina só substitui o ATO repetitivo; quem decide o que moer continua sendo o dono, ao guardar grão no abrigo. Sem rng.
   Contadores s.tot.autoLotes, autoSaida (produzido), autoHorasPoupadas (tempo de mão que o lote teria custado, r.t×lote). cfg.automacao=0 desliga.
   NÃO feito: outras receitas (só moer), vários donos, trabalho em série encadeado, o coeficiente de trabalho L. Lote máximo 1,5 e passo de 10 min são palpites meus. */
var Automacao = (() => {
  'use strict';
  const { hypot, min } = Math, LENHA = .25, LOTE = 1.5;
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
      const f = Eletricidade.fonte(s, w); if (!f) continue;
      const r = moer(s, o); if (!r) continue;
      if (f.tipo === 'vapor' && (o.cave?.stock.w || 0) < LENHA) continue;
      const scale = min(LOTE, ...r.ins.map((k, i) => E.unit(k) ? 1 : CavernaUso.available(o, k) / r.amt[i]));
      if (!(scale > .2)) continue;
      if (f.tipo === 'vapor') { const x = E.use(o, 'w', LENHA); s.acc.input.w += x; }
      for (let i = 0; i < r.ins.length; i++) { const k = r.ins[i]; if (r.keep.includes(i)) continue; const x = E.use(o, k, r.amt[i] * scale); s.acc.input[k] += x; }
      const n = E.produce(s, o, r.out, r.y * scale * (.8 + .35 * E.sk(o, 'k')));
      r.uses++; T(s, 'autoLotes'); T(s, 'autoSaida', n); T(s, 'autoHorasPoupadas', r.t * scale);
    }
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || !a.designs || a.designs.has('engenho') || !moer(s, a)) return;
    const perto = (s.works || []).some(w => w.done && !w.dead && ['moinho', 'moinhoVento', 'caldeira'].includes(w.type) && (w.owner === a.id || dist(w, a.cave) < 260));
    if (perto) Works.conceive(s, a, 'engenho', 'ao moer sempre o mesmo grão e ver a roda girando sozinha');
  }
  const summary = s => { const t = s.tot || {}; return { lotes: t.autoLotes || 0, saida: +(t.autoSaida || 0).toFixed(2), horasPoupadas: +(t.autoHorasPoupadas || 0).toFixed(2) } };
  return { minute, options, summary, on };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Automacao', ordem: 100, mod: Automacao });