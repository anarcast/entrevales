'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {C}=require('./cenarios-mecanicas.cjs');
const dir=process.argv[2],seed=process.argv[3]||'rio',scenes=process.argv.slice(4);
if(!dir||!scenes.length||scenes.some(k=>!C[k]))throw Error('Uso: node ensaios/scripts/bateria-valor-projeto.cjs <pasta> <semente> <cenarios...>');
fs.mkdirSync(dir,{recursive:true});
async function main(){
  for(const scene of scenes)await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[path.join(__dirname,'cenarios-mecanicas.cjs'),scene,seed,dir,JSON.stringify({valorProjeto:1})],{stdio:'inherit'});
    child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(scene+' '+seed+' código '+code)));
  });
}
main().catch(e=>{console.error(e);process.exitCode=1});