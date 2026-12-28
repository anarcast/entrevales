/* corpo.js — O corpo na figura (SPEC_ANIMACOES_E_APARENCIA §5.8, AN-10, Issue #673).
   SÓ OLHA: lê a condição atual da pessoa a cada quadro, não escreve nela e não usa s.rng. O sinal muda no mesmo quadro em que a condição muda.
   Um sinal por vez, o mais grave: pânico, ferida, doença, fome, frio, calor, exaustão, gravidez, sequela. O preso já tem a roupa crua da AN-5.
   Idade e montaria não são sinais: o velho (55 anos ou mais) tem cabelo branco e anda curvado, a criança é menor (app.js), e quem cavalga vai em cima do cavalo. */
var Corpo = (() => {
  'use strict';
  const VELHO = 55, NOMES = { panico: 'em pânico', ferido: 'com ferida', doente: 'doente', faminto: 'faminto', frio: 'com frio', calor: 'com calor', exausto: 'sem fôlego', gravida: 'grávida', sequela: 'com sequela' };
  const quente = (s, a) => typeof Climate !== 'undefined' && s.world?.temp && !a.dentro && !Life.isNight(s) && Climate.at(s, a.x, a.y).temp > .75;
  const REGRA = [
    ['panico', (s, a) => a.panicUntil > s.frame || (a.fumaca || 0) > .35],
    ['ferido', (s, a) => (a.wound || 0) > .4 || a.burnedUntil > s.frame],
    ['doente', (s, a) => typeof Health !== 'undefined' && Health.doente(a)],
    ['faminto', (s, a) => a.energy < 25],
    ['frio', (s, a) => (a.chill || 0) > 1.5],
    ['calor', (s, a) => a.task?.phase === 'work' && a.task.kind !== 'sleep' && a.task.kind !== 'rest' && quente(s, a)],
    ['exausto', (s, a) => (a.stamina ?? 100) < 15],
    ['gravida', (s, a) => !!a.pregnant],
    ['sequela', (s, a) => (a.pcd || 0) > .1]
  ];
  const sinal = (s, a) => { for (const [k, f] of REGRA) if (f(s, a)) return k; return null };
  const velho = a => (a.age || 0) >= VELHO;
  const manca = a => (a.sequela?.locomocao || 0) > .1;
  function texto(s, a) {
    const k = sinal(s, a); if (!k) return '';
    if (k === 'doente') { const i = Object.entries(a.ills || {}).sort((x, y) => y[1] - x[1])[0]; if (i && Health.DIS[i[0]]) return 'doente (' + Health.DIS[i[0]].name + ')' }
    return k === 'ferido' && a.burnedUntil > s.frame ? 'com queimadura' : NOMES[k];
  }
  const calmo = () => typeof Efeitos !== 'undefined' && Efeitos.reduz();
  // Deslocamento do corpo: tremor de frio e passo de quem manca.
  function passo(k, a, now) {
    if (calmo()) return { dx: 0, dy: 0 };
    if (k === 'frio') return { dx: Math.floor(now / 70 + a.id) % 2 ? .6 : -.6, dy: 0 };
    if (a.walking && (k === 'ferido' || k === 'sequela' && manca(a))) return { dx: 0, dy: Math.floor(now / 240 + a.id) % 2 ? 1.5 : 0 };
    return { dx: 0, dy: k === 'faminto' || k === 'exausto' ? 1 : 0 };
  }
  // Montado: a cavalaria leva o cavalo junto a cada passo (h.rideAt); vale enquanto ele acaba de andar.
  function cavalo(s, a) { const h = a.mount; return h && !h.dead && !h.wild && a.walking && !a.dentro && s.frame - (h.rideAt ?? -1e9) <= 2 ? h : null }
  const ALTURA = 13;
  function montaria(c, x, y, dir, quadro) { const d = dir < 0 ? -1 : 1; c.save(); c.translate(Math.round(x + d * 4), Math.round(y + 1)); c.scale(1.6, 1.5); Props.animal(c, { species: 'cavalo', x: 0, y: 0, dir: d, walking: true }, quadro); c.restore() }
  const levado = (s, h) => { const a = h.rider != null ? s.all?.[h.rider] : null; return !!a && !a.dead && a.mount === h && !!cavalo(s, a) };
  const INK = '#35283b';
  // (0,0) = pés; o rosto vai de -14 a -9 e a cabeça de -19 a -9.
  const DESENHO = {
    panico(R, a, d, now) { const m = Math.floor(now / 110) % 2; for (const x of [-9, 7]) { R(x, -17 - m, 3, 8, INK); R(x + 1, -16 - m, 1, 6, '#ffc586') } R(d - 1, -10, 3, 2, INK); R(-9, -22 + m, 2, 3, '#9fe0ff'); R(8, -21 - m, 2, 3, '#9fe0ff') },
    ferido(R, a, d) { R(-7, -18, 15, 3, INK); R(-6, -18, 13, 2, '#fffaf0'); R(d * 3 - 1, -18, 3, 2, '#d8473f'); R(-d * 7 - 1, -17, 2, 4, '#fffaf0') },
    doente(R, a, d, now) { R(-4 + d, -13, 10, 4, '#7fc24a88'); R(-4 + d, -10, 2, 1, '#5d9a37'); R(4 + d, -10, 2, 1, '#5d9a37'); const t = (now + a.id * 700) % 2600; if (t < 700) { const e = t / 700, x = d * (8 + 7 * e); R(x, -11 - 3 * e, 2, 2, '#d9f0b0'); R(x + d * 3, -9 - e, 1, 1, '#d9f0b0'); R(x + d * 2, -13 - 2 * e, 1, 1, '#d9f0b0') } },
    faminto(R, a, d) { R(-4 + d, -10, 2, 1, '#b98a5c'); R(4 + d, -10, 2, 1, '#b98a5c'); R(-9, -6, 3, 6, INK); R(-8, -5, 1, 4, '#ffc586'); R(7, -6, 3, 6, INK); R(8, -5, 1, 4, '#ffc586'); R(-3, -5, 7, 3, '#4b3a3f'); R(-2, -4, 5, 1, '#e7d2b0') },
    frio(R, a, d, now) { R(-4 + d, -11, 2, 2, '#8cc4f0'); R(4 + d, -11, 2, 2, '#8cc4f0'); R(-6, -7, 13, 2, '#cfeaff'); const e = (now / 1100 + a.id * .37) % 1; if (e < .6) R(d * (8 + 6 * e), -11 - 4 * e, 3, 2, 'rgba(255,255,255,' + (.7 - e).toFixed(2) + ')') },
    calor(R, a, d, now) { R(-4 + d, -11, 2, 2, '#f0705a'); R(4 + d, -11, 2, 2, '#f0705a'); const e = (now / 900 + a.id * .41) % 1; R(-d * 8, -17 + 8 * e, 2, 3, '#7fd0ff') },
    exausto(R, a, d, now) { for (const v of [-2, 3]) { R(v + d, -13, 1, 2, '#ffda99'); R(v + d - 1, -10, 3, 1, '#a9869a') } const e = (now / 1300 + a.id * .29) % 1; R(d * 8, -18 + 7 * e, 2, 3, '#9fe0ff') },
    gravida(R, a, d) { const T = typeof tones !== 'undefined' ? tones[a.look?.tone ?? a.id % tones.length] : ['#fe6760', '#bd3e57', '#ffaca1'], x = d > 0 ? 2 : -8; R(x, -8, 7, 6, INK); R(x + 1, -9, 5, 8, INK); R(x + 1, -7, 5, 4, T[0]); R(x + 2, -8, 3, 6, T[0]); R(x + 1, -3, 5, 1, T[1]); R(x + 2, -7, 2, 2, T[2]) },
    sequela(R, a, d) {
      if (manca(a)) { const x = -d * 9; R(x - 2, -11, 5, 2, INK); R(x, -10, 2, 11, '#8a5a3c'); R(x - 1, -11, 4, 1, '#c8955c') }
      else { for (let i = 0; i < 5; i++) R(-3 + i, -9 + i, 2, 2, '#fffaf0'); R(-4, -5, 8, 3, '#fffaf0'); R(-3, -4, 6, 1, '#d8cdb4') }
    }
  };
  function comEscala(c, x, y, k, ky, f) { c.save(); c.translate(Math.round(x), Math.round(y)); if (k !== 1 || ky !== 1) c.scale(k, ky); f((px, py, w, h, cor) => { c.fillStyle = cor; c.fillRect(Math.round(px), Math.round(py), w, h) }); c.restore() }
  function cabelo(c, a, x, y, k, dir, ky = k) {
    if (!velho(a)) return;
    comEscala(c, x, y, k, ky, R => { R(-3, -18, 7, 1, '#fff'); R(-5, -17, 11, 2, '#e9e6f0'); R(-6, -15, 3, 2, '#e9e6f0'); R(-7, -13, 2, 4, '#cfcad8'); R(6, -13, 2, 4, '#cfcad8'); R(5, -15, 2, 2, '#e9e6f0') });
  }
  function desenhar(c, k, a, x, y, esc, dir, now, ky = esc) { if (k) comEscala(c, x, y, esc, ky, R => DESENHO[k](R, a, dir < 0 ? -1 : 1, calmo() ? 0 : now)) }
  function cenas() {
    const fila = (nome, ks, id) => ({ id, nome, dur: 6000, desenha(c, tm) { ks.forEach((k, i) => { const a = { id: i, walking: true, age: 20, sequela: { locomocao: k === 'sequela' ? .5 : 0 } }, p = passo(k, a, tm), x = 16 + i * 27 + p.dx, y = 82 + p.dy; actor(c, x, y, i, Math.floor(tm / 120) % 4, 1, false); desenhar(c, k, a, x, y, 1, 1, tm) }) } });
    return [fila('Corpo: pânico, ferida, doença, fome, frio', ['panico', 'ferido', 'doente', 'faminto', 'frio'], 'cA'), fila('Corpo: calor, sem fôlego, gravidez, sequela', ['calor', 'exausto', 'gravida', 'sequela'], 'cB'),
      { id: 'cC', nome: 'Criança, adulto, velho e montado', dur: 6000, desenha(c, tm) {
        const w = Math.floor(tm / 120) % 4; c.save(); c.translate(18, 82); c.scale(.65, .65); actor(c, 0, 0, 2, w, 1, false); c.restore(); actor(c, 44, 82, 2, w, 1, false);
        c.save(); c.translate(72, 82); c.transform(1, 0, -.12, 1, 0, 0); actor(c, 0, 0, 2, w, 1, false); cabelo(c, { age: 70 }, 0, 0, 1, 1); c.restore();
        montaria(c, 108, 82, 1, Math.floor(tm / 120)); actor(c, 108, 82 - ALTURA, 5, 0, 1, false);
      } }];
  }
  return { VELHO, NOMES, sinal, texto, velho, passo, cavalo, levado, montaria, ALTURA, cabelo, desenhar, cenas };
})();
