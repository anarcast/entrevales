/* Mobilizacao: modo de guerra e punição à deserção (SPEC §19.5, vetor 3; Bowles & Gintis, altruísmo paroquial; Issue #115).
     Enquanto o grupo está em guerra (Polity.wars), quem serve (está num exército ou de turno de guarda) ganha prestígio militar: colegas do grupo
     a menos de 300 px o seguem mais (addDefer 'guerra'), em proporção ao que a guerra já custou. Quem ignora o chamado (adulto são, descansado,
     fora do serviço, enquanto uma fração do grupo serve) sofre pressão reputacional dos colegas, tão forte quanto a fração que serve, e mais
     entre quem valoriza o grupo (cul[3]). Quem deserta de um exército (exercito.js) é marcado (a.deserter), sofre rancor dos colegas de grupo
     próximos, perde 30% da comida que leva para o comandante (econ.give, conservado) e fica sem a boa-fé do grupo até a guerra acabar (a.deserter
     guarda o id da guerra). Nada fixo por regime: só a fração que serve, o custo da guerra e a cultura de cada um. cfg.modoGuerra=0 desliga. */
const Mobilizacao = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const SERVE=new Set(['guard','duty','muster','march']);
  const serving=a=>a.army!=null||SERVE.has(a.task?.kind);
  function init(s){s.mobil={}}
  function minute(s){
    if(s.cfg.modoGuerra===0||s.tick%2||!s.pol?.wars)return;
    for(const w of s.pol.wars){
      if(w.over)continue;
      const cost=clamp(((w.loss?.a||0)+(w.loss?.b||0))/10);
      for(const gid of [w.a,w.b]){
        const mem=s.agents.filter(a=>!a.dead&&a.adult&&a.group===gid&&Life.canFight(a));
        if(mem.length<3)continue;
        const sv=mem.filter(serving),frac=sv.length/mem.length;
        s.mobil[gid]={frac:+frac.toFixed(2),servem:sv.length,n:mem.length};
        // Prestígio: dois colegas próximos de cada soldado o seguem um pouco mais.
        for(const a of sv){
          let k=0;for(const b of mem){if(b===a||serving(b)&&k>0)continue;if(hypot(a.x-b.x,a.y-b.y)<300){Polity.addDefer(b,a,'guerra',.012*(1+2*cost));if(++k>=2)break}}
          tally(s,'mobilPrestigio',.01);
        }
        if(frac<.1)continue;
        // Pressão sobre quem não responde ao chamado.
        for(const a of mem){
          if(serving(a)||a.energy<40||(typeof Health!=='undefined'&&Health.doente(a))||s.rng()>.12)continue;
          const obs=mem.find(b=>b!==a&&serving(b)===false&&hypot(a.x-b.x,a.y-b.y)<300);if(!obs)continue;
          const wt=.05*frac*(.6+.8*(a.cul?.[3]??.5));
          Social.observe(s,obs,a.id,false,wt);a.ignorouChamado=(a.ignorouChamado||0)+1;
          tally(s,'mobilIgnorou');
        }
      }
    }
  }
  // Chamada pelo exercito.js no momento em que alguém deixa o exército.
  function deserted(s,a,army,cmd){
    if(s.cfg.modoGuerra===0)return;
    a.deserter=army.war?.id??army.war??1;a.deserterAt=s.frame;a.deserções=(a.deserções||0)+1;
    tally(s,'mobilDesertor');
    for(const b of s.agents)if(b!==a&&!b.dead&&b.group===a.group&&hypot(a.x-b.x,a.y-b.y)<400)Social.grudge(b,a.id,.3);
    const c=cmd&&!cmd.dead?cmd:null;
    if(c){let left=.3*s.econ.foodOf(a.stock),moved=0;for(const k of s.econ.FOOD){if(left<=1e-9)break;const x=s.econ.give(a,c,k,min(left,a.stock[k]||0));left-=x;moved+=x}tally(s,'mobilConfisco',moved)}
  }
  function summary(s){
    const t=s.tot||{},r=x=>+(x||0).toFixed(2);
    return {desertores:t.mobilDesertor||0,confiscado:r(t.mobilConfisco),ignoraram:t.mobilIgnorou||0,prestigio:r(t.mobilPrestigio),grupos:s.mobil||{}};
  }
  return {init,minute,deserted,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Mobilizacao',ordem:100,mod:Mobilizacao});