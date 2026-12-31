/* mira.js — Guardar tempo e comida para o longo prazo (OR-20, #758; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §6.6 e §6.7).
   Obra de uso comum só andava nas folgas: a fome de hoje ganhava sempre, e nada do que rende depois era pago pelo pote.
   REGRA que o fundo pode votar, para uma obra comum já aberta (f.mira = {obra, tempo, limiar, estado, por, ...}):
     tempo    que parte do tempo de cada um vai para a obra (0, 1/10, 1/5 ou 2/5); vence a mediana dos presentes, e 0 quer dizer "não".
     sustento quem cumpre a sua parte come do pote (a refeição por hora de patrocinio.js), quando passa por lá. Trabalho além da parte combinada não é pago.
     parar    com menos comida no pote do que o limiar (metade da reserva por pessoa que os presentes querem, fundo-vivido.js), a obra espera.
     RETOMAR  é o espelho e vem na mesma regra: voltou a comida, volta a obra, SE alguém lembra.
   Vale para muro, ponte, templo e também para a oficina, a casa de tabuletas e o silo coletivos; quem já trabalha neles por salário ou promessa não recebe duas vezes.
   VOTO: cada um soma o que a obra lhe renderia no tempo que resta depois de pronta, menos o próprio trabalho e a comida que faltaria em casa enquanto dura
     (mais tempo na obra termina antes, mas aperta mais quem tem pouca reserva).
   LEMBRAR: quem votou a favor defende e esquece devagar (.985 por minuto, como os objetivos longos); os outros, depressa (.9). Trabalhar na obra refresca. Parada por muito
     tempo, a regra some quando ninguém mais a lembra, a menos que já tenha recomeçado duas vezes (costume) ou que alguém do fundo escreva e haja casa de tabuletas (registro).
   AGIR: não cria ato. Soma ao valor de trabalhar na obra a comida esperada, conforme o que o fundo já pagou do que deve, e o dever (o mesmo peso dos objetivos, objetivos.js).
   Nada é criado: a comida sai de f.stock e entra em a.stock. Sem s.rng. cfg.mira=0 desliga. Medidas: s.tot.mira_*. */
