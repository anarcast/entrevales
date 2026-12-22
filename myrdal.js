/* Myrdal: efeitos de difusão e de sucção entre povoados (Issue #119). Um povoado menor ao lado de um bem maior e mais próspero (até 700 px) recebe parte da
   diferença se há caminho gasto entre os dois (difusão: o comércio chega), ou perde um pouco se não há (sucção: só a gente e o excedente saem). A fração de caminho
   é medida no mapa (world.road em 12 pontos da linha), não declarada. Muda só a prosperidade percebida, que pesa na decisão de migrar (polity.js). cfg.myrdal=0 desliga. */
const Myrdal=(()=>{
  'use strict';
  const {hypot}=Math;
  function road(s,a,b){
    const W=s.world;if(!W.road)return 0;let n=0;
    for(let i=1;i<=12;i++){const t=i/13;if(W.road[W.cellOf(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)]>=1)n++}
    return n/12;
  }
  function apply(s,out){
    if(s.cfg.myrdal===0||out.length<2)return;
    const base=out.map(o=>o.prosper);
    out.forEach((o,i)=>{
      let j=-1;
      out.forEach((b,k)=>{if(k!==i&&b.people>=o.people*1.5&&base[k]>base[i]&&hypot(b.x-o.x,b.y-o.y)<700&&(j<0||base[k]>base[j]))j=k});
      if(j<0)return;
      const c=road(s,o,out[j]),d=base[j]-base[i];
      o.prosper=base[i]+d*(.3*c-.1*(1-c));
      const t=s.tot??={};t.myrdalDifusao=(t.myrdalDifusao||0)+d*.3*c;t.myrdalSuccao=(t.myrdalSuccao||0)+d*.1*(1-c);
    });
  }
  return {apply,road};
})();(globalThis.EntrevalesMods??=[]).push({nome:'Myrdal',ordem:267,mod:Myrdal});
