/* objetivos.js — Objetivos do fundo: curto, médio e longo prazo (RF-15, #732; SPEC_FUNDO_COMUM_REVISAO_REGIMES.md §6).
   O plano valia um minuto e só tratava de produzir dois bens. Um OBJETIVO é um assunto, quanto, até quando, quem propôs e por quê:
     f.objetivos = [{assunto, prazo, ate, alvo, inicio, por, porque, forca, sim, votos, sabem}], um por prazo (curto, médio, longo) no máximo.
   NASCE do que se viveu: a.viveu[assunto], de 0 a 1, sobe com o que acontece à pessoa e esquece, mais devagar nos assuntos de prazo longo.
   Quem planeja propõe (sem planejador, quem mais sente); os presentes aceitam, trocam pelo que a maioria quer mais, ou recusam. A reunião toma tempo.
   QUANTO: que a falta média sentida por quem usa o fundo caia à metade. Chegando lá, cumpriu-se e cede a vez. Sem ninguém que o defenda, some.
   AGIR: não cria ação. Quem soube do objetivo dá um pouco mais de valor aos atos que já servem a ele (o mesmo peso dos objetivos de grupo em comportamento.js),
   e só ao mais urgente para ela: o valor cai com o prazo pelo horizonte da pessoa (Valor.desconto). Com fome o horizonte encolhe, o longo prazo perde a vez,
   e volta quando a comida volta. Quem planeja também pesa os bens do objetivo (cabeca.js).
   Os prazos são palpites do jogo, por assunto; quem não estava só fica sabendo por conversa. Sem s.rng. cfg.objetivosFundo=0 desliga. Medidas: s.tot.obj_*. */
