'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const order=read('build.ps1').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
const files=order.slice(order.indexOf('world.js'),order.indexOf('economy.js')+1);
const src=files.map(f=>read(f)).join('\n').replace('init,join,update,decide','barter,init,join,update,decide');
const marker="const ua=memberUtility(s,a,proto,'a',t.ta,t.tb,b),ub=memberUtility(s,b,proto,'b',t.ta,t.tb,a);";
assert.ok(src.includes(marker));
const audit=marker+`
 if((A?vote(s,A,proto,'a',t.ta,t.tb).ok:ua>0)&&(B?vote(s,B,proto,'b',t.ta,t.tb).ok:ub>0)){
   s.viable=(s.viable||0)+1;
   if(ua<=0||ub<=0)s.veto=(s.veto||0)+1;
 }`;
const {Economy,World,Social,Polity,E}=Function(src.replace(marker,audit)+'\nreturn {Economy,World,Social,Polity,E:typeof Estratos==="undefined"?null:Estratos}')();
function create(over){
 const cfg={...Economy.defaults(),population:30,...over};
 return Economy.create(cfg,World.make(cfg),World.random(cfg.seed+'sim'));
}
const mins=Number(process.argv[2]||15);
function checkMarkets(){
 const s=create({seed:'circulacao'}),[a,b,c,d,e]=s.agents;
 s.agents=[a,b,c,d,e];
 a.x=b.x=c.x=d.x=0;e.x=1000;
 for(const x of s.agents){x.y=0;x.stock.c=3}
 E.movement(s,a,b,'c',1,false);
 E.movement(s,a,c,'c',1,false);
 assert.equal(E.views(s,e).length,0);
 E.tell(s,b,e,.3,false);
 E.tell(s,c,e,.3,false);
 const known=E.views(s,e)[0];
 assert.equal(known.heard,2);
 assert.equal(known.seen,0);
 const m={};
 E.money(s,m);assert.equal(m.money,null);
 E.movement(s,a,b,'c',1,true);
 E.movement(s,b,a,'c',1,false);
 assert.equal(s.acc.indirect||0,0);
 E.movement(s,a,b,'c',1,true);
 E.movement(s,b,c,'c',1,true);
 E.movement(s,c,d,'c',1,false);
 E.money(s,m);
 assert.equal(m.money.k,'c');
 s.frame+=25*120;E.money(s,m);
 assert.equal(m.money,null);assert.equal(E.views(s,e).length,0);
}
function checkIndirect(){
 const s=create({seed:'intermediario'}),[a,b,c,d,e]=s.agents;
 s.agents=[a,b,c,d,e];
 for(const x of s.agents){
  x.x=x===b?800:0;x.y=0;
  for(const k of s.econ.KEYS)x.stock[k]=x.cave.stock[k]=0;
 }
 a.stock.w=4;b.stock.c=4;c.stock.f=4;
 s.econ.values=x=>x===a?{w:.2,c:.01,f:1}:x===b?{w:2,c:.06,f:1}:{w:0,c:2,f:.15};
 assert.equal(Social.barter(s,a,b),false);
 E.movement(s,d,c,'c',1,false);E.movement(s,c,e,'c',1,false);
 b.x=0;
 assert.equal(Social.barter(s,a,b),true);
 assert.equal(s.acc.forResale,1);
 assert.equal(Social.barter(s,a,c),true);
 assert.equal(s.acc.indirect,1);
 assert.ok(a.stock.f>0);
}
function checkPower(){
 const s=create({seed:'vinculos',groups:[{share:1,terms:[{action:'respect'},{action:'rent',frac:.2}]}]});
 const [b,a]=s.agents.filter(x=>x.adult);
 const g=s.groups[0];g.members=[a.id,b.id];s.agents=[a,b];s.groups=[g];
 g.gov={fala:{holders:[b.id]}};
 b.cave.x=a.cave.x;b.cave.y=a.cave.y;
 b.strength=3;a.strength=.5;
 b.cave.stock.f=20;b.threat=0;b.danger=0;
 for(const k of s.econ.FOOD)a.stock[k]=a.cave.stock[k]=0;
 const site={kind:'plot',claims:new Map(),uid:'ensaio'};
 s.objects.set(site.uid,site);Social.claim(s,b,site,2);
 s.rng=()=>0;
 const step=()=>{s.frame+=120;const m={};E.minute(s,m);return m};
 step();assert.equal(a.service.kind,'servidão');
 const paid=()=>a.stock.f+a.cave.stock.f+b.stock.f+b.cave.stock.f;
 const before=paid();s.rng=()=>.99;step();
 assert.ok(a.service.paid>0&&Math.abs(paid()-before)<1e-8);
 E.receipt(s,a,{to:b,goods:{f:1},flow:'rent',pledges:[{service:a.service}]},1);
 E.inherit(s,{id:-1,claims:new Set([site.uid])},b);
 assert.equal(b.legacy,1);
 const m=step();assert.equal(m.roles.servo,1);assert.equal(m.roles['senhor feudal'],1);
 assert.equal(m.roles.nobre,1);assert.equal(m.roles['político'],1);
 const successor=s.all.find(x=>x.adult&&x!==a&&x!==b);
 successor.group=g.id;successor.claims.add(site.uid);
 s.rng=()=>0;E.inherit(s,b,successor);
 assert.equal(a.service.patron,successor.id);
 s.rng=()=>.99;site.claims.clear();step();assert.equal(a.service,null);
 a.freeUntil=0;s.rng=()=>0;
 E.capture(s,b,a,0);assert.equal(a.service,null);
 E.capture(s,b,a,1);assert.equal(a.service.kind,'cativeiro');
 s.rng=()=>.99;assert.equal(step().roles['pessoa escravizada'],1);
 s.rng=()=>0;step();assert.equal(a.service,null);
}
function checkRules(){
 const term={action:'give',frac:.1,resource:'food'};
 const s=create({seed:'condicional',terms:[term,term],groups:[{share:1,terms:[{...term,frac:.3,when:'safe'}]}]});
 const a=s.agents.find(x=>x.adult),rules=s.rules.filter(r=>r.kind==='give');
 assert.equal(rules.length,2);
 const global=rules.find(r=>r.scope==null),local=rules.find(r=>r.scope!=null);
 for(const k of s.econ.FOOD)a.cave.stock[k]=0;
 a.production.f=1;
 Social.decide(s,a);assert.ok(global.game&&!local.game);
 global.game=null;a.cave.stock.f=4;
 Social.decide(s,a);assert.ok(local.game&&!global.game);
 Social.tally(s,a,false,local);
 assert.ok(local.opinion>0&&local.opinion<.65);
}
checkMarkets();checkIndirect();checkPower();checkRules();
if(!mins){console.log('Casos controlados passaram');process.exit(0)}
const scenarios={livre:[],partilha:[{action:'give',resource:'food',frac:.22},{action:'peace'}],dominio:[{action:'respect'},{action:'tribute',frac:.22},{action:'rent',frac:.2}]};
const natural=process.argv.includes('--natural'),seeds=process.argv.slice(3).filter(x=>x!=='--natural');
for(const seed of seeds.length?seeds:['x','h2','a1']){
 for(const [mode,terms] of Object.entries(natural?{natural:[]}:scenarios)){
  const s=create(natural?{seed,population:48}:{seed,groups:[{name:'Vale',share:1,culture:[.5,.5,.5,.5,.5,.5],terms}]});
  let err=0,gift=0,rent=0,tribute=0,swaps=0,coin=0,indirect=0,news=0,forResale=0;
  const roles={};
  for(let i=0;i<mins;i++){
   Economy.step(s);
   const m=s.stats;
   err=Math.max(err,Math.abs(m.error));
   gift+=m.flows.gift;rent+=m.flows.rent;tribute+=m.flows.tribute;swaps+=m.swaps;
   coin+=Number(!!m.money);indirect+=m.indirect||0;news+=m.tradeNews||0;
   forResale+=m.forResale||0;
   assert.ok(Object.values(m.flows).every(Number.isFinite));
   for(const [role,n] of Object.entries(m.roles||{}))roles[role]=(roles[role]||0)+n;
   assert.ok(err<1e-9);
  }
  console.log(JSON.stringify({seed,mode,pop:s.agents.length,gift:+gift.toFixed(2),rent:+rent.toFixed(2),tribute:+tribute.toFixed(2),swaps,coin,forResale,indirect,news,agenda:[s.veto||0,s.viable||0],roles,err}));
 }
}
