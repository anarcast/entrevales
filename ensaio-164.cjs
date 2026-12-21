const fs = require('node:fs');
const crypto = require('node:crypto');
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');

function simulate({ source, seed, water, horseStudy }) {
  const horseEvents = { caca: 0, predador: 0, fome: 0, velhice: 0, domesticacao: 0 };
  const { World, Economy, Ferraria, Cavalaria } = Function('horseEvents', source +
    '; return { World, Economy, Ferraria, Cavalaria };')(horseEvents);
  const cfg = { ...Economy.defaults(), seed, agua: water };
  const world = World.make(cfg);
  cfg.population = Math.min(cfg.population, world.caves.length);
  const s = Economy.create(cfg, world, World.random(seed + 'sim'));
  const horseProbe = horseStudy && require('./ensaio-cavalos-169.cjs');
  const wild = horseStudy && { 0: horseProbe.countWild(world) };
  let sick = 0, maxError = 0, wells60 = 0;
  for (let minute = 1; minute <= (water ? 80 : 60); minute++) {
    Economy.step(s);
    if (horseStudy && [20,40,80].includes(minute)) wild[minute] = horseProbe.countWild(world);
    if (minute <= 60) sick += s.agents.filter(a => a.ills?.disenteria > 0).length;
    if (minute === 60) wells60 = s.tot?.watWells || 0;
    maxError = Math.max(maxError, Math.abs(s.stats.error));
  }
  const row = { seed, water, populationStart: cfg.population, sickMean60: sick / 60, wells60, maxError };
  if (horseStudy) Object.assign(row, { wild, horseEvents });
  if (water) {
    const smith = Ferraria.summary(s);
    const adults = s.agents.filter(a => a.adult).length;
    Object.assign(row, { smith, adults, smithiesPerAdult: adults ? smith.oficinas / adults : null,
      horses: Cavalaria.summary(s), horsesSlaughtered: s.probeHorseSlaughter || 0 });
  }
  return row;
}

async function main() {
  const order = fs.readFileSync('build.ps1', 'utf8').match(/^\$order = (.*)$/m)[1].match(/[\w-]+\.js/g);
  const files = order.slice(order.indexOf('world.js'), order.indexOf('economy.js') + 1);
  const original = files.map(f => fs.readFileSync(f, 'utf8')).join(';\n');
  const hash = crypto.createHash('sha256').update(original).digest('hex');
  const marker = "n.dead=true;n.cause='caça';got=min(free(),max(1,.6*n.meat))";
  if (original.split(marker).length !== 2) throw Error('Rever sonda de abate');
  let source = original.replace(marker, "if(n.species==='cavalo'&&!n.wild&&n.tamer!=null)s.probeHorseSlaughter=(s.probeHorseSlaughter||0)+1;" + marker);
  const horseStudy = process.argv.includes('--cavalos');
  if (horseStudy) source = require('./ensaio-cavalos-169.cjs').instrument(source);
  const arms = horseStudy ? [1] : [1,0];
  const jobs = ['terra','campo','rio','a1','h1','a2'].flatMap(seed => arms.map(water => ({ seed, water, horseStudy })));
  const rows = [];
  async function run() {
    while (jobs.length) {
      const job = jobs.shift();
      const row = await new Promise((resolve, reject) => {
        const w = new Worker(__filename, { workerData: { ...job, source } });
        w.once('message', resolve);
        w.once('error', reject);
        w.once('exit', code => { if (code) reject(Error('worker exit ' + code)); });
      });
      rows.push(row);
      console.log(row.seed, row.water, row.wells60, row.sickMean60.toFixed(2));
    }
  }
  await Promise.all(Array.from({ length: 4 }, run));
  rows.sort((a,b) => a.seed.localeCompare(b.seed) || b.water-a.water);
  const file = horseStudy ? 'resultados-169.json' : 'resultados-164.json';
  fs.writeFileSync(file, JSON.stringify({ hash, preset: 'Economy.defaults()', rows }, null, 2) + '\n');
}

if (isMainThread) main().catch(e => { console.error(e); process.exitCode = 1; });
else parentPort.postMessage(simulate(workerData));
