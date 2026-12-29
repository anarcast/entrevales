/* CT-10: regime reconhecido pelo uso vivido e pelo registro que realmente se lê. */
var ReifyRegimes=(()=>{
  const on=s=>s.cfg.reifyRegimes!==0;
  const FPM=120,READ=.18,MAX_AGE=12*FPM;
  const KINDS=new Set(['readPactAccount']);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const effective=(a,k)=>{const b=a.instBelief?.[k];return b?b.s*Math.min(1,b.trust/.6):0};
  const key=(type,id)=>'contas:'+type+':'+id;
  function learn(s,a,k,ok,weight=.08){
    if(!on(s)||!a||a.dead)return;
    Reify.use(s);
    if(ok)Reify.bump(a,k,weight);
    else Reify.shock(a,k);
    s.reify?.cache.clear();
  }
  function account(s,a,type,id,ok=true){
    learn(s,a,key(type,id),ok,.08);
  }
  function local(s,a,site){
    return s.agents.filter(b=>b!==a&&b.adult&&!b.dead&&dist(b,site)<=120&&dist(a,b)<=120&&
      (typeof Dentro==='undefined'||!Dentro.separados(a,b)));
  }
  function partilha(s,a,f,r,q,legal,credit){
    if(!on(s)||!(q>0))return;
    const C=s.cfg.councils===0||s.cfg.councils===false?null:Conselhos.of(s,f);
    const criterion=C?Conselhos.regimeFor(s,C,r):f.accessRule?'quota':'livre';
    const skim=C?.planner===a.id&&C.skim>0&&q>.3*(f.stock[r]+q)/Math.max(1,C.mem.size)*Math.max(1,a.household||1);
    const ok=legal&&!skim&&a.task?.kind!=='raid';
    const keys=['regime:'+criterion,'regime:fundo:'+f.id];
    for(const k of keys)learn(s,a,k,ok);
    for(const b of local(s,a,f)){
      // Só quem conhece a prática local pode reconhecer seu cumprimento ou desvio.
      if(!C?.mem.has(b.id)&&!f.depositors?.has(b.id)&&effective(b,keys[1])===0)continue;
      for(const k of keys)learn(s,b,k,ok,.035);
    }
    if(credit)account(s,a,'fund',f.id,ok);
  }
  function changeCost(s,a,C,meet){
    if(!on(s))return 0;
    return meet*Math.max(effective(a,'regime:'+C.regime),effective(a,'regime:fundo:'+C.id));
  }
  const clause=c=>JSON.stringify([c.verb,c.act,c.res,c.frac,c.obj,c.fund,c.group,c.to,c.tgt,c.cond,c.against,c.kind]);
  function record(s,p,previous=null){
    if(!on(s)||!p.reg)return;
    p.reg.ct10=previous||{terms:[...(p.ta||[]),...(p.tb||[])].map(clause),frame:p.reg.frame};
  }
  function audit(s,p){
    if(!on(s)||!p.reg?.ct10)return;
    p.reg.ct10.audit={frame:s.frame,misses:p.misses||0,kept:p._reifyKept||0};
  }
  const house=(s,p)=>(s.arch?.houses||[]).find(h=>h.id===p.reg?.by&&!h.dead&&s.all[h.keeper]&&!s.all[h.keeper].dead);
  const party=(s,a,p)=>!p.misunderstood&&Social.sideOf(p,a)!=null;
  const pair=(s,a,b,p)=>party(s,a,p)&&party(s,b,p)&&Social.sideOf(p,a)!==Social.sideOf(p,b);
  const literacy=(s,a)=>Lang.level(s,a)>=4;
  function validRead(s,a,p){
    const m=a.pactAccountRead?.get(p.id),h=house(s,p);
    return m&&h&&m.house===h.id&&m.recordFrame===p.reg?.ct10?.frame&&s.frame-m.when<MAX_AGE?m:null;
  }
  function options(s,a,ctx){
    if(!on(s)||s.cfg.escritura===0||s.cfg.registro===0||!a.adult||!literacy(s,a))return;
    for(const p of s.pacts||[]){
      if(p.dead||p.ended||!p.reg?.ct10||!party(s,a,p))continue;
      const h=house(s,p);
      if(!h||dist(a,h)>650)continue;
      const m=validRead(s,a,p);
      if(m)continue;
      const dispute=(p.unrepaired||[]).reduce((v,d)=>v+(d.amount||0),0);
      const benefit=ctx.gain('f',.25+Math.min(2,dispute))*(.35+effective(a,'house:'+h.id));
      ctx.consider({kind:'readPactAccount',site:h,pact:p,t:READ},benefit-ctx.work(READ)-ctx.travel(h));
    }
  }
  function finish(s,a,t){
    const p=t.pact,h=p&&house(s,p),r=p?.reg?.ct10;
    if(!on(s)||!r||h!==t.site||!literacy(s,a)||!party(s,a,p)||dist(a,h)>65)return 0;
    const m=a.pactAccountRead??=new Map();
    m.delete(p.id);
    const current=[...(p.ta||[]),...(p.tb||[])].map(clause);
    const matches=current.length===r.terms.length&&current.every((v,i)=>v===r.terms[i]);
    m.set(p.id,{house:h.id,recordFrame:r.frame,when:s.frame,terms:[...r.terms],audit:r.audit?{...r.audit}:null,matches});
    if(m.size>24)m.delete(m.keys().next().value);
    // A conferência do que foi realmente escrito resolve a dúvida sobre os termos.
    account(s,a,'house',h.id,matches);
    if(matches)Reify.bump(a,'house:'+h.id,.06);else Reify.shock(a,'house:'+h.id);
    a.detail='Leu o registro do pacto na casa de tabuletas.';
    return 1;
  }
  // Custo de ir ler (quadros), somente para auditorias reais que a pessoa conhece.
  function route(s,a,b,passo){
    if(!on(s)||s.cfg.escritura===0||s.cfg.registro===0||!a.pactAccountRead?.size)return Infinity;
    let best=Infinity;
    for(const p of s.pacts||[]){
      if(p.dead||p.ended||!pair(s,a,b,p))continue;
      const m=validRead(s,a,p),h=house(s,p);
      if(!m?.matches||!m.audit||s.frame-m.audit.frame>MAX_AGE||effective(a,'house:'+h.id)<.25)continue;
      best=Math.min(best,2*dist(a.cave||a,h)/passo+READ*FPM);
    }
    return best;
  }
  function knownTerms(s,a,b,c){
    if(!on(s)||s.cfg.escritura===0||s.cfg.registro===0||!a.pactAccountRead?.size||!b.pactAccountRead?.size)return false;
    for(const p of s.pacts||[]){
      if(!pair(s,a,b,p))continue;
      const x=validRead(s,a,p),y=validRead(s,b,p);
      if(x?.matches&&y?.matches&&effective(a,'house:'+x.house)>=.25&&effective(b,'house:'+y.house)>=.25&&x.terms.includes(clause(c))&&y.terms.includes(clause(c)))return true;
    }
    return false;
  }
  const label=()=>['Lendo registro do pacto','build'];
  return {on,account,partilha,changeCost,record,audit,options,finish,route,knownTerms,KINDS,label};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ReifyRegimes',ordem:100,mod:ReifyRegimes});
