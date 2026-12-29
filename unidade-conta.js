/* CT-12: denominação explícita, circulação e aceitação aprendida. Valores canônicos continuam em comida. */
var UnidadeConta=(()=>{
  const on=s=>s.cfg.unidadeConta!==0;
  const FPM=120,EPS=1e-8;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const id=(type,n)=>type+':'+n;
  const issuer=t=>t.authority||{type:'pessoa',id:t.issuer};
  const markKey=t=>'marca:'+id(issuer(t).type,issuer(t).id);
  const goodsKey=k=>'bem:'+k;
  const price=(s,k)=>Math.max(.05,ContasRacao.price(s,k));
  function flow(s,type,n,k,q){
    if(!on(s)||!(q>EPS)||!s.econ.GOODS[k]||s.econ.GOODS[k].inactive)return;
    const map=s.unidadesConta??=new Map(),key=id(type,n);
    let h=map.get(key);
    if(!h){h={type,id:n,goods:{},last:s.frame,good:k};map.set(key,h)}
    const decay=Math.pow(.5,(s.frame-h.last)/(30*FPM));
    for(const g in h.goods)h.goods[g]*=decay;
    h.last=s.frame;h.goods[k]=(h.goods[k]||0)+q*price(s,k);
    h.good=Object.keys(h.goods).reduce((a,b)=>h.goods[b]>h.goods[a]?b:a,h.good);
  }
  const unitOf=(s,type,n)=>s.unidadesConta?.get(id(type,n))||null;
  function quote(s,type,n,amount,fallback='f',forced=null){
    if(!on(s))return null;
    const good=forced||unitOf(s,type,n)?.good||fallback,rate=price(s,good);
    return {type,id:n,good,amount:amount/rate,rate,at:s.frame};
  }
  function text(s,q,food=null){
    if(!q)return '';
    return (food==null?q.amount:food/q.rate).toFixed(2)+' de '+(s.econ.GOODS[q.good]?.name||q.good);
  }
  function learnUnit(s,a,q,weight=.10){
    if(!on(s)||!a||a.dead||!q)return;
    const k=goodsKey(q.good),map=a.unidadesConhecidas??=new Map();
    map.delete(k);map.set(k,{good:q.good,rate:q.rate,when:s.frame});
    if(map.size>24)map.delete(map.keys().next().value);
    Reify.use(s);Reify.bump(a,'unidade:'+k,weight);s.reify?.cache.clear();
  }
  function agreed(s,q,...people){for(const a of people)learnUnit(s,a,q)}
  function common(s,a,b){
    if(!on(s)||!a.unidadesConhecidas||!b.unidadesConhecidas)return null;
    let best=null,when=-1;
    for(const [k,x] of a.unidadesConhecidas){
      const y=b.unidadesConhecidas.get(k);
      if(!y||Math.min(x.when,y.when)<s.frame-30*FPM||Math.abs(x.rate-y.rate)/Math.max(x.rate,y.rate)>.25)continue;
      if(Math.min(a.instBelief?.['unidade:'+k]?.s||0,b.instBelief?.['unidade:'+k]?.s||0)<.15)continue;
      if(Math.min(x.when,y.when)>when){best=x.good;when=Math.min(x.when,y.when)}
    }
    return best;
  }
  function trade(s,a,b,k,q,other=null,back=0,nominal=null){
    if(!on(s)||!(q>EPS)||other&&!(back>EPS))return 30;
    const shared=common(s,a,b);
    for(const person of [a,b]){
      flow(s,'pessoa',person.id,k,q);
      if(other)flow(s,'pessoa',person.id,other,back);
    }
    const amount=nominal??(other?back*price(s,other):q*price(s,k));
    const denomination=quote(s,'pessoa',b.id,amount,k,shared);
    agreed(s,denomination,a,b);a.ultimaCotacao=denomination;b.ultimaCotacao={...denomination};
    if(shared){const t=s.tot??={};t.unidadeQuadros=(t.unidadeQuadros||0)+12;t.unidadeTrocas=(t.unidadeTrocas||0)+1}
    // Dois dos cinco trechos de seis quadros explicavam a referência e a equivalência.
    return shared?18:30;
  }
  function memory(s,a,k,ok,weight){
    if(!a||a.dead||!on(s))return;
    const map=a.aceitacaoMarca??=new Map();
    let m=map.get(k);if(!m){m={ok:0,bad:0,at:s.frame};map.set(k,m)}
    const decay=Math.pow(.5,(s.frame-m.at)/(30*FPM));
    m.ok*=decay;m.bad*=decay;m.at=s.frame;
    m[ok?'ok':'bad']+=weight;
    map.delete(k);map.set(k,m);if(map.size>48)map.delete(map.keys().next().value);
  }
  function chance(s,a,k){
    const m=a.aceitacaoMarca?.get(k);
    if(!m)return .25;
    const decay=Math.pow(.5,(s.frame-m.at)/(30*FPM));
    return (1+m.ok*decay)/(4+(m.ok+m.bad)*decay);
  }
  function invalidate(s){if(s.unidadeCirculante)s.unidadeCirculante.frame=-1}
  function outstanding(s,type,n){
    let r=s.unidadeCirculante;
    if(!r||r.frame!==s.frame){
      const amounts=new Map();
      for(const t of s.tokens||[])if(!t.dead){const x=issuer(t),k=id(x.type,x.id);amounts.set(k,(amounts.get(k)||0)+t.value)}
      s.unidadeCirculante=r={frame:s.frame,amounts};
    }
    return r.amounts.get(id(type,n))||0;
  }
  function factor(s,a,t,base){
    if(!on(s))return base;
    if(t.dead)return 0;
    const x=issuer(t),debt=outstanding(s,x.type,x.id);
    let backing=1;
    if(x.type==='pessoa'){
      const owner=s.all[x.id];if(!owner||owner.dead)return 0;
      base=Social.rel(a,owner.id);
      const food=s.econ.foodOf(owner.stock)+(owner.cave?.stock?s.econ.foodOf(owner.cave.stock):0);
      if(debt>EPS)backing=clamp(food/debt);
      base*=Math.max(.15,1-Math.hypot((a.cave||a).x-(owner.cave||owner).x,(a.cave||a).y-(owner.cave||owner).y)/1200);
    }else if(x.type==='state'){
      const st=(s.est?.states||[]).find(z=>z.id===x.id&&!z.dead);
      if(!st||!(st.tax>0))return 0;
      if(debt>EPS)backing=clamp(Math.max(1,(st.collected||0)*.5)/debt);
    }else if(x.type==='group'){
      const g=s.groups.find(z=>z.id===x.id),tax=s.reg?.tax?.[x.id];
      if(!g||!tax)return 0;
      if(debt>EPS)backing=clamp(tax.due*g.members.length*price(s,tax.good)/debt);
    }
    if(!(base>0))return 0;
    const trust=chance(s,a,markKey(t));
    const demand=x.type==='group'&&a.group===x.id&&(a.reg?.taxNeed||0)>0||x.type==='state'&&a.unidadeTributo?.id===x.id&&a.unidadeTributo.due>EPS;
    return clamp(base*backing*(.35+.65*Math.max(trust,demand?.45:0)));
  }
  function issued(s,t,from,to){
    if(!on(s))return;
    const x=issuer(t),fallback=x.type==='group'?s.reg?.tax?.[x.id]?.good||'f':'f';
    t.unit=quote(s,x.type,x.id,t.value,fallback);agreed(s,t.unit,from,to);invalidate(s);
  }
  function settled(s,t,a,ok=true){
    if(!on(s)||!a)return;
    memory(s,a,markKey(t),ok,ok?2:3);
    if(ok){learnUnit(s,a,t.unit);Reify.use(s);Reify.bump(a,'unidade:'+markKey(t),.10)}
    else{Reify.use(s);Reify.shock(a,'unidade:'+markKey(t))}
    s.reify?.cache.clear();invalidate(s);
  }
  function transferred(s,t,from,to){
    if(!on(s))return;
    memory(s,from,markKey(t),true,1);
    agreed(s,t.unit,from,to);
    Reify.use(s);Reify.bump(from,'unidade:'+markKey(t),.07);
    // Testemunhar a passagem acrescenta uma experiência menor, nunca uma média do vale.
    for(const a of s.agents){
      if(a===from||a===to||!a.adult||a.dead||Math.hypot(a.x-from.x,a.y-from.y)>85||
        typeof Dentro!=='undefined'&&Dentro.separados(a,from))continue;
      memory(s,a,markKey(t),true,.2);
    }
    s.reify?.cache.clear();invalidate(s);
  }
  function durable(s,k,from,to,pass){
    if(!on(s)||s.econ.GOODS[k].rot>.15||!pass)return;
    memory(s,from,goodsKey(k),true,1);
    for(const a of s.agents)if(a!==from&&a!==to&&!a.dead&&Math.hypot(a.x-from.x,a.y-from.y)<=85&&(typeof Dentro==='undefined'||!Dentro.separados(a,from)))memory(s,a,goodsKey(k),true,.2);
  }
  const durableFactor=(s,a,k)=>!on(s)||s.econ.GOODS[k].rot>.15?1:.35+.65*chance(s,a,goodsKey(k));
  function summary(s){
    if(!on(s))return [];
    return [...(s.unidadesConta?.values()||[])].map(h=>({type:h.type,id:h.id,good:h.good,name:s.econ.GOODS[h.good]?.name||h.good}));
  }
  function painel(s,o,esc){
    if(!on(s)||!o)return '';
    const type=o.kind==='agent'||o.type==='agent'?'pessoa':o.kind==='fund'?'fund':o.kind==='tablets'?'house':null;
    const h=type?unitOf(s,type,o.id):o.kind==='temple'&&o.fund!=null?unitOf(s,'fund',o.fund):null;
    const values=(Array.isArray(o.tokens)?o.tokens:[]).filter(t=>!t.dead&&t.unit).slice(0,5).map(t=>text(s,t.unit,t.value));
    if(!h&&!values.length&&!o.lease?.unit&&!o.ultimaCotacao)return '';
    return '<p class="subtle">'+(h?'Unidade de conta: '+esc(s.econ.GOODS[h.good]?.name||h.good)+'<br>':'')+
      (values.length?'Marcas denominadas: '+esc(values.join('; '))+'<br>':'')+
      (o.lease?.unit?'Aluguel por período: '+esc(text(s,o.lease.unit))+'<br>':'')+
      (o.ultimaCotacao?'Última cotação: '+esc(text(s,o.ultimaCotacao)):'')+'</p>';
  }
  return {on,flow,unitOf,quote,text,agreed,common,trade,factor,issued,settled,transferred,durable,durableFactor,summary,painel};
})();
