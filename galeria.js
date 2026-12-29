/* galeria.js — Galeria de animações (SPEC_ANIMACOES_E_APARENCIA §3.3, AN-1, #664).
   Uma janela com cada animação da camada visual lado a lado, com repetir e as velocidades 1×, 4× e 8×, para o usuário aprovar o visual
   sem esperar a cena acontecer e para as IAs verem o que fizeram. Usa o MESMO desenho do jogo (Poses, Efeitos, actor); não toca na simulação.
   Abrir: botão da galeria ao lado do som, ou endereço com #galeria. Hoje: golpear, levar golpe, queda e martelo. */
var Galeria = (() => {
  'use strict';
  const W = 140, H = 104, ESC = 3;
  const CENAS = [
    { id: 'golpe', nome: 'Golpear', dur: 1500 },
    { id: 'levar', nome: 'Levar golpe', dur: 1500 },
    { id: 'queda', nome: 'Queda', dur: 2400 },
    { id: 'martelo', nome: 'Martelo de obra', dur: 1800 },
  ];
  let aberta = null;
  function quadro(c, cena, tm, fx, st) {
    c.setTransform(ESC, 0, 0, ESC, 0, 0); c.imageSmoothingEnabled = false;
    c.fillStyle = '#5f9a4f'; c.fillRect(0, 0, W, H); c.fillStyle = '#6aa95a'; for (let i = 0; i < 14; i++) c.fillRect((i * 37) % W, 70 + (i * 23) % 36, 3, 1);
    const ch = 88;
    if (cena.id === 'golpe' || cena.id === 'levar') {
      const a = { id: 1, dir: 1, task: null }, b = { id: 2, dir: -1, task: null }, tp = tm % cena.dur;
      if (!st.feito && tp > 300) { st.feito = true; fx.golpe({ de: 1, em: 2, x0: 48, y0: ch, x1: 100, y1: ch, dano: 12, motivo: 'briga', tom: 1 }, tm); }
      if (tp < 300) st.feito = false;
      actor(c, 48 + (fx.investida(1, tm)?.dx || 0), ch, 0, 0, 1, false);
      const ra = fx.recuo(2, tm); actor(c, 100 + (ra?.dx || 0), ch, 1, 0, -1, false);
      if (ra?.claro) { c.globalAlpha = ra.claro; c.fillStyle = '#fff'; c.fillRect(94, ch - 22, 12, 22); c.globalAlpha = 1; }
      const pa = Poses.de(a, tm, fx), pb = Poses.de(b, tm, fx);
      const quem = cena.id === 'golpe' ? [pa, 48 + (pa?.dx || 0), 0, 1] : [pb, 100 + (pb?.dx || 0), 1, -1];
      if (quem[0]) Poses.desenhar(c, quem[0].pose, quem[1], ch, quem[3], quem[0].t, quem[2]);
    } else if (cena.id === 'queda') {
      const tp = tm % cena.dur;
      if (tp < 100) st.feito = false;
      if (!st.feito && tp > 300) { st.feito = true; fx.golpe({ de: 1, em: 2, x0: 48, y0: ch, x1: 100, y1: ch, dano: 30, motivo: 'briga', morreu: true, tom: 1 }, tm); }
      actor(c, 48, ch, 0, 0, 1, false);
      if (tp < 300) actor(c, 100, ch, 1, 0, -1, false);
      fx.desenharCorpos(c, tm, actor);
    } else if (cena.id === 'martelo') {
      const a = { id: 3, dir: 1, walking: false, task: { kind: 'build', phase: 'work' } }, p = Poses.de(a, tm, fx);
      c.fillStyle = '#b9a27a'; c.fillRect(70, ch - 8, 40, 8); c.fillStyle = '#8a7656'; c.fillRect(70, ch - 8, 40, 1); c.fillRect(74, ch - 16, 2, 8); c.fillRect(104, ch - 16, 2, 8);
      actor(c, 52, ch, 3, 0, 1, false);
      if (p) { Poses.desenhar(c, p.pose, 52, ch, 1, p.t, 3); fx.martelo(3, 52, ch, 1, tm); }
    }
    if(cena.oficio){
      const p={...cena.oficio,t:(tm%cena.oficio.periodo)/cena.oficio.periodo};
      actor(c,70,ch,3,0,1,false);Poses.desenhar(c,p.pose,70,ch,1,p.t,3);fx.oficio(cena.actorId,70,ch,1,tm,p);
    }
    if (cena.desenha) cena.desenha(c, tm);
    fx.desenhar(c, tm);
  }
  function celula(cena, grade) {
    const el = document.createElement('div'); el.className = 'galeria-celula';
    const cv = document.createElement('canvas'); cv.width = W * ESC; cv.height = H * ESC; cv.style.cssText = 'width:' + W * ESC + 'px;height:' + H * ESC + 'px;image-rendering:pixelated';
    const nome = document.createElement('div'); nome.className = 'galeria-nome'; nome.textContent = cena.nome;
    const bar = document.createElement('div'); bar.className = 'galeria-bar';
    const est = { vel: 1, t0: performance.now(), st: {}, fx: Efeitos.nova({ nivel: 2 }) };
    const b = (txt, f, extra) => { const x = document.createElement('button'); x.textContent = txt; x.onclick = f; if (extra) x.dataset.v = extra; bar.appendChild(x); return x; };
    b('Repetir', () => { est.t0 = performance.now(); est.fx = Efeitos.nova({ nivel: 2 }); est.st = {}; });
    const vs = [1, 4, 8].map(v => b(v + '×', () => { est.t0 = performance.now() - (performance.now() - est.t0) * 1; est.vel = v; vs.forEach(y => y.classList.toggle('on', y.dataset.v == v)); }, v));
    vs[0].classList.add('on');
    el.append(nome, cv, bar); grade.appendChild(el);
    return { cv, est, cena };
  }
  function abrir() {
    if (aberta) return fechar();
    const ov = document.createElement('div'); ov.id = 'galeria';
    ov.innerHTML = '<div class="galeria-caixa plate"><div class="galeria-topo"><b>Galeria de animações</b><span>Cada cena repete sozinha; 4× e 8× aceleram o relógio da tela, não a simulação.</span><button id="galeria-x" aria-label="Fechar">×</button></div><div class="galeria-grade"></div></div>';
    document.body.appendChild(ov);
    const cels = CENAS.concat(Aparencia.cenas(),Obra.cenas(),Corpo.cenas(),OficiosVisual.cenas()).map(c => celula(c, ov.querySelector('.galeria-grade')));
    ov.querySelector('#galeria-x').onclick = fechar;
    const t0 = performance.now(); let vivo = true;
    const laco = () => {
      if (!vivo) return;
      const agora = performance.now();
      for (const x of cels) { const tm = (agora - x.est.t0) * x.est.vel; quadro(x.cv.getContext('2d'), x.cena, tm, x.est.fx, x.est.st); }
      requestAnimationFrame(laco);
    };
    // Os efeitos usam o relógio de tela absoluto; aqui o tempo é relativo à cena, por isso cada cena tem a sua instância.
    requestAnimationFrame(laco);
    aberta = { ov, parar: () => { vivo = false; } };
    document.addEventListener('keydown', esc);
  }
  const esc = e => { if (e.key === 'Escape') fechar(); };
  function fechar() { if (!aberta) return; aberta.parar(); aberta.ov.remove(); aberta = null; document.removeEventListener('keydown', esc); }
  return { abrir, fechar, CENAS };
})();
