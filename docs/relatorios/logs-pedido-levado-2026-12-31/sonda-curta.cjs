const { spawnSync } = require('node:child_process');
const [sd, min, tag, cfg] = process.argv.slice(2);
const alvo = "      if(ms.length>=2&&(trialMode?planKeys.length>0:C.regime==='plano'))";
const trocas = [[alvo, "      if(s.frame>3*120&&ms.length>=2)C.regime='plano';\n" + alvo]];
const out = 'C:/Users/Logus/SimuladorIAs/dados/cenarios/r724/' + sd + '-' + tag + '.json';
const r = spawnSync(process.execPath, ['C:/Users/Logus/SimuladorIAs/claude2/pedido-levado/ensaios/scripts/censo-mecanicas.cjs', sd, min, out, 'sv' + tag, cfg, JSON.stringify({ trocas })], { cwd: 'C:/Users/Logus/SimuladorIAs/claude2/pedido-levado', encoding: 'utf8', timeout: 1500000 });
console.log((r.stderr || '').split('\n').filter(l => /Error|at /.test(l)).join('|'));
const j = JSON.parse(require('fs').readFileSync(out, 'utf8'));
console.log(sd, tag, JSON.stringify(Object.fromEntries(Object.entries(j.tot).filter(([k])=>/^pedido|^relatoPlanos$/.test(k)))), 'chaves', Object.keys(j.tot).length, 'soma', Object.values(j.tot).reduce((v,x)=>v+(+x||0),0).toFixed(4), 'err', j.errMax);