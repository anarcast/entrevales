/* Ração curada: carne ou peixe, sal e tempero. Conservação em Technic e
   autonomia de campanha medida pelo alimento que os soldados carregam. */
const Racao=(()=>{
  'use strict';
  const {min,max,exp}=Math;
  const active=s=>s.cfg.racaoCurada!==0;
  const amount=(a,k)=>(a.stock[k]||0)+(a.cave.stock[k]||0);
  const stats=s=>s.racao??={descobertas:0,produzida:0,consumida:0,consumidaGuerra:0,homensMin:0};
  const operation={
    n:3,t:.5,y:.85,amt:[1,.3,.15],situated:true,
    need:(x,y,z)=>!!(x&&y&&z&&(x.stem==='carne'||x.stem==='peixe')&&x.E>0&&(y.stem==='sal'||y.stem==='sal marinho')&&(z.stem==='temperos'||z.stem==='especiarias')),
    f:([x])=>({...x,H:.035,Z:1.5,salted:1,ration:1}),
    name:([x])=>'ração curada de '+x.stem,gn:()=>'fs'
  };
  function minute(s){
    if(!active(s)||typeof Descoberta==='undefined')return;
    for(const a of s.agents){
      if(a.dead||!a.adult)continue;
      for(const food of ['m','p']){
        if(amount(a,food)<1)continue;
        const salt=['l','sm'].find(k=>amount(a,k)>=.3);
        const spice=['q','es'].find(k=>amount(a,k)>=.15);
        if(!salt||!spice)continue;
        if(Descoberta.spark(s,a,'curar('+[food,salt,spice].join(',')+')','carne ou peixe junto ao sal e ao tempero',1+(a.army!=null?1:0))){
          stats(s).descobertas++;
          s.emit('build',a.id,a.name+' descobriu como conservar uma ração com sal e tempero.',1,a.x,a.y);
        }
      }
    }
  }
  function value(s,a,k,v){
    if(!active(s)||!s.econ.GOODS[k]?.props?.ration)return v;
    // A duração tem valor mesmo sem guerra; quem marcha valoriza mais a reserva transportável.
    const reserve=.35+(a.army!=null?.65:0);
    return v+reserve*exp(-amount(a,k)/3);
  }
  function produced(s,r,n){if(active(s)&&r.op==='curar'&&n>0)stats(s).produzida+=n}
  function ate(s,a,k,n){
    if(!active(s)||!s.econ.GOODS[k]?.props?.ration)return;
    const t=stats(s);t.consumida+=n;
    if(a.army!=null)t.consumidaGuerra+=n;
  }
  function campaignLimit(s,men){
    if(!active(s)||!men.length)return 10;
    const keys=s.econ.FOOD.filter(k=>s.econ.GOODS[k]?.props?.ration);
    const carried=men.reduce((n,a)=>n+keys.reduce((v,k)=>v+(a.stock[k]||0),0),0);
    // O limite antigo era dez minutos. Só a provisão transportada, e não a despensa distante,
    // permite prolongar a campanha. A moral e a dissolução continuam a ser avaliadas.
    if(carried>0)stats(s).homensMin+=men.filter(a=>keys.some(k=>(a.stock[k]||0)>0)).length;
    return 10+min(6,max(0,2*carried/men.length));
  }
  function summary(s){return active(s)?{...stats(s)}:{}}
  return {minute,ate,operation,value,produced,campaignLimit,summary};
})();
Technic.OPS.curar=Racao.operation;
(globalThis.EntrevalesMods??=[]).push({nome:'Racao',ordem:140,mod:Racao});