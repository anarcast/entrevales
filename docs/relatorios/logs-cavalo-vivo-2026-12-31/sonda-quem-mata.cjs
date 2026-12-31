const { spawnSync } = require('node:child_process');
const [sd, min] = process.argv.slice(2);
const T = "(s.tot??={})";
const trocas = [
 ["      n.dead=true;n.cause='caça';m.kills++;", "      if(n.species==='cavalo'&&!n.dead){const T=(s.tot??={});T.cvMataCaca=(T.cvMataCaca||0)+1}\n      n.dead=true;n.cause='caça';m.kills++;"],
 ["n.dead=true;n.cause='caça';s.acc.kills++;count(s,'kills');", "if(n.species==='cavalo'){const T=(s.tot??={});T.cvMataArco=(T.cvMataArco||0)+1}n.dead=true;n.cause='caça';s.acc.kills++;count(s,'kills');"],
 ["prey.dead=true;prey.cause='predação';", "if(prey.species==='cavalo'){const T=(s.tot??={});T.cvMataFera=(T.cvMataFera||0)+1}prey.dead=true;prey.cause='predação';"]
];
const out = 'C:/Users/Logus/SimuladorIAs/dados/cenarios/r162b/m-' + sd + '.json';
const r = spawnSync(process.execPath, ['C:/Users/Logus/OneDrive/Documentos/Simulador/ensaios/scripts/censo-mecanicas.cjs', sd, min, out, 'tf', '{}', JSON.stringify({ trocas })], { cwd: 'C:/Users/Logus/OneDrive/Documentos/Simulador', encoding: 'utf8', timeout: 1500000 });
console.log((r.stderr || '').split('\n').filter(l => /Error|at |trecho/.test(l)).join('|'));
const j = JSON.parse(require('fs').readFileSync(out, 'utf8')); const t=j.tot; console.log(sd, JSON.stringify(Object.fromEntries(Object.entries(t).filter(([k])=>k.startsWith('cv')))), 'err', j.errMax);