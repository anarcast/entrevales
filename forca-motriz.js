/* MO-2: repetitive work uses the same positive power/time relationship. */
const ForcaMotriz=(()=>{
  'use strict';
  const {min,max,hypot,exp}=Math,FPM=120;
  const KINDS=new Set(['elevarAgua']);
  const LIFT={op:'elevarAgua',ins:[],fixedSite:true};
  const on=s=>s.cfg.forcaMotriz!==0;
  const eligible=r=>['moer','serrar','talhar','pisar','pisarFibra','pisarCouro','fiar','fiarSeda','tecer','torcer','curtir','fundir','soprar','elevarAgua'].includes(r?.op);
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const factor=p=>max(.2,1/(1+max(0,p)));
  const wind=(s,w)=>{const r=s.climate?Climate.regionAt(s,w.x,w.y):null;return max(.12,min(1.4,.55+.35*Math.sin(s.frame/(7*FPM)+w.x/400)+.4*(r?.rain??.3)))};
  const water=(s,w)=>1.222222*(s.cfg.moinhoTempo===0?1:(w.type==='moinho'?MoinhoTempo.power(s,w):.8*MoinhoTempo.flow(s,w)));
  function waterTime(s,w,a){
    let q=0;for(const b of s.agents)if(b!==a&&!b.dead&&(b.task?.mill?.w===w||b.task?.motive?.work===w))q++;
    return factor(water(s,w))*(1+.5*q);
  }
  const feed=(a,r,n)=>['g','y','f','v'].find(k=>!r.ins?.includes(k)&&CavernaUso.available(a,k)>=n);
  const available=(s,a,n,site)=>!n.dead&&!n.wild&&n.tamer===a.id&&Nature.SPECIES[n.species]?.draft&&dist(n,site)<120&&(n.motiveFatigue||0)<.9&&!s.agents.some(b=>b!==a&&!b.dead&&b.task?.motive?.animal===n);
  const allowed=(a,w)=>w.owner===a.id||w.builders?.has(a.id)||w.posse?.kind==='comum'&&w.posse.id===a.group;
  function offer(s,a,ctx,r,out,val,task){
    if(!on(s)||!eligible(r))return;
    const base=task.t,site=task.site,choices=[];
    for(const n of s.world.animals){
      if(!available(s,a,n,site))continue;
      const amount=.12*(task.batch||1),k=feed(a,r,amount);if(!k)continue;
      choices.push({kind:'animal',animal:n,feed:k,amount,power:1.1*(1-(n.motiveFatigue||0)),site});
    }
    for(const w of s.works){
      if(!w.done||w.dead||!allowed(a,w))continue;
      const fixed=r.fire||r.fixedSite, reach=fixed?70:180;
      if(dist(w,site)>=reach)continue;
      const users=s.agents.filter(b=>b!==a&&!b.dead&&(b.task?.motive?.work===w||b.task?.mill?.w===w)).length;
      const load=1+.5*users;
      if(w.type==='moinhoVento')choices.push({kind:'vento',work:w,power:1.2*wind(s,w)/load,site:fixed?site:w});
      // Vapor (#49): potência estável (não depende de vento nem de água), paga em lenha a cada uso.
      if(w.type==='caldeira'&&s.cfg.vapor!==0&&CavernaUso.available(a,'w')>=.25*(task.batch||1))choices.push({kind:'vapor',work:w,feed:'w',amount:.25*(task.batch||1),power:1.6/load,site:fixed?site:w});
      if(w.type==='moinho'&&r.op!=='moer'&&MoinhoTempo.runs(s,w))choices.push({kind:'agua',work:w,power:water(s,w)/load,site:fixed?site:w});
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
    if(m.kind==='animal')return available(s,a,m.animal,t.site)&&CavernaUso.available(a,m.feed)>=m.amount;
    if(m.kind==='vapor'&&(s.cfg.vapor===0||CavernaUso.available(a,'w')<m.amount))return false;
    return m.work.done&&!m.work.dead&&allowed(a,m.work)&&(m.kind!=='agua'||MoinhoTempo.runs(s,m.work));
  }
  function used(s,a,t){
    const m=t.motive;if(!m)return;
    if(m.kind==='animal'){
      const n=s.econ.use(a,m.feed,m.amount);s.acc.input[m.feed]+=n;
      m.animal.motiveFatigue=min(1,(m.animal.motiveFatigue||0)+.18*(t.batch||1));
    }
    if(m.kind==='vapor'){const n=s.econ.use(a,'w',m.amount);s.acc.input.w+=n}
    if(m.kind==='agua'&&s.cfg.moinhoTempo!==0){m.work.corte=max(0,(m.work.corte??1)-.02*(t.batch||1));m.work.giroA=(m.work.giroA||0)+(t.batch||1)}
    const T=s.tot??={};T['forca_'+m.kind]=(T['forca_'+m.kind]||0)+1;
    T.forcaTempoPoupado=(T.forcaTempoPoupado||0)+t.t*(1/m.factor-1);
  }
  function millUsed(s,t){if(on(s)){const T=s.tot??={};T.forca_agua=(T.forca_agua||0)+1;T.forcaTempoPoupado=(T.forcaTempoPoupado||0)+max(0,(t.tMao||t.recipe.t)-t.t)}}
  function worth(s,a){
    if(!on(s))return 0;
    let n=0;for(const id of a.tech||[]){const r=s.tech.byId.get(id);if(eligible(r)&&r.ins.every((k,i)=>CavernaUso.available(a,k)>=r.amt[i]))n+=r.t}
    return min(1.5,n*wind(s,a.cave));
  }
  function waterAccess(s,a,w){
    if(w.dead)return false;
    if(w.kind==='well')return w.q>.35&&!(w.excl?.get(a.id)>s.frame)&&
      (s.cfg.waterLandBridge===0||s.cfg.lands===0||typeof Lands==='undefined'||Lands.waterAllowed(s,a,w));
    return w.type==='moinho'&&w.done&&MoinhoTempo.runs(s,w)&&
      allowed(a,w);
  }
  function liftOptions(s,a,ctx){
    if(s.cfg.agua===0||a.pregnant)return;
    const sources=[...(s.wat?.wells||[]),...s.works.filter(w=>w.type==='moinho'&&w.done)];
    if(!sources.length)return;
    const W=s.world,fields=W.cells.filter(c=>c.crop?.planter===a.id&&c.crop.growth<.85&&(c.liftWater||0)<.16);
    if(!fields.length)return;
    for(const c of fields){
      const crop=Agro.CROPS[c.crop.kind||'g'];if(!crop)continue;
      const climate=Climate.at(s,c.x,c.y);if(climate.rain>.52)continue;
      for(const w of sources){
        if(dist(w,c)>100||dist(a,w)>360||!waterAccess(s,a,w))continue;
        // Água subterrânea ou rio abaixo do talhão: é preciso elevá-la.
        const head=w.kind==='well'?.07:max(0,W.elev(c.x,c.y)-W.elev(w.x,w.y));
        if(w.kind!=='well'&&head<.015)continue;
        const t=.35+min(.5,head*2)+dist(w,c)/360;
        const water=.34;
        const nextRain=climate.rain+water,scale=crop.hardy?.15:.3;
        const delta=exp(-climate.rain/scale)-exp(-nextRain/scale);
        const expected=(c.crop.base||crop.y)*c.fert*delta*.55;
        const value=ctx.gain(c.crop.kind||'g',expected)-ctx.travel(w)-ctx.work(t);
        const task={kind:'elevarAgua',site:w,field:c,water,t,batch:1};
        ctx.consider(task,value);
        offer(s,a,ctx,LIFT,null,value,task);
      }
    }
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult)return;
    if(a.designs&&!a.designs.has('moinhoVento')&&worth(s,a)>.2)
      Works.conceive(s,a,'moinhoVento','ao perceber o trabalho repetitivo e o vento');
    if(s.cfg.vapor!==0&&a.designs&&a.designs.has('fornalha')&&!a.designs.has('caldeira')&&worth(s,a)>.2)
      Works.conceive(s,a,'caldeira','ao ver o vapor levantar a tampa da panela e o trabalho repetitivo');
    liftOptions(s,a,ctx);
  }
  function finish(s,a,t){
    if(!on(s)||!waterAccess(s,a,t.site)||!valid(s,a,t)||dist(a,t.site)>65||
      !t.field?.crop||t.field.crop.planter!==a.id||t.field.crop.growth>=1||dist(t.site,t.field)>100)return 0;
    const c=t.field,x=min(t.water,max(0,.55-(c.liftWater||0)));
    if(x<=0)return 0;
    c.liftWater=(c.liftWater||0)+x;
    if(t.site.kind==='well'){
      t.site.users.set(a.id,s.frame);
      t.site.q=max(0,t.site.q-.003);
    }
    used(s,a,t);
    const T=s.tot??={};const k='aguaElevada_'+(t.motive?.kind||'mao');
    T[k]=(T[k]||0)+x;
    a.detail='Elevou agua para a plantacao.';
    return x;
  }
  const label=()=>['Elevando agua para a plantacao','work'];
  function minute(s){
    if(!on(s))return;
    for(const n of s.world.animals)if(n.motiveFatigue)n.motiveFatigue*=.85;
    for(const c of s.world.cells)if(c.liftWater)c.liftWater=c.liftWater<.015?0:c.liftWater*.7;
  }
  return {on,factor,waterTime,offer,valid,used,millUsed,options,minute,worth,KINDS,finish,label,summary:s=>({animal:s.tot?.forca_animal||0,vento:s.tot?.forca_vento||0,vapor:s.tot?.forca_vapor||0,agua:s.tot?.forca_agua||0,tempo:s.tot?.forcaTempoPoupado||0})};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ForcaMotriz',ordem:100,mod:ForcaMotriz});
