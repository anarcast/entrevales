/* Ontologia e religiao: aprendizado pelo contato, experiencia local e ritual.
   Os vetores sao independentes da cultura e da lingua; nao sao tipos predefinidos. */
const Relig=(()=>{
  'use strict';
  const {min,max,abs}=Math,FPM=120;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const ONTO=['personhood_nonhuman','kin_boundary','agency_attribution','time_mode'];
  const AXES=['pantheon','moralizing','proselytism','ritual_mode','eco_sacred','wealth_stance','outgroup_stance'];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const distance=(a,b,keys)=>a&&b?keys.reduce((v,k)=>v+abs(a[k]-b[k]),0)/keys.length:0;
  const mean=(list,keys,field)=>Object.fromEntries(keys.map(k=>[k,list.reduce((v,a)=>v+a[field][k],0)/list.length]));
  function approach(a,b,keys,w){for(const k of keys)a[k]=clamp(a[k]+w*(b[k]-a[k]))}
  const state=s=>s.relig??={list:[],tree:[],deities:[],serial:0,stats:{rites:0,splits:0,mixed:0,tithes:0}};
  function ensure(s,a){
    const culture=a.cul||Array(6).fill(.5),language=a.lang||Array(8).fill(.5),mother=s.all?.[a.mother];
    if(s.cfg.onto!==0&&!a.onto){
      a.onto=mother?.onto?{...mother.onto}:{personhood_nonhuman:clamp(.55*culture[1]+.45*language[0]),kin_boundary:clamp(.6*culture[5]+.4*language[3]),agency_attribution:clamp(.55*culture[1]+.45*language[5]),time_mode:clamp(.6*language[7]+.4*(1-culture[2]))};
    }
    if(s.cfg.religTree!==0&&!a.religVec){
      const o=a.onto||{personhood_nonhuman:.5,kin_boundary:.5,agency_attribution:.5,time_mode:.5};
      a.religVec=mother?.religVec?{...mother.religVec}:{pantheon:clamp(.3*(1-o.personhood_nonhuman)+.2*language[2]),moralizing:clamp(.5*o.kin_boundary+.5*culture[4]),proselytism:clamp(.5*culture[5]+.5*language[4]),ritual_mode:clamp(.4*culture[2]+.2*language[6]),eco_sacred:clamp(.6*o.personhood_nonhuman+.4*culture[1]),wealth_stance:clamp(.7*(1-culture[3])+.3*language[1]),outgroup_stance:clamp(.7*(1-culture[5])+.3*(1-o.kin_boundary))};
    }
    if(s.cfg.religTree!==0){a.beliefs??={};a.religExperience??={}}
  }
  function init(s){state(s);for(const a of s.agents)ensure(s,a);if(s.cfg.religTree!==0)cluster(s)}
  function estrangement(a,b){return .22*distance(a.onto,b.onto,ONTO)+.12*(a.religVec?.outgroup_stance||0)*distance(a.religVec,b.religVec,AXES)}
  function meet(s,a,b){
    if(s.cfg.onto===0&&s.cfg.religTree===0)return;
    ensure(s,a);ensure(s,b);
    const it=Lang.intel(a,b),familiar=1/(1+4*estrangement(a,b));
    for(const [x,y] of [[a,b],[b,a]]){
      const w=.035*it*familiar*(x.adult?1:2);
      if(s.cfg.onto!==0)approach(x.onto,y.onto,ONTO,w);
      if(s.cfg.religTree!==0){
        const affinity=1-distance(x.religVec,y.religVec,AXES),mission=.4+.6*y.religVec.proselytism;
        approach(x.religVec,y.religVec,AXES,w*affinity*mission);
        for(const [id,v] of Object.entries(y.beliefs||{})){const own=x.beliefs[id]||0;if(v>own)x.beliefs[id]=clamp(own+w*mission*(v-own))}
      }
    }
  }
  // Ligacao por proximidade completa: evita que uma cadeia longa de vizinhos funda crencas muito distantes.
  function cluster(s){
    const R=state(s),sets=[];
    for(const a of s.agents){if(a.dead||!a.religVec)continue;
      let group=sets.find(g=>g.every(b=>distance(a.religVec,b.religVec,AXES)<.16));
      if(!group){group=[];sets.push(group)}group.push(a);
    }
    const old=R.list,next=[],claimed=new Set();
    for(const members of sets.filter(g=>g.length>=3).sort((a,b)=>b.length-a.length)){
      const origins=new Map();for(const a of members)if(a.religId!=null&&old.some(o=>o.id===a.religId))origins.set(a.religId,(origins.get(a.religId)||0)+1);
      const ranks=[...origins].sort((a,b)=>b[1]-a[1]),parents=ranks.filter(x=>x[1]>=members.length*.25).slice(0,2).map(x=>x[0]);
      const prior=ranks[0]?.[0];let node;
      if(parents.length<2&&prior!=null&&!claimed.has(prior)){node=R.tree.find(x=>x.id===prior);claimed.add(prior)}
      if(!node){
        const id=R.serial++;node={id,name:'Tradi\u00e7\u00e3o '+(id+1),parents:parents.length?parents:prior!=null?[prior]:[],born:s.tick,died:null};R.tree.push(node);
        if(node.parents.length===2)R.stats.mixed++;else if(node.parents.length===1)R.stats.splits++;
      }
      node.centroid=mean(members,AXES,'religVec');node.n=members.length;node.died=null;
      next.push({id:node.id,name:node.name,parents:node.parents,centroid:{...node.centroid},n:node.n});
      for(const a of members)a.religId=node.id;
    }
    for(const o of old)if(!next.some(x=>x.id===o.id)){const n=R.tree.find(x=>x.id===o.id);if(n)n.died=s.tick}
    for(const a of s.agents)if(a.religVec&&!next.some(n=>n.id===a.religId&&distance(a.religVec,n.centroid,AXES)<.16))a.religId=null;
    R.list=next;
  }
  function experience(s,a){
    const c=a.climate||{},r=a.religExperience??={};
    for(const k of Object.keys(r))r[k]*=.94;
    const mark=(k,w)=>{r[k]=(r[k]||0)+w};
    if(c.event)mark(c.event,.5);
    if((a.danger||0)>.3)mark('fera',a.danger*.4);
    if(a.energy<35)mark('fome',.25);
    if(a.planted&&a.energy>75)mark('colheita',.15);
    if((a.chill||0)>1)mark('frio',.2);
    if(s.cfg.onto!==0){
      const o=a.onto;
      if(c.event)o.agency_attribution=clamp(o.agency_attribution+.006*(1-o.agency_attribution));
      if(a.planted)o.time_mode=clamp(o.time_mode+.002*(.8-o.time_mode));
    }
    if(s.cfg.religTree!==0&&a.religVec){
      const r=a.religVec;
      if(a.energy<35)r.wealth_stance=clamp(r.wealth_stance-.006*(.5+(a.cul?.[3]||0)));
      else if((a.capital||0)>2&&(a.clients||0)>0)r.wealth_stance=clamp(r.wealth_stance+.004*(1-r.wealth_stance));
      if(a.onto)r.eco_sacred=clamp(r.eco_sacred+.003*(a.onto.personhood_nonhuman-r.eco_sacred));
      if(Polity.warOf(s,a))r.outgroup_stance=clamp(r.outgroup_stance+.006*(1-r.outgroup_stance));
    }
  }
  function rite(s,t,participants){
    if(s.cfg.religTree===0)return;
    const ps=participants.filter(a=>!a.dead);if(!ps.length)return;
    for(const a of ps)ensure(s,a);
    const R=state(s),dt=s.frame-(t.lastReligRite??(s.frame-12*FPM));t.lastReligRite=s.frame;
    const creed=mean(ps,AXES,'religVec'),repeated=clamp(1-dt/(12*FPM)),literate=ps.some(a=>a.writing_system);
    creed.ritual_mode=clamp(creed.ritual_mode+.12*repeated+.05*(literate?1:0)-.04*(1-repeated));
    if(literate&&creed.ritual_mode>.6)creed.pantheon=clamp(creed.pantheon+.03*creed.moralizing);
    if(!t.religVec)t.religVec={...creed};else approach(t.religVec,creed,AXES,.15);
    const experiences={};for(const a of ps)for(const [k,v] of Object.entries(a.religExperience||{}))experiences[k]=(experiences[k]||0)+v;
    const domain=Object.keys(experiences).sort((a,b)=>experiences[b]-experiences[a])[0]||'rito';
    let deity=R.deities.find(d=>d.temple===t.id&&d.domain===domain);
    const believers=ps.filter(a=>(a.onto?.agency_attribution??a.faith??.3)>.4);
    if(!deity&&believers.length>=2){deity={id:R.deities.length,temple:t.id,domain,name:'Entidade de '+domain+' · templo '+(t.id+1),born:s.tick,rites:0};R.deities.push(deity)}
    t.attendance??=new Map();
    for(const a of ps){
      approach(a.religVec,t.religVec,AXES,.09);
      const old=t.attendance.get(a.id);t.attendance.set(a.id,{last:s.frame,n:(old?.n||0)+1});
      if(deity&&believers.includes(a)){a.beliefs[deity.id]=clamp((a.beliefs[deity.id]||0)+.12);s.cfg.reifyReform===0?Reify.bump(a,'deity:'+deity.id,.08):Reify.bumpCRED(a,'deity:'+deity.id)}
    }
    if(deity)deity.rites++;R.stats.rites++;
    organize(s,t,true);
  }
  function members(s,t){return [...(t.attendance||new Map())].filter(([,v])=>s.frame-v.last<60*FPM).map(([id])=>s.all[id]).filter(a=>a&&!a.dead&&a.adult)}
  function organize(s,t,ritual=false){
    const ms=members(s,t),officer=s.all[t.officiant];
    if(ms.length<3||!officer||officer.dead||!Reify.has(s,ms,'temple:'+t.id,.55)){t.religOrganization='local';return}
    if(t.religVec.ritual_mode<.6||!ms.some(a=>a.writing_system)){t.religOrganization='assembleia';return}
    t.religOrganization='clero';
    t.church??={id:t.id,temple:t.id,fund:t.fund,tithes:0,clergy:[],formed:s.frame};
    t.church.clergy=[officer.id,...ms.filter(a=>a!==officer&&a.writing_system).sort((a,b)=>t.attendance.get(b.id).n-t.attendance.get(a.id).n).slice(0,2).map(a=>a.id)];
    if(ritual)for(const a of ms)if(a!==officer&&distance(a.religVec,t.religVec,AXES)<.12){Polity.addDefer(a,officer,'rito',.06);Polity.addDefer(a,officer,'juizo',.03*a.religVec.moralizing)}
  }
  function tithe(s,t){
    if(t.religOrganization!=='clero'||!t.church)return;
    const ms=members(s,t),f=s.world.funds[t.fund];if(!f?.built||ms.length<3)return;
    const group=s.groups.find(g=>g.id===t.group),g=group&&ms.filter(a=>a.group===group.id).length>=.6*ms.length?group:null,food=a=>s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
    const ballots=new Map(ms.map(a=>[a.id,food(a)>2&&distance(a.religVec,t.religVec,AXES)<.15&&a.religVec.moralizing+a.religVec.wealth_stance>1]));
    const yes=[...ballots.values()].filter(Boolean).length;if(!Polity.tally(s,g,'partilha',yes,ms.length,ballots).ok)return;
    let total=0;for(const a of ms){if(!ballots.get(a.id))continue;let left=min(.3,.05*(food(a)-2),max(0,Economy.FUND_CAP[f.level]-s.econ.load(f.stock)));
      for(const k of s.econ.FOOD){if(left<=0)break;const n=s.econ.give(a,f,k,left);if(n>0){Social.put(s,a,f,k,n);left-=n;total+=n}}
    }
    t.church.tithes+=total;state(s).stats.tithes+=total;s.acc.flows.common+=total;
  }
  // Heresia e motim: numa igreja organizada (clero), quem se afastou do credo do templo é dissidente. O rigor da sanção vem do próprio credo
  // (moralizing do templo: deus que vigia a ética); sem moralização ninguém é punido. O dissidente ganha rancor contra o oficiante e, se o rancor
  // passa do que o laço sustenta, deixa de frequentar (sai de t.attendance). Se os dissidentes são muitos e o templo sustenta um Estado (teocracia),
  // a legitimidade cai em proporção à parcela deles. Não cria cisma: quem sai e se agrupa é pego por cluster() como nova tradição. cfg.heresia=0 desliga.
  function heresy(s,t){
    if(s.cfg.heresia===0||t.religOrganization!=='clero'||!t.church)return;
    const ms=members(s,t),officer=s.all[t.officiant];if(ms.length<3||!officer||officer.dead)return;
    const R=state(s),rigor=t.religVec.moralizing;let her=0;
    for(const a of ms){
      if(a===officer||!a.religVec)continue;
      const d=distance(a.religVec,t.religVec,AXES);if(d<=.2)continue;
      her++;const g=(d-.2)*rigor;
      if(g>.01)Social.grudge?.(a,officer.id,g);
      a.religDissent=((a.religDissent||0)+g);
      if(a.religDissent>.5){t.attendance.delete(a.id);a.religDissent=0;R.stats.saidas=(R.stats.saidas||0)+1}
    }
    t.church.heretics=her;R.stats.heresias=(R.stats.heresias||0)+her;
    const share=her/ms.length;
    if(share>.3){
      R.stats.motins=(R.stats.motins||0)+1;
      for(const st of s.states||[])if(!st.dead&&st.theocracy===t.id)st.legit=clamp(st.legit-.03*(share-.3));
    }
  }
  function stateReligion(s){    for(const st of s.states||[]){
      st.theocracy=null;if(st.dead)continue;
      const t=s.temples.find(t=>t.religOrganization==='clero'&&t.officiant===st.ruler&&st.groups.has(t.group));
      if(!t)continue;
      const g=s.groups.find(g=>g.id===t.group),authority=g?.gov?.juizo?.holders?.includes(st.ruler)||g?.gov?.partilha?.holders?.includes(st.ruler);
      if(!authority)continue;st.theocracy=t.id;
      const ps=s.agents.filter(a=>!a.dead&&st.groups.has(a.group)&&a.religVec),support=ps.filter(a=>distance(a.religVec,t.religVec,AXES)<.15).length/max(1,ps.length);
      st.legit=clamp(st.legit+.012*(support-.5));
    }
  }
  function actionBias(s,a,o){
    if(s.cfg.onto===0&&s.cfg.religTree===0)return 0;
    const sacred=max(s.cfg.onto===0?0:a.onto?.personhood_nonhuman||0,s.cfg.religTree===0?0:a.religVec?.eco_sacred||0);
    const ascetic=s.cfg.religTree!==0&&a.religVec?max(0,.5-a.religVec.wealth_stance):0;
    if(['redistribute','feast'].includes(o.kind))return .5*ascetic;
    if(sacred<.45)return 0;
    const value=(sacred-.45)*(a.energy>45?1:.25);
    if(['plantTree','extinguish','tendwell'].includes(o.kind))return .3*value;
    if(['clear','burn','hunt','slaughter'].includes(o.kind))return -.65*value;
    if(['gather','extract','mine'].includes(o.kind)&&o.site?.max>0&&o.site.stock/o.site.max<.35)return -.7*value;
    return 0;
  }
  function minute(s,m){
    if(s.cfg.onto===0&&s.cfg.religTree===0)return;
    const R=state(s);for(const a of s.agents){if(a.dead)continue;ensure(s,a);experience(s,a);if(s.cfg.religTree!==0){for(const id of Object.keys(a.beliefs||{}))a.beliefs[id]*=.997}}
    if(s.cfg.religTree===0)return;
    if(s.tick%4===0)cluster(s);
    for(const t of s.temples||[]){if(!t.religVec)continue;organize(s,t);if(s.tick%5===0){tithe(s,t);heresy(s,t)}}
    stateReligion(s);m.religions=R.list.length;m.deities=R.deities.length;m.churches=(s.temples||[]).filter(t=>t.religOrganization==='clero').length;
  }
  function summary(s){const R=state(s);return {...R.stats,tradicoes:R.list.length,entidades:R.deities.length,heresias:R.stats.heresias||0,saidas:R.stats.saidas||0,motins:R.stats.motins||0,igrejas:(s.temples||[]).filter(t=>t.religOrganization==='clero').length,teocracias:(s.states||[]).filter(st=>!st.dead&&st.theocracy!=null).length}}
  return {init,minute,meet,rite,estrangement,actionBias,cluster,summary,ONTO,AXES};
})();
