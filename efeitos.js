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
    const golpeados = new Map(), atacantes = new Map(), pares = new Map(), corpos = [], martelos = new Map(), tiros = [];
    // Convívio (AN-9, #672): no máximo um sinal por pessoa; d = {tipo, de, em, x0, y0, x1, y1}.
    const atos = new Map();
    const DURA = { troca: 1100, dadiva: 1200, tributo: 1200, conversa: 900, confusa: 1100, pacto: 1500, voto: 1600, ensino: 1400, rito: 1500, credito: 1300, recusa: 1200, rompido: 1500, uniao: 1500, nasce: 1800, luto: 2200 };
    function ato(d, now) {
      if (!teto() || !DURA[d.tipo] || ![d.x0, d.y0, d.x1, d.y1].every(Number.isFinite)) return;
      const antes = atos.get(d.de);
      // Um balão de fala não cobre uma troca em andamento.
      if (antes && now - antes.t0 < DURA[antes.tipo] && (d.tipo === 'conversa' || d.tipo === 'confusa') && antes.tipo !== 'conversa') return;
      // A troca paga com marca é mostrada como crédito, não duas vezes.
      if (d.tipo === 'troca') for (const id of [d.de, d.em]) { const c = atos.get(id); if (c?.tipo === 'credito' && (c.em === d.de || c.em === d.em) && now - c.t0 < DURA.credito) return }
      atos.set(d.de, { ...d, t0: now }); if (atos.size > 160) atos.delete(atos.keys().next().value);
    }
    // Cada ato tem forma e movimento próprios: troca vai e volta, dádiva sobe um laço num sentido, tributo desce moeda ao chefe.
    function desenharAtos(ctx, now, dentro) {
      for (const [id, d] of atos) {
        const f = (now - d.t0) / DURA[d.tipo];
        if (f >= 1) { atos.delete(id); continue }
        if (dentro && !dentro(d.x0, d.y0)) continue;
        const em = k => ({ x: d.x0 + (d.x1 - d.x0) * k, y: d.y0 + (d.y1 - d.y0) * k - 20 - 9 * Math.sin(Math.PI * k) });
        const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h) };
        ctx.globalAlpha = f > .8 ? (1 - f) * 5 : 1;
        if (d.tipo === 'troca') { const p = em(f), q = em(1 - f); r(p.x - 3, p.y - 3, 6, 6, '#3b2f20'); r(p.x - 2, p.y - 2, 4, 4, '#8fd3ff'); r(q.x - 3, q.y + 1, 6, 6, '#3b2f20'); r(q.x - 2, q.y + 2, 4, 4, '#ffb05a') }
        else if (d.tipo === 'dadiva') { const p = em(f); r(p.x - 4, p.y - 3, 8, 7, '#3b2f20'); r(p.x - 3, p.y - 2, 6, 5, '#ff8fb3'); r(p.x - 1, p.y - 2, 2, 5, '#fff3c4'); r(p.x - 3, p.y - 6, 2, 3, '#fff3c4'); r(p.x + 1, p.y - 6, 2, 3, '#fff3c4') }
        else if (d.tipo === 'tributo') { const p = em(f); r(p.x - 3, p.y - 4, 6, 8, '#3b2f20'); r(p.x - 2, p.y - 3, 4, 6, '#ffd35a'); r(d.x1 - 5, d.y1 - 30, 10, 2, '#ffd35a'); r(d.x1 - 5, d.y1 - 33, 2, 3, '#ffd35a'); r(d.x1 - 1, d.y1 - 34, 2, 4, '#ffd35a'); r(d.x1 + 3, d.y1 - 33, 2, 3, '#ffd35a') }
        else if (d.tipo === 'pacto') { const x = (d.x0 + d.x1) / 2, y = (d.y0 + d.y1) / 2 - 30, k = 5 * Math.max(0, 1 - f * 2.5); r(x - 8 - k, y - 1, 8, 6, '#3b2f20'); r(x - 7 - k, y, 7, 4, '#e8b48c'); r(x + k, y - 1, 8, 6, '#3b2f20'); r(x + k, y, 7, 4, '#c98d63'); if (f > .4) r(x - 1, y - 6, 3, 3, '#ffd35a') }
        else if (d.tipo === 'voto') { const x = d.x0 - 3, y = d.y0 - 30 - (d.sim ? 6 * Math.min(1, f * 3) : 0); r(x - 1, y - 1, 8, 10, '#3b2f20'); r(x, y, 6, 4, d.sim ? '#8fd36a' : '#e0604a'); r(x + 2, y + 4, 2, 4, '#e8b48c'); if (d.sim) r(x, y - 3, 1, 3, '#e8b48c'), r(x + 2, y - 4, 1, 4, '#e8b48c'), r(x + 4, y - 3, 1, 3, '#e8b48c') }
        else if (d.tipo === 'ensino') { const p = em(f), q = em(Math.max(0, f - .18)); r(p.x - 2, p.y - 2, 4, 4, '#fff0a0'); r(q.x - 1, q.y - 1, 2, 2, '#ffd35a'); r(d.x0 - 5, d.y0 - 30, 10, 7, '#3b2f20'); r(d.x0 - 4, d.y0 - 29, 3, 5, '#fff8e6'); r(d.x0 + 1, d.y0 - 29, 3, 5, '#fff8e6') }
        else if (d.tipo === 'rito') { const y = d.y0 - 30, b = Math.floor(f * 8) % 2; r(d.x0 - 4, y + 4, 8, 3, '#3b2f20'); r(d.x0 - 3, y - 1 - b, 6, 6 + b, '#ff8a3c'); r(d.x0 - 1, y + 1, 2, 3, '#fff0a0'); r(d.x0 - 8, y - 4 - b * 2, 2, 2, '#fff0a0'); r(d.x0 + 6, y - 6 + b * 2, 2, 2, '#fff0a0') }
        // Crédito: o bem vem e a marca riscada vai no lugar do outro bem. Recusa: palma à frente. Pacto quebrado: o nó se parte.
        else if (d.tipo === 'credito') { const p = em(f), q = em(1 - f); r(p.x - 4, p.y - 3, 8, 7, '#3b2f20'); r(p.x - 3, p.y - 2, 6, 5, '#c9a27a'); r(p.x - 2, p.y - 1, 1, 3, '#3b2f20'); r(p.x, p.y - 1, 1, 3, '#3b2f20'); r(p.x + 2, p.y - 1, 1, 3, '#3b2f20'); r(q.x - 3, q.y + 4, 6, 6, '#3b2f20'); r(q.x - 2, q.y + 5, 4, 4, '#8fd3ff') }
        else if (d.tipo === 'recusa') { const l = d.x1 < d.x0 ? -1 : 1, x = d.x0 + l * 11 - 3, y = d.y0 - 24; r(x - 1, y - 4, 8, 11, '#3b2f20'); for (let i = 0; i < 3; i++) r(x + i * 2, y - 3, 1, 4, '#e8b48c'); r(x, y, 6, 6, '#e8b48c'); r(x + 3 + l * 7, y - 2, 2, 7, '#e0604a') }
        else if (d.tipo === 'rompido') { const x = d.x0, y = d.y0 - 30, k = 7 * Math.max(0, f - .25); r(x - 9 - k, y - 1, 9, 5, '#3b2f20'); r(x - 8 - k, y, 7, 3, '#d9b36a'); r(x + k, y - 1 + k, 9, 5, '#3b2f20'); r(x + 1 + k, y + k, 7, 3, '#d9b36a'); if (f > .25) { r(x - 1, y - 6, 2, 3, '#e0604a'); r(x - 5, y - 5, 2, 2, '#e0604a'); r(x + 3, y - 5, 2, 2, '#e0604a') } }
        else if (d.tipo === 'uniao') { const x = (d.x0 + d.x1) / 2, y = (d.y0 + d.y1) / 2 - 28 - 8 * f; for (const [a, b] of [[-7, 2], [3, -2]]) { r(x + a - 1, y + b - 1, 9, 7, '#3b2f20'); r(x + a, y + b, 3, 3, '#ff5f7e'); r(x + a + 4, y + b, 3, 3, '#ff5f7e'); r(x + a + 1, y + b + 2, 5, 2, '#ff5f7e'); r(x + a + 3, y + b + 4, 1, 1, '#ff5f7e') } }
        else if (d.tipo === 'nasce') { const x = d.x0 - 5, y = d.y0 - 31 - 2 * Math.sin(f * 12); r(x - 1, y - 1, 12, 9, '#3b2f20'); r(x, y, 10, 7, '#fff8e6'); r(x + 1, y + 1, 4, 4, '#e8b48c'); r(x + 6, y + 1, 3, 5, '#8fd3ff'); r(x + 4, y - 6, 2, 3, '#fff0a0') }
        else if (d.tipo === 'luto') { const x = d.x0 - 3, y = d.y0 - 30 + 3 * Math.min(1, f * 3); r(x - 1, y - 1, 8, 6, '#3b2f20'); r(x, y, 6, 4, '#7d8794'); r(x + 1 + 2 * (Math.floor(f * 6) % 2), y + 6 + (f * 18) % 5, 2, 2, '#8fd3ff') }
        else { const x = d.x0 - 8, y = d.y0 - 34; r(x - 1, y - 1, 18, 11, '#3b2f20'); r(x, y, 16, 9, '#fff8e6'); r(x + 4, y + 10, 3, 3, '#3b2f20');
          if (d.tipo === 'confusa') { r(x + 6, y + 1, 4, 1, '#b3432b'); r(x + 9, y + 2, 1, 2, '#b3432b'); r(x + 7, y + 4, 2, 1, '#b3432b'); r(x + 7, y + 6, 2, 2, '#b3432b') }
          else for (let i = 0; i < 3; i++) r(x + 3 + i * 4, y + 4, 2, 2, '#3b2f20') }
        ctx.globalAlpha = 1;
      }
    }
    const st = { ms: 0, vivas: 0, quadros: 0 };
    const oficios = new Map();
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
    const TEMPO_TIRO=250;
    function tiro(d,now){
      if(!teto()||![d.x0,d.y0,d.x1,d.y1].every(Number.isFinite))return;
      if(tiros.length>=MAX)tiros.shift();
      tiros.push({...d,t0:now});
    }
    // d = {de, em, x0, y0, x1, y1, dano, motivo, morreu, tom}
    function golpe(d, now) {
      const n=teto();if(!n||![d.x0,d.y0,d.x1,d.y1].every(Number.isFinite))return;
      const ranged=d.arma==='bow'||d.arma==='dart';
      if(ranged)now+=TEMPO_TIRO;
      if(d.acertou===false){if(ranged)solta(now,d.x1,d.y1-3,6,-8,250,'#a99b80',1,1);else atacantes.set(d.de,{t0:now,dir:d.x1>=d.x0?1:-1,arma:d.arma,motivo:d.motivo});return}
      const dir = d.x1 >= d.x0 ? 1 : -1, chave = d.de + '>' + d.em, p = pares.get(chave);
      if(!ranged)atacantes.set(d.de, { t0: now, dir, arma:d.arma, motivo:d.motivo });
      golpeados.set(d.em, { t0: now, dir, forca: Math.min(1, .35 + (d.dano || 0) / 30) });
      const junta = p && now - p.t0 < 450; pares.set(chave, { t0: now });
      const guerra = d.motivo === 'guerra', cor = guerra ? '#ffd35a' : '#e9dcc0';
      const q = Math.max(junta ? 1 : 2, Math.round((junta ? 2 : 5) * MULT[n] * (.6 + Math.min(1, (d.dano || 0) / 20))));
      for (let i = 0; i < q; i++) {
        const a = Math.PI * (1 + .9 * Math.random()), v = 18 + 30 * Math.random();
        solta(now, d.x1, d.y1 - 10, Math.cos(a) * v + dir * 14, Math.sin(a) * v, 300 + 450 * Math.random(), cor, Math.random() < .35 ? 2 : 1, 2);
      }
      if (d.morreu&&typeof d.em==='number') {
        corpos.push({ x: d.x1, y: d.y1, tom: d.tom ?? 0, dir, t0: now });
        for (let i = 0; i < Math.round(6 * MULT[n]); i++) solta(now, d.x1, d.y1 - 2, (Math.random() - .5) * 40, -10 - 25 * Math.random(), 500 + 500 * Math.random(), '#cfc6ad', 2, 4);
      }
    }
    // Quem leva o golpe recua 3 px e clareia uma vez (sem recuo se o sistema pede menos movimento).
    function recuo(id, now) {
      const h = golpeados.get(id); if (!h) return null;
      const t = (now - h.t0) / 380;if(t<0)return null; if (t >= 1) { golpeados.delete(id); return null; }
      return { dx: reduz() ? 0 : h.dir * 3 * h.forca * (1 - t), claro: t < .3 ? .5 * (1 - t / .3) : 0, t };
    }
    function investida(id, now) {
      const h = atacantes.get(id); if (!h) return null;
      const t = (now - h.t0) / 420;if(t<0)return null; if (t >= 1) { atacantes.delete(id); return null; }
      return { t, dir: h.dir, dx: reduz() ? 0 : h.dir * 3 * Math.sin(Math.PI * t), arma:h.arma,motivo:h.motivo };
    }
    // Martelo de obra: uma poeirinha por batida (a cada 600 ms de tela), só enquanto se vê o trabalho.
    function martelo(id, x, y, dir, now) {
      const n = teto(); const ciclo = Math.floor(now / 600);
      if (!n || martelos.get(id) === ciclo) return;
      martelos.set(id, ciclo);
      for (let i = 0; i < Math.max(1, Math.round(2 * MULT[n])); i++) solta(now, x + dir * 7, y - 1, dir * (6 + 10 * Math.random()), -8 - 12 * Math.random(), 300 + 250 * Math.random(), '#d9cfb5', 1, 1);
    }
    function oficio(id,x,y,dir,now,p){
      const n=teto();if(!n||!p.efeito)return;
      const cycle=Math.floor((now+(typeof id==='number'?id*97:0))/p.periodo);
      if(p.t<.45||p.t>.9||oficios.get(id)===cycle)return;
      oficios.set(id,cycle);if(oficios.size>512)oficios.delete(oficios.keys().next().value);
      const kind=p.efeito,smoke=kind==='fumaca'||kind==='vapor';
      const palette={faisca:['#ffb347','#fff0a0'],farinha:['#eee1c1','#d6bc91'],vapor:['#dff3ed','#eef5e9'],fumaca:['#aaa5a1','#77747a'],serragem:['#c6a06b','#aa8758'],poeira:['#cfc6ad','#929299']};
      const colors=palette[kind];if(!colors)return;
      for(let i=0;i<Math.max(1,Math.round(3*MULT[n]));i++){
        const vx=dir*(smoke?2+i*3:5+i*7),vy=smoke?-31-i*4:-12-i*9;
        solta(now,x+dir*(8+i),y-7,vx,vy,smoke?570:340,colors[i%2],smoke?2:1,1);
      }
    }
    // AN-6 (#669): lascas e tremor a cada coleta numa árvore ou pedra; d = {em, x, y, res}. Lasca na cor do material (madeira ou pedra).
    const tremores = new Map();
    function lasca(d, now) {
      const n = teto(); if (!n || !Number.isFinite(d.x) || !Number.isFinite(d.y)) return;
      const pedra = d.res === 's', cores = pedra ? ['#b9b4c6', '#8a8498', '#e7e3ee'] : ['#b98a52', '#8d6a3c', '#d9b27a'];
      tremores.set(d.em, { t0: now }); if (tremores.size > 256) tremores.delete(tremores.keys().next().value);
      for (let i = 0; i < Math.max(1, Math.round(3 * MULT[n])); i++) {
        const a = Math.PI * (1 + Math.random()), v = 14 + 26 * Math.random();
        solta(now, d.x + (Math.random() - .5) * 8, d.y - (pedra ? 8 : 14), Math.cos(a) * v, Math.sin(a) * v, 350 + 350 * Math.random(), cores[i % 3], Math.random() < .3 ? 2 : 1, 1);
      }
    }
    // Deslocamento horizontal da árvore que acabou de levar machadada (0 sem movimento reduzido ou sem golpe).
    function tremor(id, now) {
      const h = tremores.get(id); if (!h) return 0;
      const t = (now - h.t0) / 420; if (t < 0) return 0; if (t >= 1) { tremores.delete(id); return 0 }
      return reduz() ? 0 : Math.round(2 * Math.sin(t * 22) * (1 - t));
    }
    // Rachadura da pedra pelo que resta de fato (stock/max): 3 etapas, linhas escuras fixas por jazida (sem sorteio) e pedrinhas no chão quando quase acabou.
    function rachadura(ctx, o) {
      if (!teto() || !(o.max > 0)) return;
      const f = Math.max(0, o.stock / o.max), etapa = f < .2 ? 3 : f < .45 ? 2 : f < .75 ? 1 : 0; if (!etapa) return;
      const x = Math.round(o.x), y = Math.round(o.y), v = (o.variant || 0) % 3, R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h) };
      const L = [[-3, -12, 1, 4], [-2, -9, 2, 1], [-1, -8, 1, 3]];
      for (const [a, b, w, h] of L) R(a + v, b, w, h, '#1d1a26');
      if (etapa >= 2) for (const [a, b, w, h] of [[3, -13, 1, 3], [4, -10, 2, 1], [5, -9, 1, 4], [-7, -7, 3, 1]]) R(a - v, b, w, h, '#1d1a26');
      if (etapa >= 3) {
        for (const [a, b, w, h] of [[-9, -4, 2, 2], [8, -3, 3, 2], [1, -2, 2, 1], [-5, -1, 2, 1]]) R(a, b, w, h, '#8a8498');
        for (const [a, b, w, h] of [[0, -14, 1, 6], [-6, -11, 4, 1]]) R(a, b, w, h, '#1d1a26');
      }
    }
    function coletar(s, now) {
      if (!s.vis || !s.vis.length) return;
      if (!teto()) { s.vis.length = 0; return; }
      for (const v of s.vis){if(v.t==='tiro')tiro(v.d,now);else if(v.t==='golpe')golpe(v.d,now);else if(v.t==='ato')ato(v.d,now);else if(v.t==='lasca')lasca(v.d,now);else if(v.t==='queda')corpos.push({x:v.d.x,y:v.d.y,tom:v.d.tom,dir:v.d.dir,t0:now})}
      s.vis.length = 0;
    }
    function desenhar(ctx, now, dentro) {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      let vivas = 0;
      for (const p of P) {
        if (!p.on) continue;
        const e = (now - p.t0) / p.dur;
        if(e<0)continue;
        if (e >= 1) { p.on = false; continue; }
        const s = (now - p.t0) / 1000, x = p.x + p.vx * s, y = p.y + p.vy * s + 40 * s * s;
        vivas++;
        if (dentro && !dentro(x, y)) continue;
        ctx.globalAlpha = 1 - e * e; ctx.fillStyle = p.cor; ctx.fillRect(Math.round(x), Math.round(y), p.tam, p.tam);
      }
      ctx.globalAlpha=1;
      for(let i=tiros.length-1;i>=0;i--){
        const d=tiros[i],f=(now-d.t0)/TEMPO_TIRO;
        if(f>=1){tiros.splice(i,1);continue}
        const x=d.x0+(d.x1-d.x0)*f,y=d.y0+(d.y1-d.y0)*f-10-8*Math.sin(Math.PI*f);
        if(dentro&&!dentro(x,y))continue;
        const angle=Math.atan2(d.y1-d.y0,d.x1-d.x0);
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);
        ctx.strokeStyle='#e6d2a6';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(d.arma==='dart'?-9:-6,0);ctx.lineTo(3,0);ctx.stroke();
        ctx.fillStyle='#a9adb6';ctx.fillRect(2,-1,2,3);ctx.restore();
      }
      for (let i = corpos.length - 1; i >= 0; i--) if (now - corpos[i].t0 > 3200) corpos.splice(i, 1);
      desenharAtos(ctx, now, dentro);
      st.vivas = vivas; st.ms = (typeof performance !== 'undefined' ? performance.now() : 0) - t0; st.quadros++;
    }
    // Corpo caído por alguns segundos (a pessoa morreu e some da lista antes do enterro).
    function desenharCorpos(ctx, now, ator, dentro) {
      for (const c of corpos) {
        if(now<c.t0)continue;
        if (dentro && !dentro(c.x, c.y)) continue;
        const t = (now - c.t0) / 3200, cai = Math.min(1, (now - c.t0) / 350);
        ctx.save(); ctx.globalAlpha = t < .7 ? 1 : 1 - (t - .7) / .3;
        ctx.translate(Math.round(c.x), Math.round(c.y)); ctx.rotate(-c.dir * Math.PI / 2 * cai);
        ator(ctx, 0, 0, c.tom, 0, c.dir, true); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    return { lasca, tremor, rachadura, golpe, ato, tiro, recuo, investida, martelo, oficio, coletar, desenhar, desenharCorpos, get nivel() { return nivel; }, set nivel(v) { nivel = v; }, st, teto };
  }
  const g = nova();
  function alternar() {
    g.nivel = (g.nivel + 1) % 4;
    try { localStorage.setItem('entrevales.efeitos', String(g.nivel)); } catch { }
    return NIVEIS[g.nivel];
  }
  return { nova, g, NIVEIS, alternar, reduz };
})();
