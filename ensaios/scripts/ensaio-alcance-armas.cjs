'use strict';
const vm=require('node:vm'),assert=require('node:assert/strict');
const {engineSource}=require('../../deploy/engine-source');
const g={console,Math,Map,Set,Date,Uint8Array,Float32Array,Float64Array,Int32Array,ArrayBuffer,Blob,URL,TextEncoder,TextDecoder};
vm.createContext(g);vm.runInContext(engineSource()+'\n;globalThis.e={World,Economy,ArmasDistancia};',g);
const {World,Economy:E,ArmasDistancia:A}=g.e,cfg={...E.defaults(),seed:'rio',population:16,mapSize:1,armasDistancia:1};
const s=E.create(cfg,World.make(cfg),World.random(cfg.seed+'sim'));E.bind(s);
const [a,b]=s.agents.filter(a=>a.adult);
a.stock.ar=1;a.stock.dd=0;a.dentro=b.dentro=null;a.municao={bow:5};a.x=b.x-110;a.y=b.y;
const t={kind:'assault',site:b};
assert.equal(A.weapon(s,a,t),'bow');assert.equal(A.range(s,a,t,80),130);
assert.equal(A.equipped(s,b),null);assert.equal(A.range(s,b,{kind:'assault',site:a},80),80);
assert.equal(A.launch(s,a,t),true);assert.equal(a.municao.bow,4);assert.equal(s.rangedShots.length,1);assert.equal(t.shot.until-s.frame,7);
while(s.frame<t.shot.until){s.frame++;A.frame(s)}
assert.equal(s.rangedShots.length,0);assert.equal(s.tot.municaoPerdida_bow,1);
a.x=b.x-25;a.y=b.y;assert.equal(A.weapon(s,a,t),null);assert.equal(A.range(s,a,t,80),80);
s.cfg.armasDistancia=0;assert.equal(A.range(s,a,t,80),80);
console.log('Alcance 130, voo, munição e bloqueio a 25 px: OK');