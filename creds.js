/* CREDs públicos: generosidade, monumento, pobreza ascética e martírio. */
const Creds = (() => {
  'use strict';
  const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  const state=s=>s.cred??=( {feasts:new Set(),monuments:new Set(),deaths:new Set(),given:new Map(),poverty:new Map(),records:0,martyrs:0} );
  function believe(s,a,key,delta){
    if(!a||a.dead||delta<=0)return;
    const B=a.instBelief??={},b=B[key]??={s:0,trust:.7,last:s.tick,old:0};
    b.s=clamp(b.s+delta);b.trust=Math.min(1,b.trust+.02);b.last=s.tick;
  }
  function publicWitnesses(s,site,r=150){return s.agents.filter(a=>!a.dead&&dist(a,site)<=r)}
  function feastCred(s,C){
    for(const f of s.pol?.feasts||[]){
      const id=(f.host??'?')+':'+f.until;if(!f.done||C.feasts.has(id)||!(f.guests?.size>=3))continue;
      C.feasts.add(id);const host=s.all[f.host],cred=clamp(.08+.025*f.guests.size+.012*(f.pot||0),.08,.35);
      believe(s,host,'cred:generosity',cred);
      for(const aid of f.guests)believe(s,s.all[aid],'cred:generosity',cred*.35);
      C.records++;
    }
  }
  function monumentCred(s,C){
    for(const m of s.pl?.monuments||[]){
      const id=m.id+':'+m.done;if(!m.built||C.monuments.has(id))continue;
      C.monuments.add(id);const witnesses=publicWitnesses(s,m),cred=.12+.06*clamp((m.size||1)/4);
      for(const aid of m.builders?.keys?.()||[])believe(s,s.all[aid],'cred:monument',cred);
      for(const a of witnesses)believe(s,a,'cred:monument',cred*.55);
      C.records++;
    }
  }
  function povertyCred(s,C){
    for(const a of s.agents){
      const prev=C.given.get(a.id)||0,now=a.given||0,delta=Math.max(0,now-prev);C.given.set(a.id,now);
      if(delta<.5||(a.religVec?.wealth_stance??.5)>.25||s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave?.stock)>4)continue;
      const n=(C.poverty.get(a.id)||0)+1;C.poverty.set(a.id,n);
      if(n>=3){believe(s,a,'cred:poverty',.12);C.records++;C.poverty.set(a.id,0)}
    }
  }
  function watchSacra(s){
    for(const a of s.agents){
      if(a.dead||a.task?.kind!=='guard')continue;
      const site=a.task.site,key=typeof Conduct!=='undefined'?Conduct.sacraKey(site):null;
      if(!key||dist(a,site)>150||(a.instBelief?.[key]?.s||0)<.8)continue;
      a.credDefense={key,x:site.x,y:site.y,frame:s.frame};
    }
  }
  function martyrCred(s,C){
    for(const a of s.all){
      if(!a?.dead||a.cause!=='conflito'||C.deaths.has(a.id))continue;
      C.deaths.add(a.id);const d=a.credDefense;
      if(!d||a.diedAt-d.frame>3*FPM||Math.hypot(a.x-d.x,a.y-d.y)>150)continue;
      const prestige=clamp(typeof Life!=='undefined'?Life.prestige(a):.5),delta=.35*prestige;
      for(const witness of publicWitnesses(s,d,150)){
        believe(s,witness,d.key,delta);believe(s,witness,'cred:martyr',delta);
      }
      C.records++;C.martyrs++;
    }
  }
  function init(s){state(s)}
  function bias(s,a,action){
    if(s.cfg.creds===0)return 0;
    const b=a?.instBelief?.['cred:poverty'];if(!b||b.s<.25)return 0;
    const strength=b.s*(b.trust||.5);
    if(action==='claimself')return -.16*strength;
    if(action==='claimgroup'||action==='contribute'||action==='fund')return .05*strength;
    return 0;
  }
  function minute(s){
    if(s.cfg.creds===0)return;
    const C=state(s);watchSacra(s);feastCred(s,C);monumentCred(s,C);povertyCred(s,C);martyrCred(s,C);
  }
  function summary(s){const C=state(s);return {records:C.records,martyrs:C.martyrs,feasts:C.feasts.size,monuments:C.monuments.size}}
  return {init,minute,summary,believe,bias};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Creds',ordem:140,mod:Creds});
