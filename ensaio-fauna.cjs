'use strict';
// Diagnóstico somente leitura: acompanha fauna selvagem por espécie e mortes ecológicas.
const fs = require('node:fs');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const read = f => fs.readFileSync(f, 'utf8');
if (isMainThread) {
  const order = read('build.ps1').match(/^\$order = (.*)$/m)[1].match(/[\w-]+\.js/g);
  const src = order.slice(order.indexOf('world.js'), order.indexOf('economy.js') + 1).map(read).join('\n;\n');
  const editor = read('editor.js');
  const body = editor.split('activePreset=t.value;')[1].split('fundSettings.length=0')[0];
  const preset = Function('defaults','cfg','t',body+';return cfg');
  const names = [...editor.match(/<select id="epreset">([\s\S]+?)<\/select>/)[1].matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
  const defaults = Function(src+';return Economy.defaults')();
  const cases = ['free','scarce','war'].filter(x=>names.includes(x)).map(label=>({label,cfg:preset(defaults,{seed:'fauna'}, {value:label})}));
  const jobs=[];
  for(const c of cases) for(const seed of ['a1','h1','a2','h2']) jobs.push({label:c.label,cfg:{...c.cfg,seed},minutes:120});
  const out=`ensaio-fauna-${Date.now()}.jsonl`;
  console.log(`Saída=${out}; cenários=${cases.length}; partidas=${jobs.length}; minutos=120`);
  const worker=new Worker(__filename,{workerData:src}); let i=0;
  worker.on('message',r=>{fs.appendFileSync(out,JSON.stringify(r)+'\n');console.log(`${r.label}/${r.seed} pop=${r.pop} erro=${r.errorMax.toExponential(2)} espécies=${Object.entries(r.species).map(([k,v])=>`${k}:${v.start}>${v.end}(min${v.min})`).join(' ')}`);if(++i<jobs.length)worker.postMessage(jobs[i]);else worker.terminate()});
  worker.on('error',e=>{console.error(e.stack);process.exitCode=1}); worker.postMessage(jobs[0]);
} else {
  require('./lab.cjs');
  const {Economy,World}=Function(workerData+';return {Economy,World}')();
  parentPort.on('message',job=>{
    try {
      const lab=require('./lab.cjs')(job.cfg),s=lab.s,W=s.world;
      const counts=()=>{const o={};for(const n of W.animals)if(n.wild&&!n.night&&!n.dead)o[n.species]=(o[n.species]||0)+1;return o};
      const start=counts(), species={};for(const [k,v] of Object.entries(start))species[k]={start:v,min:v,end:v,below2:0};
      let births=0,starved=0,old=0,errorMax=0,hunts=0,kills=0;
      for(let minute=0;minute<job.minutes;minute++){
        lab.rodar(1);const now=counts(),st=s.stats||{};births+=st.animalBirths||0;starved+=st.animalStarved||0;old+=st.animalOld||0;errorMax=Math.max(errorMax,Math.abs(st.error||0));hunts+=st.hunts||0;kills+=st.kills||0;
        for(const k of new Set([...Object.keys(species),...Object.keys(now)])){const x=species[k]??(species[k]={start:0,min:0,end:0,below2:0});x.end=now[k]||0;x.min=Math.min(x.min,x.end);if(x.end<2)x.below2++}
      }
      parentPort.postMessage({label:job.label,seed:job.cfg.seed,minutes:job.minutes,pop:s.agents.length,species,births,starved,old,hunts,kills,errorMax});
    }catch(e){parentPort.postMessage({label:job.label,seed:job.cfg.seed,error:e.stack,species:{}})}
  });
}
