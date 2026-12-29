/* escritura.js — O que a tabuleta muda no pacto (SPEC §11.2, itens 1 e 3; Issue #142). A casa e o registro são de registro.js.
   COMBINAR PERTO DE UMA CASA DE TABULETAS: quem mora ao alcance de uma casa com administrador vivo conta com o registro do que combinar. Quanto mais
     a casa já registrou, mais se conta com isso (cover). Vigiar, medir e fazer cumprir custa menos (Regras.txCost) e conhecer bem o outro
     faz menos falta (Social.pactRel). Sem casa por perto nada muda.
   NÃO ESQUECER: a dívida de pacto registrado já não se apaga com o tempo (social.js, memoryDecay).
   DÍVIDA DEPOIS DA MORTE: a dívida registrada passa ao herdeiro do devedor, e o crédito ao herdeiro do credor. Quem herdou a dívida paga em comida
     quando tem mais que o sustento da casa. Sem herdeiro, sem casa de pé ou depois de 20 min, ela acaba. Dívida só de palavra morre com a pessoa.
   cfg.escritura=0 desliga. Medidas: s.tot.escHerdadas, escPaga (comida), escPerdidas. */
const Escritura = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, R = 650, PRAZO = 20 * FPM;
  const on = s => s.cfg.escritura !== 0 && s.cfg.registro !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const near = (h, a) => hypot(h.x - a.cave.x, h.y - a.cave.y) < R;
  // 0 a 1: o quanto os dois podem contar com o registro do pacto.
  function cover(s, a, b) {
    if(typeof ReifyRegimes!=='undefined'&&ReifyRegimes.on(s))return 0;
    const hs = s.arch?.houses; if (!hs?.length || !on(s)) return 0;
    let w = 0;
    for (const h of hs) { if (h.dead || !h.regs) continue; const k = s.all[h.keeper]; if (!k || k.dead || !near(h, a) || !near(h, b)) continue; w = max(w, h.regs / (h.regs + 3)); }
    return w;
  }
  const alive = (s, id) => { const a = s.all[id]; return a && !a.dead ? a : null; };
  // Chamado na morte de a, com os pactos dela ainda de pé e o herdeiro já conhecido.
  function death(s, a, heir, pacts) {
    if (!on(s)) return;
    const list = s.escDividas ??= [], h = id => s.arch?.houses.find(h => h.id === id && !h.dead);
    for (const p of pacts) {
      if (!p.reg || p.ga != null || p.gb != null || !h(p.reg.by)) continue;
      for (const d of p.unrepaired || []) {
        // Uma falta vale a parcela prometida de um minuto de produção (cerca de 1 de comida por minuto).
        const q = d.amount * max(.05, d.clause?.frac || .1); if (q < .02) continue;
        list.push({ de: d.agentId, para: d.agentId === p.a ? p.b : p.a, q, casa: p.reg.by, ate: s.frame + PRAZO });
      }
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i]; if (d.de !== a.id && d.para !== a.id) continue;
      const k = d.de === a.id ? 'de' : 'para';
      if (!heir || heir.id === d[k === 'de' ? 'para' : 'de']) { list.splice(i, 1); tally(s, 'escPerdidas'); continue; }
      d[k] = heir.id; tally(s, 'escHerdadas');
    }
  }
  function minute(s) {
    const list = s.escDividas; if (!list?.length || !on(s)) return;
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i], a = alive(s, d.de), b = alive(s, d.para), h = s.arch.houses.find(h => h.id === d.casa && !h.dead);
      if (!a || !b || !h || a.cave === b.cave || s.frame > d.ate) { list.splice(i, 1); tally(s, 'escPerdidas'); continue; }
      const food=CavernaUso.on(s)?s.econ.FOOD.reduce((n,k)=>n+CavernaUso.available(a,k),0):s.econ.foodOf(a.cave.stock);
      let left = min(d.q, food - 2 * Social.needOf(s, a)); if (left <= .01) continue;
      for (const k of s.econ.FOOD) {
        if (left <= 1e-6) break;
        const x = CavernaUso.on(s)?CavernaUso.handoff(s,a,b,k,left):s.econ.whole(k, min(left, a.cave.stock[k] || 0)); if (!(x > 1e-9)) continue;
        if(!CavernaUso.on(s)){a.cave.stock[k] -= x; b.cave.stock[k] = (b.cave.stock[k] || 0) + x} left -= x; d.q -= x; tally(s, 'escPaga', x); s.acc.flows.compensation = (s.acc.flows.compensation || 0) + x;
      }
      if (d.q < .02) { list.splice(i, 1); Social.observe(s, b, a.id, true, .5); s.emit('pact', a.id, a.name + ' pagou a ' + b.name + ' uma dívida herdada, gravada na tabuleta.', 0, h.x, h.y); }
    }
  }
  function summary(s) { const t = s.tot || {}; return { casas: (s.arch?.houses || []).filter(h => !h.dead).length, abertas: s.escDividas?.length || 0, herdadas: t.escHerdadas || 0, paga: +(t.escPaga || 0).toFixed(2), perdidas: t.escPerdidas || 0 }; }
  return { cover, death, minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Escritura', ordem: 100, mod: Escritura });
