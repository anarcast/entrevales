/* MV-11 a MV-13: compara a mesma semente com e sem a visão. Da raiz: node ensaios/scripts/ensaio-visao.cjs <semente> <minutos> [cfg.visao, padrão 2] */
'use strict';
const vm = require('node:vm'), path = require('node:path'), F = require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource(), { World, Economy: E } = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy}})()');
const [, , seed = 's15', min = '10', visao = '2'] = process.argv, cfg = { ...E.defaults(), seed, mundo: 2, visao: +visao }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(seed + 'sim')); let erro = 0; for (let f = 1; f <= +min * 120; f++) { E.advance(s); if (s.frame % 120 === 0) erro = Math.max(erro, Math.abs(s.stats.error || 0)) }
const causas = {}; for (const a of s.all) if (a.dead) causas[a.cause || '?'] = (causas[a.cause || '?'] || 0) + 1; // s.stats.deaths zera a cada minuto: conta-se por quem morreu
console.log(seed, min + ' min', 'visão', visao, 'vivos', s.agents.length, 'mortes', JSON.stringify(causas), 'energia', Math.round(s.agents.reduce((v, a) => v + a.energy, 0) / s.agents.length), 'erro de conta', erro.toExponential(1));
console.log(JSON.stringify(Object.fromEntries(Object.entries(s.tot).filter(([k]) => k.startsWith('ve_')))));
