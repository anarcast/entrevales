/* Conhecimento: observacao localizada, suportes contabeis e mapas.
   cfg.knowledgeZero=1 inicia sem receitas; cfg.epistemology=0 desliga a extensao. */
const Knowledge=(()=>{
  'use strict';
  const {min,max,exp}=Math,FPM=120;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const KINDS=new Set(['writeMap','readMap','writeTally','writeLedger','writePortableManual','studyPortableManual','writeCensus','recite','mapCouncil','apprentice']);
  const active=s=>s.cfg.epistemology!==0;
  const writtenReports=s=>typeof EscritaRelatos!=='undefined'&&EscritaRelatos.on(s);
  const zero=s=>active(s)&&s.cfg.knowledgeZero===1;
  const level=(s,a)=>typeof Lang!=='undefined'&&Lang.level?Lang.level(s,a):(a.langLevel??(a.writing_system?4:3));
  const state=s=>s.knowledge??={records:[],apprentices:[],serial:0,stats:{maps:0,reads:0,manuals:0,manualReads:0,tallies:0,ledgers:0,recitations:0,fireControl:0,flint:0,losses:0}};
  const have=(a,k)=>CavernaUso.available(a,k);
  const MATERIAL={wood:{w:.15},clay:{a:.1,w:.05},reed:{j:.4,cv:.05},leather:{cc:.3,cv:.05},stone:{s:.5}};
  const LIFE={wood:600,clay:10000,reed:1500,leather:1500,stone:Infinity};
  const affordable=(a,support)=>!!MATERIAL[support]&&Object.entries(MATERIAL[support]).every(([k,n])=>have(a,k)>=n);
  function init(s){if(active(s))state(s)}
  function canTeach(s,a,b){if(!active(s)||s.cfg.langAdicoGate===0)return true;return min(level(s,a),level(s,b))>=2&&Lang.intel(a,b)>=.15}
  function discovery(s,a,base){if(!active(s))return base;const L=level(s,a);return zero(s)?(L<2?.001:((a.curiosity||.5)*.04+.03*L)*exp(.15*L)) : base*exp(.15*(L-3))}
  function canIgnite(s,a,site=a.cave){return !zero(s)||a?.fireControl||(a?.emberUntil||0)>s.frame||!!a&&(s.fires||[]).some(t=>dist(a,t)<100&&dist(site,t)<100)||!!a&&(s.hearths||[]).some(h=>!h.dead&&h.lit&&dist(a,h)<100&&dist(h,site)<100)}
  function canCraft(s,a,k){if(!zero(s))return true;if(k==='tc')return a.fireControl;if(['ks','ps','hs','ls'].includes(k))return a.flintKnapping;return true}
  function every10(s){
    if(!zero(s)||!s.fires.length)return;
    for(const a of s.agents){if(a.dead||a.fireControl)continue;
      for(const t of s.fires)if(t.firedBy==null&&dist(a,t)<140){
        (a.fireWitness??=new Set()).add(t.fireEpisode??t.uid);
        if(dist(a,t)<45&&(a.emberUntil||0)<=s.frame&&a.stock.w>=.1){s.acc.input.w+=s.econ.use(a,'w',.1);a.emberUntil=s.frame+3*FPM}
      }
      if(a.fireWitness?.size>=3&&level(s,a)>=2){a.fireControl=true;state(s).stats.fireControl++;s.emit('rule',a.id,a.name+' aprendeu a conservar e acender o fogo.',1,a.x,a.y)}
    }
  }
  const position=(s,r)=>{const a=s.all[r.holder];return r.site||(!a||a.dead?r.home:a)};
  const valid=(s,r)=>!r.destroyed&&s.frame<r.until&&!r.site?.dead;
  const hasManual=(s,id)=>active(s)&&s.cfg.techManuals!==0&&state(s).records.some(r=>r.kind==='manual'&&r.recipe===id&&valid(s,r));
  const accounting=(s,f)=>active(s)?state(s).records.filter(r=>r.kind==='ledger'&&r.fund===f.id&&valid(s,r)).length:0;
  const portable=a=>['reed','leather'].find(k=>affordable(a,k));
  function record(s,a,kind,support,extra={}){
    if(!affordable(a,support))return null;
    for(const [k,n] of Object.entries(MATERIAL[support]))s.acc.input[k]+=s.econ.use(a,k,n);
    const K=state(s),r={id:K.serial++,kind,support,holder:a.id,home:a.cave,born:s.frame,until:s.frame+LIFE[support],...extra};
    K.records.push(r);if(level(s,a)>=4)a.writing_system=true;return r;
  }
  function startApprenticeship(s,teacher,student,r,price){
    if(!active(s)||price<.6||r.known>max(2,s.agents.length*.12))return false;
    const K=state(s);K.apprentices??=[];
    const current=K.apprentices.find(p=>p.student===student.id&&!p.done);
    if(current)return current.recipe===r.id&&current.teacher===teacher.id;
    if(s.econ.foodOf(student.stock)+s.econ.foodOf(student.cave.stock)<1.5)return false;
    K.apprentices.push({kind:'share_tech',teacher:teacher.id,student:student.id,recipe:r.id,price,paid:0,lessons:0,next:s.frame,until:s.frame+12*FPM});
    K.stats.apprenticeships=(K.stats.apprenticeships||0)+1;return true;
  }
  function options(s,a,ctx){
    if(!active(s)||!a.adult||a.pregnant||s.frame<(a.knowledgeAt||0))return;
    a.knowledgeAt=s.frame+3*FPM;
    const K=state(s),L=level(s,a),records=K.records.filter(r=>valid(s,r)),medium=portable(a),work=ctx.work(.4),travel=o=>ctx.travel(o)*.5;
    for(const p of K.apprentices||[]){const teacher=s.all[p.teacher];if(!p.done&&p.student===a.id&&p.next<=s.frame&&teacher&&!teacher.dead&&teacher.tech?.has(p.recipe)&&s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock)>1)ctx.consider({kind:'apprentice',site:teacher,pact:p,t:.4},1+.3*(a.curiosity||.5)-work-travel(teacher))}
    if(L>=2&&medium&&a.mapMemory?.size>=4&&!records.some(r=>r.kind==='map'&&r.holder===a.id))ctx.consider({kind:'writeMap',site:a.cave,support:medium,t:.4},.6+.04*min(12,a.mapMemory.size)-work-travel(a.cave));
    if(s.cfg.techManuals!==0&&L>=4&&medium)for(const id of a.tech||[]){const r=s.tech.byId.get(id);if(r&&!records.some(m=>m.kind==='manual'&&m.recipe===id&&m.holder===a.id))ctx.consider({kind:'writePortableManual',site:a.cave,support:medium,recipe:id,t:.4},.4+1.2/(1+r.known)-work-travel(a.cave))}
    if(!writtenReports(s)&&L>=4&&affordable(a,'wood')&&!records.some(r=>r.kind==='census'&&r.holder===a.id&&s.frame-r.born<10*FPM))ctx.consider({kind:'writeCensus',site:a.cave,support:'wood',t:.3},.55+.02*min(20,s.agents.length)-ctx.work(.3)-travel(a.cave));
    if(!writtenReports(s)&&L>=2&&affordable(a,'wood')&&!records.some(r=>r.kind==='tally'&&r.holder===a.id)&&a.ledger?.some(x=>x&&Object.keys(x.sum||{}).length))ctx.consider({kind:'writeTally',site:a.cave,support:'wood',t:.2},.6-ctx.work(.2)-travel(a.cave));
    if(!writtenReports(s)&&L>=4)for(const h of s.arch?.houses||[]){
      if(h.dead||h.keeper!==a.id)continue;const support=['clay','stone'].find(k=>affordable(a,k));if(!support)continue;
      for(const f of s.world.funds)if(f.built&&dist(f,h)<650&&f.depositors.size&&!records.some(r=>r.kind==='ledger'&&r.fund===f.id&&s.frame-r.born<10*FPM))ctx.consider({kind:'writeLedger',site:h,fund:f.id,support,t:.4},.8+.08*min(8,f.depositors.size)-work-travel(h));
    }
    if(writtenReports(s))EscritaRelatos.offers(s,a,ctx,records,L);
    for(const r of records){
      const pos=position(s,r);if(!pos||dist(a,pos)>350)continue;
      if(r.kind==='map'&&L>=2&&!a.readMaps?.has(r.id)&&r.entries.some(e=>!a.know.has(e.id)))ctx.consider({kind:'readMap',site:pos,record:r,t:.3},.65+.06*min(8,r.entries.length)-ctx.work(.3)-travel(pos));
      if(r.kind==='manual'&&L>=4&&s.cfg.techManuals!==0&&!a.tech?.has(r.recipe))ctx.consider({kind:'studyPortableManual',site:pos,record:r,t:.4},.8+.3*(a.curiosity||.5)-work-travel(pos));
    }
    if(L>=3&&s.tick%3===0)for(const w of s.works||[])if(w.type==='praca'&&w.done&&dist(a,w)<220){const group=s.agents.filter(b=>b!==a&&!b.dead&&dist(b,w)<120&&Lang.intel(a,b)<.8);if(group.length>=2)ctx.consider({kind:'recite',site:w,t:.3},.4+.15*min(5,group.length)-ctx.work(.3)-travel(w))}
    if(L>=4&&a.group>=0&&a.mapMemory?.size>=4)for(const w of s.works||[])if(w.type==='praca'&&w.done&&dist(a,w)<220){const g=s.groups.find(g=>g.id===a.group);if(g&&!(g.mapGoal?.until>s.frame)&&g.members.filter(id=>s.all[id]?.mapMemory?.size>=4&&dist(s.all[id],w)<150).length>=3)ctx.consider({kind:'mapCouncil',site:w,t:.4},.85-work-travel(w))}
  }
  function finish(s,a,t){
    if(!active(s))return 0;const K=state(s),L=level(s,a);
    if(t.kind==='apprentice'){
      const p=t.pact,teacher=p&&s.all[p.teacher],r=p&&s.tech.byId.get(p.recipe);
      if(!p||!K.apprentices.includes(p)||p.done||p.student!==a.id||p.next>s.frame||p.until<s.frame||!teacher||teacher.dead||!r||!teacher.tech?.has(r.id)||!canTeach(s,teacher,a)||dist(teacher,a)>100||Polity.secretFrom(s,teacher,a,r))return 0;
      let left=min(p.price-p.paid,p.price/3),paid=0;
      for(const k of s.econ.FOOD){if(left<=1e-8)break;const n=s.econ.give(a,teacher,k,left);left-=n;paid+=n}
      if(paid<=0)return 0;p.paid+=paid;p.lessons++;p.next=s.frame+2*FPM;s.acc.flows.teach+=paid;Social.tie(a,teacher,.08);
      if(p.paid>=p.price-.001){p.done=true;if(Technic.learn(s,a,r,teacher,false,'ensino')){s.pol.taught++;s.acc.taught=(s.acc.taught||0)+1;K.stats.graduated=(K.stats.graduated||0)+1}}
      return paid;
    }
    if(t.kind==='writeMap'&&L>=2&&['reed','leather'].includes(t.support)&&a.mapMemory?.size>=4){const entries=[...a.mapMemory.values()].slice(-12).map(e=>L>=4?{...e}:{id:e.id,x:e.x,y:e.y,fert:e.fert});if(!record(s,a,'map',t.support,{entries}))return 0;K.stats.maps++;return 1}
    if(t.kind==='writePortableManual'&&L>=4&&['reed','leather'].includes(t.support)&&s.cfg.techManuals!==0&&a.tech?.has(t.recipe)&&!K.records.some(r=>r.kind==='manual'&&r.recipe===t.recipe&&r.holder===a.id&&valid(s,r))){if(!record(s,a,'manual',t.support,{recipe:t.recipe}))return 0;K.stats.manuals++;return 1}
    if(t.kind==='writeCensus'&&L>=4&&t.support==='wood'&&!K.records.some(r=>r.kind==='census'&&r.holder===a.id&&valid(s,r))){const people=s.agents.filter(b=>!b.dead&&b.group===a.group&&dist(b,a.cave)<500);if(!people.length||!record(s,a,'census','wood',{group:a.group,counts:{people:people.length,adults:people.filter(b=>b.adult).length,children:people.filter(b=>!b.adult).length,households:new Set(people.map(b=>b.cave?.id).filter(x=>x!=null)).size}}))return 0;K.stats.censuses=(K.stats.censuses||0)+1;return 1}
    if(t.kind==='writeTally'&&L>=2){
      const entries=(a.ledger||[]).map((l,id)=>l?{fund:id,deposits:{...l.sum}}:null).filter(Boolean);
      const extra=writtenReports(s)?EscritaRelatos.payload(s,a,'tally'):{};
      if((!entries.length&&!extra.stockReports?.length)||!record(s,a,'tally','wood',{entries,...extra}))return 0;
      K.stats.tallies++;return 1
    }
    if(t.kind==='writeLedger'&&L>=4&&['clay','stone'].includes(t.support)){
      const f=s.world.funds[t.fund],h=t.site;if(!f?.built||!h||h.dead||h.keeper!==a.id)return 0;
      if(writtenReports(s)){
        const data=EscritaRelatos.payload(s,a,'ledger',f);
        if(!data||!record(s,a,'ledger',t.support,{site:h,fund:f.id,...data}))return 0;
      }else{
        const entries=s.agents.flatMap(b=>{const l=b.ledger?.[f.id];return l?[{id:b.id,deposits:{...l.sum},withdrawals:Object.fromEntries(Object.entries(l.drawn||{}).map(([k,v])=>[k,v.reduce((n,x)=>n+x.qty,0)]))}]:[]});
        if(!record(s,a,'ledger',t.support,{site:h,fund:f.id,stock:{...f.stock},entries}))return 0;
      }
      K.stats.ledgers++;return 1
    }
    if(t.kind==='readMap'||t.kind==='studyPortableManual'){
      const r=t.record,pos=r&&position(s,r);if(!r||!K.records.includes(r)||!valid(s,r)||!pos||dist(a,pos)>100)return 0;
      if(t.kind==='readMap'&&L>=2&&r.kind==='map'&&!a.readMaps?.has(r.id)){for(const e of r.entries){const k=a.know.get(e.id)||{sum:0,n:0};k.sum+=e.fert*.65;k.n+=.65;a.know.set(e.id,k);(a.mapMemory??=new Map()).set(e.id,{...e})}while(a.mapMemory.size>24)a.mapMemory.delete(a.mapMemory.keys().next().value);(a.readMaps??=new Set()).add(r.id);K.stats.reads++;return 1}
      if(t.kind==='studyPortableManual'&&L>=4&&r.kind==='manual'&&s.cfg.techManuals!==0){const recipe=s.tech.byId.get(r.recipe);if(recipe&&Technic.learn(s,a,recipe,null,false,'manual')){a.writing_system=true;recipe.lostAt=null;K.stats.manualReads++;s.tech.stats.diffused++;s.acc.diffused=(s.acc.diffused||0)+1;return 1}}
    }
    if(t.kind==='mapCouncil'&&L>=4&&a.group>=0){
      const g=s.groups.find(g=>g.id===a.group);if(!g||!t.site?.done)return 0;
      const ps=g.members.map(id=>s.all[id]).filter(b=>b&&!b.dead&&b.adult&&dist(b,t.site)<150&&b.mapMemory?.size>=4);if(ps.length<3)return 0;
      const hungry=ps.filter(b=>b.energy<55).length>=ps.length*.4;
      const crowded=ps.some(b=>ps.filter(c=>c.cave===b.cave).length>=4),purpose=hungry?'lavoura':crowded?'moradia':'rota';
      const candidates=new Map();
      for(const b of ps)for(const e of b.mapMemory.values()){const row=candidates.get(e.id)||{entry:e,n:0,value:0};row.n++;row.value+=purpose==='rota'?(e.estrada||0)*.4+(e.passo||0)*.3:e.fert; candidates.set(e.id,row)}
      const best=[...candidates.values()].filter(r=>r.n>=2&&dist(r.entry,t.site)>70).sort((a,b)=>b.value/b.n-a.value/a.n)[0];if(!best)return 0;
      const ballots=new Map(ps.map(b=>[b.id,b.mapMemory.has(best.entry.id)&&best.value/best.n>.35]));const yes=[...ballots.values()].filter(Boolean).length;
      K.stats.mapVotes=(K.stats.mapVotes||0)+1;if(!Polity.tally(s,g,'oficio',yes,ps.length,ballots).ok)return 0;
      g.mapGoal={purpose,x:best.entry.x,y:best.entry.y,cell:best.entry.id,until:s.frame+12*FPM};K.stats.mapApproved=(K.stats.mapApproved||0)+1;return 1;
    }
    if(t.kind==='recite'&&L>=3){const ps=s.agents.filter(b=>b!==a&&!b.dead&&dist(b,t.site)<120);for(const b of ps){Lang.meet(s,a,b);Polity.addDefer(b,a,'fala',.04)}if(ps.length){K.stats.recitations++;Reify.bump(a,'linguist:'+a.group,.04);return 1}}
    return 0;
  }
  function mapBias(s,a,o){
    if(!active(s)||a.group<0||!o.site)return 0;
    const g=s.groups.find(g=>g.id===a.group),goal=g?.mapGoal;if(!goal||goal.until<=s.frame||dist(goal,o.site)>160)return 0;
    const relevant={lavoura:['plant','claimland','plan'],moradia:['migrate','settle','plan'],rota:['pave','market','plan']}[goal.purpose];
    return relevant.includes(o.kind)?.3:0;
  }
  function minute(s,m){
    if(!active(s))return;const K=state(s);
    for(const a of s.agents){if(a.dead)continue;
      const c=s.world.cellAt(a.x,a.y),memory=a.mapMemory??=new Map();
      if(!memory.has(c.id)){const env=s.world.cellEnv(a.x,a.y);memory.set(c.id,{id:c.id,x:c.x,y:c.y,fert:c.fert,...env});if(memory.size>24)memory.delete(memory.keys().next().value)}
      if(zero(s)&&a.fireControl&&!a.flintKnapping&&have(a,'s')>=1){a.flintKnapping=true;K.stats.flint++}
    }
    for(const r of K.records){const pos=position(s,r);if(!pos||!valid(s,r)){r.destroyed=true;continue}if(s.fires.some(t=>dist(t,pos)<24))r.destroyed=true}
    const old=K.records.length;K.records=K.records.filter(r=>valid(s,r));K.stats.losses+=old-K.records.length;m.records=K.records.length;
    K.apprentices=(K.apprentices||[]).filter(p=>!p.done&&p.until>=s.frame&&!s.all[p.teacher]?.dead&&!s.all[p.student]?.dead&&!s.all[p.student]?.tech?.has(p.recipe));
  }
  function label(s,a,t){return [{writeMap:'Desenhando mapa',readMap:'Lendo mapa',writeTally:'Marcando contas',writeCensus:'Contando moradores',writeLedger:'Registrando o fundo',writePortableManual:'Escrevendo receita',studyPortableManual:'Estudando receita',recite:'Recitando palavras',mapCouncil:'Deliberando sobre mapas',apprentice:'Aprendendo um oficio'}[t.kind],'build']}
  function summary(s){const K=state(s);return {...K.stats,ativos:K.records.length,fireKnown:s.agents.filter(a=>a.fireControl).length}}
  return {KINDS,init,every10,minute,options,finish,label,canTeach,canIgnite,canCraft,discovery,startApprenticeship,hasManual,accounting,mapBias,summary,position,valid,affordable,record};
})();