var Objetivos = (() => {
  'use strict';
  const { min, max, hypot, round } = Math, FPM = 120, CADA = 3, PRAZOS = ['curto', 'medio', 'longo'], TEXTO = { curto: 'curto prazo', medio: 'médio prazo', longo: 'longo prazo' }, LEMBRA = { curto: .93, medio: .97, longo: .985 };
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.objetivosFundo !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['obj_' + k] = (t['obj_' + k] || 0) + n };
  const comida = (s, a) => (s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock)) / max(1, a.household || 1);
  const A = (nome, prazo, espera, porque, bens, atos) => ({ nome, prazo, espera, porque, bens, atos: new Set(atos.split(' ')) });
  const ASSUNTO = {
    comida: A('reserva de comida', 'curto', 3, 'passou fome', null, 'gather hunt harvest deliver plant'),
    cuidado: A('cuidar de quem precisa', 'curto', 3, 'viu gente doente, velha ou sozinha', ['z'], 'treat cuidar gift buscagua tendwell'),
    defesa: A('defesa', 'medio', 6, 'sofreu ou viu ataque', ['w', 's'], 'guard duty muster construct fence repair'),
    roca: A('roça', 'medio', 8, 'colheu pouco ou ficou sem semente', ['g', 'y', 'ad'], 'plant fertilize compost fence clear digditch cleanditch buscarSemente'),
    troca: A('troca com vizinhos', 'medio', 6, 'precisa do que ninguém daqui tem', ['c'], 'market makePactNote'),
    confianca: A('confiança', 'medio', 6, 'levou calote, brigou ou desconfiou das contas', null, 'compensate repay consultFund olhadaFundo feast'),
    obras: A('obras e caminhos', 'longo', 12, 'carregou peso por longe', ['w', 's'], 'pave pavevia construct contribute mendbridge install repair'),
    escrita: A('escrita e memória', 'longo', 15, 'viu contas que não bateram', ['a', 'j'], 'writeFundShelf readFundShelf lerTec gravarTec writeLedger writeManual studyManual buildarchive'),
    oficios: A('ofícios', 'longo', 12, 'precisou de peça que não sabe fazer', ['w', 's', 'o'], 'apprentice craft forge smelt tinker praticarTec studyManual'),
    terras: A('terras novas', 'longo', 15, 'procurou e não achou nada por perto', null, 'roam settle foundfund migrate mapCouncil')
  }, NOMES = Object.keys(ASSUNTO);
  // ---------- viver ----------
  function sentir(s, a) {
    const V = a.viveu ??= {}, t = a.tecAperto || {}, antes = a.viveuT ??= {}; for (const k in V) if ((V[k] *= LEMBRA[ASSUNTO[k].prazo]) < .02) delete V[k];
    const dor = (k, q) => { if (q > 0) V[k] = min(1, (V[k] || 0) + .1 * min(1, q)) }, novo = k => { const x = max(0, (t[k] || 0) - .9 * (antes[k] || 0)); return x > .05 ? x : 0 }; // tecAperto perde um décimo por minuto; o que passa disso é novo
    dor('comida', comida(s, a) < .7 || a.energy < 45 ? 1 : 0); dor('cuidado', novo('socorro') ? 1 : 0); dor('confianca', novo('calote') + novo('disputa')); dor('escrita', novo('erro') + .5 * novo('recado')); dor('terras', novo('viagem'));
    dor('defesa', max(a.threat || 0, a.danger || 0) > .25 ? 1 : 0); const f = a.fund != null ? s.world.funds[a.fund] : null; if (f?.built && (f.attacks || 0) >= 1 && dist(a, f) < 300) dor('defesa', min(1, f.attacks / 3));
    if (a.crops?.size && a.planted) dor('roca', a.sentiu?.semente > .3 ? 1 : 0);
    if (s.econ.load(a.stock) > .7 * s.econ.hand(a) && dist(a, a.cave) > 200) dor('obras', 1);
    const L = a.lastV || {}; let falta = null, m = 1; for (const k in L) if (L[k] > m && !s.econ.FOOD.includes(k) && !(a.stock[k] > 0) && !(a.cave.stock[k] > 0) && !(a.rate?.[k] > .02)) { m = L[k]; falta = k } // vale mais que uma refeição farta, não tem e não sabe trazer
    if (falta) dor((s.econ.TOOLS || []).includes(falta) ? 'oficios' : 'troca', 1); for (const k in t) antes[k] = t[k];
  }
  // ---------- decidir ----------
  const usam = (s, f) => s.agents.filter(a => !a.dead && a.adult && (a.fund === f.id || f.group >= 0 && a.group === f.group));
  const media = (U, t) => U.length ? U.reduce((v, a) => v + (a.viveu?.[t] || 0), 0) / U.length : 0;
  const valor = (s, a, t) => (a.viveu?.[t] || 0) * Valor.desconto(s, a, ASSUNTO[t].espera);
  // O que a pessoa pensa do assunto: o que viveu, mais o que viveu quem propõe, na medida em que confia nele e se importa, menos o custo de se ocupar.
  const voto = (s, v, t, quem, custo) => valor(s, v, t) + (v === quem ? 0 : (s.cfg.altruism ?? 1) * (v.solidarity ?? .5) * max(0, Social.rel(v, quem.id)) * valor(s, quem, t)) - custo;
  function reuniao(s, f, U) {
    const P = U.filter(a => !a.dentro && dist(a, f) < 260); if (P.length < max(3, .4 * U.length)) return; const O = f.objetivos ??= [], livres = NOMES.filter(t => !O.some(o => o.prazo === ASSUNTO[t].prazo) && !(f.objNao?.[t] > s.frame)); if (!livres.length) return;
    const C = s.cons?.F?.[f.id], custo = .02 * (1 + (C?.load || 0)) ** 2, chefe = C && Object.values(C.goodRegimes || {}).concat(C.regime).includes('plano') ? P.find(a => a.id === C.planner) : null, topo = a => livres.reduce((x, t) => valor(s, a, t) > valor(s, a, x) ? t : x);
    const quem = chefe && valor(s, chefe, topo(chefe)) > custo ? chefe : P.reduce((x, a) => valor(s, a, topo(a)) > valor(s, x, topo(x)) ? a : x); let t = topo(quem); if (!(valor(s, quem, t) > custo)) return;
    for (const a of P) a.busyUntil = max(a.busyUntil || 0, s.frame + 20); tally(s, 'voto'); const sim = x => P.filter(v => voto(s, v, x, quem, custo) > 0).length; let n = sim(t), trocou = false;
    // Trocar: outro assunto que mais gente prefere ao proposto.
    const prefere = {}; for (const v of P) { const x = topo(v); if (x !== t && voto(s, v, x, quem, custo) > voto(s, v, t, quem, custo)) prefere[x] = (prefere[x] || 0) + 1 } const w = Object.keys(prefere).sort((x, y) => prefere[y] - prefere[x])[0];
    if (w && prefere[w] * 2 > P.length) { t = w; n = sim(t); trocou = true; tally(s, 'trocou') }
    if (n * 2 <= P.length) { (f.objNao ??= {})[t] = s.frame + 6 * FPM; tally(s, 'recusou'); return }
    const D = ASSUNTO[t], inicio = media(U, t); O.push({ assunto: t, prazo: D.prazo, desde: s.frame, ate: s.frame + 3 * D.espera * FPM, inicio, alvo: inicio / 2, por: quem.id, porque: D.porque, forca: quem.viveu?.[t] || 0, sim: n, votos: P.length, trocou, sabem: new Set(P.map(a => a.id)) }); tally(s, 'nasceu'); tally(s, 'nasceu_' + t);
    s.emit('rule', quem.id, 'Quem usa o fundo ' + (f.id + 1) + ' tomou por objetivo: ' + D.nome + ', porque ' + quem.name + ' ' + D.porque + ' (' + n + ' de ' + P.length + ' votos).', 1, f.x, f.y);
  }
  function revisa(s, f, U) {
    f.objetivos = f.objetivos.filter(o => { const m = media(U, o.assunto), quem = s.all[o.por], defende = U.some(a => o.sabem.has(a.id) && (a.viveu?.[o.assunto] || 0) >= .15), fim = m <= o.alvo && s.frame - o.desde > 2 * FPM ? 'cumpriu' : !defende ? 'largou' : s.frame >= o.ate ? 'venceu' : null; if (!fim) return true;
      tally(s, fim); s.emit('rule', quem?.dead ? null : o.por, 'Fundo ' + (f.id + 1) + ': o objetivo "' + ASSUNTO[o.assunto].nome + '" ' + ({ cumpriu: 'foi cumprido', largou: 'foi largado, ninguém mais o defende', venceu: 'passou do prazo' })[fim] + '.', 1, f.x, f.y); return false });
  }
  function minute(s) {
    if (!on(s)) return; const m = round(s.frame / FPM); for (const a of s.agents) if (a.adult && !a.dead) sentir(s, a);
    for (const f of s.world.funds) { if (!f.built) { if (f.objetivos) f.objetivos = f.objNao = null; continue } const U = usam(s, f); if (f.objetivos?.length) revisa(s, f, U); if ((m + f.id) % CADA === 1) reuniao(s, f, U) }
  }
  function meet(s, a, b) {
    if (!on(s) || Lang.intel(a, b) < .35) return;
    for (const f of new Set([a, b].map(x => x.fund != null ? s.world.funds[x.fund] : null))) for (const o of f?.objetivos || []) if (o.sabem.has(a.id) !== o.sabem.has(b.id)) { o.sabem.add(a.id); o.sabem.add(b.id); tally(s, 'contou') }
  }
  // ---------- agir ----------
  // O objetivo que esta pessoa atende agora, e com que força: o que sente, mais o que sentia quem propôs, conforme a confiança; descontado pelo prazo.
  function dela(s, a) {
    if (a.objVez && s.frame < a.objVez.ate) return a.objVez; let best = null, v = 0; const f = a.fund != null ? s.world.funds[a.fund] : null;
    if (f?.built) for (const o of f.objetivos || []) { if (!o.sabem.has(a.id)) continue; const x = clamp((a.viveu?.[o.assunto] || 0) + (a.id === o.por ? 0 : max(0, Social.rel(a, o.por)) * o.forca * (a.solidarity ?? .5))) * min(1.5, Valor.desconto(s, a, ASSUNTO[o.assunto].espera)); if (x > v) { v = x; best = o } }
    return a.objVez = { o: best, v, ate: s.frame + FPM / 2 };
  }
  function puxa(s, a, o) { if (!on(s) || a.fund == null || !a.adult) return 0; const d = dela(s, a); if (!d.o) return 0; const D = ASSUNTO[d.o.assunto], p = typeof Passos !== 'undefined' && Passos.on(s) ? Passos.serve(s, d.o, o) : null; if (p != null) return p ? .1 * d.v * (a.vAvg ?? 1) : 0; return D.atos.has(o.kind) && (o.kind !== 'gather' || s.econ.FOOD.includes(o.r)) ? .1 * d.v * (a.vAvg ?? 1) : 0 }
  // Os bens do objetivo que quem planeja atende agora (cabeca.js).
  function bens(s, P, f) { if (!on(s) || P.fund !== f.id) return null; const d = dela(s, P); return d.o ? typeof Passos !== 'undefined' && Passos.on(s) && Passos.bens(s, d.o) || ASSUNTO[d.o.assunto].bens || (d.o.assunto === 'comida' ? s.econ.FOOD : null) : null }
  function vez(s, f) { const T = new Map(); for (const a of usam(s, f)) { const d = dela(s, a); if (d.o) T.set(d.o, (T.get(d.o) || 0) + d.v) } return [...T].sort((x, y) => y[1] - x[1])[0]?.[0] || null }
  function texto(s, f) { if (!on(s) || !f.objetivos?.length) return []; const v = vez(s, f); return f.objetivos.slice().sort((x, y) => PRAZOS.indexOf(x.prazo) - PRAZOS.indexOf(y.prazo)).map(o => ['Objetivo de ' + TEXTO[o.prazo] + (o === v ? ' (agora)' : ''), ASSUNTO[o.assunto].nome + ' · ' + (s.all[o.por]?.name || 'alguém') + ' ' + o.porque + ' · ' + o.sim + ' de ' + o.votos + ' votos']) }
  function summary(s) { const o = {}; for (const k in s.tot || {}) if (k.startsWith('obj_')) o[k.slice(4)] = +s.tot[k].toFixed(2); o.agora = s.world.funds.filter(f => f.built && f.objetivos?.length).map(f => f.objetivos.map(x => x.assunto).join('+')); return o }
  return { on, ASSUNTO, sentir, valor, voto, media, reuniao, revisa, minute, meet, dela, puxa, bens, vez, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Objetivos', ordem: 275, mod: Objetivos });
