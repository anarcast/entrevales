/* mostra-lugar.js — Mostrar o que há dentro de um lugar (CO-19, #784; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §42 e §43).
   Clicar num prédio, abrigo, poço, templo ou oficina responde quatro perguntas: para que serve, o que falta, quem manda, por que rende ou não. Depois vêm os
   cômodos, por andar, com o que guardam, o que há montado e quem está ali. No mapa: símbolo do fim, janela acesa à noite com gente dentro e fumaça de fogo em uso.
   Só lê o que outros módulos já guardam (lugares.js, estantes.js, lugar-fim.js, moinhotempo.js); não muda a partida. O que o jogo não mede, a janela diz que não mede.
   cfg.mostraLugar=0 volta à ficha antiga e tira os desenhos. */
var MostraLugar = (() => {
  'use strict';
  const { min, hypot, round } = Math, FPM = 120, PREDIO = new Set(['cave', 'work', 'smithy', 'tablets', 'temple', 'well', 'hearth', 'device', 'ditch']);
  const on = s => s.cfg.mostraLugar !== 0 && typeof Lugares !== 'undefined' && Lugares.on(s), pct = x => round(100 * x) + '%', num = x => (round(x * 10) / 10).toString().replace('.', ',');
  const nome = (s, id) => s.all?.[id]?.name || 'alguém', e = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L.at(-1), lista = (L, n = 4) => L.length > n ? L.slice(0, n).join(', ') + ' e mais ' + (L.length - n) : e(L);
  const bem = (s, k) => (s.econ.GOODS[k]?.name || k).toLowerCase(), FAZ = { treat: 'tratando', craft: 'fabricando', process: 'preparando material', forge: 'forjando', smelt: 'fundindo', cook: 'cozinhando', sleep: 'dormindo', store: 'guardando', deliver: 'entregando', contribute: 'trabalhando na obra', construct: 'construindo', guard: 'vigiando', rest: 'descansando', morador: 'mora aqui', presente: 'lá dentro', guarda: 'guarda', oficiante: 'preside', encarregado: 'encarregado', procuracura: 'à espera de cura' };
  function serve(s, o, F) { const x = typeof LugarFim !== 'undefined' ? LugarFim.texto(s, o) : ''; if (x && !x.startsWith('Ninguém')) return x; const fn = [...new Set(F.comodos.flatMap(r => r.funcoes.map(p => p[0])))]; return (x || '') + (fn.length ? ' Pelo que há montado, dá para ' + lista(fn) + '.' : '') || 'Nada montado ainda.' }
  function falta(s, o, F) {
    const L = []; if (!F.ativo) { const w = o.kind === 'work' ? o : null, C = w && Works.DESIGNS[w.type]?.cost; if (C) for (const k in C) { const q = C[k] * ((w.level || 0) + 1) - (w.paid?.[k] || 0); if (q > .05) L.push(num(q) + ' de ' + bem(s, k)) } return L.length ? 'Para terminar: ' + e(L) + ', e gente para erguer.' : 'Terminar a obra: falta trabalho.' }
    for (const r of F.comodos) for (const k in r.alvo || {}) { const v = r.alvo[k], n = typeof v === 'object' ? v.n ?? v.q ?? v.quanto : v, t = r.estante?.[k] || 0; if (n - t > .05) L.push(num(n - t) + ' de ' + bem(s, k)) }
    if (o.kind === 'smithy' && (o.integrity ?? 1) < .5) L.push('conserto (está em ' + pct(o.integrity) + ')'); if (o.kind === 'device' && (o.cond ?? 1) < .5) L.push('conserto (está em ' + pct(Math.max(0, o.cond)) + ')'); if (o.kind === 'well' && o.q0 && o.q / o.q0 < .6) L.push('limpeza (dá ' + pct(o.q / o.q0) + ' da água)'); if (o.type === 'torre' && !((o.lenha || 0) > .02)) L.push('lenha no braseiro');
    const x = typeof LugarFim !== 'undefined' ? LugarFim.ler(s, o) : null; if (x && !x.usam) L.push('gente: ninguém o usou para isso nos últimos 12 minutos'); return L.length ? 'Falta ' + e(L) + '.' : F.comodos.some(r => Object.keys(r.alvo || {}).length) ? 'Nada do que pediram para guardar aqui.' : 'Ninguém disse quanto se quer ter aqui.';
  }
  function manda(s, o, F) {
    const d = F.dono, P = d?.tipo === 'pessoa' ? nome(s, d.id) : d ? 'o grupo ' + (s.groups?.find?.(g => g.id === d.id)?.name || d.id) : null, L = [P ? 'Dono: ' + P : 'Não tem dono reconhecido']; if (F.encarregado != null && F.encarregado !== d?.id) L.push('cuida: ' + nome(s, F.encarregado)); const M = typeof Mutirao !== 'undefined' ? Mutirao.texto(s, o) : ''; if (M) L.push(M[0].toLowerCase() + M.slice(1, -1));
    const abre = [...new Set(F.comodos.filter(r => r.ficha).map(r => r.ficha.publico ? 'qualquer um pega da estante' : r.ficha.grupo != null ? 'só o grupo pega da estante' : 'a estante é de ' + nome(s, r.ficha.dono)))]; return L.concat(abre).join('; ') + (o.kind === 'smithy' ? '; ' + (o.open ? 'gente de fora entra pagando uma parte' : 'fechada a quem é de fora') : '') + '.';
  }
  function rende(s, o, F) {
    if (!F.ativo) return 'Ainda não: está em obra.'; const L = []; const m = o.type === 'moinho' && typeof MoinhoTempo !== 'undefined' ? MoinhoTempo.describe(s, o) : null; if (m) L.push('o moinho está ' + String(m.estado).toLowerCase() + ', com ' + pct(m.agua) + ' da água e a pedra em ' + pct(m.corte));
    if (o.kind === 'smithy') L.push('já fundiu ' + num(o.smelted || 0) + ' de metal' + (o.integrity < 1 ? '; gasta, rende ' + pct(.85 + .3 * o.integrity) + ' do normal' : ''));
    const p = { x: F.x, y: F.y }, c = Lugares.conta?.(s, p); if (c && c.fator < 1) L.push('tratar doente aqui leva ' + pct(1 - c.fator) + ' menos tempo' + (c.estante && c.funcoes.length ? ': ' + pct(c.deEstante) + ' por ter erva à mão e ' + pct(c.deFuncoes) + ' por ' + lista(c.funcoes.slice(0, 3)) : c.estante ? ', por ter erva à mão' : ', por ' + lista(c.funcoes.slice(0, 3))));
    const usos = new Set(F.comodos.flatMap(r => r.usuarios.map(u => u.id))).size; if (!L.length) L.push('não há ganho medido: por ora o jogo só mede ganho de lugar para tratar, moer e fundir'); return L.join('; ').replace(/^./, x => x.toUpperCase()) + '. ' + (usos ? usos === 1 ? 'Uma pessoa ligada a ele.' : usos + ' pessoas ligadas a ele.' : 'Ninguém o usa agora.');
  }
  function comodos(s, F) {
    return F.comodos.slice().sort((a, b) => b.andar - a.andar).map(r => {
      const T = Object.entries(r.estante || {}).filter(([, n]) => n > .05).sort((x, y) => y[1] - x[1]).map(([k, n]) => num(n) + ' de ' + bem(s, k)), U = r.usuarios.map(u => u.nome + (u.funcoes.map(f => FAZ[f]).filter(Boolean).length ? ' (' + u.funcoes.map(f => FAZ[f]).filter(Boolean).slice(0, 2).join(', ') + ')' : ''));
      const espera = r.usuarios.filter(u => u.funcoes.includes('procuracura')).length;
      return { nome: r.nome, andar: r.andar, monta: r.funcoes.map(p => p[0]), guarda: T, gente: U, espera };
    });
  }
  function ler(s, o) { const F = PREDIO.has(o?.kind) ? Lugares.ficha(s, o) : null; return F && { serve: serve(s, o, F), falta: falta(s, o, F), manda: manda(s, o, F), rende: rende(s, o, F), comodos: comodos(s, F) } }
  const andar = n => n === 0 ? 'térreo' : n > 0 ? n + 'º andar' : -n + 'º nível abaixo';
  function painel(s, o, esc) {
    const x = on(s) ? ler(s, o) : null; if (!x) return ''; const p = (k, t) => '<p class="subtle"><b>' + esc(k) + ':</b> ' + esc(t) + '</p>';
    const ap = typeof Aparelhos !== 'undefined' ? Aparelhos.texto(s, o) : [];
    return p('Para que serve', x.serve) + p('O que falta', x.falta) + p('Quem manda', x.manda) + p('Por que rende ou não', x.rende) + '<div class="infoLine"><span>Por dentro</span></div>' + (ap.length ? p('Aparelhos', lista(ap, 6) + '.') : '') +
      x.comodos.map(r => p(r.nome + (x.comodos.length > 1 ? ' (' + andar(r.andar) + ')' : ''), 'Montado: ' + (r.monta.length ? lista(r.monta) : 'nada') + '. Guardado: ' + (r.guarda.length ? lista(r.guarda, 5) : 'nada') + '. Gente: ' + (r.gente.length ? lista(r.gente, 5) : 'ninguém') + '.' + (r.espera ? ' À espera: ' + r.espera + '.' : ''))).join('') + '<hr>';
  }
  // ---------- no mapa ----------
  const COR = { tratar: '#d9534f', cozinhar: '#e8933a', fabricar: '#9aa7b8', trocar: '#e2c14d', celebrar: '#b07cd8', ensinar: '#5aa9e6', guardar: '#8fbf5f', amparar: '#f0a3b5' };
  function simbolo(c, ato, x, y) {
    const R = (a, b, w, h) => c.fillRect(x + a, y + b, w, h); c.fillStyle = '#2a1f16'; R(-6, -6, 12, 12); c.fillStyle = '#e9dcc0'; R(-5, -5, 10, 10); c.fillStyle = COR[ato] || '#888';
    if (ato === 'tratar') { R(-1, -4, 2, 8); R(-4, -1, 8, 2) } else if (ato === 'cozinhar') { R(-4, -1, 8, 4); R(-2, -4, 1, 2); R(1, -4, 1, 2) } else if (ato === 'fabricar') { R(-1, -2, 2, 6); R(-4, -4, 8, 3) } else if (ato === 'trocar') { R(-4, -3, 6, 2); R(-2, 1, 6, 2) } else if (ato === 'celebrar') { R(-3, -4, 2, 6); R(1, -4, 2, 6); R(-3, -4, 6, 1) } else if (ato === 'ensinar') { R(-4, -3, 3, 6); R(1, -3, 3, 6) } else if (ato === 'guardar') { R(-3, -3, 6, 6) } else { R(-3, -3, 2, 2); R(1, -3, 2, 2); R(-4, -1, 8, 2); R(-2, 1, 4, 2) }
  }
  function desenha(c, s, ve, agora = 0) {
    if (!on(s)) return; const noite = typeof Life !== 'undefined' && Life.isNight(s), F = s.lugarFins;
    if (F) for (const L of F.values()) if (L.fim && !L.o.dead) { const x = L.o.x ?? L.o.a?.x, y = L.o.y ?? L.o.a?.y; if (ve(x, y, 40)) { simbolo(c, L.fim.ato, round(x) + 20, round(y) - 30); if (L.segundo) { c.save(); c.globalAlpha = .7; simbolo(c, L.segundo.ato, round(x) + 33, round(y) - 30); c.restore() } } }
    const gente = noite ? s.agents.filter(a => !a.dead && ve(a.x, a.y, 20)) : [];
    const casa = (o, usa) => { if (noite && gente.some(a => a.task?.kind !== 'sleep' && hypot(a.x - o.x, a.y - o.y) < 45)) { c.save(); c.globalAlpha = .85; c.fillStyle = '#ffd27a'; c.fillRect(o.x - 3, o.y - 9, 4, 4); c.globalAlpha = .16; c.beginPath(); c.arc(o.x, o.y - 7, 14, 0, 6.2832); c.fill(); c.restore() }
      if (usa) { c.save(); c.fillStyle = '#d8d5cf'; for (let i = 0; i < 3; i++) { const f = (agora / 1600 + i / 3) % 1; c.globalAlpha = .4 * (1 - f); c.beginPath(); c.arc(o.x + 7 + 3 * Math.sin(6 * f + i), o.y - 24 - 18 * f, 2 + 3 * f, 0, 6.2832); c.fill() } c.restore() } };
    for (const w of s.works || []) if (w.done && !w.dead && Works.DESIGNS[w.type]?.parts.some(p => p[0] === 'abrigar') && ve(w.x, w.y, 40)) casa(w, false);
    const fogo = new Set(); for (const a of s.agents) if (!a.dead && ['smelt', 'forge'].includes(a.task?.kind)) fogo.add(a.task.site); for (const m of s.fer?.list || []) if (m.built && !m.dead && ve(m.x, m.y, 40)) casa(m, fogo.has(m)); for (const h of s.arch?.houses || []) if (!h.dead && ve(h.x, h.y, 40)) casa(h, false);
  }
  return { on, ler, painel, desenha, serve, falta, manda, rende };
})();
