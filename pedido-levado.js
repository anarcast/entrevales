/* pedido-levado.js — A ordem do plano é levada por gente (RF-7, #724, parcial).
   Antes: quem planejava dava a ordem a todos no mesmo instante, sem ninguém falar. Agora a ordem do plano fica pendente e só chega a alguém quando
   quem a leva está a menos de 90 px e os dois se entendem (língua ≥ .35): o próprio planejador, ou um ajudante (quem já aceitou e é solidário > .6),
   ou, havendo registro escrito do plano, quem passa a menos de 80 px do fundo e sabe ler. Ao ouvir, cada um ACEITA (laço com quem planeja e solidariedade),
   RECUSA (média abaixo de .25) ou ESQUECE (energia < 35: está cuidando de si). Recusa e esquecimento valem enquanto o pedido for o mesmo bem.
   Pedido não entregue vence 3 min depois de o plano parar de repeti-lo. Só o planejador (a iteração participativa é escolha de cada um). Sem rng.
   s.tot.pedidoNovo, pedidoEntregue, pedidoAjudante, pedidoPraca, pedidoRecusa, pedidoEsquece, pedidoNaoChegou. cfg.pedidoLevado=0 volta ao antigo.
   NÃO feito: a volta para contar o que fez, alarmes de fome/seca/ataque, sair de propósito para levar o recado. Os limiares são palpites meus. */
var PedidoLevado = (() => {
  'use strict';
  const { hypot } = Math, FPM = 120, OUVE = 90, PRACA = 80, VIDA = 3 * FPM;
  const on = s => s.cfg.pedidoLevado !== 0;
  const T = (s, k) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + 1 };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const rel = (a, b) => (typeof Social !== 'undefined' && Social.rel) ? Social.rel(a, b.id) : (a.ties?.get(b.id) || 0);
  const entende = (a, b) => typeof Lang === 'undefined' || Lang.intel(a, b) >= .35;
  const fila = s => s.pedidos ??= new Map();
  // chave: pessoa e fundo. `entrega` dá a ordem como antes, no instante em que o recado chega.
  function envia(s, P, a, fund, good, escrito, entrega) {
    const M = fila(s), id = a.id + ':' + fund, p = M.get(id);
    if (p && p.good === good) { p.ate = s.frame + VIDA; p.de = P.id; p.entrega = entrega; p.escrito = escrito; if (p.estado === 'aceito') entrega(); return }
    T(s, 'pedidoNovo'); M.set(id, { a: a.id, de: P.id, fund, good, escrito, entrega, estado: 'pendente', ate: s.frame + VIDA });
  }
  function every10(s) {
    if (!on(s) || !s.pedidos?.size) return;
    let ajud = null;
    for (const [id, p] of s.pedidos) {
      if (p.ate <= s.frame) { if (p.estado === 'pendente') T(s, 'pedidoNaoChegou'); s.pedidos.delete(id); continue }
      if (p.estado !== 'pendente') continue;
      const a = s.all[p.a], P = s.all[p.de], f = s.world.funds[p.fund];
      if (!a || a.dead || !P || P.dead) { s.pedidos.delete(id); continue }
      let via = dist(a, P) < OUVE && entende(a, P) ? 'planejador' : null;
      if (!via) {
        ajud ??= [...s.pedidos.values()].filter(q => q.estado === 'aceito').map(q => [s.all[q.a], q.fund]).filter(([b]) => b && !b.dead && (b.solidarity ?? .5) > .6);
        if (ajud.some(([b, fd]) => fd === p.fund && b !== a && dist(a, b) < OUVE && entende(a, b))) via = 'ajudante';
        else if (p.escrito && f && dist(a, f) < PRACA && a.writing_system) via = 'praca';
      }
      if (!via) continue;
      if ((a.energy ?? 100) < 35) { p.estado = 'esquecido'; T(s, 'pedidoEsquece'); continue }
      if (.5 * rel(a, P) + .5 * (a.solidarity ?? .5) < .25) { p.estado = 'recusado'; T(s, 'pedidoRecusa'); continue }
      p.estado = 'aceito'; T(s, 'pedidoEntregue'); if (via === 'ajudante') T(s, 'pedidoAjudante'); else if (via === 'praca') T(s, 'pedidoPraca'); p.entrega();
    }
  }
  const summary = s => { const t = s.tot || {}; return { novos: t.pedidoNovo || 0, entregues: t.pedidoEntregue || 0, ajudante: t.pedidoAjudante || 0, praca: t.pedidoPraca || 0, recusas: t.pedidoRecusa || 0, esquecidos: t.pedidoEsquece || 0, naoChegaram: t.pedidoNaoChegou || 0 } };
  return { on, envia, every10, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'PedidoLevado', ordem: 226, mod: PedidoLevado });