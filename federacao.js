/* federacao.js — Saída livre das federações de fundos (SPEC §10.2, "direito de saída"; Issue #182, parte das federações).
   Antes um fundo federado só se separava se mudasse de regime. Agora, a cada 6 min, os membros de cada lado votam, e cada um pesa:
     CONTA    o que os seus tiraram no outro fundo com fichas da casa menos o que os de lá tiraram aqui, por pessoa e por minuto, desde o último voto;
              quem é mais solidário releva parte do prejuízo;
     SAQUE    o que gente do fundo parceiro saqueou daqui, no mesmo período, sem desconto;
     CONFIANÇA média do que a pessoa pensa dos membros de lá que ela já conhece (.35 é o mesmo piso exigido para se federar).
   Maioria contra: o fundo sai sozinho, sem multa e sem precisar do sim do outro. As fichas da casa deixam de valer lá, que é o custo de sair.
   Os dois só voltam a se federar depois de 12 min. cfg.fedSaida=0 desliga. Medidas: s.tot.fedVotos, fedSaidas, fedSaque. */
const Federacao = (() => {
  'use strict';
  const { max } = Math, FPM = 120, WAIT = 12 * FPM, FLOOR = .35;
  const on = s => s.cfg.fedSaida !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const base = (s, C) => ({ f: s.frame, i: C.clearIn || 0, o: C.clearOut || 0, r: C.fedRaid || 0 });
  const barred = (s, C, D) => on(s) && [[C, D], [D, C]].some(([x, y]) => x.fedOut?.id === y.id && s.frame - x.fedOut.f < WAIT);
  // Quanto vale, para esta pessoa, continuar federada.
  function worth(s, a, them, net, raid) {
    let n = 0, v = 0; for (const b of them) if (a !== b && a.rep.has(b.id)) { v += Social.rel(a, b.id); n++; }
    const sol = a.solidarity ?? .5;
    return (net < 0 ? net * (1 - .6 * sol) : net) - raid + .5 * ((n ? v / n : Social.rel(a, -1)) - FLOOR);
  }
  // list: fundos do minuto ({f, C, ms}), como em Conselhos.federate.
  function review(s, list) {
    if (!on(s)) return;
    for (const x of list) {
      const C = x.C, y = C.fed != null ? list.find(z => z.f.id === C.fed) : null;
      if (!y) { C.fedBase = null; continue; }
      if (C.fedBase?.id !== y.f.id) { C.fedBase = { id: y.f.id, ...base(s, C) }; continue; }
      const B = C.fedBase, min = (s.frame - B.f) / FPM; if (min < 6 || !x.ms.length) continue;
      const per = x.ms.length * min, net = ((C.clearOut || 0) - B.o - (C.clearIn || 0) + B.i) / per, raid = max(0, (C.fedRaid || 0) - B.r) / per;
      const no = x.ms.filter(a => worth(s, a, y.ms, net, raid) < 0).length;
      tally(s, 'fedVotos'); C.fedBase = { id: y.f.id, ...base(s, C) };
      if (no * 2 <= x.ms.length) continue;
      for (const z of [C, y.C]) { z.fed = null; z.delegate = null; z.fedBase = null; }
      C.fedOut = { id: y.f.id, f: s.frame }; tally(s, 'fedSaidas');
      s.emit('rule', x.ms[0].id, 'O fundo ' + (x.f.id + 1) + ' deixou a federação com o fundo ' + (y.f.id + 1) + ' (' + no + ' de ' + x.ms.length + ' votaram pela saída).', 1, x.f.x, x.f.y);
    }
  }
  // Saque feito por membro do fundo parceiro.
  function raided(s, a, f, r, got) {
    if (!on(s) || !(got > 0)) return;
    const C = s.cons?.F?.[f.id]; if (C?.fed == null || !s.cons.F[C.fed]?.mem.has(a.id)) return;
    const v = got * max(.02, s.cons.lambda?.[r] ?? .02); C.fedRaid = (C.fedRaid || 0) + v; tally(s, 'fedSaque', v);
  }
  function summary(s) { const t = s.tot || {}; return { federados: Object.values(s.cons?.F || {}).filter(C => C.fed != null).length, votos: t.fedVotos || 0, saidas: t.fedSaidas || 0, saque: +(t.fedSaque || 0).toFixed(3) }; }
  return { review, barred, raided, worth, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Federacao', ordem: 100, mod: { summary: Federacao.summary } });
