/* Sombra da dívida social no voto (SPEC §20.2 big-man; Issue #101, parte do voto). Quem deve favores (a.debtTo: banquete, comida recebida) ao líder do grupo e ia
   votar contra ele às vezes muda o voto: chance .3 por unidade devida, no máximo .6. Não há cargo de "big-man": a força vem só do que ele distribuiu e ainda não foi
   retribuído, e some quando a dívida é paga ou esquecida. cfg.dividaVoto=0 desliga. Guarda/serviço por dívida NÃO feito (a servidão fica em regras.js). */
const DividaVoto=(()=>{
  'use strict';
  const {min}=Math;
  function sway(s,g,yes,ballots){
    if(s.cfg.dividaVoto===0||!g||!ballots?.has(g.leader))return yes;
    const stance=ballots.get(g.leader);
    for(const [id,v] of ballots){
      if(v===stance||id===g.leader)continue;
      const owed=s.all[id]?.debtTo?.get(g.leader)||0;
      if(owed<.2||s.rng()>=min(.6,.3*owed))continue;
      ballots.set(id,stance);yes+=stance?1:-1;
      const t=s.tot??={};t.votosPorDivida=(t.votosPorDivida||0)+1;
    }
    return yes;
  }
  return {sway};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'DividaVoto',ordem:268,mod:DividaVoto});