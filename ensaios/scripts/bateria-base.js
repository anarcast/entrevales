/* Base única reaproveitável: uma bateria longa que grava TODAS as métricas a cada 5 min, para servir a várias Issues sem rodar de novo.
   Uso: abrir Entrevales.html, colar no console. No fim, baixa o JSON (também em window.__base).
   Critérios de 15, 30, 45 e 60 min saem das amostras; contadores novos em s.tot / s.acc entram sozinhos.
   Cenário separado só onde precisar de choque, dotação ou montagem. Para um mecanismo novo, rode só a variante dele com as mesmas
   sementes e o mesmo código: a base já gravada serve de controle (vale enquanto o motor não mudar). */
(() => {
  const medir = `s=>{
    const al=s.agents.filter(a=>!a.dead),ad=al.filter(a=>a.adult),o={pop:al.length,mortos:s.all.filter(a=>a.dead).length,
      energia:al.reduce((v,a)=>v+a.energy,0)/Math.max(1,al.length),erro:Math.abs(s.stats.error||0),
      fundos:s.world.funds.filter(f=>f.built).length,casasTabuletas:0,tabuletas:0,pactosVivos:0,cardume:0,obras:0,domados:0};
    const put=(p,src)=>{for(const k in src||{}){const v=src[k];if(typeof v==='number'&&Number.isFinite(v))o[p+k]=v}};
    put('t.',s.tot);put('a.',s.acc);
    for(const h of s.arch?.houses||[])if(!h.dead){o.casasTabuletas++;o.tabuletas+=h.tablets||0}
    for(const p of s.pacts||[])if(!p.dead&&!p.ended){o.pactosVivos++;o['pacto.'+p.kind]=(o['pacto.'+p.kind]||0)+1}
    const fish=(s.world.deposits||s.nature?.deposits||[]).filter(d=>d.res==='p');
    o.cardume=fish.length?fish.reduce((v,d)=>v+d.stock/d.max,0)/fish.length:0;
    for(const d of s.tech?.devices||[])if(!d.dead){o.obras++;o['obra.'+d.type]=(o['obra.'+d.type]||0)+1}
    o.domados=(s.world.animals||s.nature?.animals||[]).filter(n=>!n.dead&&n.tamer!=null&&!n.wild).length;
    const keys=new Set();for(const a of ad)for(const k in a.instBelief||{})keys.add(k);
    o.chaves=keys.size;o.grupos25=0;o.grupos40=0;o.grupos55=0;
    for(const k of keys){let best=0;for(const g of s.groups){const ms=g.members.map(i=>s.all[i]).filter(m=>m&&!m.dead&&m.adult);if(ms.length<3)continue;best=Math.max(best,ms.reduce((v,a)=>v+(a.instBelief?.[k]?.s||0),0)/ms.length)}
      if(best>=.25)o.grupos25++;if(best>=.4)o.grupos40++;if(best>=.55)o.grupos55++}
    return o}`;
  window.__base = null;
  Bateria.rodar({ sementes: ['rio', 'a1', 'campo', 'terra', 'f7', 'c3', 'vale'], variantes: { base: {} }, minutos: 60, aCada: 5, medir })
    .then(r => {
      window.__base = r;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' }));
      a.download = 'base-60min.json';
      window.__baseLink = a.href;
    });
  return 'rodando';
})()
