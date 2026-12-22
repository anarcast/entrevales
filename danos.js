/* Livro de danos e propensão a propor regra (SPEC Reforma 2, R2-2 / M1 de Ostrom; Issue #527). Primeira parte: SÓ MEDE, não muda decisão nenhuma.
   Livro: s.danos = [{ato, f (frame), vitima, grupo, valor}] dos saques, agressões e queimadas com vítima, pelos últimos 10 min.
   propensao(s, grupo, ato): 0 a 1 pelos seis fatores de Ostrom, com pesos decrescentes (parcela atingida, dispersão das perdas, horizonte,
   fiscalização barata, laço médio, grupo pequeno). A cada 3 min soma em s.tot.danoGrupos / danoPropensao o maior dano de cada grupo.
   cfg.livroDanos=0 desliga. */
const Danos=(()=>{
  'use strict';
  const {min,max,hypot}=Math;
  const clamp=x=>max(0,min(1,x));
  const ACTS=new Set(['raid','assault','burn']);
  const JANELA=10, PASSO=3;
  const on=s=>s.cfg.livroDanos!==0;
  const FPM=120; // quadros por minuto, como nos outros módulos
  function victimOf(t){
    const o=t.site;if(!o)return null;
    return o.kind==='agent'?o:o.owner||null;
  }
  function note(s,ato,vitima,valor){
    if(!on(s)||!vitima||vitima.dead)return;
    (s.danos??=[]).push({ato,f:s.frame,vitima:vitima.id,grupo:vitima.group??-1,valor});
  }
  function after(s,a,t,got){
    if(!ACTS.has(t.kind))return;
    const v=victimOf(t);
    if(v!==a)note(s,t.kind,v,max(got||0,t.kind==='raid'?0:1));
  }
  // Perda de cada membro com este ato, na janela.
  function losses(s,members,ato){
    const m=new Map(members.map(x=>[x.id,0]));
    for(const d of s.danos||[])if(d.ato===ato&&m.has(d.vitima))m.set(d.vitima,m.get(d.vitima)+d.valor);
    return [...m.values()];
  }
  function gini(xs){
    const v=xs.slice().sort((a,b)=>a-b),total=v.reduce((a,b)=>a+b,0);if(!total)return 0;
    let t=0;v.forEach((x,i)=>t+=(2*i+1-v.length)*x);return t/(v.length*total);
  }
  function propensao(s,members,ato){
    const n=members.length;if(n<2)return 0;
    const l=losses(s,members,ato),atingidos=l.filter(x=>x>0).length;
    if(!atingidos)return 0;
    const parcela=atingidos/n, igual=clamp(1-gini(l));
    const horizonte=members.reduce((v,a)=>v+clamp((70-(a.age??30))/50),0)/n;
    const cx=members.reduce((v,a)=>v+a.x,0)/n, cy=members.reduce((v,a)=>v+a.y,0)/n;
    const perto=members.filter(a=>hypot(a.x-cx,a.y-cy)<220).length/n;
    let laco=0,pares=0;
    for(const a of members)for(const b of members)if(a!==b){laco+=clamp(a.ties?.get(b.id)||0);pares++}
    const pequeno=clamp(1-(n-4)/30);
    // Sem dano repartido não há juízo comum: a parcela multiplica o resto.
    return clamp((.3+.7*parcela)*(.3*parcela+.22*igual+.17*horizonte+.13*perto+.11*(laco/pares)+.07*pequeno));
  }
  function minute(s,m){
    if(!on(s)||!s.danos)return;
    const since=s.frame-JANELA*FPM;
    s.danos=s.danos.filter(d=>d.f>=since);
    if(m%PASSO||!s.danos.length)return;
    for(const g of s.groups||[]){
      const members=g.members.map(x=>typeof x==='object'?x:s.all[x]).filter(a=>a&&!a.dead&&a.adult);
      const soma={};
      for(const d of s.danos)if(members.some(a=>a.id===d.vitima))soma[d.ato]=(soma[d.ato]||0)+d.valor;
      const maior=Object.entries(soma).sort((a,b)=>b[1]-a[1])[0];
      if(!maior)continue;
      const p=propensao(s,members,maior[0]),t=s.tot??={};
      t.danoGrupos=(t.danoGrupos||0)+1;t.danoPropensao=(t.danoPropensao||0)+p;t['dano_'+maior[0]]=(t['dano_'+maior[0]]||0)+1;
    }
  }
  return {note,after,propensao,minute};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Danos',ordem:271,mod:Danos});