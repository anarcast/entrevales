/* moinhodisputa.js — Água disputada e moinho como alvo (SPEC Moinho, Parte 4; MO-4, Issue #403).
   ÁGUA     o rio corre para o sul do mapa. Cada moinho andando até 600 passos acima tira 35% da força do de baixo (moinhotempo.flow lê w.aguaF).
   DISPUTA  quando os donos são gente diferente, a cada 4 min o de baixo cobra. Se os dois têm o mesmo grupo e há quem julgue, o juiz manda repartir a água.
            Senão o de cima pode aceitar repartir (mais fácil se há laço ou solidariedade), ou pagar em comida para ficar com a água toda (quando teme o de baixo), ou recusar, e a mágoa cresce.
   ALVO     quem guarda mágoa forte do dono (vizinho de rio ou freguês) e passa pelo moinho sem ninguém do dono por perto pode pôr fogo na roda.
            Segurar um monopólio exige gente: dono por perto ou posse do grupo, com mais gente, protege. A roda queimada é consertada como as outras.
   Nada é forma padrão nem obrigação. Sem tarefa própria: como opção, o incêndio nunca venceria o trabalho; acontece no encontro. Não há saque do moinho porque ele não guarda farinha.
   cfg.moinhoDisputa=0 desliga. Medidas: s.tot.moinhoDisputa, moinhoPartilha, moinhoCompensa, moinhoJuizo, moinhoRecusa, moinhoQueimado. */
const MoinhoDisputa = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, ALCANCE = 600, TIRA = .65, PARTE = .82, PASSO = 4, ACORDO = 20 * FPM;
  const on = s => s.cfg.moinhoDisputa !== 0;
  const tally = (s, k) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + 1; };
  const vivo = (s, id) => s.all[id] && !s.all[id].dead ? s.all[id] : null;
  const rep = l => [...l].sort((a, b) => b.peso - a.peso || a.a.id - b.a.id)[0]?.a;
  const forca = a => (a.strength ?? .5) * (.5 + (a.boldness ?? .5));
  const conta = (s, text, w, a) => s.emit('rule', a?.id ?? null, text, 1, w.x, w.y);
  const moinhos = s => (s.works || []).filter(w => w.type === 'moinho' && w.done && !w.dead);
  const comida = (s, a) => s.econ.FOOD.reduce((v, k) => v + (a.stock[k] || 0) + (a.cave.stock[k] || 0), 0);
  function paga(s, a, b, qty) {
    const k = [...s.econ.FOOD].sort((x, y) => ((a.stock[y] || 0) + (a.cave.stock[y] || 0)) - ((a.stock[x] || 0) + (a.cave.stock[x] || 0)))[0];
    return s.econ.give(a, b, k, min(qty, (a.stock[k] || 0) + (a.cave.stock[k] || 0))) || 0;
  }
  // Quem julga os dois: o titular do juízo do grupo que eles têm em comum, se não for parte.
  function juiz(s, a, b) {
    if (a.group < 0 || a.group !== b.group) return null;
    const g = s.groups.find(x => x.id === a.group), h = g?.gov?.juizo;
    if (!h || (h.mode !== 'chefe' && h.mode !== 'conselho')) return null;
    return h.holders.map(id => vivo(s, id)).find(x => x && x !== a && x !== b && x.group === g.id) || null;
  }
  function disputar(s, baixo, cima, donosB, donosC) {
    const b = rep(donosB), c = rep(donosC); if (!b || !c) return;
    tally(s, 'moinhoDisputa');
    const ate = s.frame + ACORDO, j = juiz(s, b, c);
    if (j) { baixo.agua = { cima: cima.uid, como: 'partilha', ate }; tally(s, 'moinhoJuizo'); conta(s, j.name + ' mandou repartir a água entre os dois moinhos.', baixo, j); return; }
    const laco = min(1, max(0, c.ties?.get(b.id) || 0)), magoa = c.grudge.get(b.id) || 0;
    if (s.rng() < .15 + .4 * (c.solidarity ?? .5) + .35 * laco - .3 * min(1, magoa)) {
      baixo.agua = { cima: cima.uid, como: 'partilha', ate }; tally(s, 'moinhoPartilha'); conta(s, c.name + ' e ' + b.name + ' combinaram repartir a água.', baixo, c);
      Social.tie(c, b, .08); return;
    }
    // O de cima paga para ficar com a água toda quando o outro lado pode mais que ele.
    if (forca(b) * donosB.length > forca(c) * donosC.length && comida(s, c) >= 3 && paga(s, c, b, 2) > 0) {
      baixo.agua = { cima: cima.uid, como: 'paga', ate }; tally(s, 'moinhoCompensa'); conta(s, c.name + ' pagou ' + b.name + ' para ficar com a água.', baixo, c); return;
    }
    tally(s, 'moinhoRecusa'); Social.grudge(b, c.id, .35);
  }
  // Alguém magoado passa pelo moinho desguarnecido e põe fogo na roda.
  function incendiar(s, w, donos) {
    const dono = rep(donos); if (!dono || w.quebrado) return;
    const ids = new Set(donos.map(x => x.a.id));
    const guardas = donos.filter(x => hypot(x.a.x - w.x, x.a.y - w.y) < 180).length;
    if (guardas) return;
    for (const a of s.agents) {
      if (a.dead || !a.adult || ids.has(a.id) || hypot(a.x - w.x, a.y - w.y) > 220) continue;
      const magoa = a.grudge.get(dono.id) || 0; if (magoa < .6) continue;
      // Quanto mais donos, maior o medo da resposta.
      if (s.rng() > (.05 + .2 * (a.boldness ?? .5)) * min(1.5, magoa) / (1 + .5 * (donos.length - 1))) continue;
      w.quebrado = 'fogo'; tally(s, 'moinhoQueimado'); tally(s, 'moinhoQuebra');
      s.emit('destroy', a.id, a.name + ' pôs fogo na roda do moinho de ' + dono.name + '.', 1, w.x, w.y);
      for (const x of donos) Social.grudge(x.a, a.id, .5);
      return;
    }
  }
  function minute(s) {
    if (!on(s)) return;
    const L = moinhos(s).sort((a, b) => a.y - b.y);
    for (const w of L) w.aguaF = 1;
    if (!L.length) return;
    const donos = new Map(L.map(w => [w, typeof Moinho !== 'undefined' ? Moinho.owners(s, w) : []]));
    for (const baixo of L) {
      for (const cima of L) {
        if (cima === baixo || cima.quebrado || !(cima.y < baixo.y) || baixo.y - cima.y > ALCANCE || hypot(cima.x - baixo.x, cima.y - baixo.y) > ALCANCE) continue;
        const acordo = baixo.agua?.cima === cima.uid && baixo.agua.ate > s.frame ? baixo.agua.como : null;
        baixo.aguaF *= acordo === 'partilha' ? PARTE : TIRA;
        if (acordo === 'partilha') cima.aguaF *= PARTE;
        const B = donos.get(baixo), C = donos.get(cima);
        if (!acordo && Math.round(s.frame / FPM) % PASSO === 0 && B.length && C.length && !B.some(x => C.some(y => y.a === x.a))) disputar(s, baixo, cima, B, C);
      }
    }
    for (const w of L) incendiar(s, w, donos.get(w));
  }
  return { minute };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'MoinhoDisputa', ordem: 132, mod: MoinhoDisputa });
