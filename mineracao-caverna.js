/* CV-6 (#556): veios finitos, conhecimento local e transformacoes por propriedades. */
const MineracaoCaverna=(()=>{
  'use strict';
  const {min,max,hypot,floor}=Math,FPM=120;
  const KINDS=new Set(['mineCave','adubarComposto','tratarPraga']);
  const on=s=>s.cfg.cavernasEscassas===1&&s.cfg.recursosCavernas!==0;
  const materials={
    gu:{level:1,min:3,max:9,soft:true,color:'#8b7052'},
    sl:{level:1,min:2,max:6,color:'#d9d1be'},
    ex:{level:2,min:1,max:4,color:'#e9ca42'},
    cq:{level:2,min:.8,max:2,color:'#a3d9e7'},
    ct:{level:1,min:4,max:10,color:'#dad9c8'},
    cg:{level:1,min:1.5,max:4,soft:true,color:'#a574a0'},
    o:{level:2,min:.7,max:3,color:'#b67952'},
    fe:{level:2,min:.5,max:2.5,color:'#986346'},
    cm:{level:2,min:1,max:4,color:'#34343d'}
  };
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const count=(s,k,n=1)=>{const T=s.tot??={};T[k]=(T[k]||0)+n};
  // O estoque do subsolo usa uma semente propria, sem consumir o RNG dos agentes.
  function sample(seed){
    let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
    h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296;
  }
  function init(s){
    if(!on(s))return;
    for(const c of s.world.caves){
      if(c.camp||(c.prof||1)<2)continue;
      c.veios??=[];
      for(const [k,D] of Object.entries(materials)){
        if(D.level>=c.prof||c.veios.some(v=>v.k===k&&v.nivel===D.level))continue;
        const roll=sample(s.cfg.seed+'|'+c.uid+'|'+k);
        const humidity=s.world.moist(c.x,c.y);
        const amount=D.min+(D.max-D.min)*roll;
        const stock=k==='cg'?amount*(.55+.75*humidity):amount;
        c.veios.push({k,stock:max(.5,stock),max:max(.5,stock),nivel:D.level});
      }
    }
  }
  const light=(s,a)=>s.econ.toolTier(a,'torch')>0?'torch':s.econ.toolTier(a,'candle')>0?'candle':null;
  const period=(D,n)=>D.soft?.35+.15*n:.6+.2*n;
  function expected(s,a,D,n){
    const tier=s.econ.toolTier(a,'pick');
    const work=s.econ.sk(a,'s');
    return (D.soft?.55+.12*tier:.18+.38*tier)*(D===materials.cq?.7:1)*work/(1+.18*n);
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant||a.preso)return;
    const l=light(s,a);
    for(const [uid,m] of a.grutas||[]){
      if(!m.bens?.length||hypot(m.x-a.x,m.y-a.y)>700)continue;
      const c=s.objects.get(uid);if(!c||c.dead||c.closed)continue;
      const access=ctx.access(c);
      for(const b of m.bens){
        const D=materials[b.k];
        if(!D||b.n<=.05||b.nivel>m.nivel||b.nivel&&!l)continue;
        const q=min(ctx.free,b.n,expected(s,a,D,b.nivel)),t=period(D,b.nivel);
        if(q<=.04)continue;
        const known=[...(a.tech||[])].some(id=>s.tech.byId.get(id)?.ins.includes(b.k));
        const novelty=known||CavernaUso.available(a,b.k)>=.6?0:.8*(a.curiosity||.5);
        const risk=m.urso!=null&&s.frame-m.urso<60*FPM?2:0;
        const gain=ctx.gain(b.k,q)+novelty;
        ctx.consider({kind:'mineCave',site:c,r:b.k,nivel:b.nivel,t},access.chance*gain-ctx.work(t,.25)-ctx.travel(c)-access.cost-risk-(typeof Riscos!=='undefined'?Riscos.medo(s,a,c):0)-.1*b.nivel*(ctx.V.tc||.2));
      }
    }
    // Usos dos produtos descobertos: qualquer composto com as propriedades necessarias.
    const E=s.econ;
    for(const k of E.KEYS){
      const p=E.GOODS[k]?.props;if(!p?.depth||CavernaUso.available(a,k)<.5)continue;
      const kind=p.fertilizer?'adubarComposto':p.repellent?'tratarPraga':null;if(!kind)continue;
      for(const c of s.world.cells){
        if(!c.crop||c.crop.planter!==a.id||dist(a,c)>320||c.crop.growth>.85)continue;
        const strength=kind==='adubarComposto'?max(0,1.3-c.N)*(c.crop.fertil?0:p.fertilizer):(c.pest||0)*p.repellent;
        if(strength<.15)continue;
        const t=.2;
        ctx.consider({kind,site:c,r:k,t},ctx.gain(c.crop.kind||'g',.5*c.crop.yield*strength)-ctx.work(t)-ctx.travel(c)-.5*(ctx.V[k]||.15));
      }
    }
  }
  function finish(s,a,t){
    if(!on(s))return 0;
    const E=s.econ,c=t.site;
    if(t.kind==='adubarComposto'||t.kind==='tratarPraga'){
      const p=E.GOODS[t.r]?.props;
      if(!c.crop||c.crop.planter!==a.id||dist(a,c)>45||!p?.depth||t.kind==='adubarComposto'&&c.crop.fertil)return 0;
      const x=E.use(a,t.r,.5);if(x<=0)return 0;s.acc.input[t.r]+=x;
      if(t.kind==='adubarComposto'){
        c.N=min(1.8,c.N+.35*x*p.fertilizer);c.org=min(1.2,c.org+.15*x);c.crop.fertil=true;s.agro.fertilized++;
      }else c.pest=max(0,(c.pest||0)-.6*x*p.repellent);
      count(s,'grutaUso_'+t.kind,x);return x;
    }
    const D=materials[t.r],m=a.grutas?.get(c.uid);
    if(!D||!m||c.dead||c.closed||a.preso||dist(a,c)>60||m.nivel<t.nivel)return 0;
    if(typeof Dentro!=='undefined'&&Dentro.on(s)&&(!a.dentro||a.dentro.caverna!==c||a.dentro.nivel!==t.nivel))return 0;
    const l=light(s,a);if(t.nivel&&!l)return 0;
    if(c.status==='hibernating'){m.urso=s.frame;a.threat=(a.threat||0)+.5;return 0}
    if(!E.contest(s,a,t))return 0;
    const v=c.veios?.find(v=>v.k===t.r&&v.nivel===t.nivel),b=m.bens.find(b=>b.k===t.r&&b.nivel===t.nivel);
    if(!v||v.stock<=.05){if(b)b.n=0;m.quando=s.frame;return 0}
    const q=min(v.stock,max(0,E.hand(a)-E.load(a.stock)),expected(s,a,D,t.nivel));
    if(q<=.01)return 0;
    v.stock-=q;E.produce(s,a,t.r,q);if(b)b.n=v.stock;m.quando=s.frame;
    a.usage.set('material:'+t.r,(a.usage.get('material:'+t.r)||0)+q);
    if(l)E.wearTool(s,a,l,.16*t.nivel);
    if(!D.soft&&E.toolTier(a,'pick'))E.wearTool(s,a,'pick',.045*q);
    const dug=c.cavado??={};dug[t.nivel]=(dug[t.nivel]||0)+q;
    const accident=.008+.008*t.nivel+.004*min(8,dug[t.nivel]);
    if(!D.soft&&s.rng()<accident){Life.hurt(s,a,3+4*s.rng(),'desabamento');count(s,'grutaMineracaoAcidente')}
    if(t.r==='gu'&&typeof Health!=='undefined'&&s.rng()<.035)Health.expose(s,a,'gripe',.15*q);
    if(typeof Riscos!=='undefined'){if(t.r==='gu')Riscos.guano(s,a,q);Riscos.desceu(s,a,c,t.nivel,t.t,true)}
    count(s,'grutaMinerou_'+t.r,q);count(s,'grutaMineracao');
    a.detail='Retirou '+E.GOODS[t.r].name+' da caverna.';
    return q;
  }
  // Uma ideia nasce das propriedades do material que a pessoa ja conseguiu.
  // Escolhe entre operacoes aplicaveis e ainda desconhecidas; nenhuma receita inicial.
  function experiment(s,a,have,ops){
    if(!on(s))return null;
    const G=s.econ.GOODS,raw=have.filter(k=>G[k].caveRaw);
    if(!raw.length)return null;
    const ideas=[];
    for(const k of raw)for(const [op,O] of Object.entries(ops)){
      if(O.situated||O.design||O.motriz||O.n>2)continue;
      const p=G[k].props;
      if(O.n===1&&O.need(p)&&!a.tech?.has(op+'('+k+')'))ideas.push({op,ins:[k]});
      if(O.n===2)for(const other of have){
        if(k===other)continue;
        for(const ins of [[k,other],[other,k]])if(O.need(G[ins[0]].props||{},G[ins[1]].props||{})&&!a.tech?.has(op+'('+ins.join(',')+')'))ideas.push({op,ins});
      }
    }
    return ideas.length?ideas[floor(s.rng()*ideas.length)]:null;
  }
  function ate(s,a,k,n){
    const p=s.econ.GOODS[k]?.props;
    if(!on(s)||!p?.caveToxin||typeof Health==='undefined')return;
    const dose=p.caveToxin*n*(p.cooked?.25:p.smoked?.4:p.dried?.7:1);
    if(dose>.02&&s.rng()<min(.7,dose))Health.expose(s,a,'veneno',dose);
  }
  function smoke(s,a,k,n){const p=s.econ.GOODS[k]?.props;if(on(s)&&p?.fume&&n>.02&&typeof Health!=='undefined')Health.expose(s,a,'gripe',.12*n*p.fume)}
  const label=(s,a,t)=>[t.kind==='mineCave'?'Minerando na caverna':t.kind==='adubarComposto'?'Adubando com composto mineral':'Tratando pragas da roça','mine'];
  const colors=Object.fromEntries(Object.entries(materials).map(([k,v])=>[k,v.color]));
  const summary=s=>Object.fromEntries(Object.entries(s.tot||{}).filter(([k])=>k.startsWith('grutaMiner')||k.startsWith('grutaUso')));
  return {on,init,options,finish,experiment,ate,smoke,KINDS,label,colors,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'MineracaoCaverna',ordem:259,mod:MineracaoCaverna});
