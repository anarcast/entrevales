'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function create(over={}){
  const order=read('build.ps1').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
  const files=order.slice(order.indexOf('world.js'),order.indexOf('economy.js')+1);
  const {Economy,World,Laboratorio}=Function([...files,'laboratorio.js'].map(read).join(';\n')+'\nreturn {Economy,World,Laboratorio}')();
  let s;
  const lab=Laboratorio({state:()=>s,pause(){},refresh(){},reset(cfg){
    const w=World.make(cfg);cfg.population=Math.min(cfg.population,w.caves.length);
    s=Economy.create(cfg,w,World.random(cfg.seed+'sim'));
  }});
  lab.novo({seed:'a1',...over});return lab;
}
module.exports=create;
if(require.main===module){
  const lab=create(),args=process.argv.slice(2);
  const run=line=>{const out=lab.exec(line);console.dir(out,{depth:4,maxArrayLength:150})};
  if(args.length){for(const line of args)run(line)}
  else{
    const rl=require('node:readline').createInterface({input:process.stdin,output:process.stdout,prompt:'Lab > '});
    rl.on('line',line=>{
      if(line==='sair')return rl.close();
      try{run(line)}catch(e){console.error(e.message);process.exitCode=1}
      rl.prompt();
    });rl.prompt();
  }
}
