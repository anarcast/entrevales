'use strict';
// Microtarefa #119: réplica diagnóstica de ovelhas; não altera fontes do simulador.
const fs = require('node:fs');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const read = f => fs.readFileSync(f, 'utf8');
if (isMainThread) {
  const order = read('build.ps1').match(/^\$order = (.*)$/m)[1].match(/[\w-]+\.js/g);
  const src = order.slice(order.indexOf('world.js'), order.indexOf('economy.js') + 1).map(read).join(';\n');
  const jobs = [
    {scenario:'padrao',cfg:{seed:'terra'}},
    {scenario:'terra_escassa_custom_0.7_0.5',cfg:{seed:'terra',scarcityF:.7,scarcityW:.5}}
  ].map(x=>({...x,minutes:120}));
  const out=`MANUS/resultado-ovelhas-119-${Date.now()}.jsonl`;
  console.log(`Saída=${out}; semente=terra; partidas=2; minutos=120 cada; fonte=${jobs[1].scenario} é configuração explícita, não preset do editor.`);
  const worker=new Worker(__filename,{workerData:src});let i=0;
  worker.on('message',r=>{fs.appendFileSync(out,JSON.stringify(r)+'\n');console.log(JSON.stringify(r));if(++i<jobs.length)worker.postMessage(jobs[i]);else worker.terminate()});
  worker.on('error',e=>{console.error(e.stack);process.exitCode=1});worker.postMessage(jobs[0]);
} else {
  const createLab=require('./lab.cjs');
  const {Economy,World}=Function(workerData+';return {Economy,World}')();
  const srcLines=workerData.split(/\r?\n/);
  const lineOf=part=>srcLines.findIndex(line=>line.includes(part))+1;
  const causeLines={fome:lineOf('if (n.food <= 0)'),velhice:lineOf('if (n.age > LIFE[n.species]'),caca:lineOf('n.dead=true;m.kills++'),abate:lineOf('n.dead=true;got=min(free()')};
  parentPort.on('message',job=>{
    try {
      const lab=createLab(job.cfg),s=lab.s,W=s.world,counts=()=>W.animals.filter(n=>n.species==='ovelha'&&n.wild&&!n.dead&&!n.night).length;
      const initial=counts(), deaths={predacao:0,caca:0,abate:0,fome:0,velhice:0,desconhecida:0},causeSamples={},unknownLines={};let births=0,arrivals=0,errorMax=0;
      function observe(n){
        if(n.species!=='ovelha'||!n.wild||n.night||Object.getOwnPropertyDescriptor(n,'dead')?.get)return;
        let dead=!!n.dead;
        Object.defineProperty(n,'dead',{enumerable:true,configurable:true,get(){return dead},set(v){
          const next=!!v;if(next&&!dead){const stack=new Error().stack||'';
            if(/\bbite\b/.test(stack))deaths.predacao++;
            else {
              const match=stack.match(/<anonymous>:(\d+):\d+/),sourceLine=match?Number(match[1]):0;
              const mappedLine=sourceLine-2;
              const cause=Object.keys(causeLines).find(k=>causeLines[k]===mappedLine);
              if(cause)deaths[cause]++;else deaths.desconhecida++;
              if(!cause)unknownLines[sourceLine]=(unknownLines[sourceLine]||0)+1;
              if(!causeSamples[cause||'desconhecida'])causeSamples[cause||'desconhecida']={sourceLine,mappedLine,stack:stack.split('\n').slice(0,5)};
            }
          }dead=next;
        }});
      }
      for(const n of W.animals)observe(n);
      const register=s.register;s.register=o=>{register(o);observe(o)};
      const push=W.animals.push;W.animals.push=function(...items){for(const n of items){if(n?.species==='ovelha'&&n.wild&&!n.night){if(n.age===0)births++;else arrivals++}observe(n)}return push.apply(this,items)};
      const tick=[];
      for(let minute=0;minute<job.minutes;minute++){
        lab.rodar(1);const st=s.stats||{};errorMax=Math.max(errorMax,Math.abs(st.error||0));
        const live=counts();tick.push(live);
      }
      const final=counts();
      parentPort.postMessage({scenario:job.scenario,seed:job.cfg.seed,minutes:job.minutes,presetEditor:'nenhum; cenário base via defaults; escassez reproduzida com scarcityF=0.7 e scarcityW=0.5',initial,final,births,arrivals,deaths,causeLines,causeSamples,unknownLines,below2Minutes:tick.filter(n=>n<2).length,errorMax});
    }catch(e){parentPort.postMessage({scenario:job.scenario,seed:job.cfg.seed,error:e.stack})}
  });
}
