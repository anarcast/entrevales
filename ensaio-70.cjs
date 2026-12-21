// Mesmo motor nas quatro combinações. Cada rodada tem um ambiente JS independente.
const fs=require('node:fs');
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
if(isMainThread){
  const read=f=>fs.readFileSync(f,'utf8');
  const order=read('build.ps1').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
  const src=order.slice(order.indexOf('world.js'),order.indexOf('economy.js')+1).map(read).join(';\n');
  const file='bateria70-'+Date.now()+'.jsonl',jobs=[];
  console.log(file,require('node:crypto').createHash('sha256').update(src).digest('hex'));
  const boost=process.argv.includes('--boost'),cycle=process.argv.includes('--cycle');
  for(const mode of (cycle?['C1','C0']:boost?['B4','B0','B1','BX','BN']:['11','00','10','01']))for(const seed of ['a1','h1','a2','h2']){
    if(process.argv.length===(boost||cycle?3:2)||process.argv.slice(2).includes(seed+'-'+mode))jobs.push({mode,seed});
  }
  const count=Math.min(jobs.length,Number(process.env.WORKERS||3));
  for(let i=0;i<count;i++){
    const w=new Worker(__filename,{workerData:src});
    w.on('message',row=>{
      fs.appendFileSync(file,JSON.stringify(row)+'\n');
      console.log(row.seed,row.mode,row.signed,row.composed,row.uses,row.maxVotes,row.rules,row.error||'');
      w.postMessage(jobs.shift());
    });
    w.postMessage(jobs.shift());
  }
}else{
  parentPort.on('message',job=>{
    if(!job)return parentPort.close();
    const {seed,mode}=job,obs={seed,mode,signed:0,composed:0,maxVotes:0,err:0};
    try{
      const boost=mode.startsWith('B'),cycle=mode.startsWith('C');
      let motor=workerData;
      if(boost)motor=motor.replace('if(condActive(s,a,c,it.ctx))d-=(it.stake',`if(condActive(s,a,c,it.ctx)){
        if(it.ctx?.rule?.kind==='composed'){
          obs.penalties[o.kind]=(obs.penalties[o.kind]||0)+1;
          if(obs.mode==='BN')continue;
        }
        d-=(it.stake`).replace('*(1.1-.5*a.social.betray)}','*(1.1-.5*a.social.betray)}}');
      if(cycle){
        Object.assign(obs,{auto:0,empty:0,bad:0,repeatBad:0,miss:0});
        const start='r.rounds++;p.until=time(s)+r.term*(1+.25*min(4,r.rounds));';
        if(!motor.includes(start))throw Error('Rever sonda de renovação');
        motor=motor.replace(start,`{
          obs.auto++;
          if(!r.a.due&&!r.b.due)obs.empty++;
          if(p.misses>0)obs.miss++;
          const aV=s.econ.values(A),bV=s.econ.values(B);
          if(pactUtility(s,A,B,p.ta,p.tb,aV,bV)<=0||pactUtility(s,B,A,p.tb,p.ta,bV,aV)<=0){
            obs.bad++;if(r.rounds>0)obs.repeatBad++;
          }
        }`+start);
      }
      const {Economy,World}=Function('obs',motor+'\nreturn {Economy,World}')(obs);
      const cfg={...Economy.defaults(),seed,...(cycle?{trials:+mode[1],frameworks:+mode[1],thrive:+mode[1]}:boost?{compose:1,explore:1,composeBoost:mode==='B0'?0:mode==='B1'?1:4,...(mode==='BX'?{thresholds:0}:{})}:{compose:+mode[0],explore:+mode[1]})};
      Object.assign(obs,{penalties:{},food:0,fruit:0,grain:0,personMinutes:0,violations:0,byKind:{}});
      const s=Economy.create(cfg,World.make(cfg),World.random(seed+'sim'));
      const rules=new Set(),sigs=new Set(),types=new Set(),push=s.pacts.push;
      s.pacts.push=function(...ps){
        for(const p of ps)if(!p.misunderstood){
          obs.signed++;
          const cs=[...p.ta,...p.tb].filter(c=>c.sig);
          if(cs.length){obs.composed++;types.add(p.kind);obs.byKind[p.kind]=(obs.byKind[p.kind]||0)+1;for(const c of cs)sigs.add(c.sig)}
        }
        return push.apply(this,ps);
      };
      const allRules=new Set();
      for(let i=0;i<(cycle?90:mode==='BX'?45:boost?75:150);i++){
        Economy.step(s);obs.err=Math.max(obs.err,Math.abs(s.stats.error));
        obs.food+=s.stats.foodProduced;obs.fruit+=s.stats.produced.f;obs.grain+=s.stats.produced.g;
        obs.personMinutes+=s.agents.length;obs.violations+=s.stats.violations;
        for(const r of s.rules)if(r.emergent)allRules.add(r);
        if(i===44)obs.norm45=allRules.size;
        for(const r of s.rules)if(r.emergent&&r.kind==='composed')rules.add(r);
        for(const [k,c] of Object.entries(s.conventions))if(k.startsWith('composed:'))obs.maxVotes=Math.max(obs.maxVotes,Object.keys(c.votes).length);
      }
      const R=s.reg,V=R.div,F=R.funnel;
      if(cycle)Object.assign(obs,{spawned:R.spawned||0,depth:R.depthMax||0,deaths:s.all.filter(a=>a.dead).length,trials:R.trials||0,veterans:R.veterans||0});
      const sum=m=>[...m.values()].reduce((a,b)=>a+b,0),n=sum(V.sigs);
      const entropy=V.sigs.size<2?0:-[...V.sigs.values()].reduce((a,x)=>a+x/n*Math.log(x/n),0)/Math.log(V.sigs.size);
      Object.assign(obs,{rules:rules.size,labels:[...rules].map(r=>r.label),types:[...types],sigs:sigs.size,made:R.composedMade||0,uses:R.composedUse||0,
        conventions:Object.keys(s.conventions).filter(k=>k.startsWith('composed:')).length,
        kinds:V.kinds.size,distinct:V.sigs.size,entropy,pop:s.agents.length,
        offered:Object.fromEntries(F.offered),viable:Object.fromEntries(F.viable)});
    }catch(e){obs.error=e.stack.slice(0,600)}
    parentPort.postMessage(obs);
  });
}
