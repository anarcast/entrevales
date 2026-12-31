/* faixa.js — Faixa, alarme e olhada (TC-18, #802; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §57.3 a §57.7).
   FAIXA: quem entende a técnica 'avisar-o-que-foge' guarda o que viu no fundo em cada ida (a.fxViu) e, com idas bastantes, risca no lugar o costume
     (f.faixa = lo, hi). O risco é um objeto: quem chega ao fundo lê. Dentro da faixa, silêncio.
   AVISO: fora da faixa em duas olhadas com um minuto entre elas, nasce um aviso, e um dos presentes, sorteado, o leva. Quem ouve atualiza o que sabe do
     fundo (relatos.js) e reconsidera pôr comida; o aviso não obriga nem paga ninguém. Quem já correu à toa acredita menos (a.fxFe).
   PRAZO QUE SOBE: vem do ritmo em que o fundo caía aos olhos de quem riscou. Nível 0, só o portador, aos próximos; 1, também vigias e quem planeja, e quem
     ouviu reconta; 2, todos. Do nível 1 em diante a marca no lugar também avisa quem passa. A dor (faminto diante de fundo vazio, saque) já nasce no nível 2.
     O portador pode SEGURAR o aviso, se foi ele quem esvaziou o fundo; quando se descobre, perde confiança.
   ENTRAR: num aviso que chegou ao nível 2 os presentes votam a regra: abaixo da faixa por tantos minutos, partes iguais por outros tantos, com fim marcado.
     Espelho: a parte igual limita quem tira muito e garante a de quem estava barrado pela contribuição mínima. Sem a regra votada, ninguém entra.
   OLHADA: às vezes um de quem usa o fundo, entre os que sabem 'olhar-sem-aviso', é sorteado e pode ir contar; relatos falsos caem por InfoBusca.verify.
   TRÊS NÚMEROS (só leitura, livro-tempo.js): o que o grupo faz, o que faria se cada um rendesse como no seu melhor, e como o melhor de todos. São palpites.
   cfg.faixa=0 desliga. Sem ninguém que saiba as técnicas nada acontece e nada é sorteado. Medidas: s.tot.fx_*. */
