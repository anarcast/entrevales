/* Avós e criação cooperativa (SPEC Demografia D6, Issue #267; Hrdy e Hawkes, barganha de Pollak). O pacto de avós nasce da conveniência de
     cada lado, sem número por regime: uma mãe com filho pequeno (lactando ou com filho menor de 3 anos) e um idoso (>55 anos) a <150 px que é
     seu parente (laço >1 ou mesma mãe/pai) e não está esgotado (energia >40) formam um vínculo de cuidado. Enquanto dura (6 min, renovado
     a cada 5 min enquanto valer), o idoso cuida do pequeno (allomother): o custo extra da lactação da mãe cai de ×1,2 para ×1,04 no esforço
     (economy.js, a.alloUntil), o que libera a mãe para coletar. Em troca, a mãe repassa 10% do que passa de 3 de comida ao idoso a cada 10 min
     (econ.give: conserva), a família o segue mais (Polity.addDefer, domínio partilha) e o laço sobe; sem a ração o vínculo perde força (a mãe só
     mantém o vínculo se o idoso tem o que comer, a.energy). Medidas: Avos.summary(s). cfg.avos=0 desliga. */
const Avos = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const B=s=>s.avos??=new Map();
  const kin=(a,b)=>a.mother===b.id||a.father===b.id||(a.mother!=null&&a.mother===b.mother)||(b.mother!=null&&b.mother===a.id)||(a.ties?.get(b.id)||0)>1;
  function small(s,m){return (m.lactating||0)>s.frame||m.kids.some(id=>{const k=s.all[id];return k&&!k.dead&&!k.adult&&k.age<3})}
  function init(s){B(s)}
  function minute(s){
    if(s.cfg.avos===0||s.tick%5)return;
    const taken=new Set([...B(s).values()].map(x=>x.e));
    for(const m of s.agents){
      if(m.dead||!m.adult||m.sex!=='f'||!small(s,m))continue;
      const cur=B(s).get(m.id);
      if(cur){const e=s.all[cur.e];if(!e||e.dead||e.energy<40||hypot(e.x-m.x,e.y-m.y)>250){B(s).delete(m.id);tally(s,'avosFim');continue}}
      let e=cur?s.all[cur.e]:null;
      if(!e){
        let bw=-1;
        for(const x of s.agents){
          if(x.dead||!x.adult||x.age<=55||x===m||taken.has(x.id)||x.energy<40||hypot(x.x-m.x,x.y-m.y)>150||!kin(m,x))continue;
          const w=(m.ties?.get(x.id)||0)+(m.mother===x.id||m.father===x.id||x.mother===m.id||x.father===m.id?1:0);if(w>bw){bw=w;e=x}
        }
        if(!e)continue;
        B(s).set(m.id,{e:e.id,since:s.tick,ration:0});taken.add(e.id);tally(s,'avosN');
        s.emit('give',e.id,e.name+' passou a cuidar do neto enquanto '+m.name+' trabalha.',1,e.x,e.y);
      }
      m.alloUntil=s.frame+6*FPM;tally(s,'avosMin',5);
      // Ração e deferência em troca, a cada 10 min.
      const st=B(s).get(m.id);
      if(s.tick%10===0){
        lend(s,m,e,st);
        const extra=s.econ.foodOf(m.stock)-3;
        if(extra>0){let left=.1*extra,paid=0;for(const k of s.econ.FOOD){if(left<=1e-9)break;const g=s.econ.give(m,e,k,min(left,m.stock[k]||0));left-=g;paid+=g}st.ration+=paid;tally(s,'avosRacao',paid)}
        if(typeof Polity!=='undefined')Polity.addDefer(m,e,'partilha',.02);
        if(typeof Social!=='undefined')Social.observe(s,m,e.id,true,.3);
      }
    }
  }
  // Terra: enquanto o vínculo dura, a mãe usa o que o avô ou a avó reivindica (roça, árvore, veio) como quem tem permissão. cfg.avosBens=0 desliga terra e ferramenta.
  function grant(s,a,obj,own){
    if(s.cfg.avos===0||s.cfg.avosBens===0||!['plot','tree','deposit','rock'].includes(obj.kind))return null;
    const x=B(s).get(a.id);if(!x||x.e!==own)return null;
    tally(s,'avosTerra');return x;
  }
  // Ferramenta: quem já recebeu ração entrega um utensílio de um tipo que a mãe não tem (só muda de dono).
  function lend(s,m,e,st){
    if(s.cfg.avosBens===0||!(st.ration>0))return;
    for(const k of s.econ.TOOLS){
      const tipo=s.econ.GOODS[k].tool;
      if((e.stock[k]||0)+(e.cave.stock[k]||0)<1||s.econ.toolTier(m,tipo)>0)continue;
      if(s.econ.give(e,m,k,1)>0){tally(s,'avosFerramenta');s.emit('give',e.id,e.name+' passou uma ferramenta a '+m.name+'.',1,e.x,e.y)}
      return;
    }
  }
  function summary(s){
    const t=s.tot||{},r=x=>+(x||0).toFixed(2);
    return {vinculos:t.avosN||0,ativos:B(s).size,minutosCuidado:t.avosMin||0,racao:r(t.avosRacao),fins:t.avosFim||0};
  }
  return {init,minute,grant,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Avos',ordem:100,mod:Avos});