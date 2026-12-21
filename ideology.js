/* Objetivos emergentes de necessidades, valores, tecnologia e instituicoes observadas. */
const Ideology=(()=>{
  'use strict';
  const FPM=120;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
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
    for(const a of s.agents){if(a.dead)continue;const g=a.ideologyGoal;if(!g||g.until<=s.frame)a.ideologyGoal=derive(s,a)}
    for(const g of s.groups){
      const goals=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead&&a.ideologyGoal?.until>s.frame).map(a=>a.ideologyGoal.kind);
      const counts=new Map();for(const k of goals)counts.set(k,(counts.get(k)||0)+1);
      const [kind,n]=[...counts].sort((a,b)=>b[1]-a[1])[0]||[];
      g.goals=kind&&n>=Math.max(2,Math.ceil(goals.length*.6))?[{kind,share:n/Math.max(1,goals.length)}]:[];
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
    const st=(s.states||[]).find(x=>!x.dead&&!x.fallen&&x.groups?.has(a.group));
    const stateGoal=st?.goals?.[0]?.kind;
    if(stateGoal==='civicWorks'&&['contribute','construct','found','build'].includes(o.kind))return .05;
    if(stateGoal==='legitimacy'&&['share','gift','rite','ritual'].includes(o.kind))return .05;
    const kind=a.ideologyGoal?.kind;
    if(kind==='survive'||kind==='subsistence')return ['gather','harvest','hunt','fish','cook','fund'].includes(o.kind)?.16:0;
    if(kind==='share')return ['gift','deliver','contribute','fund'].includes(o.kind)?.1:0;
    if(kind==='rite')return ['ritual','rite','plaza'].includes(o.kind)?.1:0;
    if(kind==='protectSacra')return ['guard','patrol','build','contribute'].includes(o.kind)?.12:0;
    if(kind==='publicWork')return ['contribute','construct','found','build'].includes(o.kind)?.08:0;
    if(kind==='exchange')return ['market','barter','trade'].includes(o.kind)?.1:0;
    return 0;
  }
  function init(s){s.ideology={goals:0};if(s.cfg.ideology===0)return;for(const st of s.states||[])st.goals=[]}
  return {init,minute,bias,derive};
})();
