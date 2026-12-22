/* Objetivos emergentes de necessidades, valores, tecnologia e instituicoes observadas. */
const Ideology=(()=>{
  'use strict';
  const FPM=120;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const GOAL_ACTIONS={
    survive:['gather','harvest','hunt','fish','cook','fund'],subsistence:['gather','harvest','hunt','fish','cook','fund'],
    share:['gift','deliver','contribute','fund'],rite:['ritual','rite','plaza'],protectSacra:['guard','patrol','build','contribute'],
    publicWork:['contribute','construct','found','build'],exchange:['market','barter','trade']
  };
  const CULTURE={survive:[.3,.3,.2,.2,.3,.3],subsistence:[.3,.3,.2,.2,.3,.3],share:[.4,.4,.4,.9,.4,.3],rite:[.4,.8,.9,.5,.7,.3],protectSacra:[.5,.8,.9,.6,.6,.2],publicWork:[.6,.6,.6,.6,.8,.5],exchange:[.4,.3,.4,.4,.4,.9]};
  function createIdeologyNode(id,parentId,name,level,targetCul,adicoRules){return {id,parentId,name,level,targetCul,adicoRules,credScore:0,reified:false}}
  function node(s,kind){
    const I=s.ideology??=( {goals:0,nodes:{}} ),id='ideol:'+kind;
    return I.nodes[id]??=(createIdeologyNode(id,kind==='survive'||kind==='subsistence'?'totem:fire':'totem:common',kind,kind==='publicWork'?4:2,CULTURE[kind]||Array(6).fill(.5),[]));
  }
  const food=(s,a)=>s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
  const lang=(s,a)=>typeof Lang!=='undefined'&&Lang.level?Lang.level(s,a):(a.langLevel||1);
  function derive(s,a){
    if(a.dead||!a.adult)return null;
    if(food(s,a)<2||a.energy<24)return {kind:'survive',until:s.frame+2*FPM};
    if((a.cul?.[3]||0)>.68&&a.group>=0)return {kind:'share',until:s.frame+3*FPM};
    if((a.cul?.[2]||0)>.72&&lang(s,a)>=3)return {kind:'rite',until:s.frame+3*FPM};
    const sacred=typeof Conduct!=='undefined'&&typeof Reify!=='undefined'&&a.group>=0&&[...(s.world.funds||[]),...(s.temples||[]),...(s.works||[]),...(s.arch?.houses||[])].some(o=>!o.dead&&dist(a,o)<600&&(()=>{const key=Conduct.sacraKey(o);return !!key&&Reify.has(s,a.group,key,.55,3)})());
    if(sacred&&((a.threat||0)>.25||(a.danger||0)>.25))return {kind:'protectSacra',until:s.frame+2*FPM};
    if(lang(s,a)>=4&&a.writing_system&&a.tech?.size>=3&&typeof Reify!=='undefined'&&Reify.has(s,a.group,'state:'+s.states?.[0]?.id,.55,3))return {kind:'publicWork',until:s.frame+4*FPM};
    if(a.group>=0&&(a.cul?.[5]||0)>.62)return {kind:'exchange',until:s.frame+3*FPM};
    return {kind:'subsistence',until:s.frame+2*FPM};
  }
  function minute(s){
    if(s.cfg.ideology===0)return;
    for(const a of s.agents){if(a.dead)continue;const g=a.ideologyGoal;if(!g||g.until<=s.frame)a.ideologyGoal=derive(s,a);if(a.ideologyGoal){a.ideologyId='ideol:'+a.ideologyGoal.kind;node(s,a.ideologyGoal.kind)}}
    for(const g of s.groups){
      const goals=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead&&a.ideologyGoal?.until>s.frame).map(a=>a.ideologyGoal.kind);
      const counts=new Map();for(const k of goals)counts.set(k,(counts.get(k)||0)+1);
      const [kind,n]=[...counts].sort((a,b)=>b[1]-a[1])[0]||[];
      g.goals=kind&&n>=Math.max(2,Math.ceil(goals.length*.6))?[{kind,share:n/Math.max(1,goals.length)}]:[];
      for(const k of counts.keys()){
        const d=node(s,k),belief=typeof Reify!=='undefined'?Reify.level(s,g.id,'ideol:'+k):{s:0,n:0};
        d.credScore=belief.s;d.reified=typeof Reify!=='undefined'&&Reify.has(s,g.id,'ideol:'+k,.55,3);
      }
    }
    for(const st of s.states||[]){
      if(st.dead||st.fallen)continue;
      const groups=[...st.groups||[]],members=s.agents.filter(a=>!a.dead&&a.group>=0&&groups.includes(a.group));
      const real=groups.some(id=>typeof Reify!=='undefined'&&Reify.has(s,id,'state:'+st.id,.55,3));
      if(!real||members.length<3){st.goals=[];continue}
      const publicWork=members.filter(a=>a.ideologyGoal?.kind==='publicWork').length;
      st.goals=publicWork>=Math.ceil(members.length*.5)?[{kind:'civicWorks',share:publicWork/members.length}]:[{kind:'legitimacy',share:1}];
    }
  }
  function bias(s,a,o){
    if(s.cfg.ideology===0)return 0;
    const base=0,adjusted=applyIdeologicalBias(s,a,o,base);
    const st=(s.states||[]).find(x=>!x.dead&&!x.fallen&&x.groups?.has(a.group));
    const stateGoal=st?.goals?.[0]?.kind;
    if(stateGoal==='civicWorks'&&['contribute','construct','found','build'].includes(o.kind))return adjusted+.05;
    if(stateGoal==='legitimacy'&&['share','gift','rite','ritual'].includes(o.kind))return adjusted+.05;
    return adjusted;
  }
  function applyIdeologicalBias(s,a,action,baseUtility){
    if(s.cfg.ideology===0)return baseUtility;
    const kind=a.ideologyGoal?.kind;
    if(!kind||!GOAL_ACTIONS[kind]?.includes(action.kind))return baseUtility;
    const belief=a.instBelief?.['ideol:'+kind],strength=belief?.s>=.35?belief.s*(belief.trust||.5):.15;
    const target=CULTURE[kind]||[],culture=a.cul||[],affinity=target.length?1-target.reduce((v,x,i)=>v+Math.abs(x-(culture[i]??.5)),0)/target.length:.5;
    let drive=kind==='share'?.1:kind==='protectSacra'?.12:kind==='publicWork'?.08:.1;
    // Scarcity shifts collective doctrines toward immediate provisioning and mutual aid.
    const scarcity=food(s,a)<4;
    if(scarcity&&['share','survive','subsistence'].includes(kind)&&['gift','deliver','contribute','fund','gather','harvest','hunt','fish','cook'].includes(action.kind))drive+=.06;
    return baseUtility+drive*strength*(.5+.5*affinity);
  }
  function init(s){s.ideology={goals:0,nodes:{}};if(s.cfg.ideology===0)return;for(const st of s.states||[])st.goals=[]}
  return {init,minute,bias,derive,createIdeologyNode,applyIdeologicalBias,node};
})();
