'use strict';
// Força e direito sobre as coisas (direito.js, #651), em cena montada. Rodar da raiz: node ensaios/scripts/ensaio-direito.cjs
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Social,Lands,Direito};', g);
const { World, Economy: E, Social, Lands: L, Direito: D } = g.e;
function mundo(extra = {}) {
  const cfg = { ...E.defaults(), seed: 'campo', ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  const s = E.create(cfg, W, World.random('camposim')), A = s.agents.filter(a => a.adult), dono = A[0], viz = A.filter(a => a.cave !== dono.cave).slice(0, 6);
  const id = s.landSerial++, l = { id, uid: 'L' + id, kind: 'land', x: dono.cave.x, y: dono.cave.y, r: 70, size: 'pequena', idx: 1, owner: dono.id, group: null, born: 0, rules: {},
    fence: { h: new Array(L.nseg(70)).fill(0), next: 2, ang: 0 }, intr: 0, breaches: 0, recog: 0, det: new Map(), worth01: .5, contested: 0, paid: 0, seen: false, guards: new Set() };
  s.register(l); s.lands.push(l);
  for (const a of s.agents) { a.group = -1; a.x = a.cave.x + 5000 } dono.x = l.x; dono.y = l.y; dono.task = null;
  for (const b of viz) { b.x = l.x + 150; b.y = l.y; b.cave = { ...b.cave, x: l.x + 200, y: l.y }; b.task = null; b.trust = .5 }
  return { s, l, dono, viz };
}
const media = (s, l, viz) => viz.reduce((v, b) => v + D.de(s, b, l), 0) / viz.length; // só quem está ali
const passa = (s, n) => { for (let i = 0; i < n; i++) { s.tick += 2; s.frame += 240; D.minute(s) } };
{ // Dono presente, fraco e sem vigia: direito sem força.
  const { s, l, dono, viz } = mundo(); passa(s, 40);
  const v = media(s, l, viz); assert(v > .2, 'conviver com o dono cuidando cria direito: ' + v); assert.equal(l.recog, 0);
  assert(D.freio(s, viz[0], l) > .05); assert(D.vigia(s, l) < 1); assert.equal(D.freio(s, dono, l), 0);
  s.frame += 200 * 120; s.tick++; assert(D.aceito(s, l) < .05, 'abandono esmaece');
}
{ // Dono temido, que ninguém vê cuidar: força sem direito.
  const { s, l, dono, viz } = mundo(); dono.x = l.x + 200; l.guards.add(s.agents.find(a => a !== dono && !viz.includes(a)));
  for (let i = 0; i < 40; i++) { for (const b of viz) l.det.set(b.id, s.frame + 240); passa(s, 1) } l.recog = .8;
  const medo = media(s, l, viz); assert(medo < .2, 'medo quase não cria direito, nem em 40 anos: ' + medo);
  l.guards.clear(); dono.x += 900; for (let i = 0; i < 40; i++) { for (const b of viz) l.det.set(b.id, s.frame + 240); passa(s, 1) }
  const livre = media(s, l, viz); assert(livre > 2 * medo, 'evitar sem vigia cria mais'); console.log('medo', medo.toFixed(2), 'livre', livre.toFixed(2));
}
{ // Dois lados reconhecem donos diferentes para o mesmo lugar.
  const { s, l, dono, viz } = mundo(), outro = 'p' + viz[5].id;
  D.marca(s, viz[0], l, .5); D.marca(s, viz[1], l, .5, outro);
  assert(D.de(s, viz[0], l) > 0); assert.equal(D.de(s, viz[1], l), 0); assert(D.de(s, viz[1], l, outro) > 0);
  // Herança: aceita, a terra segue; sem aceitação, não.
  for (const b of viz.slice(0, 5)) for (let i = 0; i < 5; i++) D.marca(s, b, l, .5);
  dono.dead = true; D.herda(s, dono, viz[5]); assert.equal(l.owner, viz[5].id); s.tick++; assert(D.de(s, viz[0], l) > .3, 'quem viu passa a reconhecer o herdeiro');
  const m = mundo(); D.herda(m.s, m.dono, m.viz[5]); assert.equal(m.l.owner, m.dono.id);
}
{ // Teto por pessoa e chave desligada.
  const { s, l, viz } = mundo(); for (let i = 0; i < 90; i++) D.marca(s, viz[0], { kind: 'cave', uid: 'z' + i, owner: { id: 9999 } }, .1); assert(viz[0].direito.size <= 40);
  const o = mundo({ direito: 0 }); passa(o.s, 10); D.marca(o.s, o.viz[0], o.l, .5); assert(!o.viz[0].direito); assert.equal(D.freio(o.s, o.viz[0], o.l), 0); assert.equal(D.vigia(o.s, o.l), 1);
}
console.log('direito: OK');
