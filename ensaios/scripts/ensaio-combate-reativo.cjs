'use strict';
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { engineSource } = require('../../deploy/engine-source');
const scope = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(scope);
// Expor apenas neste ensaio as funcoes internas usadas pelo tick normal.
const source = engineSource().replace('return {storageKeep,create,advance,step,', 'return {tick,task,assign,combatReplace,storageKeep,create,advance,step,');
vm.runInContext(source + '\n;globalThis.engine={World,Economy,Combate,Nature};', scope);
const { World, Economy: E, Combate: C, Nature } = scope.engine;
function make(reactiveCombat = 1) {
  const cfg = { ...E.defaults(), seed: 'a1', population: 16, mapSize: 1, funds: 4, reactiveCombat };
  const s = E.create(cfg, World.make(cfg), World.random(cfg.seed + 'sim'));
  E.bind(s);
  s.tot ??= {};
  return s;
}
function setup(s, mode = 'assault') {
  const [a,b] = s.agents.filter(a => a.adult);
  a.task = b.task = null; a.queue = []; b.queue = []; a.wait = b.wait = 0;
  a.x = b.x; a.y = b.y; a.group = b.group = -1; a.strength = 1.1; b.strength = .2;
  a.hp = b.hp = a.energy = b.energy = a.stamina = b.stamina = 100;
  a.pregnant = b.pregnant = null;
  const t = E.task(s, a, {kind:mode, site:b, why:'grudge', t:.4, dur:44, main:true, phase:'work', r:'f'});
  E.assign(s, a, t);
  return [a,b,t];
}
function tick(s, a) {
  s.frame++; C.frame(s); E.tick(s, a);
}
{
  const s = make(), [a,b] = setup(s);
  b.hp = 15; b.wait = 20; b.carry.f = 1;
  const parcel = { goods:{f:1}, to:a, src:'hand', pledges:[], flow:'gift' };
  const delivery = E.task(s, b, {kind:'deliver', site:null, parcel, to:a, dur:20, dest:{x:b.x+5,y:b.y}});
  E.assign(s, b, delivery);
  tick(s, b);
  assert.equal(b.task.kind, 'combatFlee');
  assert.equal(b.combat.role, 'defender');
  assert.equal(b.wait, 0);
  assert.equal(b.carry.f, 1);
  assert.equal(b.queue[0], delivery);
  assert.equal(s.tot.combatReactions, 1);
  // Ao se afastar, entrega volta a ser a tarefa atual e a carga segue intacta.
  const away = [{x:b.x+180,y:b.y},{x:b.x-180,y:b.y},{x:b.x,y:b.y+180},{x:b.x,y:b.y-180}].find(p => s.world.bank(p.x,p.y)>6 && s.world.reach(b,p)<300);
  assert.ok(away);
  b.x = away.x; b.y = away.y;
  tick(s, b);
  assert.equal(b.combat, null);
  assert.equal(b.task.kind, 'deliver');
  assert.equal(b.carry.f, 1);
  console.log('fuga e retomada de entrega: OK');
}
{
  const s = make(), [a,b] = setup(s);
  b.strength = 2; a.strength = .8;
  tick(s, b);
  assert.equal(b.task.kind, 'assault');
  assert.equal(b.task.why, 'defense');
  assert.equal(b.combat.role, 'defender');
  a.hp = 18;
  tick(s, a);
  assert.equal(a.task.kind, 'combatFlee');
  assert.equal(a.combat.role, 'attacker');
  console.log('defesa e retirada do agressor ferido: OK');
}
{
  const s = make(), [a,b] = setup(s);
  for (let i=0; i<90 && !(s.tot.combatContinued>0); i++) tick(s, a);
  assert.ok(s.tot.combatRounds>=1);
  assert.ok(s.tot.combatContinued>=1);
  assert.equal(a.task.site, b);
  assert.ok(b.hp>33);
  b.hp = 30;
  tick(s, a);
  assert.ok(a.combat,'unseen health alone cannot end the fight');
  C.noteStrike(s,a,b,100);
  C.noteStrike(s,a,b,100);
  tick(s,a);
  assert.equal(a.combat, null);
  assert.equal(s.tot.combatEndedInjury, 1);
  assert.equal(C.avoid(s, a, b), true);
  console.log('segundo golpe e fim ao ferir gravemente: OK');
}
{
  const s = make(), [a,b,t] = setup(s);
  t.lethal = true;
  tick(s, a);
  assert.equal(a.combat.lethal, true);
  a.combat.rounds = 1; b.hp = 30; a.combat.roundPending = true;
  tick(s, a);
  assert.ok(a.combat);
  assert.equal(a.combat.lethal, true);
  assert.equal(s.tot.combatEndedInjury, undefined);
  console.log('intencao letal continua com alvo ferido: OK');
}
{
  const s = make(), [a,b,t] = setup(s);
  t.lethal = true;
  for (let i=0; i<220 && !b.dead; i++) tick(s,a);
  assert.equal(b.dead,true);
  tick(s,a);
  assert.equal(a.combat,null);
  assert.equal(s.tot.combatEndedDeath,1);
  console.log('combate letal termina com morte: OK');
}
{
  const s = make(), [a] = setup(s);
  E.combatReplace(s, a, null);
  const n = s.world.animals.find(n => !n.dead && n.wild && !Nature.SPECIES[n.species].predator && Nature.SPECIES[n.species].risk===0);
  a.x=n.x+20; a.y=n.y;
  E.assign(s,a,E.task(s,a,{kind:'hunt',site:n,t:.6,dur:52,main:true}));
  C.frame(s); C.animal(s,n,()=>{throw Error('docile bite')});
  assert.equal(n.combatMode,'flee'); assert.ok(n.fleeing>0);
  const p = Nature.makeAnimal(10000,'urso',n.x,n.y,true,{bold:.8,speed:.5,roam:.5,herd:.5});
  s.world.animals.push(p);
  E.combatReplace(s,a,{kind:'hunt',site:p,t:.6,dur:52,main:true});
  C.frame(s); C.animal(s,p,()=>{});
  assert.equal(p.prey,a); assert.equal(p.combatMode,'fight');
  console.log('presa foge e fera se defende: OK');
}
// Executa varios golpes reais seguidos, sem atribuir ao agressor a vida do oponente.
{
  const s=make(),[a,b]=setup(s);
  a.strength=.85;b.strength=.18;
  let sawRounds=0;
  for(let i=0;i<100;i++){
    tick(s,a);
    sawRounds=Math.max(sawRounds,a.combat?.rounds||0);
    if(sawRounds>0&&!a.combat)break;
  }
  assert.ok(s.tot.combatLanded>=2);
  assert.ok(s.tot.combatContinued>=2);
  assert.ok(b.hp<55||b.dead);
  console.log('golpes reais consecutivos',s.tot.combatLanded,'continuacoes',s.tot.combatContinued,'vida final',b.hp);
}
// Dois agentes reais respondem e trocam golpes ao executar seus proprios ticks.
{
  const s=make(),[a,b]=setup(s);
  a.strength=1.1;b.strength=.9;a.boldness=b.boldness=1.4;
  for(let i=0;i<35&&!a.dead&&!b.dead;i++){
    s.frame++;C.frame(s);E.tick(s,a);E.tick(s,b);
    if(s.violence?.assaults>=3)break;
  }
  assert.ok(s.tot.combatDefenses>=1);
  assert.ok(s.violence?.assaults>=2);
  assert.ok(s.tot.combatContinued>=1);
  console.log('troca real entre agentes',s.violence.assaults,'defesas',s.tot.combatDefenses);
}
// Golpe de dois quadros: o ator anda enquanto a barra avanca.
{
  const s=make(),[a,b,t]=setup(s);
  const p=[{x:b.x+35,y:b.y},{x:b.x-35,y:b.y},{x:b.x,y:b.y+35},{x:b.x,y:b.y-35}].find(p=>s.world.bank(p.x,p.y)>6&&s.world.reach(a,p)<60);
  assert.ok(p); b.x=p.x;b.y=p.y;
  t.phase='work';t.started=true;
  const initial=Math.hypot(a.x-b.x,a.y-b.y);
  tick(s,a);
  assert.equal(t.dur,2);
  assert.equal(t.elapsed,1);
  assert.equal(a.progress,.5);
  assert.ok(a.walking&&Math.hypot(a.x-b.x,a.y-b.y)<initial);
  tick(s,a);assert.notEqual(a.task,t);
  console.log('dois quadros e deslocamento simultaneo: OK');
}
// Uma vitima adormecida fora do raio de percepcao do movimento sente o golpe.
{
  const s=make(),[a,b]=setup(s);
  const p=[{x:a.x+65,y:a.y},{x:a.x-65,y:a.y},{x:a.x,y:a.y+65},{x:a.x,y:a.y-65}].find(p=>s.world.bank(p.x,p.y)>6);
  assert.ok(p);b.x=p.x;b.y=p.y;b.hp=20;b.wait=90;
  E.assign(s,b,E.task(s,b,{kind:'sleep',site:b.cave,t:0,dur:100,main:true}));
  C.noteHit(s,b,a);tick(s,b);
  assert.equal(b.task.kind,'combatFlee');assert.equal(b.wait,0);
  console.log('golpe percebido mesmo durante o sono: OK');
}
for (const reactiveCombat of [0,1]) {
  const s = make(reactiveCombat);
  for (let i=0;i<5;i++) E.step(s);
  assert.ok(s.stats.error<=1e-13);
  console.log({ reactiveCombat, population:s.agents.length, error:s.stats.error, hunts:s.tot.hunts||0, escapes:s.tot.esc||0,
    rounds:s.tot.combatRounds||0, reactions:s.tot.combatReactions||0, flees:s.tot.combatFlees||0, continued:s.tot.combatContinued||0,landed:s.tot.combatLanded||0,defenses:s.tot.combatDefenses||0,assaults:s.violence?.assaults||0 });
}
