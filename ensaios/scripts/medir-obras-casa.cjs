'use strict';
// Obras de casa numa partida normal (#397): quem quer, o que falta, o que foi erguido. Uso: node ensaios/scripts/medir-obras-casa.cjs <semente> <minutos> '<cfg JSON>'
const vm=require('node:vm'),{engineSource}=require(process.cwd()+'/deploy/engine-source');
const g={console,Math,Map,Set,Date,Uint8Array,Float32Array,Float64Array,Int32Array,ArrayBuffer,Blob,URL,TextEncoder,TextDecoder,structuredClone};vm.createContext(g);
vm.runInContext(engineSource()+'\n;globalThis.e={World,Economy,Works};',g);const {World,Economy:E,Works}=g.e;
const [,,seed,mins,extra]=process.argv,cfg={...E.defaults(),seed,...JSON.parse(extra||'{}')},W=World.make(cfg);cfg.population=Math.min(cfg.population,W.lugares||cfg.population);
const R={},orig=Works.options;let vistos=[];
Works.options=(s,a,ctx)=>{const r=R;vistos=[];const c=Object.create(ctx,{consider:{value:(t,v)=>{if(t.kind==='construct'){const x=r[t.design.startsWith('mix:')?'mix':t.design]??={n:0,max:-9,pos:0,raz:-9,feito:0};x.n++;x.max=Math.max(x.max,v);if(v>0)x.pos++;x.raz=Math.max(x.raz,v-(a.vAvg||1))}return ctx.consider(t,v)}}});const y=orig(s,a,c);if(a.intent){const k='falta:'+(a.intent.startsWith('mix:')?'mix':a.intent);r[k]=(r[k]||0)+1}return y};
const s=E.create(cfg,W,World.random(seed+'sim')),t0=Date.now();let err=0;
for(let i=1;i<=mins*120;i++){E.advance(s);if(i%120===0)err=Math.max(err,Math.abs(s.stats.error||0));if(Date.now()-t0>+(process.env.LIM||100)*1000)break}
const d={};for(const a of s.agents)for(const k of a.designs||[]){const q=k.startsWith('mix:')?'mix':k;d[q]=(d[q]||0)+1}
const f={};for(const w of s.works){const q=(w.type.startsWith('mix:')?'mix':w.type)+(w.done?'':'*');f[q]=(f[q]||0)+1}
console.log(seed,'min',(s.frame/120).toFixed(1),'vivos',s.agents.length,'err',err,'\n ideias',JSON.stringify(d),'\n obras',JSON.stringify(f),'\n vAvg medio',(s.agents.reduce((v,a)=>v+(a.vAvg||0),0)/s.agents.length).toFixed(2));
for(const k in R)console.log('  ',k,typeof R[k]==='number'?R[k]:'vezes '+R[k].n+' max '+R[k].max.toFixed(2)+' >0: '+R[k].pos+' max(v-vAvg) '+R[k].raz.toFixed(2));
