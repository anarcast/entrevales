/* CT-6: fontes da crença, compromisso firmado e prática habitual observada. */
var ReifyPratica=(()=>{
  const on=s=>s?.cfg?.reifyPratica!==0;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const visible=(a,b)=>dist(a,b)<=120&&(typeof Dentro==='undefined'||!Dentro.separados(a,b));
  const labels={uso:'Uso e cumprimento',habito:'Hábito',assinatura:'Assinatura',testemunha:'Testemunho',
    vizinhanca:'Prática vista',laco:'Laços',familia:'Família',rito:'Ritos',anterior:'Outras experiências'};
  // Atribuição da crença atual, com dissipação nas mesmas proporções da crença.
  function sources(b){
    const f=b.fontes??={};
    const sum=Object.values(f).reduce((n,v)=>n+v,0);
    if(sum>b.s&&sum>0)for(const k in f)f[k]*=b.s/sum;
    else if(b.s>sum)f.anterior=(f.anterior||0)+b.s-sum;
    return f;
  }
  function gain(s,b,next,source){
    if(on(s)){
      const f=sources(b);
      f[source]=(f[source]||0)+Math.max(0,next-b.s);
    }
    b.s=next;
  }
  function reduce(s,b,next){
    if(on(s)){
      const f=sources(b),factor=b.s>0?next/b.s:0;
      for(const k in f)f[k]*=factor;
    }
    b.s=next;
  }
  function signWeight(a,key,weight){
    const b=a.instBelief?.[key];
    if(!b)return weight;
    const f=sources(b);
    // Repetir promessas sem cumprir não pode tornar o pacto real.
    const remaining=Math.max(0,.20-(f.assinatura||0)-(f.testemunha||0));
    if(!(f.uso||f.habito||f.vizinhanca||f.rito))return Math.min(weight,Math.max(0,.20-b.s)/Math.max(1e-9,1-b.s));
    return Math.min(weight,remaining/Math.max(1e-9,1-b.s));
  }
  function signed(s,p,a,b){
    if(!on(s)||p._reifySigned||p.misunderstood||!a||!b)return;
    Reify.use(s);
    p._reifySigned=[a.id,b.id];
    const key='pact:'+p.kind;
    const parties=new Set([a,b]);
    for(const x of parties)if(!x.dead){
      const weight=signWeight(x,key,.035);
      if(weight>0)Reify.bump(x,key,weight,'assinatura');
    }
    for(const w of s.agents){
      if(w.dead||!w.adult||parties.has(w)||!visible(w,a)||!visible(w,b))continue;
      const weight=signWeight(w,key,.012);
      if(weight>0)Reify.bump(w,key,weight,'testemunha');
    }
    s.reify?.cache.clear();
  }
  function practice(s,a){
    const t=a.task,kind=t?.kind,site=t?.site;
    if(!kind||t.phase&&t.phase!=='work')return [];
    const share=clamp(a.habito?.[kind]||0);
    if(share<=0)return [];
    const keys=new Set();
    // O hábito tem a chave do ente efetivamente usado neste ato.
    if(site?.kind==='fund'&&['fund','contribute','deposit','deliver','guard'].includes(kind))keys.add('fund:'+site.id);
    if(site?.kind==='tablets'&&/^(write|read|record|archive)/i.test(kind))keys.add('house:'+site.id);
    if(site?.kind==='work'&&['construct','contribute','repair','plaza','adorn'].includes(kind))keys.add('work:'+site.id);
    if(site?.kind==='temple'&&['rite','ritual','burnoffer'].includes(kind))keys.add('temple:'+site.id);
    if(a.group>=0&&['guard','fund','contribute','deposit','ritual','rite','feast','redistribute','deliver','construct','march','defense','aid'].includes(kind))
      keys.add('group:'+a.group);
    for(const pledge of [t.pledge,...(t.parcel?.pledges||[])]){
      const pact=pledge?.p||pledge?.pact;
      if(pact?.kind&&(pact._reifyKept||0)>0)keys.add('pact:'+pact.kind);
    }
    return [...keys].map(key=>({key,kind,share}));
  }
  function minute(s){
    if(!on(s)||s.cfg.habito===0)return;
    const adults=s.agents.filter(a=>a.adult&&!a.dead);
    const seen=[];
    for(const a of adults){
      for(const key in a.reifyHabitos||{})if(!(a.habito?.[a.reifyHabitos[key]]>0))delete a.reifyHabitos[key];
      const p=practice(s,a);
      if(!p.length)continue;
      seen.push({a,p});
      const memory=a.reifyHabitos??={};
      for(const {key,kind,share} of p){
        memory[key]=kind;
        // A prática própria já vivida pesa menos que o cumprimento direto.
        if(a.instBelief?.[key]?.s>0)Reify.bump(a,key,.025*share,'habito');
      }
    }
    for(const a of adults){
      const near=seen.filter(x=>x.a!==a&&visible(x.a,a)).sort((x,y)=>dist(x.a,a)-dist(y.a,a)).slice(0,3);
      for(const {p} of near)for(const {key,share} of p)Reify.bump(a,key,.012*share,'vizinhanca');
    }
  }
  function decay(s,a,key,base){
    if(!on(s))return base;
    const share=clamp(a.habito?.[a.reifyHabitos?.[key]]||0);
    return base/(1+share);
  }
  return {on,labels,sources,gain,reduce,signed,minute,decay};
})();
