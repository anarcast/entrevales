/* Interesse material da elite na coesão (SPEC §19.5, Issue #110). Quem é porta-voz de um grupo ganha com ele na proporção de quantos o seguem (deferência medida,
   a.defer): quanto maior o séquito, mais tem a perder se o grupo se desfaz. Esse interesse (a.eliteStake = seguidores/(seguidores+8)) vezes a falta de laço entre
   ele e o grupo aumenta o valor de oferecer um banquete (polity.js). Nada obriga: continua sendo decisão contra o custo da comida. cfg.elite=0 desliga. */
const Elite=(()=>{
  'use strict';
  const {min,max}=Math;
  const on=s=>s.cfg.elite!==0;
  function minute(s){
    if(s.tick%5)return;
    for(const a of s.agents){a.eliteStake=0;a.eliteGap=0}
    if(!on(s))return;
    for(const g of s.groups||[]){
      const L=s.all[g.leader];if(!L||L.dead||!L.adult)continue;
      const ms=g.members.map(i=>s.all[i]).filter(m=>m&&!m.dead&&m.adult&&m!==L);if(ms.length<2)continue;
      let fol=0,tie=0;
      for(const m of ms){let d=0;if(m.defer)for(const k in m.defer)d+=m.defer[k].get(L.id)||0;if(d>.3)fol++;tie+=min(1,max(0,Social.rel(L,m.id)))}
      L.eliteStake=fol/(fol+8);L.eliteGap=1-tie/ms.length;
    }
  }
  const push=a=>(a.eliteStake||0)*(a.eliteGap||0);
  function summary(s){const L=s.agents.filter(a=>!a.dead&&a.eliteStake>0);return {lideresComInteresse:L.length,media:L.length?+(L.reduce((v,a)=>v+a.eliteStake,0)/L.length).toFixed(3):0}}
  return {minute,push,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Elite',ordem:264,mod:Elite});