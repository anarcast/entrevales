/* Evidência individual de circulação. Uma notícia conserva a identidade e a data
   do negócio original, inclusive quando chega por várias pessoas. */
const Estratos=(()=>{
  'use strict';
  const {min,max,pow}=Math,FPM=120,eps=1e-8,clamp=(v,a=0,b=1)=>max(a,min(b,v));
  const age=(s,t)=>(s.frame-t)/FPM;
  function remember(s,a,fact,weight){
    if(weight<.06||age(s,fact.at)>=24)return false;
    const log=a.exchangeLog??=new Map();
    if((log.get(fact.id)?.weight||0)>=weight)return false;
    log.set(fact.id,{fact,weight});
    if(log.size>48)log.delete(log.keys().next().value);
    return true;
  }
  function tell(s,src,dst,w,full){
    if(!src.exchangeLog||w<=0)return;
    let left=full?8:2;
    for(const {fact,weight} of [...src.exchangeLog.values()].reverse()){
      if(remember(s,dst,fact,weight*min(.86,2*w))){
        s.acc.tradeNews=(s.acc.tradeNews||0)+1;
        if(!--left)break;
      }
    }
  }
  function views(s,a){
    const rows=new Map();
    for(const {fact:f,weight} of a.exchangeLog?.values()||[]){
      if(age(s,f.at)>=24)continue;
      const w=weight*pow(.5,age(s,f.at)/9);
      const r=rows.get(f.k)||{k:f.k,seen:0,heard:0,buyers:new Set(),volume:0,pass:0};
      if(weight===1)r.seen++;else r.heard++;
      if(f.buyer!==a.id){
        r.volume+=w;r.buyers.add(f.buyer);
        if(f.pass)r.pass+=w;
      }
      rows.set(f.k,r);
    }
    for(const r of rows.values()){
      const g=s.econ.GOODS[r.k];
      const durability=1/(1+3*(g.rot||0));
      r.liquid=durability*(1-Math.exp(-r.volume/2))*(1-Math.exp(-r.buyers.size/2))*(1+.35*min(1,r.pass));
    }
    return [...rows.values()].sort((a,b)=>b.liquid-a.liquid||b.seen-a.seen);
  }
  const reinvestDependent=v=>!!v&&v.kind!=='cativeiro'&&v.kind!=='guarda paga';
  const needsTool=(a,k)=>a.stock[k]+a.cave.stock[k]<.75;
  // Uma unidade fica reservada ao produtor; cada dependente sem ferramenta adiciona uma unidade a demanda.
  function reinvestThreshold(s,lack=1){return max(1,(s.cfg.reinvestMin??2)-1)+max(0,lack)}
  function values(s,a,V){
    const order=typeof Encargo!=='undefined'?Encargo.vale(s,a,a.productionRequest):a.productionRequest;
    if(order&&s.cfg.productionPlans!==0){
      const stock=a.stock[order.good]+a.cave.stock[order.good];
      V[order.good]+=.7*order.support/(1+stock);
    }
    // Quem reinveste quer a ferramenta para si e para cada dependente que ainda não a tem (#194/#196): o alvo cresce
    // com os empregados sem ela, e o valor cai com o que sobra além disso. Antes parava em 1,2 unidade.
    if(a.invest>.05)for(const k of s.econ.TOOLS){
      const own=a.stock[k]+a.cave.stock[k],lack=a.lackTools?.[k]||0;
      const target=s.cfg.reinvestSync===0?1.2+lack:reinvestThreshold(s,lack);
      if(own<target&&!s.econ.GOODS[k].inactive)V[k]=max(V[k],min(2,V.f)*(.5+a.invest)/(1+max(0,own-lack)));
    }
    for(const r of views(s,a)){
      const k=r.k,own=a.stock[k]+a.cave.stock[k];
      if(s.econ.GOODS[k].inactive)continue;
      V[k]=max(V[k],min(2,V.f)*r.liquid*(typeof UnidadeConta!=='undefined'?UnidadeConta.durableFactor(s,a,k):1)*1.5/(1+.35*own));
    }
  }
  function movement(s,from,to,k,n,indirect){
    if(!(n>eps))return;
    const P=s.pol,old=from.resale?.get(k);
    // Conservador quanto à origem. Só conta a parcela adquirida para revender
    // e que voltou a circular com outro parceiro, antes de expirar.
    const pass=old&&old.source!==to.id&&age(s,old.at)<12&&old.n>eps;
    if(pass){
      P.circulation??=[];
      P.circulation.push({at:s.frame,k,via:from.id,buyer:to.id,n:min(old.n,n)});
      s.acc.indirect=(s.acc.indirect||0)+1;
    }
    if(old)old.n=max(0,old.n-n);
    if(indirect){
      (to.resale??=new Map()).set(k,{at:s.frame,source:from.id,n});
      s.acc.forResale=(s.acc.forResale||0)+1;
    }
    if(typeof UnidadeConta!=='undefined')UnidadeConta.durable(s,k,from,to,pass);
    const fact={id:P.dealSerial=(P.dealSerial||0)+1,at:s.frame,k,buyer:to.id,pass:!!pass};
    for(const a of s.agents){
      if(a===from||a===to||Math.hypot(a.x-from.x,a.y-from.y)<85)remember(s,a,fact,1);
    }
  }
  function money(s,m){
    const P=s.pol;
    P.circulation=(P.circulation||[]).filter(x=>age(s,x.at)<20);
    const coverage=new Map();
    for(const a of s.agents){
      for(const [k,lot] of a.resale||[]){
        lot.n=min(lot.n,a.stock[k]+a.cave.stock[k]);
        if(lot.n<=eps||age(s,lot.at)>=12)a.resale.delete(k);
      }
      for(const r of views(s,a))if(r.liquid>=.15)coverage.set(r.k,(coverage.get(r.k)||0)+1);
    }
    const candidates=[];
    for(const [k,count] of coverage){
      const passes=P.circulation.filter(x=>x.k===k);
      const agents=new Set(passes.map(x=>x.via));
      if(agents.size<2||new Set(passes.map(x=>x.buyer)).size<2)continue;
      candidates.push({k,name:s.econ.GOODS[k].name,acc:count/max(1,s.agents.length),passes:passes.length});
    }
    m.money=candidates.sort((x,y)=>y.passes-x.passes||y.acc-x.acc)[0]||null;
  }
  // Vínculos materiais antes de categorias sociais. A classificação nunca é
  // consultada para conceder ativos, autoridade ou vitória em conflitos.
  const food=(s,a)=>s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
  const subsistence=a=>1.5*max(1,a.household||1);
  const reach=(s,a,b)=>s.world.reach(a.cave,b.cave);
  const living=(a,b,kind)=>a&&b&&!a.dead&&!b.dead&&a!==b&&
    (kind==='cativeiro'||kind==='trabalho assalariado'||kind==='servidão'||kind==='aberto'||(a.group>=0&&a.group===b.group)||(kind==='guarda paga'&&!!a.service?.fora));
  // Contrato de trabalho e arrendamento valem entre quaisquer vizinhos; guarda paga só dentro do grupo.
  // Quantos dependentes alguém consegue empregar: cresce com os meios de produção (ferramentas, instalações, terra).
  // Terra livre de fato: fração dos lotes perto de casa que não têm dono (amostra, guardada por 5 minutos).
  function openLand(s,a){
    if(a.openAt>s.frame)return a.openLand;
    let n=0,free=0;
    for(const o of s.objects.values()){
      if(o.kind!=='plot'||o.dead||Math.abs(o.x-a.cave.x)>300||Math.abs(o.y-a.cave.y)>300)continue;
      n++;if(!Social.owner(s,o))free++;
      if(n>=60)break;
    }
    a.openAt=s.frame+5*FPM;
    return a.openLand=n?free/n:0;
  }
  const capOf=b=>Math.min(8,1+(b.capital||0)+(b.land?1:0));
  const power=(s,a)=>a.strength*(1+.35*s.econ.toolTier(a,'spear'))+.3*min(3,a.retainers||0);
  function event(s,a,text){
    s.events.push({frame:s.frame,tick:s.tick,type:'pact',agent:a.id,text});
  }
  function release(s,a,why){
    if(!a.service)return;
    event(s,a,a.name+' saiu do vínculo de '+a.service.kind+' · '+why);
    a.service=null;a.freeUntil=s.frame+3*FPM;
  }
  function bind(s,a,b,kind,share,wage){
    a.service={patron:b.id,kind,share,wage,start:s.frame,paid:0,sent:0,cost:0,returns:0,arrears:0,rounds:0};
    event(s,a,a.name+' e '+b.name+' · '+kind+' · '+Math.round(100*share)+'% da produção');
  }
  // Escravizar é uma escolha de quem domina, pesando ganho e custo (Nieboer/Domar, Patterson):
  // ganho = parte do que o cativo produz, maior quando há terra livre e ninguém trabalharia por salário;
  // custo = vigiar (aliados do cativo por perto, chance de fuga), represália do grupo dele e o laço
  // que se rompe (parente, amigo, quem fala a mesma língua é "de dentro"; o estranho é mais fácil de escravizar).
  function enslaveValue(s,b,a){
    if(!living(a,b,'cativeiro')||!a.adult||!b.adult||b.service||a.service||a.clients||a.freeUntil>s.frame)return -1;
    if(b.clients>=capOf(b))return -1;
    const advantage=power(s,b)/max(.1,power(s,a));
    if(advantage<1.1)return -1;
    let allies=0;
    for(const x of s.agents)if(x!==a&&!x.dead&&x.adult&&x.group>=0&&x.group===a.group&&Math.abs(x.x-a.x)<160&&Math.hypot(x.x-a.x,x.y-a.y)<160)allies++;
    const output=Object.values(a.rate||{}).reduce((v,r)=>v+r,0);
    const cF=typeof Regras!=='undefined'?min(1.5,Regras.labor(s,b,a).coerceF):1;
    const near=typeof Lang!=='undefined'?Lang.intel(a,b):1;
    const bond=max(0,Social.rel(b,a.id))+(Life.kin?.(a,b)?1:0)+(a.group>=0&&a.group===b.group?.4:0)+.3*near;
    const peace=Social.hasRule(s,'peace',b)?s.cfg.pressure:0;
    const gain=.65*output*cF*(.6+.6*openLand(s,b))*min(2,advantage-.6)*(1-min(.8,b.flawRate||0));
    const cost=.12*allies+.35*bond+.3*peace+.25*clamp(b.solidarity??.5)+.15;
    return gain-cost;
  }
  function enslave(s,a,b,why){
    bind(s,a,b,'cativeiro',.65,0);
    b.clients=(b.clients||0)+1;
    Social.grudge(a,b.id,1);
    s.acc.enslaved=(s.acc.enslaved||0)+1;
    if(why)event(s,a,a.name+' foi feito cativo de '+b.name+' · '+why);
  }
  function capture(s,b,a,loot){
    // Decide pelo valor esperado; a sorte entra só no sucesso de prender (vantagem de força, e quem resiste com mais
    // solidariedade à volta escapa mais). Se falha, a vítima guarda rancor (PLANO_ACORDADO, captura).
    const v=enslaveValue(s,b,a);if(!(v>0))return;
    s.acc.captureTry=(s.acc.captureTry||0)+1;
    const adv=power(s,b)/max(.1,power(s,a));
    if(s.rng()<adv/(adv+1+.5*(a.solidarity||0)))enslave(s,a,b,loot>eps?'saque':'ataque');
    else Social.grudge(a,b.id,.5);
  }  // Guarda pago para um bem (SPEC Vigilância Eixo II, RE-14B, Issue #399, parte). cfg.guardaBem=0 devolve o anterior (só do grupo, salário .35, posto na caverna).
  // Aceita gente de fora: quem contrata compara a perda que evita (ameaça × o que tem a perder) com o risco de o forasteiro roubar ou fugir
  // (traço de fraude dele × falta de confiança). O salário é o meio entre o mínimo do guarda (menor com fome) e o teto de quem paga. O posto é o bem de maior valor.
  function guardTerms(s,a,b,threat,trust){
    const mesmo=a.group>=0&&a.group===b.group;
    if(s.cfg.guardaBem===0)return mesmo?{wage:.35,fora:false,post:null}:null;
    let crop=null,cv=0;
    for(const o of s.objects.values())if(o.kind==='plot'&&o.crop&&o.crop.planter===b.id&&o.crop.yield>cv&&Math.hypot(o.x-b.cave.x,o.y-b.cave.y)<300){crop=o;cv=o.crop.yield}
    const val=min(8,food(s,b)+cv+2*(b.capital||0)+(b.land?2:0));
    if(!mesmo&&threat*val<=.5*(a.strategy?.fraud||0)*(1-trust)*val)return null;
    const floor=.15+.2*min(1,food(s,a)/subsistence(a)),ceiling=min(.8,.1+.12*threat*val);
    if(ceiling<floor)return null;
    return {wage:(floor+ceiling)/2,fora:!mesmo,post:cv>food(s,b)?crop:null};
  }
  // Canal de trabalho por um só cálculo (R2-8, #533): quem tem terra, comida ou força compara, pelo mesmo rendimento por unidade do que o outro
  // produz (regras.js labor): (a) deixar trabalhar só (0), (b) repartir (parte do que o outro rende, sem pagar nem coagir), (c) pagar salário,
  // (d) arrendar a terra, (e) coagir. A saída do outro (terra livre por perto, parentes, outro grupo) é o ponto de ameaça: quem sai bem não aceita
  // pagar renda nem ficar sob coerção. Coerção exige captura (vantagem de força) ou dívida, tem custo de guarda e abre fuga (labor().escape).
  // Devolve {kind,share,wage,v} ou null. cfg.canalTrabalho=0 volta às condições anteriores (propriedade reconhecida, regras, confiança).
  function canal(s,a,b,dependence){
    const LP=typeof Regras!=='undefined'?Regras.labor(s,b,a):null;if(!LP)return null;
    const prod=LP.prod,out=openLand(s,a);
    let kin=0;for(const [id,w] of a.ties||[]){const x=s.all[id];if(x&&!x.dead&&x!==b&&w>.4&&!x.service)kin++}
    const exit=clamp(.6*out+.08*min(4,kin)+(a.group>=0&&a.group!==b.group?.1:0));
    const reserve=typeof Regras!=='undefined'?Regras.reserveArmy(s,b):0;
    const O=[];
    // (b) repartir: o outro fica com a maior parte; sem custo de guarda, rende pouco e quase não depende da saída.
    O.push({kind:'trabalho assalariado',share:.2,wage:.5*prod,v:.1*prod*(1-.5*exit),via:'repartir'});
    // (c) pagar: salário sobe com a saída e cai com o exército de reserva.
    const wage=prod*(.14+.36*out)*(1-.5*reserve);
    O.push({kind:'trabalho assalariado',share:.38,wage:.32*(1-.5*reserve),v:max(0,prod*.55-wage-.04)*.95,via:'pagar'});
    // (d) arrendar: só com terra própria; a renda tem teto na saída do outro.
    if(b.land>0)O.push({kind:'servidão',share:.28,wage:.16,v:max(0,.3*prod*(1-exit)-.02),via:'arrendar'});
    // (e) coagir: exige vantagem de força (captura) ou dívida; custa guarda e perde o trabalhador se ele foge.
    const debt=a.debtTo?.get(b.id)||0,adv=power(s,b)/max(.1,power(s,a));
    if((adv>=1.1||debt>=.5)&&LP.coerce>0)O.push({kind:'cativeiro',share:.65,wage:0,v:LP.coerce*(1-.5*exit)*(adv>=1.1?1:.6),via:'coagir'});
    let best=null;for(const o of O)if(o.v>0&&(!best||o.v>best.v))best=o;
    if(!best||best.v/prod<.1)return null;
    // O outro só aceita com necessidade acima da saída que tem (ponto de ameaça); coagido, a necessidade não conta.
    if(best.via!=='coagir'&&dependence+.3<exit)return null;
    return best;
  }
  function organize(s,a,b){
    if(!living(a,b,'aberto')||a.service||b.service||a.freeUntil>s.frame||a.clients||a.cave===b.cave)return;
    if(reach(s,a,b)>440||b.clients>=capOf(b))return;
    const surplus=food(s,b)-subsistence(b);
    if(surplus<1)return;
    const need=max(0,1-food(s,a)/subsistence(a));
    const weak=power(s,a)<power(s,b);
    const dependence=need+.35*min(1,a.debtTo?.get(b.id)||0)+
      (b.land&&!a.land&&Social.hasRule(s,'rent',a)?.5:0);
    const trust=Social.rel(a,b.id);
    const threat=(b.threat||0)+(b.danger||0)+(b.victimized||0);
    const military=power(s,a)>power(s,b)*.85&&threat>.25&&b.retainers<2;
    // Regime de trabalho: o detentor compara coagir e contratar (regras.js); terra livre e tarefas variadas encarecem a coerção.
    const LP=typeof Regras!=='undefined'?Regras.labor(s,b,a):null,cF=LP?LP.coerceF:1,kF=LP?LP.contractF:1;
    const g=guardTerms(s,a,b,threat,trust);
    const novo=s.cfg.canalTrabalho!==0,ch=novo&&!(military&&g&&trust>.35)?canal(s,a,b,dependence):null;
    if(military&&g&&trust>.35&&s.rng()<min(.5,.18*threat+.12*need)){
      bind(s,a,b,'guarda paga',0,g.wage);b.retainers++;
      a.service.fora=g.fora;a.service.post=g.post;if(g.fora)(s.tot??={}).guardaFora=(s.tot.guardaFora||0)+1;
    }else if(novo){
      if(!ch||!(s.rng()<min(.6,.1+.5*ch.v)))return;
      const tl=s.tot??={};tl['canal_'+ch.via]=(tl['canal_'+ch.via]||0)+1;
      if(ch.kind==='cativeiro')enslave(s,a,b,'coerção por '+(power(s,b)/max(.1,power(s,a))>=1.1?'força':'dívida'));
      else bind(s,a,b,ch.kind,ch.share,ch.wage);
    }else if(weak&&b.land>0&&dependence>.45&&Social.hasRule(s,'respect',a)&&
      s.rng()<.28*dependence*(Social.hasRule(s,'rent',a)?1.5:1)*cF*(1-.85*openLand(s,a))){
      // Domar: com terra livre por perto, ninguém aceita de bom grado depender de um senhor.
      bind(s,a,b,'servidão',.28,.16);
    }else if(b.capital>0&&dependence>.2&&trust>.3&&s.rng()<.32*dependence*kF){
      // Exército de reserva (Sweezy): quanto mais gente sem alternativa perto, menor o salário que o empregador precisa pagar.
      bind(s,a,b,'trabalho assalariado',.38,.32*(typeof Regras!=='undefined'?1-.5*Regras.reserveArmy(s,b):1));
    }else return;
    b.clients++;
  }
  function maintain(s,a,m){
    const v=a.service,b=s.all[v.patron];
    if(!living(a,b,v.kind)||b.service||reach(s,a,b)>600)return release(s,a,'perda de controle');
    const forced=v.kind==='cativeiro',land=v.kind==='servidão',guard=v.kind==='guarda paga';
    if(land&&!b.land&&!v.debt)return release(s,a,'perda da terra');
    if(!forced&&!guard&&!land&&!b.capital)return release(s,a,'perda dos meios de produção');
    // O guarda de fora pode roubar e fugir.
    if(v.fora&&s.rng()<.02*(a.strategy?.fraud||0)*max(0,1-Social.rel(a,b.id))){
      let loot=0;for(const k of s.econ.FOOD){if(loot>=2)break;loot+=s.econ.give(b,a,k,min(2-loot,b.stock[k]||0))}
      Social.observe(s,b,a.id,false,1.5);Social.grudge(b,a.id,.8);(s.tot??={}).guardaFurto=(s.tot.guardaFurto||0)+1;return release(s,a,'furto e fuga')
    }
    if(forced||land){
      let allies=0;
      for(const [id,w] of a.ties){
        const x=s.all[id];
        if(x&&x!==b&&!x.dead&&x.group===a.group&&w>.45&&x.service?.patron!==b.id)allies++;
      }
      const backing=Social.hasRule(s,'peace',a)?s.cfg.pressure:0;
      const escape=(.025+.02*min(5,allies)+.05*backing+.04*min(2,a.grudge.get(b.id)||0))
        *power(s,a)/max(.1,power(s,b))*(typeof Regras!=='undefined'?.5+1.5*Regras.freeLand(s,a):1);
      if(s.rng()<escape){if(typeof Regras!=='undefined')Regras.noteFlight(s);return release(s,a,forced?'fuga':'rompimento da dependência')}
    }
    if(!forced){
      let left=min(v.wage*(typeof Cuidado!=='undefined'?Cuidado.wageMul(s,v):1),max(0,food(s,b)-subsistence(b))),paid=0;
      const prices=s.econ.values(b);
      for(const k of s.econ.FOOD){
        if(left<=eps)break;
        const x=s.econ.give(b,a,k,left);paid+=x;left-=x;v.cost+=x*(prices[k]||0);
      }
      v.paid+=paid;m.wages=(m.wages||0)+paid;
      if(m.flows)m.flows.wage+=paid;
      v.arrears=paid<v.wage*.8*(typeof Cuidado!=='undefined'?Cuidado.wageMul(s,v):1)?v.arrears+1:0;
      if(v.arrears>=2)return release(s,a,'falta de pagamento');
      if(!land&&v.rounds>=3){
        const poorDeal=guard?!v.guards:(v.returns<v.cost*.6||v.returns>v.cost*4);
        if(s.rng()<(poorDeal?.45:.08))return release(s,a,'não renovação');
      }
      if(paid>eps)Social.tie(a,b,.12);
    }
    v.rounds++;
  }
  function obligation(s,a,produce,add,plan){
    const request=typeof Encargo!=='undefined'?Encargo.vale(s,a,a.productionRequest):a.productionRequest;
    if(s.cfg.productionPlans!==0&&request&&a.production[request.good]>eps){
      const metric=request.delegated?'patronOutput':'peerOutput';
      s.acc[metric]=(s.acc[metric]||0)+a.production[request.good];
      if(typeof Encargo!=='undefined')Encargo.fez(s,a,request,a.production[request.good]);
      const f=s.world.funds[request.fund];
      if(!a.service&&f?.built&&request.contributors>=2&&food(s,a)>subsistence(a)){
        const goods=produce(request.good,.12*request.support);
        if(Object.keys(goods).length)add(f,goods,{voluntary:true,productionPlan:true},'deposit');
      }
    }
    const v=a.service,b=v&&s.all[v.patron];
    if(!v||!living(a,b,v.kind))return;
    const pledge={service:v,done:false};
    if(v.kind==='guarda paga'){
      if(v.paid>0&&s.rng()<.4)plan.guards.push({obj:v.post&&!v.post.dead&&v.post.crop?v.post:b.cave,frac:.25,pledge,against:'outsiders'});
      return;
    }
    if(v.kind==='trabalho assalariado'&&(!v.paid||v.arrears||v.withholdUntil>s.frame))return;
    // Carson (#193) / guarda no campo de visão (#223.2): a entrega só é cobrada de quem o patrão,
    // ou um guarda pago por ele, vê trabalhando. Longe dos olhos o dependente retém parte da cota;
    // com muitos dependentes espalhados o patrão vê cada vez menos deles. Nenhuma penalidade por N:
    // a perda vem só da distância. cfg.monitor=0 volta ao antigo (cota sempre entregue).
    let share=v.share;
    if(s.cfg.monitor!==0){
      const R2=(s.cfg.watchR||280)**2,sees=x=>x&&!x.dead&&(x.x-a.x)**2+(x.y-a.y)**2<R2;
      let seen=sees(b);
      if(!seen)for(const g of b.guardsOf||[])if(sees(s.all[g])){seen=true;break}
      if(!seen){
        const base=v.kind==='cativeiro'?.7:v.kind==='servidão'?.4:.25;
        const loyal=min(1,a.ties.get(b.id)||0),spite=min(1,.5*(a.grudge.get(b.id)||0));
        const hold=clamp(base*(1-.7*loyal)+.3*spite);
        share*=1-hold;
        const K=s.carson||(s.carson={shirk:0,seen:0,unseen:0});K.shirk+=v.share*hold;K.unseen++;
      }else (s.carson||(s.carson={shirk:0,seen:0,unseen:0})).seen++;
    }
    const goods=produce('all',share);
    if(Object.keys(goods).length)add(b,goods,pledge,v.kind==='trabalho assalariado'?'work':v.kind==='cativeiro'?'forced':'rent');
  }
  function receipt(s,a,p,n){
    const b=p.to;
    if(n<=eps||b.kind!=='agent')return;
    if(p.flow==='tribute'||p.flow==='rent')b.dues=(b.dues||0)+n;
    const v=p.pledges.find(x=>x.service)?.service;
    if(!v)return;
    v.sent+=n;
    const prices=s.econ.values(b);
    const items=Object.entries(p.goods);
    const total=items.reduce((sum,[,q])=>sum+q,0);
    v.returns+=items.reduce((sum,[k,q])=>sum+q*(prices[k]||0),0)*n/max(eps,total);
    // Defeito oculto (#223.2, careIdx): peça que pede cuidado (ferramenta, roupa) feita por quem trabalha sob coerção
    // chega com desgaste que ninguém vê; ela quebra antes no uso. Vigiar não adianta: qualidade não se vê de longe.
    // O patrão só percebe aos poucos pelo que perde (b.flawRate), e isso baixa o valor que ele espera de capturar gente.
    if(s.cfg.hiddenFlaw!==0&&s.econ.wearUnit){
      const coerc=(v.kind==='cativeiro'?1:v.kind==='servidão'?.5:v.kind==='trabalho assalariado'?.15:0)*(typeof Cuidado!=='undefined'?Cuidado.flawMul(s,v):1);
      const loyal=min(1,a.ties.get(b.id)||0);
      let lost=0,got=0;
      for(const [k,q] of items){
        const G=s.econ.GOODS[k],care=s.econ.TOOLS.includes(k)?.8:G?.aff?.wear?.6:0,u=q*n/max(eps,total);
        if(!(u>eps))continue;got+=u*(prices[k]||0);
        if(!care||!coerc)continue;
        const d=care*coerc*(1-.7*loyal)*.5*u;
        if(d>eps){s.econ.wearUnit(b,k,d);lost+=d*(prices[k]||0);const F=s.flaw||(s.flaw={pieces:0,wear:0});F.pieces+=u;F.wear+=d}
      }
      v.returns-=lost;
      if(got>eps)b.flawRate=(b.flawRate||0)+.05*(lost/got-(b.flawRate||0));
      if(typeof Cuidado!=='undefined')Cuidado.note(s,v,lost,got);
    }
    s.acc.serviceOutput=(s.acc.serviceOutput||0)+n;
    if(v.kind==='cativeiro')Social.grudge(a,b.id,.15);
  }
  function inherit(s,a,heir){
    if(!heir||heir.dead)return;
    const inherited=[...a.claims].filter(id=>heir.claims.has(id)&&
      ['plot','tree','deposit','rock'].includes(s.objects.get(id)?.kind));
    heir.legacy=(heir.legacy||0)+inherited.length;
    for(const x of s.agents)if(x.service?.patron===a.id){
      const v=x.service;
      if(heir.adult&&living(x,heir)&&!heir.service&&v.kind==='servidão'&&inherited.length&&
         Social.hasRule(s,'respect',x)&&s.rng()<.5)v.patron=heir.id;
      else release(s,x,'morte do contratante ou senhor');
    }
  }
  function rite(s,t,participants){
    const ps=participants.filter(a=>!a.dead&&a.adult);
    for(const a of ps)a.rites=(a.rites||0)+1;
    const best=ps.sort((a,b)=>b.rites-a.rites)[0];
    if(!best||best.rites<2||ps.length<3)return;
    t.officiant=best.id;
    for(const a of ps)if(a!==best)Polity.addDefer(a,best,'rito',.14);
  }
  // Os mesmos vínculos que distribuem o produto permitem comunicar faltas locais.
  function productionPlans(s,adults,m){
    const contacts=new Map(adults.map(a=>[a,new Set()]));
    const participants=new Map();
    for(const a of adults){
      const f=s.world.funds[a.fund];
      if(!f?.built||!Object.values(a.ledger?.[f.id]?.sum||{}).some(n=>n>.2))continue;
      if(!participants.has(f.id))participants.set(f.id,[]);
      participants.get(f.id).push(a);
    }
    const connect=(a,b)=>{
      if(contacts.has(a)&&contacts.has(b)&&a!==b&&reach(s,a,b)<440)contacts.get(a).add(b);
    };
    for(const p of s.pacts){
      if(p.misunderstood||!Social.isIndividual(p))continue;
      if(![...p.ta,...p.tb].some(c=>['give','aid','deposit','build'].includes(c.verb)))continue;
      const a=s.all[p.a],b=s.all[p.b];
      connect(a,b);connect(b,a);
    }
    const goods=['f','g','w','s'];
    for(const a of adults){
      const peers=contacts.get(a),boss=a.service?.kind==='trabalho assalariado'&&s.all[a.service.patron];
      const pool=participants.get(a.fund);
      const members=pool?.includes(a)?pool.filter(b=>b!==a&&reach(s,a,b)<440):[];
      const voters=boss&&!boss.dead?[boss]:[...new Set([...peers,...members])];
      a.productionRequest=null;
      // Ordem do conselho do fundo (conselhos.js: planejador ou iteração participativa) vale antes do voto entre pares.
      const planned=typeof Conselhos!=='undefined'&&Conselhos.orderOf(s,a);
      if(planned){a.productionRequest=planned;const k=planned.planned==='plano'?'plannerRequests':'councilRequests';m[k]=(m[k]||0)+1;continue}
      if(!voters.length)continue;
      let mandate=false;
      if(!boss){
        const office=Social.G(s,a.group)?.gov?.oficio;
        const delegates=(office?.holders||[]).map(id=>s.all[id]).filter(x=>x&&voters.includes(x)&&(a.defer?.oficio?.get(x.id)||0)>1);
        mandate=delegates.length>0 && (typeof Reify==='undefined'||Reify.gate(s,a.group,'group:'+a.group));
        if(mandate)voters.splice(0,voters.length,...delegates);
        else voters.push(a);
      }
      const votes=new Map();
      for(const v of voters){
        const need=k=>(v.lastV?.[k]||0)/(1+v.stock[k]+v.cave.stock[k]);
        const good=goods.reduce((best,k)=>need(k)>need(best)?k:best);
        if(need(good)>.12)votes.set(good,(votes.get(good)||0)+1);
      }
      for(const [good,n] of votes)if(n>voters.length/2){
        const common=members.length&&!boss;
        a.productionRequest={good,support:n/voters.length,contributors:n,delegated:!!boss,mandate,fund:common?a.fund:null};
        if(typeof Encargo!=='undefined')Encargo.escreve(s,a,a.productionRequest,{modo:boss?'patrao':mandate?'delegado':'par',quem:boss?boss.id:mandate?voters[0].id:null});
        const k=boss?'patronRequests':mandate?'delegatedRequests':'peerRequests';m[k]=(m[k]||0)+1;
      }
    }
    // Trabalhadores com vínculo de ajuda podem negociar juntos depois de receber.
    const reviewed=new Set();
    for(const a of adults){
      const v=a.service;
      if(v?.kind!=='trabalho assalariado'||v.rounds<2||s.tick%4||reviewed.has(a))continue;
      const peers=[a,...[...contacts.get(a)].filter(b=>!reviewed.has(b)&&b.service?.kind===v.kind&&b.service.patron===v.patron)];
      const workers=peers.filter(b=>food(s,b)<subsistence(b)||b.service.returns>b.service.cost*1.5);
      if(workers.length<2||!workers.includes(a))continue;
      const b=s.all[v.patron];
      if(!b||b.dead)continue;
      for(const x of workers)reviewed.add(x);
      if(food(s,b)-subsistence(b)>workers.length*.6){
        for(const x of workers)x.service.wage=min(.65,x.service.wage+.05);
        event(s,a,workers.length+' trabalhadores negociaram juntos o pagamento de '+b.name);
      }else{
        for(const x of workers)x.service.withholdUntil=s.frame+FPM;
        event(s,a,workers.length+' trabalhadores suspenderam juntos as entregas a '+b.name);
      }
      m.collectiveBargains=(m.collectiveBargains||0)+1;
    }
  }
  function minute(s,m){
    const adults=s.agents.filter(a=>a.adult&&!a.dead);
    if(s.cfg.productionPlans!==0)productionPlans(s,adults,m);
    for(const t of s.temples||[])if(t.officiant!=null&&s.all[t.officiant]?.dead)t.officiant=null;
    for(const a of s.agents){
      a.clients=0;a.retainers=0;a.roles=[];a.dues=(a.dues||0)*.88;
      a.land=0;a.capital=0;a.guardsOf=null;
      if(a.civic)a.civic*=.96;
      if(a.officeGroup!==a.group||a.group<0)a.tenure=0;
    }
    for(const a of s.agents){const v=a.service;if(!a.dead&&v?.kind==='guarda paga'){const b=s.all[v.patron];if(b)(b.guardsOf||(b.guardsOf=[])).push(a.id)}}
    for(const a of adults){
      for(const id of a.claims){
        const o=s.objects.get(id);
        if(o&&!o.dead&&['plot','tree','deposit','rock'].includes(o.kind)&&Social.owner(s,o)?.id===a.id)a.land++;
      }
      a.capital=s.econ.TOOLS.filter(k=>a.stock[k]+a.cave.stock[k]>=.75).length;
      const b=a.service&&s.all[a.service.patron];
      if(b){b.clients++;if(a.service.kind==='guarda paga')b.retainers++}
    }
    for(const d of s.tech.devices)if(!d.dead&&s.all[d.owner])s.all[d.owner].capital++;
    for(const a of adults)if(a.service)maintain(s,a,m);
    // Reinvestimento: quem lucra com trabalho alheio e já ocupa toda a capacidade decide ampliar os meios
    // de produção. Só muda o valor que dá às ferramentas; quem consome tudo ou não lucra não investe.
    const profit=new Map(),lacks=new Map(),relKey=new Map(),clientsOf=new Map();
    for(const a of adults){
      const v=a.service;if(!(s.cfg.reinvestSync===0?v?.kind==='trabalho assalariado':reinvestDependent(v)))continue;
      if(v.kind==='trabalho assalariado'){const net=v.returns-v.cost,d=net-(v.lastNet??net);v.lastNet=net;profit.set(v.patron,(profit.get(v.patron)||0)+d)}
      // Ferramentas que faltam aos dependentes (as mesmas que regras.js S-W2 repassa).
      relKey.set(v.patron,v.kind==='trabalho assalariado'?'labor:wage':'labor:'+v.kind);
      if(!clientsOf.has(v.patron))clientsOf.set(v.patron,[]);clientsOf.get(v.patron).push(a);
      let L=lacks.get(v.patron);if(!L)lacks.set(v.patron,L={});
      for(const k of s.econ.TOOLS)if(needsTool(a,k))L[k]=(L[k]||0)+1;
    }
    for(const b of adults){
      const d=profit.get(b.id);
      b.profit=.7*(b.profit||0)+.3*(d||0);b.lackTools=lacks.get(b.id)||null;
      const thrift=1-.6*(b.cul?.[0]??.4);
      // SPEC §17: só reinveste quem trata a relação de trabalho como instituição real (Reify); cfg.reifyEstratos=0 desliga o portão.
      if(relKey.has(b.id))b.relKey=relKey.get(b.id);
      // #573: a relação é real quando é real para os dois lados: média entre o patrão e seus dependentes (cfg.reifyUso=0: só o patrão).
      const pronto=s.cfg.reifyEstratos===0||typeof Reify==='undefined'||(s.cfg.reifyUso===0?Reify.has(s,b,b.relKey||'labor:wage'):Reify.has(s,[b,...(clientsOf.get(b.id)||[])],b.relKey||'labor:wage',Reify.THETA,1));
      if(!pronto&&b.profit>0&&b.clients>=capOf(b))m.reinvestBarrado=(m.reinvestBarrado||0)+1;
      b.invest=pronto&&b.profit>0&&b.clients>=capOf(b)?Math.min(1,b.profit*2)*thrift:(b.invest||0)*.8;
      // Preferência por liquidez (SPEC §6/§7, Kalecki, #150): quem guarda crédito de terceiros (marcas que outros emitiram) e crê pouco no crédito
      // (instBelief credit:fiat baixa) ou vê corrida às marcas (s.moeda.corrida) segura a liquidez em vez de investir: b.invest cai até 60%, o que
      // derruba o lucro dos demais no ciclo seguinte. Sem marcas na mão não há o que reter; sem crença formada, também não age. cfg.liquidez=0 desliga.
      if(s.cfg.liquidez!==0&&b.invest>0){
        const held=b.tokens?.filter(t=>!t.dead&&t.issuer!==b.id).length||0,bel=b.instBelief?.['credit:fiat'];
        if(held>0&&bel){
          const hoard=Math.min(.6,(s.cfg.liquidez??1)*Math.min(1,held/3)*(1-bel.s)*(.5+(s.moeda?.corrida||0)));
          if(hoard>.01){b.invest*=1-hoard;m.investRetido=(m.investRetido||0)+hoard}
        }
      }
      if(b.invest>.05){m.reinvestors=(m.reinvestors||0)+1;if(!b.investedOnce){b.investedOnce=true;event(s,b,b.name+' passou a reinvestir o lucro em meios de produção.')}}
    }
    // Quem não tem grupo também procura (ou é procurado por) quem tem terra ou ferramentas por perto.
    const rico=b=>s.cfg.canalTrabalho!==0&&food(s,b)-subsistence(b)>=3;
    const owners=adults.filter(b=>!b.service&&(b.land||b.capital||rico(b))&&b.clients<capOf(b));
    for(const a of adults){
      if(a.group>=0||a.service||a.clients||a.freeUntil>s.frame)continue;
      let best=null,score=0;
      for(const b of owners){
        if(b===a||b.cave===a.cave||b.clients>=capOf(b))continue;
        const d=reach(s,a,b);if(d>440)continue;
        const v=(food(s,b)-subsistence(b))*(.5+Social.rel(a,b.id))/(1+d/200);
        if(v>score){score=v;best=b}
      }
      if(best)organize(s,a,best);
    }
    for(const g of s.groups){
      const members=g.members.map(id=>s.all[id]).filter(a=>a?.adult&&!a.dead);
      if(members.length<2)continue;
      const patrons=members.filter(a=>!a.service&&(a.land||a.capital||a.threat||a.danger||rico(a)));
      for(const a of members){
        if(a.service||a.clients)continue;
        let best=null,score=0;
        for(const b of patrons){
          if(b===a||b.service||b.clients>=capOf(b)||b.cave===a.cave)continue;
          const v=(food(s,b)-subsistence(b))*(.5+Social.rel(a,b.id))/(1+reach(s,a,b)/200);
          if(v>score){score=v;best=b}
        }
        if(best)organize(s,a,best);
      }
      for(const a of members){
        const office=['fala','juizo','partilha'].some(d=>g.gov?.[d]?.holders.includes(a.id))||
          (g.leader===a.id&&s.pacts.some(p=>!p.imposed&&(p.ga===g.id&&p.a===a.id||p.gb===g.id&&p.b===a.id)));
        a.officeGroup=g.id;
        a.tenure=office?(a.tenure||0)+1:0;
        if(a.tenure>=3)a.roles.push('político');
        if(a.legacy&&a.land&&a.dues>.3&&office)a.roles.push('nobre');
        if(a.rites>=2&&s.temples?.some(t=>t.officiant===a.id))a.roles.push('oficiante');
      }
    }
    for(const a of adults){
      const v=a.service;
      if(!v)continue;
      const b=s.all[v.patron];
      if(!living(a,b,v.kind))continue;
      if(v.kind==='cativeiro')a.roles.push('pessoa escravizada');
      if(v.rounds<2)continue;
      if(v.kind==='guarda paga'&&v.guards)a.roles.push('guerreiro');
      if(v.kind==='servidão'&&v.sent>eps){
        a.roles.push('servo');
        if(b.land&&(b.retainers||b.tenure>=3))b.roles.push('senhor feudal');
      }
      if(v.kind==='trabalho assalariado'&&v.sent>eps&&v.paid>eps){
        a.roles.push('trabalhador assalariado');
        if(b.capital&&v.returns>v.cost)b.roles.push('capitalista');
      }
    }
    m.roles={};
    for(const a of adults){
      if(typeof Seda!=='undefined'&&Seda.wearing(s,a))a.roles.push('portador de seda');
      a.roles=[...new Set(a.roles)];
      for(const role of a.roles)m.roles[role]=(m.roles[role]||0)+1;
    }
  }
  return {reinvestThreshold,reinvestDependent,needsTool,tell,views,values,movement,money,capture,enslaveValue,enslave,obligation,receipt,inherit,minute,rite};
})();
