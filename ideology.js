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
  // #595: ações que existem como tarefas e que mostram cada doutrina coletiva (GOAL_ACTIONS acima tem tarefas que não existem).
  const ACT2={share:['gift','deliver','contribute','deposit','feast','redistribute','cuidar','aid'],rite:['ritual','rite','plaza','burnoffer','flagrite','recite'],
    protectSacra:['guard','contribute','preservesacra','defense','extinguish'],publicWork:['contribute','construct','found','monument','repair','cleanditch','digditch','pave'],
    exchange:['market','exchange','lend','credit']};
  const CULTURE={survive:[.3,.3,.2,.2,.3,.3],subsistence:[.3,.3,.2,.2,.3,.3],share:[.4,.4,.4,.9,.4,.3],rite:[.4,.8,.9,.5,.7,.3],protectSacra:[.5,.8,.9,.6,.6,.2],publicWork:[.6,.6,.6,.6,.8,.5],exchange:[.4,.3,.4,.4,.4,.9]};
  function createIdeologyNode(id,parentId,name,level,targetCul,adicoRules){return {id,parentId,name,level,targetCul,adicoRules,credScore:0,reified:false}}
  function node(s,kind){
    const I=s.ideology??=( {goals:0,nodes:{}} ),id='ideol:'+kind;
    return I.nodes[id]??=(createIdeologyNode(id,kind==='survive'||kind==='subsistence'?'totem:fire':'totem:common',kind,kind==='publicWork'?4:2,CULTURE[kind]||Array(6).fill(.5),[]));
  }
  const food=(s,a)=>s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
  const lang=(s,a)=>typeof Lang!=='undefined'&&Lang.level?Lang.level(s,a):(a.langLevel||1);
  // Objetivo pelo peso dos motivos (Issue #48), no lugar de uma escada fixa de prioridades. Cada objetivo tem a sua força,
  // medida pelo quanto o motivo passa do limiar em que antes ele valia:
  //   sobreviver  falta de comida (< 2) ou de energia (< 24), pesando 2 (fome vem primeiro quando aperta, mas não sempre);
  //   partilhar   valor de partilha (cul[3]) acima de .68, para quem tem grupo;
  //   rito        valor do sagrado (cul[2]) acima de .72, vezes a língua (nível 3 ou mais para valer inteiro);
  //   proteger o sagrado  ameaça ou perigo acima de .25, se há sacra reificada do grupo a até 600 px;
  //   obra pública  língua 4, escrita, 3 técnicas e Estado reificado (todos), pela técnica que tiver;
  //   troca       valor da troca (cul[5]) acima de .62, para quem tem grupo.
  // Vence o mais forte; empate fica com o primeiro da lista. Sem motivo nenhum, subsistência. cfg.objetivosEV=0 volta à escada.
  // O Estado do grupo da pessoa, vivo; não o primeiro da lista (#577). cfg.estadoProprio=0 volta ao primeiro.
  const ownState=(s,a)=>'state:'+(s.cfg.estadoProprio===0?s.states?.[0]:(s.states||[]).find(x=>x&&!x.dead&&!x.fallen&&x.groups?.has(a.group)))?.id;
  function derive(s,a){
    if(a.dead||!a.adult)return null;
    if(s.cfg.objetivosEV===0)return deriveLadder(s,a);
    const DUR={survive:2,share:3,rite:3,protectSacra:2,publicWork:4,exchange:3};
    const cl=x=>Math.max(0,Math.min(1,x)),c=a.cul||[],L=lang(s,a),f=food(s,a);
    const sc={};
    sc.survive=2*Math.max(cl((2-f)/2),cl((24-a.energy)/24));
    if(a.group>=0)sc.share=cl(((c[3]||0)-.68)/.32);
    sc.rite=cl(((c[2]||0)-.72)/.28)*Math.min(1,L/3);
    const risk=Math.max(a.threat||0,a.danger||0);
    if(risk>.25&&a.group>=0&&sacredNear(s,a))sc.protectSacra=cl((risk-.25)/.5)+.2;
    if(L>=4&&a.writing_system&&a.tech?.size>=3&&typeof Reify!=='undefined'&&Reify.has(s,a.group,ownState(s,a),.55,3))sc.publicWork=cl(a.tech.size/6);
    if(a.group>=0)sc.exchange=cl(((c[5]||0)-.62)/.38);
    let kind='subsistence',bv=0;
    for(const k in sc)if(sc[k]>bv){bv=sc[k];kind=k}
    return {kind,until:s.frame+(DUR[kind]||2)*FPM};
  }
  const sacredNear=(s,a)=>typeof Conduct!=='undefined'&&typeof Reify!=='undefined'&&[...(s.world.funds||[]),...(s.temples||[]),...(s.works||[]),...(s.arch?.houses||[])].some(o=>!o.dead&&dist(a,o)<600&&(()=>{const key=Conduct.sacraKey(o);return !!key&&Reify.has(s,a.group,key,.55,3)})());
  function deriveLadder(s,a){
    if(food(s,a)<2||a.energy<24)return {kind:'survive',until:s.frame+2*FPM};
    if((a.cul?.[3]||0)>.68&&a.group>=0)return {kind:'share',until:s.frame+3*FPM};
    if((a.cul?.[2]||0)>.72&&lang(s,a)>=3)return {kind:'rite',until:s.frame+3*FPM};
    const sacred=typeof Conduct!=='undefined'&&typeof Reify!=='undefined'&&a.group>=0&&[...(s.world.funds||[]),...(s.temples||[]),...(s.works||[]),...(s.arch?.houses||[])].some(o=>!o.dead&&dist(a,o)<600&&(()=>{const key=Conduct.sacraKey(o);return !!key&&Reify.has(s,a.group,key,.55,3)})());
    if(sacred&&((a.threat||0)>.25||(a.danger||0)>.25))return {kind:'protectSacra',until:s.frame+2*FPM};
    if(lang(s,a)>=4&&a.writing_system&&a.tech?.size>=3&&typeof Reify!=='undefined'&&Reify.has(s,a.group,ownState(s,a),.55,3))return {kind:'publicWork',until:s.frame+4*FPM};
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
    if(!kind)return baseUtility;
    const novo=s.cfg.objetivoAcao!==0&&!!ACT2[kind];
    if(novo?!ACT2[kind].includes(action.kind):!GOAL_ACTIONS[kind]?.includes(action.kind))return baseUtility;
    const belief=a.instBelief?.['ideol:'+kind],strength=belief?.s>=.35?belief.s*(belief.trust||.5):.15;
    const target=CULTURE[kind]||[],culture=a.cul||[],affinity=target.length?1-target.reduce((v,x,i)=>v+Math.abs(x-(culture[i]??.5)),0)/target.length:.5;
    // #595: o objetivo coletivo é motivo de ação na medida em que a pessoa crê nele. O empurrão é proporcional ao valor
    // típico das opções dela (vAvg), para não sumir ao lado de opções que valem ~3: ~2% só com o objetivo, até 15% com crença plena
    // (crença × confiança, como no portão). Só desempata escolhas próximas; sobreviver/subsistir seguem como antes. cfg.objetivoAcao=0 volta ao antigo.
    if(novo){
      const conv=belief?belief.s*Math.min(1,(belief.trust??.6)/.6):0;
      return baseUtility+.15*(.2+.8*conv)*(.5+.5*affinity)*Math.max(1,a.vAvg||1);
    }
    let drive=kind==='share'?.1:kind==='protectSacra'?.12:kind==='publicWork'?.08:.1;
    // Scarcity shifts collective doctrines toward immediate provisioning and mutual aid.
    const scarcity=food(s,a)<4;
    if(scarcity&&['share','survive','subsistence'].includes(kind)&&['gift','deliver','contribute','fund','gather','harvest','hunt','fish','cook'].includes(action.kind))drive+=.06;
    return baseUtility+drive*strength*(.5+.5*affinity);
  }
  function init(s){s.ideology={goals:0,nodes:{}};if(s.cfg.ideology===0)return;for(const st of s.states||[])st.goals=[]}
  return {GOAL_ACTIONS,init,minute,bias,derive,createIdeologyNode,applyIdeologicalBias,node};
})();
