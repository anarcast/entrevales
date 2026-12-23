/* R1-7: small, seeded Gumbel variation among positive alternatives. */
const Escolha=(()=>{
  'use strict';
  function iniciar(s,a,initial){
    const avg=Number.isFinite(a.vAvg)?Math.max(0,a.vAvg):.5;
    const noise=.12*Math.max(0,s.cfg.escolhaRuido??1)*avg;
    const score=value=>{
      if(noise<=0)return value;
      const u=Math.min(1-1e-12,Math.max(1e-12,s.rng()));
      return value-noise*Math.log(-Math.log(u));
    };
    let bestScore=score(initial),raw=initial;
    function consider(value){
      if(!(value>0)||!Number.isFinite(value))return false;
      raw=Math.max(raw,value);
      const rank=score(value);
      if(rank<=bestScore)return false;
      bestScore=rank;
      return true;
    }
    return {consider,maior:()=>raw};
  }
  return {iniciar};
})();
