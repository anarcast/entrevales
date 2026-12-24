/* moinhouso.js — De onde nasce a ideia do moinho e o que se faz com o tempo que ele poupa (SPEC Moinho, Parte 5 e Medidas; MO-5, Issue #404).
   IDEIA   antes bastava saber moer e morar perto do rio. Agora a ideia nasce de quem sofre na pedra (carga nos braços e tempo gasto moendo à mão)
           e vê algo ser levado pela água (mora a até 180 passos do rio) ou girar pelo vento. Quem vê um moinho andando aprende com mais facilidade.
           Usa Descoberta.spark: cada minuto na situação é uma chance, que cresce com a repetição. cfg.moinhoIdeia=0 volta à regra antiga.
   MEDIDA  horas de moagem por força (mão, animal, vento, água), farinha feita, tempo poupado e o que a pessoa fazia depois, minuto a minuto,
           até gastar o tempo que poupou. Só observa: não muda decisão nem usa sorteio.
   Medidas: s.tot.moerHoras_<força>, moerFeito_<força>, moerPoupado, farinhaPerdida, poupadoEm_<tarefa>. */
const MoinhoUso = (() => {
  'use strict';
  const { min, max, abs, hypot } = Math, FPM = 120;
  const FORCAS = [['mao', 'À mão'], ['animal', 'Animal'], ['vento', 'Vento'], ['agua', 'Água']];
  const add = (s, k, n) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  // Um minuto de jogo dá para cerca de 3,3 unidades de trabalho (30 + 36 quadros por unidade, com a ida).
  const POR_MIN = FPM / 36;
  // Fim de uma moagem (technic.js): quem fez, com que força, quanto saiu.
  function done(s, a, t, n) {
    if (t.recipe?.op !== 'moer') return;
    const f = t.mill ? 'agua' : t.motive?.kind || 'mao';
    add(s, 'moerHoras_' + f, t.t); add(s, 'moerFeito_' + f, n);
    if (f === 'mao') { a.horasMoer = (a.horasMoer || 0) + t.t; return }
    const mao = t.mill ? t.tMao || t.recipe.t : t.motive.factor > 0 ? t.t / t.motive.factor : t.t, sobra = max(0, mao - t.t);
    if (sobra > 0) { add(s, 'moerPoupado', sobra); a.poupou = (a.poupou || 0) + sobra }
  }
  function minute(s, m) {
    const G = s.econ.GOODS;
    for (const k of s.econ.FOOD) if (G[k].props?.ground) { const x = (m?.spoiledBag?.[k] || 0) + (m?.lost?.[k] || 0); if (x > 0) add(s, 'farinhaPerdida', x) }
    for (const a of s.agents) {
      if (a.dead) continue;
      if (a.horasMoer) a.horasMoer = a.horasMoer < .01 ? 0 : a.horasMoer * .93;
      if (a.poupou > 0 && a.task && !(a.task.recipe?.op === 'moer')) {
        const x = min(a.poupou, POR_MIN); a.poupou -= x; add(s, 'poupadoEm_' + a.task.kind, x);
      }
    }
  }
  // Chance de ter a ideia neste minuto. works.js chama só para quem sabe moer e ainda não pensou no moinho.
  function ideia(s, a) {
    const dor = min(1, (a.cargaMoer || 0) / 1.5) + min(1.5, a.horasMoer || 0);
    const gira = s.works.some(w => w.done && !w.dead && (w.type === 'moinho' || w.type === 'moinhoVento') && hypot(w.x - a.x, w.y - a.y) < 260);
    const agua = abs(a.cave.x - s.world.river(a.cave.y)) < 180;
    if (dor < .1 || !gira && !agua) return false;
    if (!Descoberta.spark(s, a, 'obra:moinho', gira ? 'viu a roda girar' : 'dor na pedra, perto da água', dor * (gira ? 4 : 1.5))) return false;
    add(s, 'moinhoIdeias', 1);
    s.emit('tinker', a.id, a.name + ' teve a ideia de fazer um moinho ' + (gira ? 'ao ver a roda girar' : 'de tanto moer na pedra, vendo a corrente do rio') + '.', 1);
    return true;
  }
  const NOMES = { gather: 'coletar', sleep: 'dormir', rest: 'descansar', pause: 'descansar', store: 'guardar', craft: 'fabricar', process: 'transformar', plant: 'plantar', harvest: 'colher', hunt: 'caçar', mine: 'minerar', guard: 'vigiar', court: 'cortejar', follow: 'acompanhar', contribute: 'trabalhar em obra', cook: 'cozinhar', trade: 'trocar', market: 'ir ao mercado', talk: 'conversar', play: 'brincar', teach: 'ensinar', tinker: 'experimentar', parent: 'cuidar dos filhos', build: 'construir', extract: 'coletar' };
  const POSSE = { patrao: 'do patrão', comum: 'bem comum do grupo', socios: 'de quem construiu' };
  // Quadro da aba "Técnica e ecologia" (analysis.js). Só lê.
  function panel(s, { help, n, safe }) {
    const T = s.tot || {}, f = x => n(x || 0, 1);
    const linhas = FORCAS.filter(([k]) => T['moerHoras_' + k] > 0);
    const mos = (s.works || []).filter(w => w.type === 'moinho' && w.done && !w.dead);
    if (!linhas.length && !mos.length) return '<section class="an-block"><h3>Moagem e tempo poupado</h3>' + help('Ninguém moeu grão até agora. Moer só compensa para quem come muito grão cru.') + '</section>';
    const vivos = s.agents.filter(a => !a.dead);
    const usos = new Map(); for (const k in T) if (k.startsWith('poupadoEm_')) { const nome = NOMES[k.slice(10)] || 'outras tarefas'; usos.set(nome, (usos.get(nome) || 0) + T[k]) }
    const top = [...usos].sort((a, b) => b[1] - a[1]), soma = top.reduce((v, x) => v + x[1], 0);
    const estado = w => typeof MoinhoTempo !== 'undefined' ? MoinhoTempo.describe(s, w)?.estado || 'girando' : 'girando';
    return '<section class="an-block"><h3>Moagem e tempo poupado</h3>' +
      '<table><tr><th>Força</th><th>Trabalho moendo</th><th>Farinha</th><th>Trabalho por unidade</th></tr>' +
      linhas.map(([k, nome]) => '<tr><td>' + nome + '</td><td>' + f(T['moerHoras_' + k]) + '</td><td>' + f(T['moerFeito_' + k]) + '</td><td>' + (T['moerFeito_' + k] > 0 ? n(T['moerHoras_' + k] / T['moerFeito_' + k], 2) : '—') + '</td></tr>').join('') + '</table>' +
      help('Pessoas com os braços cansados de moer agora: ' + vivos.filter(a => (a.cargaMoer || 0) > .5).length + '. Com dente gasto: ' + vivos.filter(a => (a.dentes || 0) > .1).length + '. Energia perdida com grão cru: ' + f(T.graoCruPerda) + '. Farinha estragada: ' + f(T.farinhaPerdida) + '.') +
      (T.moerPoupado > 0 ? '<p><b>Trabalho poupado: ' + f(T.moerPoupado) + '.</b> ' + (soma > 0 ? 'O que essas pessoas fizeram depois: ' + top.slice(0, 6).map(([k, v]) => safe(k) + ' ' + Math.round(100 * v / soma) + '%').join(', ') + '.' : 'Ainda não deu tempo de ver em que foi gasto.') + '</p>' : help('Nenhum trabalho poupado: até agora só se moeu à mão.')) +
      (mos.length ? '<table><tr><th>Moinho</th><th>Estado</th><th>De quem é</th></tr>' + mos.map((w, i) => '<tr><td>' + (i + 1) + '</td><td>' + safe(estado(w)) + '</td><td>' + (POSSE[w.posse?.kind] || 'ainda sem uso') + '</td></tr>').join('') + '</table>' : '') +
      help('O uso do tempo poupado é uma amostra por minuto do que a pessoa fazia depois de moer, até somar o que ela poupou.') + '</section>';
  }
  const summary = s => { const T = s.tot || {}; return { mao: T.moerHoras_mao || 0, agua: T.moerHoras_agua || 0, poupado: T.moerPoupado || 0, ideias: T.moinhoIdeias || 0 } };
  return { done, minute, ideia, panel, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'MoinhoUso', ordem: 132, mod: MoinhoUso });
