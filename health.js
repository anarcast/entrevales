/* Saúde: doenças com causas diferentes e uma medicina que se aprende pela experiência.
   Causas: feridas que infeccionam, comida crua ou estragada, água parada e lugares cheios,
   mosquitos dos lugares quentes e úmidos, frio, picadas, cogumelos e feijão crus, má alimentação.
   Cada doença tem uma gravidade que cresce ou recua conforme o vigor, o descanso, a comida e o tratamento.
   A farmacologia é escondida e muda de mundo para mundo: cada ingrediente tem efeitos sobre cada doença,
   que dependem do modo de preparo e da dose, com toxicidade quando concentrado demais.
   Ninguém sabe isso de antemão. As pessoas tratam doentes, comparam a melhora com o curso que esperavam
   da doença e formam crenças: algumas certas, outras supersticiosas. As crenças passam de quem trata
   para quem é tratado e para quem observa. */
const Health = (() => {
  'use strict';
  const {min,max,exp,sqrt,floor,abs,log1p}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  // drain: energia por minuto na gravidade 1 · work: rendimento na gravidade 1 · grow: agravamento próprio
  // heal: recuperação natural · harm: dano à vida · immune: minutos de imunidade depois de curar.
  const DIS={
    infeccao:{name:'ferida infeccionada',drain:3,work:.7,grow:.45,heal:.22,harm:7,immune:0},
    disenteria:{name:'disenteria',drain:6,work:.55,grow:.3,heal:.34,harm:5,immune:8},
    febre:{name:'febre do pântano',drain:4.5,work:.5,grow:.28,heal:.17,harm:5,immune:3},
    gripe:{name:'gripe',drain:3,work:.7,grow:.32,heal:.38,harm:3,immune:24},
    veneno:{name:'envenenamento',drain:9,work:.35,grow:-.1,heal:.5,harm:12,immune:0},
    vermes:{name:'verminose',drain:1.4,work:.88,grow:.06,heal:.05,harm:.5,immune:0},
    carencia:{name:'carência alimentar',drain:1,work:.82,grow:.05,heal:.12,harm:1.2,immune:0},
    // Das cavernas (riscos.js, #557): raiva quase sempre mata; o mal do pulmão custa fôlego e custa a passar.
    raiva:{name:'raiva',drain:7,work:.3,grow:.4,heal:.02,harm:20,immune:0},
    pulmao:{name:'mal do pulmão',drain:1.6,work:.75,grow:.06,heal:.05,harm:1,immune:0}
  };
  const KEYS=Object.keys(DIS);
  // Ingredientes que podem servir de remédio e modos de preparo.
  const HERBS=['z','i','l','q','u','v','t','n','f','j','fl'];
  const METHODS={
    cru:{name:'mastigado cru',need:null,ext:1,conc:1,t:.25},
    cataplasma:{name:'em cataplasma',need:null,ext:1.2,conc:1,t:.3,topical:true},
    infusao:{name:'em chá',need:'panela',ext:1.5,conc:1.2,t:.35},
    decoccao:{name:'em extrato decantado',need:'decantador',ext:2.1,conc:2,t:.5}
  };
  // ---------- Farmacologia escondida ----------
  function init(s){
    const rng=World.random(s.cfg.seed+'farmacos');
    const act={},tox={},sol={};
    for(const k of HERBS){
      act[k]={};
      for(const d of KEYS){
        // Ervas têm efeitos fortes e variados; os demais, efeitos fracos. Uma parte dos efeitos é nula ou negativa.
        const base=k==='z'?.9:k==='u'?.6:.3;
        act[k][d]=rng()<.45?base*(rng()*1.2-.15):(rng()-.6)*.15;
      }
      tox[k]=k==='u'?.3+.6*rng():k==='z'?.15+.4*rng():.05*rng();
      sol[k]=.4+1.2*rng();
    }
    // Alguns fatos materiais simples, iguais em todo mundo: mel e sal limpam feridas; sal repõe o que a disenteria tira.
    act.i.infeccao=max(act.i.infeccao,.7);act.l.infeccao=max(act.l.infeccao,.45);act.l.disenteria=max(act.l.disenteria,.35);tox.l=.25;
    act.t.carencia=max(act.t.carencia,.3);act.f.carencia=max(act.f.carencia,.45);act.n.carencia=max(act.n.carencia,.3);
    s.health={act,tox,sol,mush:.25+.35*rng(),cases:{},deaths:{},treated:0,cured:0,log:[]};
    s.causeText=c=>c.startsWith('doença:')?'morreu de '+(DIS[c.slice(7)]?.name||'doença'):c.startsWith('fera:')?'foi mort'+'o por '+Nature.animalName({species:c.slice(5)}):c==='desabamento'?'morreu num desabamento':null;
    for(const a of s.agents)prep(a);
  }
  function prep(a){a.ills??={};a.immune??={};a.avoid??=new Set();a.cures??=new Map();a.course??={}}
  // ---------- Doença e enfermidade ----------
  // a.ills[k] é a doença que se tem (quanto ela avançou, 0 a 1). A enfermidade é o quanto ela debilita aquela pessoa: cada corpo resiste de um
  // jeito e cada episódio vem mais brando ou mais forte. O fator é o produto de duas distribuições contínuas (log-normais): a constituição, que
  // dura a vida toda, e a do episódio. Mediana .75 (um pouco mais brando que antes, em média ~.88), quase sempre entre .25 e 2,2.
  // Os sorteios saem da semente do mundo, da pessoa e do momento: não gastam s.rng. cfg.enfermidade=0 volta ao efeito igual para todos.
  // peso: quanto cada doença debilita no auge; LEVE: a partir de que nível a pessoa conta como doente para regras e condições.
  let LEVE=.025; // cfg.nivelDoente ajusta; com .025 cerca de 4 em 10 minutos de doença contam (com .1, 1 em 10)
  const peso=D=>clamp((D.drain/9+(1-D.work)+D.harm/12)/2);
  function normal(semente){const r=World.random(semente),u=max(1e-9,r()),v=r();return sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
  function sortear(s,a,k){
    if(s.cfg.enfermidade===0){a.enfOff=true;return}
    a.resist??=exp(.35*normal(s.cfg.seed+'corpo'+a.id));
    (a.grav??={})[k]=clamp(.75*a.resist*exp(.45*normal(s.cfg.seed+'episodio'+a.id+k+s.frame)),.15,2.2);
  }
  const intensidade=(a,k)=>a.grav?.[k]??1;
  // Nível de enfermidade (0 a 1): as doenças se somam como chances independentes de estar de pé.
  function sick(a){
    if(!a.ills)return 0;
    if(a.enfOff){let v=0;for(const k in a.ills)v=max(v,a.ills[k]);return v}
    let livre=1;for(const k in a.ills)livre*=1-min(.97,a.ills[k]*intensidade(a,k)*peso(DIS[k]));
    return 1-livre;
  }
  const doente=a=>!!a.ills&&(a.enfOff?Object.keys(a.ills).length>0:sick(a)>=LEVE);
  // Suscetibilidade: fraqueza, idade, frio e fome pesam.
  function suscept(a){
    const vig=clamp(a.energy/80)*clamp((a.hp??100)/100);
    const age=a.age<5?1.5:a.age>50?1.4:1;
    return (1.35-.8*vig)*age*(1+.06*min(5,a.chill||0));
  }
  const waterCrowd=(s,home)=>s.agents.filter(b=>abs(b.cave.x-home.x)<180&&abs(b.cave.y-home.y)<180).length;
  const waterDose=(a,crowd,well=1)=>.004*max(0,crowd-8)*well*(a.climate?.biome==='pantano'?1.8:1);
  const courseDelta=(D,x,vig,rest,nut,tr)=>D.grow*x*(1-x)*(1.25-vig)-D.heal*(.4+.6*vig)*(.6+.4*rest)*(.7+.6*nut)*(.5+x)*.5-.45*tr;
  // Custo marginal de uma exposição à água: probabilidade, agravamento e curso partilham as equações clínicas do motor.
  function waterBurden(s,a,crowd){
    const k='disenteria',D=DIS[k],had=a.ills?.[k]||0;
    const vig=clamp(a.energy/80)*clamp((a.hp??100)/100),rest=a.task&&['rest','sleep'].includes(a.task.kind)?1:0;
    const nut=a.nut?clamp(.4+.6*(a.nut.vit+a.nut.prot)/2):.6,intensity=intensidade(a,k);
    const course=x=>{
      let food=0,work=0;
      for(let i=0;i<12&&x>=.03;i++){
        x=clamp(x+courseDelta(D,x,vig,rest,nut,0)*.5);if(x<.03)break;
        food+=D.drain*x*intensity/34;
        work+=(1-D.work)*min(1,x*intensity);
      }
      return {food,work};
    };
    const base=course(had);
    const expected=well=>{
      let dose=waterDose(a,crowd,well);if(a.immune?.[k]>s.frame)dose*=.08;
      const p=1-exp(-dose*suscept(a)*(s.cfg.disease??1));
      const onset=clamp(max(had,.12+.3*min(1,dose))+(had?.06*dose:0),0,1),after=course(onset);
      return {food:p*(after.food-base.food),work:p*(after.work-base.work)};
    };
    const dirty=expected(1),clean=expected(.15);
    // A exposição ambiental é verificada a cada dois minutos.
    return {food:max(0,(dirty.food-clean.food)/2),work:max(0,(dirty.work-clean.work)/2)};
  }
  function expose(s,a,k,dose){
    if(!DIS[k]||a.dead)return false;
    prep(a);
    if(a.immune[k]>s.frame)dose*=.08;
    const p=1-exp(-dose*suscept(a)*(s.cfg.disease??1));
    if(s.rng()>=p)return false;
    const had=a.ills[k]||0;
    a.ills[k]=clamp(max(had,.12+.3*min(1,dose))+(had?.06*dose:0),0,1);
    if(!had){
      sortear(s,a,k);
      s.acc.sickNew=(s.acc.sickNew||0)+1;s.health.cases[k]=(s.health.cases[k]||0)+1;
      a.illSince??={};a.illSince[k]=s.frame;
      if(a.ills[k]>.3||s.rng()<.25)s.emit('death',a.id,a.name+' adoeceu: '+DIS[k].name+'.',0);
    }
    return true;
  }
  function wound(s,a,dmg){prep(a);a.wound=min(3,(a.wound||0)+dmg/18)}
  // Comer: carne, peixe, ovos e leite crus carregam micróbios; cogumelos e feijão crus podem envenenar.
  // Comer cru é arriscado: a cocção é a proteção principal (ver cuisine e technic).
  const RAW={m:{dis:.4,worm:.18},p:{dis:.32,worm:.2},e:{dis:.36},h:{dis:.28},co:{dis:.04},g:{dis:.05,worm:.03},u:{},y:{},r:{}};
  function ate(s,a,k,x){
    const G=s.econ.GOODS[k];if(!G)return;
    const p=G.props||{};
    if(p.cooked||p.smoked||p.baked||p.salted||p.brew||p.dried&&k[0]==='x')return;
    const raw=RAW[k];if(!raw)return;
    const H=s.health;
    let hit=false;
    if(raw.dis)hit=expose(s,a,'disenteria',raw.dis*x*.5)||hit;
    if(raw.worm)hit=expose(s,a,'vermes',raw.worm*x*.5)||hit;
    if(k==='u'&&s.rng()<H.mush)hit=expose(s,a,'veneno',H.tox.u*x)||hit;
    if(k==='y')hit=expose(s,a,'veneno',.12*x)||hit;
    if(k==='r')hit=expose(s,a,'veneno',.06*x)||hit;
    // Aversão aprendida: quem passou mal depois de comer algo passa a evitar comê-lo cru.
    if(hit&&s.rng()<.7){a.avoid.add(k);a.avoidAt=s.frame}
  }
  // ---------- Curso das doenças, contágio e fontes do ambiente ----------
  function minute(s,m){
    const H=s.health,list=s.agents;
    let n=0,sev=0;
    for(const a of list){
      prep(a);
      // Feridas abertas podem infeccionar, mais no calor úmido; cicatrizam com o tempo.
      if(a.wound>0){
        const c=a.climate||{temp:.5,rain:.5};
        expose(s,a,'infeccao',.12*a.wound*(.6+.6*c.rain+.4*c.temp));
        a.wound=max(0,a.wound-.12-.1*(a.treat?.infeccao||0));
      }
      // Mosquitos: noites quentes e úmidas perto de água parada.
      const c=a.climate,mq=typeof Especies!=='undefined'?Especies.febre(s,a):null; // mundo novo: quem decide é o mosquito do lote (MV-26)
      if(c&&Life.isNight(s)&&(mq!=null?mq>.08:c.temp>.55&&c.rain>.55&&(c.biome==='pantano'||c.biome==='selva'||c.biome==='varzea'))){
        const smoke=s.econ.toolTier(a,'torch')?.5:1,net=a.task?.site?.kind==='fund'&&a.task.site.shelter>1?.7:1;
        const P=s.protect?s.protect(a,c):null;
        expose(s,a,'febre',(mq!=null?.018*mq:.025*(c.rain+c.temp-.8)*(c.biome==='pantano'?1.6:1))*smoke*net*(P?1-.7*P.wet:1));
      }
      // Frio: quem passa a noite sem abrigo arrisca gripe.
      if(s.cfg.thermalStress!==0){const dose=.025*max(0,(a.chill||0)-1)+.02*(a.thermalStress||0);if(dose>0)expose(s,a,'gripe',dose)}
      else if((a.chill||0)>1)expose(s,a,'gripe',.02*a.chill);
      // Água: perto de onde muita gente vive, a água fica suja; um poço resolve.
      if(s.frame%(FPM*2)===0&&!(typeof Sede!=='undefined'&&Sede.suja(s))){ // no mundo novo a doença segue a água que se bebeu (sede.js, MV-28)
        const crowd=waterCrowd(s,a.cave);
        const well=s.wellNear?.(a.cave,a)?.15:1;
        if(crowd>8)expose(s,a,'disenteria',waterDose(a,crowd,well));
      }
      // Fome crônica sem variedade: carência.
      if(a.nut&&a.nut.vit<.25)expose(s,a,'carencia',.05*(.25-a.nut.vit)*4);
      // Aversão se apaga devagar: com fome, volta-se a experimentar.
      if(a.avoid.size&&s.rng()<.03+(a.energy<30?.1:0)){const k=[...a.avoid][0];a.avoid.delete(k)}
      // Curso de cada doença.
      let mult=1,drain=0,worst=0;
      const vig=clamp(a.energy/80)*clamp((a.hp??100)/100);
      const rest=a.task&&(a.task.kind==='rest'||a.task.kind==='sleep')?1:0;
      const nut=a.nut?clamp(.4+.6*(a.nut.vit+a.nut.prot)/2):.6;
      for(const k of Object.keys(a.ills)){
        const D=DIS[k],x=a.ills[k];
        const tr=a.treat?.[k]||0;
        const course=courseDelta(D,x,vig,rest,nut,tr);
        const before=x;
        let y=clamp(x+course*.5);
        // A expectativa de cada um sobre a doença: média do que viu acontecer sem tratamento.
        if(!tr){const e=a.course[k]||{n:0,d:0};e.n++;e.d+=(before-y-e.d)/min(20,e.n);a.course[k]=e}
        else a.lastTreat&&(a.lastTreat.after=y);
        if(y<.03){
          delete a.ills[k];a.immune[k]=s.frame+D.immune*FPM;H.cured++;
          if(s.rng()<.3)s.emit('grow',a.id,a.name+' se curou de '+D.name+'.',0);
          continue;
        }
        a.ills[k]=y;
        // Os efeitos (rendimento, energia, dano) seguem a intensidade do episódio nesta pessoa; o curso e o contágio, a doença em si.
        const z=min(1.2,y*intensidade(a,k));
        mult*=1-(1-D.work)*min(1,z);drain+=D.drain*y*intensidade(a,k);worst=max(worst,y);
        if(z>.45){const harm=D.harm*(z-.45)*2;Life.hurt(s,a,harm,'doença:'+k);if(a.dead){H.deaths[k]=(H.deaths[k]||0)+1;break}}
      }
      if(a.dead)continue;
      if(a.treat)for(const k in a.treat){a.treat[k]*=.5;if(a.treat[k]<.02)delete a.treat[k]}
      // A melhora depois de um tratamento é comparada com o curso esperado: daí vem a crença no remédio.
      if(a.lastTreat&&s.frame-a.lastTreat.frame>=FPM*.9)judge(s,a);
      a.sickMult=mult;a.energy=max(0,a.energy-drain);
      if(worst>0){n++;sev+=worst}
    }
    // Contágio: gripe pelo ar entre quem está perto; disenteria entre quem dorme no mesmo lugar.
    for(const a of list){
      const g=a.ills?.gripe||0,d=a.ills?.disenteria||0;
      if(g<.1&&d<.2)continue;
      const site=a.task?.kind==='sleep'?a.task.site:null;
      for(const b of list){
        if(b===a||abs(b.x-a.x)>60||abs(b.y-a.y)>60)continue;
        const near=dist(a,b)<45&&!((a.dentro||b.dentro)&&Dentro.separados(a,b)),same=site&&b.task?.kind==='sleep'&&b.task.site===site;
        if(g>=.1&&(near||same))expose(s,b,'gripe',.1*g*(same?1.6:1));
        if(d>=.2&&same)expose(s,b,'disenteria',.035*d);
      }
    }
    m.sick=n;m.sickSev=n?sev/n:0;m.healthCases={...H.cases};m.cured=H.cured;m.treated=H.treated;
  }
  // ---------- Medicina ----------
  // Efeito de um preparo: curva de dose-resposta (Hill) sobre a soma dos efeitos dos ingredientes.
  function efficacy(s,ings,method,d){
    const H=s.health,M=METHODS[method];
    let x=0,tox=0;
    for(const k of ings){x+=(H.act[k]?.[d]||0)*M.ext*H.sol[k]**(M.ext>1?1:0)/ings.length;tox+=(H.tox[k]||0)*M.conc/ings.length}
    // Sinergia: dois ingredientes ativos juntos fazem mais do que a soma.
    if(ings.length===2){const [p,q]=ings;x+=.35*max(0,H.act[p]?.[d]||0)*max(0,H.act[q]?.[d]||0)}
    if(M.topical&&d!=='infeccao')x*=.3;
    const e=x>0?x*x/(x*x+.16):x;
    return {e,tox};
  }
  const sigOf=(ings,method)=>method+':'+ings.slice().sort().join('+');
  const readable=(s,ings,method)=>ings.map(k=>s.econ.GOODS[k].name).join(' com ')+' '+METHODS[method].name;
  // Quem tratar: doentes próximos, com peso pela relação.
  function patients(s,a){
    const out=[];
    for(const b of s.agents){
      const x=sick(b);if(x<(b.enfOff?.15:.1))continue;
      const d=dist(a,b);if(d>380)continue;
      let w=b===a?1:a.ties?.get(b.id)||0;
      if(b.cave===a.cave)w=max(w,.9);
      if(b.group>=0&&b.group===a.group)w=max(w,.25*a.solidarity);
      if(Life.kin(a,b))w=max(w,.7);
      w=max(w,.15*a.solidarity*(s.cfg.altruism??1));
      if(w<.12)continue;
      out.push({b,w,d,x});
    }
    return out.sort((p,q)=>q.x*q.w-p.x*p.w).slice(0,3);
  }
  function stationsOf(s,a){return {panela:!!s.stationNear?.(a,'panela'),decantador:!!s.stationNear?.(a,'decantador')}}
  // Valor esperado de um preparo segundo as crenças de quem trata (com bônus de exploração).
  function belief(a,d,sig){
    const b=a.cures.get(d+'|'+sig);
    return b?{m:b.m,n:b.n}:{m:.05,n:0};
  }
  function options(s,a,ctx){
    prep(a);
    const me=sick(a);
    // Enfermo descansa: o valor do descanso cresce com o nível de enfermidade, não com o nome da doença.
    if(me>(a.enfOff?.2:.12))ctx.consider({kind:'rest',site:Math.hypot(a.x-a.cave.x,a.y-a.cave.y)<160?a.cave:null,t:0},.06+.5*me*me);
    const ps=patients(s,a);if(!ps.length)return;
    const have=HERBS.filter(k=>(CavernaUso.available(a,k))>=.3);
    if(!have.length)return;
    const st=stationsOf(s,a);
    for(const {b,w,x} of ps){
      const forca=([k,v])=>v*(b.enfOff?1:intensidade(b,k)*peso(DIS[k]));
      const ills=Object.entries(b.ills).sort((p,q)=>forca(q)-forca(p));
      const d=ills[0][0],sev=sick(b);
      let best=null,bv=-1;
      const tryOne=(ings,method)=>{
        const M=METHODS[method];if(M.need&&!st[M.need])return;
        const sig=sigOf(ings,method),bl=belief(a,d,sig);
        // Exploração racional: o que nunca foi tentado vale pela curiosidade e pela gravidade do caso.
        const ucb=bl.m+(.25+.35*(a.curiosity||.6))*sev/sqrt(1+bl.n);
        if(ucb>bv){bv=ucb;best={ings,method,sig}}
      };
      for(const k of have)for(const meth of Object.keys(METHODS))tryOne([k],meth);
      for(let i=0;i<have.length;i++)for(let j=i+1;j<have.length;j++)tryOne([have[i],have[j]],'infusao');
      if(!best)continue;
      const cost=best.ings.reduce((v,k)=>v+.3*(ctx.V[k]||.1),0);
      // O que se ganha ao curar: a energia e o risco de morte que a doença custaria.
      const fL=typeof Lugares!=='undefined'?Lugares.passo(s,a,'tratar',b):1,tt=METHODS[best.method].t*fL;
      const value=w*(.8+4*sev)*(.45+max(0,bv))*(1+.3*(a.cul?.[3]||0))-cost-ctx.work(tt)-ctx.travel(b)*.5;
      ctx.consider({kind:'treat',site:b,patient:b,ill:d,ings:best.ings,method:best.method,sig:best.sig,t:tt,lugarF:fL,aim:{x:b.x,y:b.y}},value);
    }
  }
  const KINDS=new Set(['treat']);
  function label(s,a,t){
    const b=t.patient;
    return [(b===a?'Tratando a própria ':'Tratando '+b.name+' de ')+DIS[t.ill].name+' com '+readable(s,t.ings,t.method),'heal'];
  }
  function finish(s,a,t){
    const b=t.patient,H=s.health;
    if(!b||b.dead||dist(a,b)>70||!b.ills?.[t.ill]){a.detail='Não encontrou o doente.';return 0}
    let ok=true;
    for(const k of t.ings){if(CavernaUso.available(a,k)<.25){ok=false;break}}
    if(!ok){a.detail='Faltaram ingredientes para o remédio.';return 0}
    for(const k of t.ings){const x=s.econ.use(a,k,.3);s.acc.input[k]+=x}
    const {e,tox}=efficacy(s,t.ings,t.method,t.ill);
    prep(b);(b.treat??={})[t.ill]=(b.treat[t.ill]||0)+max(0,e)*(1+.15*sqrt(a.exp.cura||0));
    if(e<0)b.ills[t.ill]=clamp(b.ills[t.ill]-e*.2);
    if(tox>.55)expose(s,b,'veneno',(tox-.55)*1.5);
    b.lastTreat={frame:s.frame,ill:t.ill,sig:t.sig,before:b.ills[t.ill],healer:a.id,watchers:s.agents.filter(c=>c!==a&&c!==b&&dist(c,b)<70).map(c=>c.id)};
    if(t.lugarF<1){const T=s.tot??={};T.lugarTratarAbreviado=(T.lugarTratarAbreviado||0)+1;T.lugarTratarPoupado=(T.lugarTratarPoupado||0)+t.t*(1/t.lugarF-1)}
    if(b!==a&&typeof LugarFim!=='undefined')LugarFim.fez(s,a,'tratar',b,[b]);
    a.exp.cura=(a.exp.cura||0)+.3;H.treated++;s.acc.treatments=(s.acc.treatments||0)+1;
    (H.uses??={})[t.sig]=(H.uses[t.sig]||0)+1;
    a.detail=(b===a?'Tratou-se':'Tratou '+b.name)+' com '+readable(s,t.ings,t.method)+'.';
    if(s.rng()<.15)s.emit('give',a.id,a.name+(b===a?' tratou a própria ':' tratou '+b.name+' de ')+DIS[t.ill].name+' com '+readable(s,t.ings,t.method)+'.',1);
    // Relação: cuidar cria laço.
    if(b!==a&&b.ties){b.ties.set(a.id,min(1,(b.ties.get(a.id)||0)+.05))}
    return .3;
  }
  // Julgamento: melhora observada menos a melhora esperada sem tratamento. O ruído faz surgir superstições.
  function judge(s,a){
    const L=a.lastTreat;a.lastTreat=null;
    const after=a.ills?.[L.ill]??0,expected=a.course?.[L.ill]?.d??.03;
    const gain=(L.before-after)-expected;
    const key=L.ill+'|'+L.sig;
    const learnFrom=(c,w)=>{if(!c||c.dead)return;prep(c);const b=c.cures.get(key)||{m:0,n:0};b.n+=w;b.m+=(gain*3-b.m)*w/b.n;c.cures.set(key,b)};
    learnFrom(a,1);learnFrom(s.all[L.healer],1);
    for(const id of L.watchers||[])learnFrom(s.all[id],.4);
  }
  // Valor dos ingredientes de remédio para quem sabe (ou acredita) que eles curam e vê gente doente.
  function values(s,a,V,stock){
    if(!a.cures?.size)return;
    const need=patients(s,a).reduce((v,p)=>v+p.x*p.w,0);if(need<=0)return;
    const best={};
    for(const [key,b] of a.cures){if(b.m<=0)continue;const sig=key.split('|')[1],ings=sig.split(':')[1].split('+');for(const k of ings)best[k]=max(best[k]||0,b.m)}
    for(const k in best)V[k]=max(V[k]||0,(.15+.8*need*best[k])*exp(-stock(a,k)/2));
  }
  // Fé: quem está muito doente procura o templo; o efeito sobre a doença é só o do descanso e do ânimo.
  return {init:(s,...r)=>{LEVE=s.cfg.nivelDoente??.025;return init(s,...r)},minute,expose,suscept,waterCrowd,waterDose,waterBurden,wound,ate,options,label,finish,values,KINDS,DIS,METHODS,HERBS,efficacy,sick,doente,intensidade,get LEVE(){return LEVE},prep};
})();
