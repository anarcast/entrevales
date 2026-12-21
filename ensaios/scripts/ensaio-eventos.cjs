'use strict';
const create=require('./lab.cjs');
const lab=create();
for(const seed of process.argv.slice(2).length?process.argv.slice(2):['a1','ks','h2','pw']){
  const hard=['h2','pw'].includes(seed);
  lab.novo({seed,...(hard?{scarcityF:.45,war:3,pressure:.35,groups:[{share:.5},{share:.5}]}:{})});
  lab.rodar(45);
  const z=lab.relatorio(),s=lab.s;
  const pick=keys=>Object.fromEntries(keys.map(k=>[k,z.sucessos[k]||0]));
  console.log(JSON.stringify({seed,hard,guerras:z.guerras,ritos:z.ritos.map(t=>t.n),templos:s.temples.length,
    ...pick(['feast','attend','repay','redistribute','compensate','install','collect','repair','slaughter','settle']),
    forced:z.fluxos.forced,compensation:z.fluxos.compensation,repayment:z.fluxos.repay,err:z.erro}));
}
