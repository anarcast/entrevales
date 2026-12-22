/* Sonda da bateria única (docs/planos/PLANO_BATERIA_UNICA.md, seção 3). Carregada por censo-mecanicas.cjs com {"extra":true}.
   Só lê: não usa s.rng nem altera o estado. TROCAS põe chamadas de observação em pontos exatos do motor, só em memória;
   cada trecho tem de aparecer uma única vez, senão a partida nem começa. SOMBRA confere três atalhos de desempenho (#183).
   Unidades: tempo em minutos simulados; comida em unidades de alimento (quantidade × valor alimentar do bem). */
'use strict';
const TROCAS = [
  ['a.production=bag();', 'globalThis.__S.turno(a);a.production=bag();'],
  ['a.ate=ate;m.need+=need;', 'globalThis.__S.comeu(a,ate);a.ate=ate;m.need+=need;'],
  ['got=loot;a.stock[t.r]+=loot;m.flows.raid+=loot;', 'globalThis.__S.furto(s,a,obj,t.r,loot);got=loot;a.stock[t.r]+=loot;m.flows.raid+=loot;'],
  ['Moagem.yieldMul(s,a,r):1));r.uses++;', 'Moagem.yieldMul(s,a,r):1));globalThis.__S.oper(s,a,t,r,n,scale);r.uses++;'],
  ['function propose(s,a,b,had=null,only=null){', 'function propose(s,a,b,had=null,only=null){globalThis.__S.negocia(s,a,b);'],
  ["else{m.flows[p.flow||'gift']+=x;", "else{m.flows[p.flow||'gift']+=x;globalThis.__S.deu(a,p.to,r,x);"],
  ["if(received>EPS)addDefer(b,a,'partilha',.35*credit*received/.8);", "if(received>EPS){globalThis.__S.partilhou(a,b,received,mine);addDefer(b,a,'partilha',.35*credit*received/.8)}"]
];
const DIR = '(typeof Conduct!==\'undefined\'?Conduct.pactPreference(s,a,b,d.kind)+Conduct.pactPreference(s,b,a,d.kind):0)+(R?R.partner(s,a,b)+R.partner(s,b,a):0)';
const SOMBRA = [
  ['X=X||pactRel(s,me,peer);', "if(X)globalThis.__S.cmp('pactRel',X,pactRel(s,me,peer));X=X||pactRel(s,me,peer);"],
  ['const directive=dirMemo??=' + DIR + ';', 'const reuso=dirMemo!=null,directive=dirMemo??=' + DIR + ";if(reuso)globalThis.__S.cmp('dirMemo',directive," + DIR + ');'],
  ['if(Math.abs(a.x-d.x)>900||Math.abs(a.y-d.y)>900)continue;', "if(Math.abs(a.x-d.x)>900||Math.abs(a.y-d.y)>900){globalThis.__S.cmp('deposits',true,dist(a,d)>900);continue}"]
];
// Pares de metas contraditórias (#50), fixados antes da bateria: as duas pedem o mesmo recurso para fins opostos.
const CONTRARIAS = [['survive', 'share'], ['survive', 'rite'], ['survive', 'publicWork'], ['share', 'exchange'], ['protectSacra', 'exchange']];
const FPM = 120, LIM = 5000, r2 = x => Math.round((+x || 0) * 100) / 100, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const faixa = i => i < 6 ? '0-5' : i < 15 ? '6-14' : i < 40 ? '15-39' : i < 60 ? '40-59' : '60+';
const nums = o => { const r = {}; for (const k in o || {}) if (typeof o[k] === 'number' && Number.isFinite(o[k])) r[k] = +o[k].toFixed(4); return r };
const quant = (L, p) => { if (!L.length) return null; const v = [...L].sort((x, y) => x - y); return r2(v[Math.min(v.length - 1, Math.floor(p * v.length))]) };
const media = L => L.length ? L.reduce((v, x) => v + x, 0) / L.length : 0;

