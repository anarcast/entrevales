'use strict';
// Quanto uma casa rende (#397): partida igual, com ou sem uma casa de graça em cada abrigo. Uso: node ensaios/scripts/medir-teto-gratis.cjs <semente> <minutos> <0|palhoca|taipa|sobrado>
const vm=require('node:vm'),{engineSource}=require(process.cwd()+'/deploy/engine-source');
const g={console,Math,Map,Set,Date,Uint8Array,Float32Array,Float64Array,Int32Array,ArrayBuffer,Blob,URL,TextEncoder,TextDecoder,structuredClone};vm.createContext(g);
vm.runInContext(engineSource()+'\n;globalThis.e={World,Economy,Works};',g);const {World,Economy:E,Works}=g.e;
const [,,seed,mins,tipo]=process.argv,cfg={...E.defaults(),seed},W=World.make(cfg);cfg.population=Math.min(cfg.population,W.lugares||cfg.population);const s=E.create(cfg,W,World.random(seed+'sim')),t0=Date.now();let L=0,n=0,F=0,gr=0,en=0;
const poe=()=>{if(tipo==='0')return;const C=new Set(s.agents.filter(a=>!a.dead&&a.cave).map(a=>a.cave));for(const c of C)if(!s.works.some(w=>w.home===c&&w.type===tipo)){const w=Works.make(s,tipo,c.x+18,c.y+14,{home:c,owner:-1,done:true})}};
for(let i=1;i<=mins*120;i++){if(i%120===1)poe();E.advance(s);if(i%120===0){const V=s.agents.filter(a=>!a.dead);n+=V.length;L+=s.stats.thermalLoss||0;F+=V.filter(a=>a.energy<40).length;gr+=V.filter(a=>a.ills?.gripe).length;en+=V.reduce((v,a)=>v+a.energy,0)}if(Date.now()-t0>200e3)break}
console.log(seed,tipo,'min',s.frame/120|0,'vivos',s.agents.filter(a=>!a.dead).length,'| energia perdida ao frio por pessoa-min',(L/n).toFixed(3),'= comida',(L/n/34).toFixed(4),'| fome',(100*F/n).toFixed(1)+'%','gripe',(100*gr/n).toFixed(1)+'%','energia média',(en/n).toFixed(1));
