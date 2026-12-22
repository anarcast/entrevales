/* Efeitos da especialização emergente (Issue #181). Espec (espec.js) só rotula o grupo pelo que os membros já fazem; aqui cada rótulo reforça de leve isso mesmo,
   a cada 10 min: guilda — um membro ensina um ofício a um colega perto (Technic.teach, com os mesmos limites de entendimento); clã, aldeia e exército — os laços
   entre membros próximos crescem; exército — quem é membro se defende um pouco melhor com colega por perto (a.especDef, lido em Life.defense).
   Partido e movimento ficam só como rótulo. cfg.especEfeitos=0 desliga. */
const EspecEfeitos=(()=>{
  'use strict';
  const {hypot}=Math;
  const on=s=>s.cfg.especEfeitos!==0&&s.cfg.espec!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const LACO={'clã':.05,aldeia:.02,'exército':.04};
  function minute(s){
    if(!on(s)){for(const a of s.agents)a.especDef=0;return}
    if(s.tick%10)return;
    for(const a of s.agents)a.especDef=0;
    for(const g of s.groups||[]){
      if(!g.espec)continue;
      const ms=g.members.map(i=>s.all[i]).filter(m=>m&&!m.dead&&m.adult);
      const perto=a=>ms.filter(b=>b!==a&&hypot(a.x-b.x,a.y-b.y)<120);
      if(g.espec==='guilda'){
        for(const a of ms){if(!a.tech?.size)continue;const n=perto(a);if(!n.length)continue;
          if(Technic.teach(s,a,n[Math.floor(s.rng()*n.length)])){tally(s,'especEnsino');break}}
      }else if(LACO[g.espec]){
        for(const a of ms){for(const b of perto(a))if(a.id<b.id){Social.tie(a,b,LACO[g.espec]);tally(s,'especLaco')}
          if(g.espec==='exército'&&perto(a).length)a.especDef=.08}
      }
    }
  }
  function summary(s){const t=s.tot||{};return {ensinos:t.especEnsino||0,lacos:t.especLaco||0,defendendo:s.agents.filter(a=>!a.dead&&a.especDef>0).length}}
  return {minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'EspecEfeitos',ordem:263,mod:EspecEfeitos});