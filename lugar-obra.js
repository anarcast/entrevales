/* lugar-obra.js — Escolher onde pôr a obra (CO-18, #783, começo; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §38.2 e §38.3).
   A casa de tabuletas nascia sempre encostada à casa de quem a propôs, e a ferraria perto do minério mais próximo, com um sorteio. Ninguém escolhia.
     OPÇÕES       ao lado de casa; junto do fundo; no meio de quem conhece; perto do material que já viu ou de que ouviu falar; junto de um lugar de que tem notícia.
     PESAR        tudo em minutos de caminhada, para a própria pessoa e, conforme a solidariedade, para quem ela conhece e deve usar: ir até lá, e trazer o material.
                  Quem já passa pelo fundo não gasta outra viagem para uma obra encostada nele.
     CADA UM ESQUECE ALGO. Conforme quem é, a pessoa olha ou não olha: quem vai usar, de onde vem o material, a beira úmida, o incômodo aos vizinhos, de quem é a
                  terra, o que já existe para encostar. O que ela não olhou fica escrito na obra (w.porque) e aparece na janela.
     QUEM DECIDE  se um planejador cuida do fundo, ele, com o que ele sabe; se há gente do fundo por perto, cada um escolhe e vence a mais votada; se não, quem probota.
   Assim regimes diferentes tendem a errar de jeitos diferentes, sem que isso esteja escrito. Não muda quanto vale fazer a obra, nem cria ato ou bônus.
   PRONTA ANTES DE HAVER QUEM SAIBA: ao terminar, conta-se quem por perto sabe usá-la.
   Vale para ferraria e casa de tabuletas; as outras seguem o lugar comum (Works.place). Sem s.rng. cfg.lugarObra=0 desliga. Medidas: s.tot.onde_*. */
