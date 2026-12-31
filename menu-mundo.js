/* menu-mundo.js — Escolher o mapa antes de começar (MV-7, #904; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §4 e §11).
   Na aba Início: vale antigo ou mundo novo; no novo, forma, clima, relevo e chuva ("surpresa" deixa a semente decidir), com a miniatura do mapa, onde o povo começa e o aviso de mundo difícil. */
var MenuMundo = (() => {
  'use strict';
  const RELEVO = { '': 'surpresa', 0.12: 'quase plano', 0.4: 'morros', 0.7: 'serras', 1: 'montanhas' }, CHUVA = { '': 'surpresa', 0.7: 'pouca', 1: 'média', 1.35: 'muita' };
  const COR = { mar: [42, 120, 176], lago: [58, 170, 190], rio: [60, 160, 205] }; let relogio = 0, ultima = '';
  // Mundos prontos (MV-45): só mudam o lugar; ninguém começa sabendo como viver nele.
  const PRONTOS = {
    deserto: ['Deserto', 'Terra seca longe do mar, pouca chuva', { forma: 'interior', clima: 'arido', relevo: .4, chuvas: .7 }], serra: ['Serra', 'Montanhas altas, vales fechados', { forma: 'continente', clima: 'temperado', relevo: 1, chuvas: 1 }],
    ilha: ['Ilha', 'Uma ilha grande e o mar em volta', { forma: 'ilha', clima: 'tropical', relevo: .4, chuvas: 1 }], dois: ['Dois continentes', 'Dois povos que ainda não se conhecem', { forma: 'dois', clima: 'temperado', relevo: .4, chuvas: 1 }],
    inverno: ['Inverno longo', 'Frio que não acaba', { forma: 'continente', clima: 'frio', relevo: .4, chuvas: 1, invernoLongo: 1 }], delta: ['Delta', 'Terra baixa, muita água e pântano', { forma: 'costa', clima: 'tropical', relevo: .12, chuvas: 1.35 }]
  }, CHAVES = ['forma', 'clima', 'relevo', 'chuvas', 'invernoLongo'];
  const DUREZA = { 0: 'sem desastres', 0.5: 'manso', 1: 'comum', 2: 'duro' };
  const pronto = (cfg, k) => CHAVES.every(c => String(cfg[c] ?? '') === String(PRONTOS[k][2][c] ?? ''));
  function aplica(cfg, k) { for (const c of CHAVES) delete cfg[c]; cfg.mundo = 2; if (PRONTOS[k]) Object.assign(cfg, PRONTOS[k][2]); return cfg }
  const novo = cfg => +cfg.mundo === 2, chave = c => [c.seed, c.mapSize, c.forma, c.clima, c.relevo, c.chuvas, c.funds, c.fords].join('|');
  const sel = (id, titulo, O, v) => '<label class="ecard"><span>' + titulo + '</span><select data-mundo="' + id + '">' + O.map(([k, n]) => '<option value="' + k + '"' + (String(v ?? '') === String(k) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>';
  function html(cfg) {
    const S = [['', 'surpresa']], m = novo(cfg); return '<h2>Mapa</h2><p>O vale antigo é sempre parecido: um rio no meio e mar em volta. No mundo novo, a semente muda a forma da terra, o relevo, os rios e o clima.</p><div class="egrid">' + sel('mundo', 'Tipo de mapa', [[1, 'vale antigo'], [2, 'mundo novo']], m ? 2 : 1) + sel('pronto', 'Mundo pronto', [['', 'escolher eu mesmo']].concat(Object.entries(PRONTOS).map(([k, p]) => [k, p[0] + ': ' + p[1].toLowerCase()])), m ? Object.keys(PRONTOS).find(k => pronto(cfg, k)) || '' : '')
      + (m ? sel('forma', 'Forma da terra', S.concat(Object.entries(Mundo.FORMAS)), cfg.forma) + sel('clima', 'Clima', S.concat(Object.entries(Mundo.CLIMAS)), cfg.clima) + sel('relevo', 'Relevo', Object.entries(RELEVO).sort((a, b) => a[0] - b[0]), cfg.relevo) + sel('dureza', 'Desastres', Object.entries(DUREZA).sort((a, b) => a[0] - b[0]), cfg.dureza ?? 1) + sel('vulcao', 'Vulcão', [['', 'surpresa'], [1, 'tem'], [0, 'não tem']], cfg.vulcao) + sel('chuvas', 'Chuva', Object.entries(CHUVA).sort((a, b) => a[0] - b[0]), cfg.chuvas) : '') + '</div>' + (m ? '<div class="ecard" style="margin-top:9px"><canvas id="mundo-mini" width="480" height="315" style="width:100%;max-width:480px;border-radius:8px;background:#2a78b0" role="img" aria-label="Miniatura do mapa"></canvas><small id="mundo-diz">Desenhando o mapa…</small></div>' : '');
  }
  function resumo(M, L) {
    const G = M.G, c = {}; let t = 0; for (let i = 0; i < G.N; i++) if (G.e[i] > 0 && !G.lago[i]) { t++; const b = Mundo.NOMES[G.bio[i]], k = Mundo.DEPOIS[b] || b; c[k] = (c[k] || 0) + 1 }
    const B = Object.entries(c).filter(([, n]) => n > .02 * t).sort((a, b) => b[1] - a[1]).map(([b]) => Mundo.nome(b)), f = Mundo.FORMAS[M.plano.forma], A = M.aviso(L), r = M.rios.filter(r => r.pts.at(-1).r >= 12).length, l = M.lakes.length;
    return f[0].toUpperCase() + f.slice(1) + ', clima ' + (M.plano.clima === 'gradiente' ? 'frio de um lado e quente do outro' : Mundo.CLIMAS[M.plano.clima]) + '. Tem ' + (B.length > 1 ? B.slice(0, -1).join(', ') + ' e ' + B.at(-1) : B[0] || 'pouca vida') + '. ' + (r ? r + (r > 1 ? ' rios grandes' : ' rio grande') : 'Nenhum rio grande') + (l ? ' e ' + l + (l > 1 ? ' lagos' : ' lago') : '') + '. Os pontos vermelhos são onde o povo começa.' + (A.length ? ' Mundo difícil: ' + A.join(', ') + '.' : '');
  }
  function desenha(el, cfg) {
    const cv = el.querySelector('#mundo-mini'), diz = el.querySelector('#mundo-diz'); if (!cv || !novo(cfg)) return; const K = Math.max(1, Math.min(4, cfg.mapSize ?? 2.4)), w = Math.round(1600 * K), h = Math.round(1050 * K), M = Mundo.gera(cfg, w, h), L = M.pontosDePartida(Math.max(1, cfg.funds)), g = cv.getContext('2d'), I = g.createImageData(480, 315), z = w / 480, zy = h / 315;
    for (let y = 0; y < 315; y++) for (let x = 0; x < 480; x++) { const X = x * z + z / 2, Y = y * zy + zy / 2, sb = M.seaBank(X, Y); let c, k = 1; if (sb < 0) { c = COR.mar; k = Math.max(.6, 1 + sb / 600) } else if (M.lakeBank(X, Y) < 0) c = COR.lago; else if (M.rbank(X, Y) < 1) c = COR.rio; else { const T = MundoPinta.CHAO[M.bioma(X, Y)][0]; c = [1, 3, 5].map(i => parseInt(T.slice(i, i + 2), 16)); k = Math.max(.62, Math.min(1.2, 1 + .11 * (2 * M.deg(X, Y) - M.deg(X - 16, Y) - M.deg(X, Y - 16)))) } const i = (y * 480 + x) * 4; I.data[i] = c[0] * k; I.data[i + 1] = c[1] * k; I.data[i + 2] = c[2] * k; I.data[i + 3] = 255 }
    g.putImageData(I, 0, 0); for (const p of L) { g.fillStyle = '#2a1512'; g.beginPath(); g.arc(p.x / z, p.y / zy, 5, 0, 6.3); g.fill(); g.fillStyle = '#ff6a4d'; g.beginPath(); g.arc(p.x / z, p.y / zy, 3.5, 0, 6.3); g.fill() } diz.textContent = resumo(M, L); ultima = chave(cfg);
  }
  // Chamado a cada desenho da aba. 'refaz' redesenha a aba inteira (ao trocar o tipo de mapa).
  function liga(el, cfg, refaz) {
    const marca = () => { clearTimeout(relogio); const d = el.querySelector('#mundo-diz'); if (d) d.textContent = 'Desenhando o mapa…'; relogio = setTimeout(() => { try { desenha(el, cfg) } catch (e) { console.error(e); if (d) d.textContent = 'Não consegui desenhar este mapa.' } }, 220) };
    for (const s of el.querySelectorAll('[data-mundo]')) s.onchange = e => { e.stopPropagation(); const k = s.dataset.mundo; if (k === 'mundo') { cfg.mundo = +s.value; refaz(); return } if (k === 'pronto') { if (s.value) aplica(cfg, s.value); else for (const c of CHAVES) delete cfg[c]; refaz(); return } if (s.value === '') delete cfg[k]; else cfg[k] = k === 'relevo' || k === 'chuvas' || k === 'dureza' || k === 'vulcao' ? +s.value : s.value; marca() };
    if (!novo(cfg)) return; const semente = el.querySelector('#eseed'); if (semente) { semente.addEventListener('change', () => setTimeout(marca, 0)) } el.querySelector('[data-do="seed"]')?.addEventListener('click', () => setTimeout(marca, 0)); for (const k of ['mapSize', 'funds']) el.querySelector('[data-key="' + k + '"]')?.addEventListener('change', () => setTimeout(marca, 0)); marca();
  }
  return { html, liga, desenha, resumo, novo, PRONTOS, aplica };
})();
