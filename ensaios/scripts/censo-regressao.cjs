/* Vigia de regressão R1-14. O censo completo fica em pasta temporária. */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const baselinePath = path.join(root, 'ensaios', 'censo-base.json');
const settings = { sementes: ['rio', 'campo'], minutos: 15, cfg: { population: 24, mapSize: 1 } };
const categories = ['acoes', 'pactos', 'marcos'];

function counts(results) {
  const out = Object.fromEntries(categories.map(key => [key, {}]));
  const add = (category, key, value) => {
    if (Number.isFinite(value) && value > 0) out[category][key] = (out[category][key] || 0) + value;
  };
  for (const r of results) {
    for (const [key, n] of Object.entries(r.inicios || {})) add('acoes', key, n);
    for (const [key, n] of Object.entries(r.assinados || {})) add('pactos', key, n);
    for (const key of Object.keys(r.marcos || {})) add('marcos', key, 1);
  }
  for (const key of categories) out[key] = Object.fromEntries(Object.entries(out[key]).sort(([a], [b]) => a.localeCompare(b)));
  return out;
}

function compare(before, after) {
  return categories.flatMap(category => Object.entries(before[category] || {})
    .filter(([key, n]) => n > 0 && !(after[category]?.[key] > 0))
    .map(([key, n]) => ({ category, key, before: n })));
}

function runSeed(seed, output, config, minutos, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, 'censo-mecanicas.cjs'), seed, String(minutos), output,
      'regressao', JSON.stringify(config), JSON.stringify(options)], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '', error = '';
    child.stdout.on('data', chunk => { log += chunk });
    child.stderr.on('data', chunk => { error += chunk });
    child.on('error', reject);
    child.on('close', code => {
      if (code !== 0) return reject(new Error(`${seed}: ${error || log || 'censo falhou'}`));
      process.stdout.write(log);
      try { resolve(JSON.parse(fs.readFileSync(output, 'utf8'))) } catch (e) { reject(e) }
    });
  });
}

async function run(config = settings, options = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'entrevales-censo-'));
  const files = config.sementes.map((_, i) => path.join(temp, `${i}.json`));
  try {
    const settled = await Promise.allSettled(config.sementes.map((seed, i) => runSeed(seed, files[i], config.cfg, config.minutos, options)));
    const failed = settled.find(r => r.status === 'rejected');
    if (failed) throw failed.reason;
    return settled.map(r => r.value);
  } finally {
    for (const file of files) if (fs.existsSync(file)) fs.unlinkSync(file);
    fs.rmdirSync(temp);
  }
}

function printWarnings(warnings) {
  if (!warnings.length) console.log('Censo: nenhuma mecânica da base desapareceu.');
  for (const { category, key, before } of warnings) {
    const message = `${category}/${key}: ${before} na base, 0 nas duas sementes atuais.`;
    console.log(`AVISO CENSO: ${message}`);
    if (process.env.GITHUB_ACTIONS === 'true') console.log(`::warning title=Censo de regressão::${message}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Censo de regressão\n\n${warnings.length ? warnings.map(w => `- ${w.category}/${w.key}: ${w.before} → 0`).join('\n') : 'Nenhuma mecânica da base desapareceu.'}\n`);
  }
}

async function main() {
  const start = Date.now();
  const record = process.argv.includes('--record');
  const base = record ? null : JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  const config = base?.settings || settings;
  const results = await run(config);
  const current = counts(results);
  if (record) {
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    fs.writeFileSync(baselinePath, JSON.stringify({ commit, settings: config, counts: current }, null, 2) + '\n');
    console.log(`Base gravada em ${baselinePath}`);
  } else printWarnings(compare(base.counts, current));
  for (const r of results) if (r.alertaContabil) console.warn(`AVISO CENSO: erro contábil ${r.semente}: ${r.errMax}`);
  console.log(`Censo total: ${((Date.now() - start) / 1000).toFixed(1)} s.`);
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1 });
module.exports = { settings, counts, compare, run, printWarnings };