var Faixa = (() => {
  'use strict';
  const { min, max, hypot, round } = Math, FPM = 120, IDAS = 6, KINDS = new Set(['riscarFaixa', 'levarAviso', 'olhadaFundo']);
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.faixa !== 0 && typeof Tecnicas !== 'undefined' && Tecnicas.on(s);
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['fx_' + k] = (t['fx_' + k] || 0) + n };
  const S = s => s.faixaAvisos ??= { lista: [], serial: 0 };
  const perto = (a, f) => !a.dead && !a.dentro && dist(a, f) <= 65, comida = (s, f) => s.econ.foodOf(f.stock);
  const usa = (a, f) => a.adult && !a.dead && (a.fund === f.id || f.group >= 0 && a.group === f.group), usam = (s, f) => s.agents.filter(a => usa(a, f));
  const sabe = (a, id) => Tecnicas.grau(a, id) >= 2, FOGE = 'avisar-o-que-foge', OLHA = 'olhar-sem-aviso';
  const planeja = (s, f) => s.cons?.F?.[f.id]?.planner ?? null;
  // ---------- faixa ----------
  // O que a pessoa viu com os próprios olhos no último minuto: agora, ou numa passagem que relatos.js anotou.
  function vista(s, a, f) {
    if (perto(a, f)) return { t: s.frame, q: comida(s, f), v: f.stock }; const r = typeof Relatos !== 'undefined' && Relatos.on(s) ? Relatos.report(a, 'fundo:' + f.id) : null;
    return r && r.hops === 0 && s.frame - r.frame < FPM ? { t: r.frame, q: s.econ.FOOD.reduce((q, k) => q + (r.values[k] || 0), 0), v: r.values } : null;
  }
  function viu(s, a, f, o) {
    const M = a.fxViu ??= new Map(); let L = M.get(f.id); if (!L) M.set(f.id, L = []); if (L.length && o.t - L[L.length - 1].t < FPM / 2) return;
    L.push({ t: o.t, q: o.q }); if (L.length > 24) L.shift();
  }
  // O costume de quem olhou: de um décimo a nove décimos das idas. O prazo é quanto dura o piso no ritmo em que se viu o fundo cair.
  function costume(L) {
    if (!L || L.length < IDAS || L[L.length - 1].t - L[0].t < 4 * FPM) return null; const q = L.map(x => x.q).sort((x, y) => x - y), n = q.length - 1, lo = q[round(.1 * n)], hi = q[round(.9 * n)];
    let cai = 0, t = 0; for (let i = 1; i < L.length; i++) if (L[i].q < L[i - 1].q) { cai += L[i - 1].q - L[i].q; t += (L[i].t - L[i - 1].t) / FPM } if (hi < .1) return null; // sempre vazio não tem costume
    return { lo, hi, prazo: clamp(cai > 0 ? lo * t / cai : 6, 1, 6) };
  }
  const fora = (F, q) => q < F.lo - 1e-9 ? 'falta' : q > F.hi + 1e-9 ? 'sobra' : null;
  // ---------- aviso ----------
  const aberto = (s, f) => S(s).lista.find(n => n.fund === f.id && n.fim == null);
  // Quem esvaziou o fundo tem o que esconder: a parte dele no que saiu no último minuto, ou o que o planejador desvia.
  function culpa(s, a, f) { let meu = 0, tudo = 0; for (const b of s.agents) { const D = b.ledger?.[f.id]?.drawn; if (!D) continue; for (const k of s.econ.FOOD) for (const x of D[k] || []) if (s.frame - x.frame <= FPM) { tudo += x.qty; if (b === a) meu += x.qty } } return max(tudo > .5 ? meu / tudo : 0, planeja(s, f) === a.id ? min(1, s.cons.F[f.id].skim || 0) : 0) }
  function segura(s, a, f) { const w = a.solidarity ?? .5; return culpa(s, a, f) * (1 - w) > w + (a.energy < 45 ? .5 : 0) }
  function nasce(s, f, tipo, P, o, nivel = 0) {
    const a = P[Math.floor(s.rng() * P.length)], n = { id: S(s).serial++, fund: f.id, tipo, nasceu: s.frame, nivel, sobe: s.frame + f.faixa.prazo * FPM, quem: a.id, visto: { ...o.v }, q: o.q, quando: o.t, sabem: new Map([[a.id, s.frame]]), segurou: tipo !== 'sobra' && segura(s, a, f), entrou: 0, fim: null };
    S(s).lista.push(n); if (S(s).lista.length > 60) S(s).lista.shift(); tally(s, 'aviso'); tally(s, 'aviso_' + tipo); if (n.segurou) tally(s, 'segurou');
    if (tipo === 'dor') s.emit('alarm', a.id, 'Alarme no fundo ' + (f.id + 1) + ': a comida acabou.', 1, f.x, f.y); return n;
  }
  const fe = a => { const m = a.fxFe; return m ? (m.g + 1) / (m.g + m.b + 1) : 1 };
  function ouve(s, n, de, b, noLugar = false) {
    if (n.sabem.has(b.id)) return false; n.sabem.set(b.id, s.frame); tally(s, 'ouviu'); const f = s.world.funds[n.fund];
    if (de && n.segurou && n.quem !== b.id && noLugar) { Social.observe(s, b, n.quem, false, 1); tally(s, 'descobriu') }
    const cre = fe(b); if (cre < 1 && s.rng() >= cre) { tally(s, 'ignorou'); return true }
    if (de && de !== b && typeof Relatos !== 'undefined' && Relatos.on(s)) { const v = {}; for (const k in n.visto) if (n.visto[k] > 0) v[k] = n.visto[k]; Relatos.remember(s, b, 'fundo:' + f.id, v, { author: n.quem, frame: n.quando ?? n.nasceu, hops: 1, via: de.id }) }
    b.fxOuviu = { n: n.id, t: s.frame }; b.fundoVivAt = 0; b.fundoPuxa = null; tally(s, 'acreditou'); return true;
  }
  const conta = (s, n, a) => n.fim == null && n.sabem.has(a.id) && (n.quem === a.id ? !n.segurou : n.nivel >= 1);
  const cabe = (s, n, a, b, f) => b.adult && usa(b, f) && !n.sabem.has(b.id) && (n.nivel >= 2 || Social.rel(a, b.id) >= .5 || n.nivel >= 1 && (f.guards?.has(b) || planeja(s, f) === b.id));
  function meet(s, a, b) {
    if (!on(s) || !s.faixaAvisos?.lista.length || Lang.intel(a, b) < .35) return;
    for (const n of S(s).lista) { const f = s.world.funds[n.fund]; if (conta(s, n, a) && cabe(s, n, a, b, f)) ouve(s, n, a, b); else if (conta(s, n, b) && cabe(s, n, b, a, f)) ouve(s, n, b, a) }
  }
  function entrou(s, f, k, q) { const n = f.faixa && on(s) && s.econ.FOOD.includes(k) && aberto(s, f); if (n) n.entrou += q }
  // Quem acreditou e foi ver julga o aviso: à toa é chegar, ver o costume e ninguém ter trazido nada.
  function julga(s, a, f, v) {
    const o = a.fxOuviu, n = o && S(s).lista.find(x => x.id === o.n); if (!o) return; if (!n || s.frame - o.t > 12 * FPM) { a.fxOuviu = null; return } if (n.fund !== f.id || v.t <= o.t) return;
    const m = a.fxFe ??= { g: 0, b: 0 }; if (fora(f.faixa, v.q) || n.entrou > 0) m.g++; else { m.b++; tally(s, 'atoa') } a.fxOuviu = null;
  }
  // ---------- regra de entrar ----------
  // Partes iguais me dão mais do que tiro hoje? E o que penso de quem vi com fome.
  function votaEntrar(s, f, n, P) {
    if (f.entrar && s.frame < f.entrar.rever || P.length < 3) return; const M = usam(s, f), tirou = a => s.econ.FOOD.reduce((v, k) => v + Social.usedFund(s, a, f, k), 0), T = M.map(tirou), tudo = T.reduce((v, x) => v + x, 0);
    const fome = M.filter(a => a.energy < 45).length / M.length, sim = P.filter(a => (1 / M.length - (tudo > 0 ? tirou(a) / tudo : 1 / M.length)) + (s.cfg.altruism ?? 1) * (a.solidarity ?? .5) * fome > 0).length;
    for (const a of P) a.busyUntil = max(a.busyUntil || 0, s.frame + 20); tally(s, 'votoEntrar'); const passou = sim * 2 > P.length, d = +clamp((s.frame - n.nasceu) / FPM, 1, 6).toFixed(1);
    f.entrar = { passou, falta: +f.faixa.prazo.toFixed(1), dura: d, sim, votos: P.length, rever: s.frame + 12 * FPM };
    if (passou) s.emit('rule', n.quem, 'Quem usa o fundo ' + (f.id + 1) + ' combinou: se faltar comida por ' + round(f.entrar.falta) + ' min, partes iguais por ' + round(d) + ' min (' + sim + ' de ' + P.length + ' votos).', 1, f.x, f.y);
  }
  // Durante a entrada, a parte igual de cada bem: nem mais para quem tira muito, nem menos para quem estava barrado.
  function teto(s, a, f, r, stock) {
    if (!f.entrada || !on(s) || s.frame >= f.entrada.ate || !usa(a, f) || !s.econ.FOOD.includes(r)) return null; return clamp((stock[r] || 0) / max(1, usam(s, f).length) - Social.usedFund(s, a, f, r), 0, stock[r] || 0);
  }
  // ---------- viver ----------
  function minute(s) {
    if (!on(s)) return;
    for (const f of s.world.funds) {
      if (!f.built) { if (f.faixa) f.faixa = f.entrar = f.entrada = null; continue }
      const V = new Map(); for (const a of s.agents) if (usa(a, f)) { const o = vista(s, a, f); if (o) V.set(a, o) } const P = [...V.keys()], o = P.length ? [...V.values()].reduce((x, y) => y.t > x.t ? y : x) : null; if (!P.length && !f.entrada && !aberto(s, f)) continue;
      for (const a of P) if (sabe(a, FOGE)) viu(s, a, f, V.get(a)); const F = f.faixa; if (!F) continue; const q = o ? o.q : 0, jeito = o ? fora(F, q) : null; let n = aberto(s, f);
      for (const a of P) julga(s, a, f, V.get(a));
      if (P.length) { // só se sabe do fundo quando alguém olha
        if (jeito && F.fora?.jeito === jeito) { if (!n && s.frame - F.fora.t >= FPM) n = nasce(s, f, jeito, P, o) } else if (jeito) F.fora = { jeito, t: s.frame }; else F.fora = null;
        const dor = jeito === 'falta' && q < .3 && (P.some(a => a.energy < 30) || (f.attacks || 0) >= 1); if (dor && n?.tipo !== 'dor') { if (n) n.fim = s.frame; n = nasce(s, f, 'dor', P, o, 2) }
        if (n && (n.tipo === 'sobra' ? jeito !== 'sobra' : jeito !== 'falta')) { n.fim = s.frame; tally(s, 'resolveu'); tally(s, 'minutos', (s.frame - n.nasceu) / FPM); n = null }
        if (n) { n.visto = { ...o.v }; n.q = q; n.quando = o.t; if (n.nivel >= 1) for (const a of P) ouve(s, n, s.all[n.quem], a, true); if (n.nivel >= 2 && n.tipo !== 'sobra') votaEntrar(s, f, n, P) }
        if (f.entrar?.passou && !f.entrada && F.fora?.jeito === 'falta' && s.frame - F.fora.t >= f.entrar.falta * FPM) { f.entrada = { desde: s.frame, ate: s.frame + f.entrar.dura * FPM }; tally(s, 'entrada') }
      }
      if (n && n.tipo !== 'sobra' && n.nivel < 2 && s.frame >= n.sobe) { n.nivel++; n.sobe = s.frame + F.prazo * FPM; tally(s, 'subiu') }
      if (f.entrada && s.frame >= f.entrada.ate) { f.entrada = null; F.fora = null; tally(s, 'saida') } // para entrar de novo, a falta tem de durar de novo
    }
    // A olhada: rara, curta, sorteada entre quem sabe. Uma chance em dez por minuto, uma vez por dia no máximo.
    for (const f of s.world.funds) { if (!f.built || s.frame - (f.olhada ?? -1e9) < 5 * FPM) continue; const Q = usam(s, f).filter(a => sabe(a, OLHA)); if (Q.length && s.rng() < .1) { const a = Q[Math.floor(s.rng() * Q.length)]; a.fxOlhar = { fund: f.id, ate: s.frame + 3 * FPM }; f.olhada = s.frame; tally(s, 'sorteio') } }
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult) return; const c = t => ctx.work(t);
    const vontade = id => { const d = Tecnicas.DEFS.get(id), k = Tecnicas.ficha(a, id); return .15 * Tecnicas.sente(a, d) * (k?.palpite ?? .5) }; // a mesma conta de praticarTec
    if (a.fxViu) for (const [id, L] of a.fxViu) { const f = s.world.funds[id]; if (!f?.built || !sabe(a, FOGE)) continue; const x = costume(L); if (!x) continue; const F = f.faixa; if (F && (s.frame - F.desde < 12 * FPM || Math.abs(F.lo - x.lo) <= .3 * max(.5, F.lo))) continue;
      ctx.consider({ kind: 'riscarFaixa', site: f, t: .2 }, vontade(FOGE) - c(.2) - .5 * ctx.travel(f)) }
    if (a.fxOlhar) { const f = s.world.funds[a.fxOlhar.fund]; if (!f?.built || s.frame > a.fxOlhar.ate) a.fxOlhar = null; else ctx.consider({ kind: 'olhadaFundo', site: f, t: .2 }, vontade(OLHA) - c(.2) - .5 * ctx.travel(f)) }
    // Levar o aviso à casa de quem ainda não sabe: vale a comida que mais uma pessoa pode trazer, para mim e para quem vi com fome.
    if (s.faixaAvisos && typeof FundoVivido !== 'undefined' && FundoVivido.on(s)) for (const n of s.faixaAvisos.lista) {
      if (n.tipo === 'sobra' || !conta(s, n, a)) continue; const f = s.world.funds[n.fund]; if (!f?.built || !f.faixa) continue; let alvo = null, d = 1e9;
      for (const b of s.agents) if (b.cave && b.cave !== a.cave && cabe(s, n, a, b, f)) { const x = dist(a, b.cave); if (x < d) { d = x; alvo = b } } if (!alvo) continue;
      const boca = max(1, a.household || 1), h = s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock), m = max(1, usam(s, f).length), v = min(1, max(0, f.faixa.lo - n.q)) * FundoVivido.pesa(s, a, f, h, boca).fundo(n.q / m);
      ctx.consider({ kind: 'levarAviso', site: alvo.cave, aviso: n.id, t: .05 }, v - c(.05) - ctx.travel(alvo.cave));
    }
  }
  function finish(s, a, t) {
    if (!on(s)) return 0; const f = t.site;
    if (t.kind === 'riscarFaixa') { const x = costume(a.fxViu?.get(f.id)); if (!f.built || !x) return 0; f.faixa = { ...x, por: a.id, desde: s.frame, idas: a.fxViu.get(f.id).length, fora: null }; tally(s, 'faixa'); Tecnicas.usou(s, a, FOGE, t.t); a.detail = 'Riscou no fundo ' + (f.id + 1) + ' a faixa do costume.'; return 1 }
    if (t.kind === 'olhadaFundo') { a.fxOlhar = null; if (!f.built) return 0; if (typeof Relatos !== 'undefined') Relatos.observe(s, a, f, true); tally(s, 'olhada'); Tecnicas.usou(s, a, OLHA, t.t); a.detail = 'Contou os potes do fundo ' + (f.id + 1) + ' sem avisar.'; return 1 }
    const n = S(s).lista.find(x => x.id === t.aviso); if (!n || n.fim != null) return 0; let k = 0; const g = s.world.funds[n.fund];
    for (const b of s.agents) if (b !== a && dist(a, b) <= 65 && Lang.intel(a, b) >= .35 && cabe(s, n, a, b, g) && ouve(s, n, a, b)) k++;
    tally(s, 'levou'); if (sabe(a, FOGE)) Tecnicas.usou(s, a, FOGE, t.t); a.detail = k ? 'Levou o aviso do fundo a ' + k + (k > 1 ? ' pessoas.' : ' pessoa.') : 'Foi avisar e não achou ninguém.'; return k;
  }
  const label = (s, a, t) => t.kind === 'riscarFaixa' ? ['Riscando a faixa do costume', 'build'] : t.kind === 'olhadaFundo' ? ['Contando o fundo sem avisar', 'fund'] : ['Levando um aviso', 'visit'];
  // ---------- três números ----------
  // Comida por minuto de trabalho, de quem usa o fundo, nas tarefas anotadas há pouco.
  function tres(s, f) {
    if (typeof LivroTempo === 'undefined' || !LivroTempo.on?.(s) && s.cfg.livroTempo === 0 || !s.livro) return null; const U = new Set(usam(s, f).map(a => a.id)), P = new Map(); let faz = 0, q = 0;
    for (const e of s.livro.linhas) { if (!U.has(e.a) || !(e.q > 0)) continue; let x = 0; for (const k in e.bens || {}) if (s.econ.FOOD.includes(k)) x += e.bens[k]; if (!(x > 0)) continue; const r = P.get(e.a) || { q: 0, m: 0 }; r.q += e.q; r.m = max(r.m, x / max(30, e.q)); P.set(e.a, r); faz += x; q += e.q }
    if (P.size < 2) return null; const topo = max(...[...P.values()].map(r => r.m)); let hoje = 0; for (const r of P.values()) hoje += r.q * r.m; const u = FPM / q; hoje = max(hoje, faz); return { faz: faz * u, hoje: hoje * u, poderia: max(hoje, topo * q) * u };
  }
  function texto(s, f, fmt) {
    if (!on(s)) return []; const L = [], F = f.faixa, n = aberto(s, f), NIVEL = ['entre os próximos', 'com vigias e quem planeja', 'com todos'], T = tres(s, f);
    if (F) { L.push(['Faixa do costume', 'de ' + fmt(F.lo, 1) + ' a ' + fmt(F.hi, 1) + ' de comida']); L.push(['Aviso', n ? (n.tipo === 'sobra' ? 'sobra' : n.tipo === 'dor' ? 'acabou a comida' : 'falta') + ' · ' + NIVEL[n.nivel] : 'nenhum, está no costume']) }
    if (f.entrar?.passou) L.push(['Se faltar por ' + fmt(f.entrar.falta, 0) + ' min', f.entrada ? 'partes iguais agora, por mais ' + fmt(max(0, f.entrada.ate - s.frame) / FPM, 1) + ' min' : 'partes iguais por ' + fmt(f.entrar.dura, 0) + ' min']);
    if (F && T) L.push(['Aproveita do que já poderia', round(100 * T.faz / T.hoje) + '%'], ['Do que renderia como o melhor', round(100 * T.hoje / T.poderia) + '%']); return L;
  }
  const summary = s => { const o = {}; for (const k in s.tot || {}) if (k.startsWith('fx_')) o[k.slice(3)] = +s.tot[k].toFixed(2); return o };
  return { KINDS, on, costume, fora, viu, nasce, aberto, segura, culpa, fe, ouve, meet, entrou, julga, votaEntrar, teto, minute, options, finish, label, tres, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Faixa', ordem: 270, mod: Faixa });
