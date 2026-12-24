/* MO-2: repetitive work uses the same positive power/time relationship. */
const ForcaMotriz=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120;
  const on=s=>s.cfg.forcaMotriz!==0;
  const eligible=r=>['moer','serrar','talhar','pisar','pisarFibra','pisarCouro','fiar','tecer','torcer','curtir','fundir','soprar','elevarAgua'].includes(r?.op);
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const factor=p=>max(.2,1/(1+max(0,p)));
  const wind=(s,w)=>{const r=s.climate?Climate.regionAt(s,w.x,w.y):null;return max(.12,min(1.4,.55+.35*Math.sin(s.frame/(7*FPM)+w.x/400)+.4*(r?.rain??.3)))};
  const water=(s,w)=>1.222222*(s.cfg.moinhoTempo===0?1:(w.type==='moinho'?MoinhoTempo.power(s,w):.8*MoinhoTempo.flow(s,w)));
  function waterTime(s,w,a){
    let q=0;for(const b of s.agents)if(b!==a&&!b.dead&&b.task?.mill?.w===w)q++;
    return factor(water(s,w))*(1+.5*q);
  }
  const feed=(a,r,n)=>['g','y','f','v'].find(k=>!r.ins.includes(k)&&(a.stock[k]||0)+(a.cave.stock[k]||0)>=n);
  const available=(s,a,n,site)=>!n.dead&&!n.wild&&n.tamer===a.id&&Nature.SPECIES[n.species]?.draft&&dist(n,site)<120&&(n.motiveFatigue||0)<.9&&!s.agents.some(b=>b!==a&&!b.dead&&b.task?.motive?.animal===n);
  function offer(s,a,ctx,r,out,val,task){
    if(!on(s)||!eligible(r))return;
    const base=task.t,site=task.site,choices=[];
    for(const n of s.world.animals){
      if(!available(s,a,n,site))continue;
      const amount=.12*(task.batch||1),k=feed(a,r,amount);if(!k)continue;
      choices.push({kind:'animal',animal:n,feed:k,amount,power:1.1*(1-(n.motiveFatigue||0)),site});
    }
    for(const w of s.works){
      if(!w.done||w.dead||w.owner!==a.id&&!w.builders?.has(a.id)&&!(w.posse?.kind==='comum'&&w.posse.id===a.group))continue;
      if(w.type==='moinhoVento'&&dist(w,site)<180)choices.push({kind:'vento',work:w,power:1.2*wind(s,w),site:r.fire?site:w});
      if(w.type==='moinho'&&r.op!=='moer'&&dist(w,site)<180&&MoinhoTempo.runs(s,w))choices.push({kind:'agua',work:w,power:water(s,w),site:r.fire?site:w});
      if(r.fire&&dist(w,site)>70&&choices.at(-1)?.work===w)choices.pop();
    }
    for(const m of choices){
      const f=factor(m.power),t=base*f;
      const cost=m.feed?m.amount*(ctx.V[m.feed]??.2):0;
      const v=val+ctx.work(base)-ctx.work(t)-cost+ctx.travel(site)-ctx.travel(m.site)
        +(r.op==='moer'?(1-f)*Moagem.cost(s,a,r,ctx):0);
      ctx.consider({...task,site:m.site,t,motive:{...m,factor:f}},v);
    }
  }
  function valid(s,a,t){
    const m=t.motive;if(!m)return true;
    if(!on(s))return false;
    if(m.kind==='animal')return available(s,a,m.animal,t.site)&&(a.stock[m.feed]||0)+(a.cave.stock[m.feed]||0)>=m.amount;
    return m.work.done&&!m.work.dead&&(m.kind!=='agua'||MoinhoTempo.runs(s,m.work));
  }
  function used(s,a,t){
    const m=t.motive;if(!m)return;
    if(m.kind==='animal'){
      const n=s.econ.use(a,m.feed,m.amount);s.acc.input[m.feed]+=n;
      m.animal.motiveFatigue=min(1,(m.animal.motiveFatigue||0)+.18*(t.batch||1));
    }
    if(m.kind==='agua'&&s.cfg.moinhoTempo!==0){m.work.corte=max(0,(m.work.corte??1)-.02*(t.batch||1));m.work.giroA=(m.work.giroA||0)+(t.batch||1)}
    const T=s.tot??={};T['forca_'+m.kind]=(T['forca_'+m.kind]||0)+1;
    T.forcaTempoPoupado=(T.forcaTempoPoupado||0)+t.t*(1/m.factor-1);
  }
  function millUsed(s,t){if(on(s)){const T=s.tot??={};T.forca_agua=(T.forca_agua||0)+1;T.forcaTempoPoupado=(T.forcaTempoPoupado||0)+max(0,(t.tMao||t.recipe.t)-t.t)}}
  function worth(s,a){
    if(!on(s))return 0;
    let n=0;for(const id of a.tech||[]){const r=s.tech.byId.get(id);if(eligible(r)&&r.ins.every((k,i)=>(a.stock[k]||0)+(a.cave.stock[k]||0)>=r.amt[i]))n+=r.t}
    return min(1.5,n*wind(s,a.cave));
  }
  function options(s,a){
    if(!on(s)||!a.adult||a.designs?.has('moinhoVento')||!a.designs)return;
    if(worth(s,a)>.2)Works.conceive(s,a,'moinhoVento','ao perceber o trabalho repetitivo e o vento');
  }
  function minute(s){if(on(s))for(const n of s.world.animals)if(n.motiveFatigue)n.motiveFatigue*=.85}
  return {on,factor,waterTime,offer,valid,used,millUsed,options,minute,worth,summary:s=>({animal:s.tot?.forca_animal||0,vento:s.tot?.forca_vento||0,agua:s.tot?.forca_agua||0,tempo:s.tot?.forcaTempoPoupado||0})};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ForcaMotriz',ordem:100,mod:ForcaMotriz});
