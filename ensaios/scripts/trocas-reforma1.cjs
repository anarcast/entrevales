/* Protótipos da Reforma 1: trocas de texto aplicadas só em memória pelo censo. Provam a causa; NÃO são a correção final.
   Uso (bash): node ensaios/scripts/censo-mecanicas.cjs rio 30 saida.json completo '{}' "$(node ensaios/scripts/trocas-reforma1.cjs completo)"
   Conjuntos: duracao fundo tudo quantal vida sofundo completo restante.
   ATENÇÃO: depois do PR #540 não usar os que incluem `duracao` (todos menos sofundo e restante): corrigiriam a mesma causa duas vezes.
   O fundo do grupo (R1-3) já está no motor (fundogrupo.js): não usar mais `sofundo`, `completo` nem `restante` sem {"fundoGrupo":0}.
   Quando a correção entrar no código, a âncora some e o censo avisa. */
'use strict';
const dur=[["if(ua*(d.dur||1)<=baseA||ub*(d.dur||1)<=baseB)continue;","if(ua*(d.dur||8)<=baseA||ub*(d.dur||8)<=baseB)continue;"],["if(ua<=baseA||ub<=baseB)continue;","if(ua*20<=baseA||ub*20<=baseB)continue;"]];
const cerca=[["v+=fv.net/max(1,left+fv.boxes);","v+=fv.net/max(1,ceil(max(0,.6-fs.frac)*fs.n/3)+fv.boxes);"]];
const fala=[["a.langSkill=clamp(skill+.025*it*tie*","a.langSkill=clamp(skill+.1*it*max(.3,tie)*"]];
const uniao=[["(readiness(s,a)>=.75&&readiness(s,b)>=.75)","(readiness(s,a)>=.5&&readiness(s,b)>=.5)"]];
const quantal=[["      if(value>best.value){o.value=value;best=o}","      {const z=value+(value>0?.12*(a.vAvg??3)*-Math.log(-Math.log(min(.999999,max(1e-6,s.rng())))):0);if(z>(best.z??best.value)){o.value=value;o.z=z;best=o}}"]];
const roca=[["const v=.6*log1p(exp0)*2*(typeof","const v=max(1.2*log1p(exp0),.8*exp0)*(typeof"]];
const vida=[["return ready<.5?0:ready;","return ready;"]];
const grupo=(()=>{const o={trocas:[]};
const ini="    const tend=mine.concat(s.lands.filter(";
o.trocas.push([ini,`    if(g&&g.members.length>=3&&!s.cfg.fundOff&&a.stock.w+a.cave.stock.w>=2&&s.rng()<.3){
      const M=g.members.map(i=>s.all[i]).filter(b=>b&&!b.dead&&b.cave);let x=0,y=0;for(const b of M){x+=b.cave.x/M.length;y+=b.cave.y/M.length}
      if(M.length>=3&&dist(a,{x,y})<700&&!s.world.funds.some(q=>q.built&&dist(q,{x,y})<240)){
        if(!(s.world.dry(x,y)&&s.world.bank(x,y)>=4)){x=a.cave.x+30;y=a.cave.y+20}
        const nl={x:Math.round(x),y:Math.round(y),kind:'land',r:60,size:SIZES[1].k,idx:1,owner:a.id,group:g.id,commons:true,born:s.frame,rules:{},fence:{h:new Array(nseg(60)).fill(0),next:2,ang:0,wet:new Array(nseg(60)).fill(false)},intr:0,breaches:0,recog:0,det:new Map(),worth01:0,contested:0,paid:0,seen:false};
        const fv=fundValue(s,a,nl,V),vv=fv.net/max(1,fv.boxes)-ctx.work(.4)-.5*ctx.travel(nl)-2*(V.w||.3),T=s.tot??={};
        T.zN=(T.zN||0)+1;T.zV=(T.zV||0)+vv;T.zNet=(T.zNet||0)+fv.net;T.zRows=(T.zRows||0)+nl.fvc.rows.length;T.zMax=max(T.zMax||0,vv);if(vv>0)T.zPos=(T.zPos||0)+1;
        ctx.consider({kind:'placebox',site:nl,novo:1,t:.4},vv);
      }
    }
`+ini]);
o.trocas.push(["        if(a.stock.w+a.cave.stock.w<need||(f&&f.level>=6))return 0;","        if(a.stock.w+a.cave.stock.w<need||(f&&f.level>=6))return 0;\n        if(t.novo&&!l.uid){if(W.funds.some(g=>g.built&&dist(g,l)<240))return 0;l.id=s.landSerial++;l.uid='L'+l.id;s.register(l);s.lands.push(l)}"]);
return o.trocas})();
const V={duracao:dur,fundo:[...dur,...cerca],tudo:[...dur,...cerca,...fala,...uniao],quantal:[...dur,...cerca,...fala,...uniao,...quantal],vida:[...dur,...cerca,...fala,...uniao,...quantal,...roca,...vida],sofundo:grupo};
V.completo=[...V.vida,...grupo];
V.restante=V.completo.filter(t=>!dur.includes(t));
if(!V[process.argv[2]]){console.error('Conjuntos: '+Object.keys(V).join(' '));process.exit(1)}
process.stdout.write(JSON.stringify({trocas:V[process.argv[2]]}));
