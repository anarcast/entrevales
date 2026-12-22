/* Caribu de inverno (SPEC Sobrevivência S2, Issue #313). No inverno (Climate, 4ª estação) um bando atravessa o vale por uma rota fixa do mundo e vai embora no fim.
   Cada caribu é duro (um caçador sozinho raramente abate) e farto em carne e couro: a caça em grupo já existente (força somada pela raiz do número, carne dividida) é o que rende.
   A rota é saber social: quem vê o bando aprende (a.rota 0..1), conta a quem está perto (×Lang.intel; idoso conta melhor), e esquece devagar. Com casa de tabuletas perto e argila,
   quem sabe grava a rota (custa .1 de argila) e quem vive perto pode lê-la. Se ninguém lembrar nem tiver gravado, a rota se perde (s.tot.rotaPerdida).
   Quem sabe e não vê o bando vai ao seu encontro se o ganho esperado compensa a viagem. cfg.caribu=0 desliga. */
const Caribu=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120,N=8;
  const SP={name:'caribu',art:'um',hp:3,tough:1.6,meat:8,speed:1.1,risk:.2,habitat:[],n:0,hide:1.2};
  const on=s=>s.cfg.caribu!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const herd=s=>s.world.animals.filter(n=>n.species==='caribu'&&!n.dead);
  // Rota determinística a partir do tamanho do mundo e dos fundos (não consome s.rng).
  function route(s){
    if(s.caribuRota)return s.caribuRota;
    const W=s.world;let h=2166136261;for(const f of W.funds||[])h=Math.imul(h^(f.x*31+f.y|0),16777619)>>>0;
    const r=()=>{h=Math.imul(h^(h>>>13),1540483477)>>>0;return h/4294967296};
    // A rota cruza a região habitada (centro dos fundos), de um lado ao outro, com pequeno desvio sorteado do mundo.
    const F=W.funds||[],cx=F.length?F.reduce((v,f)=>v+f.x,0)/F.length:W.w/2,cy=F.length?F.reduce((v,f)=>v+f.y,0)/F.length:W.h/2;
    const dir=r()<.5?1:-1,dy=(r()-.5)*700,cl=(v,hi)=>max(40,min(hi-40,v));
    const pts=[{x:cl(cx-600*dir,W.w),y:cl(cy-dy/2,W.h)},{x:cl(cx+(r()-.5)*300,W.w),y:cl(cy+(r()-.5)*300,W.h)},{x:cl(cx+600*dir,W.w),y:cl(cy+dy/2,W.h)}];
    return s.caribuRota=pts;
  }
  function at(s,p){
    const R=route(s),k=p<.5?0:1,u=(p-k*.5)*2,a=R[k],b=R[k+1];
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
  }
  const winter=s=>!!s.climate&&s.climate.season===3;
  function arrive(s){
    const W=s.world,p=at(s,0);
    for(let i=0;i<N;i++){
      const n=Nature.makeAnimal(W.animals.length,'caribu',p.x+(i%4)*14-21,p.y+Math.floor(i/4)*14-7);
      W.animals.push(n);s.register(n);
    }
    s.caribuDesde=s.frame;tally(s,'caribuInvernos');
    s.emit('hunt',null,'O bando de caribus chegou ao vale.',0,p.x,p.y);
  }
  function leave(s){
    for(const n of herd(s))if(n.wild){n.dead=true;n.cause='migração';s.objects.delete(n.uid)}
    s.caribuDesde=null;
  }
  function init(s){Nature.SPECIES.caribu=SP;Nature.DIET.caribu='pasto'}
  function minute(s){
    if(!on(s)||!s.climate)return;
    const w=winter(s);
    if(w&&s.caribuDesde==null)arrive(s);
    if(!w&&s.caribuDesde!=null)leave(s);
    const H=w?herd(s):[];
    if(H.length){
      const alvo=at(s,min(1,(s.frame-s.caribuDesde)/(9*FPM)));
      H.forEach((n,i)=>{n.food=.85;n.tx=alvo.x+(i%4)*16-24;n.ty=alvo.y+Math.floor(i/4)*16-8});
    }
    const adults=s.agents.filter(a=>!a.dead&&a.adult);
    for(const a of adults){
      if(a.rota>0)a.rota=max(0,a.rota-.004);
      if(H.some(n=>hypot(n.x-a.x,n.y-a.y)<220)){if(!(a.rota>.4))tally(s,'rotaAprendida');a.rota=min(1,(a.rota||0)+.2)}
    }
    if(s.tick%5===0){
      const sabem=adults.filter(a=>a.rota>.4);
      for(const a of sabem)for(const b of adults){
        if(b===a||hypot(a.x-b.x,a.y-b.y)>60)continue;
        const v=a.rota*(a.age>45?1:.75)*(typeof Lang!=='undefined'?Lang.intel(a,b):1);
        if(v>(b.rota||0)){if(!(b.rota>.4)&&v>.4)tally(s,'rotaContada');b.rota=v}
      }
      grava(s,sabem,adults);
      const viva=sabem.length>0||!!s.rotaGravada;
      if(s.rotaViva&&!viva)tally(s,'rotaPerdida');
      s.rotaViva=viva;
    }
  }
  function grava(s,sabem,adults){
    const casas=(s.arch?.houses||[]).filter(h=>!h.dead);
    if(s.rotaGravada&&!casas.includes(s.rotaGravada))s.rotaGravada=null;
    if(!s.rotaGravada){
      for(const a of sabem){
        const h=casas.find(h=>hypot(h.x-a.x,h.y-a.y)<200);
        if(!h||(a.stock.a||0)<.1||a.rota<.7)continue;
        s.acc.input.a+=s.econ.use(a,'a',.1);s.rotaGravada=h;tally(s,'rotaGravada');
        s.emit('rule',a.id,a.name+' gravou na argila o caminho dos caribus.',0,h.x,h.y);break;
      }
    }else for(const a of adults)if(!(a.rota>.5)&&hypot(s.rotaGravada.x-a.cave.x,s.rotaGravada.y-a.cave.y)<400)a.rota=.6;
  }
  const KINDS=new Set(['rotaCaribu']);
  function options(s,a,ctx){
    if(!on(s)||!winter(s)||!a.adult||a.pregnant||!(a.rota>.3)||ctx.free<=1)return;
    const H=herd(s);if(!H.length||H.some(n=>hypot(n.x-a.x,n.y-a.y)<250))return;
    const p=at(s,min(1,(s.frame-s.caribuDesde)/(9*FPM)+.1));
    const site={x:p.x,y:p.y,kind:'spot',uid:'caribu'};
    // Companhia: quem está perto e também sabe aumenta a chance de abater.
    const mates=s.agents.filter(b=>b!==a&&!b.dead&&b.adult&&b.rota>.3&&hypot(b.x-a.x,b.y-a.y)<150).length;
    const v=a.rota*ctx.gain('m',min(ctx.free,3))*min(1,.35+.2*mates)-ctx.work(.3)-ctx.travel(site);
    ctx.consider({kind:'rotaCaribu',site,t:.3},v);
  }
  function label(){return ['Indo ao encontro dos caribus','hunt']}
  function finish(s,a){tally(s,'rotaViagem');return 0}
  function summary(s){
    const t=s.tot||{};
    return {invernos:t.caribuInvernos||0,sabem:s.agents.filter(a=>!a.dead&&a.rota>.4).length,aprenderam:t.rotaAprendida||0,contadas:t.rotaContada||0,viagens:t.rotaViagem||0,gravada:!!s.rotaGravada,perdida:t.rotaPerdida||0};
  }
  return {init,minute,options,label,finish,KINDS,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Caribu',ordem:280,mod:Caribu});