/* Rede de cuidado de quem não dá conta sozinho (SPEC Demografia D8, Issue #269). Precisa de cuidado quem tem sequela ou velhice pesada sem apoio (Life.careNeed)
   e está com pouca comida ou ferido. Quatro níveis, nenhum imposto:
   1 parentes: levar comida vale pelo laço de sangue;
   2 vizinhos: vale pelo laço e pela solidariedade; quem já cuidou há pouco vale menos (o encargo se divide e o cuidador principal não desaba);
   3 cuidador de turno: onde o fundo é reconhecido como instituição (Reify.has >= .55) um membro pode cuidar em troca de ração do próprio fundo;
   4 fundo: quem ficou 4 min sem ninguém recebe ração mínima do fundo, se os membros dele forem solidários em média.
   A comida só muda de dono (conservação intacta). cfg.redeCuidado=0 desliga. */
const RedeCuidado=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120,KINDS=new Set(['cuidar']);
  const on=s=>s.cfg.redeCuidado!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const food=(s,st)=>s.econ.FOOD.reduce((v,k)=>v+(st[k]||0),0);
  const own=(s,a)=>food(s,a.stock)+food(s,a.cave.stock);
  const need=(s,b)=>!b.dead&&b.adult&&Life.careNeed(s,b)>.15&&(own(s,b)<2||b.hp<70);
  function give(s,from,to,x){
    let left=x;
    for(const k of s.econ.FOOD){const d=min(left,from[k]||0);if(d>0){from[k]-=d;to[k]=(to[k]||0)+d;left-=d}if(left<=1e-9)break}
    return x-left;
  }
  const fundOf=(s,a)=>a.fund!=null?(s.world.funds||[]).find(f=>f.id===a.fund&&f.built):null;
  const instituted=(s,a,f)=>typeof Reify==='undefined'||Reify.has(s,a,'fund:'+f.id,.55);
  const load=(s,a)=>(a.careLoad||0)*Math.pow(.5,(s.frame-(a.careAt||0))/(4*FPM));
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant||(a.energy??100)<40||Life.isNight(s)||Life.careNeed(s,a)>.4)return;
    for(const b of s.agents){
      if(b===a||!need(s,b)||hypot(a.x-b.x,a.y-b.y)>260||(b.caredAt!=null&&s.frame-b.caredAt<2*FPM))continue;
      const kin=Life.kin(a,b),w=a.ties?.get(b.id)||0,sol=a.solidarity??.5,f=fundOf(s,b);
      const posto=!!f&&a.fund===f.id&&food(s,f.stock)>=3&&instituted(s,a,f);
      const perto=hypot(a.x-b.x,a.y-b.y)<130;
      if(!kin&&w<.2&&a.cave!==b.cave&&!perto&&!posto)continue;
      if(own(s,a)<1&&!posto)continue;
      const urg=min(1,Life.careNeed(s,b)+max(0,2-own(s,b))*.3+max(0,70-b.hp)/100);
      // Na moeda da comida: quanto o ato pesa para quem cuida = proximidade x urgência x 4 porções; dar do pouco custa mais.
      const u=max(1,ctx.gain('f',1)),r=(kin?1:.3)+.4*min(1,w)+.4*sol;
      let v=urg*r*4*u-(posto?0:u*(own(s,a)<3?.6:.2))-.6*load(s,a);
      if(posto)v+=ctx.gain('f',.6)*.5;
      v-=ctx.work(.3)+ctx.travel(b);
      if(v>0)ctx.consider({kind:'cuidar',site:b,t:.3,level:kin?1:posto?3:2},v);
    }
  }
  function finish(s,a,t){
    const b=t.site;if(!on(s)||!b||b.dead||hypot(a.x-b.x,a.y-b.y)>70)return 0;
    let x=give(s,a.stock,b.stock,1);if(x<1)x+=give(s,a.cave.stock,b.stock,1-x);
    if(t.level===3){
      const f=fundOf(s,b);
      if(f){if(x<1)x+=give(s,f.stock,b.stock,1-x);tally(s,'cuidadoRacao',give(s,f.stock,a.stock,.6))}
    }
    a.careLoad=load(s,a)+1;a.careAt=s.frame;b.caredAt=s.frame;b.hp=min(100,b.hp+4);
    if(typeof Social!=='undefined')Social.tie(b,a,.2);
    tally(s,'cuidado'+t.level);a.detail='Cuidou de '+b.name+'.';
    return x;
  }
  function minute(s){
    if(!on(s))return;
    for(const b of s.agents){
      if(!need(s,b)||own(s,b)>=1)continue;
      b.redeDesde??=s.frame;
      if(s.frame-max(b.redeDesde,b.caredAt||0)<4*FPM)continue;
      const f=fundOf(s,b);if(!f||food(s,f.stock)<3||!instituted(s,b,f))continue;
      const M=s.agents.filter(m=>!m.dead&&m.adult&&m.fund===f.id);
      if(M.reduce((v,m)=>v+(m.solidarity??.5),0)/max(1,M.length)<.4)continue;
      if(give(s,f.stock,b.cave.stock,.8)>0){b.caredAt=s.frame;b.redeDesde=null;tally(s,'cuidado4')}
    }
    for(const b of s.agents)if(b.redeDesde!=null&&!need(s,b))b.redeDesde=null;
  }
  function label(s,a,t){return ['Cuidando de '+t.site.name,'give']}
  function summary(s){const t=s.tot||{};return {parentes:t.cuidado1||0,vizinhos:t.cuidado2||0,posto:t.cuidado3||0,fundo:t.cuidado4||0,racao:+(t.cuidadoRacao||0).toFixed(2),precisam:s.agents.filter(b=>need(s,b)).length}}
  return {KINDS,options,finish,label,minute,summary,need};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'RedeCuidado',ordem:282,mod:RedeCuidado});