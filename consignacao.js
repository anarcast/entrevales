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
  const iti=s=>s.cfg.consigItinerante!==0;
  // Escriba itinerante (RE-6): sem casa de tabuletas a <650 px, vale o keeper de qualquer casa viva que esteja no mercado (<500 px) com uma tabuleta móvel (1 de argila em mãos, não se gasta).
  const houseOf=(s,m)=>{const vivas=(s.arch?.houses||[]).filter(h=>!h.dead&&h.keeper!=null&&!s.all[h.keeper]?.dead);
    return vivas.find(h=>hypot(h.x-m.x,h.y-m.y)<650)||(iti(s)?vivas.find(h=>{const k=s.all[h.keeper];return hypot(k.x-m.x,k.y-m.y)<500&&(k.stock.a||0)>=1}):undefined)};
  // Bem conservado: comida que estraga devagar (rot <= .1), inclusive os derivados secos, salgados e defumados da técnica.
  const conservado=(s,g)=>iti(s)&&s.econ.GOODS?.[g]?.food>0&&(s.econ.GOODS[g].rot||0)<=.1;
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
  // Mercador (RE-6): ninguém é nomeado. Quem está no mercado onde há lote parado compra o lote inteiro pelo mínimo (+10% de comissão ao keeper) se o ganho
  // esperado em outro mercado (preço que quem está lá pagaria, menos a viagem e o risco) for positivo. Leva o bem, anda até lá e vende a quem precisar.
  function priceAt(s,j,g,skip){const m=s.pol.markets[j];let t=0,n=0;for(const b of s.agents){if(b.dead||!b.adult||skip.includes(b)||hypot(b.x-m.x,b.y-m.y)>300||have(b,g)>=.5)continue;t+=s.econ.values(b)[g]||0;n++}return n?t/n*(1+.1*log1p(m.v||0)):0}
  const vaiPara=(s,a,m)=>{if(s.econ.mkTask&&a.queue&&a.queue.length<2)a.queue.push(s.econ.mkTask(a,{kind:'rest',site:null,t:0,dur:12,dest:{x:m.x,y:m.y}}))};
  function mercador(s){
    const B=C(s),L=B.lots??=[];
    for(const l of L){
      if(l.done)continue;const b=s.all[l.B],m=s.pol.markets[l.M];
      if(!b||b.dead||!m){l.done=true;continue}
      if(s.tick>=l.until||have(b,l.g)<1e-6||l.q<=1e-6){l.done=true;tally(s,'mercadorFim');continue}
      if(hypot(b.x-m.x,b.y-m.y)>150){vaiPara(s,b,m);continue}
      const Vm=s.econ.values(b);let c=null,cv=0;
      for(const x of s.agents){if(x.dead||!x.adult||x===b||hypot(x.x-m.x,x.y-m.y)>300||have(x,l.g)>=.5)continue;const Vx=s.econ.values(x),w=Vx[l.g]||0;if(w>l.cost&&w>cv&&s.econ.foodOf(x.stock)*(Vx[s.econ.FOOD[0]]||.5)>=l.cost){cv=w;c=x}}
      if(!c)continue;
      const q=min(1,l.q,have(b,l.g)),Vc=s.econ.values(c),pr=(l.cost+cv)/2;
      const got=pay(s,c,b,Vc,Vc,pr*q);if(got<pr*q-.05)continue;
      s.econ.give(b,c,l.g,q);l.q-=q;tally(s,'mercadorVenda',q);tally(s,'mercadorGanho',got-l.cost*q);Social.observe(s,c,b.id,true,.1);
    }
    B.lots=L.filter(l=>!l.done);
    if(s.tick%10||s.pol.markets.length<2)return;
    const busy=new Set(B.lots.map(l=>l.B));
    for(const c of B.list){
      if(c.done||c.q-c.sold<1)continue;const k=s.all[c.K],p=s.all[c.P],m=s.pol.markets[c.M];if(!k||!p||!m)continue;
      let best=null,bg=0;const q=min(c.q-c.sold,have(k,c.g),6),cost=c.pmin*1.1;if(q<1)continue;
      for(const b of s.agents){
        if(b.dead||!b.adult||b===p||b===k||busy.has(b.id)||hypot(b.x-m.x,b.y-m.y)>500||s.econ.foodOf(b.stock)<4)continue;
        for(let j=0;j<s.pol.markets.length;j++){
          if(j===c.M)continue;const n=s.pol.markets[j],d=hypot(n.x-m.x,n.y-m.y);if(d<150)continue;
          const gain=(priceAt(s,j,c.g,[b,p,k])-cost)*q-.3*d/1000-.1*cost*q;
          if(gain>bg){bg=gain;best={b,j}}
        }
      }
      if(!best)continue;
      const b=best.b,Vb=s.econ.values(b);
      if(s.econ.FOOD.reduce((v,f)=>v+have(b,f)*(Vb[f]||.5),0)<cost*q+2)continue;
      if(pay(s,b,k,Vb,Vb,cost*q)<cost*q-.05)continue;
      s.econ.give(k,b,c.g,q);c.sold+=q;
      if(typeof UnidadeConta!=='undefined'){UnidadeConta.flow(s,'mercador',k.id,c.g,q);UnidadeConta.flow(s,'pessoa',k.id,c.g,q);}
      pay(s,k,p,s.econ.values(k),s.econ.values(k),c.pmin*q);
      B.lots.push({B:b.id,g:c.g,q,cost,M:best.j,until:s.tick+40,done:false});busy.add(b.id);
      tally(s,'mercadorCompra',q);tally(s,'consigVenda',q);vaiPara(s,b,s.pol.markets[best.j]);
      s.emit('give',b.id,b.name+' comprou '+q.toFixed(1)+' em consignação para revender em outro mercado.',1,m.x,m.y);
    }
  }
  function minute(s){
    if(s.cfg.consignacao===0||!s.pol?.markets?.length||s.tick%5)return;
    const B=C(s);
    if(iti(s))mercador(s);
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
      if(typeof ReifyRegimes!=='undefined')ReifyRegimes.account(s,p,'mercador',k.id,paid>=due-.05);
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
        if(s.econ.GOODS?.[g]?.symbolic||(s.econ.FOOD.includes(g)&&!(conservado(s,g)&&s.econ.foodOf(p.stock)+s.econ.foodOf(p.cave.stock)>8)))continue;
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