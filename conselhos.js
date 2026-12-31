/* Conselhos: como os membros de um fundo comum coordenam produção e retirada.
   Nada é imposto. A cada poucos minutos os membros de um fundo podem fazer assembleia
   e cada um vota no regime que lhe dá maior valor esperado:
     livre  — regra de cota do fundo (social.js), sem coordenação;
     fichas — fichas de trabalho (Cockshott & Cottrell): cada minuto trabalhado vira ficha,
              a retirada custa o valor-trabalho do bem, um imposto fixo cobre quem não trabalha;
     plano  — planejador central eleito: balanço de materiais, harmonia H=1-1/(O/meta),
              ordena produzir o bem menos harmônico e raciona o estoque;
     jfi    — iteração participativa (Albert & Hahnel): preços indicativos, propostas de
              consumo e produção, ajuste pelo excesso de demanda; renda pela nota de esforço
              dada pelos colegas (média limitada).
   A assembleia só acontece com coesão e inteligibilidade mínimas. Capacidade informacional
   (laços face a face, língua comum, estradas, registros) contra tamanho dá a sobrecarga
   (Apolito/Seshat): reunião cara favorece delegar a um planejador, e o planejador sobrecarregado
   desvia sem ser notado (deriva autoritária). Testes de Mises: cfg.planAggregate (planejador vê
   só "comida") e cfg.planLag (dados atrasados). Fundos com laços fortes entre si se federam com
   delegado revogável. Fichas não são bens: nada aqui cria ou move estoque (contabilidade intacta).
   MOD do Economy: init, every10, minute. Ganchos em Social.allow/put/take e Estratos.productionPlans. */
