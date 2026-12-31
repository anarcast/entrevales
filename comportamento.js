/* SPEC 31: aspiration, reactive games and coordinated group work. */
const Comportamento=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120;
  const on=s=>s.cfg.comportamento31!==0;
  const clamp=x=>max(0,min(1,x));
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const key=o=>o.kind+':'+(o.site?.uid||'')+':'+(o.r||o.recipe?.id||'');
  const KINDS=new Set(['jointSupport']);
  const habits=new Set(['gather','harvest','extract','hunt','craft','process','cook','fund','fish','rest','pause']);
  function begin(s,a){
    if(!on(s)||!a.adult)return;
    const food=s.econ.FOOD.reduce((n,k)=>n+CavernaUso.available(a,k),0);
    const need=clamp((60-a.energy)/60)+clamp((2-food)/2);
    const expectation=.65+.35*(a.cul?.[5]??.5);
    a.aspiration=max(.1,(a.vAvg??.5)*(expectation+.25*need));
    a._habitChoice={ready:food>=2&&a.energy>=55&&(a.threat||0)<.4,n:0,best:null};
  }
  function observe(s,a,o,v){
    const C=a._habitChoice;if(!on(s)||!C)return;C.n++;
    if(!C.ready||!habits.has(o.kind)||v<a.aspiration)return;
    const h=a.habits?.get(key(o));
    if(!h||h.success<.55||s.frame-h.at>20*FPM)return;
    if(!C.best||v>C.best.value)C.best={...o,value:v};
  }
  function choose(s,a,best,forced){
    const C=a._habitChoice;delete a._habitChoice;
    if(!on(s)||!C||forced)return best;
    if(C.best){tally(s,'habitChoices');return C.best}
    const cost=.025*Math.log1p(C.n);
    a.energy=max(0,a.energy-cost);tally(s,'deliberationChoices');tally(s,'deliberationCost',cost);
    return best;
  }
  function learned(s,a,t,got){
    if(!on(s)||!habits.has(t.kind))return;
    const H=a.habits??=new Map(),k=key(t),h=H.get(k)||{success:.5};
    H.set(k,{success:.75*h.success+.25*(got>0||t.kind==='rest'||t.kind==='pause'?1:0),at:s.frame});
    if(H.size>40)H.delete(H.keys().next().value);
  }
  function prefs(a){
    const g=a.behavior5D||{},c=a.behaviorCulture;
    if(!c)return g;
    const result={...g};
    for(const k in c)result[k]=.7*(g[k]??0)+.3*c[k];
    return result;
  }
  function imitate(s,a,b){
    if(!on(s)||!a.behavior5D||!b.behavior5D)return;
    const p=prefs(b),g=a.behavior5D,c=a.behaviorCulture??={};
    for(const k in g)c[k]=(c[k]??g[k])+.16*(p[k]-(c[k]??g[k]));
    tally(s,'behaviorCultureCopy');
  }
  // Reactive strategies are derived from inherited traits and the observed previous round.
  function reaction(a,b){
    const t=a.strategy||{},p=prefs(a),h=a.reactiveGames?.get(b.id);
    if(!h)return 0;
    if((p.strongReciprocity||0)>.7&&h.defected)return -.25;
    if((t.loyal||0)>.7&&h.defected)return -.2;
    if((t.copy||0)>.55)return h.peer?.18:-.18;
    return h.own===h.peer?.12:-.12;
  }
  function adjustGame(s,a,b,m){
    if(!on(s))return m;
    const A=reaction(a,b),B=reaction(b,a);
    return m.map((v,i)=>[v[0]+(i<2?A:0),v[1]+(i%2===0?B:0)]);
  }
  function recordGame(s,a,b,g,seq){
    if(!on(s))return;
    for(const [x,y,own,peer] of [[a,b,g.a,g.b],[b,a,g.b,g.a]]){
      const H=x.reactiveGames??=new Map(),old=H.get(y.id);
      H.set(y.id,{own,peer,defected:!!old?.defected||!peer});
      if(H.size>60)H.delete(H.keys().next().value);
    }
    const m=g.matrix;
    const pd=m[2][0]>m[0][0]&&m[0][0]>m[3][0]&&m[3][0]>m[1][0];
    const stag=m[0][0]>m[2][0]&&m[3][0]>m[1][0]&&m[0][0]>m[3][0];
    tally(s,'game_'+(seq?'trust':pd?'prisoner':stag?'stag':'other'));
  }
  function coordinate(s,g,members,joint){
    if(!on(s)||!joint)return joint;
    const eligible=members.filter(a=>a.energy>=40);
    if(eligible.length<3)return joint;
    const leader=eligible.slice().sort((a,b)=>(b.status||0)-(a.status||0))[0];
    let target=null,kind=joint.kind;
    const predators=s.world.animals.filter(n=>!n.dead&&n.wild&&Nature.SPECIES[n.species]?.risk>=.5&&dist(n,leader)<250);
    if(kind==='survival'&&predators.length){target=predators.sort((a,b)=>dist(a,leader)-dist(b,leader))[0];kind='hunt'}
    if(kind==='craft'||kind==='collective'){
      target=s.works.find(w=>!w.done&&!w.dead&&dist(w,leader)<350);
      if(target)kind='build';
    }
    if(!target)return joint;
    const roles=new Map([[leader.id,'leader']]);
    const ranked=eligible.filter(a=>a!==leader).sort((a,b)=>b.strength-a.strength);
    ranked.forEach((a,i)=>roles.set(a.id,i<Math.ceil(ranked.length/2)?'vanguard':'support'));
    return {...joint,kind,target:target.uid,leader:leader.id,roles,syncTick:s.frame+min(65,max(15,Math.ceil(dist(leader,target)/3)))};
  }
  function jointBias(s,a,o,joint){
    if(!on(s)||!joint?.roles?.has(a.id)||joint.until<=s.frame)return 0;
    const target=s.objects.get(joint.target);if(!target||target.dead||target.done)return 0;
    const role=joint.roles.get(a.id),same=o.site===target||o.work===target;
    const kind=joint.kind==='hunt'?o.kind==='hunt':o.kind==='contribute'||o.kind==='found';
    if(kind&&same&&role!=='support')return .18*(a.vAvg??1)*(s.frame>=joint.syncTick?1:.4);
    if(role==='support'&&o.site&&dist(o.site,target)<100&&['guard','deliver','contribute','gather'].includes(o.kind))return .1*(a.vAvg??1);
    return 0;
  }
  function waitJoint(s,a,t){
    if(!on(s)||t.elapsed>0||a.combat?.role==='defender')return false;
    const j=s.groups.find(g=>g.id===a.group)?.jointAction;
    if(!j?.roles?.has(a.id)||j.until<=s.frame||s.frame>=j.syncTick||j.roles.get(a.id)==='support')return false;
    if((j.kind==='hunt'&&t.kind==='hunt'||j.kind==='build'&&t.kind==='contribute')&&(t.work||t.site)?.uid===j.target){
      const ready=s.agents.filter(b=>b!==a&&!b.dead&&j.roles.has(b.id)&&j.roles.get(b.id)!=='support'&&b.task?.phase==='work'&&(b.task.work||b.task.site)?.uid===j.target).length;
      if(ready>=1)return false;
      tally(s,'jointWait');return true;
    }
    return false;
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.energy<40)return;
    const j=s.groups.find(g=>g.id===a.group)?.jointAction;
    if(j?.roles?.get(a.id)!=='support'||j.until<=s.frame||j.kind!=='hunt')return;
    const target=s.objects.get(j.target);if(!target||target.dead)return;
    const allies=s.agents.filter(b=>!b.dead&&j.roles.has(b.id)&&j.roles.get(b.id)!=='support'&&dist(b,target)<180);
    const ally=allies.filter(b=>b.energy<70).sort((x,y)=>x.energy-y.energy)[0];
    if(!ally||s.econ.foodOf(a.stock)<1.2)return;
    const angle=Math.atan2(ally.y-target.y,ally.x-target.x);
    const x=max(12,min(s.world.w-12,target.x+Math.cos(angle)*80));
    const y=max(22,min(s.world.h-12,target.y+Math.sin(angle)*80));
    if(s.world.bank(x,y)<6)return;
    const site={kind:'spot',uid:'jointSupport'+j.target,x,y};
    const v=(a.vAvg??1)*(.3+.6*(70-ally.energy)/70)*(.5+a.solidarity)-ctx.travel(site)-ctx.work(.15);
    ctx.consider({kind:'jointSupport',site,ally:ally.id,jointTarget:j.target,t:.15},v);
  }
  function finish(s,a,t){
    const b=s.all[t.ally],target=s.objects.get(t.jointTarget);
    if(!b||b.dead||!target||target.dead||dist(a,b)>65||dist(a,target)>115)return 0;
    const k=s.econ.FOOD.find(k=>(a.stock[k]||0)>.6);if(!k)return 0;
    const n=s.econ.give(a,b,k,min(.5,(a.stock[k]||0)-.25));
    if(n>0){tally(s,'jointSupportFood',n);Social.tie(b,a,.05);a.detail='Levou suprimento ao companheiro na cacada.'}
    return n;
  }
  const label=()=>['Levando suprimento ao grupo','guard'];
  function acceptShare(s,a,amount,fair){
    if(!on(s)||amount<=0)return amount>0;
    const alpha=prefs(a).inequityAlpha||0;
    const need=1+max(0,(65-a.energy)/40);
    const yes=amount*need>=alpha*max(0,fair-amount);
    tally(s,'game_ultimatum');if(!yes)tally(s,'ultimatumRejected');return yes;
  }
  function goals(s,entity,kind,head,members,site){
    const belief=members.filter(a=>Reify.has(s,a,kind+':'+entity.id)).length/max(1,members.length);
    if(belief<.55&&kind!=='group'){if(entity.side)entity.side.goals=null;return}
    const stock=kind==='fund'?entity.stock:head?.cave?.stock;
    let reserve=stock?s.econ.foodOf(stock):0;
    if(kind==='group'){
      reserve=members.reduce((n,a)=>n+s.econ.foodOf(a.stock),0);
      for(const c of new Set(members.map(a=>a.cave)))reserve+=s.econ.foodOf(c.stock);
      for(const f of s.world.funds)if(f.built&&f.group===entity.id)reserve+=s.econ.foodOf(f.stock);
    }
    const roads=s.world.cells.filter(c=>dist(c,site)<260&&s.world.road?.[s.world.cellOf(c.x,c.y)]>0).length;
    const legitimacy=entity.legit??(kind==='fund'?Conselhos.of(s,entity)?.cohesion??.5:.5);
    const sacred=[...(s.temples||[]),...(s.works||[])].filter(o=>!o.dead&&dist(o,site)<350&&Conduct.sacraKey(o)&&members.some(a=>Reify.has(s,a,Conduct.sacraKey(o))));
    const sacredIds=new Set([...(entity.side?.goals?.sacraProtection?.ids||(Array.isArray(entity.goals)?entity.goals.find(x=>x.strategic&&x.kind==='sacraProtection')?.ids:null)||[]),...sacred.map(o=>o.uid)]);
    const G={solvency:{target:(kind==='fund'&&typeof FundoVivido!=='undefined'?FundoVivido.metaPorPessoa(s,entity):1.5)*members.length,current:reserve},
      infrastructure:{target:max(1,members.length/3),current:roads},
      legitimacy:{target:.6,current:legitimacy},sacraProtection:{ids:[...sacredIds],target:sacredIds.size,current:sacred.filter(o=>!o.dead).length}};
    if(kind==='group'){
      const desires={solvency:['survival','care'],infrastructure:['collective','craft'],legitimacy:['care','collective'],sacraProtection:['ritual']};
      const entries=Object.entries(G).map(([k,g])=>({kind:k,...g,strategic:true,share:members.filter(a=>desires[k].includes(a.side?.goal?.kind)).length/members.length}));
      entity.goals=[...(Array.isArray(entity.goals)?entity.goals.filter(x=>!x.strategic):[]),...entries];
    }
    if(belief>=.55)(entity.side??={}).goals=G;else if(entity.side)entity.side.goals=null;
  }
  function minute(s){
    if(!on(s)||typeof Reify==='undefined')return;
    for(const f of s.world.funds)if(f.built){
      const members=s.agents.filter(a=>!a.dead&&(a.fund===f.id||a.group>=0&&a.group===f.group));
      if(members.length)goals(s,f,'fund',s.all[f.founder],members,f);
    }
    for(const st of s.states||[])if(!st.dead&&st.seat){
      const members=s.agents.filter(a=>!a.dead&&Estado.stateOf(s,a)===st);
      if(members.length)goals(s,st,'state',s.all[st.ruler],members,st.seat);
    }
    for(const g of s.groups){
      const members=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead);
      const head=s.all[g.leader]||members[0];if(head&&members.length)goals(s,g,'group',head,members,head.cave);
    }
    for(const m of s.est?.munis||[])if(!m.dead&&Number.isFinite(m.x)){
      const members=s.agents.filter(a=>!a.dead&&a._muni===m.id);
      if(members.length)goals(s,m,'muni',s.all[m.mayor],members,m);
    }
  }
  function goalBias(s,a,o){
    if(!on(s))return 0;
    const entities=[s.groups.find(g=>g.id===a.group),s.world.funds[a.fund],Estado.stateOf(s,a)];
    let v=0;
    for(const e of entities){
      const G=e?.side?.goals||(Array.isArray(e?.goals)?Object.fromEntries(e.goals.filter(x=>x.strategic&&x.share>0).map(x=>[x.kind,x])):null);if(!G)continue;
      if(G.solvency&&G.solvency.current<G.solvency.target&&['deposit','deliver','plant','harvest','gather','hunt'].includes(o.kind))v=max(v,.06);
      if(G.infrastructure&&G.infrastructure.current<G.infrastructure.target&&['pave','build','found','contribute'].includes(o.kind))v=max(v,.08);
      if(G.legitimacy&&G.legitimacy.current<G.legitimacy.target&&['gift','rite','plaza','repay'].includes(o.kind))v=max(v,.08);
      if(G.sacraProtection&&G.sacraProtection.current<G.sacraProtection.target&&['guard','extinguish','build'].includes(o.kind))v=max(v,.1);
    }
    const puxa=typeof FundoVivido!=='undefined'?FundoVivido.puxa(s,a,o):0;
    const alvo=typeof Objetivos!=='undefined'?Objetivos.puxa(s,a,o):0;
    return max(v*(a.vAvg??1),puxa,alvo);
  }
  function blockSkim(s,f,C,P){
    if(!on(s))return false;
    const G=f.side?.goals;
    if(!G||G.solvency.current>=G.solvency.target&&G.legitimacy.current-.25>=G.legitimacy.target)return false;
    C.skim=0;C.planner=null;C.entrenched=false;tally(s,'entityBlockedSkim');
    s.cons.stats.recalls++;s.emit('rule',P.id,'A reserva e a legitimidade do fundo impediram o desvio e o planejador perdeu o mandato.',1,f.x,f.y);
    return true;
  }
  return {on,prefs,imitate,KINDS,options,finish,label,begin,observe,choose,learned,adjustGame,recordGame,coordinate,jointBias,minute,goalBias,blockSkim,waitJoint,acceptShare};

})();
(globalThis.EntrevalesMods??=[]).push({nome:'Comportamento',ordem:101,mod:Comportamento});
