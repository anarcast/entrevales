/* Câmara de compensação mútua (Issue #176, Proudhon). Marcas que se devem em círculo se anulam: A tem marca de B e B tem marca de A (ou A→B→C→A) abatem o menor valor,
   sem juro e sem entrega de comida. Só acontece onde há quem anote (casa de tabuletas viva a < 650 px de cada emissor) e entre quem confia um no outro
   (Social.rel > .2): é registro, não decreto. Marcas não são bens (nada de estoque muda). Sem taxa de administração: não há quem a receba aqui. cfg.compensacao=0 desliga. */
const Compensacao=(()=>{
  'use strict';
  const {min,hypot}=Math;
  const EPS=.01;
  function minute(s){
    if(s.cfg.compensacao===0||s.tick%10)return;
    const casas=(s.arch?.houses||[]).filter(h=>!h.dead);if(!casas.length)return;
    const anota=a=>a&&!a.dead&&a.cave&&casas.some(h=>hypot(h.x-a.cave.x,h.y-a.cave.y)<650);
    // devedor (issuer) -> credor (holder) -> marcas vivas
    const divida=(de,para)=>para.tokens.filter(t=>!t.dead&&!t.authority&&t.issuer===de.id&&t.value>EPS);
    const confia=(a,b)=>Social.rel(a,b.id)>.2;
    const deve=a=>[...new Set(s.tokens.filter(t=>!t.dead&&!t.authority&&t.issuer===a.id&&t.value>EPS).map(t=>t.holder))].map(i=>s.all[i]).filter(b=>b&&b!==a&&anota(b)&&confia(a,b));
    const abate=(de,para,x)=>{
      for(const t of divida(de,para)){if(x<=1e-9)break;const d=min(x,t.value);t.value-=d;x-=d;if(t.value<=EPS){t.dead=true;para.tokens=para.tokens.filter(y=>y!==t)}}
    };
    const soma=(de,para)=>divida(de,para).reduce((v,t)=>v+t.value,0);
    for(const a of s.agents){
      if(!anota(a))continue;
      for(const b of deve(a)){
        // ciclo de 2 (b deve a a) ou de 3 (b deve a c que deve a a)
        const ciclos=[[a,b]];for(const c of deve(b))if(c!==a)ciclos.push([a,b,c]);
        for(const C of ciclos){
          const arestas=C.map((x,i)=>[x,C[(i+1)%C.length]]);
          const x=min(...arestas.map(([d,c])=>soma(d,c)));
          if(!(x>EPS))continue;
          for(const [d,c] of arestas)abate(d,c,x);
          const t=s.tot??={};t.compensado=(t.compensado||0)+x*C.length;t.compensacoes=(t.compensacoes||0)+1;if(C.length>2)t.compensacoes3=(t.compensacoes3||0)+1;
        }
      }
    }
  }
  function summary(s){const t=s.tot||{};return {compensacoes:t.compensacoes||0,deTres:t.compensacoes3||0,valor:+(t.compensado||0).toFixed(2)}}
  return {minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Compensacao',ordem:266,mod:Compensacao});