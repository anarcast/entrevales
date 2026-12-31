/* RF-19 (#736): direitos anotados e propostas com suporte físico.
   A ficha só é resgatável enquanto seu suporte e encarregado existem. */
const ConselhosEscrita = (() => {
  const FPM=120,EPS=1e-8;
  const KINDS=new Set(['writeCouncilToken','writeCouncilSession','transferCouncilToken']);
  const on=s=>s.cfg.conselhosEscrita!==0&&s.cfg.councils!==0&&s.cfg.councils!==false&&typeof EscritaRelatos!=='undefined'&&EscritaRelatos.on(s)&&!!Knowledge.record;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const tally=(s,k,n=1)=>{const T=s.tot??={};T[k]=(T[k]||0)+n};
  const literacy=(s,a)=>a&&!a.dead&&a.writing_system&&Lang.level(s,a)>=4;
  const value=(ctx,k,n)=>n*(ctx.V[k]??.3);
  const cost=(ctx,k)=>k==='wood'?value(ctx,'w',.15):k==='clay'?value(ctx,'a',.1)+value(ctx,'w',.05):value(ctx,'s',.5);
  function houseKeeper(s,h){const a=h&&!h.dead?s.all[h.keeper]:null;return literacy(s,a)?a:null}
  function valid(s,r){
    if(!r||r.cancelled||!Knowledge.valid(s,r))return false;
    const pos=Knowledge.position(s,r);if(!pos||(s.fires||[]).some(f=>dist(f,pos)<24))return false;
    if(r.site)return !!houseKeeper(s,r.site);
    const holder=s.all[r.holder];
    return r.kind==='councilSession'?!!pos:!!holder&&!holder.dead;
  }
  function records(s,C,kind){return (s.knowledge?.records||[]).filter(r=>r.kind===kind&&r.fund===C.id&&valid(s,r))}
  const tokens=(s,C)=>records(s,C,'councilToken');
  const balance=(s,C,id)=>tokens(s,C).reduce((v,r)=>v+(r.account===id?(r.balance||0):0),0);
  const reserveHere=(s,C,r)=>!!r.site||dist(Knowledge.position(s,r),s.world.funds[C.id])<100;
  const pot=(s,C)=>tokens(s,C).reduce((v,r)=>v+(reserveHere(s,C,r)?r.reserve||0:0),0);
  function hasTokens(s,C){return tokens(s,C).length>0}
  function house(s,C){
    return (s.knowledge?.records||[]).find(r=>r.fund===C.id&&r.site&&['ledger','councilToken','councilSession'].includes(r.kind)&&valid(s,r))?.site||null;
  }
  function houseToken(s,C){return tokens(s,C).find(r=>r.site)||null}
  const nominal=(s,C)=>tokens(s,C).reduce((v,r)=>v+(r.balance||0)+(r.reserve||0),0);
  function sync(s,C){
    C.tokens.clear();C.pot=pot(s,C);
    for(const r of tokens(s,C)){
      C.tokens.set(r.account,(C.tokens.get(r.account)||0)+(r.balance||0));
    }
    C.writingNominal=nominal(s,C);
  }
  function accrue(s,C,ms,share){
    const keep=s.cfg.tokenDecay??.97,M=C.pendingTokens??=new Map();
    C.writingTokenOn=true;
    const lost=Math.max(0,(C.writingNominal||0)-nominal(s,C));if(lost>EPS)tally(s,'fichasSuporteIndisponiveis',lost);
    for(const r of tokens(s,C)){r.balance=(r.balance||0)*keep;r.reserve=(r.reserve||0)*keep}
    for(const a of ms)M.set(a.id,(M.get(a.id)||0)*keep+(C.work.get(a.id)||0)*share);
    for(const [id] of M)if(!C.mem.has(id))M.delete(id);
    sync(s,C);
  }
  function clear(s,C){
    if(C.writingTokenOn){
      const outstanding=nominal(s,C);if(outstanding>EPS)tally(s,'fichasSuporteCanceladas',outstanding);
      for(const r of s.knowledge?.records||[])if(r.kind==='councilToken'&&r.fund===C.id&&!r.cancelled)r.cancelled=true;
      C.pendingTokens?.clear();C.writingTokenOn=false;
      sync(s,C);
    }
  }
  function spend(s,C,id,amount,reserve=false){
    let left=Math.max(0,amount);
    const field=reserve?'reserve':'balance';
    for(const r of tokens(s,C)){
      if(reserve?!reserveHere(s,C,r):r.account!==id)continue;
      const n=Math.min(left,r[field]||0);
      r[field]-=n;left-=n;if(left<=EPS)break;
    }
    sync(s,C);if(amount-left>EPS&&typeof ReifyRegimes!=='undefined')ReifyRegimes.account(s,s.all[id],'fund',C.id,true);return amount-left;
  }
  function fee(s,C,n){
    const r=houseToken(s,C);
    if(r)r.reserve=(r.reserve||0)+n;
    sync(s,C);
  }
  function supports(s,a,atHouse){
    if(atHouse)return ['clay','stone'].find(k=>Knowledge.affordable(a,k));
    if(literacy(s,a)){const k=['clay','stone'].find(k=>Knowledge.affordable(a,k));if(k)return k}
    return Lang.level(s,a)>=2&&Knowledge.affordable(a,'wood')?'wood':null;
  }
  const unavailable=(s,a)=>['hunt','raid','assault','combatFlee','combatReposition','shotFlee','shotShelter','sleep'].includes(a.task?.kind)||(typeof Combate!=='undefined'&&Combate.busy(s,a));
  function localPeople(s,C,pos,writer,radius=90){
    return [...C.mem].map(id=>s.all[id]).filter(a=>a&&!a.dead&&a.adult&&!unavailable(s,a)&&dist(a,pos)<radius&&
      (a===writer||dist(a,writer)<100&&Lang.intel(writer,a)>=.35)).sort((a,b)=>dist(a,writer)-dist(b,writer)||a.id-b.id);
  }
  function regimes(C){
    return new Set([C.regime,...Object.values(C.goodRegimes||{}),C.trial?.regime]);
  }
  function goods(s,C,f,people,writer,kind,limit){
    const score={};
    for(const [k,n] of Object.entries(Relatos.stock(s,writer,f)))if(n>0)score[k]=n;
    for(const a of people)for(const [k,n] of Object.entries(a.rate||{}))if(n>0)score[k]=(score[k]||0)+n;
    for(const [k,n] of Object.entries(C.draw||{}))if(n>0)score[k]=(score[k]||0)+n;
    return Object.keys(score).filter(k=>s.econ.GOODS[k]&&!s.econ.GOODS[k].inactive&&Conselhos.regimeFor(s,C,k)===kind).sort((a,b)=>score[b]-score[a]).slice(0,limit);
  }
  function nearbyHouse(s,a,f){
    return (s.arch?.houses||[]).find(h=>h.keeper===a.id&&houseKeeper(s,h)&&dist(h,f)<650);
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant)return;
    if(s.frame<(a.councilWritingAt||0))return;
    a.councilWritingAt=s.frame+FPM;
    for(const C of Object.values(s.cons?.F||{})){
      const f=s.world.funds[C.id];if(!f?.built||dist(a,f)>650)continue;
      const h=nearbyHouse(s,a,f),site=h||f;
      if(!h&&!C.mem.has(a.id))continue;
      const support=supports(s,a,!!h);
      const pending=C.pendingTokens;
      if(support&&C.writingTokenOn&&pending){
        const accounts=h?localPeople(s,C,h,a):[a];
        for(const b of accounts){
          const n=pending.get(b.id)||0;if(n<=.1)continue;
          const food=Math.min(1.5,n/Math.max(.02,s.cons.lambda.f??1));
          const benefit=ctx.gain('f',food)*(b===a?1:(a.solidarity??.5)*Social.rel(a,b.id));
          const t=support==='wood'?.2:.35;
          ctx.consider({kind:'writeCouncilToken',site,fund:f.id,account:b.id,support,t},benefit-ctx.work(t)-ctx.travel(site)-cost(ctx,support));
        }
      }
      const kinds=regimes(C);
      for(const kind of ['plano','jfi']){
        if(!support||!kinds.has(kind)||(kind==='plano'&&C.planner!==a.id&&!h))continue;
        if(records(s,C,'councilSession').some(r=>r.sessionKind===kind&&s.frame-r.born<2*FPM))continue;
        const present=localPeople(s,C,site,a);
        const K=goods(s,C,f,present,a,kind,support==='wood'?2:8);
        if(present.length<2||!K.length)continue;
        const rows=present.length*K.length,t=.25+.03*rows;
        const saved=Math.max(0,rows-3)*ctx.work(.1)/present.length;
        const experienced=Object.values(C.draw).reduce((v,n)=>v+n,0)*.1*(a.vAvg??1)+(C.resid||0)*(a.vAvg??1);
        ctx.consider({kind:'writeCouncilSession',site,fund:f.id,sessionKind:kind,support,t},saved+experienced-ctx.work(t)-ctx.travel(site)-cost(ctx,support));
      }
      const shared=house(s,C);
      if(!shared||!literacy(s,a)||dist(a,shared)>350)continue;
      for(const r of tokens(s,C))if(r.site===shared&&r.account===a.id&&r.balance>.15){
        const b=localPeople(s,C,shared,a).find(x=>x!==a&&x.energy<55&&a.energy>55&&Social.rel(x,a.id)>.25);
        if(!b)continue;
        const n=Math.min(1.5,r.balance/Math.max(.02,s.cons.lambda.f??1));
        const v=ctx.gain('f',n)*(a.solidarity??.5)*Social.rel(a,b.id)-ctx.gain('f',n)*.25-ctx.work(.2)-ctx.travel(shared);
        ctx.consider({kind:'transferCouncilToken',site:shared,fund:f.id,record:r,account:b.id,t:.2},v);
      }
    }
  }
  function finish(s,a,t){
    if(!on(s))return 0;
    const C=s.cons?.F?.[t.fund],f=s.world.funds[t.fund],h=t.site!==f?t.site:null;
    if(!C||!f?.built||!t.site||dist(a,t.site)>100||h&&!houseKeeper(s,h))return 0;
    if(t.kind==='transferCouncilToken'){
      const r=t.record,b=s.all[t.account],keeper=houseKeeper(s,h);
      if(!h||!keeper||dist(keeper,h)>100||!literacy(s,a)||!b||b.dead||dist(b,h)>100||!C.mem.has(b.id)||!tokens(s,C).includes(r)||r.site!==h||r.account!==a.id)return 0;
      r.account=b.id;sync(s,C);tally(s,'fichasSuporteTransferidas');return 1;
    }
    if(h&&h.keeper!==a.id)return 0;
    if(!h&&!C.mem.has(a.id)||t.support==='wood'&&Lang.level(s,a)<2||t.support!=='wood'&&!literacy(s,a))return 0;
    if(t.kind==='writeCouncilToken'){
      const b=s.all[t.account],n=C.pendingTokens?.get(t.account)||0;
      if(!C.writingTokenOn||n<=.1||!b||b.dead||!C.mem.has(b.id)||(!h&&b!==a)||(b!==a&&(dist(b,h)>90||Lang.intel(a,b)<.35)))return 0;
      const tax=Math.min(1,Math.max(0,s.cfg.tokenTax??.15));
      const r=Knowledge.record(s,a,'councilToken',t.support,{fund:f.id,account:b.id,balance:n*(1-tax),reserve:n*tax,...(h?{site:h}:{})});
      if(!r)return 0;
      C.pendingTokens.delete(b.id);sync(s,C);s.cons.stats.tokens+=n;tally(s,'fichasSuporteEmitidas',n);return 1;
    }
    if(t.kind==='writeCouncilSession'){
      if(!regimes(C).has(t.sessionKind))return 0;
      const people=localPeople(s,C,t.site,a),K=goods(s,C,f,people,a,t.sessionKind,t.support==='wood'?2:8);
      if(people.length<2||!K.length)return 0;
      const rows=people.map(b=>({id:b.id,
        rate:Object.fromEntries(K.map(k=>[k,b.rate?.[k]||0])),
        need:Object.fromEntries(K.map(k=>[k,(b.lastV?.[k]||0)/(1+(b.stock[k]||0)+(b.cave.stock[k]||0))]))}));
      const stock=Relatos.report(a,'fundo:'+f.id);
      if(!Knowledge.record(s,a,'councilSession',t.support,{fund:f.id,sessionKind:t.sessionKind,goods:K,proposals:rows,stock:stock?{...stock.values}:{},stockFrame:stock?.frame,stockAuthor:stock?.author,...(h?{site:h}:{})}))return 0;
      tally(s,'conselhoPropostasEscritas',rows.length*K.length);tally(s,'conselhoTempoEscritoFrames',Math.round(t.t*FPM));return 1;
    }
    return 0;
  }
  function accessible(s,r,leader){
    const pos=Knowledge.position(s,r);
    if(!pos||dist(leader,pos)>120)return false;
    return r.support==='wood'||literacy(s,leader);
  }
  function talk(s,people,keys){
    const frames=6*people.length*keys.length;if(!frames)return;
    for(const a of people){const old=a.wait||0;a.wait=Math.max(old,frames);tally(s,'conselhoTempoOralFrames',a.wait-old);if(typeof LivroTempo!=='undefined')LivroTempo.fala(s,a,a.wait-old,'reuniao')}
  }
  function context(s,f,C,leader,ms,K,kind){
    if(!leader)return {people:[],keys:[],rows:new Map(),record:null,prices:{}};
    const candidates=records(s,C,'councilSession').filter(r=>r.sessionKind===kind&&s.frame-r.born<=2*FPM&&accessible(s,r,leader)&&(kind!=='jfi'||r.usedAt==null)).sort((a,b)=>b.born-a.born);
    const record=candidates[0],rows=new Map((record?.proposals||[]).map(r=>[r.id,r]));
    let people,keys;
    if(record){
      people=ms.filter(a=>rows.has(a.id));
      keys=K.filter(k=>record.goods.includes(k));
    }else{
      const pos=dist(leader,f)<150?f:leader;
      const present=localPeople(s,C,pos,leader);
      people=present.slice(0,3);
      keys=K.slice(0,1);talk(s,people,keys);
    }
    const prior=records(s,C,'councilSession').filter(r=>r.sessionKind==='jfi'&&r.prices&&accessible(s,r,leader)).sort((a,b)=>b.born-a.born)[0];
    tally(s,'conselhoPropostasOmitidas',Math.max(0,ms.length*K.length-people.length*keys.length));
    tally(s,record?'conselhoRodadasEscritas':'conselhoRodadasOrais');
    return {people,keys,rows,record,stock:(typeof RegistrosFundo!=='undefined'&&RegistrosFundo.on(s)?RegistrosFundo.mixed(s,leader,'fundo:'+f.id)?.values:null)||record?.stock||Relatos.stock(s,leader,f),prices:prior?.prices||{},priceHouse:prior?.site||null};
  }
  function prices(s,C){return records(s,C,'councilSession').filter(r=>r.site&&r.sessionKind==='jfi'&&r.prices).sort((a,b)=>b.born-a.born)[0]?.prices||{}}
  function recordPrices(s,group,p){
    if(group.record){group.record.prices={...p};group.record.usedAt=s.frame}
  }
  return {on,valid,accrue,clear,balance,pot,hasTokens,house,houseToken,spend,fee,context,prices,recordPrices,options,finish,KINDS,label:(s,a,t)=>[{writeCouncilToken:'Anotando ficha de trabalho',writeCouncilSession:'Registrando propostas do fundo',transferCouncilToken:'Transferindo ficha registrada'}[t.kind],'build']};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ConselhosEscrita',ordem:224,mod:ConselhosEscrita});
