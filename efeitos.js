/* efeitos.js — Camada visual dos golpes (SPEC_ANIMACOES_E_APARENCIA, AN-1, Issue #664).
   SÓ OLHA: lê o canal s.vis (alimentado por s.visual(tipo,dados) em economy.js e life.js) e nunca escreve na simulação nem sorteia com s.rng.
   Relógio de TELA (performance.now), não de simulação: cada efeito dura de 0,3 a 1,2 s, igual em 1x, 4x e 8x.
   Partículas em um vetor fixo de 200 posições reaproveitadas (a de menor prioridade e mais velha cede o lugar).
   Golpes repetidos do mesmo par viram uma luta contínua (juntam-se, em vez de empilhar partículas).
   Botão de efeitos: desligado, poucos, normal, muitos (localStorage 'entrevales.efeitos'); respeita prefers-reduced-motion (no máximo "poucos", sem recuo).
   Hoje a camada mostra: golpe que ACERTOU (motivo briga, caça, outro), recuo e clarão de quem levou o golpe, queda de quem morreu e martelo de obra.
   NÃO mostra: golpe que erra, flecha, roubo, guerra em grupo (a simulação ainda não avisa isso). Medida de custo em Efeitos.g.ms. */
var Efeitos = (() => {
  'use strict';
  const MAX = 200, NIVEIS = ['desligado', 'poucos', 'normal', 'muitos'], MULT = [0, .4, 1, 1.8];
  const reduz = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guardado = () => { try { const v = parseInt(localStorage.getItem('entrevales.efeitos')); return v >= 0 && v <= 3 ? v : 2; } catch { return 2; } };
  function nova(opt = {}) {
    let nivel = opt.nivel ?? guardado();
    const P = Array.from({ length: MAX }, () => ({ on: false }));
    const golpeados = new Map(), atacantes = new Map(), pares = new Map(), corpos = [], martelos = new Map();
    const st = { ms: 0, vivas: 0, quadros: 0 };
    const teto = () => reduz() ? Math.min(nivel, 1) : nivel;
    function lugar(prio, now) {
      let melhor = null, pior = Infinity;
      for (const p of P) {
        if (!p.on) return p;
        const v = p.prio * 1e6 - (now - p.t0);
        if (v < pior) { pior = v; melhor = p; }
      }
      return melhor && melhor.prio <= prio ? melhor : null;
    }
    function solta(now, x, y, vx, vy, dur, cor, tam, prio) {
      const p = lugar(prio, now); if (!p) return;
      p.on = true; p.t0 = now; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.dur = dur; p.cor = cor; p.tam = tam; p.prio = prio;
    }
    // d = {de, em, x0, y0, x1, y1, dano, motivo, morreu, tom}
    function golpe(d, now) {
      const n = teto(); if (!n) return;
      const dir = d.x1 >= d.x0 ? 1 : -1, chave = d.de + '>' + d.em, p = pares.get(chave);
      atacantes.set(d.de, { t0: now, dir });
      golpeados.set(d.em, { t0: now, dir, forca: Math.min(1, .35 + (d.dano || 0) / 30) });
      const junta = p && now - p.t0 < 450; pares.set(chave, { t0: now });
      const guerra = d.motivo === 'guerra', cor = guerra ? '#ffd35a' : '#e9dcc0';
      const q = Math.max(junta ? 1 : 2, Math.round((junta ? 2 : 5) * MULT[n] * (.6 + Math.min(1, (d.dano || 0) / 20))));
      for (let i = 0; i < q; i++) {
        const a = Math.PI * (1 + .9 * Math.random()), v = 18 + 30 * Math.random();
        solta(now, d.x1, d.y1 - 10, Math.cos(a) * v + dir * 14, Math.sin(a) * v, 300 + 450 * Math.random(), cor, Math.random() < .35 ? 2 : 1, 2);
      }
      if (d.morreu) {
        corpos.push({ x: d.x1, y: d.y1, tom: d.tom ?? 0, dir, t0: now });
        for (let i = 0; i < Math.round(6 * MULT[n]); i++) solta(now, d.x1, d.y1 - 2, (Math.random() - .5) * 40, -10 - 25 * Math.random(), 500 + 500 * Math.random(), '#cfc6ad', 2, 4);
      }
    }
    // Quem leva o golpe recua 3 px e clareia uma vez (sem recuo se o sistema pede menos movimento).
    function recuo(id, now) {
      const h = golpeados.get(id); if (!h) return null;
      const t = (now - h.t0) / 380; if (t >= 1) { golpeados.delete(id); return null; }
      return { dx: reduz() ? 0 : h.dir * 3 * h.forca * (1 - t), claro: t < .3 ? .5 * (1 - t / .3) : 0, t };
    }
    function investida(id, now) {
      const h = atacantes.get(id); if (!h) return null;
      const t = (now - h.t0) / 420; if (t >= 1) { atacantes.delete(id); return null; }
      return { t, dir: h.dir, dx: reduz() ? 0 : h.dir * 3 * Math.sin(Math.PI * t) };
    }
    // Martelo de obra: uma poeirinha por batida (a cada 600 ms de tela), só enquanto se vê o trabalho.
    function martelo(id, x, y, dir, now) {
      const n = teto(); const ciclo = Math.floor(now / 600);
      if (!n || martelos.get(id) === ciclo) return;
      martelos.set(id, ciclo);
      for (let i = 0; i < Math.max(1, Math.round(2 * MULT[n])); i++) solta(now, x + dir * 7, y - 1, dir * (6 + 10 * Math.random()), -8 - 12 * Math.random(), 300 + 250 * Math.random(), '#d9cfb5', 1, 1);
    }
    function coletar(s, now) {
      if (!s.vis || !s.vis.length) return;
      if (!teto()) { s.vis.length = 0; return; }
      for (const v of s.vis) if (v.t === 'golpe') golpe(v.d, now);
      s.vis.length = 0;
    }
    function desenhar(ctx, now, dentro) {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      let vivas = 0;
      for (const p of P) {
        if (!p.on) continue;
        const e = (now - p.t0) / p.dur;
        if (e >= 1) { p.on = false; continue; }
        const s = (now - p.t0) / 1000, x = p.x + p.vx * s, y = p.y + p.vy * s + 40 * s * s;
        vivas++;
        if (dentro && !dentro(x, y)) continue;
        ctx.globalAlpha = 1 - e * e; ctx.fillStyle = p.cor; ctx.fillRect(Math.round(x), Math.round(y), p.tam, p.tam);
      }
      ctx.globalAlpha = 1;
      for (let i = corpos.length - 1; i >= 0; i--) if (now - corpos[i].t0 > 3200) corpos.splice(i, 1);
      st.vivas = vivas; st.ms = (typeof performance !== 'undefined' ? performance.now() : 0) - t0; st.quadros++;
    }
    // Corpo caído por alguns segundos (a pessoa morreu e some da lista antes do enterro).
    function desenharCorpos(ctx, now, ator, dentro) {
      for (const c of corpos) {
        if (dentro && !dentro(c.x, c.y)) continue;
        const t = (now - c.t0) / 3200, cai = Math.min(1, (now - c.t0) / 350);
        ctx.save(); ctx.globalAlpha = t < .7 ? 1 : 1 - (t - .7) / .3;
        ctx.translate(Math.round(c.x), Math.round(c.y)); ctx.rotate(-c.dir * Math.PI / 2 * cai);
        ator(ctx, 0, 0, c.tom, 0, c.dir, true); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    return { golpe, recuo, investida, martelo, coletar, desenhar, desenharCorpos, get nivel() { return nivel; }, set nivel(v) { nivel = v; }, st, teto };
  }
  const g = nova();
  function alternar() {
    g.nivel = (g.nivel + 1) % 4;
    try { localStorage.setItem('entrevales.efeitos', String(g.nivel)); } catch { }
    return NIVEIS[g.nivel];
  }
  return { nova, g, NIVEIS, alternar, reduz };
})();
