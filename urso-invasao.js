/* CV-10: a bear evaluates food, depth and actual defenders at cave entrances. */
const UrsoInvasao=(()=>{
  'use strict';
  const {min,max,hypot,cos,sin}=Math,FPM=120;
  const on=s=>s.cfg.ursoInvasao!==0;
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const isBear=n=>n&&!n.dead&&n.species==='urso'&&n.wild!==false&&!n.pen;
  const residents=(s,c)=>s.agents.filter(a=>!a.dead&&a.cave===c);
  const present=(s,c)=>s.agents.filter(a=>!a.dead&&dist(a,c)<65);
  const entry=(s,c)=>s.cfg.portao===0?0:s.entryDef?.(c)||0;
  const defense=(s,c,people)=>4*entry(s,c)+people.reduce((v,a)=>v+(a.adult?(.45+.55*(a.energy??100)/100)*(a.hp??100)/100*(a.strength||1)*(1+.45*s.econ.toolTier(a,'spear')+(a.task?.kind==='guard'?.5:0)):.05),0);
  const loose=(s,c)=>s.econ.FOOD.reduce((v,k)=>v+(c.stock?.[k]||0),0);
  const depth=c=>(c.prof||1)>=3?1.5:1;
  function target(s,n,winter){
    let best=null,bv=0,empty=null,ev=0;
    for(const c of s.world.caves){
      if(c.camp||c.dead||c.status||c.closed||dist(n,c)>(winter?650:400))continue;
      const ps=present(s,c),d=defense(s,c,ps),food=loose(s,c);
      if(!winter&&food<.3)continue;
      const score=(winter?2+food*.2:food)*depth(c)/(1+d+.002*dist(n,c));
      if(score>bv){bv=score;best=c}
      if(winter&&!residents(s,c).length&&!ps.length&&score>ev){ev=score;empty=c}
    }
    return empty||best;
  }
  function retreat(s,n,c){
    n.caveTarget=null;n.caveRetreatUntil=s.frame+3*FPM;n.prey=null;n.cool=max(n.cool||0,120);
    const ang=Math.atan2(n.y-c.y,n.x-c.x)||n.id;
    n.tx=max(20,min(s.world.w-20,c.x+cos(ang)*170));n.ty=max(40,min(s.world.h-20,c.y+sin(ang)*170));
  }
  function evacuate(s,c,people){
    if(!people.length)return;
    const W=s.world,head=people.find(a=>a.adult)||people[0];
    let spot=null;
    for(let i=0;i<12;i++){const angle=(head.id+i)*2.39996,x=c.x+cos(angle)*145,y=c.y+sin(angle)*145;
      if(x>30&&x<W.w-30&&y>45&&y<W.h-30&&W.bank(x,y)>20&&!W.blockAt(x,y,null,1)){spot={x,y};break}}
    if(!spot)return;
    const id=-(s.all.length+W.camps.length+1),camp={...spot,id,uid:'evac'+s.frame+'_'+head.id,kind:'cave',type:'camp',camp:true,stock:s.econ.bag(),level:0,owner:head,abandoned:false};
    W.camps.push(camp);s.register(camp);
    for(const a of people){
      a.cave=camp;
      if(a.task){s.release?.(a,a.task);a.task=null}
      a.queue.length=0;a.threat=max(a.threat||0,1);
    }
    c.owner=null;c.abandoned=true;
    tally(s,'ursoExpulsos',people.length);
    s.emit('predator',head.id,'Um urso expulsou os moradores da caverna.',people.length,c.x,c.y);
  }
  function eat(s,n,c){
    let left=min(.8,(1-(n.food??.5))/.4),ate=0;
    for(const k of s.econ.FOOD){const q=min(left,c.stock[k]||0);if(q<=0)continue;c.stock[k]-=q;s.acc.lost[k]=(s.acc.lost[k]||0)+q;left-=q;ate+=q}
    n.food=min(1,(n.food??.5)+.4*ate);tally(s,'ursoComeu',ate);
    return ate;
  }
  function contest(s,n,c,winter){
    const ps=present(s,c),d=defense(s,c,ps),gate=entry(s,c);
    if(d>0){
      const bear=2.2*(.5+.5*(n.hp??3.5)/3.5)*1.35;
      if(gate>0)for(const w of s.works)if(w.done&&w.type==='armadilha'&&(w.charges??4)>0&&dist(w,c)<45)
        w.charges=max(0,(w.charges??4)-.5);
      if(s.rng()<d/(d+bear)){
        n.hp=max(.05,(n.hp??3.5)-.12*min(4,d));tally(s,'ursoBarrado');retreat(s,n,c);
        s.emit('predator',null,'A defesa da entrada repeliu o urso.',1,c.x,c.y);return;
      }
      if(ps.length){
        const a=ps.slice().sort((a,b)=>(a.hp??100)-(b.hp??100))[0];
        Combate.noteHit(s,a,n);Life.hurt(s,a,(12+12*s.rng())*(1-.4*min(1,gate))*(1-(s.armorOf?.(a)||0)),'fera:urso');if(s.visualOn)s.visual('golpe',{de:'b'+(n.uid??n.id??''),em:a.id,x0:n.x,y0:n.y,x1:a.x,y1:a.y,dano:14,motivo:'fera',morreu:false,tom:a.look?.tone??a.id%9});
        for(const b of ps)if(!b.dead)b.threat=max(b.threat||0,.9);
      }
    }
    const people=residents(s,c);
    if(people.length){
      tally(s,'ursoInvadiuOcupada');evacuate(s,c,people);
    }
    if(winter){if(residents(s,c).length){retreat(s,n,c);return}Urso.enter(s,n,c);n.caveTarget=null;return}
    if(eat(s,n,c)>0){tally(s,'ursoSaque');s.emit('predator',null,'Um urso invadiu a caverna e comeu as reservas.',1,c.x,c.y)}
    retreat(s,n,c);
  }
  function wolves(s){
    for(const n of s.world.animals){
      if(n.species!=='lobo'||n.dead||!n.wild||n.pen)continue;
      if(!Life.isNight(s)||(n.food??.5)>=.8){n.meatTarget=null;continue}
      let best=null,bv=0;
      for(const c of s.world.caves){
        if(c.status||c.dead||c.closed||dist(n,c)>350)continue;
        const meat=(c.stock.m||0)+(c.stock.p||0);if(meat<.2)continue;
        const ps=present(s,c),score=meat/(1+defense(s,c,ps)+dist(n,c)/150);
        if(score>bv){bv=score;best=c}
      }
      n.meatTarget=best;
      if(!best||dist(n,best)>24||defense(s,best,present(s,best))>1)continue;
      let left=.4,ate=0;for(const k of ['m','p']){
        const q=min(left,best.stock[k]||0);best.stock[k]-=q;s.acc.lost[k]=(s.acc.lost[k]||0)+q;ate+=q;left-=q;
      }
      n.food=min(1,(n.food??.5)+ate*.4);tally(s,'loboEstoque',ate);n.meatTarget=null;
    }
  }
  function minute(s){
    if(!on(s))return;
    wolves(s);
    const winter=s.cfg.hibernation!==0&&s.climate?.season===3;
    for(const n of s.world.animals){
      if(!isBear(n)||n.hibernating||(n.caveRetreatUntil||0)>s.frame)continue;
      const hungry=s.cfg.bearHunger!==0&&(n.food??.5)<(s.climate?.season===2?.95:.65);
      if(!winter&&!hungry){n.caveTarget=null;continue}
      let c=n.caveTarget;
      if(!c||c.dead||c.status||c.closed||dist(n,c)>750)c=target(s,n,winter);
      n.caveTarget=c;
      if(!c)continue;
      if(dist(n,c)<24)contest(s,n,c,winter);
      else{n.tx=c.x;n.ty=c.y}
    }
  }
  function steer(s,n){if(!on(s)||n.combatHunter||n.hibernating)return;const c=isBear(n)?n.caveTarget:n.meatTarget;if(c&&(!n.prey||isBear(n)&&dist(n.prey,c)>80)){if(isBear(n))n.prey=null;n.tx=c.x;n.ty=c.y}}
  const biteMul=(s,n,a)=>on(s)&&isBear(n)&&n.caveTarget&&dist(a,n.caveTarget)<65?1.35:1;
  return {on,minute,steer,biteMul,summary:s=>({invasoes:s.tot?.ursoInvadiuOcupada||0,expulsos:s.tot?.ursoExpulsos||0,barrados:s.tot?.ursoBarrado||0})};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'UrsoInvasao',ordem:105,mod:UrsoInvasao});
