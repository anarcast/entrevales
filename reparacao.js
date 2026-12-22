/* reparacao.js — Reparação por roubo, agressão e lavoura pisada, e escolha da resposta pelo valor esperado (RE-12B, Issue #390;
   docs/planos/SPEC_PLURALIDADE_ENDOGENA_OSTROM.md, vias 1 a 3 e seção 2).
   Hoje só a morte e o fogo geram dívida a pagar (polity.js, P.blood e a tarefa 'compensate'). Aqui o dano também gera, e quem sofreu
   escolhe o que fazer comparando o valor esperado de quatro respostas, sem ordem fixa entre elas (a spec trazia uma sequência de if):
   - reparação: vale o dano vezes a chance de receber (entender-se com o ofensor, Lang.intel; ele ter com que pagar; regra 'wergeld');
   - revide dos parentes: vale a dissuasão pela força dos parentes por perto contra a do ofensor, menos o risco de apanhar;
   - boicote: vale a exclusão do ofensor pelo próprio grupo (tamanho do grupo; regra 'boycott');
   - sanção do grupo: vale se há quem cobre multa (regra 'fine' ou juiz), mais quanto o ofensor já reincidiu.
   A escolhida tem efeito; as outras não. Reparação cria uma dívida em P.blood (b.dano) com o mesmo pagamento da morte: o ofensor
   decide pagar pelo valor esperado (polity.js), a rixa só acaba quando a dívida é quitada (não basta aceitar), e o calote vira rancor
   dos parentes e rixa entre os grupos, como no sangue. Dívidas de dano não travam a trégua de guerra (truceDebts).
   Além disso, a parentela grande do alvo pesa no risco de atacá-lo (raidCost): parentes adultos vivos que não estão por perto, já que
   os de perto entram em dissuasao.js.
   cfg.reparacao=0 volta exatamente ao antigo (sem sorteio aqui). Medidas: s.tot.via_reparacao, via_revide, via_boicote, via_sancao,
   s.tot.danoPago e s.tot.danoCalote (dívidas de dano quitadas e caloteadas; a chance de receber aprende com elas). */
