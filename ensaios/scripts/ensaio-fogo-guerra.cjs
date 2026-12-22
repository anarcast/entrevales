'use strict';
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { engineSource } = require('../../deploy/engine-source');
const scope = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(scope);
vm.runInContext(engineSource()+'\n;globalThis.engine={World,Economy,FogoGuerra,Conduct,Social,Life,Regras,Cond,Claims,Fogo,Oficios};',scope);
const {World,Economy:E,FogoGuerra:F,Conduct:C,Social:S,Life:L,Claims,Fogo,Oficios}=scope.engine;
const cfg={...E.defaults(),seed:'a1',population:24,mapSize:1,funds:4,langAdicoGate:0,thresholds:0,
  groups:[{name:'A',share:.34},{name:'B',share:.33},{name:'C',share:.33}]};
const s=E.create(cfg,World.make(cfg),World.random(cfg.seed+'sim'));
E.bind(s);s.tot??={};
const [A,B,G]=s.groups,[a,b,w]=A.members.map(i=>s.all[i]).filter(x=>x.adult);
const d=s.all[B.leader],enemy=s.all[G.leader];
a.pregnant=null;a.energy=100;a.stock.w=2;a.stock.rs=.3;a.stock.tc=1;d.stock.w=2;d.stock.tc=1;
// O mapa pode iniciar sem fundos. Usa o ponto e a inicializacao reais da fundacao.
const f=s.world.funds[0]||s.world.addFund(enemy.x,enemy.y);
if(f.kind!=='fund'||typeof f.stock!=='object')Oficios.initFund(s,f);
f.built=true;f.group=G.id;f.shelter=1;f.stock.f=10;f.stock.w=4;f.stock.tc=2;f.stock.s=5;
a.x=f.x+25;a.y=f.y;b.x=f.x+30;b.y=f.y;d.x=f.x+40;d.y=f.y;
const war=g=>({a:g.id,b:G.id,since:0,loss:{a:0,b:0},raids:{a:0,b:0},loot:{a:0,b:0}});
s.pol.wars=[war(A),war(B)];
const weak=F.escalation(s,a),lowLimit=F.limit(s,a);
for(const z of s.pol.wars){z.loss.a=2;z.loss.b=1;z.raids.a=7;z.raids.b=3}
assert.ok(F.escalation(s,a)>.45);
assert.ok(F.limit(s,a)>lowLimit);
assert.equal(C.matchTarget(s,a,{tgt:{type:'enemyFund'}},f,{}),true);
assert.equal(C.matchTarget(s,a,{tgt:{type:'warEnemy'}},enemy,{}),true);
assert.equal(C.matchTarget(s,a,{tgt:{type:'warEnemy'}},b,{}),false);
const trees=s.world.trees.slice(0,4);
S.claim(s,enemy,trees[0],4);
for(const x of [a,b,w])S.observe(s,x,enemy.id,false,5);
assert.equal(C.matchTarget(s,a,{tgt:{type:'cheaterClaim'}},trees[0],{}),true);
Claims.gclaim(s,trees[1],G.id,3);
assert.equal(C.matchTarget(s,a,{tgt:{type:'foreignClaim'}},trees[1],{}),true);
enemy.usage.set(trees[2].uid,2);s.frame++;
assert.equal(C.matchTarget(s,a,{tgt:{type:'foreignUse'}},trees[2],{}),true);
assert.equal(C.matchTarget(s,a,{tgt:{type:'foreignClaim'}},trees[2],{}),false);
assert.ok(C.languageLevel(C.NORMS.burnForeignUse.c)>=4);
const names=F.designs(s,a,b).map(x=>x.kind);
for(const k of ['arsonRaid','arsonFund','arsonClaim','arsonUse','arsonCheater','seekArsonRaid','seekArsonFund','seekArsonClaim','seekArsonUse','seekArsonCheater'])assert.ok(names.includes(k),k);
// Antes de uma guerra formal, rivalidade comum ja permite negociar ataques a reivindicacoes.
const wars=s.pol.wars;s.pol.wars=[];
s.feuds.set(S.key2(A.id,G.id),2);s.feuds.set(S.key2(B.id,G.id),2);
const rivalKinds=F.designs(s,a,d).map(x=>x.kind);
assert.ok(rivalKinds.includes('arsonClaim'));assert.ok(rivalKinds.includes('seekArsonClaim'));
assert.ok(!rivalKinds.includes('arsonRaid'));s.pol.wars=wars;
const gd=S.groupDesigns(s,A,B,a,d).map(x=>x.kind);
assert.ok(gd.includes('arsonRaid'));assert.ok(gd.includes('seekArsonFund'));
const meta=F.designs(s,a,d).find(x=>x.kind==='seekArsonRaid').make();
const metaP=S.imposePact(s,A,B,meta.ta,meta.tb,'seekArsonRaid',30);
const raid=F.designs(s,a,d).find(x=>x.kind==='arsonRaid').make();
const raidP=S.imposePact(s,A,B,raid.ta,raid.tb,'arsonRaid',30);
assert.equal(raidP.parent,metaP.id);assert.ok(metaP.spawned>0);
const fd=F.designs(s,a,d).find(x=>x.kind==='arsonFund').make();
const fundP=S.imposePact(s,A,B,fd.ta,fd.tb,'arsonFund',30);
F.minute(s);s.frame+=9*120;s.tick=Math.floor(s.frame/120);F.minute(s);
assert.ok(fundP.misses>=.34);
const groupMiss=fundP.misses;
console.log('alvos, escalada, pactos individuais/grupais e meta-pactos',weak,F.escalation(s,a),lowLimit,F.limit(s,a),names.length);
S.register(s,'burnEnemyFund',0,false,{scope:a.group});
a.conduct=C.items(s,a);
const opt={kind:'burn',site:f,t:.3,motive:'attack',warArson:true};
assert.ok(C.adjust(s,a,a.conduct,opt)>0);
const considered=[];
F.options(s,a,{V:{w:.4,rs:.4},consider:(o,v)=>considered.push([o,v]),work:()=>0,travel:()=>0});
assert.ok(considered.some(([o])=>o.site===f));
const forbid=S.register(s,'noBurnEnemyFund',0,false,{scope:a.group});
a.conduct=C.items(s,a);assert.equal(F.prohibited(s,a,f),true);
const before={};E.totals(s,before);
const got=F.finish(s,a,opt,s.acc);assert.equal(got,1);C.after(s,a,opt,got);
assert.ok(forbid.due>=1);assert.ok(fundP.misses<groupMiss);
const focus=s.fires.find(t=>t.fireTarget===f);assert.ok(focus);
assert.ok(focus.warFireData.accel>.5);assert.ok(s.acc.input.w>0);assert.ok(s.acc.input.rs>0);
a.x=f.x+100;a.y=f.y;b.x=f.x+110;b.y=f.y;
const crop=s.world.cellAt(f.x+14,f.y);
crop.crop={planter:enemy.id,yield:3,growth:1};
crop.aceiro=true;s.dryAt=()=>.8;s.frame++;
assert.equal(Fogo.spreadMul(s,focus,crop),0);
crop.aceiro=false;s.dryAt=()=>1.6;
const savedRng=s.rng;s.rng=()=>0;
for(let i=0;i<3;i++){s.frame++;L.fires(s,s.acc)}
s.rng=savedRng;
assert.ok(s.fires.some(t=>t.fireTarget===crop)||!crop.crop);
for(let i=0;i<47;i++){s.frame++;L.fires(s,s.acc)}
assert.ok(f.stock.f<10);assert.equal(f.stock.s,5);assert.ok(Number.isInteger(f.stock.tc));
assert.ok(s.tot.warFireStockLost>0);assert.ok(s.tot.warFireSpread>0);assert.equal(crop.crop,null);
const after={};E.totals(s,after);
for(const k of s.econ.KEYS){
  const error=before.totals[k]-after.totals[k]-(s.acc.input[k]||0)-(s.acc.lost[k]||0);
  assert.ok(Math.abs(error)<1e-10,k+' '+error);
}
console.log('ignicao, combustivel, norma, dever de grupo, aceiro, propagacao e livro', {food:f.stock.f,wood:f.stock.w,stone:f.stock.s,units:f.stock.tc,lost:s.tot.warFireStockLost,spread:s.tot.warFireSpread});
// O caminho natural usa o motor inteiro, com uma semente e cinco minutos por variante.
for(const warFireReform of [0,1]){
  const cfg2={...cfg,warFireReform,seed:'a1'};
  const run=E.create(cfg2,World.make(cfg2),World.random(cfg2.seed+'sim'));
  for(let i=0;i<5;i++)E.step(run);
  assert.ok(run.stats.error<=1e-13);
  console.log({warFireReform,pop:run.agents.length,error:run.stats.error,attacks:run.tot.warFireAttacks||0});
}


