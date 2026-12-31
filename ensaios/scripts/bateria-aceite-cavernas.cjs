'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const out=process.argv[2],seeds=process.argv.slice(3);
if(!out||!seeds.length)throw Error('Uso: node ensaios/scripts/bateria-aceite-cavernas.cjs <pasta> <semente...>');
fs.mkdirSync(out,{recursive:true});
const arms=[{name:'CV-base',cfg:{cavernasEscassas:0,cavernaPosse:0}},{name:'CV-combinada',cfg:{cavernasEscassas:1,cavernaPosse:1}}];
function run(seed,arm){
  return new Promise((resolve,reject)=>{
    const p=spawn(process.execPath,[path.join(__dirname,'censo-mecanicas.cjs'),seed,'60',path.join(out,arm.name+'-'+seed+'.json'),arm.name,JSON.stringify(arm.cfg)],{stdio:'inherit'});
    p.on('error',reject);p.on('exit',code=>code===0?resolve():reject(Error(seed+' '+arm.name+' código '+code)));
  });
}
async function main(){
  for(const seed of seeds)await Promise.all(arms.map(arm=>run(seed,arm)));
}
main().catch(e=>{console.error(e);process.exitCode=1});