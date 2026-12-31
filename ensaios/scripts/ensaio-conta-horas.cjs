'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const {engineSource}=require('../../deploy/engine-source');
const g={console,Math,Map,Set,Date,Uint8Array,Float32Array,Float64Array,Int32Array,ArrayBuffer,Blob,URL,TextEncoder,TextDecoder};
vm.createContext(g);vm.runInContext(engineSource()+'\n;globalThis.e={World,Economy,ContaHoras,Tecnicas,LivroTempo};',g);
const {World,Economy:E,ContaHoras:C,Tecnicas:T,LivroTempo:L}=g.e;
const timeRow={tipo:'gather',q:120,ir:30,fala:10,falaIr:5,espera:20,bens:{w:1},insumos:{},desgaste:{}};
const counted=C.agrega([timeRow]);assert.equal(counted.rows.w.tempo,.75);assert.equal(counted.comum.fala+counted.comum.espera,.25);
const restricted=C.agrega([{...timeRow,irConta:false,comum:[]}]);assert.equal(restricted.rows.w.tempo,65/120);assert.equal(Object.keys(restricted.comum).length,0);
assert.equal(C.agrega([{tipo:'hunt',q:120,falhou:true,bens:{}}]).comum.falhar,1);
const rows=C.agrega([
  {q:120,bens:{w:2},insumos:{},desgaste:{axe:.1}},
  {q:240,bens:{axe:1},insumos:{w:1},desgaste:{}},
  {q:120,bens:{m:2,cc:1},repartir:'peso',insumos:{},desgaste:{}},
  {q:120,bens:{pot:1},insumos:{clay:1},desgaste:{}},
  {q:120,bens:{meal:1},insumos:{pot:1},desgaste:{}},
]);
let v={};for(let i=0;i<30;i++)v=C.volta(rows.rows,v);
assert.ok(Math.abs(v.w.valor*(2-1)+v.axe.valor*(1-.1)-3)<1e-9);
assert.equal(v.pot.incompleto,true);assert.equal(v.meal.incompleto,true);assert.equal(v.w.incompleto,false);assert.equal(v.m.incompleto,false);
assert.ok(Math.abs(v.m.valor*2+v.cc.valor-1)<1e-9);
const cfg={...E.defaults(),seed:'rio',population:16,mapSize:1};const s=E.create(cfg,World.make(cfg),World.random('riosim'));E.bind(s);
const a=s.agents.find(x=>x.adult);T.aprende(s,a,'contaHoras','aperto',{grau:2,porque:true});
L.sai(s,a,{kind:'gather',site:a.cave,phase:'work'});s.frame+=120;L.fez(s,a,'w',2);L.larga(s,a);L.fim(s,a);
assert.equal(a.contaHoras.pendentes.length,1);assert.equal(s.agents.filter(x=>x!==a&&x.contaHoras).length,0);
a.x=a.cave.x;a.y=a.cave.y;a.dentro=null;assert.equal(C.finish(s,a,{kind:'anotarHoras',site:a.cave,t:.2}),1);assert.equal(a.contaHoras.linhas.length,1);
const b=s.agents.find(x=>x!==a&&x.adult);T.aprende(s,b,'contaHoras','aperto',{grau:2,porque:true});
a.writing_system=b.writing_system=true;
const h={kind:'archive',uid:'test-office',keeper:a.id,x:a.x,y:a.y}; s.arch.houses.push(h);
for(const [k,n] of [['a',.2],['w',.1]]){a.stock[k]+=n;s.acc.produced[k]+=n}
assert.equal(C.finish(s,a,{kind:'publicarHoras',site:h,t:.4}),1);
const r=s.knowledge.records.find(x=>x.kind==='contaHoras');assert.equal(r.values.w.valor,.5);assert.equal(a.stock.a>=0,true);
b.x=h.x;b.y=h.y;b.dentro=null;assert.equal(C.finish(s,b,{kind:'lerHoras',site:h,record:r.id,t:.2}),1);
assert.equal(b.contaHoras.leituras[a.id].values.w.valor,.5);
// A segunda turma dispõe de sua própria medição: quatro unidades por minuto.
b.contaHoras.linhas.push({tipo:'gather',q:120,ir:0,bens:{w:4},insumos:{},desgaste:{}});
assert.equal(C.divergencias(b.contaHoras,r.rows).length,1);
for(const [k,n] of [['a',.2],['w',.1]]){b.stock[k]+=n;s.acc.produced[k]+=n}
assert.equal(C.finish(s,b,{kind:'conferirHoras',site:h,record:r.id,t:.4}),1);
assert.equal(s.knowledge.records.filter(x=>x.kind==='contaHorasContestacao').length,1);
assert.equal(r.values.w.valor,.5); // o testemunho não reescreve a conta
// Uma instalação contabilizada rende uma unidade de capital e desgaste entra em frações, sem tocar o estoque físico.
const key=C.capitalKey('device','forno'),d={};
L.sai(s,a,{kind:'install',site:a.cave,phase:'work'});s.frame+=120;C.capitalBuild(s,a,'device','forno',1);L.larga(s,a);L.fim(s,a);
assert.equal(a.contaHoras.pendentes.at(-1).bens[key],1);
L.sai(s,a,{kind:'process',site:a.cave,phase:'work'});s.frame+=120;C.capitalWear(s,d,.25);assert.equal(C.capitalUse(s,a,d,'device','forno',.4),.1);L.fez(s,a,'f',2);L.larga(s,a);L.fim(s,a);
assert.equal(a.contaHoras.pendentes.at(-1).desgaste[key],.1);assert.ok(Math.abs(d.contaDesgaste-.15)<1e-9);assert.equal(a.stock[key],undefined);
const capital=C.agrega(a.contaHoras.pendentes).rows;let p={};for(let i=0;i<5;i++)p=C.volta(capital,p);assert.equal(p[key].valor,1);assert.ok(Math.abs(p.f.valor-.55)<1e-9);
// Duas oficinas publicam e leem doze voltas. Cada volta consome argila/madeira real.
a.group=b.group=-1;
a.contaHoras.linhas=[{tipo:'gather',q:120,bens:{w:2},insumos:{},desgaste:{axe:.1}}];
b.contaHoras.linhas=[{tipo:'craft',q:240,bens:{axe:1},insumos:{w:1},desgaste:{}}];
a.contaHoras.leituras={};b.contaHoras.leituras={};delete a.contaHoras.valores;delete b.contaHoras.valores;
for(const x of [a,b])for(const [k,n] of [['a',1.3],['w',.7]]){x.stock[k]+=n;s.acc.produced[k]+=n}
for(let i=0;i<12;i++){
  for(const [maker,reader] of [[a,b],[b,a]]){
    s.frame+=60;if(C.finish(s,maker,{kind:'publicarHoras',site:h,t:.4})){
      const latest=s.knowledge.records.at(-1);assert.equal(C.finish(s,reader,{kind:'lerHoras',site:h,record:latest.id,t:.2}),1);
    }
  }
}
const embodied=a.contaHoras.valores.w.valor+.9*b.contaHoras.valores.axe.valor;
console.log(`Até doze voltas publicadas: ${embodied.toFixed(9)} de 3; erro ${(Math.abs(embodied-3)/3*100).toFixed(6)}%`);assert.ok(Math.abs(embodied-3)/3<.01);assert.equal(a.contaHoras.valores.w.incompleto,false);assert.equal(b.contaHoras.valores.axe.incompleto,false);assert.equal(C.mudou(a.contaHoras,C.rascunho(s,a,a.contaHoras)),false);assert.equal(C.mudou(b.contaHoras,C.rascunho(s,b,b.contaHoras)),false);
s.arch.houses.pop(); E.step(s);assert.ok(Math.abs(s.stats.error)<1e-6);console.log('TC-2: closure, joint output, missing link, personal annotation and live engine OK');
