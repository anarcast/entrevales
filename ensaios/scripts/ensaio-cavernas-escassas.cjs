/* CV-1 (#552): conta e distância das cavernas. Só gera mapas, não joga. Uso, da raiz: node ensaios/scripts/ensaio-cavernas-escassas.cjs */
'use strict';
const { spawnSync } = require('node:child_process'), path = require('node:path');
const js = `(s)=>{const M=(o)=>{const c=Object.assign(Motor.Economy.defaults(),o),w=Motor.World.make(c),C=w.caves;let d=1e9;for(const a of C)for(const b of C)if(a!==b)d=Math.min(d,Math.hypot(a.x-b.x,a.y-b.y));
const alt=(L)=>L.reduce((v,p)=>v+w.elev(p.x,p.y),0)/Math.max(1,L.length);return C.length+' cavernas, '+C.filter(x=>x.prof===3).length+' profundas, distancia minima '+Math.round(d)+', altura '+alt(C).toFixed(2)+' (pousos '+alt(w.starts).toFixed(2)+'), lugares '+w.lugares+' '+w.w+'x'+w.h};
for(const seed of ['rio','campo','terra','a1'])console.log(seed,'|',M({seed,cavernasEscassas:1}),'\\n   dobro de gente |',M({seed,cavernasEscassas:1,population:96}),'\\n   desligada |',M({seed}));
console.log('mapa 1x |',M({seed:'rio',cavernasEscassas:1,mapSize:1}),'\\nmapa 4x |',M({seed:'rio',cavernasEscassas:1,mapSize:4}),'\\ncavernas x2, fundas 3 |',M({seed:'rio',cavernasEscassas:1,cavernas:2,cavernasFundas:3}));return true}`;
const r = spawnSync(process.execPath, [path.join(__dirname, 'censo-mecanicas.cjs'), 'rio', '1', '', 'cavernas', '{}', JSON.stringify({ parar: js })], { cwd: path.resolve(__dirname, '..', '..'), encoding: 'utf8' });
process.stdout.write(r.stdout); if (r.status) process.stderr.write(r.stderr.slice(0, 1500)); process.exitCode = r.status;
