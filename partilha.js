/* Partilha do fluxo por critério votado (R2-6 b, Issue #531; Gudeman, apportionment). Até aqui quem distribuía o fundo do grupo
   (polity.js 'redistribute') dava sempre aos quatro mais famintos (necessidade). Agora o grupo escolhe o critério, e escolhe
   por voto de quem é membro, revisto a cada 12 min:
   - necessidade: como antes (energia < 60 e pouca comida na mão, os mais fracos primeiro);
   - por igual: todos os membros perto do fundo, em rodízio (quem recebeu há mais tempo primeiro);
   - por trabalho: quem mais pôs no fundo (a.ledger do fundo) primeiro, entre os que têm pouca comida na mão.
   Cada membro vota no critério que mais lhe rende pela própria situação: a parte esperada de cada rodada (faminto divide
   com os famintos; por igual, com quem está perto; por trabalho, a parte do que pôs no fundo), e o gosto pela partilha
   igual (cul[3]) pesa até 30% a mais no critério igual. O peso
   do voto é 1 mais a deferência de partilha que os outros lhe devem (o voto de quem dá pesa mais, como em polity.js).
   Nada é imposto: o critério só muda quem entra na fila de quem recebe; aceitar continua com Comportamento.acceptShare.
   cfg.partilhaVoto=0 volta à necessidade fixa. Medidas: s.tot.partilhaVotos, partilha_<critério> (minutos-grupo em cada um),
   partilhaMuda. */
const Partilha = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, EVERY = 12;
  const CRIT = ['necessidade', 'igual', 'trabalho'];
  const on = s => s.cfg.partilhaVoto !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const fundOf = (s, g) => s.world.funds.find(f => f.built && f.group === g.id) || null;
  const put = (b, f) => { const L = b.ledger?.[f.id]; let v = 0; for (const k in L?.sum || {}) v += L.sum[k] || 0; return v };
  function vote(s, g) {
    const f = fundOf(s, g); if (!f) return;
    const ms = g.members.map(id => s.all[id]).filter(b => b && !b.dead && b.adult);
    if (ms.length < 2) return;
    const near = ms.filter(b => dist(b.cave || b, f) < 500).length || 1;
    let all = 0; for (const b of ms) all += put(b, f);
    const score = { necessidade: 0, igual: 0, trabalho: 0 };
    const isHungry = b => b.energy < 60 && s.econ.foodOf(b.stock) < .8;
    const needy = max(1, min(4, ms.filter(isHungry).length));
    for (const b of ms) {
      // Parte esperada do que se reparte numa rodada, em cada critério (a mesma grandeza nos três): faminto divide com os
      // famintos; por igual, divide com quem está perto; por trabalho, leva a parte do que pôs. O gosto pela partilha igual
      // (cul[3]) pesa até 30% a mais no critério igual.
      const share = all > 1e-9 ? put(b, f) / all : 0;
      const u = { necessidade: isHungry(b) ? 1 / needy : 0, igual: (1 + .3 * (b.cul?.[3] ?? .5)) / max(1, near), trabalho: share };
      let best = 'necessidade'; for (const c of CRIT) if (u[c] > u[best]) best = c;
      let w = 1; for (const id of g.members) { const o = s.all[id]; const d = o?.defer?.partilha?.get(b.id); if (d) w += d }
      score[best] += w;
    }
    let win = g.partilha || 'necessidade'; for (const c of CRIT) if (score[c] > score[win]) win = c;
    tally(s, 'partilhaVotos');
    if (win !== (g.partilha || 'necessidade')) {
      tally(s, 'partilhaMuda');
      s.emit('give', null, g.name + ' decidiu repartir o fundo ' + (win === 'igual' ? 'por igual entre todos' : win === 'trabalho' ? 'conforme o que cada um pôs nele' : 'para quem tem mais fome') + '.', 1, f.x, f.y);
    }
    g.partilha = win;
  }
  function minute(s) {
    if (!on(s)) return;
    const k = Math.round(s.frame / FPM);
    for (const g of s.groups || []) {
      if (g.dead) continue;
      if (k % EVERY === 0) vote(s, g);
      if (g.partilha) tally(s, 'partilha_' + g.partilha);
    }
  }
  // Fila de quem recebe (polity.js needyAt). null = critério de necessidade, o de sempre.
  function recipients(s, g, f, a) {
    if (!on(s) || !g.partilha || g.partilha === 'necessidade') return null;
    const ms = g.members.map(id => s.all[id]).filter(b => b && b !== a && !b.dead && dist(b, f) < 500 && s.econ.foodOf(b.stock) < 1.5);
    if (g.partilha === 'igual') ms.sort((x, y) => (x.partilhaAt || 0) - (y.partilhaAt || 0));
    else ms.sort((x, y) => put(y, f) - put(x, f));
    const out = ms.slice(0, 4); for (const b of out) b.partilhaAt = s.frame;
    return out;
  }
  function summary(s) { const t = s.tot || {}; return Object.fromEntries(CRIT.map(c => [c, t['partilha_' + c] || 0])) }
  return { minute, recipients, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Partilha', ordem: 111, mod: Partilha });
