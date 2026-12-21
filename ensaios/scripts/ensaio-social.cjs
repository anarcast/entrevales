const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const files=read('build.ps1').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
const src=files.slice(files.indexOf('world.js'),files.indexOf('economy.js')+1)
  .map(f=>read(f).replace('init,join,update,decide','aidRecipient,ratify,diffuse,openStage,init,join,update,decide')
    .replace('return {init,minute,options,finish','return {marketMinute,init,minute,options,finish')
    .replace('return {create,advance,step','return {finishAux,create,advance,step')).join('\n');
const {Social,World,Economy,Polity}=Function(src+'\nreturn {Social,World,Economy,Polity}')();
const council={gov:{guerra:{mode:'chefe',holders:[0]},partilha:{mode:'conselho',holders:[1,2,3]}}};
const venue={x:0,y:0,group:0,built:false,stock:{f:.1,g:.7}};
const traders=[0,1,2].map(id=>({id,x:0,y:0,group:0,energy:id?30+id:80,given:0,
  defer:{partilha:new Map()},cul:[0,0,0,.3],stock:{f:0,g:0},cave:{stock:{f:0,g:0}}}));
const state={frame:0,pol:{tradeCells:new Map(),sal:{}},world:{cellOf:()=>0,gc:1,GS:20},
  econ:{FOOD:['f','g'],foodOf:b=>b.f+b.g,GOODS:{f:{rot:1},g:{rot:.2}},use:()=>0},acc:{flows:{common:0}},
  groups:[{id:0,members:[0,1,2]}],all:traders,agents:traders,rng:()=>1};
const tradeAt=(a,b,n=1)=>Polity.traded(state,traders[a],traders[b],'f','g',n);
function marketAt(minute,count){
  state.frame=minute*120;
  Polity.marketMinute(state,{});
  assert.equal(state.pol.markets.length,count);
}
tradeAt(0,1);tradeAt(1,0);tradeAt(1,2,0);marketAt(1,0);
tradeAt(1,2);marketAt(2,1);
for(let t=3;t<=10;t++){tradeAt(1,2);marketAt(t,t<10?1:0)}
assert.equal(Polity.finish(state,traders[0],{kind:'repay',host:traders[1],amt:1}),0);
const distribute=()=>Polity.finish(state,traders[0],{kind:'redistribute',site:venue});
assert.equal(distribute(),0);
venue.built=true;venue.group=1;
assert.equal(distribute(),0);
venue.group=0;
assert.ok(Math.abs(distribute()-.8)<1e-8);
assert.ok(traders[1].defer.partilha.has(0)&&!traders[2].defer.partilha.has(0));
assert.equal(distribute(),0);
assert.ok(!traders[2].defer.partilha.has(0));
const donor={rep:new Map(),lastHelp:new Map([[2,0]])};
const persons=[1,2].map(id=>({id,stock:.3,cave:{stock:0},group:id,energy:50}));
const help={frame:0,econ:{foodOf:n=>n}};
const priority=scope=>Social.aidRecipient(help,donor,persons,{scope}).id;
assert.equal(priority(),2);
assert.equal(priority(1),1);
persons[0].energy=20;
assert.equal(priority(),1);
persons[0].energy=46;
assert.equal(priority(),2);
help.frame=120*30;
assert.equal(priority(),1);
const ballots=new Map([[0,true],[1,true],[2,false],[3,false]]);
const approve=(...verbs)=>Social.ratify({},council,verbs.map(verb=>({verb})),ballots);
assert.ok(approve('peace').ok);
assert.ok(!approve('peace','give').ok);
ballots.set(2,true);
assert.ok(approve('peace','give').ok);
assert.deepEqual(approve('give','deposit').domains,['partilha']);
ballots.clear();
assert.ok(!approve('peace').ok);
function scenario(n,ids,site=false){
  const agents=Array.from({length:n},(_,id)=>({id,group:Math.floor(id/5)}));
  const groups=Array.from({length:n/5},(_,id)=>({id,name:'G'+id,members:agents.filter(a=>a.group===id)}));
  const s={cfg:{evolve:true},agents,all:agents,groups,frame:720,events:[],rules:[],conventions:{}};
  if(site)s.rules.push({site:0,scope:null,kind:'deposit',res:'food'});
  for(const id of ids)Social.record(s,agents[id],'deposit:food',id<5?.1:.5);
  Social.diffuse(s);
  return s.rules.filter(r=>r.convention).map(r=>[r.scope,+r.frac.toFixed(3)]);
}
const results=[scenario(25,[0,1,2,5]),scenario(15,[0,1,2]),scenario(15,[0,1,5,6]),scenario(15,[0,1,5,6],true)];
console.log(results);
assert.deepEqual(results,[[[0,.1]],[[0,.1]],[[null,.3]],[[null,.3]]]);
const p={misses:1},give={verb:'give'};
Social.settleClause(p,'a',give,1,false);
for(const [side,c,id] of [['a',{verb:'report'},1],['b',give,1],['a',give,2]]){
  Social.settleClause(p,side,c,id,true);
  assert.equal(p.misses,2);
}
Social.settleClause(p,'a',give,1,true);
assert.equal(p.misses,1);
const courier={carry:{f:5,w:4},stock:{f:1,w:0}};
Economy.finishAux({},courier,{kind:'deliver',parcel:{to:{dead:true},goods:{f:2},pledges:[{}]}});
assert.deepEqual(courier,{carry:{f:3,w:4},stock:{f:3,w:0}});
const fund={x:0,y:0,built:false,shelter:0},world={funds:[fund]};
const open=stage=>Social.openStage({world},{fund:0,stage});
assert.ok(open(0));
world.funds.push({x:1,y:1,built:true});
assert.ok(!open(0));
fund.built=true;
assert.ok(!open(0)&&open(1));
fund.shelter=1;
assert.ok(!open(1)&&open(2));
const minutes=Number(process.argv[2])||0;
const seeds=['x','h2','a1'];
const cases=process.argv.includes('--padrao')?seeds.map(seed=>({seed})):
 process.argv.includes('--pares')?seeds.flatMap(seed=>[true,false].map(evolve=>({seed,evolve}))):
 [{seed:'x'},{seed:'h2',scarcityF:.75},{seed:'a1',diversity:2}];
