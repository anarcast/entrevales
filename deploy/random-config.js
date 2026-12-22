'use strict';

const { randomBytes } = require('node:crypto');

const MULTIPLIERS = [
  'growth', 'prodF', 'prodW', 'prodK', 'prodS', 'prodG', 'hunting', 'wild', 'docile',
  'fertility', 'utility', 'disutility', 'crowding', 'collective', 'altruism', 'pressure',
  'gossip', 'punishment', 'fecundity', 'mortality', 'nightDanger', 'fireSpread', 'drift',
  'conformity', 'diversity', 'learning', 'specialization', 'innovation', 'ecology',
  'war', 'institutions', 'langDrift', 'climate', 'disease', 'cuisine'
];
const STRATEGIES = ['coop', 'fraud', 'loyal', 'copy', 'trade', 'claim', 'explore', 'invent', 'discipline'];
const ADAPTATIONS = ['cold', 'heat', 'wet', 'alt'];
const FRACTIONS = new Set(['aid', 'give', 'deposit', 'guard', 'tribute', 'rent', 'care', 'fundcap', 'fundmin']);
const HIDDEN_RULES = new Set(['composed', 'access', 'property']);

function randomConfig(defaults, randomForSeed, ruleNames, seed = randomBytes(12).toString('hex')) {
  const rng = randomForSeed(seed + 'config');
  const range = (min, max) => Math.round((min + (max - min) * rng()) * 100) / 100;
  const integer = (min, max) => min + Math.floor(rng() * (max - min + 1));
  const choose = values => values[integer(0, values.length - 1)];
  const values = keys => Object.fromEntries(keys.map(key => [key, range(0, 1)]));
  const config = {
    ...defaults,
    seed,
    // Keep generation and per-frame work affordable on the shared Render instance.
    population: integer(8, 64),
    funds: integer(1, 10),
    mapSize: Math.round(range(1, 2.6) * 10) / 10,
    scarcityF: range(0, .95),
    scarcityW: range(0, .95),
    scarcityS: range(0, .95),
    spoilage: range(0, .35),
    rho: range(.05, .95),
    pyramid: range(0, 1),
    trail: integer(20, 600),
    languages: integer(1, 8),
    evolve: rng() < .85
  };
  for (const key of MULTIPLIERS) config[key] = range(.2, 3);

  const availableRules = ruleNames.filter(name => !HIDDEN_RULES.has(name));
  function terms(max) {
    const candidates = [...availableRules];
    const result = [];
    const count = integer(0, Math.min(max, candidates.length));
    for (let i = 0; i < count; i++) {
      const action = candidates.splice(integer(0, candidates.length - 1), 1)[0];
      const term = {
        when: 'always',
        action,
        resource: ['give', 'deposit'].includes(action) ? choose(['all', 'food', 'f', 'g', 'm', 'w', 's']) : 'all',
        fund: -1,
        frac: FRACTIONS.has(action) ? range(.05, .8) : 0
      };
      if (rng() < .4) term.cond = { join: 'all', items: [{ f: 'comida', cmp: choose(['<', '>']), v: integer(1, 6) }] };
      result.push(term);
    }
    return result;
  }

  function shares(count, total) {
    const weights = Array.from({ length: count }, () => range(.2, 1));
    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map(weight => Math.floor(100 * total * weight / sum) / 100);
  }

  config.terms = terms(5);
  config.groups = shares(integer(0, 4), range(.3, 1)).map((share, index) => ({
    name: 'Grupo ' + (index + 1), share, culture: Array.from({ length: 6 }, () => range(0, 1)),
    claim: range(0, 1), fraud: range(0, 1), terms: terms(4)
  }));
  config.profiles = shares(integer(0, 4), range(.3, 1)).map((share, index) => ({
    name: 'Perfil ' + (index + 1), share, ...values(STRATEGIES),
    ...(rng() < .5 ? { boldness: range(0, 1) } : {}),
    ...(rng() < .5 ? { initialFood: range(0, 8) } : {}),
    ...(rng() < .5 ? { adapt: values(ADAPTATIONS) } : {})
  }));
  config.spawns = shares(integer(0, 4), range(.2, .9)).map((share, index) => {
    const group = index < config.groups.length && rng() < .5 ? index : -1;
    const profile = index < config.profiles.length && rng() < .5 ? index : -1;
    return {
      x: range(.05, .95), y: range(.05, .95),
      share: Math.min(share, group < 0 ? 1 : config.groups[group].share, profile < 0 ? 1 : config.profiles[profile].share),
      group, profile, ...(rng() < .5 ? { adapt: values(ADAPTATIONS) } : {})
    };
  });
  return config;
}

module.exports = { randomConfig };