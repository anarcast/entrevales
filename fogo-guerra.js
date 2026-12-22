/* Issue #455: alvos, acordos e focos de incêndio durante conflitos. */
const FogoGuerra = (() => {
  'use strict';
  const FPM = 120;
  const on = s => s.cfg.warFireReform !== 0;
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const clamp = (v,lo=0,hi=1) => Math.max(lo,Math.min(hi,v));
  const count = (s,k,n=1) => { const T=s.tot??={}; T[k]=(T[k]||0)+n };
  const wars = (s,a) => (s.pol?.wars||[]).filter(w=>!w.over&&(w.a===a.group||w.b===a.group));
  const enemy = (s,a,id) => id>=0&&id!==a.group&&wars(s,a).some(w=>w.a===id||w.b===id);
  function escalation(s,a) {
    let best=0;
    for(const w of wars(s,a)){
      const losses=(w.loss?.a||0)+(w.loss?.b||0), raids=(w.raids?.a||0)+(w.raids?.b||0);
      const feud=s.feuds?.get(Social.key2(w.a,w.b))||0;
      best=Math.max(best,clamp(.15+.12*losses+.035*raids+.045*(w.fireAttacks||0)+.06*feud+.008*Math.min(20,s.frame/FPM-w.since)));
    }
    return best;
  }
  function limit(s,a){return 3+(on(s)?Math.round(7*escalation(s,a)):0)}
  function feud(s,a,gid){return a.group>=0&&gid!==a.group?(s.feuds?.get(Social.key2(a.group,gid))||0):0}
  function rivalry(s,a){return Math.min(6,Math.max(0,...s.groups.map(g=>feud(s,a,g.id))))}
  function owner(s,o){
    if(!o)return null;
    if(o.kind==='agent')return o;
    if(o.kind==='cave')return o.abandoned?null:o.owner;
    if(o.kind==='plot'&&o.crop)return s.all[o.crop.planter]||null;
    if(o.kind==='fund')return s.all[s.groups.find(g=>g.id===o.group)?.leader]||null;
    const own=Social.owner(s,o);
    return own?s.all[own.id]:null;
  }
  function claimGroups(s,o){
    const ids=new Set();
    const own=o?.kind==='plot'&&o.crop?Social.owner(s,o):null;
    const individual=own?s.all[own.id]:o?.kind==='plot'?null:owner(s,o);
    if(individual?.group>=0)ids.add(individual.group);
    if(o?.kind==='fund'&&o.group>=0)ids.add(o.group);
    const collective=typeof Claims!=='undefined'&&Claims.gowner(s,o);
    if(collective)ids.add(collective.group);
    return ids;
  }
  function usageIndex(s){
    if(s.warFireUse?.frame===s.frame)return s.warFireUse.index;
    const index=new Map();
    for(const a of s.agents){
      if(a.dead||a.group<0)continue;
      for(const [uid,n] of a.usage||[])if(n>.6){
        const ids=index.get(uid)||new Set(); ids.add(a.group);index.set(uid,ids);
      }
    }
    s.warFireUse={frame:s.frame,index};return index;
  }
  function useGroups(s,o){
    const ids=new Set(usageIndex(s).get(o?.uid)||[]);
    if(o?.kind==='plot'&&o.crop){const id=s.all[o.crop.planter]?.group;if(id>=0)ids.add(id)}
    return ids;
  }
  function assetGroups(s,o){return new Set([...claimGroups(s,o),...useGroups(s,o)])}
  function victim(s,o){
    const own=owner(s,o);if(own)return own;
    const groups=assetGroups(s,o);
    const group=s.groups.find(g=>groups.has(g.id));
    return group?s.all[group.leader]:null;
  }
  function target(s,a,t,o){
    if(!['warEnemy','enemyFund','cheaterClaim','foreignClaim','foreignUse','groupAssets'].includes(t?.type))return undefined;
    if(!on(s)||!o)return false;
    const specified=id=>t.id==null||t.id===id;
    switch(t.type){
      case 'warEnemy':return [...assetGroups(s,o)].some(id=>specified(id)&&enemy(s,a,id));
      case 'enemyFund':return o.kind==='fund'&&specified(o.group)&&enemy(s,a,o.group);
      case 'cheaterClaim':{
        if(o.kind==='agent'||o.kind==='fund')return false;
        const own=Social.owner(s,o),v=own&&s.all[own.id];
        return !!v&&specified(v.id)&&Conduct.matchTarget(s,a,{tgt:{type:'rulebreaker'}},o,{});
      }
      case 'foreignClaim':return o.kind!=='agent'&&[...claimGroups(s,o)].some(id=>id!==a.group&&specified(id));
      case 'foreignUse':return o.kind!=='agent'&&[...useGroups(s,o)].some(id=>id!==a.group&&specified(id));
      case 'groupAssets':return assetGroups(s,o).has(t.id);
    }
  }
  function describeTarget(s,t){
    const group=t.id==null?'outro grupo':Social.groupName(s,t.id);
    return ({warEnemy:'inimigos e seus bens',enemyFund:'fundos de grupos inimigos',cheaterClaim:'recursos reivindicados por trapaceiros',
      foreignClaim:'recursos reivindicados por '+group,foreignUse:'recursos usados por '+group,groupAssets:'pessoas e bens de '+group})[t.type]||null;
  }
  const always=()=>({type:'always'});
  const war=()=>({join:'all',items:[{f:'guerra',cmp:'==',v:1}]});
  const escalated=()=>({join:'all',items:[{f:'guerraEscalada',cmp:'>=',v:.45}]});
  const hostile=()=>({join:'any',items:[{f:'guerra',cmp:'==',v:1},{f:'rivalidadeGrupal',cmp:'>=',v:1}]});
  const retaliation=()=>({join:'any',items:[{f:'guerraEscalada',cmp:'>=',v:.45},{f:'ataque',cmp:'==',v:1}]});
  const catalog=[
    ['burnEnemy','noBurnEnemy','warEnemy','inimigos e seus bens',war],
    ['burnEnemyFund','noBurnEnemyFund','enemyFund','fundos inimigos',escalated],
    ['burnCheaterClaim','noBurnCheaterClaim','cheaterClaim','recursos reivindicados por trapaceiros',always],
    ['burnForeignClaim','noBurnForeignClaim','foreignClaim','recursos reivindicados por outro grupo',always],
    ['burnForeignUse','noBurnForeignUse','foreignUse','recursos usados por outro grupo',retaliation]
  ];
  const clause=(verb,type,cond,id,extra={})=>({verb,act:'burn',tgt:{type,...(id==null?{}:{id})},cond,window:8,frac:0,res:'all',...extra});
  const metaClause=(kind,cond)=>({verb:'do',act:'formPact',tgt:{type:'pactkind',kind},cond,window:10,frac:0,res:'all'});
  const metaKinds={arsonRaid:['seekArsonRaid','pactArsonRaid',war],arsonFund:['seekArsonFund','pactArsonFund',escalated],
    arsonClaim:['seekArsonClaim','pactArsonClaim',hostile],arsonUse:['seekArsonUse','pactArsonUse',retaliation],
    arsonCheater:['seekArsonCheater','pactArsonCheater',always],fireTruce:['seekFireTruce','pactFireTruce',always]};
  const firePacts=new Set([...Object.keys(metaKinds),...Object.values(metaKinds).map(x=>x[0])]);
  const isFirePact=kind=>firePacts.has(kind);
  function register(){
    Cond.FACTS.guerraEscalada={label:'Intensidade da guerra do meu grupo',type:'num',max:1,get:(s,a)=>escalation(s,a)};
    Cond.FACTS.rivalidadeGrupal={label:'Rivalidade do meu grupo',type:'num',max:6,get:(s,a)=>rivalry(s,a)};
    const add=(kind,label,c)=>{Conduct.NORMS[kind]={label,c};Social.RULES[kind]={label:()=>label}};
    for(const [doKey,notKey,type,label,cond] of catalog){
      add(doKey,'Incendiar '+label,clause('do',type,cond()));
      add(notKey,'Não incendiar '+label,clause('not',type,cond(),null,{proof:'pericia',orElse:{tier:2,fine:.3}}));
      Conduct.MIRROR[notKey]=doKey;
    }
    const labels={arsonRaid:'ataque incendiario contra inimigos',arsonFund:'incendiar fundos inimigos',arsonClaim:'incendiar recursos reivindicados',arsonUse:'incendiar recursos usados pelo inimigo',arsonCheater:'incendiar bens de trapaceiros',fireTruce:'tregua de incendio'};
    for(const [kind,[,norm,cond]] of Object.entries(metaKinds))add(norm,'Buscar pactos de '+labels[kind],metaClause(kind,cond()));
  }
  function combustible(s,o){
    if(!o||o.dead||o.removed)return false;
    if(o.kind==='tree')return !o.burning&&!o.regrow&&o.stock>0;
    if(o.kind==='agent')return s.world.bank(o.x,o.y)>6;
    if(o.kind==='plot')return !!o.crop;
    if(o.kind==='deposit')return !!Nature.DEPOSITS[o.res]?.living&&!['p','pu'].includes(o.res)&&o.stock>.1;
    if(o.kind==='fund')return o.built&&(o.shelter>0||s.econ.quantity(o.stock)>.1);
    if(o.kind==='cave')return !o.abandoned&&(o.level>0||s.econ.quantity(o.stock)>.1);
    return false;
  }
  function candidates(s,people=true){
    const W=s.world;
    return [...W.trees,...W.cells.filter(c=>c.crop),...W.deposits,...W.funds,...W.caves,...(W.camps||[]),...(people?s.agents:[])];
  }
  function active(s,o){return s.fires.some(t=>t===o||t.fireTarget===o)}
  function fuelOf(s,a){
    let key=null,accel=0;
    for(const k of s.econ.KEYS)if((a.stock[k]||0)>=.1){
      const p=s.econ.GOODS[k]?.props,v=Math.max(Technic.accelOf(p),(k==='rs'||p?.resin)? .65:0);
      if(v>accel){key=k;accel=v}
    }
    return { key,accel,wood:(a.stock.w||0)+(a.stock.v||0),torch:s.econ.toolTier(a,'torch') };
  }
  function canStart(s,a,o,fuel){
    if(!o||dist(a,o)>540||!combustible(s,o)||active(s,o))return false;
    if(!Knowledge.canIgnite(s,a,o))return false;
    if(o.kind!=='tree'&&!fuel.torch&&!fuel.key&&fuel.wood<.15&&!(a.emberUntil>s.frame)){
      const lit=[...s.fires,...(s.hearths||[]).filter(h=>h.lit&&!h.dead)];
      if(!lit.some(h=>dist(a,h)<100&&dist(o,h)<100))return false;
    }
    return true;
  }
  function opportunity(s,a,c){
    if(!on(s)||c.act!=='burn')return true;
    const fuel=fuelOf(s,a);
    return candidates(s).some(o=>o!==a&&canStart(s,a,o,fuel)&&Conduct.matchTarget(s,a,c,o,{}));
  }
  function worth(s,o){
    if(o.kind==='agent')return .8;
    if(o.kind==='plot')return 1.6+Math.min(5,o.crop.yield||0)*.3;
    if(o.stock&&typeof o.stock==='object')return .7+Math.min(9,s.econ.quantity(o.stock))*.25;
    return .3+.17*Math.min(8,o.stock||0);
  }
  function options(s,a,ctx){
    if(!on(s)||!Life.canFight(a)||a.pregnant||s.fires.length>=limit(s,a))return;
    const duties=(a.conduct||[]).filter(it=>it.c.verb==='do'&&it.c.act==='burn'&&(!it.c.actorRole||Social.role(a,it.c.actorRole))&&Conduct.condActive(s,a,it.c,it.ctx));
    const scale=escalation(s,a),grudge=[...(a.grudge?.values()||[])].some(w=>w>=1.2);
    const rival=rivalry(s,a);
    if(!duties.length&&!scale&&!grudge&&rival<1.5)return;
    const fuel=fuelOf(s,a),best=new Map(),foes=new Set(wars(s,a).map(w=>w.a===a.group?w.b:w.a));
    const allies=s.agents.filter(b=>b!==a&&(Life.kin(a,b)||a.group>=0&&b.group===a.group));
    for(const o of candidates(s)){
      if(o===a||!canStart(s,a,o,fuel))continue;
      const groups=assetGroups(s,o),foe=[...groups].some(id=>foes.has(id));
      const v=owner(s,o),resent=v?Math.min(3,a.grudge.get(v.id)||0):0;
      const feudValue=Math.min(3,Math.max(0,...[...groups].map(id=>feud(s,a,id))));
      const matching=duties.filter(it=>Conduct.matchTarget(s,a,it.c,o,it.ctx));
      if(!foe&&resent<1.2&&feudValue<1.5&&!matching.length)continue;
      const risk=allies.filter(b=>dist(b,o)<75).length;
      const cost=.13*(fuel.torch?0:1)+.12*(fuel.wood>.1?(ctx.V.w||.4):0)+.1*(fuel.key?(ctx.V[fuel.key]||.4):0);
      const value=.16+.2*worth(s,o)+.3*a.boldness+(foe?.7+1.65*scale:.22*feudValue)+.22*resent
        -.35*Math.min(5,risk)-(groups.has(a.group)? .6:0)-ctx.work(.3)-ctx.travel(o)-Social.arsonCost(s,a,o,'attack')-cost;
      const candidate={o,value};
      for(const key of [o.kind,...matching.map(it=>it.c)]){
        if(!best.has(key)||best.get(key).value<value)best.set(key,candidate);
      }
    }
    for(const {o,value} of new Set(best.values()))ctx.consider({kind:'burn',site:o,t:.3,motive:'attack',warArson:true},value);
  }
  function newFocus(s,o,gen,by,data){
    const sn=(s.warFireSerial=(s.warFireSerial||0)+1);
    const t={kind:'warFire',id:-sn,uid:'warfire'+sn,x:o.x,y:o.y,max:6,stock:6,burning:0,fireTarget:o,warFireData:data,fireBorn:s.frame,unitHeat:{}};
    if(!Life.ignite(s,t,gen,by,false))return null;
    s.register(t);
    return t;
  }
  function finish(s,a,t,m){
    const o=t.site,fuel=fuelOf(s,a),scale=escalation(s,a);
    if(!on(s)||dist(a,o)>65||!canStart(s,a,o,fuel))return 0;
    const accel=scale>=.45?fuel.accel:0;
    const data={fuel:0,accel,scale};
    let fire;
    if(o.kind==='tree'){
      if(!Life.ignite(s,o,0,a.id,false))return 0;
      fire=o;fire.warFireData=data;
    }else fire=newFocus(s,o,0,a.id,data);
    if(!fire)return 0;
    let need=.15+.30*scale;
    for(const k of ['w','v']){
      const n=s.econ.draw(a.stock,k,need);m.input[k]+=n;data.fuel+=n;need-=n;
    }
    if(accel&&fuel.key){const n=s.econ.draw(a.stock,fuel.key,.1);m.input[fuel.key]+=n;data.accel=n>=.099?accel:0}
    fire.burning+=Math.round(40*data.fuel+35*data.accel);
    m.arson++;count(s,'warFireAttacks');if(scale>0)count(s,'warBurns');
    const groups=assetGroups(s,o);
    for(const w of wars(s,a))if(groups.has(w.a===a.group?w.b:w.a))w.fireAttacks=(w.fireAttacks||0)+1;
    Social.arson(s,a,o,'attack');
    if(o.kind==='agent'&&typeof Combate!=='undefined')Combate.noteHit(s,o,a);
    if(typeof Fogueiras!=='undefined'&&owner(s,o)?.group===a.group&&a.group>=0)Fogueiras.arson(s,a,owner(s,o),o);
    observe(s,a,t);
    s.emit('burn',a.id,a.name+' incendiou um alvo do conflito.',1,o.x,o.y);
    a.detail='Ateou fogo ao alvo.';
    return 1;
  }
  function inherit(parent,child){if(parent.warFireData)child.warFireData={...parent.warFireData,fuel:parent.warFireData.fuel*.65,accel:parent.warFireData.accel*.55}}
  function spreadMul(s,t){return on(s)&&t.warFireData?1+.9*t.warFireData.fuel+.9*t.warFireData.accel:1}
  function hurtStock(s,t,o,level){
    const frac=level===4&&t.warFireData.accel>=.5?.28:clamp(.025*level+.03*t.warFireData.accel,.01,.2);
    t.unitHeat??={};let lost=0;
    for(const k of s.econ.KEYS){
      const g=s.econ.GOODS[k],stock=o.stock[k]||0;if(!stock||g.inactive)continue;
      const organic=g.food||g.props?.F>.12||['w','v','j','rs','ce','pp','tc','cr','cn','vl','kw','ks','pw','ps','hw','hs','lw','ls','ar','dd','ac'].includes(k);
      if(!organic)continue;
      let q=stock*frac;
      if(s.econ.unit(k)){t.unitHeat[k]=(t.unitHeat[k]||0)+q;q=Math.floor(t.unitHeat[k]);t.unitHeat[k]-=q}
      const n=s.econ.draw(o.stock,k,q);s.acc.lost[k]+=n;lost+=n;
    }
    if(lost>0){s.acc.burned+=lost;count(s,'warFireStockLost',lost);count(s,'granaryBurnedAmt',lost);if(!t.stockBurned){t.stockBurned=true;count(s,'granaryBurned')}}
    return lost;
  }
  function harm(s,t,o){
    if(t.harmReported)return;
    const who=victim(s,o);if(who&&who.id!==t.firedBy)s.onFireHarm?.(t.firedBy,who,o);
    t.harmReported=true;
  }
  function tickFire(s,t){
    if(!on(s)||!t.warFireData||t.burning<=0)return;
    const level=typeof Fogo!=='undefined'?Fogo.level(s,t):2;
    const o=t.fireTarget,period=s.frame-(t.lastFireDamage??t.fireBorn??s.frame);
    if(o&&period>=15){
      t.lastFireDamage=s.frame;
      if((o.kind==='fund'||o.kind==='cave')&&s.cfg.burnInjury!==0){if(hurtStock(s,t,o,level)>0)harm(s,t,o)}
      else if(o.kind==='plot'&&o.crop&&s.cfg.burnInjury!==0){const who=victim(s,o);harm(s,t,o);Queimadura.burnCrop(s,s.all[t.firedBy],o);if(typeof Causal!=='undefined')Causal.harm(s,'lavoura',s.all[t.firedBy]||null,who,o.x,o.y)}
      else if(o.kind==='deposit'&&o.stock>0){const n=Math.min(o.stock,.07*level*o.max);o.stock-=n;count(s,'warFireResourceLost',n);harm(s,t,o)}
    }
    if(t.fireGen>=7||level<2)return;
    for(const u of [...s.world.cells.filter(c=>c.crop),...s.world.deposits,...s.world.funds,...s.world.caves,...(s.world.camps||[])]){
      if(u.kind==='tree'||u===o||dist(t,u)>46||!combustible(s,u)||active(s,u)||s.world.bank(u.x,u.y)<6)continue;
      const mul=typeof Fogo!=='undefined'?Fogo.spreadMul(s,t,u):1;
      if(s.rng()<.010*level*(s.dryAt?.(u)||1)*s.cfg.fireSpread*mul*spreadMul(s,t)*(1-dist(t,u)/62)){
        const n=newFocus(s,u,t.fireGen+1,t.firedBy,{...t.warFireData,fuel:t.warFireData.fuel*.65,accel:t.warFireData.accel*.55});
        if(n)count(s,'warFireSpread');
      }
    }
  }
  function finishFocus(s,t){
    t.burning=0;t.removed=true;t.stock=0;
    s.fires.splice(s.fires.indexOf(t),1);s.objects.delete(t.uid);
    const c=s.world.cellAt(t.x,t.y);if(c)c.ash=Math.min(.8,(c.ash||0)+.25);
    count(s,'warFireExtinguished');
  }
  function prohibited(s,a,o){
    return (a.conduct||Conduct.items(s,a)).some(it=>it.c.verb==='not'&&it.c.act==='burn'&&
      (!it.c.actorRole||Social.role(a,it.c.actorRole))&&Conduct.condActive(s,a,it.c,it.ctx)&&Conduct.matchTarget(s,a,it.c,o,it.ctx));
  }
  function legitimate(s,a,o){return on(s)&&target(s,a,{type:'warEnemy'},o)&&!assetGroups(s,o).has(a.group)&&!prohibited(s,a,o)}
  function observe(s,a,t){
    for(const [doKey,notKey,type,,cond] of catalog){
      if(!target(s,a,{type},t.site)||!Conduct.condActive(s,a,{cond:cond()},{}))continue;
      Social.record(s,a,doKey);
      for(const b of s.agents)if(b!==a&&b.adult&&!b.dead&&dist(b,t.site)<180){
        if(b.group>=0&&b.group===a.group&&legitimate(s,b,t.site))Social.record(s,b,doKey);
        else if(b.group>=0&&assetGroups(s,t.site).has(b.group))Social.record(s,b,notKey);
      }
    }
  }
  function designs(s,a,b){
    if(!on(s)||s.cfg.firePacts===0)return [];
    const out=[],shared=wars(s,a).map(w=>w.a===a.group?w.b:w.a).find(g=>enemy(s,b,g));
    const meta=kind=>{const [name,,cond]=metaKinds[kind];out.push({kind:name,make:()=>({ta:[metaClause(kind,cond())],tb:[metaClause(kind,cond())]})})};
    const bilateral=(kind,type,cond,id)=>{out.push({kind,make:()=>({ta:[clause('do',type,cond(),id)],tb:[clause('do',type,cond(),id)]})});meta(kind)};
    if(shared!=null){
      bilateral('arsonRaid','warEnemy',war,shared);
      if(s.world.funds.some(f=>f.built&&f.group===shared))bilateral('arsonFund','enemyFund',escalated,shared);
    }
    const disputed=shared??s.groups.find(g=>feud(s,a,g.id)>=1.5&&feud(s,b,g.id)>=1.5)?.id;
    if(disputed!=null){
      const members=s.agents.filter(x=>x.group===disputed);
      if(members.some(x=>x.claims?.size)||s.flags?.some(f=>!f.dead&&f.group===disputed))bilateral('arsonClaim','foreignClaim',hostile,disputed);
      if(Cond.test(s,a,retaliation())&&Cond.test(s,b,retaliation())&&members.some(x=>x.usage?.size))bilateral('arsonUse','foreignUse',retaliation,disputed);
    }
    const bad=s.agents.find(x=>x!==a&&x!==b&&!x.dead&&x.claims.size&&Social.cheater(a,x.id)&&Social.cheater(b,x.id));
    if(bad)bilateral('arsonCheater','cheaterClaim',always,bad.id);
    if(enemy(s,a,b.group)||a.grudge.get(b.id)>1||b.grudge.get(a.id)>1||s.fires.length){
      const protect=x=>x.group>=0?{type:'groupAssets',id:x.group}:{type:'agent',id:x.id};
      const c=x=>({...clause('not','groupAssets',always(),null,{proof:'pericia',orElse:{tier:2,fine:.3}}),tgt:protect(x)});
      out.push({kind:'fireTruce',make:()=>({ta:[c(b)],tb:[c(a)]})});
      meta('fireTruce');
    }
    return out;
  }
  function value(s,a,b,c){
    if(!on(s)||c.act!=='burn'||!['warEnemy','enemyFund','cheaterClaim','foreignClaim','foreignUse','groupAssets','agent'].includes(c.tgt.type))return null;
    const scale=Math.max(escalation(s,a),escalation(s,b));
    if(c.verb==='not')return [.05+.16*scale*a.boldness,.25+.75*scale+.1*Math.min(2,b.fireSeen||0)];
    const fuel=fuelOf(s,a),benefit=.35+1.4*scale+.12*rivalry(s,a)+.25*Math.min(2,b.grudge?.size||0);
    return [.20+.1*(fuel.torch?0:1)+.15*(1-clamp(a.boldness/1.5)),benefit];
  }
  function formed(s,p,a,b){
    if(!on(s)||!isFirePact(p.kind))return;
    const meta=metaKinds[p.kind];if(meta){Social.record(s,a,meta[1]);Social.record(s,b,meta[1])}
    if(!Social.isIndividual(p))Regras.noteFormed(s,p,a,b);
  }
  function minute(s){
    if(!on(s))return;
    for(const p of s.pacts)if(!Social.isIndividual(p)&&isFirePact(p.kind))for(const side of ['a','b']){
      const a=Social.repOf(s,p,side);if(!a||a.dead)continue;
      for(const c of side==='a'?p.ta:p.tb){
        if(c.verb!=='do'||c.done||!['burn','formPact'].includes(c.act))continue;
        c.groupDue??={};
        const workers=s.agents.filter(x=>x.adult&&!x.dead&&Social.sideOf(p,x)===side);
        const ready=workers.some(x=>Conduct.condActive(s,x,c,{pact:p,side})&&(c.act!=='burn'||opportunity(s,x,c)));
        if(!ready){c.groupDue[side]=null;continue}
        c.groupDue[side]??=s.frame;
        if(s.frame-c.groupDue[side]>(c.window||8)*FPM&&s.frame-p.last[side]>(c.window||8)*FPM){
          Social.settleClause(p,side,c,responsible(s,p,side,c,a),false,.34);c.groupDue[side]=s.frame;count(s,'warFireGroupMisses');
          const partner=Social.repOf(s,p,side==='a'?'b':'a');if(partner&&!partner.dead){Social.observe(s,partner,a.id,false,.7);Social.grudge(partner,a.id,.3)}
        }
      }
    }
  }
  function responsible(s,p,side,c,a){
    if(!on(s)||Social.isIndividual(p)||!isFirePact(p.kind)||c.act!=='burn')return a.id;
    return p.unrepaired?.find(d=>d.side===side&&d.clause===c)?.agentId??Social.repOf(s,p,side)?.id??a.id;
  }
  return {register,options,minute,finish,tickFire,finishFocus,spreadMul,inherit,target,describeTarget,escalation,limit,designs,value,formed,isFirePact,opportunity,prohibited,legitimate,owner,victim,observe,responsible};
})();
FogoGuerra.register();
(globalThis.EntrevalesMods??=[]).push({nome:'FogoGuerra',ordem:145,mod:FogoGuerra});