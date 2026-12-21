'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parentPort } = require('node:worker_threads');

const ROOT = path.resolve(__dirname, '..');
const MODULES = [
  'sprites.js', 'props.js', 'world.js', 'nature.js', 'life.js', 'social.js',
  'conduct.js', 'polity.js', 'lang.js', 'cond.js', 'technic.js', 'climate.js',
  'agro.js', 'health.js', 'cuisine.js', 'works.js', 'claims.js', 'lands.js',
  'planejamento.js', 'registro.js', 'estado.js', 'exercito.js', 'fogueiras.js',
  'agua.js', 'urbano.js', 'cavalaria.js', 'ferraria.js', 'pluviometro.js',
  'genome.js', 'regras.js', 'oficios.js', 'estratos.js', 'reify.js', 'knowledge.js',
  'moral.js', 'relig.js', 'ideology.js', 'conselhos.js', 'marcos.js', 'economy.js'
];

const source = MODULES.map(file => fs.readFileSync(path.join(ROOT, file), 'utf8')).join('\n;\n');
const sandbox = {
  console,
  Math,
  Map,
  Set,
  Date,
  Uint8Array,
  Float32Array,
  Float64Array,
  Int32Array,
  ArrayBuffer,
  Blob,
  URL,
  TextEncoder,
  TextDecoder
};
vm.createContext(sandbox);
vm.runInContext(source + '\n;globalThis.__liveEngine={World,Economy};', sandbox, { timeout: 30000 });

const { World, Economy } = sandbox.__liveEngine;
const CONFIG = {
  ...Economy.defaults(),
  seed: 'a1',
  population: 16,
  funds: 4,
  mapSize: 1
};

const world = World.make(CONFIG);
const simulation = Economy.create(CONFIG, world, World.random(CONFIG.seed + 'sim'));
const bootedAt = new Date().toISOString();
let sequence = 0;
let running = true;

function rounded(value, digits = 1) {
  return Number.isFinite(value) ? Number(value.toFixed(digits)) : 0;
}

function snapshot() {
  const agents = simulation.agents.filter(agent => !agent.dead).map(agent => ({
    id: agent.id,
    x: rounded(agent.x, 0),
    y: rounded(agent.y, 0),
    energy: rounded(agent.energy),
    group: agent.group,
    adult: !!agent.adult,
    task: agent.task?.kind || 'rest'
  }));
  const events = (simulation.events || []).slice(-10).map(event => ({
    tick: event.tick,
    frame: event.frame ?? event.tick * 120,
    type: event.type,
    text: String(event.text || '').slice(0, 180)
  }));

  return {
    sequence,
    bootedAt,
    tick: simulation.tick,
    frame: simulation.frame,
    width: world.w,
    height: world.h,
    river: Array.from({ length: 90 }, (_, index) => {
      const y = Math.round(index * world.h / 89);
      return { y, x: rounded(world.river(y), 0), width: rounded(world.size(y), 0) };
    }),
    trees: world.trees.filter(tree => !tree.removed).map(tree => ({ x: rounded(tree.x, 0), y: rounded(tree.y, 0), fruit: tree.type === 'fruit' })),
    caves: world.caves.map(cave => ({ x: rounded(cave.x, 0), y: rounded(cave.y, 0) })),
    workSites: (simulation.works || []).filter(work => !work.dead).map(work => ({ x: rounded(work.x, 0), y: rounded(work.y, 0), done: !!work.done, type: work.type })),
    population: agents.length,
    adults: agents.filter(agent => agent.adult).length,
    groups: simulation.groups.length,
    pacts: simulation.pacts.filter(pact => !pact.dead && !pact.ended).length,
    fires: simulation.fires.length,
    works: (simulation.works || []).filter(work => work.done && !work.dead).length,
    funds: world.funds.filter(fund => fund.built).length,
    error: rounded(simulation.stats?.error || 0, 12),
    agents,
    events
  };
}

function step() {
  if (!running) return;
  const started = Date.now();
  try {
    Economy.step(simulation);
    sequence++;
    parentPort.postMessage({ type: 'snapshot', snapshot: snapshot() });
  } catch (error) {
    running = false;
    parentPort.postMessage({ type: 'error', message: error.stack || error.message });
    return;
  }
  const duration = Date.now() - started;
  setTimeout(step, Math.max(0, 500 - duration));
}

parentPort.postMessage({ type: 'snapshot', snapshot: snapshot() });
setTimeout(step, 500);
