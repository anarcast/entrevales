/* poses.js — Poses do boneco por cima do corpo e a tabela ação → pose, objeto e efeito (SPEC_ANIMACOES_E_APARENCIA §3.2, AN-1, #664).
   O boneco de 24×25 (art.js, actor) só tem passos. Aqui os braços são desenhados POR CIMA do corpo, quadro a quadro, só a partir do tempo de tela:
   golpear, levar golpe, martelar e queda. Ficam para as próximas tarefas: mirar, soltar, arremessar, cavar, agachar, carregar, falar, dar a mão, ajoelhar, mancar.
   Só olha: lê o que a tarefa e a camada Efeitos dizem; não escreve em pessoa nem em coisa e não usa s.rng.
   TABELA: ação (a.task.kind) → {pose, objeto, efeito}. Ação sem linha cai em 'nenhuma' e a conferência (AN-13, depois) a acusa. */
var Poses = (() => {
  'use strict';
  const TABELA = {
    golpe: { pose: 'golpear', objeto: 'arma', efeito: 'poeira' },
    levargolpe: { pose: 'levar_golpe', objeto: null, efeito: 'recuo e clarão' },
    build: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    fence: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    upgrade: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    repair: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    contribute: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    construct: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    monument: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    buildsmithy: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    buildarchive: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    fenceland: { pose: 'martelar', objeto: 'martelo', efeito: 'poeira pequena' },
    queda: { pose: 'queda', objeto: null, efeito: 'poeira' },
  };
  Object.assign(TABELA,OficiosVisual.TABELA);
  const R = (c, x, y, w, h, k) => { c.fillStyle = k; c.fillRect(Math.round(x), Math.round(y), w, h); };
  // Um braço do ombro à mão: contorno escuro de 4 px, miolo de 2 px na cor da pessoa e mão clara de 3×3, para se ler por cima do corpo.
  function braco(c, sx, sy, hx, hy, tom) {
    const cor = (typeof tones !== 'undefined' && tones[tom]) ? tones[tom][0] : '#fe6760', sombra = (typeof tones !== 'undefined' && tones[tom]) ? tones[tom][1] : '#bd3e57';
    const n = Math.max(2, Math.round(Math.hypot(hx - sx, hy - sy)));
    for (let i = 0; i <= n; i++) { const t = i / n; R(c, sx + (hx - sx) * t - 1.5, sy + (hy - sy) * t - 1.5, 3, 3, '#35283b'); }
    for (let i = 0; i <= n; i++) { const t = i / n; R(c, sx + (hx - sx) * t - .5, sy + (hy - sy) * t - .5, 2, 2, i < n * .5 ? sombra : cor); }
    R(c, hx - 2, hy - 2, 4, 4, '#35283b'); R(c, hx - 1, hy - 1, 3, 3, '#f0d2a8');
  }
  // t de 0 a 1 dentro do gesto. dir = +1 olha para a direita. (x, y) = pés.
  function golpear(c, x, y, dir, t, tom) {
    const sx = x + dir * 3, sy = y - 13, subida = t < .35 ? t / .35 : 1, ataque = t < .35 ? 0 : Math.min(1, (t - .35) / .25), volta = t > .6 ? (t - .6) / .4 : 0;
    const f = ataque * (1 - volta);
    braco(c, sx, sy, sx + dir * (3 + 9 * f - 3 * (1 - f) * subida), sy - 8 * (1 - f) * subida + 2 * f, tom);
    if (f > .7) { R(c, sx + dir * 13, sy - 2, 2, 1, '#fff7df'); R(c, sx + dir * 14, sy + 1, 2, 1, '#fff7df'); }
  }
  function levar_golpe(c, x, y, dir, t, tom) {
    const a = Math.sin(Math.PI * Math.min(1, t * 1.2));
    braco(c, x - dir * 3, y - 13, x - dir * (5 + 3 * a), y - 17 - 2 * a, tom);
    braco(c, x + dir * 3, y - 13, x - dir * (2 + 3 * a), y - 9 - a, tom);
    if (t < .5) { R(c, x - dir * 3, y - 25, 1, 2, '#ffe07a'); R(c, x + dir * 2, y - 26, 1, 2, '#ffe07a'); R(c, x - dir * 8, y - 24, 2, 1, '#ffe07a'); }
  }
  function martelar(c, x, y, dir, t, tom) {
    const sx = x + dir * 3, sy = y - 13, desce = t < .5 ? t / .5 : 1 - (t - .5) / .5, f = Math.max(0, Math.min(1, desce)), hx = sx + dir * (5 + 2 * f), hy = sy - 10 + 11 * f;
    braco(c, sx, sy, hx, hy, tom);
    R(c, hx + dir * 1 - (dir < 0 ? 2 : 0), hy - 2, 3, 2, '#8f8a9a'); R(c, hx + dir * 1, hy, 1, 4, '#7a4a2c');
  }
  const FUNC = { golpear, levar_golpe, martelar };
  function desenhar(c, pose, x, y, dir, t, tom,po) { const f = FUNC[pose]; if (f){f(c,x,y,dir,t,tom);if(pose==='golpear'&&po?.arma==='spear'){R(c,x+dir*5,y-15,14*dir,1,'#9d7547');R(c,x+dir*19,y-15,3,2,'#e4e7de')}}else if(typeof CombateVisual==='undefined'||!CombateVisual.drawPose(c,pose,x,y,dir,t,tom,braco))OficiosVisual.draw(c,pose,x,y,dir,t,tom); }
  // Qual pose a pessoa tem agora: o golpe recém dado ou levado (Efeitos) vale mais do que a tarefa.
  function de(a, now, fx, s) {
    const fx_ = fx || Efeitos.g, dir = a.dir < 0 ? -1 : 1;
    const inv=fx_.investida(a.id,now),rec=fx_.recuo(a.id,now);
    if(rec&&typeof CombateVisual!=='undefined'&&CombateVisual.on(s))return {pose:'levar_golpe',t:rec.t,dir,dx:rec.dx,claro:rec.claro};
    if(inv)return {pose:'golpear',t:inv.t,dir:inv.dir,dx:inv.dx,arma:inv.arma};
    if(rec)return {pose:'levar_golpe',t:rec.t,dir,dx:rec.dx,claro:rec.claro};
    const combat=typeof CombateVisual!=='undefined'?CombateVisual.pose(s,a,now):null;if(combat)return combat;
    const k = a.task?.kind;
    if (k && a.task.phase === 'work' && !a.walking && !a.task.give && TABELA[k]?.pose === 'martelar') return { pose: 'martelar', t: (now % 600) / 600, dir, dx: 0 };
    return OficiosVisual.pose(a,now,s);
  }
  // Corpo caído (queda) como desenho próprio da galeria e do corpo por alguns segundos: ver Efeitos.desenharCorpos.
  return { TABELA, desenhar, de, braco };
})();
