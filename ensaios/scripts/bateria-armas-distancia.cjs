'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{spawn}=require('node:child_process');
const {engineSource}=require('../../deploy/engine-source');
const seeds=['rio','campo','terra','a1','a2','a3','a4','a5'];
const minutes=12;
function single(seed,enabled,file,mode='fase1'){
  const scope={console,Math,Map,Set,Date,Uint8Array,Float32Array,Float64Array,Int32Array,ArrayBuffer,Blob,URL,TextEncoder,TextDecoder};
  vm.createContext(scope);vm.runInContext(engineSource()+'\n;globalThis.e={World,Economy};',scope);
  const {World,Economy:E}=scope.e;
  const cfg={...E.defaults(),seed,population:24,mapSize:1,funds:4,armasDistancia:mode==='fase1'?enabled:1,armasCorpo:mode==='fase2'?enabled:mode==='mira'?1:0,miraMovimento:mode.startsWith('mira')?enabled:0};
  const s=E.create(cfg,World.make(cfg),World.random(seed+'sim'));E.bind(s);
  const initial={bow:0,dart:0};
  // Mesma dotação física e de munição nos dois braços, via contabilidade real.
  let i=0;for(const a of s.agents.filter(a=>a.adult)){
    const bow=i++%2===0,k=bow?'ar':'dd',ammo=bow?'bow':'dart',q=bow?5:2;
    for(const [good,n] of [[k,1],['w',2],['s',.5]]){a.stock[good]+=n;s.acc.produced[good]+=n}
    a.municao={[ammo]:q};initial[ammo]+=q;
  }
  let meat=0;const emit=s.emit;
  s.emit=(type,id,text,n,...other)=>{if(type==='hunt'&&n>0)meat+=n;return emit(type,id,text,n,...other)};
  const deaths={},series=[];let errMax=0,hunts=0,kills=0;
  for(let m=0;m<minutes;m++){
    E.step(s);const x=s.stats;errMax=Math.max(errMax,Math.abs(x.error||0));hunts+=x.hunts||0;kills+=x.kills||0;
    for(const [cause,n] of Object.entries(x.deathCauses||{}))deaths[cause]=(deaths[cause]||0)+n;
    series.push({minute:s.tick,pop:s.agents.filter(a=>!a.dead).length,hungry:s.agents.filter(a=>!a.dead&&a.energy<35).length,energy:s.agents.filter(a=>!a.dead).reduce((n,a)=>n+a.energy,0)});
    if(!series.at(-1).pop)break;
  }
  const tot=s.tot||{},ammo={};
  for(const k of ['bow','dart']){
    const remaining=s.all.reduce((n,a)=>n+(a?.municao?.[k]||0),0),flying=(s.rangedShots||[]).filter(p=>p.k===k).length,piles=k==='dart'?(s.rangedPiles||[]).filter(p=>p.kind==='dart').reduce((n,p)=>n+p.amount,0):0;
    const made=tot['municaoFabricada_'+k]||0,lost=tot['municaoPerdida_'+k]||0;
    ammo[k]={initial:initial[k],made,lost,remaining,flying,piles,residual:initial[k]+made-lost-remaining-flying-piles};
  }
  const result={seed,enabled,mode,minutes:s.tick,meat,hunts,kills,deaths,series,errMax,ammo,shots:tot.tiros||0,hits:tot.tirosAcertos||0,distance:Object.fromEntries(Object.entries(tot).filter(([k])=>/^tiros(?:Acertos)?Dist_/.test(k)))};
  fs.writeFileSync(file,JSON.stringify(result,null,2));
  console.log(seed,enabled?'distancia':'base',s.tick+'min','carne='+meat.toFixed(2),'tiros='+result.shots,'err='+errMax.toExponential(2),'ammo='+ammo.bow.residual+'/'+ammo.dart.residual);
}
async function main(dir,mode){
  fs.mkdirSync(dir,{recursive:true});
  for(const seed of seeds)await Promise.all([0,1].map(enabled=>{
    const file=path.join(dir,seed+'-'+enabled+'.json');
    if(fs.existsSync(file))return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const child=spawn(process.execPath,[__filename,'single',seed,String(enabled),file,mode],{stdio:'inherit'});
      child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(seed+' '+enabled+' código '+code)));
    });
  }));
}
if(process.argv[2]==='single')single(process.argv[3],Number(process.argv[4]),process.argv[5],process.argv[6]||'fase1');
else if(process.argv[2])main(process.argv[2],process.argv[3]||'fase1').catch(e=>{console.error(e);process.exitCode=1});
else throw Error('Uso: node ensaios/scripts/bateria-armas-distancia.cjs <pasta>');