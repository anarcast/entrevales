/* incomodo.js — A fumaça da oficina e quem a respira (TC-12, #796; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO §54.7, "Dano"). Parte do curtume: a oficina do ferreiro.
   FUMAÇA: fundir solta .6 por minuto de trabalho, forjar .3; esvai-se ×.6/min. Quem está em casa a menos de 110 px respira (a.fumaca, como em
   fumaca.js) e perde um pouco de energia tossindo. Cada um lembra quanto perdeu por causa de qual oficina (a.incomodos).
   QUEIXA: quem perdeu bastante anda até o dono e fala. Os vizinhos dele que também respiram dizem, cada um, por quanto aceitam (a comida que repõe o que
   perdem) ou que não aceitam (doente, ferido, criança pequena em casa, fumaça forte). Se a maioria não aceita, pede-se que pare.
   O DONO responde: PAGA se a oficina lhe rende mais do que o preço; MUDA se é dele, está gasta e ele pode refazer longe; PARA se respeita os vizinhos;
   ou NÃO LIGA, e fica com o rancor e a má fama. Pagar é licença: a dívida vai para o livro (paga em mãos).
   ESPELHO: quem recebe o preço aceita a fumaça e não reclama; se a dívida vence sem paga, a licença cai e a queixa volta.
   LONGE DE CASA: quem ouviu uma queixa ou sofreu com a fumaça não ergue oficina perto da casa dos outros. Ninguém nasce sabendo.
   cfg.incomodo=0 desliga. Sem s.rng. Medidas: s.tot.incomodo_*. */
