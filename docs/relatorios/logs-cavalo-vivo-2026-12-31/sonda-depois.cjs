const { spawnSync } = require('node:child_process');
const [sd, min] = process.argv.slice(2);
const T = "(s.tot??={})";
const trocas = [
 ["      const riding=Nature.SPECIES[n.species]?.ride;", "      const riding=Nature.SPECIES[n.species]?.ride;\n      if(n.species==='cavalo'){const T=(s.tot??={});T.cvFim=(T.cvFim||0)+1;if(!(!n.dead&&n.wild&&dist(a,n)<130&&t.pen&&!t.pen.dead)){T.cvAfastou=(T.cvAfastou||0)+1;if(n.dead)T.cvMorto=(T.cvMorto||0)+1;else if(!n.wild)T.cvJaDomado=(T.cvJaDomado||0)+1;else if(dist(a,n)>=130)T.cvLonge=(T.cvLonge||0)+1;else T.cvSemPen=(T.cvSemPen||0)+1}}"],
 ["        if(fruit>.2&&s.rng()<min(.95,", "        if(n.species==='cavalo'){const T=(s.tot??={});if(fruit<=.2)T.cvSemIsca=(T.cvSemIsca||0)+1;T.cvTent=(T.cvTent||0)+1}\n        if(fruit>.2&&s.rng()<min(.95,"],
 ["          n.wild=false;n.pen=t.pen;n.tamer=a.id;n.prey=null;", "          n.wild=false;n.pen=t.pen;n.tamer=a.id;n.prey=null;if(n.species==='cavalo'){const T=(s.tot??={});T.cvDomado=(T.cvDomado||0)+1}"]
];
const out = 'C:/Users/Logus/SimuladorIAs/dados/cenarios/r162b/f-' + sd + '.json';
const r = spawnSync(process.execPath, ['C:/Users/Logus/SimuladorIAs/claude2/cavalo-vivo/ensaios/scripts/censo-mecanicas.cjs', sd, min, out, 'tf', '{}', JSON.stringify({ trocas })], { cwd: 'C:/Users/Logus/SimuladorIAs/claude2/cavalo-vivo', encoding: 'utf8', timeout: 1500000 });
console.log((r.stderr || '').split('\n').filter(l => /Error|at |trecho/.test(l)).join('|'));
const j = JSON.parse(require('fs').readFileSync(out, 'utf8')); const t=j.tot; console.log(sd, JSON.stringify(Object.fromEntries(Object.entries(t).filter(([k])=>k.startsWith('cv')||k.startsWith('hor')))), 'err', j.errMax);