if(minutes)for(const over of cases){
 const cfg={...Economy.defaults(),...over},s=Economy.create(cfg,World.make(cfg),World.random(cfg.seed+'sim'));
 let err=0,local=0,general=0,first=null;
 const seen=new Map();
 const collective=new Set(),pairs=new Map(),roles={};
 let marketMinutes=0,bilateral=0,ballots=0;
 const trade=Polity.traded;
 Polity.traded=(state,a,b,...terms)=>{
  const c=state.world.cellOf((a.x+b.x)/2,(a.y+b.y)/2);
  if(!pairs.has(c))pairs.set(c,new Map());
  pairs.get(c).set([a.id,b.id].sort().join('/'),state.frame);
  return trade(state,a,b,...terms);
 };
 for(let i=0;i<minutes;i++){
  Economy.step(s);err=Math.max(err,Math.abs(s.stats.error));
  ballots+=s.stats.votes||0;
  for(const p of s.pacts){
   seen.set(p.id,p.kind);
   if(p.group&&!p.imposed&&!collective.has(p.id)){
    collective.add(p.id);
    for(const v of Object.values(p.votes))for(const domain of v.domains||['fala'])roles[domain]=(roles[domain]||0)+1;
   }
  }
  for(const m of s.pol.markets){
   marketMinutes++;
   if([...pairs.get(m.c).values()].filter(t=>s.frame-t<1200).length<2)bilateral++;
  }
  for(const r of s.rules)if(r.convention){
   if(r.scope==null){general++;first??=[i+1,r.kind]}else local++;
  }
 }
 Polity.traded=trade;
 console.log({...over,collective:collective.size,roles,ballots,marketMinutes,bilateral,pop:s.agents.length,pacts:seen.size,cofound:[...seen.values()].filter(k=>k==='cofound').length,
  built:s.world.funds.filter(f=>f.built).length,localRuleMinutes:local,generalRuleMinutes:general,first,err});
 assert.ok(err<1e-9);
}