var Mira = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, MEAL = .35, PARTES = [0, .1, .2, .4], CADA = 10 * FPM, PERTO = 170, JANELA = 5, VAZIO = 2.46; // VAZIO: quanto vale a comida para quem não tem nenhuma (.16+2,3)
  const on = s => s.cfg.mira !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => min(h, max(l, x)), med = L => L.slice().sort((x, y) => x - y)[(L.length - 1) >> 1];
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['mira_' + k] = (t['mira_' + k] || 0) + n };
  const usa = (a, f) => !a.dead && a.adult && (a.fund === f.id || f.group >= 0 && a.group === f.group), usam = (s, f) => s.agents.filter(a => usa(a, f));
  const horas = w => { const D = Works.DESIGNS[w.type]; return max(0, D.h * (w.hm || 1) * (w.level + 1) - w.prog.h) + Object.entries(D.cost).reduce((v, [k, n]) => v + .25 * Math.ceil(max(0, n * (w.level + 1) - (w.paid[k] || 0)) / 3), 0) };
  function obraDe(s, f) { let b = null, bd = 420; for (const w of s.works || []) { const D = Works.DESIGNS[w.type]; if (w.done || w.dead || !D.collective || (D.capital ? !w.capital || w.capital.fund != null && w.capital.fund !== f.id : w.fund != null && w.fund !== f.id)) continue; const d = dist(w, f); if (d < bd) { bd = d; b = w } } return b }
  const ganha = (s, a) => s.econ.FOOD.reduce((v, k) => v + (a.rate?.[k] || 0), 0), reserva = (s, a) => (s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave?.stock || {})) / max(1, a.household || 1);
  const come1 = s => s.stats?.eaten ? s.econ.FOOD.reduce((v, k) => v + (s.stats.eaten[k] || 0), 0) / max(1, s.agents.length) : MEAL; // o que uma pessoa come por minuto, visto no último
  // Quanto a pessoa ganha se cada um der a parte T do tempo.
  function valor(s, a, f, w, T, n) {
    if (!T) return 0; const H = horas(w), t = H / (T * n), ctx = { V: a.lastV || {}, work: x => .6 * x, travel: () => 0 }, capital = Works.DESIGNS[w.type].capital, B = capital ? CapitalColetivo.benefit(s, a, w.type, w, ctx.V) : Works.pub(s, a, w.type, w, ctx), fluxo = B / (capital ? 1 : 2 * (w.type === 'praca' || w.type === 'moinho' ? 20 : 5)) * (.6 + .4 * (a.solidarity ?? .5));
    // Fome no caminho: come-se todo minuto, e só se busca comida no tempo que sobra. Conta só o que a obra acrescenta à falta que já haveria.
    const come = come1(s), pago = min(T * t * MEAL, s.econ.foodOf(f.stock) / n), aperta = (x, p) => max(0, (come - (1 - x) * ganha(s, a) / max(1, a.household || 1)) * t - p - reserva(s, a)), falta = aperta(T, pago) - aperta(0, 0); return fluxo * max(0, Valor.horizonte(s, a) - t) - T * t * (a.vAvg ?? .5) - falta * VAZIO;
  }
  const quer = (s, a, f, w, n) => PARTES.reduce((b, T) => valor(s, a, f, w, T, n) > valor(s, a, f, w, b, n) + 1e-9 ? T : b, 0);
  const deseja = (s, a, f) => typeof FundoVivido !== 'undefined' && FundoVivido.deseja && FundoVivido.on(s) ? FundoVivido.deseja(s, a, f) : 1 + (a.aperto || 0);
  function reuniao(s, f, U) {
    const w = f.mira?.obra && !f.mira.obra.done && !f.mira.obra.dead ? f.mira.obra : obraDe(s, f); if (!w || (f.miraAte || 0) > s.frame) return; const P = U.filter(a => !a.dentro && a.task?.kind !== 'sleep' && dist(a, f) < PERTO); if (P.length < 3) return;
    const D = P.map(a => ({ a, T: quer(s, a, f, w, U.length) })), pr = D.reduce((b, x) => x.T > b.T ? x : b); if (!pr.T && !f.mira) return; f.miraAte = s.frame + CADA; for (const a of P) a.busyUntil = max(a.busyUntil || 0, s.frame + 10);
    const T = med(D.map(x => x.T)); tally(s, 'votos'); if (!T) { tally(s, 'recusou'); if (f.mira) { f.mira = null; tally(s, 'desfez'); s.emit('rule', pr.a.id, 'Fundo ' + (f.id + 1) + ': desistiram de guardar tempo para a obra.', 1, f.x, f.y) } return }
    const velha = f.mira?.obra === w ? f.mira : null, m = f.mira = { obra: w, tempo: T, limiar: .5 * med(P.map(a => deseja(s, a, f))), estado: velha?.estado || 'anda', voltas: velha?.voltas || 0, por: velha?.por ?? pr.a.id, desde: velha?.desde ?? s.frame, sim: D.filter(x => x.T > 0).length, votos: P.length, sabe: velha?.sabe || new Map(), defende: new Set(D.filter(x => x.T > 0).map(x => x.a.id)) };
    for (const a of P) m.sabe.set(a.id, 1); if (!velha) { tally(s, 'nasceu'); s.emit('rule', pr.a.id, 'Fundo ' + (f.id + 1) + ': combinaram dar ' + (T === .1 ? 'um décimo' : T === .2 ? 'um quinto' : 'dois quintos') + ' do tempo à obra (' + Works.DESIGNS[w.type].name + '), com comida do fundo. Se a comida faltar, para; quando voltar, recomeça.', 1, f.x, f.y) }
  }
  const escrita = (s, f, U) => U.some(a => a.writing_system) && !!s.arch?.houses.some(h => !h.dead && dist(h, f) < 420);
  function anda(s, f, U) {
    const m = f.mira, w = m.obra; if (w.done || w.dead) { tally(s, w.done ? 'pronta' : 'ruiu'); f.mira = null; return }
    for (const [id, v] of m.sabe) { const a = s.all[id], n = v * (m.estado === 'anda' && a?.miraT?.o === w && a.miraT.h > .05 ? 1 / v : m.defende.has(id) ? .985 : .9); if (!a || a.dead || !usa(a, f) || n < .15) { m.sabe.delete(id); m.defende.delete(id) } else m.sabe.set(id, n) }
    const farto = s.econ.foodOf(f.stock) / max(1, U.length); if (m.estado === 'anda' && farto < m.limiar) { m.estado = 'parou'; m.parou = s.frame; tally(s, 'parou'); s.emit('rule', null, 'Fundo ' + (f.id + 1) + ': a comida baixou e a obra espera.', 0, f.x, f.y) }
    else if (m.estado === 'parou' && farto >= m.limiar && m.sabe.size) { m.estado = 'anda'; m.voltas++; tally(s, 'voltou'); s.emit('rule', [...m.sabe.keys()][0], 'Fundo ' + (f.id + 1) + ': a comida voltou e ' + (s.all[[...m.sabe.keys()][0]]?.name || 'alguém') + ' lembrou da obra.', 1, f.x, f.y) }
    if (!m.sabe.size && m.voltas < 2 && !escrita(s, f, U)) { f.mira = null; tally(s, 'esquecida'); s.emit('rule', null, 'Fundo ' + (f.id + 1) + ': ninguém mais lembra do que se combinou para a obra.', 1, f.x, f.y) }
    else if (!m.sabe.size && U.length) m.sabe.set(U[0].id, .5); // costume ou registro: alguém torna a saber
  }
  const conta = f => f.miraConta ??= { deve: 0, pagou: 0 }, credito = f => { const c = conta(f); return (c.pagou + .7 * 2) / (c.deve + 2) }; // o mesmo crédito inicial de patrocinio.js
  function minute(s) {
    if (!on(s)) return; for (const a of s.agents) if (a.miraT && (a.miraT.h *= 1 - 1 / JANELA) < .005) a.miraT = null;
    for (const f of s.world.funds) { if (!f.built) { f.mira = null; continue } const U = usam(s, f); if (f.mira) anda(s, f, U); reuniao(s, f, U) }
    for (const a of s.agents) if (a.miraDeve && !a.dead) { const f = s.world.funds[a.miraDeve.f]; if (f?.built && dist(a, f) < 120) paga(s, a, f) }
  }
  // Quem trabalhou come do pote quando passa por lá.
  function paga(s, a, f) {
    const d = a.miraDeve; let q = d.q; for (const k of s.econ.FOOD) { if (q <= 1e-9) break; const x = s.econ.draw(f.stock, k, q); if (x > 0) { a.stock[k] += x; q -= x; if (s.cfg.razaoSaida !== 0) { const L = f.saidas ??= []; L.push({ frame: s.frame, quem: a.id, r: k, qty: x, razao: 'trabalho' }); if (L.length > 20) L.shift() } } } const x = d.q - q, c = conta(f); c.deve += d.q; c.pagou += x; a.miraDeve = null; tally(s, 'pago', x); if (q > 1e-6) tally(s, 'faltouPagar', q); if (x > 0) s.acc.flows.mira = (s.acc.flows.mira || 0) + x;
  }
  const doFundo = (s, a, w) => { const f = a.fund != null ? s.world.funds[a.fund] : null, m = f?.mira; return on(s) && m && m.obra === w && m.estado === 'anda' && m.sabe.has(a.id) ? f : null };
  const resta = (a, w, T) => max(0, T * JANELA - (a.miraT?.o === w ? a.miraT.h : 0)); // o que falta da parte dela nesta janela
  function bonus(s, a, w, h, ctx) { const f = doFundo(s, a, w); if (!f) return 0; const n = min(h, resta(a, w, f.mira.tempo)); if (n <= 0) return 0; const q = min(MEAL * n, s.econ.foodOf(f.stock)); return q * (ctx.V.f || .3) * credito(f) + .1 * (a.vAvg ?? 1) * clamp((a.solidarity ?? .5) * (a.id === f.mira.por ? 2 : 1 + max(0, Social.rel(a, f.mira.por)))) }
  function turno(s, a, w, h) { const f = doFundo(s, a, w); if (!f) return; const n = min(h, resta(a, w, f.mira.tempo)); if (a.miraT?.o !== w) a.miraT = { o: w, h: 0 }; a.miraT.h += h; f.mira.sabe.set(a.id, 1); tally(s, 'turnos'); if (n > 0) { const d = a.miraDeve?.f === f.id ? a.miraDeve : a.miraDeve = { f: f.id, q: 0 }; d.q += MEAL * n } }
  function meet(s, a, b) { if (!on(s) || a.fund == null || a.fund !== b.fund) return; const m = s.world.funds[a.fund]?.mira; if (!m || m.sabe.has(a.id) === m.sabe.has(b.id) || Lang.intel(a, b) < .35) return; const q = m.sabe.has(a.id) ? a : b, r = q === a ? b : a; m.sabe.set(r.id, m.sabe.get(q.id)); tally(s, 'contou') }
  const FR = { .1: '1 parte em 10', .2: '1 parte em 5', .4: '2 partes em 5' };
  function texto(s, f) { const m = on(s) && f.mira; if (!m) return ''; return FR[m.tempo] + ' do tempo de cada um para ' + Works.DESIGNS[m.obra.type].name + ', com comida do fundo (' + m.sim + ' de ' + m.votos + ' quiseram). ' + (m.estado === 'anda' ? 'Está andando' : 'Parada por falta de comida') + '; ' + (m.sabe.size === 1 ? '1 pessoa lembra' : m.sabe.size + ' pessoas lembram') + ', ' + [...m.defende].length + ' defendem.' }
  function summary(s) { const o = {}; for (const k in s.tot || {}) if (k.startsWith('mira_')) o[k.slice(5)] = +s.tot[k].toFixed(2); return o }
  return { on, horas, obraDe, valor, quer, reuniao, anda, minute, bonus, turno, paga, meet, texto, summary, PARTES };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Mira', ordem: 280, mod: Mira });
