/* CO-2: estoque próprio de cada cômodo, com a mesma contabilidade dos demais bens. */
var Estantes=(()=>{
  const KINDS=new Set(['porEstante','tirarEstante','roubarEstante']);
  const on=s=>s.cfg.lugares!==0&&s.cfg.estantes!==0;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const near=(a,b)=>dist(a,b)<=65;
  const records=s=>s.estantes||new Map();
  const carga=(s,o)=>{let n=0;for(const e of records(s).values())if(e.object===o)n+=s.econ.load(e.stock);return n};
  const get=(s,id)=>records(s).get(id)||null;
  const loc=o=>({x:o.x??o.a?.x,y:o.y??o.a?.y});
  function valid(s,a,o,r){
    return on(s)&&r?.ativo&&!o.dead&&near(a,loc(o))&&
      (o.kind!=='cave'||!r.nivel||a.dentro?.caverna===o&&a.dentro.nivel===r.nivel)&&
      (o.kind!=='cave'||!CavernaUso.on(s)||CavernaUso.inside(a,o));
  }
  function permitted(s,a,e){
    if(!e||e.publico||e.dono===a.id)return true;
    if(e.grupo!=null)return a.group===e.grupo;
    const owner=s.all[e.dono];
    return !owner||owner.dead||owner.group>=0&&owner.group===a.group;
  }
  function eligible(s,a,o,r){
    const e=get(s,r.id);if(e)return permitted(s,a,e);
    const owner=Lugares.dono(s,o);
    return o.kind==='well'||!owner||(owner.tipo==='pessoa'?owner.id===a.id||s.all[owner.id]?.group>=0&&s.all[owner.id].group===a.group:owner.id===a.group);
  }
  function record(s,a,o,r){
    const map=s.estantes??=new Map();
    let e=map.get(r.id);
    if(!e){
      const owner=Lugares.dono(s,o);
      e={id:r.id,object:o,stock:s.econ.bag(),alvo:{},dono:owner?.tipo==='pessoa'?owner.id:a.id,
        grupo:owner?.tipo==='grupo'?owner.id:null,publico:o.kind==='well'||!owner,desde:s.frame,heat:{}};
      map.set(r.id,e);
    }
    return e;
  }
  function setTarget(s,a,id,k,n){
    const found=Lugares.resolve(s,id);
    if(!found||!valid(s,a,found.object,found.room)||!s.econ.GOODS[k]||!Number.isFinite(n)||n<0)return false;
    if(!eligible(s,a,found.object,found.room))return false;
    const e=record(s,a,found.object,found.room);
    if(!permitted(s,a,e))return false;
    e.alvo[k]={n:s.econ.whole(k,n),por:a.id,desde:s.frame};
    return true;
  }
  function put(s,a,o,r,k,n){
    if(!valid(s,a,o,r)||!s.econ.GOODS[k]||!(n>0))return 0;
    if(!eligible(s,a,o,r))return 0;
    const e=record(s,a,o,r);
    const weight=s.econ.unit(k)?.3:1;
    const remaining=o.kind==='cave'&&typeof CavernaUso!=='undefined'&&CavernaUso.on(s)?CavernaUso.room(s,o):Infinity;
    const free=Math.max(0,Math.min(4-s.econ.load(e.stock),remaining));
    return s.econ.move(a.stock,e.stock,k,Math.min(n,free/weight));
  }
  function take(s,a,o,r,k,n,steal=false){
    const e=get(s,r?.id);
    if(!e||!valid(s,a,o,r)||!(n>0)||!s.econ.GOODS[k]||!steal&&!permitted(s,a,e))return 0;
    const free=Math.max(0,s.econ.hand(a)-s.econ.load(a.stock));
    return s.econ.move(e.stock,a.stock,k,Math.min(n,free/(s.econ.unit(k)?.3:1)));
  }
  // Alvos são demandas locais observáveis. Uma reserva de ervas junto à água
  // serve ao cuidado, se a pessoa tem excedente e conhece o local por presença.
  function options(s,a,ctx){
    if(!on(s))return;
    const nearby=Lugares.objects(s).filter(o=>near(a,loc(o))).sort((x,y)=>dist(a,loc(x))-dist(a,loc(y))).slice(0,3);
    for(const o of nearby){
      for(const r of Lugares.comodos(s,o)){
        if(!valid(s,a,o,r))continue;
        const e=get(s,r.id),allow=eligible(s,a,o,r);
        const goals=Object.entries(e?.alvo||{});
        if(o.kind==='well'&&a.stock.z>.7&&!goals.some(([k])=>k==='z'))goals.push(['z',{n:.7}]);
        if(allow)for(const [k,g] of goals){
          const lacking=Math.max(0,g.n-(e?.stock[k]||0));
          const surplus=Math.max(0,(a.stock[k]||0)-g.n);
          const n=s.econ.whole(k,Math.min(lacking,surplus));
          if(n>0.05)ctx.consider({kind:'porEstante',site:o,room:r.id,r:k,n,t:.12,goal:g.n},
            ctx.gain(k,n)*(.25+(a.solidarity??.5)*.8)-ctx.work(.12)-ctx.travel(o)*.25);
        }
        if(!e)continue;
        for(const k of s.econ.KEYS){
          const n=s.econ.whole(k,Math.min(e.stock[k],ctx.free/(s.econ.unit(k)?.3:1),1.5));
          if(n<=.05)continue;
          const goal=e.alvo[k]?.n||0;
          // Alvos reservam bens para alguém que deles precisa. Sem reserva, o
          // estoque é uma opção normal de obtenção.
          const need=k==='z'?((a.hp??100)<75?1:.15):1/(1+(a.stock[k]||0));
          if(allow&&need>.3)ctx.consider({kind:'tirarEstante',site:o,room:r.id,r:k,n,t:.12},
            ctx.gain(k,n)*need-ctx.work(.12)-ctx.travel(o)-Math.min(goal,n)*.2);
          if(!allow&&need>.3){
            const victim=s.all[e.dono],acc=Social.access(s,a,o);
            const cost=Social.raidCost(s,a,victim,o)+acc.cost+acc.resist;
            ctx.consider({kind:'roubarEstante',site:o,room:r.id,r:k,n,t:.2},ctx.gain(k,n)*need-cost-ctx.work(.2)-ctx.travel(o));
          }
        }
      }
    }
  }
  function finish(s,a,t){
    const f=Lugares.resolve(s,t.room);
    if(!f||f.object!==t.site||!valid(s,a,f.object,f.room))return 0;
    const {object:o,room:r}=f;
    if(t.kind==='porEstante'){
      if(t.goal!=null&&!setTarget(s,a,r.id,t.r,t.goal))return 0;
      return put(s,a,o,r,t.r,t.n);
    }
    const e=get(s,r.id),steal=t.kind==='roubarEstante'&&!permitted(s,a,e);
    if(steal&&!s.econ.contest(s,a,t))return 0;
    const n=take(s,a,o,r,t.r,t.n,steal);
    if(steal&&n>0){s.acc.flows.raid+=n;s.acc.raids++;const victim=s.all[e.dono];if(victim&&!victim.dead)Social.raided(s,a,victim,o,n);}
    return n;
  }
  function label(s,a,t){return [({porEstante:'Guardar na estante',tirarEstante:'Retirar da estante',roubarEstante:'Saquear estante'})[t.kind],t.kind==='roubarEstante'?'raid':'wood']}
  // Todas as bolsas passam pela mesma função de apodrecimento da economia.
  function each(s,visit){
    if(!on(s))return;
    for(const e of records(s).values())visit(e.stock,e.object,e);
  }
  function loss(s,e,k,n){
    const amount=s.econ.draw(e.stock,k,n);
    s.acc.lost[k]+=amount;
    return amount;
  }
  function minute(s){
    if(!on(s))return;
    const existing=new Set(Lugares.objects(s));
    for(const e of records(s).values()){
      if(existing.has(e.object))continue;
      for(const k of s.econ.KEYS)loss(s,e,k,e.stock[k]);
      records(s).delete(e.id);
    }
  }
  function fire(s,t){
    if(!on(s)||t.burning<=0)return;
    for(const e of records(s).values()){
      if(e.object!==t.fireTarget&&dist(loc(e.object),t)>24)continue;
      for(const k of s.econ.KEYS){
        const g=s.econ.GOODS[k],v=e.stock[k];
        if(!v||!(g.food||g.rot||g.props?.F>.12||k==='w'))continue;
        let n=v*.025;
        if(s.econ.unit(k)){e.heat[k]=(e.heat[k]||0)+n;n=Math.floor(e.heat[k]);e.heat[k]-=n;}
        s.acc.burned+=loss(s,e,k,n);
      }
    }
  }
  return {on,get,setTarget,put,take,each,fire,minute,options,finish,label,KINDS,carga};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Estantes',ordem:100,mod:Estantes});
