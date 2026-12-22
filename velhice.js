/* Senescência tardia: redução física gradual e reconhecimento de saber
   transmitido. O estoque de conhecimento técnico e linguístico permanece. */
const Velhice=(()=>{
  'use strict';
  const {min,max,exp}=Math;
  const active=s=>s.cfg.velhice!==0;
  const decline=(s,a)=>active(s)?min(1,max(0,(a.age-55)/25)):0;
  const strength=(s,a)=>1-.2*decline(s,a);
  const capacity=(s,a)=>1-.22*decline(s,a);
  const speed=(s,a)=>1-.3*decline(s,a);
  function recovery(s,a,delta){return delta>0?delta*(1-.3*decline(s,a)):delta}
  const knowledge=a=>(a.tech?.size||0)+(a.devKnow?.size||0)+(a.designs?.size||0);
  const peers=(s,a)=>s.agents.filter(b=>b.adult&&!b.dead&&b!==a&&Math.hypot(b.x-a.x,b.y-a.y)<250);
  function recognition(s,a){
    if(!active(s)||a.age<55||!knowledge(a))return 0;
    const group=peers(s,a);
    if(!group.length)return 0;
    const acknowledged=group.reduce((v,b)=>v+Lang.intel(a,b)*min(1,(b.defer?.oficio?.get(a.id)||0)+max(0,Social.rel(b,a.id)-.5)),0);
    // Antiguidade sozinha não gera prestígio: o saber tem de ser conhecido
    // ou reconhecido por quem consegue se comunicar com o mais velho.
    return .14*(1-exp(-knowledge(a)/4))*min(1,acknowledged/2);
  }
  function summary(s){
    if(!active(s))return {};
    const elders=s.agents.filter(a=>!a.dead&&a.age>=55);
    let intelligibility=0,pairs=0;
    for(const a of elders)for(const b of peers(s,a)){intelligibility+=Lang.intel(a,b);pairs++}
    const avg=fn=>elders.length?elders.reduce((v,a)=>v+fn(a),0)/elders.length:0;
    return {idosos:elders.length,saberMedio:avg(knowledge),velocidadeMedia:avg(a=>speed(s,a)),inteligibilidade:pairs?intelligibility/pairs:0,prestigioMedio:avg(a=>recognition(s,a))};
  }
  return {decline,strength,capacity,speed,recovery,recognition,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Velhice',ordem:165,mod:Velhice});