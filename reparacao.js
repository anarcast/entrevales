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
   Quem deve também pode pagar ao cruzar com o credor, sem a viagem (meet; cfg.reparacaoEncontro=0 desliga). Medida: s.tot.danoEncontro.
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
    // R1-9 (#514): quem não tem bem para quitar de uma vez paga em parcelas (e em trabalho): o piso de .45 vale a chance de receber aos poucos. cfg.reparacaoParcela=0 desliga.
    const pay=talk*(s.cfg.reparacaoParcela===0?clamp(food(s,a)/(d+.5)):max(.45,clamp(food(s,a)/(d+.5))))*seen*(Social.rule(s,'wergeld',v)?1.3:1);
    const size=groupSize(s,v.group);
    const fine=!!(Social.rule(s,'fine',v)||Social.rule(s,'fine',a));
    const V={
      reparacao:d*pay,
      revide:kin.length?.5*d*clamp((kinPow+.5*power(s,v))/off,0,2)-.35*clamp(off/max(.5,kinPow),0,2):-1,
      boicote:size>2?.4*d*clamp(size/8)*(Social.rule(s,'boycott',v)?1.5:.7):-1,
      sancao:fine?.6*d+.15*min(3,a.offenses||0):(s.cfg.reparacaoParcela===0?-1:.28*d+.2*min(3,a.offenses||0)+(size>2?.1:0))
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
    }else if(!(Social.rule(s,'fine',v)||Social.rule(s,'fine',a))&&s.cfg.reparacaoParcela!==0){
      // Sanção inicial sem regra prévia (R1-9): repreensão do grupo e perda de prestígio do ofensor. A escalada fica para a Reforma 2 (R2-4).
      for(const b of s.agents)if(b!==a&&b!==v&&!b.dead&&b.adult&&(b.group===v.group&&v.group>=0||b.group===a.group&&a.group>=0)&&hypot(b.x-v.x,b.y-v.y)<300)Social.observe(s,b,a.id,false,.7);
      a.status=max(0,(a.status||0)*.93);tally(s,'sancaoRepreensao');
    }else if(typeof Polity!=='undefined')Polity.offense(s,a,v,obj||v,{reparacao:kind});
  }
  // Por minuto: conta os calotes (bloodMinute marca b.defaulted), para a chance de receber aprender.
  function minute(s){
    if(s.cfg.reparacao===0)return;
    for(const b of s.pol?.blood||[]){
      if(b.dano&&b.defaulted&&!b.contado){b.contado=true;tally(s,'danoCalote')}
      // Parcelas (R1-9): quem já pagou parte e está para vencer ganha mais 12 min, uma vez. cfg.reparacaoParcela=0 desliga.
      if(s.cfg.reparacaoParcela!==0&&b.dano&&!b.done&&!b.defaulted&&!b.prorrogada&&b.paid>0&&b.until-s.frame<2*FPM){b.prorrogada=true;b.until+=12*FPM;tally(s,'danoParcela')}
    }
  }
  // O que o devedor perde se der calote: o calote vira rancor e rixa da parentela (bloodMinute), pesada pela força dela
  // diante da dele. Entra no valor de pagar (polity.js, compensate) só para dívidas de dano.
  function defaultCost(s,a,b){
    if(s.cfg.reparacao===0||!b?.dano)return 0;
    let kp=0,n=0;for(const id of b.kin){const k=s.all[id];if(k&&!k.dead&&k.adult){kp+=power(s,k);n++}}
    return .3+.5*clamp(kp/max(.5,power(s,a)),0,2)+.15*log1p(n);
  }
  // Encontro com o credor (a vítima ou parente dela, na lista da dívida). Pagar em casa exigia uma viagem própria, que perdia para
  // qualquer outra tarefa: em 25 min de rio, 14 dívidas e nenhuma saída para pagar. Aqui não há viagem, só o bem entregue e o tempo de
  // parar. A conta é a mesma da tarefa 'compensate' (polity.js): o que quitar vale, na proporção paga, contra a comida que sai.
  // Entrega só o que leva consigo, e guarda para si o que a fome pede.
  function meet(s,a,c){
    if(s.cfg.reparacao===0||s.cfg.reparacaoEncontro===0)return false;
    const d=s.pol?.blood?.find(d=>d.dano&&!d.done&&d.killer===a.id&&d.kin.includes(c.id));if(!d)return false;
    const need=d.due-d.paid,x=min(need,2,s.econ.foodOf(a.stock)-1.5*clamp((70-a.energy)/50));if(!(x>=.1))return false;
    let g=0;for(const id of d.kin)g+=s.all[id]?.grudge.get(a.id)||0;
    const quit=.2+.45*log1p(d.kin.length)*s.cfg.pressure+.25*g+(Social.rule(s,'wergeld',a)?.45:0)+.2*(a.group>=0&&a.group===s.all[d.victim]?.group?1:0)
      +(typeof Moral!=='undefined'?Moral.compensationBias(s,a):0)+defaultCost(s,a,d);
    if(quit*x/need<=.25*s.econ.values(a).f*x+(typeof Oportunidade!=='undefined'?Oportunidade.threshold(s,a):0))return false;
    let left=x;for(const k of s.econ.FOOD){if(left<=1e-9)break;const q=s.econ.draw(a.stock,k,left);c.stock[k]+=q;left-=q}
    const paid=x-left;if(paid<=1e-9)return false;
    tally(s,'danoEncontro');Polity.payBlood(s,a,c,d,paid);
    const w=Math.round(30*(s.cfg.busyBargain??1));for(const x of [a,c]){const old=x.wait||0;x.wait=max(old,w);if(typeof LivroTempo!=='undefined')LivroTempo.fala(s,x,x.wait-old,'cobranca')}
    return true;
  }
  // Parentela ausente do alvo: quem tem muitos parentes vivos espera revide de mais gente.
  function clanRisk(s,a,v){
    if(s.cfg.reparacao===0||!v||v.dead)return 0;
    let n=0;for(const b of s.agents)if(b!==v&&b!==a&&!b.dead&&b.adult&&Life.kin(b,v)&&hypot(b.x-v.x,b.y-v.y)>=70)n++;
    return .12*log1p(n);
  }
  return {minute,meet,offense,clanRisk,defaultCost,routes,damage};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Reparacao',ordem:100,mod:Reparacao});
