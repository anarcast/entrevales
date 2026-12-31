// Mede pactos assinados, compostos, mal-entendidos, disputas e nível de fala a cada 10 min (#506, #511). Da raiz: node ensaios/scripts/medir-pactos-fala.cjs <semente> <minutos>
const vm = require('node:vm'), path = require('node:path');
const [, , semente, minutos] = process.argv;
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const M = vm.runInThisContext('(function(){' + engineSource() + '\n;return {World,Economy,Lang}})()'), { World, Economy: E, Lang } = M;
const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim'));
const vistos = new Set(); let compostos = 0, compostosVistos = new Set();
let ult = 0, censo = 0, mal = 0;
for (let f = 1; f <= +minutos * 120; f++) {
  E.advance(s);
  if (f % 120 === 0) for (const p of s.pacts) if (p.id > ult) { ult = p.id; censo++; if (p.misunderstood) mal++ }
  if (f % 20 === 0) for (const p of s.pacts) if (!p.misunderstood && !compostosVistos.has(p) && ((p.ta?.length || p.termsA?.length || 0) > 1 || (p.tb?.length || p.termsB?.length || 0) > 1 || (p.clauses?.length || 0) > 2)) { compostosVistos.add(p); compostos++ }
  if (f % 1200 === 0) {
    const vivos = s.agents.filter(a => !a.dead), nivel = vivos.reduce((v, a) => v + Lang.level(s, a), 0) / vivos.length;
    console.log(JSON.stringify({ semente, min: f / 120, vivos: vivos.length, assinados: s.pactSerial, censo, censoMal: mal, compostos, mal: s.tot?.malEntendidos || 0, disputas: s.tot?.malEntendidoDisputas || 0, nivel: +nivel.toFixed(2) }));
  }
}
const p = s.pacts.find(p => !p.misunderstood); console.log('chaves-de-pacto', p ? Object.keys(p).join(',') : 'nenhum');
