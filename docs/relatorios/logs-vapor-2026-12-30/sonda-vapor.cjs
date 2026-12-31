'use strict';
// Sonda 9: caldeira pronta ao lado de cada abrigo, para exercitar o ramo do vapor (#49).
const { spawnSync } = require('node:child_process');
const wt = 'C:/Users/Logus/SimuladorIAs/claude2/vapor';
const semente = process.argv[2] || 'campo', min = process.argv[3] || '20', cfg = process.argv[4] || '{}';
const preparar = `s=>{
  const seen=new Set();
  for(const a of s.agents){ if(!a.adult||seen.has(a.cave))continue; seen.add(a.cave);
    const w={id:s.workSerial++,uid:'W'+s.workSerial,kind:'work',type:'caldeira',x:Math.round(a.cave.x+18),y:Math.round(a.cave.y+8),done:true,prog:{h:5},paid:{},level:0,hm:1,builders:new Map(),born:s.frame,style:0,orn:0,owner:a.id};
    s.works.push(w); a.cave.stock.w=(a.cave.stock.w||0)+6; s.acc.produced.w+=6; a.cave.stock.g=(a.cave.stock.g||0)+8; s.acc.produced.g+=8; a.cave.stock.s=(a.cave.stock.s||0)+3; s.acc.produced.s+=3; a.designs.add('fornalha'); a.designs.add('caldeira'); }
  const r=Motor.Technic.recipe(s,'moer',['g','s'],null,true); if(r)for(const a of s.agents)if(a.adult)Motor.Technic.learn(s,a,r,null,true);
}`;
const op = { preparar };
const r = spawnSync(process.execPath, [wt + '/ensaios/scripts/censo-mecanicas.cjs', semente, min, 'C:/Users/Logus/SimuladorIAs/dados/cenarios/vapor-' + semente + '-' + (cfg === '{}' ? 'on' : 'off') + '.json', 'vp', cfg, JSON.stringify(op)], { cwd: wt, encoding: 'utf8', timeout: 900000 });
console.log((r.stderr || '').split('\n').filter(l => !/Experimental|trace-warn/.test(l)).join('\n').slice(0, 600));
console.log(r.stdout.trim());
