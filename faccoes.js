/* SPEC §34.5: representação de doutrinas, acomodação e reação à repressão. */
const Faccoes=(()=>{
  'use strict';
  const {min,max}=Math,FPM=120;
  const on=s=>s.cfg.ideologicalFactions!==0&&s.cfg.ideology!==0;
  const stats=s=>s.factions??={contests:0,accommodations:0,bans:0,revolts:0};
  const doctrines={share:['nofundraid','pactAid'],rite:['keephearth'],protectSacra:['noburnkin','nofundraid'],exchange:['nooutgroupraid','pactPeace'],publicWork:['pactGuard','nofundraid']};
  function affiliation(a){
    let best=null,score=.4;
    for(const [k,b] of Object.entries(a.instBelief||{}))if(k.startsWith('ideol:')&&doctrines[k.slice(6)]&&b.s>=score){
      if(b.s===score&&best&&k.slice(6)>best)continue;
      best=k.slice(6);score=b.s;
    }
    return best;
  }
  const adults=(s,g)=>g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead&&a.adult&&a.group===g.id);
  function fractions(s,members){
    const M=new Map();
    for(const a of members){const kind=affiliation(a);if(kind){if(!M.has(kind))M.set(kind,[]);M.get(kind).push(a)}}
    return [...M].map(([kind,people])=>({kind,people,share:people.length/max(1,members.length),reified:people.length>=3&&Reify.has(s,people,'ideol:'+kind,Reify.THETA_PLENO)})).sort((a,b)=>b.share-a.share||a.kind.localeCompare(b.kind));
  }
  function council(s,g,domain,gov,ranked){
    if(!on(s)||domain!=='fala'&&gov.mode!=='conselho')return;
    const parties=fractions(s,adults(s,g)).filter(f=>f.share>.25);
    if(domain==='fala'){
      g.factions=parties.map(f=>({kind:f.kind,share:f.share,members:f.people.map(a=>a.id),reified:f.reified}));
      const contest=parties.length>=2;
      if(contest&&!g.factionContest)stats(s).contests++;
      g.factionContest=contest;
    }
    if(gov.mode!=='conselho'||parties.length<2)return;
    const votes=new Map(ranked),holders=[];
    for(const f of parties){
      const candidates=f.people.map(a=>({id:a.id,score:(votes.get(a.id)||0)+.1*(a.status||0)})).sort((a,b)=>b.score-a.score||a.id-b.id);
      if(candidates.length&&holders.length<gov.holders.length)holders.push(candidates[0].id);
    }
    for(const [id] of ranked)if(holders.length<gov.holders.length&&!holders.includes(id))holders.push(id);
    gov.holders=holders;
  }
  function posts(s){
    if(!on(s))return;
    const seats=new Set(s.groups.flatMap(g=>Object.values(g.gov||{}).filter(gov=>gov.mode==='conselho').flatMap(gov=>gov.holders)));
    for(const a of s.agents){if(seats.has(a.id))a.dutyPost='councillor';else if(a.dutyPost==='councillor')delete a.dutyPost}
  }
  const doctrineKey=r=>r.clause?.tgt?.type==='doctrine'?r.clause.tgt.id:null;
  function stateMembers(s,st){return s.agents.filter(a=>!a.dead&&a.adult&&(a.id===st.ruler||st.groups.has(a.group)||a.group<0&&st.region&&Math.hypot(a.cave.x-st.region.x,a.cave.y-st.region.y)<st.region.r))}
  function compatible(s,a,kind){return affiliation(a)===kind&&doctrines[kind].every(k=>Lang.level(s,a)>=Conduct.normLanguageLevel({kind:k}))}
  function accommodation(s,st,f,members){
    const voters=f.people.filter(a=>compatible(s,a,f.kind));
    if(voters.length<=members.length*.5)return false;
    const changed=st.acceptedDoctrine!==f.kind;
    const norms=doctrines[f.kind],opposites=new Set(norms.map(k=>Conduct.opposite(k)).filter(Boolean));
    // A lei tem o mesmo escopo dos grupos regidos; os demais grupos preservam suas próprias normas.
    if(changed)s.rules=s.rules.filter(r=>!(st.groups.has(r.scope)&&(r.ideologyState===st.id||opposites.has(r.kind))));
    for(const gid of st.groups)for(const kind of norms){
      if(s.rules.some(r=>r.kind===kind&&r.scope===gid))continue;
      Social.register(s,kind,0,true,{scope:gid,ideologyState:st.id,doctrine:f.kind,prevalence:f.share});
    }
    if(!changed)return false;
    st.acceptedDoctrine=f.kind;st.legit=min(1,st.legit+.08);stats(s).accommodations++;
    for(const a of voters)Reify.bumpCRED(a,'state:'+st.id);
    s.emit('vote',st.ruler,'Maioria absoluta de '+f.kind+' reformou as normas do Estado por acomodação.',f.share,st.seat.x,st.seat.y);
    return true;
  }
  function overruled(s,a,r){
    if(!on(s)||r.scope!=null||!s.factions?.accommodations)return false;
    return s.rules.some(local=>local.ideologyState!=null&&local.scope===a.group&&Conduct.opposite(local.kind)===r.kind);
  }
  function ban(s,st,ruler,f){
    const own=affiliation(ruler);
    if(!own||own===f.kind||st.acceptedDoctrine===f.kind||!f.reified||f.share<=.25||f.share>.5)return false;
    const hostility=f.people.reduce((n,a)=>n+min(1,ruler.grudge.get(a.id)||0),0)/f.people.length;
    const utility=1.4*((ruler.cul[4]||0)-.5)+.55*(1-st.legit)+.65*hostility-.8*f.share;
    if(utility<.4)return false;
    // Apenas uma proibição por doutrina e Estado, através da gramática ADICO normal.
    if(s.rules.some(r=>r.ideologyState===st.id&&doctrineKey(r)===f.kind))return false;
    const clause={verb:'not',act:'ritual',tgt:{type:'doctrine',id:f.kind},cond:{type:'always'},orElse:{tier:2,fine:.3}};
    if(Lang.level(s,ruler)<Conduct.normLanguageLevel({kind:'composed',clause}))return false;
    for(const gid of st.groups)Social.register(s,'composed',0,true,{label:'Proibir os ritos da doutrina '+f.kind,scope:gid,res:'cult:'+f.kind,clause:{...clause},ideologyState:st.id,banFrame:s.frame});
    stats(s).bans++;s.emit('rule',ruler.id,ruler.name+' proibiu os ritos da doutrina '+f.kind+'.',1,st.seat.x,st.seat.y);
    return true;
  }
  function revolt(s,st,f){
    const rule=s.rules.find(r=>r.ideologyState===st.id&&doctrineKey(r)===f.kind&&s.frame-r.banFrame>=3*FPM);
    if(!rule||!f.reified||f.people.length<3)return false;
    const willing=f.people.filter(a=>a.id!==st.ruler&&st.groups.has(a.group)&&Life.canFight(a)&&
      ((a.instBelief['ideol:'+f.kind].s-.55)*2+(a.boldness||0)*.4+(a.grudge.get(st.ruler)||0)*.3-(1-a.energy/100)*.5)>.3);
    if(willing.length<3||willing.length<=f.people.length*.5)return false;
    const ruler=s.all[st.ruler],old=s.groups.find(g=>g.id===willing[0].group);
    const rebels=willing.filter(a=>a.group===old?.id);
    if(rebels.length<3)return false;
    const ids=new Set(rebels.map(a=>a.id)),remaining=adults(s,old).filter(a=>!ids.has(a.id));
    let loyal=s.groups.find(g=>g.id===ruler.group&&g.id!==old.id&&st.groups.has(g.id)&&adults(s,g).length>=3);
    if(!loyal&&remaining.length>=3)loyal=old;
    if(!loyal)loyal=s.groups.find(g=>g.id!==old.id&&st.groups.has(g.id)&&adults(s,g).length>=3);
    if(!loyal)return false;
    const lead=rebels.reduce((a,b)=>(b.status||0)>(a.status||0)?b:a),id=s.groupSerial++;
    const g={id,name:'Dissidentes de '+f.kind+' de '+old.name,members:[...ids],leader:lead.id,born:s.frame/FPM,cul:(old.cul||lead.cul).slice()};
    old.members=old.members.filter(id=>!ids.has(id));
    if(ids.has(old.leader)&&remaining.length)old.leader=remaining[0].id;
    s.groups.push(g);s.groupNames[id]=g.name;
    for(const a of rebels){a.group=id;a.ident=.6;a.adopt.delete(old.id);a.adopt.add(id);(a.reg??={}).exodus={gid:old.id,until:s.frame/FPM+30};for(const b of rebels)if(a!==b)Social.tie(a,b,.15)}
    if(!remaining.length)st.groups.delete(old.id);
    const clause=target=>({verb:'do',act:'assault',tgt:{type:'group',id:target},cond:{type:'always'},frac:0,res:'all',window:8,once:true});
    Social.imposePact(s,g,loyal,[clause(loyal.id)],[clause(g.id)],'warpact',15);
    s.pol.wars.push({a:g.id,b:loyal.id,since:s.frame/FPM,loss:{a:0,b:0},loot:{a:0,b:0},raids:{a:0,b:0},cause:'ideologia',doctrine:f.kind});
    s.pol.warsStarted=(s.pol.warsStarted||0)+1;s.acc.wars=(s.acc.wars||0)+1;
    s.feuds.set(Social.key2(g.id,loyal.id),3);st.legit=max(0,st.legit-.15);stats(s).revolts++;
    s.emit('raid',lead.id,g.name+' entrou em guerra civil contra a repressão do culto.',1,lead.x,lead.y);
    return true;
  }
  function state(s,st){
    if(!on(s)||st.dead||!st.seat||!st.groups.size)return;
    const ruler=s.all[st.ruler];if(!ruler||ruler.dead)return;
    const members=stateMembers(s,st),parties=fractions(s,members),majority=parties[0];
    if(majority?.share>.5&&accommodation(s,st,majority,members))return;
    for(const f of parties){if(revolt(s,st,f))return;if(ban(s,st,ruler,f))return}
  }
  function summary(s){return {...stats(s),faccoes:s.groups.reduce((n,g)=>n+(g.factions?.length||0),0)}}
  return {affiliation,council,posts,state,overruled,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Faccoes',ordem:222,mod:Faccoes});
