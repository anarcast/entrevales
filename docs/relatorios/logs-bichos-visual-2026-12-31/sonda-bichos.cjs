const { spawnSync } = require('node:child_process');
const [sd, min] = process.argv.slice(2);
const prep = "s=>{s.visualOn=true;s.tot??={};s.tot.visFera=0;s.tot.visGolpe=0;const o=s.visual;s.visual=(t,d)=>{if(t==='golpe'){s.tot.visGolpe++;if(d.motivo==='fera')s.tot.visFera++}o(t,d)}}";
const out = 'C:/Users/Logus/SimuladorIAs/dados/cenarios/r674-' + sd + '.json';
const r = spawnSync(process.execPath, ['C:/Users/Logus/SimuladorIAs/claude2/bichos-visual/ensaios/scripts/censo-mecanicas.cjs', sd, min, out, 'bv', '{}', JSON.stringify({ preparar: prep })], { cwd: 'C:/Users/Logus/SimuladorIAs/claude2/bichos-visual', encoding: 'utf8', timeout: 1500000 });
console.log(r.stdout.trim(), (r.stderr || '').split('\n').filter(l => /Error|at /.test(l)).join('|'));
const j = JSON.parse(require('fs').readFileSync(out, 'utf8')); console.log(sd, 'visFera', j.tot.visFera, 'visGolpe', j.tot.visGolpe, 'err', j.errMax);