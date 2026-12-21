/* Bancada de testes: roda várias simulações sem desenhar e resume os resultados.
   Uso no console: Bancada.fila([{over:{scarcityF:.8},seed:'s1',mins:30,label:'escassez'}],'chave')
   e depois Bancada.estado / Bancada.resultados.chave / Bancada.efeitos('chave'). */
const Bancada = (() => {
  'use strict';
  const resultados = {}, estado = {};
  function resumo(s, tarefas) {
    const H = s.history, metade = H.slice(Math.floor(H.length / 2)), L = H[H.length - 1];
    const med = k => metade.reduce((v, m) => v + (+m[k] || 0), 0) / Math.max(1, metade.length);
    const soma = k => H.reduce((v, m) => v + (+m[k] || 0), 0);
    const fl = {};
    for (const m of H) for (const k in m.flows || {}) fl[k] = (fl[k] || 0) + m.flows[k];
    const out = {
      pop: L.population, births: soma('births'), deaths: soma('deaths'), energy: med('energy'), sat: med('sat'),
      gini: med('gini'), statusGini: med('statusGini'), food: med('food'), tools: L.tools, pacts: med('pacts'),
      coop: med('cooperation'), rules: L.rules, raids: soma('raids'), violations: soma('violations'), punish: soma('punish'),
      properties: L.properties, groups: L.groups, grouped: med('grouped'), fundsBuilt: L.fundsBuilt, shelter: L.shelter,
      spec: med('specialization'), patriarchy: med('patriarchy'), control: med('control'), cultDiv: med('cultDiv'),
      rituals: soma('rituals'), fires: soma('fires'), assaults: L.assaultsTotal, wars: L.wars, markets: L.markets,
      swaps: soma('swaps'), tokens: L.tokens, dishes: L.dishes, works: L.works, temples: L.temples, sick: med('sick'),
      fields: med('fields'), techKnown: L.techKnown, devices: L.devices, wild: L.wildAnimals, unions: L.unions,
      votes: soma('votes'), localRules: L.localRules, trails: med('trails'), roads: L.roads, deposits: soma('deposits'),
      err: Math.max(...H.map(m => Math.abs(m.error)))
    };
    for (const k in fl) out['fl_' + k] = fl[k];
    out.tarefas = tarefas;
    return out;
  }
  // Mesmo lote fértil perto de dois moradores. Só muda o direito inicial.
  function loteCoase(s, dono) {
    const adultos=s.agents.filter(a=>a.adult);
    let lote, titular, melhor=-Infinity;
    for(const c of s.world.cells){
      if(!c.arable||c.block?.length||c.claims.size)continue;
      const perto=adultos.map(a=>[a,Math.hypot(a.cave.x-c.x,a.cave.y-c.y)]).sort((a,b)=>a[1]-b[1]);
      if(perto.length<2)continue;
      const valor=c.fert/(1+perto[1][1]/100);
      if(valor>melhor){melhor=valor;lote=c;titular=perto[0][0]}
    }
    if(!lote)throw Error('Não há um lote livre para comparar.');
    if(dono){lote.claims.set(titular.id,2);titular.claims.add(lote.uid)}
    return {lote,titular:titular.id,plantado:0};
  }
  function coase(sementes=['a1','a2','h1','h2'],mins=45,over={}){
    return sementes.flatMap(seed=>[false,true].map(dono=>({
      seed,mins,over:{...over,tcost:0},label:dono?'titular':'base',coase:dono
    })));
  }
  // x (opcional, igual às opções de Bateria.rodar): {dotar:{bem:qtd}, choques:[{em,fn}], parar:'s=>bool', popMin:.2}.
  async function rodar(over, seed, mins, direito, x = {}) {
    const cfg = Object.assign(Economy.defaults(), JSON.parse(JSON.stringify(over || {})));
    cfg.seed = seed;
    const s = Economy.create(cfg, World.make(cfg), World.random(seed + 'sim'));
    Bancada.ultima = s;
    const par=typeof direito==='boolean'?loteCoase(s,direito):null;
    const tarefas = {}, inicios = {}, pactos = {}, normas = {}, eventos = {}, ultima = new Map();
    let serial = s.pactSerial || 0, ev = 0;
    // Sonda: cada opção avaliada (quantas vezes, maior valor e média), para achar ações que nunca vencem.
    const opcoes = {};
    const desenhos = {};
    s.probePact = (k, ok, ua, ub) => { const o = desenhos[k] ??= { n: 0, ok: 0, ua: -1e9, ub: -1e9, ambos: -1e9 }; o.n++; if (ok) o.ok++; o.ua = Math.max(o.ua, ua); o.ub = Math.max(o.ub, ub); o.ambos = Math.max(o.ambos, Math.min(ua, ub)); };
    s.probe = (a, k, v) => { const o = opcoes[k] ??= { n: 0, max: -1e9, soma: 0 }; o.n++; o.soma += v; if (v > o.max) o.max = v; };
    if (x.dotar) for (const a of s.agents) if (a.adult) for (const k in x.dotar) { a.stock[k] = (a.stock[k] || 0) + x.dotar[k]; s.acc.produced[k] += x.dotar[k]; }
    const choques = (x.choques || []).map(c => ({ em: c.em, feito: false, fn: typeof c.fn === 'function' ? c.fn : new Function('return (' + (Bateria.CHOQUES[c.fn] || c.fn) + ')')() }));
    const parar = x.parar ? (typeof x.parar === 'function' ? x.parar : new Function('return (' + x.parar + ')')()) : null;
    const pop0 = s.agents.length;let motivo = 'fim';
    for (let mn = 0; mn < mins; mn++) {
      for (const c of choques) if (!c.feito && mn >= c.em) { c.feito = true; c.fn(s, {}); }
      if (s.agents.length === 0) { motivo = 'extinção'; break; }
      if (x.popMin > 0 && s.agents.length < x.popMin * pop0) { motivo = 'colapso'; break; }
      if (parar && mn >= 1 && parar(s, {})) { motivo = 'sucesso'; break; }
      for (let i = 0; i < 120; i++) {
        Economy.advance(s);
        if(par?.lote.crop)par.plantado++;
        for (const a of s.agents) {
          const t = a.task;
          if (t && ultima.get(a.id) !== t) { ultima.set(a.id, t); inicios[t.kind] = (inicios[t.kind] || 0) + 1; }
        }
        if (i % 30 === 0) for (const a of s.agents) { const k = a.task?.kind || 'parado'; tarefas[k] = (tarefas[k] || 0) + 1; }
      }
      for (const p of s.pacts) if (p.id > serial) { serial = p.id; const k = p.misunderstood ? '?' + p.kind : p.kind; pactos[k] = (pactos[k] || 0) + 1; }
      for (const r of s.rules) normas[r.kind + (r.scope != null ? '@g' : '')] = 1;
      for (const e of s.events) if (e.frame > ev) { eventos[e.type] = (eventos[e.type] || 0) + 1; }
      ev = s.frame;
      await new Promise(r => setTimeout(r, 0));
    }
    const out = resumo(s, tarefas);
    if(par)Object.assign(out,{lote:par.lote.uid,titularInicial:direito?par.titular:null,
      titularFinal:Social.owner(s,par.lote)?.id??null,minCultivo:par.plantado/120,
      graos:s.history.reduce((n,m)=>n+m.produced.g,0)});
    for (const o of Object.values(opcoes)) { o.media = o.soma / o.n; delete o.soma; }
    out.tFinal = s.tick; out.motivo = motivo; out.alertaContabil = out.err > 1e-8;
    Object.assign(out, { inicios, pactos, normas: Object.keys(normas), eventos, opcoes, desenhos });
    return out;
  }
  // Z-stop: dispensa as partidas que faltam de uma variante já sem efeito sobre a base (|Z|<minZ em todas as chaves numéricas).
  function semEfeito(R, label, zs) {
    if (!zs || label === 'base') return false;
    const B = R.filter(r => r.label === 'base' && !r.erro), V = R.filter(r => r.label === label && !r.erro && !r.dispensada);
    if (B.length < zs.minimo || V.length < zs.minimo) return false;
    const ks = zs.chaves || Object.keys(B[0]).filter(k => typeof B[0][k] === 'number' && !['ms', 'err', 'tFinal'].includes(k));
    for (const k of ks) {
      const b = B.map(r => r[k] || 0), m = b.reduce((x, y) => x + y, 0) / b.length;
      const sd = Math.max(Math.sqrt(b.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, b.length - 1)), Math.abs(m) * .05, .05);
      if (Math.abs((V.reduce((x, r) => x + (r[k] || 0), 0) / V.length - m) / sd) >= zs.minZ) return false;
    }
    return true;
  }
  async function fila(trabalhos, chave, opc = {}) {
    const R = resultados[chave] ??= [];
    const zs = opc.zStop ? { minZ: 2, minimo: 3, ...opc.zStop } : null;
    Object.assign(estado, { chave, total: trabalhos.length, feitos: R.length, fim: false, trabalhos });
    for (let i = R.length; i < trabalhos.length; i++) {
      const j = trabalhos[i], t0 = performance.now();
      if (semEfeito(R, j.label, zs)) { R.push({ label: j.label, seed: j.seed, dispensada: true, motivo: 'z-stop', ms: 0 }); estado.feitos = R.length; continue; }
      let r;
      try { r = await rodar(j.over, j.seed, j.mins,j.coase,j.x); } catch (e) { r = { erro: e.message, pilha: e.stack.slice(0, 300) }; }
      r.ms = performance.now() - t0; r.label = j.label; r.seed = j.seed;
      R.push(r); estado.feitos = R.length;
    }
    estado.fim = true;
  }
  // Efeito de cada variante em desvios-padrão da linha de base (rótulo 'base').
  function efeitos(chave, minZ = 2) {
    const R = resultados[chave].filter(r => !r.dispensada && !r.erro), base = R.filter(r => r.label === 'base');
    const ks = Object.keys(base[0]).filter(k => typeof base[0][k] === 'number' && !['ms', 'err'].includes(k));
    const st = {};
    for (const k of ks) {
      const v = base.map(r => r[k] || 0), m = v.reduce((a, b) => a + b, 0) / v.length;
      const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1));
      st[k] = { m, sd: Math.max(sd, Math.abs(m) * .05, .05) };
    }
    const por = {};
    for (const r of R) if (r.label !== 'base') (por[r.label] ??= []).push(r);
    const out = {};
    for (const [lab, rs] of Object.entries(por)) {
      const ef = [];
      for (const k of ks) {
        const v = rs.reduce((a, r) => a + (r[k] || 0), 0) / rs.length, z = (v - st[k].m) / st[k].sd;
        if (Math.abs(z) >= minZ) ef.push([k, z]);
      }
      out[lab] = ef.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([k, z]) => k + (z > 0 ? ' +' : ' ') + z.toFixed(1));
    }
    return { base: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, +v.m.toFixed(2) + '±' + v.sd.toFixed(2)])), efeitos: out };
  }
  return { rodar, fila, coase, efeitos, resumo, resultados, estado };
})();
