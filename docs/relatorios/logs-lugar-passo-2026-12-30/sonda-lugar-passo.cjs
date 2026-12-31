const { spawnSync } = require('node:child_process');
const [tag, cfg] = process.argv.slice(2);
const prep = "s=>{const ad=s.agents.filter(a=>a.adult&&!a.dead);const caves=new Set();let n=0;for(const a of ad){if(caves.has(a.cave)||n>=4)continue;caves.add(a.cave);n++;a.cave.stock.z=(a.cave.stock.z||0)+3;s.acc.produced.z+=3;const b=ad.find(x=>x!==a&&x.cave===a.cave)||a;Motor.Health.expose(s,b,'febre',2);}const a0=ad[0];s.tot=s.tot||{};s.tot.sd_f_vazio=Motor.Lugares.passo(s,a0,'tratar',{x:-9999,y:-9999});s.tot.sd_f_perto=Motor.Lugares.passo(s,a0,'tratar',a0.cave);}";
const out = 'C:/Users/Logus/SimuladorIAs/dados/cenarios/r768/lp-' + tag + '.json';
const r = spawnSync(process.execPath, ['C:/Users/Logus/SimuladorIAs/claude2/lugar-passo/ensaios/scripts/censo-mecanicas.cjs', 'campo', '10', out, 'lp' + tag, cfg, JSON.stringify({ preparar: prep, trocas: [['var Lugares = (() => {','const Lugares = (() => {']] })], { cwd: 'C:/Users/Logus/SimuladorIAs/claude2/lugar-passo', encoding: 'utf8', timeout: 900000 });
console.log(r.stdout.trim(), (r.stderr || '').split('\n').filter(l => /Error|at /.test(l)).join('|'));
const j = JSON.parse(require('fs').readFileSync(out, 'utf8'));
console.log(tag, 'f_vazio', j.tot.sd_f_vazio, 'f_perto', j.tot.sd_f_perto, 'abreviado', j.tot.lugarTratarAbreviado, 'poupado', j.tot.lugarTratarPoupado, 'err', j.errMax, 'treat', JSON.stringify(j.inicios?.treat));