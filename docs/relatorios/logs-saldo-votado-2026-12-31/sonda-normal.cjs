const { spawnSync } = require('node:child_process');
const [sd, min, tag, cfg] = process.argv.slice(2);
const out = 'C:/Users/Logus/SimuladorIAs/dados/cenarios/r716/' + sd + '-' + tag + '.json';
const r = spawnSync(process.execPath, ['C:/Users/Logus/SimuladorIAs/claude2/saldo-votado/ensaios/scripts/censo-mecanicas.cjs', sd, min, out, 'sv' + tag, cfg], { cwd: 'C:/Users/Logus/SimuladorIAs/claude2/saldo-votado', encoding: 'utf8', timeout: 1500000 });
console.log((r.stderr || '').split('\n').filter(l => /Error|at /.test(l)).join('|'));
const j = JSON.parse(require('fs').readFileSync(out, 'utf8'));
console.log(sd, tag, JSON.stringify(Object.fromEntries(Object.entries(j.tot).filter(([k])=>/^saldo|^fichas/.test(k)))), 'chaves', Object.keys(j.tot).length, 'soma', Object.values(j.tot).reduce((v,x)=>v+(+x||0),0).toFixed(4), 'err', j.errMax);