/* pertencer.js — Quem é de dentro do fundo: a porta (OR-22, #760; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §7).
   Antes, membro era quem usava e morava perto: ninguém aceitava nem recusava. Quando quem chegou depois tira mais do que põe, quem já estava
   pode votar a porta "ser aceito": quem chega continua podendo usar (ninguém fica sem comer por isso), mas não vota até receber resposta.
   O espelho da porta é o dever de responder: o pedido sem resposta vale como aceito depois de ESPERA.
   Porta aberta de novo se os de dentro deixam de querer. Falta da #760: entrada paga, direitos à parte e sair levando o que pôs.
   Sem s.rng. cfg.pertencer=0 desliga. Medidas: s.tot.dentro_*. */
var Pertencer = (() => {
  'use strict';
  const FPM = 120, REVE = 4 * FPM, ESPERA = 8 * FPM;
  const on = s => s.cfg.pertencer !== 0, tally = (s, k) => { const t = s.tot ??= {}; t['dentro_' + k] = (t['dentro_' + k] || 0) + 1 };
  const rel = (a, b) => typeof Social !== 'undefined' ? Social.rel(a, b.id) : 0;
  const pesa = (C, a) => (C.shareDraw.get(a.id) || 0) - (C.shareDep.get(a.id) || 0); // o que tira além do que põe
  const carona = (C, a) => pesa(C, a) > .02;
  function diz(s, f, texto, quem) { s.events.push({ frame: s.frame, tick: s.tick, type: 'pact', agent: quem?.id ?? -1, text: 'Fundo ' + (f.id + 1) + ': ' + texto }) }
  // Responde a um pedido: a maioria dos de dentro olha o laço e o que a pessoa já tirou e pôs.
  function responde(s, C, dentro, a) {
    let sim = 0, nao = 0;
    for (const b of dentro) { const r = rel(b, a); if (r < .35 || C.grudged?.has(a.id)) nao++; else if (r > .65 || !carona(C, a)) sim++ } // reputação de 0 a 1; .5 é desconhecido
    return sim * 2 > dentro.length ? 'aceito' : nao * 2 > dentro.length ? 'recusado' : 'espera';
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
    if (P.regra === 'mora') {
      for (const a of ms) P.dentro.add(a.id);
      if (s.frame < P.em) return ms;
      P.em = s.frame + REVE;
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
      p.em = s.frame + REVE; if (p.resposta === 'recusado' && s.frame - p.desde >= 2 * ESPERA) { p.desde = s.frame; p.resposta = 'espera' } const antes = p.resposta; p.resposta = responde(s, C, dentro, a);
      if (p.resposta === 'espera' && s.frame - p.desde >= ESPERA) p.resposta = 'aceito';
      if (p.resposta === 'aceito') { P.dentro.add(a.id); P.pedidos.delete(a.id); tally(s, 'aceito'); diz(s, f, a.name + ' foi aceito e agora vota.', a) }
      else if (p.resposta !== antes) { tally(s, p.resposta); if (p.resposta === 'recusado') diz(s, f, a.name + ' pediu para entrar e foi recusado.', a) }
    }
    if (s.frame >= P.em) { // a porta só continua se quem está dentro ainda quer
      P.em = s.frame + 3 * REVE; expulsa(s, f, C, P, dentro);
      if (dentro.filter(a => (a.solidarity ?? .5) < .6).length * 2 <= dentro.length) { P.regra = 'mora'; P.pedidos.clear(); tally(s, 'abriu'); return ms }
    }
    return ms.filter(a => P.dentro.has(a.id));
  }
  return { on, votam, responde };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'pertencer', ordem: 299, mod: Pertencer });
