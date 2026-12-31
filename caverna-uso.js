/* CV-2: housing is a physical base, while title follows explicit claims. */
const CavernaUso=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120;
  const on=s=>s.cfg.cavernaPosse===1;
  const enabled=a=>a.caveAccess===1;
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const near=(a,c)=>!!c&&dist(a,c)<=65&&(!enabled(a)||!c.dead)&&c.status!=='hibernating'&&(!c.closed||a.preso===c);
  const interior=(a,c)=>a.caveInterior===1&&c?.kind==='cave'&&!c.camp;
  const inside=(a,c=a.cave)=>near(a,c)&&(!interior(a,c)||a.dentro?.caverna===c||a.preso===c);
  const mouth=(a,c)=>near(a,c)&&interior(a,c)&&a.boca===c;
  function bind(s,a){if(on(s)){a.caveAccess=1;a.caveInterior=typeof Dentro!=='undefined'&&Dentro.on(s)?1:0}}
  const available=(a,k)=>(a.stock[k]||0)+(!enabled(a)||inside(a)?a.cave.stock[k]||0:0);
  const localBag=a=>!enabled(a)||inside(a)?a.cave.stock:null;
  const caveCapacity=c=>c.camp?6:(c.prof||1)>=3?14:6;
  // A rocha continua pequena. Só uma instalação externa construída e ainda íntegra acrescenta espaço ao pouso.
  function externalCapacity(s,c){
    const granary=s.tech?.devices?.some(d=>!d.dead&&d.type==='celeiro'&&d.home===c);
    const silo=s.cfg.silo!==0&&(s.works||[]).some(w=>w.done&&!w.dead&&w.type==='silo'&&w.home===c);
    return (granary?30:0)+(silo?Economy.SILO_CAP:0);
  }
  const capacity=(s,c,legacy)=>on(s)?caveCapacity(c)+externalCapacity(s,c):legacy;
  const cost=(s,c)=>on(s)&&c?Object.fromEntries(Object.entries(c).map(([k,v])=>[k,v*3])):c;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const seen=(a,c)=>a.cavePresence?.get(c.uid)||0;
  const prepared=(a,c)=>a.cavePrepared?.get(c.uid)||0;
  const beds=c=>c.camp?Infinity:(c.prof||1)>=3?3:1;
  const bedPerson=a=>!!a.adult||(a.dev?.body??(a.age>=3?1:0))>=.2;
  function canSleep(s,a,c){
    if(!on(s)||!c||c.kind!=='cave'||c.camp)return true;
    if(c.closed||c.status==='hibernating'||c.dead)return false;
    if(!bedPerson(a))return true;
    if((a.sleepDenied?.get(c.uid)||0)>s.frame)return false;
    if(interior(a,c)&&a.dentro?.caverna!==c&&typeof Dentro!=='undefined'&&Dentro.gente(s,c).filter(b=>b!==a&&!b.dead&&bedPerson(b)&&!b.dentro?.nivel).length>=Dentro.vagas(c))return false;
    return s.agents.filter(b=>b!==a&&!b.dead&&bedPerson(b)&&b.task?.kind==='sleep'&&b.task.site===c).length+(typeof Pouso!=='undefined'?Pouso.reservados(s,a,c):0)<beds(c);
  }
  function sleepDenied(s,a,t){
    const c=t.site;if(!on(s)||t.kind!=='sleep'||!interior(a,c)||a.preso===c||!(mouth(a,c)||c.dead||c.closed||c.status==='hibernating'))return false;
    const M=a.sleepDenied??=new Map();M.delete(c.uid);M.set(c.uid,s.frame+FPM);
    if(M.size>12)M.delete(M.keys().next().value);tally(s,'cavernaVagaNegada');return true;
  }
  function fits(s,a,c){
    const residents=s.agents.filter(b=>b!==a&&!b.dead&&bedPerson(b)&&b.cave===c).length;
    const moving=s.agents.filter(b=>b!==a&&!b.dead&&!b.adult&&bedPerson(b)&&b.cave===a.cave&&((a.kids||[]).includes(b.id)||b.reg?.ward===a.id)).length;
    return residents+moving+1<=beds(c);
  }
  const canSettle=(s,a,c)=>on(s)&&!c.dead&&!c.status&&!c.closed&&seen(a,c)>=2&&prepared(a,c)>=1.2&&fits(s,a,c);
  const room=(s,c)=>max(0,capacity(s,c,Infinity)-s.econ.load(c.stock)-(typeof Estantes!=='undefined'&&Estantes.on(s)?Estantes.carga(s,c):0));
  function upgradeQuote(a,c,cost){
    const paid=c.upgradePaid?.level===c.level?c.upgradePaid.goods:{},total=Object.values(cost).reduce((v,n)=>v+n,0);
    let amount=0,remaining=0;
    for(const [k,n] of Object.entries(cost)){const left=max(0,n-(paid[k]||0));remaining+=left;amount+=min(left,a.stock[k]||0)}
    return {amount,remaining,total,progress:total-remaining};
  }
  function payUpgrade(s,a,c,cost){
    if(!mouth(a,c)&&!inside(a,c))return null;
    const q=upgradeQuote(a,c,cost);if(q.amount<=1e-8)return null;
    const rec=c.upgradePaid?.level===c.level?c.upgradePaid:(c.upgradePaid={level:c.level,goods:{}});
    let moved=0;
    for(const [k,n] of Object.entries(cost)){
      const x=s.econ.draw(a.stock,k,max(0,n-(rec.goods[k]||0)));
      rec.goods[k]=(rec.goods[k]||0)+x;s.acc.input[k]+=x;moved+=x;
    }
    Social.claim(s,a,c,.45*moved/q.total);
    const done=Object.entries(cost).every(([k,n])=>(rec.goods[k]||0)>=n-1e-8);
    if(done){c.level++;delete c.upgradePaid}
    tally(s,'cavernaMelhoriaMaterial',moved);
    return {done,moved,remaining:max(0,q.remaining-moved)};
  }
  const handRoom=(s,a,k)=>max(0,s.econ.hand(a)-s.econ.load(a.stock))/(s.econ.unit(k)?.3:1);
  function handoff(s,a,b,k,n){
    if(dist(a,b)>65||a.dead||b.dead)return 0;
    if(on(s)&&typeof Dentro!=='undefined'&&Dentro.separados(a,b))return 0;
    const q=s.econ.whole(k,min(n,handRoom(s,b,k),available(a,k)));
    if(q<=0)return 0;
    return s.econ.give(a,b,k,q);
  }
  function physicalPile(s,p){
    const W=s.world,key=p.uid??('pen'+(p.id??(p.x+','+p.y)));
    let c=W.camps.find(c=>c.fieldPile===key&&dist(c,p)<10);
    if(c)return c;
    const id=-(s.all.length+W.camps.length+1);
    c={kind:'cave',type:'camp',camp:true,id,uid:'fieldpile'+s.frame+'_'+W.camps.length,x:p.x,y:p.y,level:0,
      stock:s.econ.bag(),owner:null,abandoned:true,fieldPile:key};
    W.camps.push(c);s.register(c);return c;
  }
  function animalProduct(s,a,p,k,n){
    if(!on(s)){a.cave.stock[k]+=n;s.acc.produced[k]+=n;return n}
    if(dist(a,p)<45){
      const x=s.econ.whole(k,min(n,handRoom(s,a,k)));if(x>0)s.econ.produce(s,a,k,x);n-=x;
    }
    if(n<=0)return 0;
    const c=p.kind==='cave'?p:physicalPile(s,p);
    const q=s.econ.whole(k,min(n,room(s,c)/(s.econ.unit(k)?.3:1)));
    if(q>0){c.stock[k]+=q;s.acc.produced[k]+=q}
    return q;
  }
  function init(s){if(on(s))minute(s)}
  function minute(s){
    if(!on(s))return;
    const caves=[...s.world.caves,...s.world.camps];
    const residents=new Map();for(const a of s.agents)if(!a.dead){bind(s,a);residents.set(a.cave,(residents.get(a.cave)||0)+1)}
    for(const c of caves){
      if(c.dead)continue;
      c.abandoned=!residents.has(c);
      const own=Social.owner(s,c);c.owner=own?s.all[own.id]||null:null;
      for(const a of s.agents){
        if(a.dead||!inside(a,c))continue;
        const seen=a.cavePresence??=new Map();seen.set(c.uid,min(20,(seen.get(c.uid)||0)+1));
        if(!c.camp&&a.cave===c&&a.adult&&canClaim(s,a,c)&&a.caveClaimMinute!==s.frame){a.caveClaimMinute=s.frame;Social.claim(s,a,c,.12)}
      }
    }
  }
  // A pedra protege do frio e da chuva pelos mesmos cálculos que retiram
  // energia no minuto. O valor de alimento poupado entra como fluxo de um
  // investimento, limitado pelo horizonte e pelo trabalho ainda necessário.
  function nightlyFoodSaving(s,a,c){
    if(!s.climate||!a.cave||Climate.roof(s,a.cave)||!Climate.roof(s,c))return 0;
    const climate=Climate.at(s,a.cave.x,a.cave.y),P=s.protect?.(a,climate);
    const torch=s.econ.toolTier(a,'torch')>0;
    const stress=s.cfg.thermalStress!==0?Climate.thermalExposure(climate,P,true,false,torch):
      torch?0:Math.max(0,.3-climate.temp)*(1-(P?.cold||0));
    // Noite ocupa 26% do ciclo; repor 34 de energia custa uma unidade
    // alimentar em Economy. O trabalho e a viagem são cobrados à parte.
    return 14*stress/34;
  }
  function shelterFlow(s,a,c,ctx){return ctx.gain('f',nightlyFoodSaving(s,a,c))*.26;
  }
  function sleepBenefit(s,a,c){
    if(!on(s)||s.cfg.cavePreparationValue===0)return 0;
    const value=a.lastV?.f??s.econ.values(a).f;
    return nightlyFoodSaving(s,a,c)*Life.untilMorning(s)/FPM*value;
  }
  function preparationValue(s,a,c,ctx,settling,crowd){
    const preference=(a.cave.camp?1.25:.25)+.25*((c.prof||1)-1)-.25*crowd;
    const time=settling?.25:.6;
    const remaining=settling?1:1+Math.max(1,Math.ceil((1.2-prepared(a,c))/.6));
    const flow=shelterFlow(s,a,c,ctx);
    const benefit=Valor.on(s)?Valor.projeto(s,a,{fluxoPorMin:flow,turnosFaltam:remaining}):0;
    return preference*(settling?1:.85)+benefit-ctx.work(time)-ctx.travel(c);
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant)return;
    if(s.frame<(a.caveUseAt||0))return;a.caveUseAt=s.frame+FPM/2;
    const free=max(0,s.econ.hand(a)-s.econ.load(a.stock));
    for(const c of [...s.world.caves,...s.world.camps]){
      if(c.dead||c.status||c.closed||dist(a,c)>480)continue;
      const acc=Social.access(s,a,c);if(acc.resist>.1)continue;
      if(free>.1&&!(s.cfg.cavePreparationValue!==0&&c===a.cave&&inside(a,c)))for(const k of s.econ.KEYS){
        const q=min(c.stock[k]||0,free/(s.econ.unit(k)?.3:1),3);
        const n=s.econ.unit(k)?Math.floor(q):q;
        if(n>.05)ctx.consider({kind:'cavePickup',site:c,r:k,n,t:.15},ctx.gain(k,n)-ctx.work(.15)-ctx.travel(c)-acc.cost);
      }
      if(c.camp||c===a.cave)continue;
      const crowd=s.agents.filter(b=>!b.dead&&b.cave===c&&bedPerson(b)).length,limit=beds(c);
      if(crowd>=limit||!fits(s,a,c))continue;
      if(s.cfg.cavePreparationValue!==0){
        const settling=canSettle(s,a,c);
        ctx.consider({kind:settling?'settle':'prepareCave',site:c,t:settling?.25:.6,caveProject:true},preparationValue(s,a,c,ctx,settling,crowd));
      }else{
        const gain=(a.cave.camp?1.25:.25)+.25*((c.prof||1)-1)-.25*crowd;
        if(canSettle(s,a,c))ctx.consider({kind:'settle',site:c,t:.25},gain-ctx.work(.25)-ctx.travel(c));
        else ctx.consider({kind:'prepareCave',site:c,t:.6},gain*.85-ctx.work(.6)-ctx.travel(c));
      }
    }
  }
  function finish(s,a,t){
    const c=t.site;if(!on(s)||!inside(a,c)||c.dead)return 0;
    if(t.kind==='prepareCave'){
      const H=a.cavePrepared??=new Map();H.set(c.uid,(H.get(c.uid)||0)+t.t);
      a.usage.set(c.uid,(a.usage.get(c.uid)||0)+t.t);
      tally(s,'cavernaPreparo');return 1;
    }
    if(t.kind==='cavePickup'){
      const acc=Social.access(s,a,c);if(acc.resist>.1)return 0;
      const free=max(0,s.econ.hand(a)-s.econ.load(a.stock)),q=min(t.n,c.stock[t.r]||0,free/(s.econ.unit(t.r)?.3:1));
      const n=s.econ.draw(c.stock,t.r,s.econ.unit(t.r)?Math.floor(q):q);
      if(n<=0)return 0;a.stock[t.r]+=n;
      const own=Social.owner(s,c),b=own?s.all[own.id]:null;
      if(b&&b!==a&&!b.dead&&s.agents.some(w=>!w.dead&&w!==a&&dist(w,c)<65)){
        Social.observe(s,b,a.id,false,.3);Social.grudge(b,a.id,.15);tally(s,'cavernaFurto',n);
      }
      tally(s,'cavernaPegou',n);return n;
    }
    return 0;
  }
  function settle(s,a,c){
    if(!canSettle(s,a,c)||!inside(a,c))return false;
    const prev=a.cave;
    c.abandoned=false;a.cave=c;
    for(const id of a.kids||[]){const b=s.all[id];if(b&&!b.dead&&!b.adult&&b.cave===prev)b.cave=c}
    for(const b of s.agents)if(!b.adult&&b.reg?.ward===a.id&&b.cave===prev)b.cave=c;
    // The previous heap stays where it was; it cannot teleport with a change of address.
    prev.abandoned=!s.agents.some(b=>!b.dead&&b.cave===prev);
    tally(s,'cavernaNovaBase');s.emit('cave',a.id,a.name+' preparou a caverna e passou a usa-la como base.',1,c.x,c.y);
    return true;
  }
  function canClaim(s,a,c){return !on(s)||c.kind!=='cave'||(inside(a,c)||mouth(a,c))&&seen(a,c)>=2&&prepared(a,c)>=1.2}
  function deathPile(s,a){
    if(a.preso)return a.preso;
    if(!on(s)||inside(a))return a.cave;
    const W=s.world,id=-(s.all.length+W.camps.length+1);
    const c={kind:'cave',type:'camp',camp:true,id,uid:'pile'+s.frame+'_'+a.id,x:a.x,y:a.y,level:0,stock:s.econ.bag(),owner:null,abandoned:true};
    W.camps.push(c);s.register(c);return c;
  }
  function deposited(s,a,c,k,n){
    if(!on(s)||!(n>0))return;
    const L=c.stockDepositors??=new Map(),bag=L.get(a.id)||{};
    bag[k]=(bag[k]||0)+n;L.set(a.id,bag);
  }
  function defended(s,a,c,h){if(on(s)&&c?.kind==='cave'&&(inside(a,c)||mouth(a,c))&&seen(a,c)>=2)Social.claim(s,a,c,.12*h)}
  const KINDS=new Set(['cavePickup','prepareCave']);
  const label=(s,a,t)=>[t.kind==='prepareCave'?'Preparando abrigo':'Pegando bens da pilha','build'];
  return {on,near,beds,bedPerson,shelterFlow,sleepBenefit,preparationValue,enabled,inside,interior,bind,sleepDenied,upgradeQuote,payUpgrade,available,localBag,capacity,caveCapacity,externalCapacity,cost,room,handRoom,handoff,animalProduct,canSleep,canSettle,canClaim,init,minute,options,finish,settle,deathPile,deposited,defended,KINDS,label};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'CavernaUso',ordem:100,mod:CavernaUso});