function criar(Motor) {
  let s = null, cortou = false, prep = true, par = null, janela = novaJanela();
  const ev = [], serie = [], porMin = [], sombra = {}, tec = {}, insumos = {}, moido = {}, bens = {}, precos = {}, idade = {}, filhos = {}, neg = {}, estadoAnt = {};
  const casa = new Map(), pos = new Map(), marcas = new Map(), prontas = new Map(), guerras = new Map(), regimeF = new Map(), fundoMin = { total: 0, comFundo: 0 }, vinc = {};
  function novaJanela() { return { tempo: {}, lavoura: {}, deu: {}, furtos: 0, furtado: 0, prod: 0, estrago: 0, perda: 0, comido: 0, nasc: 0, mortes: {}, err: {}, casaP: new Map(), casaC: new Map(), plantou: 0, colheu: 0 } }
  const reg = o => { if (ev.length < LIM) ev.push(o); else cortou = true };
  const food = k => s?.econ?.GOODS?.[k]?.food || 0, comidaDe = o => { let v = 0; for (const k of s.econ.FOOD) v += (o?.[k] || 0) * food(k); return v };
  const id = a => idade[faixa(a.age)] ??= { pessoaMin: 0, producao: 0, consumo: 0, dado: 0, recebido: 0, larDado: 0, larRecebido: 0, doFundo: 0, cuidadoMin: 0 };
  // Tudo o que a pessoa sabe, com os mesmos nomes de Descoberta.learned: receita, obra:<tipo>, dev:<aparelho>.
  const sabe = a => [...(a.tech || []), ...[...(a.designs || [])].map(k => 'obra:' + k), ...[...(a.devKnow || [])].map(k => 'dev:' + k)];
  const vivosAntes = new Set(), mortesEstacao = {};
  const S = {
    ligar(x) { s = x; prep = false; for (const a of s.agents) { casa.set(a.id, a.cave); pos.set(a.id, [a.x, a.y]) } },
    // ---- chamadas de dentro do motor ----
    turno(a) { if (!s) return; let v = 0; for (const k of s.econ.FOOD) v += Math.max(0, a.production[k] || 0) * food(k); if (v > 0) { id(a).producao += v; janela.prod += v; janela.casaP.set(a, (janela.casaP.get(a) || 0) + v) } },
    comeu(a, v) { if (!s || !(v > 0)) return; id(a).consumo += v; janela.comido += v; janela.casaC.set(a, (janela.casaC.get(a) || 0) + v);
      if (!a.adult) { const f = filhos[a.id] ??= { mae: a.mother ?? null, pai: a.father ?? null, consumo: 0, minutos: 0 }; f.consumo += v } },
    deu(a, b, k, x) { if (!s || !b || a === b || b.kind === 'fund' || b.age == null || a.age == null || !(x > 0)) return; const v = x * food(k); if (!(v > 0)) return;
      id(a).dado += v; id(b).recebido += v; const g = janela.deu[a.group] ??= {}; g[a.id] = (g[a.id] || 0) + v },
    partilhou(a, b, v, mine) { if (!s) return; id(b).doFundo += v; const g = janela.deu[a.group] ??= {}; g[a.id] = (g[a.id] || 0) + v * mine },
    furto(st, a, o, k, x) { if (!s) return; const vit = o.kind === 'agent' ? o : o.owner || null;
      let vigia = o.guards?.size || 0, fogo = false; for (const b of s.agents) if (b !== a && b.task?.kind === 'guard' && b.task.phase === 'work' && b.task.site && D(b.task.site, o) < 40) vigia++;
      for (const h of s.hearths || []) if (!h.dead && h.lit && D(h, o) < 120) { fogo = true; break }
      if (x > 0) { janela.furtos++; janela.furtado += x * (food(k) || 1) }
      reg({ t: s.tick, e: 'furto', bem: k, q: r2(x), de: o.kind, vit: vit?.id ?? o.id ?? null, gv: vit?.group ?? o.group ?? null, por: a.id, ga: a.group, vigia, fogo, noite: !!Motor.Life.isNight?.(s) }) },
    oper(st, a, t, r, n, scale) { const o = insumos[r.op] ??= { vezes: 0, min: 0, gasto: {}, feito: {} }; o.vezes++; o.min += t.t || 0; o.feito[r.out] = (o.feito[r.out] || 0) + n;
      r.ins.forEach((k, i) => { if (r.keep.includes(i)) return; o.gasto[k] = (o.gasto[k] || 0) + (st.econ.unit?.(k) ? Math.ceil(r.amt[i] - 1e-9) : r.amt[i] * scale) });
      if (r.op === 'moer') { const u = t.mill?.w?.uid || 'mao'; const m = moido[u] ??= { vezes: 0, n: 0, min: 0 }; m.vezes++; m.n += n; m.min += t.t || 0 } },
    negocia(st, a, b) { if (!s) return; const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const posto = (s.pol?.markets || []).some(k => D(k, m) < 200) || (s.works || []).some(w => w.done && w.type === 'casacomercio' && D(w, m) < 200), casaT = (s.arch?.houses || []).some(h => !h.dead && D(h, m) < 650);
      par = (posto ? 'posto' : 'longe') + (casaT ? '+registro' : ''); const o = neg[par] ??= { vezes: 0, custo: 0, custoN: 0, desenhos: 0, aceitos: 0 }; o.vezes++ },
    pacto(ok) { if (par) { const o = neg[par]; o.desenhos++; if (ok) o.aceitos++ } },
    aprendeu(st, a, i, origem) { const t = tec[i] ??= { prim: st.tick || 0, vias: {}, perdida: null }; t.vias[origem] = (t.vias[origem] || 0) + 1; t.perdida = null },
    cmp(k, x, y) { const o = sombra[k] ??= { n: 0, dif: 0 }; o.n++; if (JSON.stringify(x) !== JSON.stringify(y)) { o.dif++; o.ex ??= [x, y] } },
    // ---- chamadas do censo ----
    quadro() {
      for (const t of s.tokens || []) { const q = marcas.get(t.id); if (q === undefined) { marcas.set(t.id, { h: t.holder, d: t.dead, n: 0 }); reg({ t: s.tick, e: 'marca', id: t.id, de: t.issuer, para: t.holder, v: r2(t.value), como: 'emitida' }) }
        else if (q.d) continue; else if (t.dead) { q.d = true; reg({ t: s.tick, e: 'marca', id: t.id, de: q.h, para: t.issuer, como: 'encerrada', passagens: q.n }) }
        else if (t.holder !== q.h) { q.n++; reg({ t: s.tick, e: 'marca', id: t.id, de: q.h, para: t.holder, como: 'passada', passagens: q.n }); q.h = t.holder } }
      if (s.frame % 30) return;
      for (const a of s.agents) vivosAntes.add(a);
      for (const a of vivosAntes) if (a.dead) { const e = mortesEstacao[["primavera","verão","outono","inverno"][Math.floor((a.diedAt / FPM / 36 % 1) * 4)]] ??= {}; e[a.cause] = (e[a.cause] || 0) + 1; vivosAntes.delete(a) }
      for (const a of s.agents) {
        const t = a.task, k = !t ? 'parado' : t.kind === 'process' ? 'process:' + (t.recipe?.op || '?') : t.kind; janela.tempo[k] = (janela.tempo[k] || 0) + .25; id(a).pessoaMin += .25;
        if (!a.adult) { const f = filhos[a.id]; if (f) f.minutos += .25; if (k === 'follow' && t.site?.age != null) id(t.site).cuidadoMin += .25; continue }
        if (k === 'cuidar') id(a).cuidadoMin += .25;
        if (a.group >= 0 && /^(plant|harvest|muster|march|raid|assault)$/.test(k)) { const g = janela.lavoura[a.group] ??= {}; g[k] = (g[k] || 0) + .25 }
        const rg = a.enforcer != null || (s.est?.states || []).some(z => !z.dead && z.groups.has(a.group)) ? 'estado' : a.group < 0 ? 'sem grupo' : 'grupo:' + (a.fund != null && s.cons?.F?.[a.fund]?.regime || 'sem fundo');
        const e = janela.err[rg] ??= { min: 0, dist: 0, mudou: 0 }, q = pos.get(a.id); e.min += .25; if (q) e.dist += Math.hypot(a.x - q[0], a.y - q[1]); pos.set(a.id, [a.x, a.y]);
        if (casa.has(a.id) && casa.get(a.id) !== a.cave) { e.mudou++; vinc[a.id] = (vinc[a.id] || 0) + 1 } casa.set(a.id, a.cave);
      }
    },
    minuto() {
      const m = s.stats || {};
      for (const c of ['produced', 'input', 'eaten', 'spoiledBag', 'lost']) for (const k in m[c] || {}) if (m[c][k]) { const b = bens[k] ??= {}; b[c] = (b[c] || 0) + m[c][k] }
      for (const k of s.econ.FOOD) { janela.estrago += (m.spoiledBag?.[k] || 0) * food(k); janela.perda += (m.lost?.[k] || 0) * food(k) }
      janela.nasc += m.births || 0; janela.plantou += m.planted || 0; janela.colheu += m.harvested || 0; for (const k in m.deathCauses || {}) janela.mortes[k] = (janela.mortes[k] || 0) + m.deathCauses[k];
      for (const k in s.prices || {}) for (const p of s.prices[k]) if (p.frame > (precos.f || 0)) { const o = precos[k] ??= { n: 0, soma: 0 }; o.n++; o.soma += p.p } precos.f = s.frame;
      let div = 0, marca = 0; for (const a of s.agents) { for (const x of a.debtTo?.values?.() || []) div += x; div += a.service?.debt || 0 } let divP = 0; for (const p of s.pacts) for (const d of p.unrepaired || []) divP += d.amount; for (const t of s.tokens || []) if (!t.dead) marca += t.value;
      const fg = {}; for (const f of s.world.funds) if (f.built) { const c = comidaDe(f.stock); fg[f.group] = r2((fg[f.group] || 0) + c); fundoMin.total++; const n = s.agents.filter(a => a.fund === f.id).length || 1; if (c / n >= .2) fundoMin.comFundo++ }
      porMin.push({ t: s.tick, pop: s.agents.length, fundos: fg, divida: r2(div), dividaPactos: r2(divP), marcas: r2(marca), servos: s.agents.filter(a => a.service).length, fugas: s.reg?.flights || 0, mudancas: Object.values(vinc).reduce((v, x) => v + x, 0), guerras: (s.pol?.wars || []).filter(w => !w.over).length });
      // Viradas institucionais: diferença de contadores de um minuto para o outro.
      const T = s.tot || {}, at = { jubileuTabuletas: T.regJubilees, jubileuGeral: s.reg?.jubilees, motim: T.estMutiny, queda: T.estFell, derrubado: T.estOverthrown, sucessao: T.estSuccession, secessao: T.estSecession, divisao: T.estSplit, estado: T.estFormed, servidao: s.reg?.debtBonds, sucessaoExercito: T.armSuccession };
      for (const k in at) { const d = (at[k] || 0) - (estadoAnt[k] || 0); if (d > 0) reg({ t: s.tick, e: k, n: d, perdoado: k === 'jubileuTabuletas' ? r2((T.regJubileeUnits || 0) - (estadoAnt.jub || 0)) : undefined, divida: r2(div + divP), fundos: fg }); estadoAnt[k] = at[k] || 0 } estadoAnt.jub = T.regJubileeUnits || 0;
      for (const w of s.pol?.wars || []) { let o = guerras.get(w);
        if (!o) { o = { fim: false, cont: { des: T.armDeserted || 0, mob: T.mobilDesertor || 0, fome: T.campFome || 0 } }; guerras.set(w, o); reg({ t: s.tick, e: 'guerra', como: 'início', a: w.a, b: w.b, desde: r2(w.since), rixa: r2(s.feuds.get(Motor.Social.key2(w.a, w.b))) }) }
        if (w.over && !o.fim) { o.fim = true; const B = (s.pol.blood || []).filter(b => (b.group === w.a && b.kgroup === w.b) || (b.group === w.b && b.kgroup === w.a)); reg({ t: s.tick, e: 'guerra', como: 'fim', a: w.a, b: w.b, dur: r2((w.endT ?? s.tick) - w.since), motivo: w.end, mortos: w.loss, saque: w.loot, tam: w.size, cansaco: w.cansaco, desertores: (T.armDeserted || 0) - o.cont.des + (T.mobilDesertor || 0) - o.cont.mob, fome: r2((T.campFome || 0) - o.cont.fome), devido: r2(B.reduce((v, b) => v + b.due, 0)), pago: r2(B.reduce((v, b) => v + b.paid, 0)) }) } }
      for (const w of s.works || []) if (w.done && !prontas.has(w.uid)) { prontas.set(w.uid, s.tick); const gente = [...(w.builders?.keys?.() || [])]; if (s.tick > 0) reg({ t: s.tick, e: 'obra', tipo: w.type, uid: w.uid, inicio: r2(w.born / FPM), fim: s.tick, gente: gente.length, coletiva: gente.length >= 2 }) }
      for (const f of s.world.funds) { const C = s.cons?.F?.[f.id]; if (!f.built || !C) continue; const v = regimeF.get(f.id); if (v !== undefined && v !== C.regime) reg({ t: s.tick, e: 'regime', fundo: f.id, de: v, para: C.regime }); regimeF.set(f.id, C.regime) }
      const sabem = new Set(); for (const a of s.agents) for (const i of sabe(a)) sabem.add(i); for (const i in tec) if (!sabem.has(i)) tec[i].perdida ??= s.tick;
    },
    lar() { // transferência dentro de casa: quem comeu mais do que produziu na janela recebeu de quem produziu mais do que comeu
      const g = new Map(); for (const a of new Set([...janela.casaP.keys(), ...janela.casaC.keys()])) { const d = (janela.casaP.get(a) || 0) - (janela.casaC.get(a) || 0); const o = g.get(a.cave) || []; o.push([a, d]); g.set(a.cave, o) }
      for (const L of g.values()) { const mais = L.filter(x => x[1] > 0).reduce((v, x) => v + x[1], 0), menos = -L.filter(x => x[1] < 0).reduce((v, x) => v + x[1], 0), x = Math.min(mais, menos); if (!(x > 1e-9)) continue; for (const [a, d] of L) if (d > 0) id(a).larDado += x * d / mais; else if (d < 0) id(a).larRecebido += x * -d / menos }
    },
    ponto(somas) {
      const al = s.agents, ad = al.filter(a => a.adult), J = janela; S.lar(); janela = novaJanela();
      let est = 0; for (const a of al) est += comidaDe(a.stock); for (const o of [...s.world.caves, ...s.world.camps]) est += comidaDe(o.stock); for (const f of s.world.funds) est += comidaDe(f.stock);
      const cre = {}; for (const a of ad) for (const k in a.instBelief || {}) { const c = cre[k.split(':')[0]] ??= { max: 0, soma: 0, n: 0 }, v = a.instBelief[k].s || 0; c.max = Math.max(c.max, v); c.soma += v; c.n++ } for (const k in cre) cre[k] = { max: r2(cre[k].max), media: r2(cre[k].soma / cre[k].n), n: cre[k].n };
      const metas = {}, contr = []; for (const g of [...s.groups.map(g => ['g' + g.id, ad.filter(a => a.group === g.id)]), ...(s.est?.states || []).filter(z => !z.dead).map(z => ['E' + z.id, ad.filter(a => z.groups.has(a.group))])]) { const [k, L] = g, c = {}; for (const a of L) if (a.ideologyGoal) c[a.ideologyGoal.kind] = (c[a.ideologyGoal.kind] || 0) + 1; metas[k] = c; for (const [x, y] of CONTRARIAS) if ((c[x] || 0) >= .25 * L.length && (c[y] || 0) >= .25 * L.length) contr.push([k, x, y]) }
      const traco = f => { const L = ad.map(f).filter(Number.isFinite), q1 = quant(L, .25), q3 = quant(L, .75), md = media(L); return { media: r2(md), dp: r2(Math.sqrt(media(L.map(x => (x - md) ** 2)))), q: [q1, quant(L, .5), q3], energiaBaixo: r2(media(ad.filter(a => f(a) <= q1).map(a => a.energy))), energiaAlto: r2(media(ad.filter(a => f(a) >= q3).map(a => a.energy))) } };
      const T = s.tot || {}, R = s.relig || {}, zonas = {}; for (const z of s.pl?.zones || []) if (!z.dead) zonas[z.use] = (zonas[z.use] || 0) + 1;
      const bm = {}; for (const g in J.deu) { const v = Object.values(J.deu[g]), t = v.reduce((x, y) => x + y, 0); if (t > 0) bm[g] = { parcela: r2(Math.max(...v) / t), total: r2(t), doadores: v.length } }
      for (const k in J.err) J.err[k] = { min: J.err[k].min, dist: r2(J.err[k].dist), porMin: r2(J.err[k].dist / Math.max(.25, J.err[k].min)), mudou: J.err[k].mudou };
      const hab = new Map(); for (const a of al) hab.set(a.cave, (hab.get(a.cave) || 0) + 1);
      serie.push({ t: s.tick, tot: nums(T), acc: nums(somas), vida: { pop: al.length, adultos: ad.length, energia: r2(media(al.map(a => a.energy))), nasc: J.nasc, mortes: J.mortes, estacao: s.climate?.season },
        comida: { estoque: r2(est), producao: r2(J.prod), comido: r2(J.comido), podridao: r2(J.estrago), outrasPerdas: r2(J.perda), mofo: r2(T.mofoPerda), roedor: r2(T.roedorPerda), furtos: J.furtos, furtado: r2(J.furtado) },
        tempo: J.tempo, lavoura: J.lavoura, plantou: J.plantou, colheu: J.colheu, abrigo: { maior: Math.max(0, ...hab.values()), acima10: [...hab.values()].filter(x => x > 10).length },
        fundos: s.world.funds.filter(f => f.built).map(f => { const C = s.cons?.F?.[f.id] || {}; return { id: f.id, g: f.group, comida: r2(comidaDe(f.stock)), usuarios: al.filter(a => a.fund === f.id).length, carga: r2(C.load), cap: r2(C.cap), tabuletas: C.tablets || 0, desvio: r2(C.skim), coesao: r2(C.cohesion), regime: C.regime ?? null, obras: (s.works || []).filter(w => w.done && D(w, f) < 200).length } }),
        bigman: bm, obras: { prontas: (s.works || []).filter(w => w.done).length, abertas: (s.works || []).filter(w => !w.done).length }, plano: { zonas, dentro: s.pl?.stats?.in || 0, fora: s.pl?.stats?.out || 0, planejadores: s.groups.filter(g => g.planner != null).length, estradas: s.pl?.roads?.length || 0, monumentos: (s.pl?.monuments || []).filter(m => m.built).length },
        regimes: { grupos: s.groups.map(g => ({ id: g.id, n: g.members.length, modos: Object.fromEntries(Object.entries(g.gov || {}).map(([k, v]) => [k, v.mode])), estado: (s.est?.states || []).find(z => !z.dead && z.groups.has(g.id))?.origin || null })), fundos: Object.fromEntries(s.world.funds.filter(f => f.built).map(f => [f.id, s.cons?.F?.[f.id]?.regime ?? null])) },
        crenca: { inst: cre, marcasVivas: (s.tokens || []).filter(t => !t.dead).length, honradas: somas.redeemed || 0, calotes: somas.defaults || 0 }, errancia: J.err,
        relig: { tradicoes: R.list?.length || 0, entidades: R.deities?.length || 0, templos: (s.temples || []).length, ...nums(R.stats), moral: s.moral ? { lista: s.moral.list?.length || 0, ...nums(s.moral.stats) } : null, regrasEco: s.rules.filter(r => /eco|lowfish|replant|fish|tree|sacr/i.test(r.kind)).length },
        metas: { porDono: metas, contraditorias: contr }, tracos: { punidor: traco(a => a.reg?.punisher), egoismo: traco(a => 1 - (a.strategy?.coop ?? NaN)) },
        moinhos: (s.works || []).filter(w => w.type === 'moinho').map(w => ({ uid: w.uid, fonte: 'agua', x: w.x, y: w.y, dono: w.owner ?? (w.fund != null ? 'fundo' + w.fund : null), pronto: w.done, parado: !!w.quebrado, corte: r2(w.corte ?? 1), madeira: r2(w.madeira ?? 1), taxa: [...(w.moagem?.values?.() || [])].map(c => r2(c.rate)), moido: r2(moido[w.uid]?.n) })), corpoMoer: { carga: r2(media(ad.map(a => a.cargaMoer || 0))), areia: r2(media(ad.map(a => a.areia || 0))), dentes: r2(media(ad.map(a => a.dentes || 0))) } });
    },
    fim() {
      const h = s.history.slice(-15), soma = k => h.reduce((v, x) => v + (x.flows?.[k] || 0), 0), canais = Object.keys(s.stats?.flows || {}), circ = canais.filter(k => k !== 'own').reduce((v, k) => v + soma(k), 0) || 1, cv = Object.values(h.at(-1)?.prices || {}).map(x => x.cv);
      const conv = cv.length ? Math.max(0, 1 - media(cv)) : 0, painel = Math.min(1, (soma('trade') + 2 * soma('teach')) / circ * 1.5 * (.4 + .6 * conv)); let sis = null; try { sis = Motor.Conselhos.system(s) } catch (e) { sis = { erro: String(e) } }
      const vol = Object.values(sis?.share || {}).length ? s.cons?.flowTot || {} : {}, tot = Object.values(vol).reduce((v, x) => v + x, 0) || 1; const sabem = {}; for (const a of s.agents) for (const i of sabe(a)) sabem[i] = (sabem[i] || 0) + 1;
      for (const o of Object.values(idade)) for (const k in o) o[k] = r2(o[k]); for (const o of Object.values(insumos)) { o.min = r2(o.min); for (const c of [o.gasto, o.feito]) for (const k in c) c[k] = +c[k].toFixed(3) } delete precos.f;
      return { mercadoPainel: r2(painel), mercadoCirculacao: sis?.share?.mercado ?? null, mercadoComProducaoPropria: r2((sis?.volumes?.mercado || 0) / tot), canais: nums(vol), sistema: sis?.erro ? sis : { share: sis?.share, volumes: sis?.volumes, geral: sis?.geral, intermediacao: sis?.intermediacao, credito: sis?.credito }, idade, filhos: Object.values(filhos).map(f => ({ ...f, consumo: r2(f.consumo) })), insumos, bens: Object.fromEntries(Object.entries(bens).map(([k, v]) => [k, nums(v)])),
        precos: Object.fromEntries(Object.entries(precos).map(([k, v]) => [k, { n: v.n, media: r2(v.soma / v.n) }])), moagem: moido, negociacao: neg, mortesEstacao, cardumes: s.world.deposits.filter(d => d.res === 'p').map(d => ({ agua: d.water ?? null, frac: r2(d.stock / d.max), usado: !!(s.tech.devices || []).some(q => !q.dead && q.dep === d) })), fundoMin, tecnicas: Object.fromEntries(Object.entries(tec).map(([i, t]) => [i, { ...t, sabem: sabem[i] || 0 }])), manuais: (s.arch?.houses || []).flatMap(h => (h.manuals || []).map(m => ({ casa: h.id, tec: m.recipe, t: r2(m.born / FPM), destruido: !!m.destroyed }))),
        obras: (s.works || []).map(w => ({ tipo: w.type, uid: w.uid, dono: w.owner != null ? 'p' + w.owner : w.group != null ? 'g' + w.group : w.fund != null ? 'f' + w.fund : null, inicio: r2(w.born / FPM), fim: prontas.get(w.uid) ?? null, gente: w.builders?.size || 0 })),
        tradicoes: (s.relig?.list || []).map(t => ({ id: t.id, nome: t.name, n: Array.isArray(t.members) ? t.members.length : t.members?.size ?? t.members ?? t.n ?? t.size ?? null, pais: t.parents?.length || 0, forma: nums(t.centroid) })), estados: (s.est?.states || []).map(z => ({ id: z.id, origem: z.origin, desde: r2(z.born / FPM), morto: !!z.dead, saldo: r2(z.collected - z.paid) })), guerras: (s.pol?.warLog || []) };
    },
    saida() { return { serie, porMin, fim: S.fim(), eventos: ev, eventosCortados: cortou, sombra } }
  };
  const troca = (M, k, antes) => { const f = M?.[k]; if (typeof f !== 'function') throw new Error('sonda: função ausente ' + k); M[k] = function (...x) { antes(...x); return f.apply(this, x) } };
  troca(Motor.Regras, 'flow', (de, para, k, x) => S.deu(de, para, k, x));
  troca(Motor.Descoberta, 'learned', (st, a, i, origem = 'observacao') => S.aprendeu(st, a, i, origem));
  const tx = Motor.Regras.txCost; if (tx) Motor.Regras.txCost = function (...x) { const r = tx.apply(this, x); if (par) { neg[par].custo += (r?.a || 0) + (r?.b || 0); neg[par].custoN++ } return r };
  return S;
}
module.exports = { TROCAS, SOMBRA, CONTRARIAS, criar };
