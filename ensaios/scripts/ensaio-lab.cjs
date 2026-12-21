'use strict';
const create=require('./lab.cjs'),assert=require('node:assert/strict');
const lab=create({population:16,seed:'lab',mapSize:1});
const {s}=lab;
const exec=line=>lab.exec(line);
assert.ok(exec('mapa especies').includes('lobo'));
const mob=exec('add mob {"species":"lobo"}'),id=exec('add npc {"name":"Teste"}');
assert.equal(lab.obj(id).name,'Teste');
const g=lab.add('grupo',{members:[0,1,2,3]});
const f=lab.add('fundo',{group:g,stock:{f:12}});
const r=lab.add('regra',{kind:'peace',scope:g});
const p=lab.add('pacto',{a:0,b:1});
assert.ok(lab.propostas({a:0,b:1}).some(d=>d.kind==='aid'));
const aid=lab.add('pacto',{a:0,b:1,kind:'aid'});
assert.equal(s.pacts.find(x=>x.id===aid).ta[0].verb,'aid');
lab.rem('pacto',aid);
const previous=s.stats.totals.s;
lab.estoque('c0',{s:7});
assert.equal(s.stats.totals.s,previous);
lab.passo(12);
lab.rem('mob',mob);lab.rem('npc',16);lab.rem('pacto',p);lab.rem('regra',r);
lab.rem('fundo',0);lab.rem('grupo',g);
assert.ok(lab.obj(mob).dead&&s.all[16].dead&&!lab.obj(f).built);
assert.equal(s.pacts.some(x=>x.id===p),false);
assert.throws(()=>exec('set all.0 {"id":4}'));
assert.throws(()=>exec('ver __proto__'));
lab.rodar(2);
assert.ok(lab.relatorio().erro<1e-9);
console.log('Console OK',lab.relatorio().erro);
function test(kind,seed){
  lab.novo({seed,population:14,mapSize:1,fundRules:[{cap:kind==='redistribute'?.025:1}],groups:[{name:'Teste',share:1,culture:[.7,.7,.9,.8,.8,.6]}]});
  const s=lab.s,G=s.groups[0],people=G.members.map(lab.npc);
  const [a,b,c,d]=people;
  const f=s.world.funds[0];
  if(kind==='rite'||kind==='redistribute'){
    lab.add('fundo',{id:0,group:G.id,stock:{f:16}});
    for(const x of people){
      lab.mover(x.uid,f.x,f.y);x.wait=0;
      lab.evento('autoridade',x.id,a.id,kind==='rite'?'rito':'partilha');
      x.energy=kind==='rite'||x===a?92:32;
    }
    if(kind==='rite'){
      lab.add('templo',{officiant:a.id});
      for(const x of people){x.faith=1;x.designs.clear()}
      lab.evento('dia',.57);
    }else{
      G.gov={partilha:{mode:'chefe',holders:[a.id]}};
      lab.estoque(a.cave.uid,{f:4});
    }
  }
  if(kind==='compensate'){
    for(const x of [b,c,d])lab.mover(x.uid,a.x,a.y);
    for(const x of [c,d])lab.evento('laco',x.id,b.id,2);
    lab.estoque(a.cave.uid,{f:13,c:4});
    lab.add('regra',{kind:'wergeld'});
    lab.evento('morte',b.id,a.id);
    assert.ok(s.pol.blood.length);
  }
  if(kind==='forced'){
    a.strength=4;b.strength=.4;
    lab.mover(b.uid,a.x,a.y);
    lab.estoque(b.cave.uid,{f:0});
    for(let i=0;i<30&&!b.service;i++)lab.evento('captura',a.id,b.id,1);
    assert.ok(b.service);
  }
  lab.rodar(6);
  const z=lab.relatorio();
  const value=kind==='forced'?z.fluxos.forced:kind==='rite'?Math.max(0,...z.ritos.map(t=>t.n)):z.sucessos[kind]||0;
  console.log(seed,kind,{value,options:z.opcoes[kind],err:z.erro});
  return value;
}
for(const k of ['rite','compensate','redistribute','forced']){
  const values=['a1','ks'].map(seed=>test(k,seed));
  assert.ok(values.some(x=>x>=(k==='rite'?3:1e-8)),k);
}
// Aqui a opção precisa existir, mas o laboratório prioriza sua escolha.
for(const kind of ['install','slaughter','settle']){
 const l=create({seed:'a1',population:12,mapSize:1}),a=l.npc(0);
 if(kind==='install'){
   l.evento('tecnica',0,'armadilha');l.estoque('c0',{j:8});
   for(let i=0;i<6;i++)l.add('mob',{species:'ave'});
 }else if(kind==='slaughter'){
   const p=l.s.world.cells.filter(t=>t.arable).sort((x,y)=>Math.hypot(a.x-x.x,a.y-x.y)-Math.hypot(a.x-y.x,a.y-y.y))[0];
   l.add('cerca',{uid:p.uid,id:0});
   for(let i=0;i<4;i++)l.add('mob',{species:'cabra',pen:p.uid,tamer:0});
   l.mover('a0',p.x,p.y);
 }else{
   l.rem('npc',1);
   const c=l.obj('c1');l.add('npc',{x:c.x,y:c.y,cave:0});
 }
 function choose(id,k){
   l.pedir(id,k);l.ate((s,r)=>r.sucessos[k]>0,5);
   assert.ok(l.relatorio().sucessos[k],k);console.log(k,l.relatorio().opcoes[k],l.relatorio().sucessos[k],l.relatorio().erro);
 }
 choose(kind==='settle'?12:0,kind);
 if(kind==='install'){
   const d=l.s.tech.devices[0];
   l.set('tech.devices.0',{integrity:.35,stock:2});
   choose(0,'collect');choose(0,'repair');
 }
 l.rodar(1);
}
