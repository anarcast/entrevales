/* descontos.js — Separar antes de repartir (RF-6, #723). Antes só havia a parte fixa de 10% para velhos e doentes (previdencia.js).
   Quem sentiu uma falta propõe separar uma parte do que ENTRA no fundo, com um tamanho; quem está junto do fundo vota; dali a REVISAO minutos a regra
   é posta de novo em votação e pode cair. Sete fins:
     semente (o que se planta) · conserto (madeira do depósito) · obra (madeira e pedra da obra comum) · seca (comida para quando faltar a muitos)
     · contas (quem planeja ou escreve o livro) · cuidado (velho, doente) · guarda (quem vigia).
   A parte separada é uma MARCA sobre o estoque (f.separado[fim][bem]): nada sai do lugar, e o livro de estoque não muda. Quem não é do fim não pode
   contar com ela (Social.allow); levar assim mesmo é saque, como já era. Espelho: quem é do fim tem direito a tirar, e quem deposita cumpre a parte.
   O VOTO compara o que a parte faria pelo fim, para mim e para quem conheço, com o que ela faria em casa (a curva de Economy.values). Nenhum tamanho
   vem pronto: sai do quanto a pessoa sentiu. A reunião toma tempo. Nada cria comida. Sem s.rng. cfg.descontos=0 desliga.
   Sentir: a.sentiu[fim], de 0 a 1, só pelo que aconteceu à pessoa; esquece. Medidas: s.tot.desc_voto, desc_adota, desc_cai, desc_separou, desc_usou_<fim>. */
