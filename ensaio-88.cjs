const fs = require('node:fs');
const {Worker, isMainThread, parentPort, workerData} = require('node:worker_threads');
const read = file => fs.readFileSync(file, 'utf8');
const add = (counts, key, n=1) => counts[key]=(counts[key]||0)+n;
if(isMainThread){
  const order=read('build.ps1').match(/^\$order = (.*)$/m)[1].match(/[\w-]+\.js/g);
  const src=order.slice(order.indexOf('world.js'),order.indexOf('economy.js')+1).map(read).join('\n;\n');
  const editor=read('editor.js');
  const presetBody=editor.split('activePreset=t.value;')[1].split('fundSettings.length=0')[0];
  const preset=Function('defaults','cfg','t',presetBody+';return cfg');
  const names=[...editor.match(/<select id="epreset">(.+?)<\/select>/)[1].matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
  const defaults=Function(src+';return Economy.defaults')();
  const configs=names.map(name=>{
    const cfg=preset(defaults,{seed:'audit'},{value:name});
    cfg.fundRules=Array.from({length:cfg.funds},()=>({cap:1,min:0}));
    for(const key of ['groups','profiles']){
      const sum=cfg[key].reduce((v,r)=>v+r.share,0);
      if(sum>1.000001)console.log('SHARE',name,key,sum);
    }
    return {name,cfg};
  });
  const file='resultados-88-'+Date.now()+'.jsonl',jobs=[];
  for(const seed of ['a1','h1','a2','h2'])for(const {name,cfg} of configs)for(const imprint of [1,0])jobs.push({name,cfg:{...cfg,seed,imprint}});
  console.log(file,jobs.length);
  for(let i=0;i<4;i++){
    const w=new Worker(__filename,{workerData:src});
    w.on('message',r=>{fs.appendFileSync(file,JSON.stringify(r)+'\n');console.log(r.name,r.seed,r.imprint,r.pop,r.error||'');w.postMessage(jobs.shift())});
    w.postMessage(jobs.shift());
  }
}else parentPort.on('message',job=>{
  if(!job)return parentPort.close();
  const {name,cfg}=job,r={name,seed:cfg.seed,imprint:cfg.imprint,errorMax:0,food:0,lowEnergy:0,personMinutes:0,violations:0,fish:0,options:{},finished:{},pacts:{},rules:{},conditions:{},events:{}};
  try{
    const src=workerData.replace("if(t.r==='p')a.fished=1;","if(t.r==='p'){a.fished=1;obs.fish+=n;}")
      .replace('function finishMain(s,a,t){','function finishMain(s,a,t){bump(obs.finished,t.kind);')
      .replace("return !r.cond||typeof Cond==='undefined'||!s0||Cond.test(s0,a,r.cond);","const ok=!r.cond||typeof Cond==='undefined'||!s0||Cond.test(s0,a,r.cond);if(r.initial&&r.cond)bump(obs.conditions,[r.scope,r.kind,JSON.stringify(r.cond),ok].join('|'));return ok;");
    const {Economy,World}=Function('obs','bump',src+';return {Economy,World}')(r,add);
    const s=Economy.create(cfg,World.make(cfg),World.random(cfg.seed+'sim')),seen=new Set(),push=s.pacts.push;
    s.probe=(a,k)=>add(r.options,k);
    s.pacts.push=function(...ps){for(const p of ps)if(!p.misunderstood)add(r.pacts,p.kind);return push.apply(this,ps)};
    for(let m=0;m<90;m++){
      Economy.step(s);
      const st=s.stats;
      r.food+=st.foodProduced;r.violations+=st.violations;r.personMinutes+=s.agents.length;r.lowEnergy+=s.agents.filter(a=>a.energy<25).length;
      r.errorMax=Math.max(r.errorMax,Math.abs(st.error));
      for(const k of ['hunts','kills','tamed','inventions','devicesBuilt','planted','harvested'])add(r.events,k,st[k]||0);
      for(const rule of s.rules)if(rule.emergent&&!seen.has(rule)){seen.add(rule);add(r.rules,rule.kind)}
    }
    r.pop=s.agents.length;r.deaths=s.all.filter(a=>a.dead).length;
  }catch(e){r.error=e.stack}
  parentPort.postMessage(r);
});
