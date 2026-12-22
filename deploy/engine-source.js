'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const build = fs.readFileSync(path.join(ROOT, 'build.ps1'), 'utf8');
const orderLine = build.match(/^\$order = (.+)$/m)?.[1];
if (!orderLine) throw new Error('Não foi possível ler a ordem de módulos de build.ps1.');
const ordered = [...orderLine.matchAll(/'([^']+\.js)'/g)].map(match => match[1]);
const economy = ordered.indexOf('economy.js');
if (economy < 0) throw new Error('economy.js não está em build.ps1.');
const extras = fs.readdirSync(ROOT).filter(name => name.endsWith('.js') && !ordered.includes(name) && !name.endsWith('-prior.js')).sort();
const MODULES = [...ordered.slice(0, economy), ...extras, ...ordered.slice(economy)];

function scriptBundle() {
  return MODULES.filter(name => fs.existsSync(path.join(ROOT, name)))
    .map(name => `/* ---- ${name} ---- */\n${fs.readFileSync(path.join(ROOT, name), 'utf8')}\n;`)
    .join('\n');
}

function engineSource() {
  return MODULES.filter(name => fs.existsSync(path.join(ROOT, name)) && !['art.js', 'analysis.js', 'editor.js', 'guide.js', 'bancada.js', 'laboratorio.js', 'bateria.js', 'app.js'].includes(name))
    .map(name => `/* ---- ${name} ---- */\n${fs.readFileSync(path.join(ROOT, name), 'utf8')}\n;`)
    .join('\n');
}

module.exports = { ROOT, MODULES, engineSource, scriptBundle };
