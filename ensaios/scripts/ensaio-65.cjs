// Baterias do pedido 65. Um motor isolado por cenário, todas as fontes lidas no início.
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
if(isMainThread){
  const order=read('build.ps1').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
  const src=order.slice(order.indexOf('world.js'),order.indexOf('economy.js')+1).map(f=>read(f).replace(/\r/g,'')).join(';\n');
  const jobs=[];
  for(const seed of (process.env.SEEDS||'a1,h1,a2,h2').split(',')){
    for(const flag of (process.argv.length>2?process.argv.slice(2):['base','dificil','pontes','thresholds','tcost','leverage','tax','imitation','baixo','alto','curta','longa'])){
      jobs.push({flag,seed});
    }
  }
  const file='bateria65-'+Date.now()+'.jsonl';
  console.log(file);
  const workers=Math.min(Number(process.env.WORKERS)||4,jobs.length);
  for(let i=0;i<workers;i++){
    const w=new Worker(__filename,{workerData:src});
    w.on('message',row=>{
      fs.appendFileSync(file,JSON.stringify(row)+'\n');
      console.log(row.seed,row.flag,row.pop,row.err,row.failure||'');
      w.postMessage(jobs.shift());
    });
    w.postMessage(jobs.shift());
  }
}else{
  const src=workerData
    .replace("if(ore&&fu&&s.rng()", "obs.tinker++;if(ore)obs.withOre++;if(ore&&fu)obs.pairs++;if(ore&&fu&&s.rng()")
    .replace("if(cl&&fb&&s.rng()", "if(cl&&fb)obs.dress++;if(cl&&fb&&s.rng()")
    .replace("if(h&&tan&&s.rng()", "if(h&&tan)obs.tan++;if(h&&tan&&s.rng()")
    .replace('function die(s,a,cause,killer=null){',"$& if(!a.dead&&Life.isNight(s)&&(cause==='lobo'||cause.startsWith('fera:')))obs.night++;if(!a.dead&&cause.startsWith('doença:')&&a.rawOrigin?.[cause.slice(7)])obs.raw++;")
    .replace('a.illSince[k]=s.frame;',"$& (a.rawOrigin??={})[k]=!!s.rawMeal;")
    .replace('let hit=false;\n    if(raw.dis)',"let hit=false; s.rawMeal=true;\n    if(raw.dis)")
    .replace("if(k==='r')hit=expose(s,a,'veneno',.06*x)||hit;","$& s.rawMeal=false;")
    .replace('function proposeGroup(s,a,b){','$& obs.groupTries++;')
    .replace('if(cost>0&&a.energy<25+cost)return false;', 'obs.coalition++;if(cost>0&&a.energy<25+cost){obs.blocked++;return false}')
    .replace('const breached=e.regime&&forbids(s,e,a,got);', '$& if(e.regime){const z=obs.use[e.regime]??=[0,0,0,0];const i=breached?2:0;z[i]++;z[i+1]+=got}')
    .replace('return {KINDS,REGIMES','return {health,KINDS,REGIMES');
  parentPort.on('message',job=>{
    if(!job)return parentPort.close();
    const {seed,flag}=job;
    const obs={seed,flag,night:0,raw:0,groupTries:0,coalition:0,blocked:0,use:{},err:0,pacts:0,groups:0,ore:{},ops:{},max:{},bad:[]};
    Object.assign(obs,{tinker:0,withOre:0,pairs:0,dress:0,tan:0});
    try{
      const cutoff={controle:'.18',rodizio:'.18',difusao:'.55',ajuste:'.75'}[flag];
      let motor=cutoff?src.replace(/hash\(a.id\*17\+s.tick\)<\.\d+/,'hash(a.id*17+s.tick)<'+cutoff):src;
      if(flag==='rodizio'||flag==='difusao')motor=motor
        .replace('(.22+.5*e.opinion)',"(e.regime==='rodizio'?.47+.85*e.opinion:.22+.5*e.opinion)")
        .replace('steward(s,e),obj,info)','steward(s,e),obj,{...info,commonsRegime:e.regime})')
        .replace('fine=min(.35*severity',"fine=min((info?.commonsRegime==='rodizio'?.5:.35)*severity");
      const {World,Economy,Regras}=Function('obs',motor+'\nreturn {World,Economy,Regras}')(obs);
      const long=['base','dificil','pontes'].includes(flag);
      const cfg={...Economy.defaults(),seed,...(flag==='dificil'?{scarcityF:.7,scarcityW:.5,pressure:.4,altruism:.4,war:2}:flag==='pontes'?{bridges:2}:['thresholds','tcost','leverage','tax','imitation'].includes(flag)?{[flag]:0}:{})};
      const s=Economy.create(cfg,World.make(cfg),World.random(seed+'sim'));
      Object.assign(s.reg.general,({baixo:{thresh:.12},alto:{thresh:.32},curta:{window:12},longa:{window:34}})[flag]);
      const rules=new Set(),log=new Set();
      const push=s.pacts.push;
      s.pacts.push=function(...ps){for(const p of ps)if(!p.misunderstood){obs.pacts++;if(p.ga!=null||p.gb!=null)obs.groups++}return push.apply(this,ps)};
      let violations=0;
      for(let i=1;i<=(long?150:45);i++){
        Economy.step(s);
        const m=s.stats;
        obs.pop=s.agents.length;obs.min=i;obs.err=Math.max(obs.err,Math.abs(m.error));violations+=m.violations;
        for(const r of s.rules)if(r.emergent)rules.add(r);
        if(i===45)obs.compare=[rules.size,obs.pacts,obs.groups,violations,obs.groupTries,obs.coalition,obs.blocked,obs.pop,obs.err];
        if(!long)continue;
        for(const k of ['o','fe','ag','au','cm','cv','cn','pe','al','la','cc','bc','bf','bp','bo'])obs.ore[k]=(obs.ore[k]||0)+(m.produced[k]||0);
        for(const k of ['dressed','armored','forges'])obs.max[k]=Math.max(obs.max[k]||0,m[k]||0);
        for(const r of s.tech.log)if(!log.has(r)){log.add(r);obs.ops[r.op]=(obs.ops[r.op]||0)+1}
        if(i===60){
          const seen=new Set();
          function check(x,path){
            if(Number.isNaN(x))obs.bad.push(path);
            if(!x||typeof x!=='object'||seen.has(x))return;
            seen.add(x);
            for(const [k,v] of x instanceof Map?x:Object.entries(x))check(v,path+'.'+k);
          }
          check(s.reg,'reg');
          for(const x of [...s.agents,...s.world.caves,...s.world.funds])for(const bag of [x.stock,x.carry])if(bag)for(const [k,v] of Object.entries(bag))if(Economy.unit(k)&&Math.abs(v-Math.round(v))>1e-8)obs.bad.push([x.uid,k,v]);
        }
      }
      const sites=Regras.commonsSummary(s);
      obs.pressure=sites.length?sites.reduce((t,e)=>t+e.pressao,0)/sites.length:null;
      obs.fines=s.reg.commonsFines||0;
      obs.ofc=s.ofc.stats;obs.funds=s.world.funds.filter(f=>f.built).length;
    }catch(e){obs.failure=e.stack.slice(0,600)}
    parentPort.postMessage(obs);
  });
}
