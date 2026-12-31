/* aparelhos.js — Aparelhos de lugar e palpite (CO-5, #770; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §28.3, §29).
   Um aparelho é coisa presa a um lugar, com uma função: esteira (deitar), bancada (apoiar), vara de medir, balcão (expor), prateleira (arrumar), divisória (separar),
   janela (clarear), bancos (reunir), chaminé (ventilar), além de tina, laço, lareira, calha e pilão. Gasta material ao montar, se desgasta, pode ser arrancado com perda.
   O QUE AJUDA DE VERDADE está só em AJUDA (lugares.js): que funções encurtam cada ato (tratar, fabricar, cozinhar). Fala de atos, não de prédios; por isso aparelho de
   outro fim ajuda na medida das funções que os dois atos dividem.
   A IDEIA nasce do passo lento: quem repete um ato num lugar guarda o tempo que gastou (a.lento). Quem manda no lugar e não trabalha ali só conta com o que lhe contam.
   O PALPITE: ninguém vê a tabela. Cada um supõe quanto cada função ajuda cada ato (sorteio próprio), monta a que promete mais, e pode errar.
   CORRIGIR: quem usa o lugar compara o tempo que esperava com o que gastou e acerta a crença; quem não usa só muda quando ouve de quem usou.
   VALOR: tempo que pouparia no horizonte da pessoa (Valor.projeto) menos material e montagem. Um minuto poupado vale o esforço dele mais o que ela costuma fazer nele.
   Material fora do ideal serve, com metade da qualidade. Cabem seis por lugar. Duas coisas com a mesma função não somam.
   Contas: o que se monta entra em acc.input; o que se recupera ao arrancar (metade do que resta) entra em acc.produced. cfg.aparelhosLugar=0 desliga. Medidas: s.tot.apa_*. */
