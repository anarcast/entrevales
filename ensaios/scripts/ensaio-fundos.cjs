'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
function run({src,hash,seed,contribution,minutes,voluntary=true}){
 const r={seed,contribution,minutes,hash,voluntary,counts:{},flow:{},pacts:{},err:0};
 if(!voluntary){
   const hook='function offerFood(s,a,f,plan,parcels,add){';
   assert.ok(src.includes(hook));
   src=src.replace(hook,hook+'return;');
 }
 const count=(k,n=1)=>r.counts[k]=(r.counts[k]||0)+n;
 const flow=(k,n)=>r.flow[k]=(r.flow[k]||0)+n;
 function inject(key,extra){
   assert.equal(src.split(key).length,2,key);
   src=src.replace(key,key+extra.replaceAll("count(","countLab(").replaceAll("flow(","flowLab("));
 }
 inject('function startPact(s,p,a,b){',`
   count('signed:'+p.kind);
   if([...p.ta,...p.tb].some(c=>c.verb==='deposit'))count('signedDeposit');`);
 inject('const pick=options[0];',`
   count('winner:'+pick.d.kind);
   for(const offer of options)if(offer.d.kind==='fund'||offer.d.kind==='commons'){
     count('rank:'+offer.d.kind+':'+pick.d.kind);
   }`);
 inject('const rot=(b,keep=1)=>{',"const communal=W.funds.some(f=>f.stock===b);");
 inject('b[k]-=x;m.spoiledBag[k]+=x'," ;if(communal)flow('rot',x)");
 inject('b[k]-=1;m.spoiledBag[k]+=1'," ;if(communal)flow('rot',1)");
 inject('function record(s,a,key,frac=0){',"if(key.startsWith('deposit:'))count('record');");
 inject('function register(s,kind,frac=0,emergent=false,extra={}){',"if(kind==='deposit')count(emergent?'emergent':'initial');");
 inject('const plan=Social.decide(s,a);',`
   if(a.fund!=null&&s.world.funds[a.fund]?.built&&s.econ.quantity(a.production)>0){
     count('producer');flow('output',s.econ.quantity(a.production));flow('foodOutput',s.econ.foodOf(a.production));
   }`);
 inject('for(const p of plan.parcels){',`
   if(p.to.kind==='fund'){
     count('plan');flow('plan',Object.values(p.goods).reduce((v,x)=>v+x,0));
     for(const pl of p.pledges)count('source:'+(pl.voluntary?'voluntary':pl.rule?.kind||pl.pact?.kind||'other'));
   }`);
 inject('if(isFund){m.deposits+=x;', "flow('in',x);if(FOOD.includes(r))flow('foodIn',x);");
 inject('Social.delivered(s,a,p,n);',"if(isFund&&n>0)count('delivery');");
 inject('const ok=n>=total*.98-EPS;',`
   if(n>0){
     const actual=Object.values(p.goods).reduce((v,x)=>v+x,0);
     const prefix=isFund?'fund:':'individual:';
     count(prefix+'delivered');
     if(!Number.isFinite(total))count(prefix+'invalid');
     if(ok)count(prefix+'accepted');
     if(!ok&&n>=actual*.98-EPS)count(prefix+'falseFailure');
   }`);
 inject('if(got>0)Social.take(s,a,obj,t.r,got);',"flow('withdraw',got);");
 inject("if(obj.kind==='fund'&&loot>0)Social.take(s,a,obj,t.r,loot);","if(obj.kind==='fund')flow('raid',loot);");
 inject('m.flows.common+=given;', "flow('share',given);");
 inject('f.stock[r]-=n;s.acc.input[r]+=n'," ;flow('upgrade',n)");
 
 const {Economy,World}=Function('countLab','flowLab',src+'\nreturn {Economy,World}')(count,flow);
 const cfg={...Economy.defaults(),seed,contribution};
 const s=Economy.create(cfg,World.make(cfg),World.random(seed+'sim'));
 const funds=s.world.funds;
 s.probePact=(k,ok)=>{
   const d=r.pacts[k]??={evaluated:0,viable:0};d.evaluated++;if(ok)d.viable++;
 };
 let balance=0,peak=0,depositTotal=0;
 // Detect every change, even an arrival and withdrawal in the same frame.
 for(const f of funds){
   f.stock=new Proxy(f.stock,{set(t,k,v){
     const d=v-t[k];
     if(d&&typeof v==='number'){
       balance+=d;peak=Math.max(peak,balance);
       flow(d>0?'allIn':'allOut',Math.abs(d));
     }
     t[k]=v;return true;
   }});
 }
 for(let i=0;i<minutes;i++){
   for(let frame=0;frame<120;frame++){
     Economy.advance(s);
     if(funds.some(f=>f.built))count('builtFrames');
     if(balance>1e-8)count('stockFrames');
   }
   if(funds.some(f=>f.built))count('builtMinutes');
   if(balance>1e-8)count('stockMinutes');
   depositTotal+=s.stats.deposits;
   flow('voluntary',s.stats.voluntaryDeposits||0);
   if(s.rules.some(x=>x.emergent&&x.kind==='deposit'))count('depositRuleMinutes');
   r.err=Math.max(r.err,Math.abs(s.stats.error));
 }
 r.peak=peak;r.end=funds.reduce((x,f)=>x+s.econ.quantity(f.stock),0);
 r.built=funds.filter(f=>f.built).length;
 assert.ok(Math.abs(balance-r.end)<1e-7);
 assert.ok(Math.abs(depositTotal-(r.flow.in||0))<1e-7);
 assert.ok(Math.abs(depositTotal-(r.flow.allIn||0))<1e-7);
 for(const k of ['fund','individual']){
   assert.ok(!r.counts[k+':invalid']&&!r.counts[k+':falseFailure']);
 }
 const out=['rot','upgrade','withdraw','raid','share'].reduce((n,k)=>n+(r.flow[k]||0),0);
 assert.ok(Math.abs((r.flow.allOut||0)-out)<1e-7,'Saída sem identificação: '+((r.flow.allOut||0)-out));
 assert.ok(r.err<1e-8,'erro '+r.err);
 return r;
}
if(!isMainThread)parentPort.postMessage(run(workerData));
else{
 const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
 const order=read('build.ps1').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
 const src=order.slice(order.indexOf('world.js'),order.indexOf('economy.js')+1).map(read).join(';\n').replace(/\r\n/g,'\n');
 const hash=require('node:crypto').createHash('sha256').update(src).digest('hex');
 const output=process.argv[2]||'fundos-novos.jsonl',minutes=Number(process.argv[3]||60);
 const paired=process.argv.includes('--pareado');
 const scenarios=[{contribution:0,voluntary:true},
   paired?{contribution:0,voluntary:false}:{contribution:.1,voluntary:true}];
 const jobs=scenarios.flatMap(scenario=>
   ['observacao-13','observacao-14','observacao-15'].map(seed=>({seed,...scenario})));
 const fd=fs.openSync(output,fs.existsSync(output)&&fs.statSync(output).size===0?'a':'wx');
 function next(){
   const job=jobs.shift();if(!job)return;
   const w=new Worker(__filename,{workerData:{src,hash,minutes,...job}});
   w.once('message',r=>{
     fs.writeSync(fd,JSON.stringify(r)+'\n');
     console.log(r.seed,r.contribution,r.voluntary,r.built,r.counts.plan||0,r.flow.in||0,r.end,r.err);next();
   });
 }
 for(let i=0;i<3;i++)next();
}
