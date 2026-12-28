/* aparencia.js — Quem é quem na figura (SPEC_ANIMACOES_E_APARENCIA §5.3, AN-5, Issue #668).
   SÓ OLHA: o papel é lido do estado atual (líder do grupo, governante, guarda, comandante, combatente, conselheiro, oficiante, escriba, vigia, cativo)
   e nada é escrito nas pessoas, nos grupos nem na simulação; não usa s.rng. O índice é refeito a cada quadro da simulação, então o sinal some
   no mesmo quadro em que a pessoa perde o papel. Cor e emblema vêm da bandeira do grupo, se ela já existe; sem bandeira, da cor do grupo no mapa
   (Claims.banner não é chamado: ele criaria a bandeira).
   No máximo dois sinais por pessoa, os dos papéis mais altos e em lugares diferentes do corpo. O sinal vai por cima da roupa que ela fez, sem trocá-la.
   Quem ganha ou perde um papel de mando tem um instante de tela (1,2 s): o emblema sobe ou cai. */
var Aparencia = (() => {
  'use strict';
  // Do mais alto ao mais baixo. onde: parte do corpo; mando: a troca de papel aparece.
  const PAPEIS = {
    governante: { onde: 'corpo', nome: 'governa', mando: true }, comandante: { onde: 'costas', nome: 'comanda o exército', mando: true },
    lider: { onde: 'cabeca', nome: 'lidera', mando: true }, oficiante: { onde: 'corpo', nome: 'oficia no templo', mando: true },
    conselheiro: { onde: 'peito', nome: 'conselho', mando: true }, guarda: { onde: 'peito', nome: 'guarda do Estado' }, escriba: { onde: 'braco', nome: 'guarda as tabuletas' },
    combatente: { onde: 'braco', nome: 'no exército' }, vigia: { onde: 'costas', nome: 'de vigia' }, cativo: { onde: 'corpo', nome: 'em cativeiro' }
  };
  const ORDEM = Object.keys(PAPEIS);
  let cache = { s: null, f: -1, m: new Map() };
  const vistos = new WeakMap(), trocas = new Map();
  function indice(s) {
    if (cache.s === s && cache.f === s.frame) return cache.m;
    const m = new Map(), poe = (id, papel, de) => { if (id == null) return; let l = m.get(id); if (!l) m.set(id, l = {}); l[papel] ??= de };
    for (const st of s.states || []) if (!st.over && !st.dead) { poe(st.ruler, 'governante', st.name); for (const id of st.enforcers || []) poe(id, 'guarda', st.name) }
    for (const x of s.armies?.list || []) if (!x.over) { poe(x.cmd, 'comandante'); for (const id of x.men || []) poe(id, 'combatente') }
    for (const g of s.groups || []) {
      if (g.members?.length > 1) poe(g.leader, 'lider', g.name);
      for (const d in g.gov || {}) if (g.gov[d]?.mode === 'conselho') for (const id of g.gov[d].holders || []) poe(id, 'conselheiro', g.name);
    }
    for (const t of s.temples || []) if (!t.dead) poe(t.officiant, 'oficiante');
    for (const h of s.arch?.houses || []) if (!h.dead) poe(h.keeper, 'escriba');
    cache = { s, f: s.frame, m }; return m;
  }
  const NADA = [];
  function papeis(s, a) {
    const i = indice(s).get(a.id);
    if (!i && !a.guarding && !a.service) return NADA;
    const l = { ...i };
    if (a.guarding && a.task?.kind === 'guard' && a.task.phase === 'work') l.vigia = '';
    if (a.service?.kind === 'cativeiro') l.cativo = '';
    return ORDEM.filter(k => k in l).map(k => ({ papel: k, de: l[k] }));
  }
  function sinais(lista) {
    const out = [], usado = new Set();
    for (const { papel } of lista) { const o = PAPEIS[papel].onde; if (out.length < 2 && !usado.has(o)) { usado.add(o); out.push(papel) } }
    return out;
  }
  const texto = (s, a) => papeis(s, a).map(({ papel, de }) => PAPEIS[papel].nome + (de ? (papel === 'conselheiro' || papel === 'guarda' ? ' de ' : ' ') + de : '')).join(' · ');
  function cores(s, a, cor) {
    const g = a.group >= 0 ? s.groups?.find(x => x.id === a.group) : null, b = g?.banner;
    return { c1: b?.c1 || cor(a.group) || '#cfc6ad', c2: b?.c2 || '#fff7df', emblem: b?.emblem };
  }
  const INK = '#35283b';
  // (0,0) = pés; o corpo vai de -10 a -2 e a cabeça de -21 a -10.
  // FUNDO: o que vai atrás do corpo (manto, estandarte, escudo); DESENHO: por cima dele.
  const FUNDO = {
    governante(R, c) { R(-9, -11, 19, 12, INK); R(-8, -10, 17, 9, c.c1); R(-8, -2, 17, 2, c.c2) },
    comandante(R, c, d) { R(-d * 8, -33, 1, 30, '#7a4a2c'); const x = d > 0 ? -17 : 9; R(x, -33, 9, 8, INK); R(x + 1, -32, 7, 6, c.c1); R(x + 3, -31, 3, 4, c.c2) },
    vigia(R, c, d) { const x = -d * 8 - 3; R(x, -13, 7, 10, INK); R(x + 1, -12, 5, 8, '#a9743f'); R(x + 2, -10, 3, 4, c.c2) }
  };
  const DESENHO = {
    governante(R, c, d) { R(-6, -10, 13, 2, c.c1); R(-6, -9, 13, 1, c.c2); const x = -d * 9; R(x - 1, -18, 3, 18, INK); R(x, -17, 1, 16, '#c8955c'); R(x - 1, -20, 3, 3, '#ffd35a') },
    comandante(R) { R(-1, -26, 3, 5, INK); R(0, -26, 1, 5, '#e2543f'); R(1, -25, 1, 3, '#ffaca1') },
    lider(R, c, d) { R(-6, -19, 13, 3, INK); R(-6, -18, 13, 1, c.c1); R(-6, -19, 13, 1, c.c1); R(d * 1 - 1, -20, 3, 3, c.c2); R(-d * 7 - (d > 0 ? 1 : 0), -18, 2, 5, c.c1) },
    oficiante(R, c) { R(-5, -8, 11, 8, '#b9ae94'); R(-4, -8, 9, 7, '#f6efdc'); R(-1, -8, 3, 7, c.c1); R(-1, -22, 3, 2, '#ffd35a') },
    conselheiro(R, c) { for (const [x, y] of [[-3, -9], [-2, -7], [-1, -6], [0, -5], [1, -6], [2, -7], [3, -9]]) R(x, y, 1, 2, '#ffd35a'); R(0, -4, 1, 2, c.c1) },
    guarda(R, c, d) { R(-4, -9, 9, 7, INK); R(-3, -8, 7, 5, c.c1); R(-1, -7, 3, 3, c.c2); R(d * 7, -13, 2, 9, INK); R(d * 7, -13, 1, 8, '#8a5a3c'); R(d * 7, -14, 2, 4, '#8a5a3c') },
    escriba(R, c, d) { R(-d * 6 - 2, -9, 5, 7, INK); R(-d * 6 - 1, -8, 3, 5, '#d9a066'); R(-d * 6 - 1, -7, 3, 1, '#8f563b'); R(-d * 6 - 1, -5, 3, 1, '#8f563b') },
    combatente(R, c, d) { R(-d * 5 - 1, -8, 3, 3, INK); R(-d * 5 - 1, -7, 3, 2, c.c1) },
    cativo(R) { R(-4, -8, 9, 7, '#8d8068'); R(-3, -8, 7, 5, '#a89b80'); R(-3, -5, 7, 1, '#6f6450') }
  };
  function pintar(ctx, lista, x, y, k, dir, c, camada = DESENHO, ky = k) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (k !== 1 || ky !== 1) ctx.scale(k, ky);
    const R = (px, py, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(px, py, w, h) };
    for (const p of lista.slice().reverse()) camada[p]?.(R, c, dir < 0 ? -1 : 1);
    ctx.restore();
  }
  // Troca de papel de mando: compara com o que a tela mostrou da última vez. A primeira vista não conta.
  function troca(s, a, lista, now) {
    const agora = lista.filter(p => PAPEIS[p.papel].mando).map(p => p.papel).join(), v = vistos.get(a);
    if (v === undefined) { vistos.set(a, agora); return }
    if (v === agora) return;
    vistos.set(a, agora); trocas.set(a.id, { t0: now, sobe: agora.length > v.length });
  }
  function desenharTroca(ctx, id, x, y, c, now, para) {
    const h = para || trocas.get(id); if (!h) return;
    const t = (now - h.t0) / 1200; if (t >= 1 || t < 0) { if (!para) trocas.delete(id); return }
    const Y = Math.round(y - 30 + (h.sobe ? -10 * t : 14 * t * t)), X = Math.round(x);
    ctx.globalAlpha = t < .6 ? 1 : (1 - t) / .4;
    ctx.fillStyle = INK; ctx.fillRect(X - 4, Y - 4, 9, 9); ctx.fillStyle = h.sobe ? c.c1 : '#8f8a9a'; ctx.fillRect(X - 3, Y - 3, 7, 7); ctx.fillStyle = h.sobe ? c.c2 : '#cfc6ad'; ctx.fillRect(X - 1, Y - 1, 3, 3);
    if (h.sobe) { ctx.fillStyle = '#ffd35a'; for (const [dx, dy] of [[-8, 2], [7, 2], [0, -8]]) ctx.fillRect(X + dx, Y + dy, 2, 2) }
    ctx.globalAlpha = 1;
  }
  function fundo(ctx, s, a, x, y, k, dir, cor, ky) { const l = papeis(s, a); if (l.length) pintar(ctx, sinais(l), x, y, k, dir, cores(s, a, cor), FUNDO, ky) }
  function desenhar(ctx, s, a, x, y, k, dir, now, cor, ky) {
    const lista = papeis(s, a), calmo = typeof Efeitos !== 'undefined' && !Efeitos.g.teto();
    troca(s, a, lista, now);
    if (!lista.length && !trocas.has(a.id)) return;
    const c = cores(s, a, cor);
    pintar(ctx, sinais(lista), x, y, k, dir, c, DESENHO, ky);
    if (calmo) trocas.delete(a.id); else desenharTroca(ctx, a.id, x, y, c, now);
  }
  // Cenas da galeria: os dez papéis e a troca de papel.
  function cenas() {
    const cel = (nome, lista, ini) => ({ id: 'papel' + ini, nome, dur: 2400, desenha(c, tm) {
      lista.forEach((p, i) => { const x = 16 + i * 27, dir = 1, cs = { c1: ['#d8473f', '#3b7dd8'][ini % 2], c2: '#f4efe2' }; pintar(c, [p], x, 80, 1, dir, cs, FUNDO); actor(c, x, 80, (i + ini * 5) % tones.length, 0, dir, false); pintar(c, [p], x, 80, 1, dir, cs) });
    } });
    return [cel('Governante, comandante, líder, oficiante, conselheiro', ORDEM.slice(0, 5), 0), cel('Guarda, escriba, combatente, vigia, cativo', ORDEM.slice(5), 1),
      { id: 'papelTroca', nome: 'Ganhar e perder o mando', dur: 2400, desenha(c, tm) {
        const cs = { c1: '#d8473f', c2: '#f4efe2' }, t = tm % 2400; actor(c, 45, 80, 3, 0, 1, false); actor(c, 95, 80, 4, 0, -1, false);
        if (t > 500) pintar(c, ['lider'], 45, 80, 1, 1, cs); else pintar(c, ['lider'], 95, 80, 1, -1, cs);
        desenharTroca(c, 0, 45, 80, cs, t, { t0: 500, sobe: true }); desenharTroca(c, 0, 95, 80, cs, t, { t0: 500, sobe: false });
      } }];
  }
  return { PAPEIS, papeis, sinais, texto, fundo, desenhar, pintar, cenas };
})();