var Descontos = (() => {
  'use strict';
  const { min, max, hypot, round } = Math, FPM = 120, CADA = 3, REVISAO = 12, KINDS = new Set(['buscarSemente']);
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.descontos !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['desc_' + k] = (t['desc_' + k] || 0) + n };
  const valor = h => .16 + 2.3 * Math.exp(-h / 2.8), FOME = valor(0) + 1; // a curva de Economy.values
  const comida = (s, a) => (s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock)) / max(1, a.household || 1);
  const semente = k => typeof Agro !== 'undefined' && Agro.CROPS ? !!Agro.CROPS[k] : k === 'g' || k === 'f';
  const frac = a => (typeof Health !== 'undefined' ? Health.sick(a) : 0) >= .3 || (a.pcd || 0) >= .3 || Life.senescence(a) >= .3;
  const escreve = (s, a, f) => s.cons?.F?.[f.id]?.planner === a.id || (s.knowledge?.records || []).some(r => r.kind === 'ledger' && r.fund === f.id && (r.author ?? r.holder) === a.id && !r.destroyed);
  const vigia = (a, f) => !!f.guards?.has(a);
  const papel = (s, a, f, p) => typeof PapelFundo !== 'undefined' && PapelFundo.tem(s, a, f, p);
  const FIM = {
    semente: { nome: 'semente para plantar', bem: (s, k) => semente(k), dono: () => false },
    conserto: { nome: 'madeira para o conserto', bem: (s, k) => k === 'w', dono: () => false },
    obra: { nome: 'material da obra comum', bem: (s, k) => k === 'w' || k === 's', dono: () => false },
    seca: { nome: 'reserva para quando faltar', bem: (s, k) => s.econ.FOOD.includes(k), dono: (s, a, f) => !!f.aflicao },
    contas: { nome: 'parte de quem cuida das contas', bem: (s, k) => s.econ.FOOD.includes(k), dono: (s, a, f) => escreve(s, a, f) },
    cuidado: { nome: 'parte de quem não pode trabalhar', bem: (s, k) => s.econ.FOOD.includes(k), dono: (s, a) => frac(a) },
    guarda: { nome: 'parte de quem vigia', bem: (s, k) => s.econ.FOOD.includes(k), dono: (s, a, f) => vigia(a, f) || papel(s, a, f, 'guarda') },
    // Só entram na votação com papelfundo.js ligado (#727).
    forja: { nome: 'parte de quem trabalha na oficina', bem: (s, k) => s.econ.FOOD.includes(k), dono: (s, a, f) => papel(s, a, f, 'forja') },
    rito: { nome: 'parte de quem conduz o rito', bem: (s, k) => s.econ.FOOD.includes(k), dono: (s, a, f) => papel(s, a, f, 'rito') },
    luta: { nome: 'parte de quem está na tropa', bem: (s, k) => s.econ.FOOD.includes(k), dono: (s, a, f) => papel(s, a, f, 'luta') }
  }, FINS = ['semente', 'conserto', 'obra', 'seca', 'contas', 'cuidado', 'guarda'];
  const fins = s => typeof PapelFundo !== 'undefined' && PapelFundo.on(s) ? [...FINS, ...PapelFundo.fins(s)] : FINS;
  const usam = (s, f) => s.agents.filter(a => !a.dead && a.adult && (a.fund === f.id || f.group >= 0 && a.group === f.group));
  // ---------- a marca ----------
  const marcado = (f, k) => { let n = 0; for (const t in f.separado || {}) n += f.separado[t][k] || 0; return n };
  const tem = (f, fim, k) => f?.separado?.[fim]?.[k] || 0;
  function entrou(s, f, k, q) {
    if (!on(s) || !f.desconto) return; const L = fins(s).filter(t => f.desconto[t] && FIM[t].bem(s, k)); if (!L.length) return;
    const soma = L.reduce((v, t) => v + f.desconto[t].parte, 0), esc = soma > 1 ? 1 / soma : 1;
    for (const t of L) { const x = q * f.desconto[t].parte * esc, S = (f.separado ??= {})[t] ??= {}; S[k] = (S[k] || 0) + x; tally(s, 'separou', x) }
  }
  // O estoque com que 'a' pode contar: tudo menos o que está separado para outros.
  function livre(s, a, f, stock) {
    if (!on(s) || !f.separado) return stock; let r = null;
    for (const t in f.separado) { if (FIM[t].dono(s, a, f)) continue; for (const k in f.separado[t]) if (f.separado[t][k] > 1e-9) { r ??= { ...stock }; r[k] = max(0, (r[k] || 0) - f.separado[t][k]) } }
    return r || stock;
  }
  function gasta(s, f, fim, k, q) { const S = f.separado?.[fim]; if (!S || !(S[k] > 0)) return 0; const x = min(S[k], q); S[k] -= x; if (S[k] < 1e-9) delete S[k]; tally(s, 'usou_' + fim, x); return x }
  // Depois de uma retirada: o que passou do que era livre sai da marca de quem tirou.
  function saiu(s, a, f, k) {
    if (!on(s) || !f.separado) return; let falta = marcado(f, k) - (f.stock[k] || 0); if (falta <= 1e-9) return;
    for (const t of fins(s)) if (falta > 1e-9 && FIM[t].dono(s, a, f)) falta -= gasta(s, f, t, k, falta);
  }
  // Estrago e saque também levam a parte separada: a marca nunca passa do que existe.
  function ajusta(f) { for (const t in f.separado || {}) for (const k in f.separado[t]) { const m = marcado(f, k), h = max(0, f.stock[k] || 0); if (m > h + 1e-9) f.separado[t][k] *= h / m } }
  // ---------- sentir ----------
  function sentir(s, a) {
    const S = a.sentiu ??= {}, f = a.fund != null ? s.world.funds[a.fund] : null; for (const t in S) if ((S[t] *= .93) < .02) delete S[t];
    const dor = (t, q) => { if (q > 0) S[t] = min(1, (S[t] || 0) + .12 * min(1, q)) };
    if (a.crops?.size && a.planted && ![...a.crops].some(k => s.econ.stock ? s.econ.stock(a, k) >= .3 : (a.stock[k] || 0) + (a.cave.stock[k] || 0) >= .3)) dor('semente', 1);
    dor('seca', comida(s, a) < .7 || a.energy < 45 ? 1 : max(a.dryWarn || 0, 0) * .5);
    if (frac(a)) dor('cuidado', comida(s, a) < 2 ? 1 : .4);
    if (f?.built) {
      if ((f.madeira ?? 1) < .6 && dist(a, f) < 300) dor('conserto', 1 - f.madeira);
      if (vigia(a, f)) dor('guarda', comida(s, a) < 2 ? 1 : .4); else dor('guarda', min(1, (f.attacks || 0) / 3) * .7);
      if (typeof PapelFundo !== 'undefined') for (const p of PapelFundo.fins(s)) if (papel(s, a, f, p)) dor(p, comida(s, a) < 2 ? 1 : .4);
      if (escreve(s, a, f)) dor('contas', comida(s, a) < 2 ? 1 : .5);
      if ((s.works || []).some(w => !w.dead && !w.done && w.fund === f.id && w.builders?.has(a.id) && s.frame - w.born > 2 * FPM)) dor('obra', 1);
    }
  }
  // ---------- propor e votar ----------
  function voto(s, v, f, t, quem) {
    const w = (s.cfg.altruism ?? 1) * (v.solidarity ?? .5), meu = v.sentiu?.[t] || 0, dele = v === quem ? 0 : Social.rel(v, quem.id) * (quem.sentiu?.[t] || 0);
    const volta = typeof FundoVivido !== 'undefined' && FundoVivido.on(s) ? FundoVivido.conta(s, v, f).chance : .4; // sem separar, só parte voltaria para mim
    return (meu + w * dele) * FOME - volta * valor(comida(s, v));
  }
  function reuniao(s, f) {
    const M = usam(s, f), P = M.filter(a => !a.dentro && dist(a, f) < 260); if (P.length < max(3, .4 * M.length)) return; const D = f.desconto || {};
    // Primeiro o que venceu; senão, a falta mais sentida que ainda não tem parte.
    const F = fins(s); let t = F.find(x => D[x] && s.frame >= D[x].rever), quem = null; const sente = (a, x) => a.sentiu?.[x] || 0;
    if (t) quem = P.reduce((x, y) => sente(y, t) > sente(x, t) ? y : x);
    else { let m = .3; for (const a of P) for (const x of F) if (!D[x] && sente(a, x) > m && !(f.recusou?.[x] > s.frame)) { m = sente(a, x); t = x; quem = a } }
    if (!t) return;
    const parte = round(20 * clamp(.05 + .3 * sente(quem, t), .05, .35)) / 20, sim = P.filter(v => voto(s, v, f, t, quem) > 0).length; tally(s, 'voto');
    for (const a of P) a.busyUntil = max(a.busyUntil || 0, s.frame + 20); // a reunião toma tempo
    const passou = sim * 2 > P.length, tinha = D[t], diz = x => s.emit('rule', quem.id, 'Quem usa o fundo ' + (f.id + 1) + ' ' + x + ' (' + sim + ' de ' + P.length + ' votos).', 1, f.x, f.y);
    if (passou) { (f.desconto ??= {})[t] = { parte, por: quem.id, sim, votos: P.length, desde: tinha?.desde ?? s.frame, rever: s.frame + REVISAO * FPM }; tally(s, 'adota'); if (!tinha || tinha.parte !== parte) diz('combinou separar ' + round(100 * parte) + '% para ' + FIM[t].nome) }
    else if (tinha) { delete f.desconto[t]; if (f.separado) delete f.separado[t]; tally(s, 'cai'); diz('deixou de separar ' + FIM[t].nome) } // o que restava volta a ser de todos
    else (f.recusou ??= {})[t] = s.frame + REVISAO * FPM / 2;
  }
  function minute(s) {
    if (!on(s)) return; const m = round(s.frame / FPM); for (const a of s.agents) if (a.adult && !a.dead) sentir(s, a);
    for (const f of s.world.funds) {
      if (!f.built) { if (f.desconto || f.separado) f.desconto = f.separado = f.recusou = null; continue }
      if (f.desconto?.seca) { const U = usam(s, f), mal = U.filter(a => comida(s, a) < .7 || a.energy < 45).length; f.aflicao = U.length > 0 && mal * 3 >= U.length } else f.aflicao = false;
      if ((m + f.id) % CADA === 0) reuniao(s, f); ajusta(f);
    }
  }
  // ---------- usar ----------
  // Semente: quem sabe plantar, quer e não tem busca a parte do fundo, pelo valor da roça que ela permite (agro.js usa a mesma conta).
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.fund == null || !a.crops?.size || typeof Agro === 'undefined' || !Agro.CROPS) return;
    const f = s.world.funds[a.fund]; if (!f?.built || !f.separado?.semente) return; const E = s.econ, st = k => (a.stock[k] || 0) + (a.cave.stock[k] || 0);
    if ([...a.crops].some(k => Agro.CROPS[k] && st(k) >= Agro.CROPS[k].seed)) return;
    for (const k of a.crops) {
      const C = Agro.CROPS[k], q = min(tem(f, 'semente', k), 3 * (C?.seed || 0)); if (!C || q < C.seed * .9) continue; const n = q / C.seed, exp0 = n * C.y * (a.seedQ?.[k] || 1) * (ctx.V[k] || .3) * .55 * (s.cfg.prodG ?? 1);
      const v = (s.cfg.rocaK ?? .75) * max(1.2 * Math.log1p(exp0), .8 * exp0) / (1 + ctx.food / (s.cfg.rocaSac ?? 14)) * Valor.desconto(s, a, 5.5 / (C.speed * max(.1, s.cfg.growth ?? 1))) - ctx.work(.1) - ctx.work(.3 + .13 * n) - ctx.travel(f);
      ctx.consider({ kind: 'buscarSemente', site: f, r: k, n: q, t: .1 }, v);
    }
  }
  function finish(s, a, t) {
    const f = t.site; if (t.kind !== 'buscarSemente' || !on(s) || !f?.built) return 0; const x = min(t.n, tem(f, 'semente', t.r), f.stock[t.r] || 0, max(0, s.econ.hand(a) - s.econ.load(a.stock))); if (x < .05) return 0;
    const g = s.econ.draw(f.stock, t.r, x); a.stock[t.r] = (a.stock[t.r] || 0) + g; s.acc.flows.common += g; gasta(s, f, 'semente', t.r, g); Social.take(s, a, f, t.r, g, true); a.detail = 'Buscou semente na parte separada do fundo ' + (f.id + 1) + '.'; return g;
  }
  const label = () => ['Buscando semente no fundo', 'plant'];
  // Conserto: a madeira separada substitui a de quem conserta. Devolve quanto pagou.
  function madeira(s, f, n) { if (!on(s) || tem(f, 'conserto', 'w') < n || (f.stock.w || 0) < n) return 0; const x = s.econ.draw(f.stock, 'w', n); gasta(s, f, 'conserto', 'w', x); return x }
  const texto = (s, f) => fins(s).filter(t => f.desconto?.[t]).map(t => ({ nome: FIM[t].nome, parte: f.desconto[t].parte, tem: Object.values(f.separado?.[t] || {}).reduce((v, x) => v + x, 0), votos: f.desconto[t].sim + ' de ' + f.desconto[t].votos }));
  function summary(s) { const o = {}; for (const k in s.tot || {}) if (k.startsWith('desc_')) o[k.slice(5)] = +s.tot[k].toFixed(2); o.fundos = s.world.funds.filter(f => f.built && f.desconto && Object.keys(f.desconto).length).map(f => Object.entries(f.desconto).map(([t, d]) => t + ' ' + round(100 * d.parte) + '%').join(' + ')); return o }
  return { KINDS, FIM, on, entrou, livre, saiu, tem, gasta, madeira, voto, reuniao, sentir, minute, options, finish, label, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Descontos', ordem: 265, mod: Descontos });