const Reparacao = (() => {
  'use strict';
  const {min,max,hypot,log1p}=Math;
  const FPM=120;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const power=(s,x)=>(x.strength||1)*(1+.3*(s.econ.toolTier(x,'spear')||0));
  const food=(s,x)=>s.econ.foodOf(x.stock)+s.econ.foodOf(x.cave.stock)+(x.stock.c||0);
  const groupSize=(s,g)=>g>=0?(s.groups?.find(x=>x.id===g)?.members.length||0):0;
  // Valor do dano em unidades de comida.
  function damage(kind,loot){return kind==='roubo'?.5+1.2*loot:kind==='agressao'?1:.5}
  function routes(s,a,v,kind,loot){
    const d=damage(kind,loot);
    let kinPow=0;const kin=[];
    for(const b of s.agents){
      if(b===v||b===a||b.dead||!b.adult||!Life.kin(b,v))continue;
      kin.push(b);if(hypot(b.x-v.x,b.y-v.y)<400)kinPow+=power(s,b);
    }
    const off=max(.5,power(s,a));
    const talk=typeof Lang!=='undefined'&&Lang.intel?clamp(Lang.intel(v,a)):1;
    // A chance de receber aprende com o que se viu: dívidas de dano quitadas e caloteadas até aqui (começa em 1/2).
    const t=s.tot||{},seen=((t.danoPago||0)+1)/((t.danoPago||0)+(t.danoCalote||0)+2);
    const pay=talk*clamp(food(s,a)/(d+.5))*seen*(Social.rule(s,'wergeld',v)?1.3:1);
    const size=groupSize(s,v.group);
    const fine=!!(Social.rule(s,'fine',v)||Social.rule(s,'fine',a));
    const V={
      reparacao:d*pay,
      revide:kin.length?.5*d*clamp((kinPow+.5*power(s,v))/off,0,2)-.35*clamp(off/max(.5,kinPow),0,2):-1,
      boicote:size>2?.4*d*clamp(size/8)*(Social.rule(s,'boycott',v)?1.5:.7):-1,
      sancao:fine?.6*d+.15*min(3,a.offenses||0):-1
    };
    return {V,d,kin};
  }
  // Chamado de Social.raided (saque e agressão) e de domar.js (lavoura pisada).
  function offense(s,a,v,obj,loot,kind){
    if(s.cfg.reparacao===0||!a||!v||a===v||a.dead||v.dead||!v.adult)return;
    if(a.group>=0&&v.group>=0&&a.group!==v.group&&s.pol?.wars?.some(w=>!w.over&&(w.a===a.group&&w.b===v.group||w.b===a.group&&w.a===v.group)))return; // guerra tem regra própria
    kind??=loot>0?'roubo':'agressao';
    const key=a.id+':'+v.id+':'+kind,L=s.__repLast??=new Map();if(s.frame-(L.get(key)??-1e9)<3*FPM)return; // um caso por par e tipo a cada 3 min
    L.set(key,s.frame);
    const {V,d,kin}=routes(s,a,v,kind,loot);
    let via='reparacao';for(const k in V)if(V[k]>V[via])via=k;
    if(V[via]<=0)return;
    tally(s,'via_'+via);
    if(via==='reparacao'){
      s.pol.blood.push({id:++s.pol.serial,killer:a.id,victim:v.id,kin:[v.id,...kin.map(b=>b.id)],due:d,paid:0,until:s.frame+12*FPM,
        group:v.group,kgroup:a.group,dano:kind});
      v.grudge.set(a.id,(v.grudge.get(a.id)||0)*.5); // espera a reparação: o rancor fica em suspenso
    }else if(via==='revide'){
      for(const b of kin)if(hypot(b.x-v.x,b.y-v.y)<400)Social.grudge(b,a.id,.5);
      Social.grudge(v,a.id,.3);
    }else if(via==='boicote'){
      for(const b of s.agents)if(b!==a&&b!==v&&!b.dead&&b.adult&&b.group===v.group&&v.group>=0&&hypot(b.x-v.x,b.y-v.y)<300)Social.observe(s,b,a.id,false,.5);
    }else if(typeof Polity!=='undefined')Polity.offense(s,a,v,obj||v,{reparacao:kind});
  }
  // Por minuto: conta os calotes (bloodMinute marca b.defaulted), para a chance de receber aprender.
  function minute(s){
    if(s.cfg.reparacao===0)return;
    for(const b of s.pol?.blood||[])if(b.dano&&b.defaulted&&!b.contado){b.contado=true;tally(s,'danoCalote')}
  }
  // O que o devedor perde se der calote: o calote vira rancor e rixa da parentela (bloodMinute), pesada pela força dela
  // diante da dele. Entra no valor de pagar (polity.js, compensate) só para dívidas de dano.
  function defaultCost(s,a,b){
    if(s.cfg.reparacao===0||!b?.dano)return 0;
    let kp=0,n=0;for(const id of b.kin){const k=s.all[id];if(k&&!k.dead&&k.adult){kp+=power(s,k);n++}}
    return .3+.5*clamp(kp/max(.5,power(s,a)),0,2)+.15*log1p(n);
  }
  // Parentela ausente do alvo: quem tem muitos parentes vivos espera revide de mais gente.
  function clanRisk(s,a,v){
    if(s.cfg.reparacao===0||!v||v.dead)return 0;
    let n=0;for(const b of s.agents)if(b!==v&&b!==a&&!b.dead&&b.adult&&Life.kin(b,v)&&hypot(b.x-v.x,b.y-v.y)>=70)n++;
    return .12*log1p(n);
  }
  return {minute,offense,clanRisk,defaultCost,routes,damage};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Reparacao',ordem:100,mod:Reparacao});
