/* Subgrupos aninhados (Issue #181). A fusão e a divisão de grupos já saem dos laços (social.js); aqui só se guarda o aninhamento: o grupo absorvido continua
   sendo lembrado como subgrupo (parentId) dos seus antigos membros (a.sub). Se depois um grupo novo se formar com maioria deles, ele reassume o nome antigo.
   O registro some quando restam menos de 2 antigos membros dentro do grupo maior. Só memória e nome: nenhum efeito material. cfg.subgrupos=0 desliga. */
const Subgrupos=(()=>{
  'use strict';
  const on=s=>s.cfg.subgrupos!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const L=s=>s.subgrupos??=[];
  function merged(s,g,parent){
    if(!on(s))return;
    const ids=g.members.filter(i=>{const a=s.all[i];return a&&!a.dead&&a.group===g.id});
    const list=ids.length?ids:g.members.filter(i=>s.all[i]&&!s.all[i].dead);
    for(const x of L(s))if(x.parentId===g.id)x.parentId=parent;
    if(list.length<2)return;
    s.subgrupos=L(s).filter(x=>x.id!==g.id);
    s.subgrupos.push({id:g.id,name:g.name,parentId:parent,members:[...list]});
    for(const i of list)s.all[i].sub=g.id;
    tally(s,'subgrupoNasceu');
  }
  // Grupo recém-formado: se a maioria veio de um subgrupo lembrado, retoma o nome.
  function reborn(s,g){
    if(!on(s))return;
    const x=L(s).find(x=>g.members.filter(i=>x.members.includes(i)).length>g.members.length/2);
    if(!x)return;
    g.name=x.name;s.groupNames[g.id]=x.name;
    for(const i of x.members){const a=s.all[i];if(a&&a.sub===x.id)a.sub=null}
    s.subgrupos=L(s).filter(y=>y!==x);tally(s,'subgrupoVoltou');
  }
  function minute(s){
    if(!on(s)||s.tick%10)return;
    s.subgrupos=L(s).filter(x=>{
      x.members=x.members.filter(i=>{const a=s.all[i];return a&&!a.dead&&a.group===x.parentId});
      if(x.members.length>=2)return true;
      tally(s,'subgrupoSumiu');return false;
    });
  }
  function summary(s){const t=s.tot||{};return {ativos:L(s).map(x=>({nome:x.name,em:s.groupNames?.[x.parentId],membros:x.members.length})),nasceram:t.subgrupoNasceu||0,voltaram:t.subgrupoVoltou||0,sumiram:t.subgrupoSumiu||0}}
  return {merged,reborn,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Subgrupos',ordem:261,mod:Subgrupos});