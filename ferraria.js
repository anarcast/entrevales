/* Oficina do ferreiro: um edifício fixo no mapa, não um aparelho da caverna.
     Quem tem minério, conhece a fundição ou quer peças de metal a constrói (madeira, pedra e argila) perto da caverna ou do minério.
     Dentro dela qualquer um que tenha acesso funde minério em barra (com carvão), forja ferramenta e armadura (com barra) e conserta a oficina.
     Acesso: o dono, o grupo do dono e quem paga uma taxa em espécie ao dono (barras ou fundição); o dono pode fechá-la a estranhos.
   Não decide nada de antemão: só existe se alguém a quiser; as taxas e quem entra saem do trato entre as pessoas.
   cfg.ferraria=0 desliga. Contadores s.tot.fer*. */
const Ferraria = (() => {
  'use strict';
  const {min,max,hypot,floor,round}=Math;
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  const KINDS=new Set(['buildsmithy','smelt','forge','tendsmithy','digore']);
  const ORE={o:'bc',fe:'bf',ag:'bp',au:'bo'};
  const FUEL=['cv','cm','w'];const FQ={cv:.4,cm:.4,w:1.2};
  // Peças forjadas: (insumos). O resultado é unitário.
  const PARTS={kf:{bf:.5,w:.3},pf:{bf:.6,w:.3},hf:{bf:.5,w:.3},lf:{bf:.4,w:.3},am:{bf:1.4,cc:.5},gr:{bf:.8}};
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const F=s=>s.fer??={list:[],serial:0};
  const smithies=s=>F(s).list.filter(x=>!x.dead);
  const have=(a,k)=>CavernaUso.available(a,k);
  const sameGroup=(s,a,b)=>a.group>=0&&b&&a.group===b.group;
  // Acesso: 2 = dono ou grupo, 1 = estranho que paga taxa, 0 = fechada para ele.
  function access(s,a,m){
    if(typeof Incomodo!=='undefined'&&Incomodo.parada(s,m))return 0; // forja apagada a pedido dos vizinhos (#796)
    if(m.owner===a.id||m.builder===a.id||m.contributors?.has(a.id))return 2;
    if(m.fundingFund!=null&&a.fund===m.fundingFund)return 2;
    const o=s.all?.[m.owner];
    if(sameGroup(s,a,o))return 2;
    return m.open?1:0;
  }
  function init(s){F(s)}
  function near(s,a,R=420){
    let best=null,bd=1e9;
    for(const m of smithies(s)){
      if(!m.built||access(s,a,m)===0)continue;
      const d=dist(a.cave,m);if(d<R&&d<bd){bd=d;best=m}
    }
    return best;
  }
  // Para quem só quer saber se há uma forja ao alcance (peças de metal na caverna, oficios.js).
  function forgeAt(s,a){return !!near(s,a,320)}
  // Capacidade ociosa: se as oficinas que já existem quase não têm clientes, outra rende pouco. Vale 0 a 1.
  function idle(s){const L=smithies(s).filter(x=>!x.dead&&s.frame-(x.born||0)>FPM*8);if(!L.length)return 0;return L.filter(x=>(x.users?.size||0)<=1).length/L.length}
  function sitePlan(s,a){
    const W=s.world;let dep=null,bd=520;
    for(const d of W.deposits||[])if(ORE[d.res]&&d.stock>d.max*.15){const dd=dist(a.cave,d);if(dd<bd){bd=dd;dep=d}}
    const doMapa=typeof MapaFundo!=='undefined'?MapaFundo.minerio(s,a,ORE):undefined;if(doMapa){dep=doMapa;bd=dist(a.cave,dep)} // RF-22: minério pelo que se ouviu
    if(!dep)for(const d of W.deposits||[])if(ORE[d.res]&&d.stock>.6){const dd=dist(a.cave,d);if(dd<900&&(!dep||dd<dist(a.cave,dep)))dep=d}
    for(let k=0;k<8;k++){
      const ang=s.rng()*6.283,r=70+s.rng()*50;
      let cx=a.cave.x,cy=a.cave.y;
      if(dep){const f=min(.5,200/max(1,bd));cx+=(dep.x-cx)*f;cy+=(dep.y-cy)*f}
      const x=round(cx+Math.cos(ang)*r),y=round(cy+Math.sin(ang)*r*.7);
      if(W.bank(x,y)<25||x<30||y<30||x>W.w-30||y>W.h-30)continue;
      if(smithies(s).some(m=>dist(m,{x,y})<160)||typeof Incomodo!=='undefined'&&!Incomodo.longe(s,a,x,y))continue;
      return {x,y,dep};
    }
    return null;
  }
  // Financiamento com os estoques reais e direito de uso do financiador.
  function funding(s,a,requested){
    const cost=(stock,reserve=0)=>stock('s')>=1&&stock('w')>=4+reserve?{w:4,s:1}:stock('w')>=7+reserve?{w:7,s:0}:null;
    const self=cost(k=>have(a,k));
    if((!requested||requested.kind==='self')&&self)return {kind:'self',cost:self};
    if(requested?.kind==='self'||s.cfg.smithyFunding===0)return null;
    const patron=a.service&&s.all[a.service.patron];
    if(patron&&!patron.dead&&patron.adult&&patron!==a&&dist(patron.cave,a.cave)<460&&
       s.econ.foodOf(patron.stock)+s.econ.foodOf(patron.cave.stock)>=1.5*max(1,patron.household||1)&&
       (!requested||requested.kind==='patron'&&requested.id===patron.id)){
      const c=cost(k=>have(patron,k),2);
      const wants=s.econ.values(patron);
      const benefit=max(wants.kf||0,wants.pf||0,wants.hf||0,wants.lf||0,wants.am||0)+
        min(1,have(patron,'fe')+have(patron,'o')+have(patron,'bf'))*.4;
      if(c&&benefit>.4)return {kind:'patron',id:patron.id,cost:c};
    }
    if(CapitalColetivo.on(s))return null;
    const f=a.fund!=null?s.world.funds[a.fund]:null;
    if(f?.built&&a.group>=0&&f.group===a.group&&dist(a.cave,f)<460&&
       (!requested||requested.kind==='fund'&&requested.id===f.id)&&
       Reify.has(s,a.group,'fund:'+f.id,Reify.THETA_COLETIVO)){
      const c=cost(k=>f.stock[k]||0,2);
      if(c)return {kind:'fund',id:f.id,cost:c};
    }
    return null;
  }
  const projectOn=s=>Valor.on(s)&&s.cfg.valorFerraria!==0;
  // Net output that an accessible workshop enables. Stock supports the first days of
  // work; a nearby mine supports repeated batches, at the cost of extraction and travel.
  function productionFlow(s,a,ctx,site,integrity=1,dep=null){
    const E=s.econ,V=ctx.V;
    const fuel=FUEL.find(k=>have(a,k)>=FQ[k]);
    const trips=ctx.travel(site);
    let flow=0,iron=0;
    if(fuel){
      for(const [k,bar] of Object.entries(ORE)){
        const local=have(a,k),mining=dep?.res===k&&dep.stock>=1;
        const q=min(2,local+(mining?1:0));
        if(q<1)continue;
        const output=q*(fuel==='w'?.45:.6)*(.8+.35*E.sk(a,'k'))*(.85+.3*integrity);
        const profit=ctx.gain(bar,output)-q*(V[k]??.1)-FQ[fuel]*(V[fuel]??.1)-ctx.work(.7)-trips
          -(mining&&local<1?ctx.work(.7)+ctx.travel(dep):0);
        const batches=min(1,(local+(mining?1:0))/2,have(a,fuel)/FQ[fuel]);
        flow=max(flow,max(0,profit)*batches/5);
        if(bar==='bf')iron=output*batches;
      }
    }
    // A new piece is useful only while the buyer needs that grade of tool.
    let best=0;
    for(const [k,rec] of Object.entries(PARTS)){
      const g=E.GOODS[k];if(!g||(V[k]??0)<.2)continue;
      if(g.tool&&E.toolTier(a,g.tool)>=g.tier)continue;
      if(k==='am'&&s.armorOf?.(a)>=.45)continue;
      if(Object.entries(rec).some(([r,n])=>have(a,r)+(r==='bf'?iron:0)<n))continue;
      const cost=Object.entries(rec).reduce((v,[r,n])=>v+n*(V[r]??.1),0);
      const success=min(1,.55+.4*min(1,E.sk(a,'k'))+.1*integrity);
      best=max(best,success*ctx.gain(k,1)-cost-ctx.work(.6)-trips);
    }
    return flow+best/5;
  }
  function options(s,a,ctx){
    if(s.cfg.ferraria===0||!a.adult||a.pregnant)return;
    if(s.frame<(a.ferAt||0))return;
    a.ferAt=s.frame+floor(FPM*(.5+1.2*s.rng()));
    const E=s.econ,G=E.GOODS,V=ctx.V;
    const ore=Object.keys(ORE).reduce((v,k)=>v+have(a,k),0);
    const bars=['bc','bf'].reduce((v,k)=>v+have(a,k),0);
    const knows=[...(a.tech||[])].some(id=>s.tech?.byId.get(id)?.op==='fundir');
    const want=max(V.kf||0,V.pf||0,V.lf||0,V.hf||0,V.am||0);
    const m=near(s,a);
    // 1. Construir: ninguém por perto com uma oficina e eu tenho motivo (minério, saber fundir, desejo de peças).
    const finance=!m&&!CapitalColetivo.openNear(s,'ferrariaColetiva',a.cave,420)&&!smithies(s).some(x=>dist(x,a.cave)<460&&access(s,a,x)>0)?funding(s,a):null;
    if(finance){
      const plan=sitePlan(s,a);
      if(plan){
        const drive=.3*min(3,ore)+(knows?.7:0)+.8*want+.3*min(1,bars)+(plan.dep?.7*(.4+(a.strategy?.invent??.5)):0);
        const v=.2+drive+.25*(a.strategy?.invent??.5)+.2*(a.solidarity??.5)-ctx.work(1.2)-.4*ctx.travel({x:plan.x,y:plan.y})-.3*(V.s||.3)-(s.cfg.idleW??.35)*idle(s);
        const task={kind:'buildsmithy',site:{x:plan.x,y:plan.y,kind:'spot',uid:'spotF'},t:1.2,...(finance.kind==='self'?{}:{finance})};
        if(projectOn(s)){
          const payer=finance.kind==='patron'?s.all[finance.id]:a;
          const prices=payer===a?V:E.values(payer);
          const material=Object.entries(finance.cost).reduce((sum,[k,q])=>sum+q*(prices[k]??.1),0);
          const flow=productionFlow(s,a,ctx,task.site,1,plan.dep)*(1-.5*idle(s));
          // The entire construction is completed by one successful task.
          ctx.consider(task,Valor.projeto(s,a,{fluxoPorMin:flow,vida:1/.0006,
            custoMaterial:material,custoTurno:ctx.work(task.t)+ctx.travel(task.site)}));
        }else if(drive>.4)ctx.consider(task,v);
      }
    }
    // 1b. Buscar minério na jazida mais próxima, para quem tem uma oficina ao alcance e combustível para fundir.
    const hasFuel=FUEL.some(k=>have(a,k)>=FQ[k]);
    if(ore<2&&(hasFuel||have(a,'w')>=3)&&(m||knows||E.toolTier(a,'pick')>0||(a.curiosity||.6)>.7)){
      // Ferro pesa mais: é ele que vira ferramenta e armadura. Quem já tem cobre na mão procura outro minério.
      let dep=null,bd=900,bs=1e9;
      for(const d of s.world.deposits||[])if(ORE[d.res]&&d.stock>.6&&(typeof Spots==='undefined'||Spots.knows(s,a,d))){
        const dd=dist(a.cave,d);if(dd>=900)continue;
        const sc=dd-(d.res==='fe'?350+250*min(1,want):0)+(have(a,d.res)>=1?400:0)+(d.res==='o'&&have(a,'bf')<.5&&have(a,'fe')<1?120:0);
        if(sc<bs){bs=sc;bd=dd;dep=d}}
      if(dep){
        const pk=E.toolTier(a,'pick');
        const v=1.7+.5*(m?1:0)+.4*(knows?1:0)+.5*min(1,want)+.4*(a.strategy?.explore??.5)+.3*(a.curiosity||.6)+.1*pk-ctx.work(.7)-.3*ctx.travel(dep);
        ctx.consider({kind:'digore',site:dep,t:.7},v);
      }
    }
    if(!m)return;
    const acc=access(s,a,m),fee=acc===2?0:.15;
    const tr=ctx.travel(m);
    // 2. Fundir minério em barra.
    const fuelK=FUEL.find(k=>have(a,k)>=FQ[k]);
    if(fuelK){
      for(const k of Object.keys(ORE)){
        if(have(a,k)<1)continue;
        const out=min(have(a,k),2)*.6*(.8+.35*E.sk(a,'k'))*(1-fee);
        const bar=ORE[k];
        const v=1.6+max(.2,ctx.gain(bar,out))-ctx.work(.7)-.4*tr-.5*.4*(V[fuelK]??.2);
        ctx.consider({kind:'smelt',site:m,ore:k,fuel:fuelK,t:.7},v);
      }
    }
    // 3. Forjar peça.
    for(const [k,rec] of Object.entries(PARTS)){
      const g=G[k];if(!g||(V[k]??0)<.2)continue;
      if(g.tool&&E.toolTier(a,g.tool)>=g.tier)continue;
      if(k==='am'&&s.armorOf?.(a)>=.45)continue;
      if(Object.entries(rec).some(([r,n])=>have(a,r)<n*(1+fee*.5)))continue;
      const cost=Object.entries(rec).reduce((v,[r,n])=>v+n*(V[r]??.2)*.4,0);
      ctx.consider({kind:'forge',site:m,part:k,t:.6},1.2+V[k]-cost-ctx.work(.6)-.4*tr-.15*fee);
    }
    // 4. Consertar a oficina que uso.
    if(m.integrity<.5&&have(a,'w')>=.3){
      const task={kind:'tendsmithy',site:m,t:.4};
      if(projectOn(s)){
        const restored=min(1,m.integrity+.35);
        const current=productionFlow(s,a,ctx,m,m.integrity);
        const future=productionFlow(s,a,ctx,m,restored);
        const value=Valor.projeto(s,a,{fluxoPorMin:future-current,vida:restored/.0006,
          custoMaterial:.3*(V.w??.1),custoTurno:ctx.work(.4)+tr});
        ctx.consider(task,value);
      }else ctx.consider(task,.15+.7*(1-m.integrity)+.3*(m.owner===a.id?1:0)-ctx.work(.4)-.4*tr);
    }
  }
  const owner=(s,m)=>s.all?.[m.owner];
  function pay(s,a,m,k,q){
    const o=owner(s,m),fund=m.fundingFund!=null?s.world.funds[m.fundingFund]:null;
    if(q<=1e-9||!fund&&(!o||o===a))return 0;
    const x=s.econ.give(a,fund||o.cave,k,q);
    if(x>1e-9){tally(s,'ferTaxa',x);m.fees=(m.fees||0)+x;}
    return x;
  }
  function finish(s,a,t){
    const E=s.econ,m=t.site;
    if(t.kind==='buildsmithy'){
      const shared=t.capital;
      if(shared&&(!CapitalColetivo.on(s)||shared.type!=='ferrariaColetiva'||!shared.done||!s.works.includes(shared)||shared.capital.installed))return 0;
      const finance=shared?{kind:'shared',cost:{}}:funding(s,a,t.finance||{kind:'self'});
      if(!finance||!shared&&CapitalColetivo.openNear(s,'ferrariaColetiva',t.site,160))return 0;
      if(smithies(s).some(x=>dist(x,t.site)<160))return 0;
      if(typeof Estado!=='undefined'&&Estado.permit&&!Estado.permit(s,a,t.site,'smithy'))return 0;
      const payer=finance.kind==='patron'?s.all[finance.id]:a;
      const fund=finance.kind==='fund'?s.world.funds[finance.id]:null;
      for(const [k,q] of Object.entries(finance.cost))if(q>0)
        s.acc.input[k]+=fund?E.draw(fund.stock,k,q):E.use(payer,k,q);
      const o={id:F(s).serial++,uid:'F'+F(s).serial,kind:'smithy',x:round(t.site.x),y:round(t.site.y),owner:payer.id,group:a.group,built:true,integrity:1,born:s.frame,open:(a.solidarity??.5)>.3,
        users:new Map([[a.id,s.frame]]),fees:0,smelted:0,forged:0,dead:false,claims:new Map(),guards:new Set(),crew:0};
      if(shared){o.contributors=new Set(shared.builders.keys());if(shared.capital.fundSpent>0)o.fundingFund=shared.capital.fund;tally(s,'ferFundedShared')}
      else if(finance.kind!=='self'){
        o.builder=a.id;
        if(fund)o.fundingFund=fund.id;
        tally(s,fund?'ferFundedCommon':'ferFundedPatron');
      }
      s.register(o);F(s).list.push(o);Social.claim?.(s,payer,o,1);
      tally(s,'ferBuilt');
      s.emit('build',a.id,a.name+' construiu uma oficina de ferreiro.',1,o.x,o.y);
      a.detail='Construiu uma oficina de ferreiro.';return 1;
    }
    if(t.kind==='digore'){
      const d=t.site;if(!d||d.stock<.2)return 0;
      const free=max(0,E.hand(a)-E.load(a.stock));if(free<.2)return 0;
      const got=E.draw(d,'stock',min(free,d.stock,1.2*(.6+.25*E.toolTier(a,'pick'))*(.8+.3*E.sk(a,'s'))));
      if(got<=0)return 0;
      E.produce(s,a,d.res,got);if(E.toolTier(a,'pick'))E.wearTool?.(s,a,'pick',.05);
      tally(s,'ferOre',got);a.detail='Tirou minério da jazida.';return 1;
    }
    if(!m||m.dead)return 0;
    const acc=access(s,a,m);if(acc===0)return 0;
    m.users.set(a.id,s.frame);
    if(!m||m.dead)return 0;
    if(t.kind==='tendsmithy'){
      if(have(a,'w')<.3)return 0;
      s.acc.input.w+=E.use(a,'w',.3);m.integrity=min(1,m.integrity+.35);tally(s,'ferTend');a.detail='Consertou a oficina.';return 1;
    }
    if(t.kind==='smelt'){
      const k=t.ore,fk=t.fuel;
      const q=min(have(a,k),2);
      if(q<1||have(a,fk)<FQ[fk])return 0;
      s.acc.input[k]+=E.use(a,k,q);s.acc.input[fk]+=E.use(a,fk,FQ[fk]);
      const bar=ORE[k];
      // Oficina gasta com o uso; quem entende de ofício rende mais.
      const out=q*(fk==='w'?.45:.6)*(.8+.35*E.sk(a,'k'))*(.85+.3*m.integrity);
      const made=E.produce(s,a,bar,out);
      if(acc===1)pay(s,a,m,bar,made*.15);
      m.smelted+=made;m.integrity=max(0,m.integrity-.012);
      tally(s,'ferSmelt',made);a.detail='Fundiu '+(E.GOODS[k]?.name||k)+' na oficina.';return 1;
    }
    if(t.kind==='forge'){
      const rec=PARTS[t.part];if(!rec)return 0;
      const fee=acc===2?0:.07;
      for(const [r,n] of Object.entries(rec))if(have(a,r)<n*(1+fee))return 0;
      for(const [r,n] of Object.entries(rec)){
        s.acc.input[r]+=E.use(a,r,n);
        if(fee&&r==='bf')pay(s,a,m,r,n*fee);
      }
      const ok=.55+.4*min(1,E.sk(a,'k'))+.1*m.integrity;
      if(s.rng()<ok){E.produce(s,a,t.part,1);m.forged++;tally(s,'ferForged');a.detail='Forjou '+(E.GOODS[t.part]?.name||t.part)+'.'}
      else a.detail='A peça rachou na forja.';
      m.integrity=max(0,m.integrity-.02);
      return 1;
    }
    return 0;
  }
  function label(s,a,t){
    return t.kind==='buildsmithy'?['Erguendo uma oficina de ferreiro','build']:t.kind==='smelt'?['Fundindo minério','craft']:t.kind==='forge'?['Forjando uma peça','craft']:t.kind==='digore'?['Tirando minério','stone']:['Consertando a oficina','build'];
  }
  function minute(s){
    if(s.cfg.ferraria===0)return;
    for(const m of smithies(s)){
      m.integrity=max(0,m.integrity-.0006);
      if(m.integrity<=0){m.dead=true;s.objects.delete(m.uid);tally(s,'ferLost');s.emit('destroy',m.owner,'Uma oficina de ferreiro ruiu.',0,m.x,m.y)}
    }
  }
  function summary(s){
    const t=s.tot||{};
    return {oficinas:smithies(s).length,construidas:t.ferBuilt||0,perdidas:t.ferLost||0,barras:+(t.ferSmelt||0).toFixed(1),pecas:t.ferForged||0,
      taxas:+(t.ferTaxa||0).toFixed(2),reparos:t.ferTend||0,financiadasPatrao:t.ferFundedPatron||0,financiadasFundo:t.ferFundedCommon||0,
      usuariosDistintos:new Set(smithies(s).flatMap(m=>[...m.users.keys()])).size};
  }
  return {ORE,FUEL,FQ,KINDS,init,options,finish,label,minute,summary,smithies,forgeAt,near,access,sitePlan};
})();
