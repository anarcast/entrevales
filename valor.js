/* R1-2: investimentos na mesma unidade de valor de um turno. */
const Valor=(()=>{
  'use strict';
  const on=s=>s.cfg.valorProjeto!==0;
  const horizonte=(s,a,vida=Infinity)=>Math.max(0,Math.min(12,vida));
  function projeto(s,a,{fluxoPorMin,vida=Infinity,turnosFaltam=1,custoMaterial=0,partilha=1,chanceTerminar=1,custoTurno=0}){
    const turnos=Math.max(1,turnosFaltam);
    const chance=Math.max(0,Math.min(1,chanceTerminar));
    const beneficio=fluxoPorMin*horizonte(s,a,vida)*chance*partilha;
    return (beneficio-custoMaterial)/turnos-custoTurno;
  }
  return {on,horizonte,projeto};
})();
