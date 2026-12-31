/* MV-7: onde o povo começa tem água doce, comida de dois tipos, lenha e chão plano a menos de 500 px? Da raiz: node ensaios/scripts/medida-comeco-justo.cjs <de> <ate> */
'use strict';
const vm = require('node:vm'), path = require('node:path'), fs = require('node:fs'), raiz = path.join(__dirname, '..', '..'), fonte = ['world', 'mundo-altura', 'mundo-agua', 'mundo-bioma'].map(f => fs.readFileSync(path.join(raiz, f + '.js'), 'utf8')).join('\n');
const { Mundo } = vm.runInThisContext('(function(){' + fonte + '\n;return {Mundo}})()'), [, , de = 1, ate = 40] = process.argv, falta = {}; let justo = 0, n = 0, partes = 0;
for (let k = +de; k <= +ate; k++) { const M = Mundo.gera({ seed: 's' + k }, 3840, 2520), L = M.pontosDePartida(6), A = M.aviso(L); n++; partes += L.length; if (!A.length) justo++; for (const a of A) (falta[a] ??= []).push('s' + k + ' ' + M.plano.forma + '/' + M.plano.clima) }
console.log(n, 'mundos; começo justo', justo, '; lugares por mundo', (partes / n).toFixed(1)); for (const a in falta) console.log(a, falta[a].length, falta[a].slice(0, 6).join(', '));
