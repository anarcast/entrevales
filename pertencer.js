/* pertencer.js — Quem é de dentro do fundo: a porta (OR-22, #760; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §7).
   Antes, membro era quem usava e morava perto: ninguém aceitava nem recusava. Quando quem chegou depois tira mais do que põe, quem já estava
   pode votar a porta "ser aceito": quem chega continua podendo usar (ninguém fica sem comer por isso), mas não vota até receber resposta.
   O espelho da porta é o dever de responder: o pedido sem resposta vale como aceito depois de ESPERA.
   Porta aberta de novo se os de dentro deixam de querer. 
   ENTRADA PAGA (cfg.entradaPaga=0 desliga): a quem não é nem querido nem malvisto, os de dentro podem responder "traga sua parte": o que cabe a cada
   um do que há guardado hoje, no máximo duas refeições. Pôs isso no fundo, entrou. ESPELHO: a quem está com fome, ferido ou doente não se cobra.
   SAIR LEVANDO O QUE PÔS (cfg.saidaLeva=0 desliga): os de dentro votam se quem se muda leva o que é seu. Quer a regra quem tem mais guardado do que
   deixaria de receber dos outros. Quem se mudou vem buscar, em comida, o que pôs menos o que já tirou; se não há para todos, recebe em proporção.
   Quem está há mais tempo recusar sozinho e o lugar passar adiante: lugarfundo.js.
   Sem s.rng. cfg.pertencer=0 desliga. Medidas: s.tot.dentro_*. */
