/* sustento.js — Pacto de sustento a quem gesta, amamenta ou cria (SPEC Demografia §1, D2, Issue #263).
   A cláusula 'care' já existia, mas só dentro de uma união exclusiva. Aqui o pai e a mãe de uma mesma criança (ou gestação), morando em abrigos
   diferentes, podem combinar só o sustento, sem exclusividade: de graça ('sustento') ou com socorro de volta ('sustento mútuo').
   REPASSE (c.sus): a parcela combinada acompanha a necessidade de quem recebe (Social.needOf): sobe na gestação e na lactação, quando ela produz
     menos e gasta mais, cai conforme os filhos crescem e para quando não há mais necessidade.
   ACEITE: cada um só assina se o pacto vale mais que comer o que produz (Social.pactUtility). O filho em comum abate metade do custo de quem paga.
     O ganho é por minuto e o pacto dura ao menos 8 min: é o ganho desses 8 min que se compara ao que se deixa de fazer (Oportunidade.threshold).
   PEDIR (tarefa 'pedirSustento'): os pais moram longe e quase não se cruzam. A mãe com pouca comida pode ir até o pai e pedir; vale o sustento
     esperado pela chance que ela vê de ele aceitar (começa em metade e aprende com os pedidos), menos a caminhada. Recusada, espera 4 min.
   NORMA 'nocare' (contrário de 'care', Conduct.MIRROR): cada um cria os seus. Nasce do costume de quem podia dar e não deu; onde vale, o pacto não é proposto.
   cfg.sustento=0 desliga. Medida: s.tot.sustentoComida (comida entregue por esses pactos). */
const Sustento = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, DUR = 8;
  const KINDS = new Set(['pedirSustento']);
  const RULE = { label: () => 'Cada um cria os seus: não entregar comida a quem cria os filhos que tem com você' };
  const on = s => s.cfg.sustento !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  function norm(ativo) {
    if (ativo) { Social.RULES.nocare ??= RULE; Conduct.MIRROR.nocare ??= 'care'; }
    else { delete Social.RULES.nocare; delete Conduct.MIRROR.nocare; }
  }
  const init = s => norm(on(s));
  // Os dois têm um filho pequeno ou uma gestação em comum.
  function parents(s, a, b) {
    if (a.pregnant?.father === b.id || b.pregnant?.father === a.id) return true;
    return (a.kids || []).some(id => { const k = s.all[id]; return k && !k.dead && k.age < 8 && b.kids?.includes(id); });
  }
  // Quanto da parcela combinada é devida agora: 1 para quem amamenta uma criança (.6 + .25 acima do sustento próprio).
  const mult = (s, x) => max(0, min(1.6, (Social.needOf(s, x) - 1) / .85));
  const promised = (s, a, b) => s.pacts.some(p => p.ga == null && p.gb == null && (p.a === a.id && p.b === b.id || p.a === b.id && p.b === a.id) && [...p.ta, ...p.tb].some(c => c.verb === 'care'));
  // Quem recebe é a mãe: é nela que a gestação e a lactação tiram trabalho.
  function designs(s, a, b) {
    if (!on(s) || a.sex === b.sex || !a.adult || !b.adult || a.cave === b.cave) return [];
    const m = a.sex === 'f' ? a : b, p = m === a ? b : a;
    if (!parents(s, a, b) || mult(s, m) <= 0 || promised(s, a, b)) return [];
    const r = Social.rule(s, 'nocare', p); if (r) { Social.tally(s, p, true, r); return []; }
    const care = f => Social.C('care', f, { sus: 1 }), out = [];
    const put = (kind, back) => out.push({ kind, grid: true, dur: DUR, make: (x, y) => m === a ? { ta: back ? [Social.C('aid', x, { res: 'food' })] : [], tb: [care(y)] } : { ta: [care(x)], tb: back ? [Social.C('aid', y, { res: 'food' })] : [] } });
    put('sustento', false); put('sustento mútuo', true);
    return out;
  }
  const partners = (s, m) => {
    const ids = new Set(m.kids.filter(id => s.all[id] && !s.all[id].dead && s.all[id].age < 8).map(id => s.all[id].father)); if (m.pregnant) ids.add(m.pregnant.father);
    return [...ids].map(id => s.all[id]).filter(p => p && !p.dead && p.cave !== m.cave);
  };
  function options(s, a, ctx) {
    if (!on(s) || a.sex !== 'f' || !a.adult || (a.pediuSust || 0) > s.frame || Life.isNight(s) || mult(s, a) <= 0) return;
    const food = s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock); if (food > 2 * Social.needOf(s, a)) return;
    const h = a.sustHist || { sim: 1, n: 2 };
    for (const p of partners(s, a)) {
      if (hypot(p.x - a.x, p.y - a.y) > 700 || p.task?.kind === 'sleep' || promised(s, a, p) || Social.rule(s, 'nocare', p)) continue;
      // O que ela espera: um quinto do que ele costuma produzir, na medida da necessidade, por 8 min.
      const prod = s.econ.FOOD.reduce((v, k) => v + (p.rate[k] || 0), 0);
      const v = h.sim / h.n * Social.rel(a, p.id) * .2 * prod * .8 * mult(s, a) * DUR * (ctx.V.f || 0) - ctx.work(.15) - ctx.travel(p);
      ctx.consider({ kind: 'pedirSustento', site: p, t: .15, aim: { x: p.x, y: p.y } }, v);
    }
  }
  function finish(s, a, t) {
    const p = t.site; if (!p || p.dead) return 0;
    if (hypot(p.x - a.x, p.y - a.y) > 160) { a.pediuSust = s.frame + FPM; a.detail = 'Não encontrou ' + p.name + '.'; return 0; }
    a.pediuSust = s.frame + 4 * FPM; tally(s, 'sustentoPedidos');
    const ok = !promised(s, a, p) && Social.ask(s, a, p, d => d.dur && d.kind.startsWith('sustento'));
    const h = a.sustHist ??= { sim: 1, n: 2 }; h.n++; if (ok) { h.sim++; tally(s, 'sustentoAceitos'); }
    a.detail = ok ? p.name + ' aceitou ajudar no sustento da criança.' : p.name + ' não aceitou ajudar no sustento.';
    return ok ? 1 : 0;
  }
  const label = t => ['Indo pedir sustento a ' + (t.site?.name || 'alguém'), 'gift'];
  // O costume contrário: tinha comida de sobra, a mãe do filho dele passava aperto em outro abrigo e nada foi combinado.
  function minute(s) {
    if (!on(s)) return;
    const food = x => s.econ.foodOf(x.stock) + s.econ.foodOf(x.cave.stock);
    for (const m of s.agents) {
      if (m.dead || m.sex !== 'f' || mult(s, m) <= 0 || food(m) >= 1.5) continue;
      for (const p of partners(s, m)) { if (food(p) > 4 && !promised(s, m, p) && s.rng() < .05) Social.record(s, p, 'nocare'); }
    }
  }
  const paid = (s, n) => tally(s, 'sustentoComida', n);
  function summary(s) { return { pactos: s.pacts.filter(p => [...p.ta, ...p.tb].some(c => c.sus)).length, pedidos: s.tot?.sustentoPedidos || 0, aceitos: s.tot?.sustentoAceitos || 0, comida: +(s.tot?.sustentoComida || 0).toFixed(2), regra: s.rules.filter(r => r.kind === 'nocare').length }; }
  if (typeof Social !== 'undefined' && typeof Conduct !== 'undefined') norm(true);
  return { KINDS, options, finish, label, init, minute, designs, mult, parents, paid, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Sustento', ordem: 100, mod: Sustento });
