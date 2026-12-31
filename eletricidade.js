/* eletricidade.js — Dínamo: a força do moinho (água ou vento) ou da caldeira vira luz de noite (#49, parte "eletricidade").
   A obra `dinamo` (works.js) só pensa nela quem já tem moinho, moinho de vento ou caldeira e sente o escuro (Pavor.need). Fica ENERGIZADA no minuto em que há, a menos de 70 px,
   uma fonte de força girando: moinho d'água que roda (MoinhoTempo.runs), moinho de vento pronto, ou caldeira com lenha no abrigo do dono (gasta .25 de lenha a cada 10 min,
   lançada em acc.input.w). Energizada e à noite, acende luz de 90 px: entra em Fogueiras.lightAt (quem está no raio não está exposto ao escuro, Pavor.lit; feras recuam como
   de uma tocha). Sem rng. Contadores s.tot.eletMinEnerg (minutos energizada), eletMinLuz (minutos de luz noturna), eletLenha. cfg.eletricidade=0 desliga.
   NÃO feito: transmissão por fio até outros lugares, aparelhos elétricos (só luz), automação, o coeficiente de trabalho L (Sraffa). Raios e gasto de lenha são palpites meus. */
var Eletricidade = (() => {
  'use strict';
  const { hypot } = Math, FPM = 120, R_FONTE = 70, R_LUZ = 90, LENHA = .25;
  const on = s => s.cfg.eletricidade !== 0;
  const T = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const fonte = (s, w) => {
    for (const f of s.works) {
      if (!f.done || f.dead || f === w || dist(f, w) > R_FONTE) continue;
      if (f.type === 'moinho' && (typeof MoinhoTempo === 'undefined' || MoinhoTempo.runs(s, f))) return { f, tipo: 'agua' };
      if (f.type === 'moinhoVento') return { f, tipo: 'vento' };
      if (f.type === 'caldeira' && s.cfg.vapor !== 0) { const o = s.all[f.owner]; if (o && !o.dead && (o.cave?.stock.w || 0) >= LENHA) return { f, tipo: 'vapor', dono: o }; }
    }
    return null;
  };
  const dinamos = s => (s.works || []).filter(w => w.type === 'dinamo' && w.done && !w.dead);
  function minute(s) {
    if (!on(s)) return;
    for (const w of dinamos(s)) {
      const f = fonte(s, w);
      if (f?.tipo === 'vapor' && s.tick % 10 === 0) { const x = s.econ.use(f.dono.cave, 'w', LENHA); s.acc.input.w += x; T(s, 'eletLenha', x); if (x < LENHA - 1e-9) { w.energizado = false; continue } }
      w.energizado = !!f;
      if (f) { T(s, 'eletMinEnerg'); if (Life.isNight(s)) T(s, 'eletMinLuz'); }
    }
  }
  const luzes = s => on(s) && Life.isNight(s) ? dinamos(s).filter(w => w.energizado) : [];
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || !a.designs || a.designs.has('dinamo')) return;
    const tem = (s.works || []).some(w => w.done && !w.dead && ['moinho', 'moinhoVento', 'caldeira'].includes(w.type) && (w.owner === a.id || dist(w, a.cave) < 260));
    if (tem && typeof Pavor !== 'undefined' && Pavor.need(s, a) > .15) Works.conceive(s, a, 'dinamo', 'ao ver o giro acender faísca e querer luz à noite');
  }
  const summary = s => { const t = s.tot || {}; return { energizadoMin: t.eletMinEnerg || 0, luzMin: t.eletMinLuz || 0, lenha: +(t.eletLenha || 0).toFixed(2) } };
  return { minute, options, luzes, summary, on, R_LUZ, fonte };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Eletricidade', ordem: 100, mod: Eletricidade });