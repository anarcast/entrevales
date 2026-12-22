/* Consignação no posto de troca (SPEC §25.3 e §18.3, Issue #126). Um produtor com sobra de um bem (acima da reserva de Regras.reserve e de 4) perto de
     um mercado (s.pol.markets, que nascem das trocas) deixa o excedente com um keeper: o administrador de uma casa de tabuletas viva a <650 px do
     mercado (h.keeper) com quem tem relação mútua >.3 e que não é trapaceiro. O contrato fixa o preço mínimo P_mín = valor do bem para o produtor
     × .85 por unidade, o prazo (60 min) e a comissão ΔP = P_mkt − P_mín, e fica gravado na casa (h.consigns). O keeper vende a P_mkt = valor do bem
     para o comprador × (1 + .1·log(1+v do mercado)); o comprador é quem está a <300 px do mercado, sem esse bem (<.5) e com o valor dele maior que
     o do keeper; paga em comida (econ.give: conserva), o keeper repassa P_mín ao produtor, retém a comissão e entrega o bem. Prazo sem venda: o bem
     volta ao produtor. Se o keeper não tem como repassar o P_mín, o produtor reprova e guarda rancor (.3), a falta vai para a casa (h.faults) e
     abala a crença nela (Reify.shock). Sem preço nem comissão fixados de antemão: tudo sai dos valores de cada um e do tamanho do mercado.
     Medidas: Consignacao.summary(s). cfg.consignacao=0 desliga. */
const Consignacao = (() => {
  'use strict';
  const {min,max,hypot,log1p}=Math;
  const FPM=120,TERM=60;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const C=s=>s.consig??={list:[],serial:0};
  const houseOf=(s,m)=>(s.arch?.houses||[]).find(h=>!h.dead&&h.keeper!=null&&!s.all[h.keeper]?.dead&&hypot(h.x-m.x,h.y-m.y)<650);
  const have=(a,k)=>(a.stock[k]||0);
  function init(s){C(s)}
  function pay(s,from,to,V,Vf,amt){ // amt em unidades de valor; paga em comida
    let left=amt,paid=0;
    for(const f of s.econ.FOOD){if(left<=1e-9)break;const u=min(left/Math.max(.05,Vf[f]||.5),have(from,f));if(u<=0)continue;const g=s.econ.give(from,to,f,u);paid+=g*(Vf[f]||.5);left-=g*(Vf[f]||.5)}
    return paid;
  }
  function settle(s,c,why){
    if(c.done)return;c.done=true;
    const p=s.all[c.P],k=s.all[c.K];
    const rest=c.q-c.sold;
    if(rest>1e-6&&p&&!p.dead&&k&&!k.dead){const g=s.econ.give(k,p,c.g,min(rest,have(k,c.g)));tally(s,'consigDevolvido',g)}
    tally(s,'consigFim_'+why);
  }
  function minute(s){
    if(s.cfg.consignacao===0||!s.pol?.markets?.length||s.tick%5)return;
    const B=C(s);
    for(const c of B.list){
      if(c.done)continue;
      const p=s.all[c.P],k=s.all[c.K],m=s.pol.markets[c.M];
      if(!p||p.dead||!k||k.dead||!m){settle(s,c,'morte');continue}
      if(s.tick>=c.until){settle(s,c,'prazo');continue}
      if(c.q-c.sold<=1e-6){settle(s,c,'vendido');continue}
      // Venda: um comprador por passada.
      const Vk=s.econ.values(k);
      const pm=(Vk[c.g]||.3)*(1+.1*log1p(m.v||0));
      let buyer=null,bv=0;
      for(const b of s.agents){
        if(b.dead||!b.adult||b===p||b===k||hypot(b.x-m.x,b.y-m.y)>300||have(b,c.g)>=.5)continue;
        const Vb=s.econ.values(b),w=(Vb[c.g]||0);if(w>pm&&w>bv&&s.econ.foodOf(b.stock)*(Vb[s.econ.FOOD[0]]||.5)>=pm){bv=w;buyer=b}
      }
      if(!buyer||pm<=c.pmin)continue;
      const q=min(1,c.q-c.sold,have(k,c.g));if(q<=1e-6)continue;
      const Vb=s.econ.values(buyer),Vkf=s.econ.values(k);
      const got=pay(s,buyer,k,Vb,Vb,pm*q);
      if(got<pm*q-.05)continue;
      s.econ.give(k,buyer,c.g,q);
      c.sold+=q;
      // Repasse ao produtor: P_mín por unidade; o resto é a comissão do keeper.
      const due=c.pmin*q,paid=pay(s,k,p,Vkf,Vkf,due);
      tally(s,'consigVenda',q);tally(s,'consigComissao',max(0,got-paid));
      if(paid>=due-.05){Social.observe(s,p,k.id,true,.2)}
      else{
        tally(s,'consigFalta');Social.observe(s,p,k.id,false,.6);Social.grudge(p,k.id,.3);
        const h=(s.arch?.houses||[]).find(y=>y.id===c.H);if(h){h.faults=(h.faults||0)+1;if(typeof Reify!=='undefined')Reify.shock(p,'house:'+h.id)}
        settle(s,c,'falta');
      }
    }
    B.list=B.list.filter(c=>!c.done||s.tick-c.until<120);
    // Novos depósitos.
    if(s.tick%10)return;
    const busy=new Set(B.list.filter(c=>!c.done).map(c=>c.P));
    for(const p of s.agents){
      if(p.dead||!p.adult||busy.has(p.id)||!p.cave)continue;
      let mi=-1,md=700;s.pol.markets.forEach((m,i)=>{const d=hypot(p.x-m.x,p.y-m.y);if(d<md){md=d;mi=i}});if(mi<0)continue;
      const m=s.pol.markets[mi],h=houseOf(s,m);if(!h)continue;
      const k=s.all[h.keeper];if(!k||k===p||hypot(k.x-m.x,k.y-m.y)>500||Social.cheater?.(p,k.id))continue;
      if(min(Social.rel(p,k.id),Social.rel(k,p.id))<=.3)continue;
      const V=s.econ.values(p);let bk=null,bq=0;
      for(const g of s.econ.KEYS){
        if(s.econ.GOODS?.[g]?.symbolic||s.econ.FOOD.includes(g))continue;
        const x=have(p,g)-4-(typeof Regras!=='undefined'?Regras.reserve(s,p,g):0);if(x>bq){bq=x;bk=g}
      }
      if(!bk)continue;
      const q=min(bq,6),moved=s.econ.give(p,k,bk,q);if(moved<=0)continue;
      B.list.push({id:B.serial++,P:p.id,K:k.id,H:h.id,M:mi,g:bk,q:moved,sold:0,pmin:.85*(V[bk]||.3),until:s.tick+TERM,done:false});
      h.consigns=(h.consigns||0)+1;tally(s,'consigDeposito');tally(s,'consigUnidades',moved);
      s.emit('give',p.id,p.name+' deixou '+moved.toFixed(1)+' em consignação com '+k.name+' no mercado, preço mínimo gravado na casa de tabuletas.',1,m.x,m.y);
      break;
    }
  }
  function summary(s){
    const t=s.tot||{},r=x=>+(x||0).toFixed(2);
    return {depositos:t.consigDeposito||0,unidades:r(t.consigUnidades),vendido:r(t.consigVenda),comissao:r(t.consigComissao),devolvido:r(t.consigDevolvido),faltas:t.consigFalta||0,abertos:C(s).list.filter(c=>!c.done).length};
  }
  return {init,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Consignacao',ordem:230,mod:Consignacao});