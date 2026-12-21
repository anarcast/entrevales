'use strict';
// Ensaio sintético curto: valida apenas o fluxo fiscal Estado→município, não a emergência institucional.
const create = require('./lab.cjs');
const seed = process.argv[2] || 'muni-fast-01';
const requestedMax = Number(process.argv[3]) || 8;
const maxMinutes = Math.max(1, Math.min(15, Math.floor(requestedMax)));
const lab = create({ seed, population: 24, mapSize: 1, estado: 1 });
const s = lab.s;
s.tot = s.tot || {};
s.acc = s.acc || {};
s.acc.produced = s.acc.produced || {};
const ids = s.agents.map(a => a.id);
const groupId = lab.add('grupo', { members: ids });
for (const a of s.agents) {
  a.group = groupId;
  a.adult = true;
  a.dead = false;
  for (const k of s.econ.FOOD) {
    a.stock[k] = 30;
    s.acc.produced[k] = (s.acc.produced[k] || 0) + 30;
  }
}
const ruler = s.all[ids[0]], mayor = s.all[ids[1]];
s.est = s.est || { states: [], serial: 0, munis: [], raids: [], stats: {} };
s.est.munis = [{ id: 0, people: 8, mayor: mayor.id, pot: 0, claims: 0, dead: false }];
for (const a of s.agents.slice(0, 8)) a._muni = 0;
const state = {
  id: 0, origin: 'contrato', name: 'Teste sintético', ruler: ruler.id,
  groups: new Set([groupId]), region: { x: ruler.cave.x, y: ruler.cave.y, r: 500 },
  tax: .2, legit: .25, born: 0, enforcers: [], short: 0, collected: 0,
  paid: 0, asym: 0,
  seat: { id: 'S0', uid: 'E0', kind: 'seat', x: ruler.cave.x, y: ruler.cave.y }
};
s.est.states = [state];
s.states = s.est.states;
s.register(state.seat);
let elapsed = 0;
while (elapsed < maxMinutes && !(s.tot.muniRepasse > 0)) {
  lab.rodar(1);
  elapsed++;
}
const report = lab.relatorio();
const repasse = s.tot.muniRepasse || 0;
const out = {
  seed, simulatedMinutes: elapsed, maxMinutes,
  stopReason: repasse > 0 ? 'sucesso: primeiro repasse' : 'teto',
  taxUnits: s.tot.estTaxUnits || 0,
  municipalTransfer: repasse,
  municipalComplaints: s.tot.muniReclama || 0,
  municipalPot: s.est.munis[0].pot,
  municipalClaims: s.est.munis[0].claims,
  accountingError: report.erro,
  accountingAlert: report.erro > 1e-8
};
console.log(JSON.stringify(out, null, 2));
if (out.accountingAlert || out.taxUnits <= 0 || out.municipalTransfer <= 0) process.exitCode = 2;
