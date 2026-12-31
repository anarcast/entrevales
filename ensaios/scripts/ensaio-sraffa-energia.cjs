'use strict';
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {engineSource} = require('../../deploy/engine-source');
const scope = {console,Math,Map,Set,Date,Uint8Array,Float32Array,Float64Array,Int32Array,ArrayBuffer,Blob,URL,TextEncoder,TextDecoder};
vm.createContext(scope);
vm.runInContext(engineSource()+'\n;globalThis.e={World,Economy,Technic,ForcaMotriz,Moinho};',scope);
const {World,Economy:E,Technic,ForcaMotriz,Moinho}=scope.e;
const seeds=['a1','a2','a3','a4','a5','a6','a7','a8'];
const modes=['mao','animal','vento','agua'];
const rawLabour={g:.5,s:.8,y:.5,f:.5,v:.4};
function scene(seed,mode){
  const cfg={...E.defaults(),seed,population:16,mapSize:1,funds:4,forcaMotriz:mode==='mao'?0:1,taxaMoagem:mode==='agua'?1:0,moinhoTempo:1};
  const s=E.create(cfg,World.make(cfg),World.random(seed+'sim'));E.bind(s);
  const a=s.agents.find(a=>a.adult);assert.ok(a);a.x=a.cave.x;a.y=a.cave.y;
  a.stock.g=5;a.stock.s=2;a.stock.y=2;a.stock.f=2;a.stock.v=2;a.cargaMoer=0;a.dentes=0;
  const recipe=Technic.recipe(s,'moer',['g','s'],a,true);assert.ok(recipe);
  const base={kind:'process',site:a.cave,recipe,fuel:null,batch:1,t:recipe.t};
  const options=[],ctx={V:{g:1,s:1,y:1,f:1,v:1},work:t=>t,travel:()=>0,gain:(k,n)=>n,consider:t=>options.push(t)};
  if(mode==='animal')s.world.animals.push({id:'ensaio-boi',species:'boi',wild:false,tamer:a.id,x:a.x,y:a.y,motiveFatigue:0});
  if(mode==='vento'||mode==='agua')s.works.push({type:mode==='vento'?'moinhoVento':'moinho',done:true,owner:a.id,builders:new Map([[a.id,1]]),x:a.x,y:a.y,corte:1,madeira:1,giroA:0});
  if(mode==='animal'||mode==='vento')ForcaMotriz.offer(s,a,ctx,recipe,recipe.y,0,base);
  else if(mode==='agua')Moinho.offer(s,a,ctx,recipe,recipe.y,0);
  let task=mode==='mao'?base:options.find(t=>mode==='agua'?t.mill:t.motive?.kind===mode);
  if(!task&&mode==='agua')return {seed,mode,available:false};
  assert.ok(task,mode+' sem opção');a.x=task.site.x;a.y=task.site.y;
  const before={...s.acc.input},outBefore=s.acc.produced[recipe.out]||0;
  const produced=Technic.finish(s,a,task);
  const output=(s.acc.produced[recipe.out]||0)-outBefore;
  assert.ok(output>0);assert.ok(Math.abs(output-produced)<1e-8);
  const inputs=Object.fromEntries(Object.keys(s.acc.input).map(k=>[k,s.acc.input[k]-(before[k]||0)]).filter(([,n])=>n>1e-9));
  assert.ok(inputs.g>0);assert.ok(Object.keys(inputs).every(k=>k in rawLabour));
  const direct=task.t/output,embodied=Object.entries(inputs).reduce((n,[k,q])=>n+rawLabour[k]*q/output,0);
  // Cadeia acíclica com matérias-primas produzidas apenas por trabalho: A²=0, rho(A)=0.
  const prices={};for(const r of [0,.1,.2,.3])prices[r]=direct+(1+r)*embodied;
  return {seed,mode,available:true,time:task.t,output,inputs,direct,embodied,prices};
}
const rows=[];for(const seed of seeds)for(const mode of modes)rows.push(scene(seed,mode));
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
const summaries=modes.map(mode=>{
  const available=rows.filter(r=>r.mode===mode&&r.available),output=sum(available,'output');
  return {mode,n:available.length,output,time:sum(available,'time'),L:sum(available,'time')/output,A:Object.fromEntries(Object.keys(rawLabour).map(k=>[k,available.reduce((n,r)=>n+(r.inputs[k]||0),0)/output])),p:Object.fromEntries([0,.1,.2,.3].map(r=>[r,available.reduce((n,x)=>n+x.prices[r]*x.output,0)/output]))};
});
console.log(JSON.stringify({rawLabour,rows,summaries},null,2));