var Pertencer = (() => {
  'use strict';
  const FPM = 120, REVE = 4 * FPM, ESPERA = 8 * FPM;
  const on = s => s.cfg.pertencer !== 0, tally = (s, k) => { const t = s.tot ??= {}; t['dentro_' + k] = (t['dentro_' + k] || 0) + 1 };
  const PRAZO = 12 * FPM, LONGE = 560;
  const rel = (a, b) => typeof Social !== 'undefined' ? Social.rel(a, b.id) : 0;
  const pesa = (C, a) => (C.shareDraw.get(a.id) || 0) - (C.shareDep.get(a.id) || 0); // o que tira além do que põe
  const carona = (C, a) => pesa(C, a) > .02;
  function diz(s, f, texto, quem) { s.events.push({ frame: s.frame, tick: s.tick, type: 'pact', agent: quem?.id ?? -1, text: 'Fundo ' + (f.id + 1) + ': ' + texto }) }
  // Responde a um pedido: a maioria dos de dentro olha o laço e o que a pessoa já tirou e pôs.
  function responde(s, C, dentro, a) {
    let sim = 0, nao = 0;
    for (const b of dentro) { const r = rel(b, a); if (r < .35 || C.grudged?.has(a.id)) nao++; else if (r > .65 || !carona(C, a)) sim++ } // reputação de 0 a 1; .5 é desconhecido
    if (sim * 2 > dentro.length) return 'aceito';
    if (nao * 2 > dentro.length) return 'recusado';
    return 'espera';
  }
  // ---------- entrada paga ----------
  // Pede-se a parte se a maioria aceitaria com ela: os que já aceitam e os que não têm nada contra, mas perderiam comida guardada.
  function parte(s, f, C, dentro, a) {
    if (s.cfg.entradaPaga === 0 || !f.stock || explica(a)) return 0;
    const cabe = Math.min(2, s.econ.foodOf(f.stock) / dentro.length); if (cabe < .3) return 0;
    const pede = dentro.filter(b => rel(b, a) >= .35 && !C.grudged?.has(a.id)).length;
    return pede * 2 > dentro.length ? cabe : 0;
  }
  const pos = (f, a) => f.depositors?.get(a.id) || 0;
  // Quem recebeu "traga sua parte" leva ao fundo comida que colheu, só do que passa da reserva da casa. Chamado por social.js (decide).
  function oferta(s, a, plan, parcels, add) {
    const e = a.entrada; if (!e || !on(s)) return;
    const f = s.world.funds[e.f], falta = e.falta - (f ? pos(f, a) - e.pos : 0); if (!f?.built || falta <= .01) return;
    for (const p of parcels.values()) if (p.to.kind === 'fund') return;
    let livre = s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock) - 1.5 * Math.max(1, a.household || 1); if (a.energy < 50 || livre <= .05) return;
    livre = Math.min(livre, falta); const g = {}; let q = 0;
    for (const k of s.econ.FOOD) { if (s.econ.unit(k)) continue; const n = Math.min(livre - q, a.stock[k] - (plan.shared[k] || 0) - (a.seedKeep?.[k] || 0)); if (n > 1e-6) { g[k] = n; q += n } }
    if (q > .05) add(f, g, { voluntary: true, output: q }, 'common');
  }
  // ---------- sair levando o que pôs ----------
  const saldo = (f, a) => Math.max(0, f.contas?.get(a.id)?.balance || 0);
  function votaSaida(s, f, P, dentro) {
    if (typeof LugarFundo !== 'undefined') LugarFundo.vota(s, f, P, dentro, diz);
    if (s.cfg.saidaLeva === 0 || dentro.length < 4) return;
    const B = dentro.map(a => saldo(f, a)), tot = B.reduce((x, y) => x + y, 0), n = dentro.length;
    // Para cada um: o que levaria se saísse, contra o que perde quando os outros levam o deles, tanto mais quanto conta com os outros.
    const sim = tot > .5 ? dentro.filter((a, i) => B[i] > (tot - B[i]) / (n - 1) * (.4 + (a.solidarity ?? .5))).length : 0, quer = sim * 2 > n;
    if (quer === !!P.leva) return;
    P.leva = quer; tally(s, quer ? 'levaSim' : 'levaNao');
    diz(s, f, quer ? 'quem se mudar pode levar o que pôs (' + sim + ' de ' + n + ').' : 'quem se mudar deixa o que pôs.', dentro[0]);
  }
  function saidas(s, f, P, ms) {
    const L = P.saiu ??= new Map(), fica = new Set(ms.map(a => a.id));
    for (const id of [...P.dentro]) {
      const a = s.all?.[id]; if (fica.has(id) || !a) continue;
      if (a.dead) { P.dentro.delete(id); continue }
      if (s.world.reach(a.cave, f) < LONGE) continue; // deixou de usar, mas não se mudou
      P.dentro.delete(id); tally(s, 'mudou');
      if (P.leva && s.cfg.saidaLeva !== 0 && saldo(f, a) > .1) { L.set(id, { ate: s.frame + PRAZO, tinha: saldo(f, a) }); tally(s, 'levaDireito'); diz(s, f, a.name + ' se mudou e pode buscar o que pôs.', a) }
    }
    for (const [id, x] of L) { const a = s.all[id]; if (a.dead || s.frame > x.ate || saldo(f, a) < .05 || fica.has(id)) { if (!a.dead && saldo(f, a) < x.tinha - .05) tally(s, 'levou'); L.delete(id) } }
  }
  // O que quem se mudou ainda pode tirar. null = não é o caso; valem as outras regras do fundo. Chamado por social.js (allow).
  function devido(s, f, a, r, stock) {
    const P = f.portaSaiu; if (!on(s) || !P?.has(a.id) || !s.econ.FOOD.includes(r)) return null;
    let tot = 0; for (const [id, q] of f.contas || []) if (q.balance > 0 && !s.all[id]?.dead) tot += q.balance;
    const v = Math.min(stock[r] || 0, saldo(f, a) * Math.min(1, s.econ.foodOf(stock) / Math.max(1e-6, tot)));
    return v > .01 ? v : null;
  }
  // Pôr para fora (§7.6): os outros de dentro decidem, sem o acusado; antes ele é ouvido (doença, ferida ou fome explicam). Ele não leva nada,
  // continua podendo usar e pode pedir de novo depois de ESPERA.
  const explica = a => !!(a.wound > .1 || Object.values(a.ills || {}).some(v => v > .2) || a.energy < 45);
  function expulsa(s, f, C, P, dentro) {
    if (dentro.length < 4) return;
    const contraDe = a => dentro.filter(b => b !== a && rel(b, a) < .35).length;
    const a = dentro.filter(a => carona(C, a) && !explica(a) && contraDe(a) * 2 > dentro.length - 1).sort((x, y) => pesa(C, y) - pesa(C, x))[0]; if (!a) return;
    const outros = dentro.filter(b => b !== a), contra = contraDe(a);
    P.dentro.delete(a.id); P.pedidos.set(a.id, { desde: s.frame, em: s.frame + ESPERA, resposta: 'recusado' }); tally(s, 'expulso');
    diz(s, f, a.name + ' perdeu o voto (' + contra + ' de ' + outros.length + ').', a);
  }
  // Devolve quem vota. Chamado uma vez por minuto para cada fundo, com quem usa o fundo.
  function votam(s, f, C, ms) {
    if (!on(s)) return ms;
    const P = C.porta ??= { regra: 'mora', em: s.frame + REVE, dentro: new Set(), pedidos: new Map() };
    if (typeof LugarFundo !== 'undefined') LugarFundo.marca(s, f, P, diz); // quem está há mais tempo, e o lugar de quem morreu (lugarfundo.js)
    if (f.stock && s.cfg.saidaLeva !== 0) { saidas(s, f, P, ms); f.portaSaiu = P.saiu }
    if (P.regra === 'mora') {
      for (const a of ms) P.dentro.add(a.id);
      if (s.frame < P.em) return ms;
      P.em = s.frame + REVE; votaSaida(s, f, P, ms);
      // Propor a porta: há quem pese no fundo e a maioria dos que põem prefere escolher quem entra.
      if (ms.length < 4 || !ms.some(a => carona(C, a))) return ms;
      const sim = ms.filter(a => !carona(C, a) && (a.solidarity ?? .5) < .6).length;
      if (sim * 2 <= ms.length) return ms;
      P.regra = 'aceito'; tally(s, 'porta'); diz(s, f, 'quem chegar agora só vota depois de aceito (' + sim + ' de ' + ms.length + ').', ms[0]);
      return ms;
    }
    let dentro = ms.filter(a => P.dentro.has(a.id));
    if (!dentro.length) { P.regra = 'mora'; return ms }
    for (const a of ms) {
      if (P.dentro.has(a.id)) continue;
      let p = P.pedidos.get(a.id);
      if (!p) { P.pedidos.set(a.id, p = { desde: s.frame, em: s.frame + FPM, resposta: 'espera' }); tally(s, 'pedido'); continue }
      if (s.frame < p.em) continue;
      p.em = s.frame + REVE; if (p.resposta === 'recusado' && s.frame - p.desde >= 2 * ESPERA) { p.desde = s.frame; p.resposta = 'espera'; p.falta = 0 } const antes = p.resposta; p.resposta = responde(s, C, dentro, a); if (typeof LugarFundo !== 'undefined') p.resposta = LugarFundo.recusa(s, f, P, dentro, a, p.resposta, diz);
      if (p.resposta === 'espera') {
        if (p.falta && pos(f, a) - p.pos >= p.falta - .01) { p.resposta = 'aceito'; tally(s, 'pagou') }
        else if (p.falta && !explica(a)) p.resposta = s.frame - p.desde < 3 * ESPERA ? 'traga' : 'recusado'; // não trouxe no prazo: pode pedir de novo
        else if (!p.falta && (p.falta = parte(s, f, C, dentro, a))) { p.resposta = 'traga'; p.pos = pos(f, a); a.entrada = { f: f.id, falta: p.falta, pos: p.pos }; diz(s, f, a.name + ' pediu para entrar; responderam que traga ' + p.falta.toFixed(1).replace('.', ',') + ' de comida.', a) }
        else if (s.frame - p.desde >= ESPERA) p.resposta = 'aceito';
      }
      if (a.entrada?.f === f.id && p.resposta !== 'traga') a.entrada = null;
      if (p.resposta === 'aceito') { P.dentro.add(a.id); P.pedidos.delete(a.id); tally(s, 'aceito'); diz(s, f, a.name + ' foi aceito e agora vota.', a) }
      else if (p.resposta !== antes) { tally(s, p.resposta); if (p.resposta === 'recusado') diz(s, f, a.name + ' pediu para entrar e foi recusado.', a) }
    }
    if (s.frame >= P.em) { // a porta só continua se quem está dentro ainda quer
      P.em = s.frame + 3 * REVE; expulsa(s, f, C, P, dentro); votaSaida(s, f, P, dentro);
      if (dentro.filter(a => (a.solidarity ?? .5) < .6).length * 2 <= dentro.length) { P.regra = 'mora'; for (const id of P.pedidos.keys()) if (s.all[id]?.entrada?.f === f.id) s.all[id].entrada = null; P.pedidos.clear(); tally(s, 'abriu'); return ms }
    }
    return ms.filter(a => P.dentro.has(a.id));
  }
  return { on, votam, responde, oferta, devido };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'pertencer', ordem: 299, mod: Pertencer });
