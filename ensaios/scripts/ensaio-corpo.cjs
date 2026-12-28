'use strict';
// AN-10 (#673): um sinal por vez, o mais grave; muda com a condição; montaria só cavalgando; nada escrito na pessoa. Uso: node ensaios/scripts/ensaio-corpo.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const c = vm.createContext({ console, Math, Life: { isNight: () => false }, Climate: { at: () => ({ temp: .9 }) }, Health: { doente: a => (a.ills?.febre || 0) > .1, DIS: { febre: { name: 'febre' } } } });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../corpo.js'), 'utf8') + ';globalThis.C=Corpo', c); const C = c.C;
const s = { frame: 100, all: [], world: { temp: () => .9 } }, a = { id: 0, age: 30, energy: 80, stamina: 90 }; s.all[0] = a;
assert.equal(C.sinal(s, a), null); assert.equal(C.texto(s, a), '');
// Da menos grave à mais grave: cada nova condição toma o lugar da anterior.
for (const [k, v] of [['sequela', { pcd: .3, sequela: { locomocao: .3 } }], ['gravida', { pregnant: {} }], ['exausto', { stamina: 5 }], ['calor', { task: { kind: 'extract', phase: 'work' } }], ['frio', { chill: 3 }], ['faminto', { energy: 10 }], ['doente', { ills: { febre: .5 } }], ['ferido', { wound: 1 }], ['panico', { panicUntil: 200 }]]) { Object.assign(a, v); assert.equal(C.sinal(s, a), k) }
s.frame = 201; assert.equal(C.sinal(s, a), 'ferido'); a.wound = 0; assert.equal(C.texto(s, a), 'doente (febre)');
const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => { }, set: (o, k, v) => (o[k] = v, true) }), foto = JSON.stringify(a);
for (const k of Object.keys(C.NOMES)) for (const d of [-1, 1]) { C.desenhar(ctx, k, a, 0, 0, 1, d, 1234); C.passo(k, a, 1234) } C.cabelo(ctx, a, 0, 0, 1, 1); assert.equal(JSON.stringify(a), foto);
assert(!C.velho({ age: 54 }) && C.velho({ age: 55 }));
const h = { rider: 0, rideAt: 201 }; a.mount = h; a.walking = true; assert(C.levado(s, h) && C.cavalo(s, a) === h); s.frame = 210; assert(!C.levado(s, h)); h.rideAt = 210; h.dead = true; assert(!C.cavalo(s, a)); assert(!C.levado(s, { rider: null }));
console.log('ensaio-corpo: OK');
