/* Baterias P0 (#386 #387 #388 #396 #405 #406): base contra cada mecanismo desligado, mesmas sementes, amostras a cada 15 min.
   Uso: abrir Entrevales.html, colar no console; o resultado fica em window.__bat (e em Bateria.ultimo). */
(() => {
  const medir = `s=>{
    const al=s.agents.filter(a=>!a.dead),ad=al.filter(a=>a.adult),o={pop:al.length,mortos:s.all.filter(a=>a.dead).length,
      energia:al.reduce((v,a)=>v+a.energy,0)/Math.max(1,al.length),erro:Math.abs(s.stats.error||0),
      fundos:s.world.funds.filter(f=>f.built).length,casasTabuletas:0,tabuletas:0,
      pactosVivos:0,cardume:0,obras:0};
    const put=(p,src)=>{for(const k in src||{}){const v=src[k];if(typeof v==='number'&&Number.isFinite(v))o[p+k]=v}};
    put('t.',s.tot);put('a.',s.acc);
    for(const h of s.arch?.houses||[])if(!h.dead){o.casasTabuletas++;o.tabuletas+=h.tablets||0}
    for(const p of s.pacts||[])if(!p.dead&&!p.ended){o.pactosVivos++;o['pacto.'+p.kind]=(o['pacto.'+p.kind]||0)+1}
    const fish=(s.world.deposits||s.nature?.deposits||[]).filter(d=>d.res==='p');
    o.cardume=fish.length?fish.reduce((v,d)=>v+d.stock/d.max,0)/fish.length:0;
    for(const d of s.tech?.devices||[])if(!d.dead){o.obras++;o['obra.'+d.type]=(o['obra.'+d.type]||0)+1}
    const keys=new Set();for(const a of ad)for(const k in a.instBelief||{})keys.add(k);
    let c25=0,c55=0;for(const k of keys){const m=ad.reduce((v,a)=>v+(a.instBelief?.[k]?.s||0),0)/Math.max(1,ad.length);if(m>=.25)c25++;if(m>=.55)c55++}
    o.chaves25=c25;o.chaves55=c55;
    return o}`;
  const variantes = {
    base: {},
    re1_crencas: { reifyReform: 0 }, re2_custo: { opportunityCost: 0 }, re3_sombra: { sombra: 0 }, re4_lavoura: { lavouraRisco: 0 },
    re5_pactoCtx: { pactoContexto: 0 }, re6_consig: { consigItinerante: 0 }, re8_domar: { domarCorda: 0, domarIsca: 0 },
    re9a_fome: { famineRaid: 0 }, re9b_guerra: { warVote: 0, truceBloodLock: 0 }, re10a_causal: { causal: 0 }, re10b_causalPactos: { causalPactos: 0 },
    re11_dissuasao: { dissuasao: 0 }, re12a_sancoes: { sancoes: 0 }, re12b_reparacao: { reparacao: 0 },
    re13b_escrita: { escritaFacil: 0 }, re13c_poupanca: { poupanca: 0 }, re14a_vigiaBens: { vigiaBens: 0 }, re14b_guardaBem: { guardaBem: 0 },
    mo_semCustos: { moerEsforco: 0, moerDor: 0, moerAreia: 0, moerFarinha: 0 }
  };
  window.__bat = { done: false };
  Bateria.rodar({ sementes: ['rio', 'a1', 'campo', 'terra'], variantes, minutos: 45, aCada: 15, medir })
    .then(r => { window.__bat = { done: true, r }; });
  return Object.keys(variantes).length * 4;
})()
