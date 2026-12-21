'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const order=read('build.ps1').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
const src=order.slice(order.indexOf('world.js'),order.indexOf('economy.js')+1).map(read).join('\n');
const hooks=src.replace('return {init,minute,options,finish','return {warMinute,init,minute,options,finish')
  .replace('return {create,advance,step','return {finishAux,create,advance,step');
const {Economy,World,Polity,Social,Estratos}=Function(hooks+'\nreturn {Economy,World,Polity,Social,Estratos}')();
function create(over){
  const cfg={...Economy.defaults(),seed:'a1',...over};
  return Economy.create(cfg,World.make(cfg),World.random(cfg.seed+'sim'));
}
const s=create(),[a,b,c]=s.agents.filter(x=>x.adult);
a.stock.f=10;
a.debtTo.set(b.id,1);
Polity.finish(s,a,{kind:'repay',host:b,amt:1});
assert.equal(s.acc.flows.repay,1);
assert.equal(a.debtTo.has(b.id),false);
const blood={kin:[b.id],victim:c.id,killer:a.id,due:2,paid:0,group:-1,kgroup:-1};
Polity.finish(s,a,{kind:'compensate',to:b,blood});
assert.equal(s.acc.flows.compensation,2);
assert.ok(blood.done);
// Captura entre grupos e entrega efetiva da parcela de produção.
a.group=1;b.group=2;a.strength=.5;b.strength=3;s.rng=()=>0;
for(const k of s.econ.FOOD)a.stock[k]=a.cave.stock[k]=0;
Estratos.capture(s,b,a,1);
assert.equal(a.service.kind,'cativeiro');
a.production.f=2;
const parcel=Social.decide(s,a).parcels.find(p=>p.flow==='forced');
assert.ok(parcel);
a.carry.f=parcel.goods.f;
Economy.finishAux(s,a,{kind:'deliver',parcel});
assert.equal(s.acc.flows.forced,1.3);
for(const war of [.2,3]){
  const w=create({war,groups:[{name:'A',share:.5},{name:'B',share:.5}]});
  const [x,y]=w.groups;
  w.feuds.set(Social.key2(x.id,y.id),2);
  w.rng=()=>0;
  Polity.warMinute(w);
  assert.equal(w.pol.warsStarted||0,war===3?1:0);
}
for(const [punishment,institutions] of [[.2,1],[2.5,1],[1,.2],[1,3]]){
  const u=create({punishment,institutions}),[off,victim]=u.agents.filter(x=>x.adult);
  off.stock.f=5;off.energy=90;
  victim.x=off.x;victim.y=off.y;u.rng=()=>.3;
  Polity.offense(u,off,victim,off);
  assert.equal(u.acc.punish,punishment*institutions>1?1:0);
}
for(const altruism of [0,2]){
  const u=create({altruism}),donor=u.agents.find(x=>x.adult);
  const peer=u.agents.find(x=>x.adult&&x.cave!==donor.cave);
  donor.neighbors=[peer.id];donor.solidarity=.8;donor.cave.stock.f=5;donor.production.f=2;
  for(const k of u.econ.FOOD)peer.stock[k]=peer.cave.stock[k]=0;
  const gifts=Social.decide(u,donor).parcels.filter(p=>p.flow==='gift');
  assert.equal(gifts.length,altruism?1:0);
}
const runs={base:{},mercado:{terms:['honor','report'].map(action=>({action,when:'always',frac:0,resource:'all'})),gossip:1.6,punishment:1.4}};
for(const name of process.argv.slice(3)){
  const sim=create(runs[name]||JSON.parse(name)),tasks={};
  const finish=Polity.finish;
  Polity.finish=(s,a,t)=>{const x=finish(s,a,t);if(x>0)tasks[t.kind]=(tasks[t.kind]||0)+1;return x};
  for(let i=0;i<Number(process.argv[2]);i++){
    Economy.step(sim);
    assert.ok(Math.abs(sim.stats.error)<1e-9);
    assert.ok(Object.values(sim.stats.flows).every(Number.isFinite));
  }
  Polity.finish=finish;
  const H=sim.history,sum=f=>H.reduce((v,m)=>v+f(m),0);
  console.log(name,tasks,{wars:sim.pol.warsStarted||0,marketMinutes:sum(m=>m.markets>0),
    trade:sum(m=>m.flows.trade),gift:sum(m=>m.flows.gift),punish:sum(m=>m.punish),
    violations:sum(m=>m.violations),rules:sim.stats.rules,error:Math.max(...H.map(m=>Math.abs(m.error)))});
}
