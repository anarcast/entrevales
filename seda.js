/* Seda: casulos em árvores hospedeiras, fiação aprendida e bens de luxo. */
const Seda=(()=>{
  'use strict';
  const {min,max,exp}=Math,FPM=120;
  const active=s=>s.cfg.seda!==0;
  const KINDS=new Set(['sedaGift']);
  const good={name:'casulos de seda',rot:.02};
  const stats=s=>s.seda??={hospedeiras:0,casulos:0,descobertas:0,fio:0,presentes:0};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const amount=(a,k)=>(a.stock[k]||0)+(a.cave.stock[k]||0);
  const learned=(s,a,op)=>[...(a.tech||[])].some(id=>s.tech.byId.get(id)?.op===op);
  const skilled=(s,a)=>learned(s,a,'trancar')&&learned(s,a,'fiar');
  const operation={
    n:1,t:.6,y:.55,amt:[1],situated:true,
    need:x=>!!x?.cocoon,
    f:()=>({F:1,D:.15,H:.06,B:1.2,yarn:1,silk:1,warm:.15}),
    name:()=>'fio de seda',gn:()=>'ms'
  };
  function init(s){
    if(!active(s))return;
    const W=s.world,rng=World.random(s.cfg.seed+'seda'),candidates=W.trees.filter(t=>t.type==='fruit'&&['floresta','selva','varzea','campo'].includes(t.biome));
    const count=min(candidates.length,max(1,Math.round(4*W.K)));
    for(let i=0;i<count;i++){
      const tree=candidates.splice(Math.floor(rng()*candidates.length),1)[0],id=W.deposits.length;
      const d={id,uid:'d'+id,kind:'deposit',res:'cs',x:tree.x,y:tree.y,stock:1.5+rng(),max:3,regen:.045,living:true,variant:0,biome:tree.biome,hostTree:tree.id,claims:new Map(),guards:new Set(),crew:0};
      W.deposits.push(d);s.register(d);stats(s).hospedeiras++;
    }
  }
  function minute(s){
    if(!active(s))return;
    for(const d of s.world.deposits){
      if(d.res!=='cs')continue;
      const host=s.world.trees[d.hostTree];
      if(!host||host.removed||host.burning>0||host.regrow>0){d.stock=0;d.regen=0;d.living=false}
      else{d.regen=.045;d.living=true}
    }
    if(typeof Descoberta==='undefined')return;
    for(const a of s.agents){
      if(a.dead||!a.adult||amount(a,'cs')<1||!skilled(s,a))continue;
      if(Descoberta.spark(s,a,'fiarSeda(cs)','trançador e fiandeiro com casulo na mão',1.2)){
        stats(s).descobertas++;
        s.emit('build',a.id,a.name+' descobriu como desenrolar o casulo e fiar seda.',1,a.x,a.y);
      }
    }
  }
  function inherit(p,xs){
    if(xs.some(x=>x.silk)&&(p.yarn||p.cloth||p.garment)){p.silk=1;p.B=max(p.B||0,1.2)}
  }
  function values(s,a,V){
    if(!active(s))return;
    if(skilled(s,a))V.cs=max(V.cs,(.6+1.3*(a.curiosity||.5))*exp(-amount(a,'cs')/2));
    for(const k of s.econ.KEYS){
      if(!s.econ.GOODS[k]?.props?.silk)continue;
      V[k]=max(V[k],(.8+1.6*(a.cul?.[0]||0)+.8*(a.status||0))*exp(-amount(a,k)/3));
    }
  }
  const wearing=(s,a)=>active(s)&&!!s.econ.GOODS[a.outfit?.k]?.props?.silk;
  function prestige(s,a){
    if(!wearing(s,a))return 0;
    const viewers=s.agents.filter(b=>b!==a&&!b.dead&&dist(a,b)<150);
    return min(.12,viewers.reduce((v,b)=>v+.025*(b.cul?.[0]||0),0));
  }
  function options(s,a,ctx){
    if(!active(s)||!a.adult||a.sedaGiftUntil>s.frame)return;
    const k=s.econ.KEYS.find(k=>s.econ.GOODS[k]?.props?.silk&&amount(a,k)>=1);
    if(!k)return;
    const peers=s.agents.filter(b=>b!==a&&b.adult&&!b.dead&&dist(a,b)<150&&amount(b,k)<.5);
    for(const b of peers){
      const value=(.6+1.6*(a.cul?.[0]||0))*(.4+(b.cul?.[0]||0))+.6*min(1,Social.rel(a,b.id))-(ctx.V[k]||0)*.65-ctx.work(.2)-ctx.travel(b);
      ctx.consider({kind:'sedaGift',site:b,r:k,t:.2},value);
    }
  }
  function finish(s,a,t){
    if(!active(s)||t.kind!=='sedaGift'||a.sedaGiftUntil>s.frame)return 0;
    const b=t.site,k=t.r;
    if(!b||b.dead||b===a||dist(a,b)>90||!s.econ.GOODS[k]?.props?.silk||amount(a,k)<1)return 0;
    const paid=s.econ.give(a,b,k,1);
    if(paid<=0)return 0;
    a.sedaGiftUntil=s.frame+4*FPM;
    a.given+=paid;Social.tie(a,b,.15*paid);Social.observe(s,b,a.id,true,.45);
    if(typeof Polity!=='undefined')Polity.addDefer(b,a,'partilha',.3*paid);
    s.acc.flows.gift+=paid;stats(s).presentes+=paid;
    s.emit('trade',a.id,a.name+' ofereceu seda a '+b.name+'.',paid,a.x,a.y);
    return paid;
  }
  function harvested(s,k,n){if(active(s)&&k==='cs'&&n>0)stats(s).casulos+=n}
  function produced(s,r,n){if(active(s)&&r.op==='fiarSeda'&&n>0)stats(s).fio+=n}
  function summary(s){return active(s)?{...stats(s),vestidos:s.agents.filter(a=>wearing(s,a)).length}:{}}
  function label(){return ['Oferecendo seda','trade']}
  return {good,operation,init,minute,inherit,values,prestige,wearing,options,finish,label,KINDS,harvested,produced,summary};
})();
Technic.BASE.cs={F:.45,H:.2,B:.15,cocoon:1,gn:'mp',stem:'casulos de seda'};
Technic.OPS.fiarSeda=Seda.operation;
Nature.DEPOSITS.cs={name:'casulos de bicho-da-seda',none:true,max:3,regen:.045,living:true};
(globalThis.EntrevalesMods??=[]).push({nome:'Seda',ordem:150,mod:Seda});