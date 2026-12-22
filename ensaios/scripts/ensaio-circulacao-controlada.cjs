'use strict';
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {engineSource}=require('../../deploy/engine-source');

const scope={console,Math,Map,Set,Date,Uint8Array,Float32Array,Float64Array,Int32Array,ArrayBuffer,Blob,URL,TextEncoder,TextDecoder};
vm.createContext(scope);
vm.runInContext(engineSource()+'\n;globalThis.engine={World,Economy,Conselhos};',scope);
const {World,Economy,Conselhos}=scope.engine;

const synthetic={
  cfg:{},world:{funds:[]},agents:[],
  tokens:[{value:4,dead:false},{value:3,dead:true}],
  pol:{circulation:[{at:90,n:4}]},frame:120
};
Conselhos.init(synthetic);
const minute={
  tick:1,flows:{trade:10,teach:2,gift:3,repay:1,compensation:1,credit:10,own:18},
  credIssueV:4,credTokenV:2,credRedeemV:4,credIssuedNominal:8
};
Conselhos.observe(synthetic,minute);
Conselhos.observe(synthetic,minute); // repetir o mesmo minuto não pode duplicar valores
const x=Conselhos.system(synthetic);
assert.equal(x.volumes.escambo,5);
assert.equal(x.volumes.ensinoPago,2);
assert.equal(x.volumes.revenda,2);
assert.equal(x.volumes.troca,5);
assert.equal(x.volumes.mercado,8);
assert.equal(x.volumes.reciprocidade,5);
assert.equal(x.volumes.creditoComercial,6);
assert.equal(x.intermediacao,.4);
assert.equal(x.integracao,.5);
assert.equal(x.credito.confianca,.5);
assert.equal(x.credito.saldoNominal,4);
assert.equal(synthetic.cons.minutes,1);

synthetic.frame=240;
synthetic.pol.circulation.push({at:240,n:2});
Conselhos.observe(synthetic,{tick:2,flows:{trade:4,teach:0}});
assert.equal(synthetic.cons.indVol,6);
assert.equal(synthetic.cons.flowTot.trade,14);

const cfg={...Economy.defaults(),seed:'a1',population:16,mapSize:1,funds:4};
const sim=Economy.create(cfg,World.make(cfg),World.random(cfg.seed+'sim'));
for(let i=0;i<3;i++)Economy.step(sim);
for(const k of Object.keys(sim.stats.flows)){
  const sum=sim.history.reduce((n,m)=>n+(m.flows[k]||0),0);
  assert(Math.abs((sim.cons.flowTot[k]||0)-sum)<1e-9,k);
}
assert.equal(sim.cons.minutes,3);
const err=Math.max(...sim.history.map(m=>Math.abs(m.error||0)));
assert(err<1e-13);
console.log(JSON.stringify({fixture:x,minutes:sim.cons.minutes,err,flows:sim.cons.flowTot},null,2));