/* MV-20: desmatar em cima se sente embaixo? Mesma semente, com a mata das encostas inteira e com ela arrancada. Pouca gente, para medir só o chão.
   Da raiz: node ensaios/scripts/ensaio-encosta.cjs <semente> <minutos, padrão 36> <arrancar: 0 ou 1> */
'use strict';
const vm = require('node:vm'), path = require('node:path'), F = require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource(), { World, Economy: E } = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy}})()');
const [, , seed = 's2', min = '36', arranca = '0'] = process.argv, cfg = { ...E.defaults(), seed, mundo: 2, population: 4 }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim'));
const enc = W.cells.filter(c => c.arable && s.solo.baixo.get(c.id)), nu = () => { for (const c of enc) { c.moita = 0; c.copa = 0; c.veg = 0; for (const t of c.arvs || []) if (!t.removed) { t.removed = true; t.removedAt = s.frame; t.stock = 0 } } };
const soma = () => W.cells.reduce((v, c) => v + c.base, 0) + [...s.solo.leito.values()].reduce((v, x) => v + x, 0), f0 = soma(), fe = () => (enc.reduce((v, c) => v + c.base, 0) / enc.length).toFixed(3), a0 = fe();
while (s.frame < +min * 120) { if (+arranca && s.frame % 120 === 0) nu(); E.advance(s); } const T = s.tot, g = k => (T['en_' + k] || 0);
console.log(seed, +arranca ? 'encosta pelada' : 'encosta com mata', 'lotes de encosta', enc.length, 'fertilidade deles', a0, '→', fe(), 'levou', g('levou').toFixed(2), 'no rio', g('noRio').toFixed(2), 'rachou', g('rachou'), 'deslizou', g('deslizou'), 'avalanches', g('avalanches'), 'cheias', T.est_cheias || 0, 'erro da conta', Math.abs(soma() - f0).toExponential(1), 'lama da cheia', T.est_lamaFertil || 0);
