'use strict';
// #605: a guerra que rende saque acaba por voto? Cena guerrafundo. Rodar da raiz: node ensaios/scripts/ensaio-guerra-saque.cjs semente chave(0|1) [minutos]
const path = require('node:path'), { spawnSync } = require('node:child_process');
const { C, BASE } = require(path.join(__dirname, 'cenarios-mecanicas.cjs'));
const [seed = 'rio', chave = '1', minutos = '30'] = process.argv.slice(2);
// parar() roda a cada minuto: avisa quando a guerra termina.
const parar = "s=>{const w=s.pol.wars[0],m=Math.round(s.frame/120);if(w.over||m>=" + +minutos + "){console.log('RESULTADO " + seed + " chave=" + chave + "',w.over?'acabou no minuto '+m:'não acabou em '+m,'saque',JSON.stringify(w.loot),'mortos',JSON.stringify(w.loss));return true}}";
const r = spawnSync(process.execPath, [path.join(__dirname, 'censo-mecanicas.cjs'), seed, String(+minutos + 1), '', 'guerra-saque', JSON.stringify({ warFreshLoot: +chave }), JSON.stringify({ preparar: 's=>{' + BASE + C.guerrafundo.faz + '}', parar })], { encoding: 'utf8', maxBuffer: 1 << 26 });
console.log((r.stdout || '').split('\n').filter(l => l.startsWith('RESULTADO')).join('\n') || (r.stderr || '').slice(0, 600));
