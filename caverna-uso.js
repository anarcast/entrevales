/* CV-2: housing is a physical base, while title follows explicit claims. */
const CavernaUso=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120;
  const on=s=>s.cfg.cavernaPosse===1;
  const enabled=a=>a.caveAccess===1;
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const inside=(a,c=a.cave)=>!!c&&dist(a,c)<=65&&c.status!=='hibernating'&&!c.closed;
  const available=(a,k)=>(a.stock[k]||0)+(!enabled(a)||inside(a)?a.cave.stock[k]||0:0);
  const localBag=a=>!enabled(a)||inside(a)?a.cave.stock:null;
  const capacity=(s,c,legacy)=>on(s)?(c.camp?6:(c.prof||1)>=3?14:6):legacy;
  const cost=(s,c)=>on(s)&&c?Object.fromEntries(Object.entries(c).map(([k,v])=>[k,v*3])):c;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const seen=(a,c)=>a.cavePresence?.get(c.uid)||0;
  const prepared=(a,c)=>a.cavePrepared?.get(c.uid)||0;
  const canSettle=(s,a,c)=>on(s)&&!c.status&&!c.closed&&seen(a,c)>=2&&prepared(a,c)>=1.2;
  function init(s){if(on(s))minute(s)}
  function minute(s){
    if(!on(s))return;
    const caves=[...s.world.caves,...s.world.camps];
    const residents=new Map();for(const a of s.agents)if(!a.dead){a.caveAccess=1;residents.set(a.cave,(residents.get(a.cave)||0)+1)}
    for(const c of caves){
      if(c.dead)continue;
      c.abandoned=!residents.has(c);
      const own=Social.owner(s,c);c.owner=own?s.all[own.id]||null:null;
      for(const a of s.agents){
        if(a.dead||!inside(a,c))continue;
        const seen=a.cavePresence??=new Map();seen.set(c.uid,min(20,(seen.get(c.uid)||0)+1));
      }
    }
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant)return;
    if(s.frame<(a.caveUseAt||0))return;a.caveUseAt=s.frame+FPM/2;
    const free=max(0,s.econ.hand(a)-s.econ.load(a.stock));
    for(const c of [...s.world.caves,...s.world.camps]){
      if(c.dead||c.status||c.closed||dist(a,c)>480)continue;
      const acc=Social.access(s,a,c);if(acc.resist>.1)continue;
      if(free>.1)for(const k of s.econ.KEYS){
        const q=min(c.stock[k]||0,free/(s.econ.unit(k)?.3:1),3);
        const n=s.econ.unit(k)?Math.floor(q):q;
        if(n>.05)ctx.consider({kind:'cavePickup',site:c,r:k,n,t:.15},ctx.gain(k,n)-ctx.work(.15)-ctx.travel(c)-acc.cost);
      }
      if(c.camp||c===a.cave)continue;
      const crowd=s.agents.filter(b=>!b.dead&&b.cave===c).length,limit=(c.prof||1)>=3?6:3;
      if(crowd>=limit)continue;
      const gain=(a.cave.camp?1.25:.25)+.25*((c.prof||1)-1)-.25*crowd;
      if(canSettle(s,a,c))ctx.consider({kind:'settle',site:c,t:.25},gain-ctx.work(.25)-ctx.travel(c));
      else ctx.consider({kind:'prepareCave',site:c,t:.6},gain*.85-ctx.work(.6)-ctx.travel(c));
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
  function canClaim(s,a,c){return !on(s)||c.kind!=='cave'||inside(a,c)&&seen(a,c)>=2&&prepared(a,c)>=1.2}
  function deathPile(s,a){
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
  function defended(s,a,c,h){if(on(s)&&c?.kind==='cave'&&inside(a,c)&&seen(a,c)>=2)Social.claim(s,a,c,.12*h)}
  const KINDS=new Set(['cavePickup','prepareCave']);
  const label=(s,a,t)=>[t.kind==='prepareCave'?'Preparando abrigo':'Pegando bens da pilha','build'];
  return {on,enabled,inside,available,localBag,capacity,cost,canSettle,canClaim,init,minute,options,finish,settle,deathPile,deposited,defended,KINDS,label};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'CavernaUso',ordem:100,mod:CavernaUso});