// Cenario de guerra ja escalada: nenhum comando de ataque e imposto, os agentes decidem pelo motor.
{
  const scenario={...cfg,warFireReform:1,seed:'a1'};
  const run=E.create(scenario,World.make(scenario),World.random(scenario.seed+'sim'));
  E.bind(run);const [ours,allied,foe]=run.groups;
  const defender=run.all[foe.leader];
  const depot=run.world.addFund(defender.x,defender.y);
  Oficios.initFund(run,depot);depot.built=true;depot.group=foe.id;depot.shelter=1;depot.stock.f=20;depot.stock.w=5;
  run.pol.wars=[{a:ours.id,b:foe.id,since:0,loss:{a:2,b:2},raids:{a:8,b:7},loot:{a:0,b:0}}];
  run.feuds.set(S.key2(ours.id,foe.id),4);
  const actors=ours.members.map(id=>run.all[id]).filter(x=>x.adult).slice(0,4);
  for(const [i,x] of actors.entries()){
    x.x=depot.x+45+i*8;x.y=depot.y;x.energy=95;x.pregnant=null;x.stock.f=4;x.stock.w=2;x.stock.tc=1;x.boldness=1.5;
    S.grudge(x,defender.id,2.5);
  }
  S.register(run,'burnEnemyFund',0,false,{scope:ours.id});
  const baseline={};E.totals(run,baseline);run.prevTotals=baseline.totals;
  for(let i=0;i<5;i++)E.step(run);
  assert.ok(run.stats.error<=1e-13);
  assert.ok(run.tot.warFireAttacks>0,'aggressive agents should cogitate and choose fire in escalated war');
  console.log('guerra escalada, decisao natural',{attacks:run.tot.warFireAttacks,spread:run.tot.warFireSpread||0,lost:run.tot.warFireStockLost||0,error:run.stats.error});
}