var Incomodo = (() => {
  'use strict';
  const { min, max, hypot, floor } = Math, FPM = 120, R = 110, VIZ = 260, TOSSE = 2.7, COMIDA = 34, dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.incomodo !== 0 && s.cfg.ferraria !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['incomodo_' + k] = (t['incomodo_' + k] || 0) + n };
  const oficinas = s => (s.fer?.list || []).filter(m => !m.dead && m.built);
  const dela = (a, m) => m.owner === a.id || m.builder === a.id || !!m.contributors?.has(a.id);
  const perda = (a, m) => a.incomodos?.get(m.uid) || 0;
  const licenca = (s, m, a) => m.trato?.tipo === 'paga' && m.trato.ate > s.frame && m.trato.preco.has(a.id);
  const parada = (s, m) => on(s) && m.trato?.tipo === 'para' && m.trato.ate > s.frame;
  // Quanto a oficina rende ao dono por minuto de fogo: metade do valor de uma barra, do que ele mais quer.
  const rende = (s, o) => { const V = s.econ.values(o); return .5 * max(V.bf || 0, V.bc || 0, .1) };
  function minute(s) {
    if (!on(s)) return;
    const L = oficinas(s), fogo = new Map();
    for (const a of s.agents) { const t = a.task; if (!a.dead && t?.phase === 'work' && t.site?.kind === 'smithy' && (t.kind === 'smelt' || t.kind === 'forge')) fogo.set(t.site, (fogo.get(t.site) || 0) + (t.kind === 'smelt' ? .6 : .3)) }
    for (const m of L) {
      const f = fogo.get(m) || 0; m.fumo = (m.fumo || 0) * .6 + f; if (m.fumo < .02) m.fumo = 0;
      if (f) { m.fogos = (m.fogos || 0) + 1; if (m.trato?.tipo === 'paga' && m.trato.ate > s.frame) cobra(s, m) }
      if (m.trato && m.trato.ate <= s.frame) m.trato = null;
      if (m.trato?.tipo === 'paga' && s.pol?.blood?.some(b => b.fumo === m.uid && !b.done && b.until <= s.frame + FPM)) { m.trato = null; tally(s, 'calote') }
    }
    for (const a of s.agents) {
      if (a.dead) continue; const I = a.incomodos;
      if (I) for (const [k, v] of I) v < .05 ? I.delete(k) : I.set(k, v * .92);
      if (!a.cave || a.cave.dead || dist(a, a.cave) > 45) continue;
      for (const m of L) {
        const d = m.fumo ? dist(a.cave, m) : R; if (d >= R || dela(a, m)) continue;
        const dose = .18 * (1 - d / R) * min(1.5, m.fumo), e = min(a.energy, TOSSE * dose);
        a.fumaca = (a.fumaca || 0) + dose; a.energy -= e; (a.incomodos ??= new Map()).set(m.uid, perda(a, m) + e); if (a.adult) a.sabeFumo = 1; tally(s, 'energia', e);
      }
    }
  }
  // O preço de cada vizinho por minuto de fogo entra no livro das dívidas; quem deve leva em mãos (polity.js).
  function cobra(s, m) {
    const o = s.all[m.owner]; if (!o || o.dead || !s.pol?.blood) return;
    for (const [id, q] of m.trato.preco) {
      const v = s.all[id]; if (!v || v.dead) { m.trato.preco.delete(id); continue }
      const b = s.pol.blood.find(b => b.fumo === m.uid && !b.done && b.victim === id);
      if (b) b.due += q; else s.pol.blood.push({ id: ++s.pol.serial, killer: o.id, victim: id, kin: [id], due: max(.1, q), paid: 0, until: s.frame + 12 * FPM, group: v.group, kgroup: o.group, dano: 'preco', fumo: m.uid });
      tally(s, 'devido', q);
    }
  }
  const casaFragil = (s, a) => a.hp < 60 || Object.values(a.ills || {}).some(v => v > .3) || (a.fumaca || 0) > .35 || s.agents.some(k => !k.dead && !k.adult && k.age < 4 && k.cave === a.cave);
  const respira = (s, a, m) => s.agents.filter(b => !b.dead && b.adult && !dela(b, m) && perda(b, m) >= .4 && dist(b.cave, a.cave) <= VIZ);
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || !a.incomodos?.size || s.frame < (a.queixaAt || 0)) return; a.queixaAt = s.frame + FPM;
    for (const m of oficinas(s)) {
      const x = perda(a, m), o = s.all[m.owner]; if (x < 1 || dela(a, m) || !o || o.dead || licenca(s, m, a) || parada(s, m) || s.frame < (m.surdo || 0)) continue;
      // O que espera deixar de perder nos próximos dez minutos, dele e dos de casa, em comida.
      const casa = s.agents.reduce((v, k) => v + (!k.dead && k.cave === a.cave ? perda(k, m) : 0), 0);
      const v = casa / COMIDA * (ctx.V.f || 0) * 3 + (casaFragil(s, a) ? .35 : 0) - .15 * (a.ties.get(o.id) || 0) - ctx.work(.15) - ctx.travel(o);
      if (v > 0) ctx.consider({ kind: 'queixarFumo', site: o, oficina: m.uid, t: .15 }, v);
    }
  }
  function finish(s, a, t) {
    const o = t.site, m = oficinas(s).find(m => m.uid === t.oficina); if (!on(s) || !m || !o || o.dead || dist(a, o) > 80) return 0;
    const Q = respira(s, a, m); if (!Q.includes(a)) Q.push(a);
    const nao = Q.filter(b => casaFragil(s, b)), preco = new Map(); let soma = 0;
    // Cada um pede a comida que repõe o que perde por minuto de fogo; quem tem fome pede mais.
    for (const b of Q) { const q = max(.002, perda(b, m) / max(1, min(10, m.fogos || 1)) / COMIDA * (1 + max(0, 60 - b.energy) / 60)); preco.set(b.id, q); soma += q }
    const V = s.econ.values(o), recusa = nao.length * 2 > Q.length; o.sabeFumo = 1; tally(s, 'queixa');
    const respeito = Q.reduce((v, b) => v + .5 * Social.rel(o, b.id) + .4 * min(1, o.ties.get(b.id) || 0) + (b.group >= 0 && b.group === o.group ? .25 : 0), 0) * (.4 + (o.solidarity ?? .5)) / 2, apego = rende(s, o);
    let r;
    if (!recusa && soma * (V.f || .1) < apego) r = 'paga';
    else if (respeito <= apego) r = 'ignora';
    else r = m.owner === o.id && !m.contributors?.size && m.fundingFund == null && m.integrity < .55 && (o.stock.w || 0) >= 1 && (o.stock.s || 0) >= 1 ? 'muda' : 'para';
    tally(s, r); m.fogos = 0;
    const diz = { paga: 'vai pagar aos vizinhos pela fumaça da oficina', muda: 'desmanchou a oficina para refazê-la longe das casas', para: 'apagou a forja a pedido dos vizinhos', ignora: 'não ligou para a queixa da fumaça' }[r];
    s.emit(r === 'ignora' ? 'punish' : 'rule', o.id, o.name + ' ' + diz + '.', 1, m.x, m.y); a.detail = 'Reclamou da fumaça com ' + o.name + '.';
    if (r === 'ignora') { m.surdo = s.frame + 10 * FPM; for (const b of Q) { Social.observe(s, b, o.id, false, .6); Social.grudge(b, o.id, .4) } return 1 }
    if (r === 'muda') { m.dead = true; s.objects.delete(m.uid) }
    else m.trato = { tipo: r, ate: s.frame + 30 * FPM, preco };
    for (const b of Q) { Social.observe(s, b, o.id, true, .5); b.incomodos?.delete(m.uid) } return 1;
  }
  // Usado por ferraria.js ao escolher o lugar: só pesa para quem já sabe o que a fumaça faz.
  const longe = (s, a, x, y) => !on(s) || !a.sabeFumo || !s.agents.some(b => !b.dead && b.cave && b.cave !== a.cave && hypot(b.cave.x - x, b.cave.y - y) < R);
  const label = (s, a, t) => ['Reclamando da fumaça', 'talk'];
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('incomodo_')).map(([k, v]) => [k, +v.toFixed(2)]));
  return { KINDS: new Set(['queixarFumo']), on, minute, options, finish, label, parada, longe, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'incomodo', ordem: 305, mod: Incomodo });