var Aparelhos = (() => {
  'use strict';
  const { min, max, hypot, round } = Math, FPM = 120, MAX = 6, Q = 1.5, KINDS = new Set(['montarAp', 'arrancarAp']);
  const on = s => s.cfg.aparelhosLugar !== 0 && typeof Lugares !== 'undefined' && Lugares.on(s) && s.cfg.lugarPasso !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['apa_' + k] = (t['apa_' + k] || 0) + n }, rnd = s => (s.apSorte ??= World.random(s.cfg.seed + 'aparelhos'))();
  // Função → coisa que a dá e propriedade do material (as mesmas propriedades de Works.NEED).
  const COISA = { deitar: ['esteira', 'fibra'], apoiar: ['bancada', 'leve'], medir: ['vara de medir', 'massa'], expor: ['balcão', 'leve'], arrumar: ['prateleira', 'leve'], separar: ['divisória', 'leve'], clarear: ['janela', 'leve'], reunir: ['roda de bancos', 'leve'], ventilar: ['chaminé', 'moldavel'],
    conter: ['tina', 'moldavel'], prender: ['gancho', 'leve'], 'segurar fogo': ['lareira', 'massa'], 'conduzir água': ['calha', 'massa'], esmagar: ['pilão', 'massa'] }, FUNCOES = Object.keys(COISA);
  const ATO = { treat: 'tratar', craft: 'fabricar', cook: 'cozinhar' }, FAZ = { tratar: 'tratar doente', fabricar: 'fabricar', cozinhar: 'cozinhar' };
  const lista = s => s.aparelhos ??= [], chave = o => o.kind + ':' + (o.uid ?? o.id), em = (s, o) => (s.aparelhos || []).filter(x => x.o === o || x.o.em === o), lugarDe = p => ({ x: p.x ?? p.a?.x, y: p.y ?? p.a?.y });
  const forca = x => x.q * (1 - x.gasto), serveK = (s, k, f) => { const p = Technic.BASE?.[k] || {}, n = Works.NEED[COISA[f][1]]; for (const q in n) if (!((p[q] || 0) >= n[q])) return false; return true };
  // ---------- crença ----------
  function cre(s, a, ato, f) { const M = a.apCre ??= new Map(), k = ato + '|' + f; let v = M.get(k); if (v == null) M.set(k, v = +(.2 + .8 * rnd(s)).toFixed(3)); return v }
  const PASSO = .45 * .15; // o que uma função que ajuda tira do tempo do ato: a mesma conta de lugares.js
  // Fim de um ato num lugar: guarda o passo lento, gasta o que se usou e corrige o palpite sobre o que está montado ali.
  function usou(s, a, t) {
    const ato = ATO[t.kind]; if (!on(s) || !ato) return; let o = perto(s, t.kind === 'craft' ? a.cave : a); if (!o) return; if (typeof Predio !== 'undefined') o = Predio.sala(s, o, ato); const f0 = t.lugarF ?? 1, cheio = (t.t || .3) / f0, L = (a.lento ??= {}), k = chave(o) + '|' + ato; const x = L[k] ??= { o, ato, v: 0 }; x.v += cheio; x.t = s.frame;
    const A = em(s, o); if (!A.length) return; const real = Lugares.conta(s, lugarDe(o), ato); for (const y of A) { const antesConta=y.gasto; y.gasto = min(1, y.gasto + .01); if(typeof ContaHoras!=='undefined'){ContaHoras.capitalWear(s,y,y.gasto-antesConta);ContaHoras.capitalUse(s,a,y,'aparelho',y.f)} const ajuda = real?.funcoes.includes(y.f) ? 1 : 0, b = cre(s, a, ato, y.f), n = +(b + .4 * (ajuda - b)).toFixed(4); if (Math.abs(n - b) > .02) { a.apCre.set(ato + '|' + y.f, n); (a.apProva ??= new Map()).set(ato + '|' + y.f, s.frame) } if (!ajuda) y.inutil = (y.inutil || 0) + 1; else y.util = (y.util || 0) + 1 }
  }
  function perto(s, p) { let b = null, bd = 90; for (const o of Lugares.objects(s)) { if (!['cave', 'work', 'fund', 'smithy', 'hearth', 'well', 'temple', 'tablets'].includes(o.kind) || o.kind === 'work' && !o.done || ['fund', 'smithy'].includes(o.kind) && !o.built) continue; const q = lugarDe(o), d = hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = o } } return b }
  // Conversa: quem trabalha conta a quem manda no lugar qual ato é demorado; e quem já testou uma função corrige quem não testou.
  function meet(s, a, b) {
    if (!on(s) || Lang.intel(a, b) < .35) return; for (const [q, w] of [[a, b], [b, a]]) {
      for (const k in q.lento || {}) { const x = q.lento[k]; if (x.v < .5 || !x.o || x.o.dead) continue; const d = Lugares.dono(s, x.o); if (d?.tipo !== 'pessoa' || d.id !== w.id || w === q) continue; const O = w.lentoOuvi ??= {}; const y = O[k] ??= { o: x.o, ato: x.ato, v: 0, de: {} }; y.v += max(0, x.v - (y.de[q.id] || 0)) * max(0, Social.rel(w, q.id)); y.de[q.id] = x.v }
      if (q.apProva?.size) for (const [k] of q.apProva) { if (w.apProva?.has(k)) continue; const [ato, f] = k.split('|'), n = cre(s, w, ato, f); w.apCre.set(k, +(n + .5 * max(0, Social.rel(w, q.id)) * (q.apCre.get(k) - n)).toFixed(4)); tally(s, 'contou'); break }
    }
  }
  // ---------- montar e arrancar ----------
  const manda = (s, a, o) => { const d = Lugares.dono(s, o); return !d || d.tipo === 'pessoa' && (d.id === a.id || a.cave === o) || d.tipo === 'grupo' && d.id === a.group };
  function gosto(s, a, o, f, ctx) { // minutos por minuto que a pessoa acha que a função pouparia ali, a si e a quem lhe contou
    let v = 0; const w = clamp((s.cfg.altruism ?? 1) * (a.solidarity ?? .5)); for (const [M, peso] of [[a.lento, 1], [a.lentoOuvi, w]]) for (const k in M || {}) { const x = M[k]; if (x.o === o) v += peso * x.v / 65 * PASSO * cre(s, a, x.ato, f) } return v * (ctx.work(1) + (a.vAvg ?? .5)) }
  function material(s, a, f, ctx) { let b = null; for (const k of ['w', 's', 'a', 'j']) { if (!s.econ.GOODS[k] || CavernaUso.available(a, k) < Q) continue; const q = serveK(s, k, f) ? 1 : .5, c = Q * (ctx.V[k] ?? .1); if (!b || q / (c + .2) > b.q / (b.c + .2)) b = { k, q, c } } return b }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.dentro || s.frame < (a.apAt || 0)) return; a.apAt = s.frame + FPM; const S = new Set(); for (const M of [a.lento, a.lentoOuvi]) for (const k in M || {}) if (M[k].v >= .5 && !M[k].o.dead) S.add(M[k].o);
    for (const o of S) {
      if (!manda(s, a, o)) continue; const p = lugarDe(o); if (dist(a, p) > 500) continue; const A = em(s, o), site = o.x != null ? o : { x: p.x, y: p.y, kind: 'spot', uid: 'ap' + chave(o) }; let best = null, bv = 0;
      for (const f of FUNCOES) { const y = A.find(x => x.f === f); if (y && forca(y) > .35 || !y && A.length >= MAX) continue; const m = material(s, a, f, ctx); if (!m) continue; const g = gosto(s, a, o, f, ctx) * m.q; if (g <= 0) continue; const task = { kind: 'montarAp', site, lugar: o, f, k: m.k, q: m.q, t: .4 }, v = Valor.projeto(s, a, { fluxoPorMin: g, vida: 60, custoMaterial: m.c, custoTurno: ctx.work(.4) + ctx.travel(site) }); if (v > bv) { bv = v; best = task } }
      if (best) ctx.consider(best, bv);
      // Arrancar o que se provou inútil, quando o material faz falta.
      for (const y of A) { const g = gosto(s, a, o, y.f, ctx) * forca(y), volta = .5 * y.n * (1 - y.gasto) * (ctx.V[y.k] ?? .1), v = volta - g * Valor.horizonte(s, a, 60) - ctx.work(.2) - ctx.travel(site); if (v > 0 && Object.keys(ATO).some(k => a.apProva?.has(ATO[k] + '|' + y.f))) ctx.consider({ kind: 'arrancarAp', site, lugar: o, ap: y, t: .2 }, v) }
    }
  }
  function monta(s, a, o, f, k, q) { const n = s.econ.use(a, k, Q); s.acc.input[k] += n; const v = em(s, o).find(x => x.f === f); if (v) lista(s).splice(lista(s).indexOf(v), 1); const y = { id: s.apSerial = (s.apSerial || 0) + 1, o, f, k, n, q, gasto: 0, por: a.id, trabalha: !!Object.values(a.lento || {}).some(x => x.o === o), desde: s.frame }; lista(s).push(y); if(typeof ContaHoras!=='undefined')ContaHoras.capitalBuild(s,a,'aparelho',f,1); tally(s, v ? 'refez' : 'montou'); tally(s, 'fn_' + f); return y }
  function finish(s, a, t) {
    const o = t.lugar; if (!o || o.dead || dist(a, lugarDe(o)) > 90) return 0; if (t.kind === 'montarAp') { if (CavernaUso.available(a, t.k) < Q) return 0; monta(s, a, o, t.f, t.k, t.q); a.detail = 'Montou ' + COISA[t.f][0] + '.'; s.emit('build', a.id, s.tot.apa_montou % 5 === 1 ? a.name + ' montou ' + COISA[t.f][0] + ' num lugar.' : '', 1, a.x, a.y); return .5 }
    const i = lista(s).indexOf(t.ap); if (i < 0) return 0; const y = t.ap, n = .5 * y.n * (1 - y.gasto); lista(s).splice(i, 1); if (n > 1e-6) s.econ.produce(s, a, y.k, n); tally(s, 'arrancou'); a.detail = 'Arrancou ' + COISA[y.f][0] + ' e reaproveitou parte.'; return .2 }
  const label = (s, a, t) => [(t.kind === 'montarAp' ? 'Montando ' : 'Arrancando ') + COISA[t.kind === 'montarAp' ? t.f : t.ap.f][0], 'build'];
  function minute(s) { if (!on(s)) return; for (const a of s.agents) for (const M of [a.lento, a.lentoOuvi]) for (const k in M || {}) if ((M[k].v *= .985) < .03 || M[k].o.dead) delete M[k]; if (s.aparelhos?.length) for (let i = s.aparelhos.length; i--;) { const y = s.aparelhos[i]; const antesConta=y.gasto; y.gasto = min(1, y.gasto + .002); if(typeof ContaHoras!=='undefined')ContaHoras.capitalWear(s,y,y.gasto-antesConta); if (y.o.dead || y.gasto >= .98) { s.aparelhos.splice(i, 1); tally(s, 'ruiu') } } }
  // Para lugares.js: as funções que os aparelhos dão ali, com a força de cada uma.
  function funcoes(s, o) { const R = {}; if (on(s)) for (const y of em(s, o)) R[y.f] = max(R[y.f] || 0, forca(y)); return R }
  // Quanto do possível o que está montado ali serve a um ato (para medir sala boa e sala ruim).
  function acerto(s, o, ato) { const A = em(s, o); return A.length ? A.filter(y => Lugares.AJUDA[ato]?.includes(y.f)).length / A.length : null }
  function texto(s, o) { return on(s) ? em(s, o).map(y => COISA[y.f][0] + ' (' + (forca(y) > .7 ? 'boa' : forca(y) > .35 ? 'gasta ou de improviso' : 'quase no fim') + ')') : [] }
  function summary(s) { const o = {}; for (const k in s.tot || {}) if (k.startsWith('apa_')) o[k.slice(4)] = +s.tot[k].toFixed(2); o.agora = (s.aparelhos || []).length; o.uteis = (s.aparelhos || []).filter(y => y.util > (y.inutil || 0)).length; return o }
  return { on, KINDS, COISA, ATO, FAZ, usou, meet, options, finish, label, minute, funcoes, acerto, texto, monta, cre, em, chave, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Aparelhos', ordem: 278, mod: Aparelhos });