var LugarObra = (() => {
  'use strict';
  const { min, max, hypot, round, ceil } = Math, FPM = 120, PASSO = 170, VISITAS = 3, LONGE = 400, dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.lugarObra !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['onde_' + k] = (t['onde_' + k] || 0) + n }, soli = a => a.solidarity ?? .5;
  const OLHA = {
    gente: { diz: 'quem vai usar', ve: a => soli(a) >= .35 }, material: { diz: 'de onde vem o material', ve: a => (a.strategy?.discipline ?? .5) >= .45 }, agua: { diz: 'a beira úmida', ve: a => (a.boldness ?? .5) < .6 },
    vizinhos: { diz: 'o incômodo aos vizinhos', ve: a => soli(a) >= .5 }, terra: { diz: 'de quem é a terra', ve: a => (a.moralVec?.honor ?? a.cul?.[4] ?? .5) >= .5 }, encosto: { diz: 'o que já existe por perto', ve: a => (a.curiosity ?? .5) >= .45 }
  };
  const olha = p => new Set(Object.keys(OLHA).filter(k => OLHA[k].ve(p)));
  const fundo = (s, a) => { const f = a.fund != null ? s.world.funds[a.fund] : null; return f?.built ? f : null };
  const casas = s => { const L = new Map(); for (const b of s.agents) if (!b.dead && b.cave && !b.cave.abandoned) (L.get(b.cave) ?? L.set(b.cave, []).get(b.cave)).push(b); return L };
  // Quem a pessoa conhece e deve usar a obra: do mesmo fundo ou grupo, ou com quem tem pacto, morando perto.
  function conhece(s, p) { return s.agents.filter(b => b !== p && !b.dead && b.adult && b.cave && b.cave !== p.cave && dist(b.cave, p.cave) < 500 && (p.rep?.has(b.id) || p.ties?.has(b.id)) && (p.fund != null && b.fund === p.fund || p.group >= 0 && b.group === p.group || (p.ties?.get(b.id) || 0) > 1)) }

  // ---------- Opções ----------
  const vale = (s, x, y) => { const W = s.world; return x > 30 && y > 30 && x < W.w - 30 && y < W.h - 30 && W.bank(x, y) >= 25 && (!W.dry || W.dry(x, y)) };
  function ajeita(s, p, casa) { // o chão firme mais perto do ponto, sem cair em cima de casa, fundo ou obra
    const livre = q => vale(s, q.x, q.y) && dist(q, casa) <= LONGE && !s.works.some(w => !w.dead && dist(w, q) < 40) && !s.world.funds.some(f => f.built && dist(f, q) < 40) && !(s.arch?.houses || []).some(h => !h.dead && dist(h, q) < 40) && ![...s.world.caves, ...(s.world.camps || [])].some(c => dist(c, q) < 32);
    for (const r of [0, 45, 80]) for (let k = 0; k < (r ? 8 : 1); k++) { const q = { x: round(p.x + r * Math.cos(k * .785)), y: round(p.y + r * Math.sin(k * .785) * .8) }; if (livre(q)) return q } return null;
  }
  function fonte(s, p, k, casa) { let b = null, bd = 700; for (const r of p.vistos?.values() || []) { const e = r.R[k]; if (e && dist(e, casa) < bd) { bd = dist(e, casa); b = e } } return b }
  function opcoes(s, a, P, tipo, padrao) {
    const L = [], casa = a.cave, bota = (nome, p, certo = false) => { const q = p && (certo ? { x: p.x, y: p.y } : ajeita(s, p, casa)); if (q && !L.some(o => dist(o, q) < 40)) L.push({ nome, ...q }) }; bota('casa', padrao, true);
    for (const p of P) {
      const f = fundo(s, p); if (f) bota('fundo', { x: f.x + 62, y: f.y + 22 }); const Q = conhece(s, p); if (Q.length > 1) bota('meio', { x: Q.reduce((v, b) => v + b.cave.x, p.cave.x) / (Q.length + 1), y: Q.reduce((v, b) => v + b.cave.y, p.cave.y) / (Q.length + 1) });
      const k = Object.entries(Works.DESIGNS[tipo].cost).sort((x, y) => y[1] - x[1])[0]?.[0], e = k && fonte(s, p, k, casa); if (e) { const d = max(1, dist(e, casa)), t = min(1, 50 / d); bota('material', { x: e.x + (casa.x - e.x) * t, y: e.y + (casa.y - e.y) * t, k }) }
      let n = 0; for (const m of p.lugares?.values?.() || []) { const l = m.x != null ? m : m.o; if (l?.x != null && dist(l, casa) < LONGE && n++ < 2) bota('lugar', { x: l.x + 50, y: l.y + 20 }) }
    }
    return L;
  }

  // ---------- Pesar: minutos que o lugar custa, aos olhos de 'p' ----------
  function custo(s, p, tipo, o, V = olha(p), C = casas(s)) {
    const f = V.has('encosto') ? fundo(s, p) : null, ida = b => { const d = dist(b.cave, o); return 2 * (f && b.fund === f.id ? min(d, dist(f, o)) : d) / PASSO }; let gente = VISITAS * ida(p), material = 0, veto = 0;
    if (V.has('gente')) for (const b of conhece(s, p)) gente += VISITAS * soli(p) * ida(b);
    if (V.has('material')) for (const [k, n] of Object.entries(Works.DESIGNS[tipo].cost)) { const e = fonte(s, p, k, p.cave); if (e) material += ceil(n / 3) * 2 * dist(e, o) / PASSO }
    if (V.has('agua') && s.world.bank(o.x, o.y) < 50) veto++; if (tipo === 'ferrariaColetiva' && V.has('vizinhos')) for (const [c, B] of C) if (c !== p.cave && dist(c, o) < 90 && B.length) { veto++; break }
    if (V.has('terra')) { const c = s.world.cellAt(o.x, o.y), d = c?.claims?.size ? s.all[[...c.claims.keys()][0]] : null; if (d && !d.dead && d !== p && !(p.group >= 0 && d.group === p.group)) veto++ }
    return { gente, material, veto, total: gente + material + 1e3 * veto };
  }
  function quemDecide(s, a) {
    const f = fundo(s, a), C = f && typeof Conselhos !== 'undefined' ? Conselhos.of(s, f) : null, pl = C?.planner != null ? s.all[C.planner] : null;
    if (pl && !pl.dead && pl.cave && Object.values(Potes.regimes(s, C)).includes('plano')) return { modo: pl === a ? 'planeja' : 'ordem', P: [pl] };
    const J = s.agents.filter(b => b !== a && !b.dead && b.adult && b.cave && !b.dentro && b.task?.kind !== 'sleep' && dist(a, b) < 170 && (f && b.fund === f.id || a.group >= 0 && b.group === a.group) && Lang.intel(a, b) >= .35).slice(0, 6); return J.length ? { modo: 'acordo', P: [a, ...J] } : { modo: 'sozinho', P: [a] };
  }
  // O lugar da obra que 'a' vai propor. 'padrao' é o de antes.
  function escolhe(s, a, tipo, padrao) {
    if (!on(s) || !a.cave) return padrao; const { modo, P } = quemDecide(s, a), L = opcoes(s, a, P, tipo, padrao); if (!L.length) return padrao; const C = casas(s), votos = new Map(), pref = p => { const V = olha(p); let b = null, bc = null; for (const o of L) { const c = custo(s, p, tipo, o, V, C); if (!bc || c.total < bc.total - 1e-9) { b = o; bc = c } } return [b, bc, V] };
    let [b, bc, V] = pref(P[0]); if (P.length > 1) { for (const p of P) { const [x] = pref(p); votos.set(x, (votos.get(x) || 0) + 1) } for (const [x, n] of votos) if (n > (votos.get(b) || 0)) b = x; bc = custo(s, P[0], tipo, b, V, C); V = new Set(P.flatMap(p => [...olha(p)])) }
    const base = custo(s, P[0], tipo, L[0], olha(P[0]), C); return { ...padrao, x: b.x, y: b.y, onde: { nome: b.nome, modo, quem: P[0].id, de: P.length, sim: votos.get(b) || 1, opcoes: L.length, poupa: round(10 * (base.total - 1e3 * base.veto - bc.total + 1e3 * bc.veto)) / 10, fugiu: base.veto > bc.veto, esqueceu: Object.keys(OLHA).filter(k => !V.has(k)) } };
  }
  function marca(s, a, w, at) {
    const o = on(s) && at?.onde; if (!o) return; w.porque = o; tally(s, 'obras'); tally(s, o.nome); tally(s, 'modo_' + o.modo); const c = s.world.cellAt(w.x, w.y), d = c?.claims?.size ? s.all[[...c.claims.keys()][0]] : null; if (d && !d.dead && d !== a && !(a.group >= 0 && d.group === a.group)) tally(s, 'terraAlheia');
  }

  // ---------- Ficou pronta: alguém sabe usar? ----------
  function sabem(s, w) { return s.agents.filter(b => !b.dead && b.adult && b.cave && dist(b.cave, w) < 420 && (w.type === 'ferrariaColetiva' ? [...(b.tech || [])].some(id => s.tech?.byId.get(id)?.op === 'fundir') : b.writing_system)).length }
  function minute(s) { if (on(s)) for (const w of s.works || []) if (w.done && !w.dead && w.porque && w.porque.sabem == null) { w.porque.sabem = sabem(s, w); tally(s, w.porque.sabem ? 'comQuemSaiba' : 'semQuemSaiba') } }

  // ---------- Mostrar ----------
  const ONDE = { casa: 'ao lado da casa de quem propôs', fundo: 'junto do fundo, por onde já se passa', meio: 'no meio das casas de quem vai usar', material: 'perto do material', lugar: 'junto de um lugar conhecido' }, e = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L.at(-1);
  function texto(s, w) {
    const o = on(s) && w.porque; if (!o) return ''; const q = s.all[o.quem]?.name || 'alguém', m = { ordem: q + ', que planeja, mandou', planeja: q + ' planeja e escolheu', acordo: o.sim + ' de ' + o.de + ' presentes escolheram', sozinho: q + ' escolheu' }[o.modo];
    return m + ': fica ' + ONDE[o.nome] + (o.nome !== 'casa' && o.poupa > .5 ? ', e poupa uns ' + round(o.poupa) + ' min de caminhada' : '') + (o.fugiu ? ', e foge de um lugar ruim' : '') + '.' + (o.esqueceu.length ? ' Ninguém olhou ' + e(o.esqueceu.map(k => OLHA[k].diz)) + '.' : '') + (o.sabem === 0 ? ' Ficou pronta antes de haver por perto quem saiba usar.' : '');
  }
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('onde_')).map(([k, v]) => [k.slice(5), v]));
  return { on, OLHA, olha, opcoes, custo, escolhe, quemDecide, marca, sabem, minute, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'LugarObra', ordem: 233, mod: LugarObra });
