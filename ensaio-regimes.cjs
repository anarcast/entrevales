const {Worker,workerData,isMainThread,parentPort}=require('worker_threads'),fs=require('fs');
if(isMainThread){
const src=fs.readFileSync('Entrevales.html','utf8').split('/* ---- world.js ---- */')[1].split('/* ---- analysis.js ---- */')[0];
const tasks=[];for(const seed of ['a1','h1','a2','h2'])for(const commons of [0,1])tasks.push({seed,commons,population:48,mapSize:1.6});
for(const seed of ['a1','h1','a2'])for(const population of [48,32,16])for(const mapSize of [1,1.6,2.2])tasks.push({seed,population,mapSize});
if(!src.includes('s.cfg.commons===0'))throw Error('Recompile o simulador com o controle de comuns.');
const queue=tasks.filter(t=>!process.argv[2]||(process.argv[2]==='comuns')===(t.commons!=null));
for(let i=0;i<Math.min(3,queue.length);i++){const w=new Worker(__filename,{workerData:src});w.on('message',m=>{console.log(JSON.stringify(m));w.postMessage(queue.shift())});w.postMessage(queue.shift())}
}else{
const {World,Economy,Regras}=Function(workerData.replace('return {KINDS,REGIMES','return {health,KINDS,REGIMES')+'\nreturn {World,Economy,Regras}')();
parentPort.on('message',task=>{
if(!task)return parentPort.close();
const c={...Economy.defaults(),...task},s=Economy.create(c,World.make(c),World.random(c.seed+'sim'));
let err=0,v=0,stress=0,n=0,local=0,nl=0,person=0;const labor={};
for(let i=0;i<45;i++){Economy.step(s);person+=s.agents.length;err=Math.max(err,Math.abs(s.stats.error));v+=s.stats.violations;
for(const [k,x] of Object.entries(s.reg.laborBy))labor[k]=(labor[k]||0)+x;
if(task.commons===0&&Regras.commonsSummary(s).length)throw Error('Regime no controle');
if(task.commons!=null&&i>=8){
for(const e of s.reg.commons.values())if([...e.use.values()].some(r=>s.frame/120-r.last<5)){stress+=1-Regras.health(s,e);n++}
for(const e of Regras.commonsSummary(s)){local+=e.pressao;nl++}
}}
parentPort.postMessage([task.seed,c.population,c.mapSize,task.commons,s.agents.length,+err.toPrecision(3),v,+(stress/n).toFixed(5),nl,+(local/nl).toFixed(5),person,labor])
})}
