/* Aluguel de moradia (SPEC §24.2 TC_barganha e §24.4, Issue #88). Quem mora apertado (lotação da própria caverna >1,05 ou frio forte) e conhece
     alguém de confiança que tem casa (palhoça, taipa ou sobrado) numa caverna folgada (lotação <.75) a menos de 400 px pode alugar um lugar.
     O contrato fixa valor e vencimento: aluguel por período de 30 min = .25 + .35·(aperto do inquilino − 1), de .25 a .9 de comida, vezes (1,2 −
     .5·laço) (o laço baixa o preço). O inquilino se muda para a caverna do locador (a.cave, com os filhos menores; guarda a anterior em a.lease.prev)
     e paga a cada período com comida (econ.give: conserva). Prazo: 3 períodos (6 se há casa de tabuletas viva a <650 px: o contrato fica registrado,
     com preço 10% menor). Dois pagamentos faltados: despejo (volta à caverna anterior e fica 2 h sem poder alugar), o locador reprova e guarda rancor (.3) e, se registrado,
     a falta vai para a casa (h.faults) e abala a crença do inquilino nela (Reify.shock). Fim de prazo sem falta: o inquilino volta e, se ainda
     apertado, pode alugar de novo. Pagar em dia reforça o laço (Social.observe). Sem regime prévio: valor, prazo e quem aluga saem de lotação,
     laço e do que a casa de tabuletas já oferece. Medidas: Aluguel.summary(s). cfg.aluguel=0 desliga. */
const Aluguel = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const PERIOD=30;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const L=s=>s.alug??={leases:[],serial:0};
  const foodOf=(s,a)=>s.econ.foodOf(a.stock);
  function homes(s,l){return s.works.some(w=>w.done&&(w.owner===l.id||w.donos?.includes(l.id))&&Works.DESIGNS[w.type]?.capBonus&&hypot(w.x-l.cave.x,w.y-l.cave.y)<70)}
  function keeperHouse(s,x){return (s.arch?.houses||[]).find(h=>!h.dead&&h.keeper!=null&&!s.all[h.keeper]?.dead&&hypot(h.x-x.x,h.y-x.y)<650)}
  function move(s,a,to){
    const prev=a.cave;a.cave=to;
    for(const id of a.kids){const k=s.all[id];if(k&&!k.dead&&!k.adult&&k.cave===prev)k.cave=to}
    return prev;
  }
  function endLease(s,ls,why){
    if(ls.done)return;ls.done=true;
    const a=s.all[ls.T];
    if(a&&!a.dead&&a.lease===ls){const back=ls.prev&&ls.prev.kind==='cave'?ls.prev:null;if(back)move(s,a,back);a.lease=null}
    tally(s,'aluguelFim_'+why);
  }
  function init(s){L(s)}
  function minute(s){
    if(s.cfg.aluguel===0||typeof Works==='undefined')return;
    const B=L(s);
    // Pagamento, vencimento e fim.
    for(const ls of B.leases){
      if(ls.done)continue;
      const l=s.all[ls.L],a=s.all[ls.T];
      if(!l||l.dead||!a||a.dead){endLease(s,ls,'morte');continue}
      if(s.tick<ls.next)continue;
      ls.next+=PERIOD;ls.n++;
      if(typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s)&&!ls.unit)ls.unit=UnidadeConta.quote(s,ls.reg!=null?'house':'pessoa',ls.reg??l.id,ls.rent);
      const x=min(ls.rent,foodOf(s,a));
      let paid=0;
      for(const k of s.econ.FOOD){if(paid>=ls.rent-1e-9)break;const g=s.econ.give(a,l,k,min(ls.rent-paid,a.stock[k]||0));paid+=g;if(g>0&&typeof UnidadeConta!=='undefined')UnidadeConta.flow(s,ls.reg!=null?'house':'pessoa',ls.reg??l.id,k,g)}
      tally(s,'aluguelPago',paid);if(paid>0&&ls.unit&&typeof UnidadeConta!=='undefined')UnidadeConta.agreed(s,ls.unit,a,l);
      if(paid>=ls.rent-.05){ls.miss=0;Social.observe(s,l,a.id,true,.15)}
      else{
        ls.miss++;tally(s,'aluguelFalta');
        if(ls.miss>=2){
          Social.observe(s,l,a.id,false,.5);Social.grudge(l,a.id,.3);
          const h=ls.reg!=null?(s.arch?.houses||[]).find(y=>y.id===ls.reg):null;
          if(h){h.faults=(h.faults||0)+1;tally(s,'aluguelFaltaRegistrada');if(typeof Reify!=='undefined')Reify.shock(a,'house:'+h.id)}
          a.leaseBloq=s.tick+120;endLease(s,ls,'despejo');continue;
        }
      }
      if(ls.n>=ls.term)endLease(s,ls,'prazo');
    }
    B.leases=B.leases.filter(l=>!l.done||s.tick-l.next<120);
    if(s.tick%10)return;
    // Novos contratos.
    const taken=new Set(B.leases.filter(l=>!l.done).flatMap(l=>[l.T,l.L]));
    for(const a of s.agents){
      if(a.dead||!a.adult||taken.has(a.id)||!a.cave||a.lease||(a.leaseBloq||0)>s.tick)continue;
      const aperto=Works.crowdOf(s,a.cave);
      if(aperto<=1.05&&(a.chill||0)<=2)continue;
      let best=null,br=.2;
      for(const l of s.agents){
        if(l===a||l.dead||!l.adult||taken.has(l.id)||l.cave===a.cave||!l.cave||hypot(l.x-a.x,l.y-a.y)>400)continue;
        if(!homes(s,l)||Works.crowdOf(s,l.cave)>=.75)continue;
        if(Social.cheater?.(l,a.id))continue;
        const r=min(Social.rel(l,a.id),Social.rel(a,l.id));if(r>br){br=r;best=l}
      }
      if(!best)continue;
      const h=keeperHouse(s,best);
      const base=clamp(.25+.35*max(0,aperto-1),.25,.9);
      const rent=base*(1.2-.5*min(1,br))*(h?.9:1);
      const prev=move(s,a,best.cave);
      const ls={id:B.serial++,L:best.id,T:a.id,rent,prev,t0:s.tick,next:s.tick+PERIOD,n:0,miss:0,term:h?6:3,reg:h?h.id:null,done:false};
      if(typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s)){ls.unit=UnidadeConta.quote(s,h?'house':'pessoa',h?.id??best.id,rent);UnidadeConta.agreed(s,ls.unit,a,best)}
      B.leases.push(ls);a.lease=ls;taken.add(a.id);taken.add(best.id);
      tally(s,'aluguelN');if(h){tally(s,'aluguelRegistrado');h.leases=(h.leases||0)+1}
      s.emit('rule',a.id,a.name+' alugou lugar na caverna de '+best.name+(h?', com o contrato registrado na casa de tabuletas':'')+'.',1,best.cave.x,best.cave.y);
    }
  }
  function summary(s){
    const t=s.tot||{},r=x=>+(x||0).toFixed(2);
    return {contratos:t.aluguelN||0,registrados:t.aluguelRegistrado||0,pago:r(t.aluguelPago),faltas:t.aluguelFalta||0,despejos:t.aluguelFim_despejo||0,prazos:t.aluguelFim_prazo||0,abertos:L(s).leases.filter(l=>!l.done).length};
  }
  return {init,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Aluguel',ordem:200,mod:Aluguel});