const Conselhos = (() => {
  'use strict';
  const { min, max, abs, sqrt } = Math;
  const FPM = 120, eps = 1e-8;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
  const REG = ['livre', 'fichas', 'plano', 'jfi'];
  const NOME = { livre: 'acesso livre', fichas: 'fichas de trabalho', plano: 'planejador central', jfi: 'iteração participativa' };
  const IDLE = new Set(['sleep', 'rest', 'idle', 'eat', 'wander', 'flee', 'play', 'visit', 'talk', 'chat', 'court', 'home']);
  const reportsOn=s=>typeof Relatos!=='undefined'&&Relatos.on(s);
  const off = s => s.cfg.councils === 0 || s.cfg.councils === false;
  const writtenOn=s=>typeof ConselhosEscrita!=='undefined'&&ConselhosEscrita.on(s);
  const rel = (a, b) => (typeof Social !== 'undefined' && Social.rel) ? Social.rel(a, b.id) : (a.ties?.get(b.id) || 0);
  const intel = (a, b) => typeof Lang !== 'undefined' ? Lang.intel(a, b) : 1;

  function init(s) {
    s.cons = { F: {}, lambda: {}, flowTot: {}, rolesMin: {}, minutes: 0, moneyMin: 0, stats: { votes: 0, assemblies: 0, blocked: 0, noQuorum: 0, quiet: 0, switches: 0, to: { livre: 0, fichas: 0, plano: 0, jfi: 0 },
      recalls: 0, detected: 0, skim: 0, drift: 0, fed: 0, delegates: 0, jfiRounds: 0, jfiResidual: 0, tokens: 0, spent: 0, cross: 0, crossFee: 0,
      regimeMin: { livre: 0, fichas: 0, plano: 0, jfi: 0 }, hSum: 0, hN: 0, overloadAtPlano: [], orders: 0 } };
  }
  const C0 = (s, f) => s.cons.F[f.id] ??= { id: f.id, regime: 'livre', forced: false,
    since: s.frame, mem: new Set(), tokens: new Map(), pot: 0, drawnMin: new Map(), draw: {}, inflow: {}, price: {}, alloc: new Map(),
    work: new Map(), rating: new Map(), planner: null, tenure: 0, skimmed: 0, entrenched: false, hist: [], H: {}, fed: null, delegate: null,
    cap: 0, load: 0, cohesion: 0, intel: 0, lastVote: 0, prob: { freeRide: 0, hunger: 0, empty: 0 }, score: {}, base: null, shareDraw: new Map(), shareDep: new Map() };
  const of = (s, f) => s.cons?.F?.[f.id] || null;

  const experimentsOn=(s,C)=>s.cfg.regimePorBem!==0&&!C.forced;
  const permanentRegime=(s,C,k)=>experimentsOn(s,C)?C.goodRegimes?.[k]||C.regime:C.regime;
  function regimeFor(s,C,k){
    if(experimentsOn(s,C)&&C.trial?.good===k)return C.trial.regime;
    return permanentRegime(s,C,k);
  }
  function regimeKeys(s,f,C,ms,regime){
    const K=keysOf(s,f,ms,C);
    if(!experimentsOn(s,C))return C.regime===regime?K:[];
    const all=new Set([...K,...Object.keys(C.goodRegimes||{}),...(C.trial?[C.trial.good]:[])]);
    return [...all].filter(k=>regimeFor(s,C,k)===regime);
  }
  function every10(s) {
    if (off(s)) return;
    for (const a of s.agents) {
      if (a.dead || !a.adult) continue;
      a.cSamp = (a.cSamp || 0) + 1;
      if (a.task && !IDLE.has(a.task.kind)) a.cWork = (a.cWork || 0) + 1;
    }
  }

  // Valor-trabalho por bem (minutos de trabalho por unidade). Aproximação direta, sem insumos:
  // é justamente a cegueira para matéria escassa que Mises aponta.
  function labour(s) {
    const L = s.cons.lambda, hours = {}, units = {};
    for (const a of s.agents) {
      if (a.dead || !a.adult) continue;
      const w = a.cSamp ? (a.cWork || 0) / a.cSamp : 0;
      const P = a.minuteProd || {}, V = a.lastV || {};
      let tot = 0;
      for (const k in P) tot += P[k] * (V[k] || .5);
      if (tot <= eps) continue;
      for (const k in P) {
        if (P[k] <= eps) continue;
        hours[k] = (hours[k] || 0) + w * P[k] * (V[k] || .5) / tot;
        units[k] = (units[k] || 0) + P[k];
      }
    }
    for (const k in units) L[k] = .8 * (L[k] ?? hours[k] / units[k]) + .2 * clamp(hours[k] / units[k], .02, 20);
  }
  const lam = (s, k) => s.cons.lambda[k] ?? 1;

  function members(s, f) {
    const out = [];
    for (const a of s.agents) {
      if (a.dead || !a.adult) continue;
      const L = a.ledger?.[f.id];
      let dep = 0;
      if (L) for (const k in L.sum) dep += L.sum[k];
      if ((dep > .2 || a.fund === f.id) && s.world.reach(a.cave, f) < 560) out.push(a);
    }
    return out;
  }

  // Capacidade informacional: contatos face a face entre membros ponderados pela língua,
  // estradas e registros. Sobrecarga = tamanho / capacidade.
  function capacity(s, C, ms, f) {
    let deg = 0, rs = 0, it = 0, pairs = 0;
    for (const a of ms) for (const b of ms) {
      if (a === b) continue;
      const r = rel(a, b);
      if (r > .25) deg++;
      if (a.id < b.id) { rs += max(0, r); it += intel(a, b); pairs++ }
    }
    const N = ms.length;
    C.cohesion = pairs ? rs / pairs : 0;
    C.intel = pairs ? it / pairs : 1;
    const roads = min(8, s.stats?.roads || 0);
    let records = s.econ.GOODS.tb ? min(3, ms.reduce((v, a) => v + (a.stock.tb || 0) + (a.cave.stock.tb || 0), 0)) : 0;
    // #223.3: tabuletas guardadas numa casa de registros perto do fundo (registro.js) também aumentam a capacidade.
    if (s.cfg.councilRecords !== 0 && f) { let tb = 0; for (const h of s.arch?.houses || []) if (!h.dead && Math.hypot(h.x - f.x, h.y - f.y) < 650) tb += h.tablets || 0; C.tablets = tb; records = min(3, records + .25 * tb) }
    // Densidade de laços: num grupo pequeno todos se conhecem; num grande, a fração cai e a capacidade não acompanha o tamanho.
    const density = N > 1 ? deg / (N * (N - 1)) : 1;
    if(f&&typeof Knowledge!=='undefined'&&!(typeof EscritaRelatos!=='undefined'&&EscritaRelatos.on(s)))records+=min(2,Knowledge.accounting(s,f)*.5);
    C.cap = 4 + 8 * density * C.intel + .5 * roads + records;
    C.load = N / max(1, C.cap);
  }

  function keysOf(s, f, ms, C, observer=null) {
    const sc = {}, stock=reportsOn(s)?(observer?Relatos.stock(s,observer,f):Object.assign({},...ms.map(a=>Relatos.stock(s,a,f)))):f.stock;
    for (const k in stock) if (stock[k] > .05) sc[k] = stock[k];
    for (const k in C.draw) sc[k] = (sc[k] || 0) + 3 * C.draw[k];
    for (const a of ms) for (const k in a.rate || {}) if (a.rate[k] > .02) sc[k] = (sc[k] || 0) + a.rate[k];
    return Object.keys(sc).filter(k => s.econ.GOODS[k] && !s.econ.GOODS[k].inactive).sort((x, y) => sc[y] - sc[x]).slice(0, 8);
  }

  function harmony(s, f, C, K, observer=null) {
    const snap = reportsOn(s)?(observer?Relatos.stock(s,observer,f):{}):s.cfg.planLag > 0 && C.hist.length ? C.hist[max(0, C.hist.length - 1 - s.cfg.planLag)] : f.stock;
    const H = {};
    const food = s.econ.FOOD;
    if (s.cfg.planAggregate) {
      // Mises: o planejador vê só agregados. Toda comida vira uma conta.
      let O = 0, T = 0;
      for (const k of food) { O += (snap[k] || 0) + (C.inflow[k] || 0); T += 3 * (C.draw[k] || 0) }
      const h = 1 - 1 / max(.05, O / max(.5, T + .5));
      for (const k of K) if (food.includes(k)) H[k] = h;
    }
    for (const k of K) {
      if (H[k] != null) continue;
      const O = (snap[k] || 0) + (C.inflow[k] || 0), T = 3 * (C.draw[k] || 0) + .5;
      H[k] = 1 - 1 / max(.05, O / T);
    }
    return H;
  }

  function event(s, a, text) { s.events.push({ frame: s.frame, tick: s.tick, type: 'pact', agent: a?.id ?? -1, text }) }

  // Valor esperado de cada regime para um membro. Coordenar só rende quando há problema MEDIDO
  // (carona, fome com fundo vazio, ataques) e na proporção em que a pessoa depende do fundo.
  // Quem vive de ferramentas, terra, comércio ou patrão depende pouco e prefere autonomia.
  function utility(s, a, C, ms, ctx) {
    const dep = C.shareDep.get(a.id) || 0, drw = C.shareDraw.get(a.id) || 0;
    const work = (C.work.get(a.id) || 0) / max(.05, ctx.meanWork);
    const sol = clamp(a.solidarity ?? .5), share = a.cul?.[3] ?? .5;
    const own = Object.values(a.rate || {}).reduce((v, x) => v + x, 0);
    // Envolvimento: quem retira, quem deposita (e perde para o carona) e quem passa fome perto do fundo.
    const draws = clamp((C.drawAcc?.get(a.id) || 0) / max(eps, (C.drawAcc?.get(a.id) || 0) + own * 1.5));
    const hungry = a.energy < 30 ? .5 : 0;
    const reliance = clamp(max(draws, dep * ms.length * .5, hungry));
    const means = min(1, ((a.capital || 0) + (a.land || 0)) / 4);
    const market = typeof Estratos !== 'undefined' ? min(1, Estratos.views(s, a).reduce((v, r) => v + r.liquid, 0) / 2) : 0;
    const cand = ctx.cand, trust = cand ? (cand === a ? 1 : clamp(rel(a, cand) + .2)) : 0;
    // #223.3 (Graeber e Wengrow, sem regra sazonal): uma hora de assembleia custa mais a quem tem pouca comida em casa.
    // Na estação magra deliberar fica caro e plano/delegação ganham por conta própria; na fartura a assembleia sai barata.
    const bounded = s.cfg.councilBounded !== 0;
    const slack = bounded ? clamp((s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock)) / (1.5 * max(1, a.household || 1))) : 1;
    const meet = .02 * ms.length * (1 + C.load) ** 2 * (1 + 1.5 * (1 - slack));
    const abuse = (1 - trust) * min(1.5, C.load) * .3;
    const P = C.prob, known=reportsOn(s)?Relatos.report(a,'fundo:'+C.id):null;
    const need = P.hunger + (reportsOn(s)?(known&&Relatos.food(s,a,s.world.funds[C.id])<.3*ms.length?1:0):P.empty);
    const U = {
      livre: .2 * (1 - reliance) + .12 * (1 - sol) + .12 * means + .1 * market + .5 * max(0, drw - dep) + (a.service ? .1 : 0),
      fichas: reliance * (1.1 * P.freeRide * (dep >= drw ? 1 : .2) + .2 * max(0, work - 1)) + .06 * sol - .05 - .03 * C.load,
      plano: reliance * .9 * need * trust - abuse + (cand === a ? .15 + .1 * (1 - sol) : 0) - .05,
      jfi: reliance * (.6 * P.freeRide + .6 * need) + .06 * sol + .05 * share - meet - .04
    };
    // Sobrecarga sem escrita (#223.3): acima da capacidade cada um avalia pior (mais ruído) e se apoia no regime atual (tradição).
    const over = bounded ? max(0, C.load - 1) : 0;
    for (const k in U) U[k] += .8 * (C.score[k] || 0) + .04 * (1 + over) * (s.rng() - .5);
    U[C.regime] += .12 * (1 + over)+(typeof ReifyRegimes!=='undefined'?ReifyRegimes.changeCost(s,a,C,meet):0); // inércia e custo de mudar
    return U;
  }

  // RF-23 (#740): quem quer o cargo defende o assunto que mais sente, e cada um pesa o quanto sente o mesmo. cfg.politicaFundo=0: só prestígio e laço.
  const politica = s => s.cfg.politicaFundo !== 0 && typeof Objetivos !== 'undefined' && Objetivos.on(s), AGENDA = 4 * FPM;
  const pauta = a => { let k = null, v = .15; for (const t in a.viveu || {}) if (a.viveu[t] > v) { v = a.viveu[t]; k = t } return k };
  // Divergência: a maioria sente outra coisa que o planejador e prefere quem a defende; a troca não precisa de flagrante.
  // Regra sobre quem cuida: depois de um flagrante, a maioria pode pôr prazo no cargo. Vencido, outro assume (o espelho: alguém tem de assumir).
  const PRAZO = 10 * FPM;
  function rodizio(s, f, C, ms, P) {
    if (!C.prazo) {
      if (!C.grudged?.size || ms.filter(b => (b.traits?.discipline ?? .5) + (C.grudged.has(b.id) ? -1 : 0) > .4).length * 2 <= ms.length) return P;
      C.prazo = PRAZO; C.cargoDesde = s.frame; s.cons.stats.termRules = (s.cons.stats.termRules || 0) + 1;
      event(s, P, 'Fundo ' + f.id + ': depois do desvio, quem planeja passa a ter prazo.');
      return P;
    }
    if (s.frame - (C.cargoDesde ?? 0) < C.prazo) return P;
    C.cargoDesde = s.frame;
    const N = candidate(s, C, ms.filter(b => b !== P)); if (!N) return P;
    C.planner = N.id; C.tenure = 0; C.skimmed = 0; C.entrenched = false; s.cons.stats.termSwaps = (s.cons.stats.termSwaps || 0) + 1;
    event(s, N, 'Venceu o prazo de ' + P.name + ' no fundo ' + f.id + '; ' + N.name + ' passa a planejar.');
    return N;
  }
  function diverge(s, f, C, ms, P) {
    if (!politica(s)) return P;
    const R = rodizio(s, f, C, ms, P); if (R !== P || s.frame < (C.agendaEm ?? 0)) return R;
    C.agendaEm = s.frame + AGENDA;
    const N = candidate(s, C, ms), nova = N && pauta(N), velha = pauta(P);
    if (!N || N === P || !nova || nova === velha) return P;
    const querem = ms.filter(b => (b.viveu?.[nova] || 0) > (velha ? b.viveu?.[velha] || 0 : 0) + .1).length;
    if (querem * 2 <= ms.length) return P;
    C.planner = N.id; C.tenure = 0; C.skimmed = 0; C.entrenched = false; s.cons.stats.agendaSwaps = (s.cons.stats.agendaSwaps || 0) + 1;
    event(s, N, N.name + ' passou a planejar o fundo ' + f.id + ' no lugar de ' + P.name + ': ' + querem + ' de ' + ms.length + ' queriam cuidar de ' + Objetivos.ASSUNTO[nova].nome + '.');
    return N;
  }
  function candidate(s, C, ms) {
    let best = null, bv = -1;
    for (const a of ms) {
      let v = .4 * (a.civic || 0) + .3 * (a.tenure || 0) + .2 * (a.traits?.discipline ?? .5);
      for (const b of ms) if (b !== a) v += max(0, rel(b, a));
      const p = politica(s) && pauta(a);
      if (p) for (const b of ms) v += b.viveu?.[p] || 0;
      if (C.grudged?.has(a.id)) v *= .3;
      if (C.naoPlaneja && DoisCargos.fora(s, C, a)) v *= .3;
      if (v > bv) { bv = v; best = a }
    }
    return best;
  }

  // Bem-estar dos membros: comida em casa sobre o mínimo da família, mais o fundo por cabeça.
  function welfare(s, f, ms) {
    if (!ms.length) return 0;
    let w = 0;
    for (const a of ms) w += min(2, (s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock)) / (1.5 * max(1, a.household || 1)));
    return w / ms.length + min(1, s.econ.foodOf(f.stock) / ms.length);
  }

  function valley(s) {
    let w = 0, n = 0;
    for (const a of s.agents) if (a.adult && !a.dead) { w += min(2, (s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock)) / (1.5 * max(1, a.household || 1))); n++ }
    return n ? w / n : 0;
  }
  const fundReady = (s, f, ms) => typeof Reify === 'undefined' || Reify.gate(s, ms, 'fund:' + f.id);
  function assembly(s, f, C, ms) {
    const St = s.cons.stats;
    if (C.forced || ms.length < 3) return;
    if (C.cohesion < .25 || C.intel < .55) { St.blocked++; return }
    // Quórum: só decide quem está perto do fundo agora.
    const present = ms.filter(a => Math.hypot(a.x - f.x, a.y - f.y) < 260);
    if (present.length < max(3, .4 * ms.length)) { St.noQuorum++; return }
    const quorum = C.entrenched ? .65 : .55;
    let wMean = 0;
    for (const a of ms) wMean += C.work.get(a.id) || 0;
    const ctx = { meanWork: wMean / ms.length, cand: candidate(s, C, ms) };
    const tally = { livre: 0, fichas: 0, plano: 0, jfi: 0 };
    let W = 0, push = 0;
    const votes = [];
    // Portão de reificação (#212, SPEC §17): fichas, plano e jfi só entram na cabeça de quem já trata este fundo como
    // instituição real (a.instBelief['fund:id'] ≥ 0,55). Os outros comparam só o regime atual com o acesso livre.
    // cfg.reify=0 abre o portão para todos (como antes).
    const mature = fundReady(s, f, ms);
    const conceives = a => mature && (typeof Reify === 'undefined' || Reify.has(s, a, 'fund:' + f.id));
    for (const a of present) {
      const U = utility(s, a, C, ms, ctx);
      const opts = conceives(a) ? REG : REG.filter(r => r === 'livre' || r === C.regime);
      const top = opts.reduce((x, y) => U[y] > U[x] ? y : x);
      if (opts !== REG) St.gated = (St.gated || 0) + 1;
      push = max(push, U[top] - U[C.regime]);
      votes.push([a, top]);
    }
    // Alguém só convoca se a mudança vale mais que o tempo da reunião.
    if (push < .06) { St.quiet++; return }
    St.assemblies++;
    for (const [a, top] of votes) {
      const w = .3 + sqrt((C.shareDep.get(a.id) || 0) + (C.shareDraw.get(a.id) || 0));
      tally[top] += w; W += w; St.votes++;
    }
    const win = REG.reduce((x, y) => tally[y] > tally[x] ? y : x);
    if (win !== C.regime && tally[win] / W > quorum) {
      const old = C.regime;
      score(s, f, C, ms);
      C.regime = win; C.since = s.frame; C.base = welfare(s, f, ms); C.baseAll = valley(s); St.switches++; St.to[win]++;
      if (old === 'plano' && C.planner != null) { C.planner = null; C.entrenched = false }
      if (win === 'plano') { C.planner = ctx.cand?.id ?? null; C.tenure = 0; C.skimmed = 0; St.overloadAtPlano.push(+C.load.toFixed(2)) }
      if (win === 'fichas') for (const a of ms) if (!C.tokens.has(a.id)) C.tokens.set(a.id, 0);
      if (typeof FundoMostra !== 'undefined') FundoMostra.anota(s, C, { bem: null, regime: win, antes: old, por: present[0].id, votantes: present.length, adotado: true });
      const pl = win === 'plano' && ctx.cand ? ' · planejador: ' + ctx.cand.name : '';
      event(s, present[0], 'Assembleia do fundo ' + f.id + ' (' + present.length + ' de ' + ms.length + ' membros) trocou ' + NOME[old] + ' por ' + NOME[win] + pl + '.');
    }
  }
  // Avaliação pelo resultado: o regime que vigorou fica com a nota da mudança de bem-estar.
  function score(s, f, C, ms) {
    if (C.base == null || s.frame - C.since < 6 * FPM) return;
    // Contra o resto do vale: melhora que todos tiveram não conta a favor do regime.
    const d = welfare(s, f, ms) - C.base - (valley(s) - (C.baseAll ?? valley(s)));
    C.score[C.regime] = .5 * (C.score[C.regime] || 0) + .5 * clamp(d, -1, 1) * .5;
  }
  // Normalized availability and actual deliveries, compared with other goods of this fund.
  function goodOutcome(f,C,ms,k){
    const N=max(1,ms.length);
    let reserves=0;
    for(const a of ms)reserves+=Math.log1p(((a.stock[k]||0)+(a.cave.stock[k]||0))/max(1,a.household||1));
    return reserves/N+.5*Math.log1p((f.stock[k]||0)/N)
      +.25*Math.log1p((C.inflow[k]||0)/N)+.25*Math.log1p((C.draw[k]||0)/N);
  }
  // RF-9 (#726): a prova dura até ter havido entradas e saídas que dêem para comparar (teto de 18 min), e a regra adotada tem data para
  // rever, em que alguém precisa querer mantê-la. cfg.provaDura=0: prova de 6 min e regra sem data, como antes.
  const provaDura=s=>s.cfg.provaDura!==0,PROVA_MAX=18*FPM,REVER=12*FPM;
  function revisa(s,f,C,ms){
    if(!provaDura(s)||!C.revisao)return;
    for(const [bem,R] of Object.entries(C.revisao)){
      if(C.goodRegimes?.[bem]!==R.regime){delete C.revisao[bem];continue}
      if(s.frame<R.em||C.trial?.good===bem)continue;
      const present=ms.filter(a=>Math.hypot(a.x-f.x,a.y-f.y)<260);
      if(present.length<2){R.em=s.frame+FPM;continue}
      const ctx={meanWork:ms.reduce((v,a)=>v+(C.work.get(a.id)||0),0)/ms.length,cand:candidate(s,C,ms)};
      const ganho=goodOutcome(f,C,ms,bem)-R.base;
      // Cada um pesa o que a regra lhe serve contra a anterior, o que o bem rendeu desde então e o costume de já ter revisto e mantido.
      let sim=0;for(const a of present){const U=utility(s,a,C,ms,ctx);if(U[R.regime]-U[R.antes]+.5*clamp(ganho,-1,1)+.03*min(3,R.vezes)>0)sim++}
      const fica=sim>present.length/2,St=s.cons.stats;
      if(fica){R.vezes++;R.em=s.frame+REVER;R.base=goodOutcome(f,C,ms,bem);St.reviewsKept=(St.reviewsKept||0)+1}
      else{if(R.antes===C.regime)delete C.goodRegimes[bem];else C.goodRegimes[bem]=R.antes;delete C.revisao[bem];St.reviewsDropped=(St.reviewsDropped||0)+1;St.switches++;St.to[R.antes]++}
      if(typeof FundoMostra!=='undefined')FundoMostra.anota(s,C,{bem,regime:fica?R.regime:R.antes,antes:R.regime,por:present[0].id,votantes:present.length,ganho,adotado:true});
      event(s,present[0],'Revisão no fundo '+f.id+': '+NOME[R.regime]+' para '+s.econ.GOODS[bem].name+(fica?' foi mantido':' caiu')+' ('+sim+' de '+present.length+').');
    }
  }
  function trialEnd(s,f,C,ms){
    const x=C.trial;if(!x||s.frame<x.until)return;
    if(provaDura(s)&&x.desde!=null&&s.frame-x.desde<PROVA_MAX&&min(x.ent,x.sai)<.5*ms.length){x.until=s.frame+2*FPM;s.cons.stats.trialsExtended=(s.cons.stats.trialsExtended||0)+1;return}
    const change=k=>goodOutcome(f,C,ms,k)-x.baseline[k];
    const others=Object.keys(x.baseline).filter(k=>k!==x.good);
    const control=others.reduce((sum,k)=>sum+change(k),0)/max(1,others.length);
    // RF-25: quem viveu a prova decide por ela; sem dois que a tenham vivido, vale a conta antiga.
    const lived=typeof TempoRegime!=='undefined'?TempoRegime.julga(s,C,ms,x):null;
    const gain=lived?lived.ganho:change(x.good)-control-x.cost;
    C.trial=null;
    const St=s.cons.stats;
    const accepted=lived?lived.sim>lived.de/2:ms.length>=2&&gain>0;
    if(accepted){
      (C.goodRegimes??={})[x.good]=x.regime;
      if(provaDura(s))(C.revisao??={})[x.good]={regime:x.regime,antes:x.current,em:s.frame+REVER,vezes:0,base:goodOutcome(f,C,ms,x.good)};
      St.trialsAdopted=(St.trialsAdopted||0)+1;
      St.to[x.regime]++;St.switches++;
    }else St.trialsAbandoned=(St.trialsAbandoned||0)+1;
    if(typeof FundoMostra!=='undefined')FundoMostra.anota(s,C,{bem:x.good,regime:x.regime,antes:x.current,por:x.by,delegado:x.delegated,votantes:x.voters,ganho:gain,adotado:accepted,vivido:lived});
    const results=C.trialResults??={};
    const old=results[x.regime]||{n:0,gain:0};
    results[x.regime]={n:old.n+1,gain:(old.gain*old.n+gain)/(old.n+1)};
    event(s,s.all[x.by], 'Experimento de '+NOME[x.regime]+' no bem '+s.econ.GOODS[x.good].name+
      (accepted?' foi adotado':' foi encerrado')+' no fundo '+f.id+' (ganho '+gain.toFixed(2)+').');
  }
  function trialAssembly(s,f,C,ms){
    if(C.trial||ms.length<2)return;
    const K=keysOf(s,f,ms,C).filter(k=>(reportsOn(s)?ms.reduce((v,a)=>max(v,Relatos.qty(s,a,f,k)),0):f.stock[k]||0)+(C.draw[k]||0)+(C.inflow[k]||0)>.05);
    if(K.length<2)return;
    const present=ms.filter(a=>Math.hypot(a.x-f.x,a.y-f.y)<260);
    const cand=candidate(s,C,ms);
    const trusted=cand&&ms.filter(a=>a===cand||rel(a,cand)>.45).length>ms.length/2;
    const delegated=C.load>1&&trusted&&fundReady(s,f,ms);
    if(!delegated&&present.length<2)return;
    const voters=delegated?[cand]:present;
    const meeting=.02*(delegated?1:ms.length)*(1+C.load)**2/max(1,ms.length)/6;
    const ctx={meanWork:ms.reduce((v,a)=>v+(C.work.get(a.id)||0),0)/ms.length,cand};
    const utilities=voters.map(a=>({a,U:utility(s,a,C,ms,ctx)}));
    let winner=null,best=0;
    for(const good of K){
      const current=regimeFor(s,C,good);
      for(const regime of REG){
        if(regime===current)continue;
        const past=C.trialResults?.[regime];
        const count=C.goodTrials?.[good+':'+regime]||0;
        let yes=0,score=0;
        for(const {a,U} of utilities){
          const belief=typeof Reify==='undefined'||Reify.has(s,a,'fund:'+f.id)?1:.4;
          const need=clamp((C.draw[good]||0)/max(.1,reportsOn(s)?Relatos.qty(s,a,f,good):f.stock[good]||0));
          const info=(.12+.12*need+.08*C.prob.freeRide)/(1+(past?.n||0)+count);
          const v=(U[regime]-U[current])/K.length+info*belief+(past?.gain||0)*.15-meeting;
          if(v>0)yes++;
          score+=v;
        }
        if(yes>voters.length/2&&score/voters.length>best){
          best=score/voters.length;winner={good,regime,current};
        }
      }
    }
    if(!winner)return;
    const key=winner.good+':'+winner.regime;
    (C.goodTrials??={})[key]=(C.goodTrials[key]||0)+1;
    C.trial={...winner,by:voters[0].id,delegated:!!delegated,voters:voters.length,until:s.frame+6*FPM,cost:meeting,...(provaDura(s)?{desde:s.frame,ent:0,sai:0}:{}),
      baseline:Object.fromEntries(K.map(k=>[k,goodOutcome(f,C,ms,k)]))};
    const St=s.cons.stats;
    St.trials=(St.trials||0)+1;St.assemblies++;St.votes+=voters.length;
    (St.trialsByRegime??={})[winner.regime]=(St.trialsByRegime[winner.regime]||0)+1;
    if(delegated)St.trialDelegated=(St.trialDelegated||0)+1;
    event(s,voters[0], 'Fundo '+f.id+' iniciou prova de '+NOME[winner.regime]+' para '+s.econ.GOODS[winner.good].name+' por 6 minutos.');
  }
  function order(s, a, f, good, support, n, delegated, mandate, C, regime=C.regime, chegou=false) {
    // RF-7 (#724): a ordem do planejador só vale quando alguém a leva até a pessoa (pedido-levado.js).
    const P0 = !chegou && regime === 'plano' && C.planner != null && typeof PedidoLevado !== 'undefined' && PedidoLevado.on(s) ? s.all[C.planner] : null;
    if (P0 && P0 !== a) { PedidoLevado.envia(s, P0, a, f.id, good, !!C.writtenPlan?.record, () => order(s, a, f, good, support, n, delegated, mandate, C, regime, true)); return }
    a.planOrder = { good, support, contributors: n, delegated, mandate, fund: f.id, planned: regime, until: s.frame + FPM + 2 };
    if (regime === 'plano' && C.dois?.peso) a.planOrder.support *= DoisCargos.peso(s, C, a); // quem reconhece mais o chefe ouve menos o planejador
    if (typeof Encargo !== 'undefined' && Encargo.on(s)) { const P = regime === 'plano' ? s.all[C.planner] : null; Encargo.escreve(s, a, a.planOrder, { modo: regime === 'plano' ? 'plano' : 'jfi', quem: P?.id ?? null, falta: Encargo.faltaDe(s, f, C, good, P) }) }
    if (typeof MapaFundo !== 'undefined') { const l = MapaFundo.lugar(s, C, a, good); if (l) a.planOrder.lugar = l } // RF-22: onde buscar, pelo que alguém viu
    s.cons.stats.orders++;
  }

  function runPlan(s, f, C, ms, scope=null) {
    const St = s.cons.stats;
    let P = C.planner != null ? s.all[C.planner] : null;
    if (!P || P.dead || !ms.includes(P)) { P = candidate(s, C, ms); C.planner = P?.id ?? null; C.tenure = 0; C.skimmed = 0; C.entrenched = false; C.agendaEm = s.frame + AGENDA }
    else P = diverge(s, f, C, ms, P);
    if (P && typeof DoisCargos !== 'undefined') P = DoisCargos.passa(s, f, C, ms, P); // RF-23: o chefe da partilha e o planejador podem brigar
    if (!P) return;
    C.tenure++;
    if(typeof ConsultaFundo!=='undefined')ConsultaFundo.schedule(s,P,f,C);
    const knownKeys=keysOf(s,f,ms,C,P);
    const K = scope?(reportsOn(s)?scope.filter(k=>knownKeys.includes(k)):scope):knownKeys, H = harmony(s, f, C, K,P);
    C.H = H;
    let ranked = K.filter(k => !s.econ.TOOLS?.includes?.(k)).sort((x, y) => H[x] - H[y]-(typeof ConsultaFundo!=='undefined'?ConsultaFundo.preference(s,P,C,x)-ConsultaFundo.preference(s,P,C,y):0));
    const pensa=typeof Cabeca!=='undefined'&&Cabeca.on(s),pede=pensa?Cabeca.decide(s,P,f,C,ms,K,scope):null,calado=pensa&&!pede.length;
    if(pede?.length)ranked=pede;
    if (!ranked.length) return;
    if(reportsOn(s)){
      const actual=ranked.slice().sort((x,y)=>((f.stock[x]||0)+(C.inflow[x]||0))/(3*(C.draw[x]||0)+.5)-((f.stock[y]||0)+(C.inflow[y]||0))/(3*(C.draw[y]||0)+.5));
      const T=s.tot??={};T.relatoPlanos=(T.relatoPlanos||0)+1;
      if(actual[0]!==ranked[0])T.relatoPlanosDivergentes=(T.relatoPlanosDivergentes||0)+1;
    }
    const k1 = !scope && s.cfg.planAggregate && s.econ.FOOD.includes(ranked[0]) ? s.econ.FOOD[0] : ranked[0], k2 = ranked[1] || k1;
    for (const k of K) { St.hSum += clamp(H[k], -3, 1); St.hN++ }
    const writing=writtenOn(s)?ConselhosEscrita.context(s,f,C,P,ms,ranked,'plano'):null;
    const planPeople=writing?writing.people:ms, planGoods=writing?ranked.filter(k=>writing.keys.includes(k)):ranked;
    if(writing){
      C.writtenPlan={people:new Set(planPeople.map(a=>a.id)),keys:new Set(planGoods),record:writing.record,until:s.frame+FPM+2};
      if(!planGoods.length||!planPeople.length)return;
    }
    const planK1=writing?planGoods[0]:k1,planK2=writing?(planGoods[1]||planK1):k2;
    if(typeof ConsultaFundo!=='undefined')ConsultaFundo.decision(s,P,C,planK1);
    // Escolha de técnica (Cockshott): quem produz com menos trabalho por unidade vai para o bem em falta.
    const by = calado?[]:planPeople.slice().sort((x, y) => (writing?.rows.get(y.id)?.rate[planK1]??y.rate?.[planK1]??0) - (writing?.rows.get(x.id)?.rate[planK1]??x.rate?.[planK1]??0));
    const third = Math.ceil(planPeople.length / 3);
    const assigned=scope?by.slice(0,max(1,Math.ceil(planPeople.length*scope.length/max(1,keysOf(s,f,ms,C).length)))):by;
    if(writing?.record&&planGoods.length>2){
      const scheduled={};
      for(const a of assigned){
        const rate=writing.rows.get(a.id)?.rate||a.rate||{};
        let good=planGoods[0],best=-1;
        for(const [i,k] of planGoods.entries()){
          const v=(rate[k]||0)/(1+i)/(1+(scheduled[k]||0));
          if(v>best){good=k;best=v;}
        }
        scheduled[good]=(scheduled[good]||0)+1;order(s,a,f,good,.9,planPeople.length,true,true,C,'plano');
      }
    }else assigned.forEach((a, i) => order(s, a, f, i < third ? planK1 : planK2, .9, planPeople.length, true, true, C,'plano'));
    // Desvio do planejador: tentação cresce com egoísmo e sobrecarga; detecção cai com a sobrecarga.
    // Caráter + posição: o cargo sem fiscalização tenta (classe coordenadora, Albert & Hahnel), mesmo quem é solidário.
    const greed = clamp(1.1 - (P.solidarity ?? .5)) * (.5 + .5 * (1 - (P.cul?.[3] ?? .5))) + .012 * min(30, C.tenure) * min(1.5, C.load);
    C.skim = clamp(greed * min(1.5, C.load) - .15, 0, 1.2);
    // Quem guarda o estoque pode levar parte para casa. Só move bens do fundo para a caverna (conservação intacta).
    if(C.skim>0&&Comportamento.blockSkim(s,f,C,P))return;
    if (C.skim > 0 && P.cave) for (const k of (scope?scope.filter(k=>s.econ.FOOD.includes(k)):s.econ.FOOD)) {
      const x = CavernaUso.on(s)?(Math.hypot(P.x-f.x,P.y-f.y)<=65?min((f.stock[k]||0)*.06*C.skim,CavernaUso.handRoom(s,P,k)):0):(f.stock[k] || 0) * .06 * C.skim;
      if (x <= 1e-4) continue;
      f.stock[k] -= x; (CavernaUso.on(s)?P.stock:P.cave.stock)[k] += x;
      C.skimmed += x; St.skim += x;
      C.draw[k] = (C.draw[k] || 0) + x;
      (C.drawAcc ??= new Map()).set(P.id, (C.drawAcc.get(P.id) || 0) + x * max(.05, lam(s, k)));
    }
    if (C.skimmed > .1 && fundReady(s, f, ms)) {
      const pDetect = .5 * clamp(C.cap / max(1, ms.length)) * clamp(C.cohesion * 3);
      if (s.rng() < pDetect) {
        St.detected++;
        for (const b of ms) if (b !== P) Social.grudge?.(b, P.id, .3);
        (C.grudged ??= new Set()).add(P.id);
        event(s, P, P.name + ' foi flagrado desviando do fundo ' + f.id + ' que planejava; a assembleia o revogou.');
        St.recalls++; C.planner = null; C.entrenched = false; C.skimmed = 0;
        return;
      }
    }
    if (!C.entrenched && C.tenure > 8 && C.load > 1 && C.skimmed > .2) {
      C.entrenched = true; St.drift++;
      event(s, P, P.name + ' se firmou como chefe do fundo ' + f.id + ': grupo grande demais para fiscalizar (sobrecarga ' + C.load.toFixed(1) + ').');
    }
    if (C.entrenched && typeof Polity !== 'undefined') for (const b of ms) if (b !== P) Polity.addDefer(b, P, 'oficio', .08);
  }

  function runJfi(s, f, C, ms, fedPrice, scope=null) {
    const St = s.cons.stats;
    const K = scope||keysOf(s, f, ms, C);
    if (!K.length) return;
    const observer=reportsOn(s)?candidate(s,C,ms):null;
    C.H = scope?{...C.H,...harmony(s,f,C,K,observer)}:harmony(s,f,C,K,observer);
    if(scope)C.alloc.clear();
    const leader=writtenOn(s)?candidate(s,C,ms):null;
    if(typeof ConsultaFundo!=='undefined')ConsultaFundo.schedule(s,leader||observer,f,C);
    const writing=writtenOn(s)?ConselhosEscrita.context(s,f,C,leader,ms,K,'jfi'):null;
    const usedKeys=writing?writing.keys:K;
    const baseStock=writing?Relatos.stock(s,leader,f):null;
    if(writing){
      C.alloc.clear();ms=writing.people;C.price=typeof Rodadas!=='undefined'&&Rodadas.mais(s)&&!writing.record?{...C.price,...writing.prices}:{...writing.prices};
      C.writtenJfi={people:new Set(ms.map(a=>a.id)),keys:new Set(usedKeys),record:writing.record,until:s.frame+FPM+2};
      if(!writing.record?.site&&!writing.priceHouse)fedPrice=null;
      if(!usedKeys.length||!ms.length)return;
    }
    // TC-11 (rodadas.js): só quem está perto fala; sem ninguém junto não há rodada.
    const R = typeof Rodadas !== 'undefined' && Rodadas.on(s) ? Rodadas : null;
    if (R && !writing) { const P = R.presentes(s, f, ms); if (!P) { R.tally(s, 'vazia'); return } ms = P }
    const voltas = R ? R.paciencia(s, ms) : 6;
    const oral = R && (!writing || R.mais(s) && !writing.record); // com registro escrito, cada registro é uma rodada; cara a cara, a conversa segue
    if (oral && !R.conta(s, C, ms)) for (const k of usedKeys) if (writing?.prices[k] == null) C.price[k] = max(.1, lam(s, k));
    const antes = {};
    for (const k of usedKeys) { C.price[k] ??= max(.1, lam(s, k)); if (fedPrice?.[k]) C.price[k] = .5 * (C.price[k] + fedPrice[k]) }
    // Nota de esforço dada pelos colegas: amizade infla a nota; a média é normalizada (teto contra inflação).
    let rsum = 0;
    for (const a of ms) {
      let r = 0, n = 0;
      for (const b of ms) { if (b === a || n >= 6) continue; r += (C.work.get(a.id) || 0) * (1 + .25 * (rel(b, a) - .3)); n++ }
      C.rating.set(a.id, n ? r / n : 0); rsum += n ? r / n : 0;
    }
    const rmean = rsum / ms.length || 1;
    let resid = 1, it = 0, choice = new Map(), S = {}, D = {};
    for (it = 0; it < voltas; it++) {
      if (R) R.gasta(s, R.falam(s, ms, it));
      for (const k of K) { S[k] = .3 * (reportsOn(s)?Relatos.qty(s,observer,f,k):f.stock[k] || 0); D[k] = 0 }
      for (const a of ms) {
        let best = null, bv = 0;
        const rate=writing?.rows.get(a.id)?.rate||a.rate||{};
        for (const k of usedKeys) { const v = C.price[k] * (rate[k] || 0); if (v > bv) { bv = v; best = k } }
        // Proposta de trabalho aprovada se benefício social/custo ≥ 1 (custo = valor-trabalho do minuto).
        if (best && bv / max(eps, lam(s, best) * (rate[best] || 0)) >= 1 - .4) { choice.set(a.id, best); S[best] += .12 * (rate[best] || 0) }
        else choice.delete(a.id);
      }
      if(writing)for(const k of usedKeys)S[k]+=.3*((writing.stock?.[k]||0)-(baseStock?.[k]||0));
      let value = 0;
      for (const k of usedKeys) value += C.price[k] * S[k];
      for (const a of ms) {
        const inc = value * (C.rating.get(a.id) || 0) / rmean / ms.length * (R ? R.parte(s, a, ms, it) : 1);
        let nsum = 0; const need = {};
        for (const k of usedKeys) { need[k] = writing?.rows.get(a.id)?.need[k]??(a.lastV?.[k] || 0) / (1 + (a.stock[k] || 0) + (a.cave.stock[k] || 0)); if(typeof ConsultaFundo!=='undefined')need[k]*=1+ConsultaFundo.preference(s,leader||observer,C,k); nsum += need[k] }
        if (nsum <= eps) continue;
        // Consumo aprovado se custo/renda ≤ 1: a proposta gasta exatamente a renda.
        const q = {};
        for (const k of usedKeys) { q[k] = inc * need[k] / nsum / C.price[k]; D[k] += q[k] }
        C.alloc.set(a.id, q);
      }
      resid = 0;
      for (const k of usedKeys) {
        const ex = (D[k] - S[k]) / max(eps, D[k] + S[k]);
        resid += abs(ex);
        C.price[k] = clamp(C.price[k] * (1 + (R ? R.muda(s, C, antes, k, .4 * ex, it) : .4 * ex)), .02, 50);
      }
      resid /= usedKeys.length;
      if (resid < .08||writing&&!oral) { it++; break }
    }
    // Não fechou: vota-se como cortar (rodadas.js). Sem voto, racionamento proporcional do que ainda sobra de excesso.
    const eleito = oral && resid >= .08 ? R.vota(s, f, C, ms, usedKeys, S, D) : null;
    if (oral) R.fim(s, C, ms, antes, resid < .08);
    if (eleito) { for (const [id, q] of eleito) if (C.alloc.has(id)) C.alloc.set(id, q) }
    else for (const k of usedKeys) if (D[k] > S[k] && D[k] > eps) for (const q of C.alloc.values()) if (q[k]) q[k] *= S[k] / D[k];
    St.jfiRounds += it; St.jfiResidual += resid;
    if (R) { R.tally(s, 'planos'); if (resid >= .08) R.tally(s, 'aberto') }
    C.iter = it; C.resid = resid;
    if(writing)ConselhosEscrita.recordPrices(s,writing,C.price);
    if(typeof ConsultaFundo!=='undefined'&&usedKeys.length)ConsultaFundo.decision(s,leader||observer,C,usedKeys.slice().sort((x,y)=>(D[y]||0)-(D[x]||0))[0]);
    const limit=scope?max(1,Math.ceil(ms.length*scope.length/max(1,keysOf(s,f,ms,C).length))):ms.length;
    let ordered=0;
    for (const a of ms) {
      const k=choice.get(a.id);
      if(k&&ordered<limit&&(!scope||a.planOrder?.until<=s.frame||!a.planOrder||a.planOrder.planned!=='plano')){
        order(s,a,f,k,.6,ms.length,false,false,C,'jfi');ordered++;
      }
    }
  }

  function federate(s, list) {
    const St = s.cons.stats;
    const horizontal=r=>r==='jfi'||r==='fichas';
    const horiz = list.filter(x=>horizontal(x.C.regime)||experimentsOn(s,x.C)&&Object.values(x.C.goodRegimes||{}).some(horizontal));
    for (const x of list) {
      const p = x.C.fed != null ? list.find(y => y.f.id === x.C.fed) : null;
      if (x.C.fed != null && (!p || !horiz.includes(x) || !horiz.includes(p))) { x.C.fed = null; x.C.delegate = null }
    }
    for (const x of horiz) for (const y of horiz) {
      if (x.f.id >= y.f.id || x.C.fed != null || y.C.fed != null) continue;
      if (Math.hypot(x.f.x - y.f.x, x.f.y - y.f.y) > 900) continue;
      if (typeof Federacao !== 'undefined' && Federacao.barred(s, x.C, y.C)) continue;
      let cross = 0, bestX = null, bx = 0, bestY = null, by = 0;
      for (const a of x.ms) for (const b of y.ms) {
        if (a === b || rel(a, b) <= .35 || intel(a, b) <= .6) continue;
        cross++;
        const va = rel(a, b) + rel(b, a);
        if (va > bx) { bx = va; bestX = a }
        if (va > by) { by = va; bestY = b }
      }
      if (cross < 2 || !fundReady(s, x.f, x.ms) || !fundReady(s, y.f, y.ms)) continue;
      x.C.fed = y.f.id; y.C.fed = x.f.id; x.C.delegate = bestX?.id ?? null; y.C.delegate = bestY?.id ?? null;
      St.fed++; St.delegates += 2;
      event(s, bestX, 'Os fundos ' + x.f.id + ' e ' + y.f.id + ' se federaram; delegados: ' + (bestX?.name || '?') + ' e ' + (bestY?.name || '?') + '.');
    }
    // Revogação: delegado que retira bem mais que a média ou perdeu a confiança dos seus.
    for (const x of horiz) {
      const d = x.C.delegate != null ? s.all[x.C.delegate] : null;
      if (!d) continue;
      const avgDraw = x.ms.reduce((v, a) => v + (x.C.shareDraw.get(a.id) || 0), 0) / max(1, x.ms.length);
      const trust = x.ms.reduce((v, a) => v + (a === d ? 0 : rel(a, d)), 0) / max(1, x.ms.length - 1);
      if (d.dead || !x.ms.includes(d) || (x.C.shareDraw.get(d.id) || 0) > 1.8 * avgDraw + .05 || trust < .12) {
        const nd = x.ms.filter(a => a !== d).sort((a, b) => x.ms.reduce((v, c) => v + rel(c, b), 0) - x.ms.reduce((v, c) => v + rel(c, a), 0))[0];
        x.C.delegate = nd?.id ?? null; St.recalls++;
        if (nd) event(s, nd, 'Delegado do fundo ' + x.f.id + ' revogado; ' + nd.name + ' assume a federação.');
      }
    }
  }

  // Leitura de um minuto completo, depois da produção, trocas e obrigações.
  function observe(s, m) {
    if (off(s) || !s.cons || s.cons.observedTick === m.tick) return;
    s.cons.observedTick = m.tick;
    s.cons.minutes = (s.cons.minutes || 0) + 1;
    if (m.money) s.cons.moneyMin = (s.cons.moneyMin || 0) + 1;
    s.cons.reinvMin = (s.cons.reinvMin || 0) + (m.reinvestors || 0);
    s.cons.swaps = (s.cons.swaps || 0) + (m.swaps || 0);
    s.cons.indirect = (s.cons.indirect || 0) + (m.indirect || 0);
    // Cada passagem registra a quantidade de uma ponta do escambo.
    for (const x of s.pol?.circulation || []) if (x.at > (s.cons.circAt ?? -1)) s.cons.indVol = (s.cons.indVol || 0) + (x.n || 0);
    s.cons.circAt = s.frame;
    for (const k in m.flows) if (Number.isFinite(m.flows[k])) s.cons.flowTot[k] = (s.cons.flowTot[k] || 0) + m.flows[k];
    for (const k of ['credIssueV', 'credTokenV', 'credRedeemV', 'credIssuedNominal']) s.cons[k] = (s.cons[k] || 0) + (m[k] || 0);
    for (const k in m.roles || {}) s.cons.rolesMin[k] = (s.cons.rolesMin[k] || 0) + m.roles[k];
  }

  function minute(s, m) {
    if (off(s) || !s.cons) return;
    const St = s.cons.stats;
    labour(s);
    const list = [];
    for (const f of s.world.funds) {
      if (!f.built) continue;
      const C = C0(s, f), ms = members(s, f);
      C.mem = new Set(ms.map(a => a.id));
      const votam = typeof Pertencer !== 'undefined' ? Pertencer.votam(s, f, C, ms) : ms; // OR-22: quem ainda não foi aceito usa, mas não vota
      C.hist.push({ ...f.stock }); if (C.hist.length > 12) C.hist.shift();
      // Participações em depósitos e retiradas (base do "afetado" e do carona).
      let dT = 0, wT = 0;
      for (const a of ms) {
        const L = a.ledger?.[f.id]; let d = 0;
        if (L) for (const k in L.sum) d += L.sum[k];
        C.shareDep.set(a.id, d); dT += d;
        const w = C.drawAcc?.get(a.id) || 0; C.shareDraw.set(a.id, w); wT += w;
        const wk = a.cSamp ? (a.cWork || 0) / a.cSamp : 0;
        C.work.set(a.id, .7 * (C.work.get(a.id) ?? wk) + .3 * wk);
      }
      for (const a of ms) { C.shareDep.set(a.id, dT > eps ? C.shareDep.get(a.id) / dT : 0); C.shareDraw.set(a.id, wT > eps ? C.shareDraw.get(a.id) / wT : 0) }
      if (C.drawAcc) for (const [id, v] of C.drawAcc) C.drawAcc.set(id, v * .85);
      if (C.drawQ) for (const [id, v] of C.drawQ) C.drawQ.set(id, v * .8);
      capacity(s, C, ms, f);
      // Problemas medidos (médias móveis): carona, fome de membros, fundo vazio quando há procura.
      {
        // Carona em volume: retirada acima do que a pessoa depositou, sobre tudo o que foi depositado.
        let fr = 0, hu = 0, depT = 0;
        for (const a of ms) {
          const L = a.ledger?.[f.id]; let d = 0;
          if (L) for (const k in L.sum) d += L.sum[k];
          depT += d;
          fr += max(0, (C.drawQ?.get(a.id) || 0) - d);
          if (a.energy < 30) hu++;
        }
        fr = clamp(fr / max(.5, depT));
        const dem = s.econ.FOOD.reduce((v, k) => v + (C.draw[k] || 0), 0), fs = s.econ.foodOf(f.stock);
        const P = C.prob, n = max(1, ms.length);
        P.freeRide = .8 * P.freeRide + .2 * fr; P.hunger = .8 * P.hunger + .2 * hu / n;
        P.empty = .8 * P.empty + .2 * (fs < .3 * n && dem > .05 ? 1 : 0);
      }
      if (C.base == null) { C.base = welfare(s, f, ms); C.baseAll = valley(s) }
      if (s.frame - C.since >= 8 * FPM && (s.tick + f.id) % 8 === 0) { score(s, f, C, ms); C.since = s.frame; C.base = welfare(s, f, ms); C.baseAll = valley(s) }
      const trialMode=experimentsOn(s,C);
      if(trialMode){
        trialEnd(s,f,C,ms);
        revisa(s,f,C,votam);
        if((s.tick+f.id)%4===0)trialAssembly(s,f,C,votam);
      }else if ((s.tick + f.id) % 4 === 0) assembly(s, f, C, votam);
      St.regimeMin[C.regime]++;
      // Regimes ativos
      const tokenKeys=regimeKeys(s,f,C,ms,'fichas');
      const planKeys=regimeKeys(s,f,C,ms,'plano');
      if(trialMode){
        const counts=St.goodRegimeMin??={};
        for(const k of new Set([...keysOf(s,f,ms,C),...Object.keys(C.goodRegimes||{}),...(C.trial?[C.trial.good]:[])])){
          const r=regimeFor(s,C,k);counts[r]=(counts[r]||0)+1;
        }
      }
      // #716: fichas fora de uso com saldo não somem caladas; o grupo vota (conselhos-saldo.js).
      if(typeof ConselhosSaldo!=='undefined'&&!(trialMode?tokenKeys.length>0:C.regime==='fichas'))ConselhosSaldo.liquida(s,f,C,ms);
      if (trialMode?tokenKeys.length>0:C.regime === 'fichas') {
        const tokenShare=trialMode?min(1,tokenKeys.length/max(1,keysOf(s,f,ms,C).length)):1;
        // cfg.tokenDecay (#198): quanto das fichas e do pote sobrevive a cada minuto. 0,97 é a depreciação de antes
        // (moeda que perde valor, à Gesell); 1 = fichas que não perdem valor.
        const tax = s.cfg.tokenTax ?? .15, keep = s.cfg.tokenDecay ?? .97;
        if(writtenOn(s))ConselhosEscrita.accrue(s,C,ms,tokenShare);else{
          for (const a of ms) {
            const t = (C.work.get(a.id) || 0)*tokenShare;
            C.tokens.set(a.id, (C.tokens.get(a.id) || 0) * keep + t * (1 - tax));
            C.pot += t * tax; St.tokens += t;
          }
          C.pot *= keep;
        }
      }else if(writtenOn(s))ConselhosEscrita.clear(s,C);
      if(ms.length>=2&&(trialMode?planKeys.length>0:C.regime==='plano'))runPlan(s,f,C,ms,trialMode?planKeys:null);
      else if(trialMode&&!planKeys.length){C.planner=null;C.entrenched=false;C.skim=0;}
      if(trialMode&&!tokenKeys.length){if(writtenOn(s))ConselhosEscrita.clear(s,C);else{C.tokens.clear();C.pot=0;}}
      list.push({ f, C, ms });
      for (const k in C.draw) C.draw[k] *= .7;
      for (const k in C.inflow) C.inflow[k] *= .7;
      C.drawnMin.clear();
    }
    // JFI depois da federação para usar o preço conjunto.
    if (s.tick % 6 === 0) { if (typeof Federacao !== 'undefined') Federacao.review(s, list); federate(s, list); }
    for (const x of list) if (x.ms.length>=2) {
      const trialMode=experimentsOn(s,x.C),K=regimeKeys(s,x.f,x.C,x.ms,'jfi');
      if(trialMode?!K.length:x.C.regime!=='jfi')continue;
      const p = x.C.fed != null ? s.cons.F[x.C.fed] : null;
      const prices=p?Object.fromEntries(Object.entries(writtenOn(s)?ConselhosEscrita.prices(s,p):p.price).filter(([k])=>permanentRegime(s,p,k)==='jfi'&&permanentRegime(s,x.C,k)==='jfi')):null;
      runJfi(s, x.f, x.C, x.ms, prices,trialMode?K:null);
    }
    for (const a of s.agents) { a.cWork = 0; a.cSamp = 0 }
    const R = { livre: 0, fichas: 0, plano: 0, jfi: 0 };
    for (const x of list) R[x.C.regime]++;
    m.regimes = R;
    m.councilLoad = list.length ? list.reduce((v, x) => v + x.C.load, 0) / list.length : 0;
  }

  // Crédito mútuo entre fundos federados (Banco do Povo, #198 e SPEC §6/§17): quem é membro de um fundo de fichas
  // federado a este, também de fichas, paga aqui com as fichas da casa, mais uma taxa de administração (cfg.adminFee).
  // Reificação de ambos os fundos e do titular (0,55); cfg.reifyGate=0 restaura o limiar individual de 0,3.
  function home(s, a, C, r) {
    if (s.cfg.fedTokens === 0 || permanentRegime(s,C,r)!=='fichas' || C.fed == null) return null;
    const P = s.cons.F[C.fed];
    if (!P || permanentRegime(s,P,r)!=='fichas' || !P.mem.has(a.id)) return null;
    if(writtenOn(s)&&(!ConselhosEscrita.houseToken(s,C)||!ConselhosEscrita.houseToken(s,P)))return null;
    if (typeof Reify !== 'undefined') {
      if (!Reify.has(s, a, 'fund:' + P.id, s.cfg.reifyGate === 0 ? .3 : .55)) return null;
      if (!Reify.gate(s, [...P.mem].map(id => s.all[id]), 'fund:' + P.id) ||
          !Reify.gate(s, [...C.mem].map(id => s.all[id]), 'fund:' + C.id)) return null;
    }
    return P;
  }
  // Ganchos de social.js. null = deixar a regra de cota do fundo decidir.
  function allow(s, a, f, r, known=null) {
    const stock=known||f.stock;
    if (off(s) || !s.cons) return null;
    const C = of(s, f);
    if (!C) return null;
    const regime=regimeFor(s,C,r);
    if(regime==='livre')return null;
    if (!C.mem.has(a.id)) {
      const P = home(s, a, C, r); if (!P) return null;
      const t = writtenOn(s)?ConselhosEscrita.balance(s,P,a.id):P.tokens.get(a.id) || 0;
      return t > eps ? t / (max(.02, lam(s, r)) * (1 + (s.cfg.adminFee ?? .01))) : null;
    }
    const used = C.drawnMin.get(a.id)?.[r] || 0;
    if (regime === 'fichas') {
      if(writtenOn(s)&&!ConselhosEscrita.hasTokens(s,C))return null;
      const t = writtenOn(s)?ConselhosEscrita.balance(s,C,a.id):C.tokens.get(a.id) || 0, l = max(.02, lam(s, r));
      if (t > eps) return t / l;
      return (C.work.get(a.id) || 0) < .15 && s.econ.FOOD.includes(r) ? max(0, min(.8, (writtenOn(s)?ConselhosEscrita.pot(s,C):C.pot) / l) - used) : 0;
    }
    if (regime === 'plano') {
      if(writtenOn(s)&&!documentedOrder(s,C.writtenPlan,a,r))return null;
      const N = max(1, C.mem.size), hh = max(1, a.household || 1);
      const food = s.econ.FOOD;
      let base;
      if (s.cfg.planAggregate && food.includes(r)) {
        let tot = 0; for (const k of food) tot += stock[k] || 0;
        base = .3 * tot / food.length / N;
      } else base = .3 * (stock[r] || 0) / N;
      // Aviso de seca (SPEC §12.1/§11.4): o conselho racionaria o estoque mais curto quando algum membro traz aviso de pluviômetro (a.dryWarn, de
      // pluviometro.js): a fração distribuída cai até metade conforme o maior aviso do conselho. Sem aviso (ou sem pluviômetro) nada muda. cfg.conselhoSeca=0 desliga.
      if (s.cfg.conselhoSeca !== 0) {
        if (C.dryT !== s.tick) { let r = 0; for (const id of C.mem) { const m = s.all[id]; if (m && !m.dead) r = max(r, m.dryWarn || 0); } C.dryRisk = r; C.dryT = s.tick; }
        if (C.dryRisk > 0) { base *= 1 - .5 * min(1, C.dryRisk); s.tot.conselhoSeca = (s.tot.conselhoSeca || 0) + 1; }
      }
      let ration = base * hh;
      if (C.planner === a.id) { ration *= 1 + (C.skim || 0) }
      return max(0, ration - used);
    }
    if (regime === 'jfi') {
      if(writtenOn(s)&&(!documentedOrder(s,C.writtenJfi,a,r)||C.alloc.get(a.id)?.[r]==null))return null;
      const q = C.alloc.get(a.id)?.[r] || 0;
      return max(0, q - used);
    }
    return null;
  }
  function put(s, a, f, r, qty) {
    if (off(s) || !s.cons) return;
    const C = of(s, f); if (!C) return;
    C.inflow[r] = (C.inflow[r] || 0) + qty;
    if (C.trial?.good === r && C.trial.desde != null) C.trial.ent += qty;
  }
  function take(s, a, f, r, qty, credit=false) {
    if (off(s) || !s.cons || qty <= eps) return;
    const C = of(s, f); if (!C) return;
    C.draw[r] = (C.draw[r] || 0) + qty;
    if (C.trial?.good === r && C.trial.desde != null) C.trial.sai += qty;
    (C.drawQ ??= new Map()).set(a.id, (C.drawQ.get(a.id) || 0) + qty);
    (C.drawAcc ??= new Map()).set(a.id, (C.drawAcc.get(a.id) || 0) + qty * max(.05, lam(s, r)));
    const d = C.drawnMin.get(a.id) || {}; d[r] = (d[r] || 0) + qty; C.drawnMin.set(a.id, d);
    if(credit)return;
    const regime=regimeFor(s,C,r);
    if (regime === 'fichas' && C.mem.has(a.id)) {
      const cost = qty * max(.02, lam(s, r));
      if(writtenOn(s)){
        if(!ConselhosEscrita.hasTokens(s,C))return;
        const t=ConselhosEscrita.balance(s,C,a.id);s.cons.stats.spent+=ConselhosEscrita.spend(s,C,a.id,cost,t<=eps);
      }else{
        const t=C.tokens.get(a.id)||0;if(t>eps)C.tokens.set(a.id,max(0,t-cost));else C.pot=max(0,C.pot-cost);s.cons.stats.spent+=cost;
      }
    } else if (regime === 'fichas') {
      const P = home(s, a, C, r), t = P ? (writtenOn(s)?ConselhosEscrita.balance(s,P,a.id):P.tokens.get(a.id)||0) : 0;
      if (P && t > eps) {
        const base = qty * max(.02, lam(s, r)), fee = base * (s.cfg.adminFee ?? .01);
        if(writtenOn(s)){ConselhosEscrita.spend(s,P,a.id,base+fee);ConselhosEscrita.fee(s,C,fee)}else{P.tokens.set(a.id,max(0,t-base-fee));C.pot+=fee;}
        C.clearIn = (C.clearIn || 0) + base; P.clearOut = (P.clearOut || 0) + base;
        s.cons.stats.cross += base; s.cons.stats.crossFee += fee;
      }
    }
    if (regime === 'plano' && C.planner === a.id && C.skim > 0) {
      const fair = .3 * (f.stock[r] + qty) / max(1, C.mem.size) * max(1, a.household || 1);
      if (qty > fair) { C.skimmed += qty - fair; s.cons.stats.skim += qty - fair }
    }
  }
  // Captura de estranhos: ação geral avaliada por valor esperado (Estratos.enslaveValue), sem roteiro.
  // Só compensa contra quem está isolado, é de fora (sem laço, outra língua) e produz bem, para quem tem força.
  const KINDS = new Set(['capture']);
  function options(s, a, ctx) {
    if (off(s) || !a.adult || a.pregnant || a.service || typeof Estratos === 'undefined' || !Estratos.enslaveValue) return;
    if (s.frame < (a.capAt || 0)) return;
    a.capAt = s.frame + FPM * (1.5 + s.rng());
    let best = null, bv = 0;
    for (const x of s.agents) {
      if (x === a || x.dead || !x.adult || x.service || (a.group >= 0 && x.group === a.group)) continue;
      if (Math.abs(x.x - a.x) > 420 || Math.hypot(x.x - a.x, x.y - a.y) > 420) continue;
      const v = Estratos.enslaveValue(s, a, x);
      if (v > bv) { bv = v; best = x }
    }
    if (!best) return;
    // Horizonte: o cativo rende por vários minutos; o risco é perder a luta (vantagem baixa) e se ferir.
    const adv = a.strength / max(.1, best.strength);
    const gain = 2.5 * bv - .8 / (1 + adv);
    ctx.consider({ kind: 'capture', site: { x: best.x, y: best.y, kind: 'spot', uid: 'cap' + best.id }, at: { x: best.x, y: best.y }, target: best.id, t: .25 }, gain - ctx.work(.25) - ctx.travel(best));
  }
  function label(s, a, t) { return t.kind === 'capture' ? ['Tentando capturar ' + (s.all[t.target]?.name || 'alguém'), 'raid'] : null }
  function finish(s, a, t) {
    const x = s.all[t.target];
    if (!x || x.dead || x.service || Math.hypot(x.x - a.x, x.y - a.y) > 140) { a.detail = 'O alvo já não estava ali.'; return 0 }
    s.cons.stats.captureTry = (s.cons.stats.captureTry || 0) + 1;
    const adv = a.strength / max(.1, x.strength);
    if (Estratos.enslaveValue(s, a, x) > 0 && s.rng() < adv / (adv + 1)) { Estratos.enslave(s, x, a, 'captura'); s.cons.stats.captured = (s.cons.stats.captured || 0) + 1; return 0 }
    Social.grudge(x, a.id, 1);
    a.detail = x.name + ' resistiu e escapou.';
    return 0;
  }
  // Estratos.productionPlans consulta a ordem do conselho antes da votação entre pares.
  function documentedOrder(s,p,a,k){return !!p&&p.until>s.frame&&p.people.has(a.id)&&p.keys.has(k)&&(!p.record||ConselhosEscrita.valid(s,p.record))}
  function orderOf(s, a) {
    if (off(s)) return null;
    const o = a.planOrder;
    if(!o||o.until<=s.frame||!s.world.funds[o.fund]?.built)return null;
    const C=of(s,s.world.funds[o.fund]);
    if(writtenOn(s)&&!documentedOrder(s,o.planned==='plano'?C?.writtenPlan:C?.writtenJfi,a,o.good))return null;
    return C&&experimentsOn(s,C)&&regimeFor(s,C,o.good)!==o.planned?null:o;
  }
  // Medidor de sistema (Polanyi + modos de produção). Não decide nada: classifica o que aconteceu.
  // Canais: reciprocidade (dádiva, devolução), redistribuição (fundo, tributo ao centro), mercado (troca, crédito),
  // assalariamento (salário + trabalho entregue), senhorial (renda), escravista (trabalho forçado), saque.
  function system(s) {
    const F = s.cons?.flowTot || {}, R = s.cons?.rolesMin || {}, RM = s.cons?.stats.regimeMin || {};
    const g = k => F[k] || 0;
    // Troca e salário somam as duas pontas no motor: conta-se uma ponta por negócio.
    // Polanyi: troca sem moeda emergida é escambo entre vizinhos; com moeda e intermediários vira mercado.
    // Mercado = troca intermediada (bem comprado para revender que volta a circular) e crédito; o resto é escambo.
    const moneyShare = s.cons.moneyMin / max(1, s.cons.minutes);
    // Escambo lança as duas pontas (got+back): conta-se uma por negócio. Ensino pago lança só o pagamento (#180).
    // Crédito: emissão (bens contra marca) e pagamento com marcas de terceiros são negócios inteiros; o resgate liquida
    // uma emissão e fica fora da circulação (entra como confiança).
    const barter = g('trade') / 2, teach = g('teach');
    const cred = (s.cons.credIssueV || 0) + (s.cons.credTokenV || 0);
    // Tanto a emissão nominal quanto o que foi honrado são denominados em comida.
    const credTrust = (s.cons.credIssuedNominal || 0) > eps ? +((s.cons.credRedeemV || 0) / s.cons.credIssuedNominal).toFixed(2) : null;
    const interVolume = min(barter, (s.cons.indVol || 0) / 2);
    const inter = barter > eps ? interVolume / barter : 0;
    const ch = { reciprocidade: g('gift') + g('repay') + g('compensation'), redistribuicao: g('common') + g('tribute'), troca: barter - interVolume + teach, mercado: interVolume + cred,
      assalariamento: (g('wage') + g('work')) / 2, senhorial: g('rent'), escravista: g('forced'), saque: g('raid') };
    const tot = Object.values(ch).reduce((v, x) => v + x, 0), own = g('own');
    const share = {};
    for (const k in ch) share[k] = tot > eps ? +(ch[k] / tot).toFixed(3) : 0;
    const top = Object.keys(ch).sort((x, y) => ch[y] - ch[x])[0];
    const coord = (RM.fichas || 0) + (RM.plano || 0) + (RM.jfi || 0), allF = coord + (RM.livre || 0);
    // Predominante só com maioria clara (≥ 40% do que circula); a produção própria compete à parte.
    const topShare = tot > eps ? ch[top] / tot : 0;
    const geral = own >= tot ? 'autossubsistência' : (topShare >= .4 ? top : 'misto');
    // Medidores da fase 0 (PLANO_ACORDADO).
    // Equivalência fiscal (Ostrom): em cada fundo, retirada relativa ÷ depósito relativo de cada membro.
    let fe = 0, feN = 0, sub = 0, take = 0;
    for (const f of s.world.funds) {
      const C = of(s, f);
      if (!C?.shareDep) continue;
      for (const [id, d] of C.shareDep) {
        const w = C.shareDraw.get(id) || 0; if (d + w < .02) continue;
        const r = (w + .02) / (d + .02); fe += abs(Math.log(r)); feN++; if (r < .5) sub++; if (r > 2) take++;
      }
    }
    // Roemer (aproximação em comida): quanto cada papel come do que produz, relativo à média do vale.
    // Abaixo de 1: o papel entrega excedente (sairia ganhando com o próprio produto); acima: recebe de outros.
    const al = s.agents.filter(a => !a.dead && a.adult), avg = al.reduce((v, a) => v + (a.ateE || 0), 0) / max(eps, al.reduce((v, a) => v + (a.outE || 0), 0));
    const byRole = {};
    for (const a of al) for (const r of (a.roles?.length ? a.roles : ['autônomo'])) { const o = byRole[r] ??= { ate: 0, out: 0, n: 0 }; o.ate += a.ateE || 0; o.out += a.outE || 0; o.n++ }
    const roemer = {};
    for (const r in byRole) { const o = byRole[r]; if (o.n >= 2 && o.out > eps) roemer[r] = +((o.ate / o.out) / max(eps, avg)).toFixed(2) }
    const fiscal = feN ? { desvioMedio: +(fe / feN).toFixed(2), subsidiam: +(sub / feN).toFixed(2), recebemMais: +(take / feN).toFixed(2), membros: feN } : null;
    return { fiscal, roemer, predominante: tot > eps ? (topShare >= .4 ? top : 'misto (' + top + ' ' + Math.round(100 * topShare) + '%)') : 'autossubsistência', geral, integracao: +(tot / max(eps, tot + own)).toFixed(3), share, volumes: {...ch, escambo: barter, ensinoPago: teach, revenda: interVolume, creditoComercial: cred},
      fundosCoordenados: allF ? +(coord / allF).toFixed(3) : 0, papeis: R, reinvestimento: s.cons.reinvMin || 0, moeda: +moneyShare.toFixed(2), intermediacao: +inter.toFixed(3), credito: { emitido: +(s.cons.credIssueV || 0).toFixed(2), pagoComMarcas: +(s.cons.credTokenV || 0).toFixed(2), resgatado: +(s.cons.credRedeemV || 0).toFixed(2), emitidoNominal: +(s.cons.credIssuedNominal || 0).toFixed(2), saldoNominal: +((s.tokens || []).filter(t => !t.dead).reduce((v, t) => v + t.value, 0)).toFixed(2), confianca: credTrust } };
  }
  function summary(s) {
    if (!s.cons) return null;
    const St = s.cons.stats, F = Object.values(s.cons.F);
    return { ...St, harmony: St.hN ? St.hSum / St.hN : null, jfiIterMean: St.jfiRounds && F.length ? St.jfiRounds / max(1, St.regimeMin.jfi) : 0,
      funds: F.map(C => ({ id: C.id, regime: C.regime, regimesPorBem:{...(C.goodRegimes||{})}, prova:C.trial?{good:C.trial.good,regime:C.trial.regime,until:C.trial.until}:null, n: C.mem.size, load: +C.load.toFixed(2), cap: +C.cap.toFixed(1), coes: +C.cohesion.toFixed(2), planner: C.planner, entrenched: C.entrenched, fed: C.fed, delegate: C.delegate, iter: C.iter, resid: C.resid })) };
  }
  return { init, every10, minute, observe, allow, put, take, orderOf, summary, system, of, regimeFor, NOME, KINDS, options, label, finish };
})();
