'use strict';
// Observadores só incrementam contadores externos. Nenhum sorteio ou comando de jogo.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const actions='feast attend repay compensate redistribute rite install collect repair slaughter settle market pave migrate treat burn extinguish fund tame'.split(' ');
function observe({src,seed,minutes,hash,control=false}){
 const original=src;
 const counts={},first={},seen=new Set(),options={},done={},positive={},rites=[],signed={};
 let minute=0;
 const inc=(m,k)=>m[k]=(m[k]||0)+1;
 const hit=k=>{inc(counts,k);first[k]??=minute};
 function probe(anchor,addition){
   assert.equal(src.split(anchor).length,2,anchor);
   src=src.replace(anchor,addition+anchor);
 }
 probe('if(s.rng()>.35)continue;\n      const ratio=strength(s,A)','hit("warEligible");');
 probe("const v=tally(s,A,'guerra',yes,n,ballots);",'hit("warVotes");');
 probe('P.warsStarted=(P.warsStarted||0)+1;','hit("wars");');
 probe('s.pol.blood.push({','hit("blood");');
 probe("bind(s,a,b,'cativeiro',.65,0);",'hit("captures");');
 probe('const advantage=power(s,b)/max(.1,power(s,a));','hit("capturePool");');
 probe('s.rng()<min(.65,(advantage-1)*.4)','(hit("captureDraw"),true)&&');
 probe('if(dist(a,victim)<85)Estratos.capture','if(dist(a,victim)<85)hit("captureCheck");');
 probe('T.rites++;T.lastN=ps.length;', 'recordRite(ps.length);');
 probe('function startPact(s,p,a,b){','');
 src=src.replace('function startPact(s,p,a,b){','function startPact(s,p,a,b){inc(signed,p.kind);');
 const {World,Economy}=Function('hit','recordRite','inc','signed',src+'\nreturn {World,Economy}')(hit,n=>rites.push([minute,n]),inc,signed);
 const cfg={...Economy.defaults(),seed};
 const s=Economy.create(cfg,World.make(cfg),World.random(seed+'sim'));
 let base,ref;
 if(control){
   base=Function(original+'\nreturn {World,Economy}')();
   const c={...base.Economy.defaults(),seed};
   ref=base.Economy.create(c,base.World.make(c),base.World.random(seed+'sim'));
 }
 const snapshot=x=>({
   people:x.agents.map(a=>[a.id,a.x,a.y,a.hp,a.energy,a.group,a.task?.kind,a.stock]),
   totals:x.stats.totals,flows:x.stats.flows,events:x.events.map(e=>[e.frame,e.type,e.text]),
   pacts:x.pacts.map(p=>[p.id,p.kind,p.a,p.b]),wars:x.pol.warsStarted,rites:x.wstats.rites
 });
 assert.equal(s.agents.length,48);
 s.labOption=(a,t)=>{if(actions.includes(t.kind)){inc(options,t.kind);seen.add(t.kind)}};
 s.labAction=(a,t,n)=>{if(actions.includes(t.kind)){inc(done,t.kind);if(n>0){inc(positive,t.kind);first[t.kind]??=minute}}};
 const flow={forced:0,repay:0,compensation:0};
 let err=0,agentMinutes=0;
 for(minute=1;minute<=minutes;minute++){
   agentMinutes+=s.agents.length;
   seen.clear();
   Economy.step(s);
   if(control){
     base.Economy.step(ref);
     assert.deepEqual(snapshot(s),snapshot(ref),'Divergência no minuto '+minute);
   }
   const m=s.stats;
   assert.ok(Number.isFinite(m.error)&&Math.abs(m.error)<1e-8,seed+' minuto '+minute+' erro '+m.error);
   err=Math.max(err,Math.abs(m.error));
   for(const k in flow){assert.ok(Number.isFinite(m.flows[k]));flow[k]+=m.flows[k];if(m.flows[k]>0)hit(k+'Flow')}
   for(const k of seen)hit(k+'Window');
   if(s.feuds.size)hit('feudMin');
   if(s.groups.length>=2)hit('groupsMin');
   if(s.temples.length)hit('templeMin');
   if(s.agents.some(a=>a.debtTo?.size))hit('debtMin');
   if(s.agents.some(a=>a.service?.kind==='cativeiro'))hit('captiveMin');
   if(s.agents.some(a=>a.devKnow?.size))hit('deviceKnowMin');
   if(s.tech.devices.some(d=>!d.dead))hit('deviceMin');
   if(s.world.animals.some(n=>!n.dead&&n.pen&&!n.wild))hit('herdMin');
   if(s.world.caves.some(c=>c.abandoned))hit('abandonedMin');
   const funds=s.world.funds.filter(f=>f.built);
   if(funds.length)hit('fundMin');
   if(funds.some(f=>s.econ.quantity(f.stock)>0))hit('stockMin');
   if(funds.some(f=>s.econ.foodOf(f.stock)>0))hit('anyFoodMin');
   if(s.agents.some(a=>a.service?.kind==='cativeiro'))assert.ok(counts.captures);
   if(funds.some(f=>s.econ.foodOf(f.stock)>=.2))hit('foodFundMin');
   if(funds.some(f=>s.econ.foodOf(f.stock)>=.2&&s.groups.some(g=>g.id===f.group&&g.gov?.partilha?.holders?.length)))hit('authorityMin');
 }
 assert.equal(s.pol.warsStarted||0,counts.wars||0);
 return {seed,minutes,hash,agentMinutes,pop:s.agents.length,err,counts,options,done,positive,first,rites,flow,signed};
}
if(!isMainThread)parentPort.postMessage(observe(workerData));
else{
 const order=read('build.ps1').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
 const files=order.slice(order.indexOf('world.js'),order.indexOf('economy.js')+1);
 const src=files.map(read).join(';\n').replace(/\r\n/g,'\n');
 const hash=crypto.createHash('sha256').update(src).digest('hex');
 if(process.argv[2]==='--controle'){
   const minutes=Number(process.argv[3]||30),seed=process.argv[4]||'observacao-01';
   const r=observe({src,seed,minutes,hash,control:true});
   console.log({controle:'OK',hash,seed,minutes,pop:r.pop,err:r.err});return;
 }
 const [n=12,minutes=60,jobs=3,output='frequencias.jsonl',start=1]=process.argv.slice(2);
 for(const v of [n,minutes,jobs,start])assert.ok(Number.isSafeInteger(+v)&&+v>0);
 const queue=Array.from({length:+n},(_,i)=>'observacao-'+String(i+(+start)).padStart(2,'0'));
 const fd=fs.openSync(output,fs.existsSync(output)&&fs.statSync(output).size===0?'a':'wx');
 function next(){
   const seed=queue.shift();if(!seed)return;
   const w=new Worker(__filename,{workerData:{seed,minutes:+minutes,src,hash}});
   w.once('message',r=>{
     fs.writeSync(fd,JSON.stringify(r)+'\n');
     console.log(seed,r.pop,r.err.toExponential(2),'guerras',r.counts.wars||0,'retribuições',r.positive.repay||0,'ritos',r.rites.length);
     next();
   });
 }
 for(let i=0;i<jobs;i++)next();
}
