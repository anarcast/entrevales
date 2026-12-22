/* Distribuição explícita de reservas iniciais por perfil, utilizada na
   sondagem de saque. As dotações entram antes da medição do estoque inicial. */
const Sondagem=(()=>{
  'use strict';
  function init(s){
    for(const a of s.agents){
      if(a.cave.owner!==a)continue;
      const food=s.cfg.profiles?.[a.profile]?.initialFood;
      if(Number.isFinite(food))a.cave.stock.f=Math.max(0,Math.min(8,food));
    }
  }
  return {init};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Sondagem',ordem:100,mod:Sondagem});