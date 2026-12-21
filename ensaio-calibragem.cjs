'use strict';
// Ensaios exploratórios pelo Laboratório. Não altera as fontes do simulador.
const fs = require('node:fs');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const read = file => fs.readFileSync(file, 'utf8');
const add = (obj, key, value = 1) => obj[key] = (obj[key] || 0) + value;

if (isMainThread) {
  const order = read('build.ps1').match(/^\$order = (.*)$/m)[1].match(/[\w-]+\.js/g);
  const src = order.slice(order.indexOf('world.js'), order.indexOf('economy.js') + 1).map(read).join('\n;\n');
  const editor = read('editor.js');
  const presetBody = editor.split('activePreset=t.value;')[1].split('fundSettings.length=0')[0];
  const preset = Function('defaults', 'cfg', 't', presetBody + ';return cfg');
  const names = [...editor.match(/<select id="epreset">([\s\S]+?)<\/select>/)[1].matchAll(/value="([^"]+)"/g)].map(m => m[1]);
  const defaults = Function(src + ';return Economy.defaults')();
  const byName = Object.fromEntries(names.map(name => [name, preset(defaults, { seed: 'calibra' }, { value: name })]));
  const chosen = ['aid', 'commons', 'drought', 'free', 'market', 'property', 'scarce', 'war'];
  const cases = chosen.map(name => ({ label: name, cfg: byName[name] }));
  // A/B controls isolate recent modules on the same seed and initial scenario.
  for (const [flag, label] of [['agua', 'água'], ['fogueiras', 'fogueiras'], ['exercito', 'exército'], ['estado', 'Estado'], ['councils', 'conselhos']]) {
    cases.push({ label: `padrão_${label}_off`, cfg: { ...byName.free, [flag]: 0 } });
  }
  cases.push({ label: 'padrão_imprint_off', cfg: { ...byName.free, imprint: 0 } });
  const jobs = [];
  for (const c of cases) for (const seed of ['a1', 'h1', 'a2']) jobs.push({ label: c.label, cfg: { ...c.cfg, seed }, minutes: 80 });
  const out = `calibragem-${Date.now()}.jsonl`;
  console.log(`Arquivo=${out}; cenários=${cases.length}; partidas=${jobs.length}; sementes=a1,h1,a2; minutos=80`);
  const worker = new Worker(__filename, { workerData: src });
  let idx = 0;
  const next = () => {
    if (idx >= jobs.length) return worker.terminate();
    worker.postMessage(jobs[idx++]);
  };
  worker.on('message', result => {
    fs.appendFileSync(out, JSON.stringify(result) + '\n');
    console.log(`${result.label}\t${result.seed}\tpop=${result.pop}\tenergia<25=${result.lowEnergyPct.toFixed(3)}\tcaça=${result.hunts}\tabates=${result.kills}\tdomest=${result.tamed}\tinst=${result.devicesBuilt}\tágua=${result.wells||0}/${result.irrigation||0}\tfogueiras=${result.hearths||0}\tguerras=${result.wars||0}\terr=${result.errorMax.toExponential(2)}${result.error ? '\tERRO=' + result.error : ''}`);
    next();
  });
  worker.on('error', e => { console.error(e.stack); process.exitCode = 1; });
  next();
} else {
  const createLab = require('./lab.cjs');
  const { Economy, World } = Function(workerData + ';return {Economy,World}')();
  parentPort.on('message', job => {
    if (!job) return;
    const r = { label: job.label, seed: job.cfg.seed, minutes: job.minutes, errorMax: 0, lowEnergy: 0, personMinutes: 0,
      foodProduced: 0, violations: 0, hunts: 0, kills: 0, tamed: 0, inventions: 0, devicesBuilt: 0, planted: 0, harvested: 0,
      wells: 0, irrigation: 0, hearths: 0, wars: 0 };
    try {
      const lab = createLab(job.cfg);
      const s = lab.s;
      for (let m = 0; m < job.minutes; m++) {
        lab.rodar(1);
        const st = s.stats || {};
        r.foodProduced += st.foodProduced || 0;
        r.violations += st.violations || 0;
        r.personMinutes += s.agents.length;
        r.lowEnergy += s.agents.filter(a => a.energy < 25).length;
        r.errorMax = Math.max(r.errorMax, Math.abs(st.error || 0));
        for (const k of ['hunts', 'kills', 'tamed', 'inventions', 'devicesBuilt', 'planted', 'harvested']) r[k] += st[k] || 0;
      }
      r.pop = s.agents.length;
      r.deaths = s.all.filter(a => a.dead).length;
      r.lowEnergyPct = r.personMinutes ? r.lowEnergy / r.personMinutes : 0;
      r.wells = s.tot?.wells || s.tot?.well || 0;
      r.irrigation = s.tot?.canals || s.tot?.irrigation || s.tot?.ditches || 0;
      r.hearths = s.tot?.fireBuilt || s.tot?.hearths || s.hearths?.length || 0;
      r.wars = s.pol?.warsStarted || s.pol?.warLog?.length || s.pol?.wars?.length || 0;
      r.regimes = typeof Conselhos !== 'undefined' ? Conselhos.system(s) : null;
      r.roles = typeof Estratos !== 'undefined' ? Estratos.summary(s) : null;
      if (!Number.isFinite(r.errorMax)) throw new Error('Erro de conservação não finito');
    } catch (e) { r.error = e.stack; }
    parentPort.postMessage(r);
  });
}
