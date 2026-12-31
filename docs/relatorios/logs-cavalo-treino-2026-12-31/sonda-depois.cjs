const { spawnSync } = require('node:child_process');
const [sd, min] = process.argv.slice(2);
const trocas = [
 ["      if(!mine(s,a,h)||(h.train||0)>=1||dist(a,h)>700)continue;", "      {const T=(s.tot??={});T.ct_ve=(T.ct_ve||0)+1;if(!mine(s,a,h))T.ct_naoMeu=(T.ct_naoMeu||0)+1;else if(dist(a,h)>700)T.ct_longe=(T.ct_longe||0)+1;else T.ct_passa=(T.ct_passa||0)+1}\n      if(!mine(s,a,h)||(h.train||0)>=1||dist(a,h)>700)continue;"],
 ["      if(grain<.4)continue;", "      if(grain<.4){const T=(s.tot??={});T.ct_semGrao=(T.ct_semGrao||0)+1}\n      if(grain<.4)continue;"],
 ["      ctx.consider({kind:'trainhorse',site:h,t:.5},v);", "      {const T=(s.tot??={});T.ct_cons=(T.ct_cons||0)+1;T.ct_vmax=Math.max(T.ct_vmax??-99,v);T.ct_vmin=Math.min(T.ct_vmin??99,v)}\n      ctx.consider({kind:'trainhorse',site:h,t:.5},v);"]
];
const out = 'C:/Users/Logus/SimuladorIAs/dados/cenarios/r162b/tv-' + sd + '.json';
const r = spawnSync(process.execPath, ['C:/Users/Logus/SimuladorIAs/claude2/cavalo-treino/ensaios/scripts/censo-mecanicas.cjs', sd, min, out, 'ct', '{}', JSON.stringify({ trocas })], { cwd: 'C:/Users/Logus/SimuladorIAs/claude2/cavalo-treino', encoding: 'utf8', timeout: 1500000 });
console.log((r.stderr || '').split('\n').filter(l => /Error|at |trecho/.test(l)).join('|'));
const j = JSON.parse(require('fs').readFileSync(out, 'utf8')); const t=j.tot; console.log(sd, JSON.stringify(Object.fromEntries(Object.entries(t).filter(([k])=>k.startsWith('ct_')||k.startsWith('hor')))), 'acao', JSON.stringify(j.acao?.trainhorse), 'err', j.errMax);