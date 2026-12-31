'use strict';
const { spawnSync } = require('node:child_process');
const wt = 'C:/Users/Logus/SimuladorIAs/claude2/fundo-resto';
const preparar = `s=>{
  const ad=s.agents.filter(a=>a.adult&&!a.dead).slice(0,3);
  const f={id:99,x:ad[0].x,y:ad[0].y,stock:s.econ.bag()}; for(const a of ad){a.x=f.x+20;a.y=f.y;}
  f.depositors=new Map([[ad[0].id,3],[ad[1].id,1]]); ad[2].fund=f.id;
  f.stock.f=9; f.stock.w=4; s.acc.produced.f+=9; s.acc.produced.w+=4;
  const E=s.econ, tot=()=>s.agents.reduce((n,a)=>n+(a.stock.f||0)+(a.stock.w||0),0)+(f.stock.f||0)+(f.stock.w||0);
  const antes=tot(); const mods=Motor.FundoGrupo||Motor.Fundogrupo||null;
  const dado=mods?mods.partilha(s,f):-1; const depois=tot();
  Object.assign(s.tot,{sr_antes:antes,sr_depois:depois,sr_dado:dado,sr_sobra:(f.stock.f||0)+(f.stock.w||0),sr_a0:(ad[0].stock.f||0),sr_a1:(ad[1].stock.f||0),sr_a2:(ad[2].stock.f||0),sr_mod:mods?1:0});
}`;
const r = spawnSync(process.execPath, [wt + '/ensaios/scripts/censo-mecanicas.cjs', 'campo', '3', 'C:/Users/Logus/SimuladorIAs/dados/cenarios/fundo-resto.json', 'fr', '{}', JSON.stringify({ preparar })], { cwd: wt, encoding: 'utf8', timeout: 600000 });
console.log((r.stderr || '').split('\n').filter(l => !/Experimental|trace-warn/.test(l)).join('\n').slice(0, 600)); console.log(r.stdout.trim());
const j = JSON.parse(require('fs').readFileSync('C:/Users/Logus/SimuladorIAs/dados/cenarios/fundo-resto.json', 'utf8')); console.log(Object.entries(j.tot).filter(([k])=>k.startsWith('sr_')).map(([k,v])=>k+'='+v).join(' '),'err',j.errMax);