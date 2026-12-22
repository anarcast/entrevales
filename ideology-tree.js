/* Árvore endógena de ideologias e cismas culturais (SPEC §34.2). */
const IdeologyTree = (() => {
  'use strict';
  const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  const BRANCHES={
    quota:{name:'Comunidade da Base',axis:3,up:true},sacra:{name:'Culto da Fogueira',axis:1,up:true},
    famine:{name:'Comunidade da Partilha',axis:3,up:true},prestige:{name:'Tradição dos Ancestrais',axis:2,up:true}
  };
  function affinity(a,target){return 1-target.reduce((v,x,i)=>v+Math.abs((a.cul?.[i]??.5)-x),0)/Math.max(1,target.length)}
  function init(s){
    const T=s.ideologyTree={nodes:[],next:0,splits:0,rejected:0,lastQuota:s.reg?.quotaFission||0,lastSacra:s.tot?.sacraViol||0};
    for(const g of s.groups||[])T.nodes.push({id:'totem:'+g.id,parentId:null,name:'Totemismo Primordial · '+g.name,level:1,group:g.id,trigger:'origin',targetCul:[.5,.5,.5,.5,.5,.5],members:[...g.members],side:{kind:'ideology',id:'totem:'+g.id},goals:[{kind:'protectSacra',share:1}],born:s.frame,reified:false});
  }
  function triggerFor(s,g,T){
    if((s.reg?.quotaFission||0)>T.lastQuota||g.members.some(id=>(s.all[id]?.grievance||0)>=6))return 'quota';
    if((s.tot?.sacraViol||0)>T.lastSacra)return 'sacra';
    const alive=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead);
    if(alive.length>=3&&alive.filter(a=>s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave?.stock)<2.5).length>=Math.max(2,Math.ceil(alive.length*.3)))return 'famine';
    const outsiders=s.agents.filter(a=>!a.dead&&a.group!==g.id&&a.adult&&(a.status||0)>.8);
    if(alive.length>=3&&outsiders.some(b=>alive.filter(a=>dist(a,b)<300&&(a.ties?.get(b.id)||0)>.2&&Math.abs((a.cul?.[5]??.5)-(b.cul?.[5]??.5))>.18).length>=2))return 'prestige';
    return null;
  }
  function found(s,g,parent,trigger){
    const spec=BRANCHES[trigger],members=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead);
    if(members.length<3)return null;
    const seed=members.reduce((best,a)=>!best||(spec.up?(a.cul?.[spec.axis]??.5)>(best.cul?.[spec.axis]??.5):(a.cul?.[spec.axis]??.5)<(best.cul?.[spec.axis]??.5))?a:best,null);
    const target=(seed.cul||Array(6).fill(.5)).slice();
    const adherents=members.filter(a=>affinity(a,target)>=.35);
    if(adherents.length<3)return null;
    const T=s.ideologyTree,id='ideol:'+g.id+':'+T.next++,node={id,parentId:parent.id,name:spec.name,level:parent.level+1,group:g.id,trigger,targetCul:target,members:adherents.map(a=>a.id),side:{kind:'ideology',id,group:g.id},goals:[{kind:trigger==='famine'||trigger==='quota'?'share':trigger==='sacra'?'protectSacra':'rite',share:1}],born:s.frame,reified:false};
    for(const a of adherents){a.ideologyId=id;a.ideologyBranch=id;if(typeof Reify!=='undefined')Reify.bump(a,'ideol:'+node.goals[0].kind,.12)}
    T.nodes.push(node);T.splits++;return node;
  }
  function minute(s){
    if(s.cfg.ideology===0)return;
    const T=s.ideologyTree??(init(s),s.ideologyTree);
    for(const g of s.groups||[]){
      const trigger=triggerFor(s,g,T);if(!trigger)continue;
      const parent=T.nodes.filter(n=>n.group===g.id).sort((a,b)=>b.level-a.level)[0];
      if(!parent||s.frame-parent.born<10*FPM)continue;
      const n=found(s,g,parent,trigger);if(n)break;T.rejected++;
    }
    T.lastQuota=s.reg?.quotaFission||T.lastQuota;T.lastSacra=s.tot?.sacraViol||T.lastSacra;
  }
  function summary(s){const T=s.ideologyTree||{nodes:[],splits:0,rejected:0};return {nodes:T.nodes.length,splits:T.splits,rejected:T.rejected,branches:T.nodes.filter(n=>n.parentId).map(n=>({id:n.id,name:n.name,trigger:n.trigger,adherents:n.members.length,targetCul:n.targetCul}))}}
  return {init,minute,affinity,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'IdeologyTree',ordem:130,mod:IdeologyTree});
