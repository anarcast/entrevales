/* Regras: mecanismos institucionais tirados do material de apoio (ver MaterialApoio/_Notas/SUGESTOES.md e PLANO_SUGESTOES.md).
   Este módulo não impõe nenhuma instituição pronta. Ele dá ao resto do motor as peças que faltavam para que elas apareçam:
     1. ponto de ameaça e poder de barganha (Roemer, North): quem tem saída melhor leva mais do pacto;
     2. internalização de normas (Opp, Ostrom): peso próprio de cada norma, que cresce com a convivência e a infância;
     3. horizonte (taxa de desconto) por agente, que depende de enraizamento e de privação;
     4. custos de transação: medir, negociar, vigiar e executar, por tipo de cláusula (North, Allen);
     5. gramática de sete tipos (Ostrom): fronteira, posição, escopo, escolha, agregação, informação e recompensa;
     6. nível constitucional: limiar de adesão, janela e quórum de cada grupo mudam com a experiência;
     7. excedente institucional: o que sobra depois das reivindicações (base, rito, dívida), e não só da fisiologia;
     8. crenças sociais por agente (modelos subjetivos, possivelmente errados) que pesam na confiança.
   Tudo o que está abaixo é lido pelo motor por ganchos opcionais (typeof Regras). */
const Regras = (() => {
  'use strict';
  const {min,max,abs,floor,exp,sqrt,log1p}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  const time=s=>s.frame/FPM;
  const KINDS=new Set();
  const hash=id=>{let h=(id+1)*2654435761>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;return (h>>>0)/4294967296};

  // ---------- Estado ----------
  function init(s){
    s.reg={txPaid:0,txN:0,threatN:0,powerGap:0,gram:null,guardShare:0,viol0:0,violRate:.02,failEMA:.2,lastConst:0,
      general:{thresh:.2,start:6,window:22},constEvents:0,recipSum:0,beliefErr:0};
  }
  // Estado individual criado sob demanda (filhos herdam dos pais com um pouco de mutação).
  function of(s,a){
    if(a.reg)return a.reg;
    const m=s.all[a.mother]?.reg,f=s.all[a.father]?.reg,h=hash(a.id);
    const inh=(k,d)=>{const v=m&&f?(m[k]+f[k])/2:m?m[k]:f?f[k]:d;return v+(hash(a.id*7+3)-.5)*.14};
    // punisher: disposição de punir à própria custa (Bowles e Gintis); th: limiar para aderir a práticas alheias (Granovetter);
    // imit: propensão a copiar quem se dá melhor.
    a.reg={disc:clamp(inh('disc',.25+.5*h)),punisher:clamp(inh('punisher',hash(a.id*3+1)<.2?.8:.15)),th:clamp(inh('th',.1+.6*hash(a.id*5+2)),.05,.9),
      imit:clamp(inh('imit',.2+.6*hash(a.id*11+4))),intern:{},bel:{comply:.55,n:0},born:s.frame};
    return a.reg;
  }

  // ---------- Horizonte e internalização ----------
  // Paciência entre .6 (imediatista) e 1,1 (olha longe). Pesa os ganhos futuros de pactos e do que se perde ao quebrá-los.
  const patience=(s,a)=>Valor.segurancaOn(s)?Valor.horizonte(s,a)/12:clamp(1.15-.65*of(s,a).disc,.6,1.1);
  // Culpa/vergonha: o que a norma pesa para quem a levou para dentro, mesmo sem ninguém olhando.
  function guilt(s,a,r){
    const w=of(s,a).intern[r.kind]||0;
    return .55*w*(typeof Moral!=='undefined'?Moral.guiltWeight(s,a,r):1);
  }
  function inwardMinute(s,a){
    const R=of(s,a),N=s.agents.length;
    // Horizonte: quem tem laços, filhos pequenos e fartura olha mais longe; a privação encurta o horizonte.
    let kids=0;for(const id of a.kids||[]){const k=s.all[id];if(k&&!k.dead&&k.age<10)kids++}
    const hungry=clamp((55-a.energy)/55);
    const target=Valor.segurancaOn(s)?clamp(1-(Valor.horizonte(s,a)-4)/36):clamp(.62-.06*min(5,a.ties.size)-.07*min(3,kids)+.3*hungry+(a.adult?0:.1)+(hash(a.id)-.5)*.2);
    R.disc+=.04*(target-R.disc);
    // Internalização: cresce com a convivência com a norma (prevalência) e é muito mais rápida na infância.
    const young=a.age<16?2.2:1,seen={};
    for(const r of s.rules){
      if(!Conduct.normOf(r)||!Social.applies(r,a)||r.site!=null)continue;
      seen[r.kind]=max(seen[r.kind]||0,clamp(r.prevalence??(r.initial?.65:.45))*(.5+.5*(r.opinion??.55)));
    }
    // Quem usa um local com regime de acesso vê a regra todos os dias.
    if(s.reg.commons)for(const e of s.reg.commons.values())if(e.regime&&e.use.has(a.id))seen.commons=max(seen.commons||0,e.opinion);
    for(const k in seen)R.intern[k]=clamp((R.intern[k]||0)+.05*young*(seen[k]*(.6+.6*a.cul[4])-(R.intern[k]||0)));
    for(const k in R.intern)if(!(k in seen)){R.intern[k]*=.985;if(R.intern[k]<.01)delete R.intern[k]}
  }

  // ---------- Ponto de ameaça e poder de barganha ----------
  // O quanto cada um perderia (ou ganharia) se o pacto não saísse: reserva própria, outros parceiros, força.
  function outside(s,a,b){
    const q=s.econ.quantity;
    const reserve=q(a.stock)+q(a.cave.stock);
    const suff=clamp(reserve/(7+3*(a.kids?.length?1:0)));
    let alt=0;for(const [j,w] of a.ties)if(j!==b.id&&w>.3&&!s.all[j]?.dead)alt++;
    const groupBack=a.group>=0&&a.group!==b.group?.12:0;
    return .42*suff+.28*min(1,alt/3)+.18*clamp(a.strength/2)+groupBack+.12*clamp(a.energy/100);
  }
  // Ameaça de incêndio no ponto de desacordo (SPEC §27.4, Issue #62): quem porta fogo (tocha ou domínio do fogo) e pouco zela dele (a.fireCare<.6) ameaça o que pode queimar de quem está a <500 px: a palhoça seca e o abrigo cheio. O desacordo de quem é ameaçado cai de (1 − .5·ameaça), o que aumenta o poder de barganha de quem ameaça (produto de Nash). O zelo (a.fireCare, sobe ao apagar fogo e abrir aceiro) tira a pessoa do jogo. cfg.arsonNash=0 desliga.
  function arsonThreat(s,by,v){
    if(s.cfg.arsonNash===0||!by||!v||by===v||by.dead||v.dead||!v.cave)return 0;
    if((by.fireCare??.3)>=.6||Math.hypot(by.x-v.x,by.y-v.y)>500)return 0;
    if(!(s.econ.toolTier(by,'torch')>0||by.fireControl))return 0;
    const dry=s.dryAt?clamp(s.dryAt(v.cave)/1.2):.5;
    const wood=Math.min(1,s.works.filter(w=>w.done&&w.type==='palhoca'&&w.home===v.cave).length)*.5;
    const fill=clamp(s.econ.quantity(v.cave.stock)/20)*.5;
    return clamp((wood+fill)*(.4+.6*dry)*(.4+.6*(by.boldness??.5))*(1-(by.fireCare??.3)));
  }
  function disagree(s,a,b){
    const oa=outside(s,a,b),ob=outside(s,b,a),K=.32*(s.cfg.leverage??1);
    const ta=arsonThreat(s,b,a),tb=arsonThreat(s,a,b);
    if(ta>0||tb>0){const T=s.tot??={};T.arsonLeverage=(T.arsonLeverage||0)+1}
    return {da:K*oa*(1-.5*ta),db:K*ob*(1-.5*tb),oa,ob,ta,tb};
  }
  // Meta-regras (SPEC #223.5): pactos de governança que valem pouco ou negativo para quem assina, mas que a vizinhança já cumpre.
  // A pressão é o quanto dos laços fortes de a já está em pactos desse tipo (a saída vira ficar de fora). cfg.meta=0 desliga.
  const META=new Set(['nosteal','replant','inform','access','exclude','nofire','trégua de ofício','mutirão condicional','banquete combinado','cuidado combinado','vigília por ofício','rede de ofícios','commonuse']);
  function metaPressure(s,a,kind){
    const k=s.cfg.meta??1;if(!(k>0)||(!META.has(kind)&&!(s.cfg.warFireReform!==0&&typeof FogoGuerra!=='undefined'&&FogoGuerra.isFirePact(kind)))||!s.reg)return 0;
    let c=s.reg._meta;
    if(!c||c.tick!==s.tick){c={tick:s.tick,by:new Map()};for(const p of s.pacts){if(p.ga!=null||p.gb!=null)continue;let st=c.by.get(p.kind);if(!st)c.by.set(p.kind,st=new Set());st.add(p.a);st.add(p.b)}s.reg._meta=c}
    const st=c.by.get(kind);if(!st)return 0;
    let n=0,m=0;for(const [j,w] of a.ties)if(w>.3){m++;if(st.has(j))n++}
    return m?.3*k*n/m*(Comportamento.on(s)? .6+.8*(Comportamento.prefs(a).parochialism??.5):1):0;
  }
  // Participação líquida: o ganho acima do que o agente teria sozinho (limitado para não vetar pactos que valem a pena).
  const surplus=(u,d)=>u-min(d,.8*max(u,0));

  // ---------- Custos de transação ----------
  // Medir, negociar, vigiar e executar. Cada cláusula tem uma "informação" própria: o que se vê de longe é barato de vigiar.
  const MEASURE={aid:.045,share:.05,exchange:.06,tribute:.05,peace:.01,guard:.04,boycott:.012,outgroup:.012,union:.03,pledge:.04,custody:.035,
    execution:.015,sanctionRaid:.02,nofire:.012,gathering:.02,
    'ofícios complementares':.02,'trégua de ofício':.015,'mutirão condicional':.02,'vigília por ofício':.02,'banquete combinado':.02,'cuidado combinado':.025};
  const MONIT={aid:.5,share:.55,exchange:.4,tribute:.5,peace:.5,guard:.3,boycott:.7,outgroup:.7,union:.3,pledge:.5,custody:.4,execution:.6,sanctionRaid:.6,nofire:.7,gathering:.4};
  const ENFORCE={aid:.015,share:.03,exchange:.04,tribute:.05,peace:.03,guard:.02,boycott:.02,outgroup:.02,union:.01,pledge:.03,custody:.03,execution:.03,sanctionRaid:.04,nofire:.03,gathering:.01};
  function txCost(s,a,b,kind){
    const k=s.cfg.tcost??1;if(!k)return {a:0,b:0,total:0};
    const est=Life.estrangement(a,b),intel=Lang.intel(a,b),d=min(1,dist(a,b)/900);
    const negotiate=.015+.05*est*(1-.65*intel)+.02*d;
    const measure=(MEASURE[kind]??.035)*(1+4*measureOf(s,a,b))*(typeof Marca!=='undefined'?1-Marca.ease(s,a,b):1);
    const mon=(MONIT[kind]??.5);
    const monitor=.03*(1-.7*mon);
    const R=s.reg||init(s)||s.reg;
    const enforce=(ENFORCE[kind]??.03)*(1.6-1.2*clamp(R.guardShare*6+.25*(s.cfg.institutions>1?1:0)));
    // Hábito (#208, SPEC §13.2; Claude): quando os dois já tratam esse tipo de pacto como coisa normal (Reify, chave
    // 'pact:tipo'), negociar, vigiar e fazer cumprir custa menos, até a metade. Medir continua custando o mesmo.
    // cfg.habitLoop=0 desliga.
    const hab=s.cfg.habitLoop===0||typeof Reify==='undefined'?0:.5*((a.instBelief?.['pact:'+kind]?.s||0)+(b.instBelief?.['pact:'+kind]?.s||0))/2;
    // Tabuleta por perto (escritura.js): vigiar, fazer cumprir e medir custam menos.
    const esc=max(typeof Escritura==='undefined'?0:Escritura.cover(s,a,b),ProvaEscrita.cover(s,a,b,kind));
    const total=esc>0?k*((negotiate+(monitor+enforce)*(1-.6*esc))*(1-hab)+measure*(1-.4*esc)):k*((negotiate+monitor+enforce)*(1-hab)+measure);
    // O proponente arca com mais da negociação; quem vê menos arca com mais da medição.
    return {a:total*.58,b:total*.42,total,negotiate,measure,monitor,enforce};
  }
  function paid(s,a,b,tx){
    const R=s.reg;if(!R)return;
    R.txPaid+=tx.total;R.txN++;
    if(tx.quadros!=null){Custos.pago(s,tx);return} // custos.js: o tempo já custa, sem perda de energia à parte
    a.energy=max(0,a.energy-8*tx.a);b.energy=max(0,b.energy-8*tx.b);
  }

  // ---------- Crenças sociais ----------
  // Cada um forma a sua ideia de quanto os outros cumprem, com viés de recência e aversão à perda (o que decepciona pesa mais).
  function learn(s,obs,j,ok,w){
    const R=of(s,obs),B=R.bel;
    // Confiança limitada (S-Q5): evidência muito distante do que já se crê pesa menos, a não ser em quem é aberto (horizonte longo).
    const surprise=abs((ok?1:0)-B.comply),bound=surprise>.72?(.45+.4*(1-R.disc)):1;
    const rate=clamp(.05*w*bound*(ok?1:1.7)*(.7+.6*(1-R.disc)),0,.4);
    B.comply+=rate*((ok?1:0)-B.comply);B.n++;
  }
  // Confiança no que foi combinado: mistura o histórico com a crença geral sobre o cumprimento alheio.
  const faith=(s,a)=>.78+.44*of(s,a).bel.comply;

  // ---------- Gramática de sete tipos ----------
  const MODE={give:'obrigação',deposit:'obrigação',aid:'obrigação',guard:'obrigação',share:'obrigação',lend:'obrigação',inform:'obrigação',
    do:'obrigação',not:'proibição',abstain:'proibição',grant:'permissão',allow:'permissão',boycott:'proibição',peace:'proibição',exclusive:'proibição',
    noburn:'proibição',adopt:'obrigação',ritual:'obrigação',build:'obrigação',care:'obrigação'};
  const SEEN={assault:.9,raid:.8,execute:.9,steal:.5,burn:.7,pullflag:.7,claimself:.6,claimgroup:.6,flagrite:.8,give:.4,deposit:.5,aid:.5,share:.5,guard:.4,
    ritual:.8,build:.8,boycott:.35,inform:.15,peace:.4,abstain:.5,lend:.5};
  function profile(c,ctx={}){
    const verb=c.verb==='do'||c.verb==='not'?c.act||c.verb:c.verb;
    const rule=ctx.rule,pact=ctx.pact;
    const boundary=rule?(rule.scope!=null?'grupo':'todos'):pact?(pact.ga!=null||pact.gb!=null?'grupos':'par'):'todos';
    const position=c.actorRole||(c.who||'qualquer');
    const scope=c.res&&c.res!=='all'?c.res:c.obj?'objeto':c.area?'área':c.tgt?.type||'tudo';
    const choice=MODE[c.verb==='do'||c.verb==='not'?c.verb:verb]||MODE[verb]||'obrigação';
    const aggregation=rule?(rule.emergent?'prática difundida':rule.site!=null?'voto local':'inicial'):pact?(pact.ga!=null||pact.gb!=null?'voto do grupo':'consentimento mútuo'):'unilateral';
    const info=SEEN[verb]??.5;
    const payoff=rule?(rule.kind==='fine'?'multa':'reputação'):pact?'perda do pacto':'reputação';
    return {boundary,position,scope,choice,aggregation,information:info,payoff};
  }
  function grammar(s){
    const out={n:0,boundary:{},position:{},scope:{},choice:{},aggregation:{},payoff:{},info:0};
    const add=(c,ctx)=>{
      const p=profile(c,ctx);out.n++;out.info+=p.information;
      for(const k of ['boundary','position','scope','choice','aggregation','payoff'])out[k][p[k]]=(out[k][p[k]]||0)+1;
    };
    for(const r of s.rules){const n=typeof Conduct!=='undefined'&&Conduct.normOf(r);if(n)add(n.c,{rule:r})}
    for(const p of s.pacts){if(p.misunderstood)continue;for(const c of p.ta)add(c,{pact:p});for(const c of p.tb)add(c,{pact:p})}
    out.info=out.n?out.info/out.n:0;
    return out;
  }

  // ---------- Nível constitucional ----------
  function constOf(s,scope){
    const R=s.reg||(init(s),s.reg);
    if(scope==null)return R.general;
    const g=Social.G(s,scope);if(!g)return {thresh:.45,start:6,window:22,quorum:.5,fail:.2};
    return g.const||(g.const={thresh:.45,start:6,window:22,quorum:.5,fail:.2,changes:0});
  }
  const quorum=(s,g)=>g?.const?g.const.quorum:.5;
  function voted(s,g,ok){
    if(!g)return;const K=constOf(s,g.id);K.fail+=.1*((ok?0:1)-K.fail);
  }
  function drift(s,m){
    const R=s.reg,N=max(1,s.agents.length);
    // Experiência com a vida em comum: violações recentes por pessoa e quantas normas já existem.
    const v=(s.acc?.violations||0)-R.viol0;R.viol0=s.acc?.violations||0;
    R.violRate+=.2*((v/N)-R.violRate);
    const emerge=s.rules.filter(r=>r.emergent&&r.scope==null&&Conduct.normOf(r)).length;
    const hurt=R.violRate>.03&&emerge<4;
    const calm=R.violRate<.008&&emerge>=6;
    const step=(K,lo,hi,label)=>{
      const old=K.thresh;
      if(hurt)K.thresh=max(lo,K.thresh-.012);else if(calm)K.thresh=min(hi,K.thresh+.008);
      if(abs(K.thresh-old)>.0001&&abs(K.thresh-(K.base??(K.base=old)))>.05){
        K.base=K.thresh;R.constEvents++;
        s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Procedimento constitucional · '+label+': adesão exigida '+Math.round(K.thresh*100)+'%'});
      }
    };
    step(R.general,.08,.4,'geral');
    for(const g of s.groups){
      const K=constOf(s,g.id);
      K.quorum=clamp(.5+.14*(.3-K.fail),.4,.66);
      const ghurt=hurt||K.fail>.5;
      const old=K.thresh;
      if(ghurt)K.thresh=max(.2,K.thresh-.01);else if(calm||K.fail<.1)K.thresh=min(.6,K.thresh+.006);
      if(abs(K.thresh-(K.base??(K.base=old)))>.06){K.base=K.thresh;K.changes++;R.constEvents++;
        s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Procedimento constitucional · '+Social.groupName(s,g.id)+': adesão '+Math.round(K.thresh*100)+'%, quórum '+Math.round(K.quorum*100)+'%'})}
    }
  }

  // ---------- Excedente institucional ----------
  // O que se guarda antes de contar algo como "sobra": reprodução (semente), rito, partilha costumeira e dívidas.
  function reserve(s,a,k){
    const food=s.econ.FOOD.includes(k);
    let r=0;
    if(food)r+=1+2.2*a.cul[2]+1.6*a.cul[3];
    if(k==='g'||k==='f')r+=.8;
    let debt=0;for(const [,x] of a.debtTo||[])debt+=x;
    if(food)r+=min(3,debt);
    return r;
  }
  function claimed(s,a){let n=0;for(const k of s.econ.FOOD)n+=reserve(s,a,k);return n}

  // ---------- Regimes de acesso a recursos comuns (Ostrom 1990; S-O2) ----------
  // Cada célula do mapa onde várias pessoas colhem pode ganhar um regime. Ninguém o dá pronto: ele nasce da pressão sobre o recurso,
  // é escolhido conforme o que se observa (armazenável ou não, variabilidade, quem causa a pressão, custo de vigiar)
  // e é votado por quem usa. Quem descumpre vira alvo das sanções que o grupo já tem (multa, reputação, rancor).
  const REGIMES={
    rodizio:{nome:'rodízio',mon:.28},quota:{nome:'cota por pessoa',mon:.8},temporada:{nome:'temporada de colheita',mon:.2},
    tecnologia:{nome:'limite de ferramenta',mon:.3},taxa:{nome:'taxa de uso',mon:.5},fronteira:{nome:'fronteira de usuários',mon:.4}};
  const PERISH=new Set(['f','m','p','u','r']);
  const SLOT=1.5,PERIOD=3,SEASON=8;
  function cellOfObj(s,o){return s.world.cellAt(o.x,o.y)}
  // Custo de fiscalizar por regime (R2-4, #529): em vez de constante, cai com o que o local já oferece de graça.
  // Rodízio: quem espera a vez vigia de graça (presença do próximo da fila). Cota: medida comum e tabuleta tornam a conta pública.
  // Temporada: cada par de olhos no lugar divide a vigia. cfg.monCusto=0 volta aos valores fixos de REGIMES.
  function monCost(s,e,k,users){
    const base=REGIMES[k].mon;if(s.cfg.monCusto===0)return base;
    const us=(users||[...e.use]).map(([id])=>s.all[id]).filter(x=>x&&!x.dead);
    const near=us.filter(x=>Math.hypot(x.x-e.x,x.y-e.y)<320).length;
    if(k==='rodizio'){const share=us.length?near/us.length:0;return base*(1-.55*clamp(share)*(near>=2?1:0))}
    if(k==='quota'){let tab=0;if(typeof Escritura!=='undefined'&&us.length>=2)tab=clamp(Escritura.cover(s,us[0],us[1])||0);const med=s.cfg.measureShared===0?0:clamp(near/6);return base*(1-.35*med-.3*tab)}
    if(k==='temporada')return base/(1+.18*max(0,near-1));
    if(k==='fronteira')return base*(1-.2*clamp(near/6));
    return base;
  }
  function entryFor(s,cell){
    const R=s.reg,M=R.commons||(R.commons=new Map());
    let e=M.get(cell.uid);
    if(!e){e={uid:cell.uid,c:cell.c,r:cell.r,x:cell.x,y:cell.y,regime:null,since:0,use:new Map(),total:0,depl:0,ratio:1,hist:[],cool:0,
      opinion:.55,okN:0,badN:0,fines:0,params:{},members:new Set(),res:{},how:'',tick:-1,sites:null};M.set(cell.uid,e)}
    return e;
  }
  function cellSites(s,e){
    // Recursos do local (árvores e jazidas dentro da célula), recalculados de vez em quando.
    if(e.sites&&s.tick-e.tick<8)return e.sites;
    const W=s.world,out=[];
    for(const t of W.trees){if(t.removed)continue;const c=W.cellAt(t.x,t.y);if(c.uid===e.uid)out.push(t)}
    for(const d of W.deposits||[]){const c=W.cellAt(d.x,d.y);if(c.uid===e.uid)out.push(d)}
    e.sites=out;e.tick=s.tick;return out;
  }
  function wealthOf(s,x){return s.econ.quantity(x.stock)+s.econ.quantity(x.cave.stock)}
  // O que o regime proíbe a este agente agora (sem contar a colheita que já fez neste instante).
  function forbids(s,e,a,add=0){
    const t=time(s),P=e.params;
    if(s.cfg.sancaoGrad!==0&&e.regime&&(e.use.get(a.id)?.ban||0)>t)return true;
    switch(e.regime){
      case 'rodizio':{const u=P.order;if(!u?.length||u.length<2||!u.includes(a.id))return false;return u[floor(t/SLOT)%u.length]!==a.id}
      case 'quota':{const r=e.use.get(a.id);const used=r&&floor(r.t0/PERIOD)===floor(t/PERIOD)?r.per:0;return used+add>P.q}
      case 'temporada':return (t%SEASON)/SEASON>P.open;
      case 'tecnologia':return max(s.econ.toolTier(a,'axe'),s.econ.toolTier(a,'pick'))>P.limit;
      case 'fronteira':{if(e.members.has(a.id))return false;for(const m of e.members)if((a.ties.get(m)||0)>.3)return false;return a.group<0||![...e.members].some(m=>s.all[m]?.group===a.group)}
    }
    return false;
  }
  // Custo que o regime põe na decisão de usar o recurso. Quem levou a regra para dentro (culpa) evita mais, mesmo sem vigia.
  function commonsAccess(s,a,obj){
    const R=s.reg;if(!R?.commons?.size)return {cost:0};
    if(obj.kind!=='tree'&&obj.kind!=='rock'&&obj.kind!=='deposit')return {cost:0};
    const e=R.commons.get(cellOfObj(s,obj).uid);if(!e||!e.regime)return {cost:0};
    if(Social.owner(s,obj))return {cost:0};
    if(e.regime==='taxa')return {cost:.04+.5*e.params.fee};
    if(!forbids(s,e,a))return {cost:0};
    const guilt=.55*(of(s,a).intern.commons||0);
    return {cost:s.cfg.pressure*(.22+.5*e.opinion)+guilt+.1*min(2,e.fines)};
  }
  function steward(s,e){
    let best=null,bv=-1;
    for(const id of e.use.keys()){const x=s.all[id];if(!x||x.dead)continue;let v=0;for(const [j,r] of e.use)if(j!==id)v+=x.ties.get(j)||0;v+=x.status||0;if(v>bv){bv=v;best=x}}
    return best;
  }
  // Registra uma colheita num recurso sem dono, verifica o regime e aplica a sanção do grupo se foi descumprido.
  function useCommons(s,a,obj,info){
    const R=s.reg;if(!R||(obj.kind!=='tree'&&obj.kind!=='rock'&&obj.kind!=='deposit'))return;
    const cell=cellOfObj(s,obj),e=entryFor(s,cell),t=time(s),got=info.got||0;
    let r=e.use.get(a.id);if(!r){r={amt:0,per:0,t0:t,n:0,last:t};e.use.set(a.id,r)}
    if(floor(r.t0/PERIOD)!==floor(t/PERIOD)){r.per=0;r.t0=t}
    const breached=e.regime&&forbids(s,e,a,got);
    r.amt+=got;r.per+=got;r.n++;r.last=t;e.total+=got;
    const res=obj.kind==='deposit'?obj.res:obj.type==='fruit'?'f':'w';e.res[res]=(e.res[res]||0)+got;
    if(!e.regime)return;
    if(e.regime==='taxa'&&got>0){
      const st=steward(s,e),fee=min(a.stock[res]||0,got*e.params.fee);
      if(st&&st!==a&&fee>1e-9&&!s.econ.unit(res)){a.stock[res]-=fee;st.stock[res]+=fee;s.acc.flows.tribute+=fee;R.commonsFees=(R.commonsFees||0)+fee}
    }
    if(!breached){e.okN++;return}
    e.badN++;s.acc.violations++;R.commonsBreach=(R.commonsBreach||0)+1;shame(s,a,obj);
    // Quem vê julga: vizinhos que também usam o local anotam a falta; o regime tem alguém que cobra.
    let victim=null,bd=1e9;
    for(const [id] of e.use){if(id===a.id)continue;const x=s.all[id];if(!x||x.dead)continue;const d=dist(x,obj);if(d<bd&&d<240){bd=d;victim=x}}
    for(const [id] of e.use){const x=s.all[id];if(!x||x===a||x.dead||dist(x,obj)>300)continue;Social.observe(s,x,a.id,false,.7);if(x===victim)Social.grudge(x,a.id,.6)}
    // Sanção graduada sem regra prévia (R2-4, #529): 1ª advertência (custa prestígio), 2ª perde a vez, 3ª multa, 4ª exclusão.
    // A regra `fine`, se existir, não decide se há sanção: só pula direto para a multa. cfg.sancaoGrad=0 volta à multa direta.
    let degrau=0;
    if(s.cfg.sancaoGrad!==0){
      r.strikes=(r.strikes||0)+1;const rule=Social.rule?.(s,'fine',a);
      degrau=min(4,max(r.strikes,rule?3:0));
      const tl=s.tot??={};
      if(degrau===1){a.status=max(0,(a.status||0)*.96-.01);tl.sancGradAdvertencia=(tl.sancGradAdvertencia||0)+1;R.commonsWarn=(R.commonsWarn||0)+1}
      else if(degrau===2){r.ban=t+2*SLOT;tl.sancGradVez=(tl.sancGradVez||0)+1;R.commonsLoseTurn=(R.commonsLoseTurn||0)+1}
      else if(degrau===4){r.ban=t+30;r.strikes=2;tl.sancGradExclusao=(tl.sancGradExclusao||0)+1;R.commonsExcl=(R.commonsExcl||0)+1;
        s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:a.id,text:a.name+' foi excluído do local ('+e.c+','+e.r+') por reincidir contra '+REGIMES[e.regime].nome+'.'})}
      if(degrau<3){e.fines++;R.commonsFines=(R.commonsFines||0)+1;return}
    }
    if(typeof Polity!=='undefined'){
      const before=s.acc.punish||0;
      Polity.offense(s,a,victim||steward(s,e),obj,info);
      if((s.acc.punish||0)>before){e.fines++;R.commonsFines=(R.commonsFines||0)+1;if(degrau===3){const tl=s.tot??={};tl.sancGradMulta=(tl.sancGradMulta||0)+1}}
    }
  }
  // Pressão sobre o recurso do local: quanto dele já foi consumido (1 = esgotado).
  function health(s,e){
    const sites=cellSites(s,e);if(!sites.length)return 1;
    let v=0;for(const o of sites){const cap=o.max??4;v+=clamp((o.stock||0)/cap)}
    return v/sites.length;
  }
  function gini(xs){xs=xs.slice().sort((p,q)=>p-q);let t=0,w=0;for(let i=0;i<xs.length;i++){t+=xs[i];w+=(2*i+1-xs.length)*xs[i]}return t>1e-9?w/(xs.length*t):0}
  function chooseRegime(s,e,users,stress,exclude){
    const R=s.reg;
    const shares=users.map(([,r])=>r.amt);const tot=shares.reduce((p,q)=>p+q,0)||1;
    const dom=Object.entries(e.res).sort((p,q)=>q[1]-p[1])[0]?.[0]||'w';
    const perish=PERISH.has(dom)?1:0;
    const h=e.hist.slice(-12),mean=h.reduce((p,q)=>p+q,0)/max(1,h.length);
    const cv=h.length>3?clamp(sqrt(h.reduce((p,q)=>p+(q-mean)*(q-mean),0)/h.length)/max(.15,mean)*2.2):.3;
    // Grupo mais presente entre os usuários e quem é "de fora" dele.
    const gcount={};for(const [id] of users){const g=s.all[id]?.group;if(g>=0)gcount[g]=(gcount[g]||0)+1}
    const gmain=Object.entries(gcount).sort((p,q)=>q[1]-p[1])[0];
    let out=0;if(gmain)for(const [id,r] of users)if(s.all[id].group!==+gmain[0])out+=r.amt;else;
    const outsider=gmain?clamp(out/tot*1.6):0;
    let tech=0;for(const [id,r] of users){const x=s.all[id];if(max(s.econ.toolTier(x,'axe'),s.econ.toolTier(x,'pick'))>=2)tech+=r.amt}
    const techShare=tech/tot,wealth=gini(users.map(([id])=>wealthOf(s,s.all[id])));
    const fund=s.world.funds.some(f=>f.built&&Math.hypot(f.x-e.x,f.y-e.y)<420)?1:0;
    const monEase=1-.55*clamp(R.guardShare*6)-.2*(users.length<=4?1:0);
    const sc={
      rodizio:.35+.45*perish+.25*(1-cv)+(users.length<=6?.15:-.1),
      quota:.3+.4*(1-perish)+.15*(1-cv)+(users.length>=4?.1:0),
      temporada:.1+.85*cv,
      tecnologia:.08+(techShare>.5&&users.some(([id])=>max(s.econ.toolTier(s.all[id],'axe'),s.econ.toolTier(s.all[id],'pick'))<2)?1.0*techShare:0),
      taxa:.1+.35*wealth+.35*fund,
      fronteira:.08+1.1*outsider};
    let best=null,bv=-1;
    for(const k of Object.keys(sc)){
      if(k===exclude)continue;
      // O custo de vigiar pesa contra regras difíceis de monitorar.
      const v=sc[k]-.32*monCost(s,e,k,users)*monEase+(hash(e.uid*31+k.length)-.5)*.1;
      if(v>bv){bv=v;best=k}
    }
    return {regime:best,feat:{perish,cv,outsider,techShare,wealth,fund,dom}};
  }
  function setParams(s,e,users,stress){
    const P=e.params={};
    switch(e.regime){
      case 'rodizio':P.order=users.map(([id])=>+id).sort((p,q)=>p-q);break;
      case 'quota':P.q=clamp(.6+2.4*(1-stress)/max(1,sqrt(users.length)/1.5),.6,3);break;
      case 'temporada':P.open=clamp(.7-.55*stress,.2,.8);break;
      case 'tecnologia':P.limit=1;break;
      case 'taxa':P.fee=clamp(.08+.3*stress,.08,.4);break;
      case 'fronteira':e.members=new Set(users.map(([id])=>+id));break;
    }
  }
  function commonsMinute(s){
    const R=s.reg;if(!R.commons||s.cfg.commons===0)return;
    const t=time(s);
    for(const e of R.commons.values()){
      for(const [id,r] of e.use){r.amt*=.93;if(r.amt<.05&&t-r.last>8||s.all[id]?.dead)e.use.delete(id)}
      e.total*=.93;
      const users=[...e.use].filter(([,r])=>r.amt>.9);
      e.ratio=health(s,e);e.hist.push(e.ratio);if(e.hist.length>40)e.hist.shift();
      const stress=clamp(1-e.ratio);e.depl=stress;
      const eligible=users.length>=4||(users.length>=3&&stress>.5)||(users.length>=2&&stress>.8);
      if(!e.regime){
        if(t<8||t<e.cool||!eligible||stress<.3)continue;
        const ch=chooseRegime(s,e,users,stress,null);
        // Quem usa vota. Vota a favor quem não é grande usuário ou quem sente a pressão; o grupo majoritário decide pelos seus procedimentos.
        const tot=users.reduce((p,[,r])=>p+r.amt,0)||1,ballots=new Map();
        for(const [id,r] of users){const sh=r.amt/tot;ballots.set(+id,sh<=1.4/users.length||stress>.6||(of(s,s.all[id]).intern.commons||0)>.3)}
        const yes=[...ballots.values()].filter(Boolean).length;
        const gcount={};for(const [id] of users){const g=s.all[id]?.group;if(g>=0)gcount[g]=(gcount[g]||0)+1}
        const gm=Object.entries(gcount).sort((p,q)=>q[1]-p[1])[0];
        const G=gm&&gm[1]>=users.length*.5?Social.G(s,+gm[0]):null;
        const v=typeof Polity!=='undefined'&&G?Polity.tally(s,G,'juizo',yes,ballots.size,ballots):{ok:yes*2>ballots.size,mode:'assembleia'};
        if(!v.ok){e.cool=t+6;R.commonsRejected=(R.commonsRejected||0)+1;continue}
        e.regime=ch.regime;(s.tot??={})['regimeAcesso_'+ch.regime]=(s.tot['regimeAcesso_'+ch.regime]||0)+1;e.since=t;e.opinion=.55+.1*(yes/ballots.size);e.okN=e.badN=e.fines=0;e.how=v.mode+(G?' de '+G.name:'');e.feat=ch.feat;
        setParams(s,e,users,stress);R.commonsMade=(R.commonsMade||0)+1;
        const where='(' +e.c+','+e.r+')';
        s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Nova regra de acesso · '+REGIMES[e.regime].nome+' no local '+where+' ('+e.how+'; pressão '+Math.round(stress*100)+'%)'});
        continue;
      }
      // Avaliação periódica: o regime funcionou? A legitimidade sobe com o cumprimento e cai com infrações sem resposta.
      const n=e.okN+e.badN;
      if(n>=4){
        const comp=e.okN/n,punished=e.badN?e.fines/e.badN:1;
        e.opinion=clamp(e.opinion+.12*(comp-.6)+.05*(punished-.4));
        e.okN*=.5;e.badN*=.5;e.fines*=.5;
        if(e.regime==='quota')e.params.q=clamp(e.params.q*(stress>.45?.94:1.03),.5,3.5);
        if(e.regime==='temporada')e.params.open=clamp(e.params.open+(stress>.45?-.03:.02),.15,.85);
        if(e.regime==='taxa')e.params.fee=clamp(e.params.fee+(stress>.45?.02:-.01),.05,.5);
      }
      if(t-e.since>10){
        if(e.opinion<.25||(stress>.6&&t-e.since>16&&users.length>=2)){
          // Reforma depois da crise: troca por outro regime, ou abole.
          const old=e.regime;const ch=users.length>=2?chooseRegime(s,e,users,stress,old):null;
          if(ch&&stress>.35){e.regime=ch.regime;(s.tot??={})['regimeAcesso_'+ch.regime]=(s.tot['regimeAcesso_'+ch.regime]||0)+1;e.feat=ch.feat;setParams(s,e,users,stress);e.since=t;e.opinion=.5;R.commonsReformed=(R.commonsReformed||0)+1;
            s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Regra de acesso reformada · '+REGIMES[old].nome+' → '+REGIMES[e.regime].nome+' no local ('+e.c+','+e.r+')'})}
          else{s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Regra de acesso abandonada · '+REGIMES[old].nome+' no local ('+e.c+','+e.r+')'});e.regime=null;e.cool=t+10;R.commonsAbandoned=(R.commonsAbandoned||0)+1}
        }else if(stress<.12&&e.opinion<.45&&t-e.since>20){
          e.regime=null;e.cool=t+12;R.commonsRelaxed=(R.commonsRelaxed||0)+1;
        }
      }
    }
  }
  function commonsSummary(s){
    const out=[];for(const e of s.reg?.commons?.values()||[])if(e.regime)out.push({c:e.c,r:e.r,regime:e.regime,nome:REGIMES[e.regime].nome,opiniao:e.opinion,pressao:e.depl,usuarios:e.use.size,como:e.how,params:e.params});
    return out;
  }

  // ---------- Regime de trabalho do detentor do ativo (Lagerlöf; Domar) ----------
  // Quem tem terra, capital ou força compara: deixar o outro livre (nada), coagir (renda alta, mas paga guarda e perde o trabalhador
  // se ele fugir) ou contratar (renda menor, sem guarda, salário que sobe com a terra livre que o trabalhador tem por perto).
  // A guarda custa mais quanto mais variadas as tarefas do vigiado; a fuga é mais provável com terra livre e com aliados.
  function freeLand(s,a){
    let near=0;for(const x of s.agents)if(x!==a&&x.adult&&Math.abs(x.x-a.x)<500&&dist(x,a)<500)near++;
    return clamp(1-near/14);
  }
  function labor(s,b,a){
    const V=s.econ.values(b);let prod=0,div=0,tot=0;
    for(const k in a.rate){const r=a.rate[k]||0;tot+=r}
    for(const k in a.rate){const r=a.rate[k]||0;prod+=r*(V[k]||0);if(r>.12*max(.05,tot))div++}
    prod=max(.05,prod);div=max(1,div);
    const land=freeLand(s,a);
    let allies=0;for(const [id,w] of a.ties){const x=s.all[id];if(x&&!x.dead&&x!==b&&w>.45)allies++}
    const escape=clamp(.012+.05*land+.012*min(5,allies),0,.2);
    const gamma=.016*(1+.55*(div-1))*(1+.25*(b.clients||0));
    const wageShare=.14+.36*land;
    const coerce=(.62*prod-gamma)*max(.1,1-escape*12);
    const contract=max(0,(.55-wageShare))*prod*.95;
    const f=(x,y)=>clamp(x/max(.01,y),.15,2.2);
    return {prod,div,land,escape,gamma,coerce,contract,coerceF:f(coerce,contract),contractF:f(contract,coerce)};
  }
  function laborMinute(s){
    const R=s.reg,by={};
    for(const a of s.agents){
      const v=a.service;if(!v)continue;
      by[v.kind]=(by[v.kind]||0)+1;
      if(v.kind==='cativeiro'||v.kind==='servidão'){
        const b=s.all[v.patron];if(!b||b.dead)continue;
        const L=labor(s,b,a);
        // O custo de vigiar é pago em esforço pelo senhor, como um segundo trabalho.
        b.energy=max(0,b.energy-6*L.gamma);R.guardCost=(R.guardCost||0)+L.gamma;
        R.coerceGain=(R.coerceGain||0)+L.coerce;
      }
    }
    R.laborBy=by;
  }

  // ---------- Dívida, costume e moeda (Graeber, Sahlins, Gudeman) ----------
  // Fluxos entre pessoas (registrados em economy.transfer): quem dá sempre a quem, sem retorno, cria costume.
  function flow(from,to,k,x){
    if(typeof ContasIdade!=='undefined')ContasIdade.fluxo(from,to,k,x); // contas por idade (#262)
    if(!from?.reg||to?.kids===undefined||from===to)return;
    const o=from.reg.out||(from.reg.out=new Map());o.set(to.id,(o.get(to.id)||0)+x);
    // Duas esferas (Bohannan, S-B4): bem de prestígio indo contra comida entre as mesmas pessoas é uma conversão entre esferas.
    const r=from.reg;
    if(PRES.has(k)){r.prestigeFlow=(r.prestigeFlow||0)+x;(r.sph||(r.sph=new Set())).add(to.id)}
    else if(FOODK.has(k)&&to.reg?.sph?.delete(from.id)){r.cross=(r.cross||0)+1}
  }
  const PRES=new Set(['au','ag','tu','tj','ta','co']),FOODK=new Set(['f','m','g','p','u','r']);
  function customMinute(s){
    for(const a of s.agents){
      const r=a.reg;if(!r?.out)continue;
      const c=r.custom||(r.custom=new Map());
      for(const [j,x] of r.out){
        const back=s.all[j]?.reg?.out?.get(a.id)||0;
        const net=x-back;
        let v=c.get(j)||0;
        // Um fluxo de mão única repetido vira costume: quem dá passa a sentir que deve continuar, quem recebe passa a esperar.
        v+=.12*(clamp(net/1.5)*(x>.3?1:0)-v);
        if(v<.02&&x<.05)c.delete(j);else c.set(j,v);
        r.out.set(j,x*.8);
        if(x<.02)r.out.delete(j);
      }
    }
  }
  const custom=(a,b)=>a.reg?.custom?.get(b.id)||0;
  // Modo da relação (Graeber): sem contas entre os muito próximos e em necessidade; hierárquico quando o costume é de mão única; troca nos demais.
  function mode(s,a,b){
    const kin=Life.kin(a,b),close=(a.ties.get(b.id)||0)>1.5,ent=max(custom(a,b),custom(b,a));
    if(kin||close&&Life.estrangement(a,b)<.25)return 'comunista';
    if(ent>.35||abs((a.status||0)-(b.status||0))>.3&&ent>.15)return 'hierarquia';
    return 'troca';
  }
  // Ajuste de pactUtility: no comunismo cotidiano ninguém faz contas; no costume, dar a quem já sempre recebeu pesa menos.
  function modeAdj(s,me,peer){
    const m=mode(s,me,peer),c=custom(me,peer);
    if(m==='comunista')return {cost:.7,trust:max(.85,rel1(me,peer)),mode:m};
    if(m==='hierarquia')return {cost:1-.4*c,trust:null,mode:m};
    return {cost:1,trust:null,mode:m};
  }
  const rel1=(a,b)=>Social.rel(a,b.id);

  // Tributo denominado (via chartalista): a chefia cobra num bem específico; quem não o tem passa a precisar dele.
  function pickTaxGood(s,g){
    let best=null,bv=-1;
    const money=s.stats?.money?.k;
    for(const k of s.econ.KEYS){
      const G=s.econ.GOODS[k];if(!G||G.inactive||G.symbolic||s.econ.unit(k)&&!G.durable&&0)continue;
      if(s.econ.FOOD.includes(k)&&k!=='g')continue;
      let n=0,tot=0;for(const id of g.members){const m=s.all[id];if(!m||m.dead)continue;tot++;if(m.stock[k]+m.cave.stock[k]>=.5)n++}
      const v=(1/(1+3*(G.rot||0)))*(n/max(1,tot))+(k===money?.3:0);
      if(v>bv){bv=v;best=k}
    }
    return bv>.12?best:null;
  }
  function taxMinute(s){
    const R=s.reg,t=time(s);if(s.cfg.tax===0||t<10)return;
    R.tax||(R.tax={});
    for(const g of s.groups){
      const lead=s.all[g.leader];if(!lead||lead.dead||g.members.length<6)continue;
      let T=R.tax[g.id];
      const auth=['guerra','juizo','partilha','rito'].some(d=>['chefe','conselho'].includes(g.gov?.[d]?.mode));
      if(!T){
        const atWar=(s.pol.wars||[]).some(w=>!w.over&&(w.a===g.id||w.b===g.id));
        if(!auth||!(atWar||g.members.length>=10)||s.rng()>.06)continue;
        const k=pickTaxGood(s,g);if(!k)continue;
        let sum=0,n=0;for(const id of g.members){const m=s.all[id];if(m&&!m.dead&&m.adult){sum+=m.stock[k]+m.cave.stock[k];n++}}
        T=R.tax[g.id]={good:k,due:s.econ.unit(k)?1:clamp(.2*sum/max(1,n),.4,2),since:t,next:t+5,paid:0,arrears:0};
        s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:lead.id,text:'Tributo denominado · '+g.name+': '+lead.name+' passa a cobrar '+s.econ.GOODS[k].name+' dos seus'});
        continue;
      }
      if(!auth){delete R.tax[g.id];continue}
      if(t<T.next)continue;
      T.next=t+5;let round=0;
      for(const id of g.members){
        const m=s.all[id];if(!m||m.dead||!m.adult||m===lead)continue;
        const have=m.stock[T.good]+m.cave.stock[T.good];
        const unitPrice=ContasRacao.price(s,T.good);
        if(typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s))T.unit=UnidadeConta.quote(s,'group',g.id,T.due*unitPrice,T.good);
        const marks=ContasRacao.payTax(s,m,'group',g.id,T.due*unitPrice)/unitPrice;
        let pay=min(have,max(0,T.due-marks)),actualGood=0;if(s.econ.unit(T.good))pay=floor(pay+1e-9);
        if(pay>1e-9){
          const x=s.econ.give(m,lead,T.good,pay);actualGood=x;
          // O que está na caverna entra pelo estoque pessoal antes (use() consome os dois).
          s.acc.flows.tribute+=x;T.paid+=x;round+=x;
          if(typeof UnidadeConta!=='undefined')UnidadeConta.flow(s,'group',g.id,T.good,x);
        }
        if(T.unit&&actualGood+marks>1e-9&&typeof UnidadeConta!=='undefined')UnidadeConta.agreed(s,T.unit,m,lead);
        const lack=max(0,T.due-pay-marks);
        m.reg&&(m.reg.taxNeed=lack);
        if(lack>.05){
          T.arrears+=lack;
          m.debtTo??=new Map();m.debtTo.set(lead.id,(m.debtTo.get(lead.id)||0)+.5*lack);
          Social.grudge(lead,m.id,.2);
        }
      }
      // Quinhão por posição (Polyani, aldeia indiana): quem ocupa o papel de vigia recebe uma parcela do que a chefia recolheu, por costume.
      const roles=g.members.map(id=>s.all[id]).filter(m=>m&&!m.dead&&m!==lead&&Social.role(m,'guard'));
      const pot=min(lead.stock[T.good]+lead.cave.stock[T.good],.4*round);
      if(roles.length&&pot>.1){
        const each=s.econ.unit(T.good)?floor(pot/roles.length+1e-9):pot/roles.length;
        if(each>0)for(const r of roles){const x=s.econ.give(lead,r,T.good,each);s.acc.flows.tribute+=x;R.quinhoes=(R.quinhoes||0)+x}
      }
    }
  }
  // Valor dos bens segundo as obrigações do agente (gancho `values` dos módulos).
  function values(s,a,V){
    const R=s.reg;if(!R||!V)return;
    // Tributo denominado: quem deve entregar o bem passa a valorizá-lo; isso cria a demanda (e depois a liquidez) que faz dele moeda.
    const T=R.tax?.[a.group];
    if(T){
      const need=max(a.reg?.taxNeed||0,T.due*(a.reg?.taxNeed===0?.25:0));
      const have=a.stock[T.good]+a.cave.stock[T.good];
      if(have<T.due*1.5)V[T.good]=max(V[T.good]||0,(V.f||.6)*(.9+.5*min(2,need/T.due+.5)));
    }
    // Base de reprodução (Gudeman): o que se guarda para o rito, a semente e a partilha costumeira vale mais, e resiste à troca.
    for(const k of s.econ.FOOD){const have=a.stock[k]+a.cave.stock[k];if(have>0&&have<=reserve(s,a,k))V[k]*=1.2}
    // Chayanov (Sahlins): quem já vive acima do padrão costumeiro do grupo valoriza menos produzir mais; muitos dependentes, mais.
    const std=R.std?.[a.group]??R.std?.all;
    if(std){
      const w=(s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock))/(1.5*max(1,a.household||1));
      const over=clamp((w/max(.3,std)-1.3)/1.5);
      let dep=0;for(const id of a.kids||[]){const k=s.all[id];if(k&&!k.dead&&k.age<8)dep++}
      const f=(1-.28*over)*(1+.07*min(4,dep));
      for(const k of s.econ.FOOD)V[k]*=f;
    }
    boundary(s,a,V);adornment(s,a,V);
    // Pressão política (big-man): quem deve a alguém ou segue um costume de mão única produz mais para pagar.
    let D=0;for(const [,x] of a.debtTo||[])D+=x;
    let C=0;for(const [,x] of a.reg?.custom||[])C+=max(0,x);
    const push=1+.1*min(2.5,D)+.05*min(2,C);
    if(push>1.001)for(const k of s.econ.FOOD)V[k]*=push;
  }
  // Padrão de vida costumeiro: média de fartura do grupo (todos, se sem grupo).
  function stdMinute(s){
    const R=s.reg,g={},all=[];
    for(const a of s.agents){
      if(!a.adult)continue;
      const w=(s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock))/(1.5*max(1,a.household||1));
      all.push(w);(g[a.group]||(g[a.group]=[])).push(w);
    }
    const mean=l=>l.reduce((p,q)=>p+q,0)/max(1,l.length);
    R.std={all:mean(all)};for(const k in g)if(g[k].length>=3)R.std[k]=mean(g[k]);
  }
  // Racionamento em crise (Berberes, Polanyi): onde há autoridade e muita gente passa fome, quem guarda demais cede parte aos que menos têm.
  function rationMinute(s){
    const R=s.reg,t=time(s);if(s.cfg.ration===0||t<10)return;
    for(const g of s.groups){
      if(g.members.length<5)continue;
      const lead=s.all[g.leader];if(!lead||lead.dead)continue;
      const auth=['partilha','juizo'].some(d=>['chefe','conselho'].includes(g.gov?.[d]?.mode));
      if(!auth)continue;
      const ms=g.members.map(id=>s.all[id]).filter(m=>m&&!m.dead&&m.adult);
      const fd=m=>s.econ.foodOf(m.stock)+s.econ.foodOf(m.cave.stock),sub=m=>1.5*max(1,m.household||1);
      const hungry=ms.filter(m=>fd(m)<sub(m)*.7);
      if(hungry.length<max(2,ms.length*.3)){g.ration=false;continue}
      if((g.rationAt||0)>t-3)continue;g.rationAt=t;
      if(!g.ration){g.ration=true;R.rations=(R.rations||0)+1;s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:lead.id,text:'Racionamento · '+g.name+': quem guarda muito cede parte aos famintos'})}
      const rich=ms.filter(m=>fd(m)>sub(m)*3&&Social.rel(m,lead.id)>.35);
      let pool=0,moved=[];
      for(const m of rich){
        const k=s.econ.FOOD.filter(z=>!s.econ.unit(z)).sort((p,q)=>(m.stock[q]+m.cave.stock[q])-(m.stock[p]+m.cave.stock[p]))[0];
        if(!k)continue;
        const give=.3*(fd(m)-sub(m)*3);
        if(give>.2){const x=s.econ.give(m,lead,k,give);if(x>0){moved.push([k,x]);pool+=x}}
      }
      if(pool<=.05)continue;
      hungry.sort((p,q)=>fd(p)/sub(p)-fd(q)/sub(q));
      const per=pool/hungry.length;
      for(const [k,x] of moved){for(const h of hungry){const y=x/hungry.length;s.econ.give(lead,h,k,y);s.acc.flows.gift+=0}}
      R.rationed=(R.rationed||0)+pool;
      // Preço administrado (S-P4): o armazém da chefia troca o bem de tributo por comida a uma razão fixa, igual para todos, nos dias de fome.
      const T=R.tax?.[g.id];
      if(T&&!s.econ.unit(T.good)){
        const V=s.econ.values(lead);T.p0??=clamp((V[T.good]||.6)/max(.1,V.f||.6),.3,3);
        for(const h of hungry){
          const q=min(h.stock[T.good]+h.cave.stock[T.good],T.due);if(q<.1)continue;
          const kf=s.econ.FOOD.filter(z=>!s.econ.unit(z)).sort((p,r)=>(lead.stock[r]+lead.cave.stock[r])-(lead.stock[p]+lead.cave.stock[p]))[0];
          if(!kf)continue;const food=min(q*T.p0,.6*(lead.stock[kf]+lead.cave.stock[kf]));if(food<.1)continue;
          const gave=s.econ.give(h,lead,T.good,food/T.p0);
          if(gave>0){s.econ.give(lead,h,kf,gave*T.p0);R.adminSales=(R.adminSales||0)+gave*T.p0}
        }
      }
    }
  }

  // Servidão por dívida e jubileu (Graeber: dívida, êxodo e a escolha da elite).
  function debtMinute(s,m){
    const R=s.reg,t=time(s);if(s.cfg.debtbond===0||t<12)return;
    const adults=s.agents.filter(a=>a.adult);
    let bonded=0,indebted=0;
    for(const a of adults){
      if(a.service?.debt)bonded++;
      let D=0;for(const [,x] of a.debtTo||[])D+=x;
      if(D>1.2)indebted++;
      const v=a.service;
      if(v?.debt){
        // Serviço da dívida: o que o patrão recebe abate o que se deve.
        const r=(v.returns||0)-(v.ret0||0);v.ret0=v.returns;v.debt-=r+.04;
        if(v.debt<=0){a.service=null;a.freeUntil=s.frame+3*FPM;s.events.push({tick:s.tick,frame:s.frame,type:'pact',agent:a.id,text:a.name+' quitou a dívida e saiu da servidão'});R.debtPaid=(R.debtPaid||0)+1}
        continue;
      }
      // Só se compromete a produção futura quando a dívida passa do que a pessoa produz em dez minutos (S-V2).
      // cfg.dbgDebt=1 conta em s.reg.debtGate onde cada adulto com dívida para (funil das travas; só leitura).
      const dg=s.cfg.dbgDebt?(R.debtGate??={}):null,gate=k=>{if(dg)dg[k]=(dg[k]||0)+1};
      if(D>=.3)gate('com dívida≥0,3');
      if(a.service||D<.96||(a.freeUntil||0)>s.frame||D<1.6*(.6+.4*min(2,creditLimit(s,a)/3))){if(D>=.96)gate((a.freeUntil||0)>s.frame?'recém-liberto':'dívida abaixo do limite de crédito');continue}
      gate('passou valor da dívida');
      // O maior credor, mais forte e do mesmo grupo, aceita servidão em vez de dinheiro que o devedor não tem.
      let cb=null,cv=0;for(const [id,x] of a.debtTo)if(x>cv){const c=s.all[id];if(c&&!c.dead&&c.adult&&!c.service&&c.group===a.group&&a.group>=0){cb=c;cv=x}}
      const food=s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
      if(!cb){gate('sem credor do mesmo grupo');continue}
      if(food>2.5){gate('devedor com comida>2,5');continue}
      if(cb.strength<a.strength*.9){gate('credor mais fraco');continue}
      if((cb.clients||0)>=3){gate('credor com 3 clientes');continue}
      gate('chegou à comparação');
      // O credor compara o valor de deixar a dívida em aberto com o de vincular o devedor; nenhuma moeda decide isto.
      const L=labor(s,cb,a),vf=s.econ.values(cb).f||.3;
      const openEV=cv*vf*max(.1,1-L.escape*4);
      const bondEV=min(cv*vf*1.2,max(0,L.coerce)*8)-.08*max(0,cb.ties?.get(a.id)||0);
      if(dg){const k=bondEV>openEV?'servidão aceita':'dívida em aberto vence';dg[k]=(dg[k]||0)+1;dg.bondEVsum=(dg.bondEVsum||0)+bondEV;dg.openEVsum=(dg.openEVsum||0)+openEV;dg.n=(dg.n||0)+1}
      if(bondEV>openEV){
        a.service={patron:cb.id,kind:'servidão',share:.3,wage:0,start:s.frame,paid:0,sent:0,cost:0,returns:0,arrears:0,rounds:0,debt:cv,ret0:0};
        cb.clients=(cb.clients||0)+1;a.debtTo.delete(cb.id);R.debtBonds=(R.debtBonds||0)+1;
        s.events.push({tick:s.tick,frame:s.frame,type:'pact',agent:a.id,text:a.name+' passou a servir '+cb.name+' para pagar uma dívida de '+cv.toFixed(1).replace('.',',')});
      }
    }
    R.bonded=bonded;R.indebtedRate=adults.length?indebted/adults.length:0;
    // Jubileu: quando a dependência por dívida ameaça o grupo (guerra com poucos soldados ou fugas em série), os credores perdoam.
    const wars=(s.pol.wars||[]).filter(w=>!w.over).length;
    const flight=(R.flights||0);
    if((bonded>=3||indebted>=max(4,adults.length*.2))&&(wars||flight>=2)&&t-(R.lastJubilee||-99)>25&&jubileeWorth(s,adults,bonded,indebted,wars,flight)){
      let freed=0,cancelled=0;
      for(const a of adults){
        if(a.service?.debt){a.service=null;a.freeUntil=s.frame+3*FPM;freed++}
        if(a.debtTo?.size){for(const x of a.debtTo.values())cancelled+=x;a.debtTo.clear()}
      }
      R.jubilees=(R.jubilees||0)+1;R.lastJubilee=t;R.flights=0;
      s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Jubileu · dívidas perdoadas ('+cancelled.toFixed(1).replace('.',',')+') e '+freed+' servos por dívida libertados'});
    }
  }
  // Perdoar compensa quando o risco de guerra, êxodo e revolta supera a perda dos créditos (já difíceis de cobrar).
  function jubileeWorth(s,adults,bonded,indebted,wars,flight){
    let totalDebt=0;for(const x of adults){for(const [,v] of x.debtTo||[])totalDebt+=v;totalDebt+=x.service?.debt||0}
    const n=max(1,adults.length),bondFrac=bonded/n;
    const riskCost=(wars?bondFrac*1.6:0)+flight*.45+max(0,indebted/n-.2)*1.2;
    return riskCost>totalDebt*.08;
  }
  // Fuga de servos conta para o risco de êxodo que pesa nos credores.
  function noteFlight(s){const R=s.reg;if(R)R.flights=(R.flights||0)+1}

  // ---------- Aprendizado e jogos (Bowles e Gintis, Granovetter, Squazzoni et al.) ----------
  // Conformidade condicional (Levi): cumpre-se mais quando se crê que os outros cumprem.
  const conditional=(s,a)=>.65+.7*of(s,a).bel.comply;
  // Punidor custoso: quem vê uma violação e tem a disposição de punir paga um custo para envergonhar o infrator diante de todos.
  function shame(s,off,obj){
    const R=s.reg;if(!R||s.cfg.shame===0)return;
    for(const x of s.agents){
      if(x===off||x.dead||!x.adult||dist(x,obj)>200)continue;
      const r=of(s,x),p=Comportamento.on(s)? .5*r.punisher+.5*(Comportamento.prefs(x).strongReciprocity??r.punisher):r.punisher;if(p<.5||x.energy<30)continue;
      x.energy-=1.2;R.shameCost=(R.shameCost||0)+1.2;
      // A reprovação pública vale mais do que o simples testemunho: quem está por perto fica sabendo, e o infrator perde prestígio.
      for(const y of s.agents)if(y!==off&&y!==x&&!y.dead&&dist(y,x)<160)Social.observe(s,y,off.id,false,.5*p);
      Social.grudge(x,off.id,.3*p);R.shames=(R.shames||0)+1;
      break;
    }
  }
  // A prática já ocorreu. Parte dos agentes exige adesão prévia antes de registrá-la como costume.
  function adopts(s,a,key){
    if(s.cfg.thresholds===0)return true;
    const c=s.conventions[key],n=c?Object.keys(c.votes).length:0,N=max(1,s.agents.length);
    const r=of(s,a);
    if(c?.votes[a.id])return true;
    if(hash(a.id*17+s.tick)<.75+(s.cfg.imprint??1)*(.4*((a.strategy?.copy??.5)-.5)+.45*ruleAffinity(a,key.split(':')[0])))return true;
    return n/N>=r.th*.3;
  }
  // Imitação de estratégias de sucesso: a cada poucos minutos, quem está pior que um vizinho próximo copia parte dos seus traços.
  function imitMinute(s){
    if(s.tick%3||s.cfg.imitation===0)return;
    const R=s.reg;
    // Perfis (Bowles): não são atribuídos, saem dos traços de cada um. Reciprocador forte pune à própria custa; oportunista trapaceia mais do que coopera; o resto coopera sob condição.
    if(s.tick%30===0){const pc={recip:0,opp:0,cond:0};for(const a of s.agents){if(!a.adult)continue;const r=of(s,a);if(r.punisher>.6)pc.recip++;else if((a.strategy?.fraud??.5)>(a.strategy?.coop??.5)+.1)pc.opp++;else pc.cond++}R.profiles=pc}
    const wel=a=>s.econ.foodOf(a.stock)/max(1,1.5*(a.household||1))+s.econ.foodOf(a.cave.stock)/max(1,1.5*(a.household||1))+a.energy/60+.15*min(3,a.ties.size);
    for(const a of s.agents){
      if(!a.adult)continue;
      const r=of(s,a);if(hash(a.id*29+s.tick)>r.imit*(s.cfg.learning??1)*.5*(1+(s.cfg.imprint??1)*((a.strategy?.copy??.5)-.5)*1.6))continue;
      let best=null,bv=wel(a)+.25;
      // Viés de prestígio (Bowles 2004, SPEC #223.3): quem tem mais laços entre os vizinhos também é copiado, além de quem está melhor. cfg.prestige=0 desliga.
      const pw=.2*(s.cfg.prestige??1);
      for(const x of s.agents){if(x===a||!x.adult||dist(x,a)>260)continue;const w=wel(x)+.3*min(1,(a.ties.get(x.id)||0))+pw*min(1,x.ties.size/6);if(w>bv){bv=w;best=x}}
      if(!best)continue;
      const m=of(s,best),rate=.25;
      Comportamento.imitate(s,a,best);
      // A estratégia de cooperar e de trapacear também é copiada, mais devagar que as normas.
      if((s.cfg.prestige??1)>0&&best.strategy&&a.strategy)for(const k of ['coop','fraud'])a.strategy[k]=clamp(a.strategy[k]+.08*(best.strategy[k]-a.strategy[k]));
      for(const k of ['punisher','disc','th']){const old=r[k];r[k]=clamp(r[k]+rate*(m[k]-r[k])+(hash(a.id*31+s.tick+k.length)-.5)*.06,k==='th'?.05:0,k==='th'?.9:1);R.imitDelta=(R.imitDelta||0)+abs(r[k]-old)}
      // Copia também normas internalizadas mais fortes.
      for(const k in m.intern)r.intern[k]=max(r.intern[k]||0,.5*m.intern[k]);
      R.imitations=(R.imitations||0)+1;
    }
  }
  // Escolha de parceiro (Squazzoni et al.): reputação, complementaridade de talentos e posição de ponte entre grupos.
  function partner(s,a,b){
    const rep=Social.rel(a,b.id)-.5;
    let diff=0,tot=0;for(const k of ['f','w','s','g','m']){const x=a.rate[k]||0,y=b.rate[k]||0;diff+=abs(x-y);tot+=x+y}
    const comp=tot>.05?diff/tot:0;
    let out=0;for(const [j,w] of b.ties){if(w>.3){const o=s.all[j];if(o&&!o.dead&&o.group!==b.group)out++}}
    return clamp(.45*rep+.25*comp+.15*min(1,out/3)-.08,-.35,.35);
  }
  // Exército de reserva ao redor de um empregador: gente adulta sem vínculo e com pouca comida.
  function reserveArmy(s,b){
    let n=0;for(const x of s.agents){if(x===b||!x.adult||x.service||dist(x,b)>500)continue;if(s.econ.foodOf(x.stock)+s.econ.foodOf(x.cave.stock)<1.5*max(1,x.household||1))n++}
    return clamp(n/6);
  }
  // Organizar uma coalizão custa esforço e exige quem tenha fôlego: grupos maiores custam mais (problema do carona).
  function coalition(s,a,A,B){
    const size=(A?A.members.length:1)+(B?B.members.length:1);
    const cost=.9*sqrt(size)*(s.cfg.tcost??1);
    if(cost>0&&a.energy<25+cost)return false;
    a.energy-=cost;const R=s.reg;if(R)R.coalitionCost=(R.coalitionCost||0)+cost;
    return true;
  }
  // Mercado como lugar neutro (Polity): paz de mercado onde há trocas regulares entre vários pares, mesmo sem norma escrita.
  function neutral(s,pos){
    const P=s.pol;if(!P?.markets?.length)return 0;
    for(const m of P.markets)if(dist(m,pos)<170)return clamp(m.v/4,.2,1);
    return 0;
  }

  // Generosidade em crise (Sahlins/Tikopia): a partilha sobe com a escassez moderada e desaba quando ela se generaliza.
  function generosity(s){
    const c=s.reg?.crisis||0;
    return c<.25?1+1.6*c:max(.35,1.4-2.4*(c-.25));
  }
  function crisisMinute(s){
    const R=s.reg;let n=0,N=0;
    for(const a of s.agents){if(!a.adult)continue;N++;if(s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock)<1.2)n++}
    R.crisis=(R.crisis||0)+.3*((N?n/N:0)-(R.crisis||0));
    const b=floor(R.crisis*10),H=R.curve||(R.curve={});const row=H[b]||(H[b]={n:0,gift:0});
    const g=s.acc.flows.gift;row.gift+=max(0,g-(R.lastGift||0));row.n++;R.lastGift=g;
  }

  // ---------- Preço de pessoas, multa em unidade de conta, rivalidade de dádiva (Graeber, Sahlins) ----------
  // Compensação pela morte (S-D6): vale mais quanto maior o status, mais produtiva a pessoa e mais parentes ela tem; é fixada numa unidade (alimento).
  function peoplePrice(s,victim,killer){
    let kin=0;for(const b of s.agents)if(b!==victim&&!b.dead&&Life.kin(victim,b))kin++;
    const prod=victim.adult?1:.55;
    const due=(2.5+1.5*(victim.status||0))*(.7+.5*prod)*(1+.1*min(4,kin));
    const R=s.reg;if(R){R.pricedLives=(R.pricedLives||0)+1;R.priceSum=(R.priceSum||0)+due}
    return due;
  }
  // Quando o grupo tem um bem de tributo, as multas são contadas nele (S-D3): a unidade de conta passa a servir para o direito, não só para o imposto.
  function fineUnit(s,off,mon,fine){
    const R=s.reg,T=R?.tax?.[off.group];if(!T||s.cfg.tax===0||off.group<0)return 0;
    const selected=typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s)?UnidadeConta.unitOf(s,'group',off.group):null;
    const k=selected?.good||T.good,V=s.econ.values(off),r=selected?1/ContasRacao.price(s,k):(V.f||.6)/max(.1,V[k]||.6);
    let q=.6*fine*r;const have=off.stock[k]+off.cave.stock[k];q=min(q,have);if(s.econ.unit(k))q=floor(q+1e-9);
    if(q<=1e-9)return 0;
    const x=s.econ.give(off,mon,k,q);R.finesInUnit=(R.finesInUnit||0)+x;
    if(x>0&&typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s)){UnidadeConta.flow(s,'group',off.group,k,x);off.ultimaMulta=UnidadeConta.quote(s,'group',off.group,fine,k);UnidadeConta.agreed(s,off.ultimaMulta,off,mon)}
    return x/r;
  }
  // Dádiva competitiva (S-D7, potlatch): oferecer banquete rende mais quando há rival de status parecido que também oferece.
  function rivalry(s,a){
    let r=0;
    for(const f of s.pol.feasts){const h=s.all[f.host];if(!h||h.dead||h===a||f.done)continue;
      if(abs((h.status||0)-(a.status||0))<.3&&dist(h,a)<700)r=max(r,min(1.5,(f.guests?.size||0)/4+.3))}
    return .22*r*(1-.5*(a.status||0));
  }
  // Aglomeração e migração seletiva (Myrdal, S-M1/M2): retornos crescentes até um limite e congestionamento depois; jovens produtivos saem primeiro.
  function agglom(s,people,trade){
    return .1*clamp((people-8)/20)-.12*clamp((people-40)/40)+.03*clamp(trade/6);
  }
  function migrantBias(s,a){
    let sk=0;for(const k in a.rate)sk=max(sk,a.rate[k]||0);
    return (a.age<35?.22:-.18)+.15*clamp(sk)-.12*clamp((a.reg?.th??.3));
  }

  // ---------- Fissão, big-man, tutelados, reinvestimento, captura (S-A4/A5, S-W2, S-V3, S-H2, S-P4) ----------
  function lateMinute(s,m){
    const R=s.reg,t=time(s);if(t<8)return;
    const every=n=>s.tick%n===0;
    // Big-man (Sahlins, S-A4): quem tem vários devedores e doa mais do que recebe passa a ocupar a posição, que atrai órfãos (riqueza em pessoas, S-V3).
    if(every(5)){
      const owed=new Map();
      for(const a of s.agents)for(const [id,x] of a.debtTo||[])if(x>.2)owed.set(id,(owed.get(id)||0)+1);
      R.bigmen=[];
      for(const [id,n] of owed){const b=s.all[id];if(!b||b.dead||!b.adult||n<2)continue;
        if(!b.reg?.bigman)s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:b.id,text:b.name+' virou um big-man: '+n+' pessoas lhe devem retribuição'});
        of(s,b).bigman=true;R.bigmen.push({id,n,wards:0});}
      const set=new Set(R.bigmen.map(x=>x.id));
      for(const a of s.agents)if(a.reg?.bigman&&!set.has(a.id))a.reg.bigman=false;
      // A tutela dura até a maioridade ou morte do tutor, mesmo se ele perder prestígio.
      for(const k of s.agents)if(k.reg?.ward!=null){
        const b=s.all[k.reg.ward];
        if(k.adult||!b||b.dead||b.cave!==k.cave)k.reg.ward=null;
        else{const e=R.bigmen.find(x=>x.id===b.id);if(e)e.wards++}
      }
      if(R.bigmen.length){
        const has=new Set();for(const a of s.agents)for(const id of a.kids||[])if(!s.all[a.id]?.dead)has.add(id);
        for(const k of s.agents){
          if(k.adult||k.age>13||has.has(k.id)||k.reg?.ward!=null)continue;
          let best=null,bd=1e9;for(const e of R.bigmen){const b=s.all[e.id];const d=dist(b,k);if(d<bd&&d<500){bd=d;best=e}}
          if(!best)continue;const b=s.all[best.id];
          const old=k.cave;
          k.cave=b.cave;of(s,k).ward=b.id;best.wards++;R.wards=(R.wards||0)+1;Social.tie(k,b,1);
          if(old!==k.cave&&old.owner===k){
            const heir=s.agents.filter(x=>x.cave===old).sort((x,y)=>Number(y.adult)-Number(x.adult)||y.age-x.age)[0];
            if(heir)old.owner=heir;else old.abandoned=true;
          }
        }
      }
    }
    // Fissão (S-A5): grupo grande com pouca coesão em torno da chefia perde uma facção de laços próprios; a autoridade centralizada encarece sair.
    if(every(4)){
      for(const g of s.groups){
        if(g.members.length<12)continue;
        const lead=s.all[g.leader];if(!lead||lead.dead)continue;
        const ms=g.members.map(id=>s.all[id]).filter(x=>x&&!x.dead&&x.adult&&x!==lead);
        const weak=ms.filter(x=>(x.ties.get(lead.id)||0)<.12);
        if(weak.length<4||weak.length<ms.length*.3)continue;
        let dense=0,pairs=0;for(let i=0;i<weak.length;i++)for(let j=i+1;j<weak.length;j++){pairs++;if((weak[i].ties.get(weak[j].id)||0)>.3)dense++}
        if(!pairs||dense/pairs<.3)continue;
        const central=(R.tax?.[g.id]?.1:0)+(['chefe','conselho'].includes(g.gov?.guerra?.mode)?.12:0);
        if(s.rng()>.25*(1-central*3))continue;
        const gone=weak.slice(0,max(3,floor(weak.length*.8)));
        // Sair de verdade: além de largar a adoção, quem vai embora fica 10 min fora do rótulo do grupo (social.js:groups), senão os laços antigos o puxam de volta no mesmo minuto. cfg.exodus=0 volta ao antigo.
        for(const x of gone){x.adopt.delete(g.id);if((s.cfg.exodus??1)>0)of(s,x).exodus={gid:g.id,until:time(s)+10*(s.cfg.exodus??1)}}
        R.fissions=(R.fissions||0)+1;
        s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:lead.id,text:'Fissão · '+gone.length+' pessoas deixam '+g.name+' por falta de laço com '+lead.name});
      }
    }
    // Reinvestimento (S-W2): o patrão com ferramenta sobrando entrega uma ao dependente que não tem; a produtividade dele sobe e a renda também.
    if(every(3)){
      for(const a of s.agents){
        const v=a.service;if(!Estratos.reinvestDependent(v))continue;
        const b=s.all[v.patron];if(!b||b.dead)continue;
        for(const k of s.econ.TOOLS){
          if(!Estratos.needsTool(a,k))continue;
          const have=b.stock[k]+b.cave.stock[k];
          // O patrão guarda 1 para si e entrega o que passa disso (estratos.js quer 1,2+dependentes sem ferramenta); antes exigia 2,75, que o alvo dele nunca alcançava com 1 dependente. cfg.reinvestMin=2.75 volta ao antigo.
          const threshold=s.cfg.reinvestSync===0?(s.cfg.reinvestMin??1.95):Estratos.reinvestThreshold(s);
          if(have>=threshold){const x=s.econ.give(b,a,k,1);if(x>0){R.reinvest=(R.reinvest||0)+x;break}}
        }
      }
    }
    // Captura dos guardas (S-H2): quem guarda e tem a força nas mãos extrai privilégio; o salário sobe com o tempo de serviço enquanto o patrão não se vê sem ela.
    for(const a of s.agents){
      const v=a.service;if(!v||v.kind!=='guarda paga'||!v.guards)continue;
      const b=s.all[v.patron];if(!b||b.dead)continue;
      const cap=.004*clamp(a.strength/max(.5,b.strength));
      if(v.wage<.9&&every(2)){v.wage*=1+cap*8;R.captured=(R.captured||0)+cap*8}
    }
    // Congruência e fragilidade (S-O6/O9): regime que quase só é descumprido perde legitimidade e acaba reformado ou abandonado.
    if(every(2)){
      for(const e of R.commons?.values()||[]){
        if(!e.regime)continue;const n=e.okN+e.badN;
        if(n>8&&e.okN/n<.5)e.opinion=max(.05,e.opinion-.03);
      }
    }
    // Organização (S-N9): grupo com fundo construído e mais de oito pessoas cobra uma quota de comida dos mais ricos para manter o fundo.
    if(every(10)){
      for(const g of s.groups){
        if(g.members.length<8)continue;
        const f=s.world.funds.find(f=>f.built&&f.group===g.id);if(!f)continue;
        for(const id of g.members){
          const m=s.all[id];if(!m||m.dead||!m.adult)continue;
          const k=s.econ.FOOD.filter(z=>!s.econ.unit(z)).sort((p,q)=>m.stock[q]-m.stock[p])[0];if(!k)continue;
          const have=s.econ.foodOf(m.stock),sub=1.5*max(1,m.household||1);
          const due=min(m.stock[k],.04*max(0,have-2*sub));
          if(due>.05){m.stock[k]-=due;f.stock[k]+=due;R.dues=(R.dues||0)+due}
          // Cota de pertencimento (SPEC #225 §19.5, Gudeman/Ostrom): quem paga e não recebe nada do fundo acumula queixa. cfg.quotaFission=0 desliga.
          m.qd=(m.qd||0)*.97+due;
          let drawn=0;for(const v of Object.values(m.ledger?.[f.id]?.drawn||{}))drawn+=v;
          if(m.qd>.12&&drawn<.1)m.grievance=(m.grievance||0)+1;else m.grievance=max(0,(m.grievance||0)-.5);
        }
        // Cota abusiva sem proteção: com 3 ou mais descontentes (≈60 min), saem juntos do grupo, levando o que já têm em casa e nas mãos.
        if((s.cfg.quotaFission??1)>0){
          const out=g.members.map(id=>s.all[id]).filter(m=>m&&!m.dead&&m.adult&&(m.grievance||0)>=6);
          if(out.length>=3){
            for(const x of out){x.adopt.delete(g.id);of(s,x).exodus={gid:g.id,until:time(s)+10};x.grievance=0;x.qd=0}
            R.quotaFission=(R.quotaFission||0)+1;R.quotaLeft=(R.quotaLeft||0)+out.length;
            s.emit('rule',out[0].id,out.length+' pessoas deixaram '+g.name+' por pagar cota ao fundo sem receber nada.',0);
          }
        }
      }
    }
    // Compra de proteção pelo custo relativo (S-H1): quando guardar custa menos do que a perda esperada, mais gente contrata guarda.
    if(every(5)){
      let exposure=0,n=0;for(const a of s.agents){if(!a.adult)continue;n++;exposure+=(a.threat||0)+(a.danger||0)+(a.victimized||0)*.2}
      R.exposure=n?exposure/n:0;R.guardPrice=.35;
    }
  }
  // Fronteira entre casa e mercado (S-T3): quando o mercado paga bem um bem e está perto, produzir para a casa vale menos; longe do mercado, vale mais.
  function boundary(s,a,V){
    const P=s.pol;if(!P?.markets?.length||!s.prices)return;
    let md=1e9;for(const m of P.markets)md=min(md,dist(a,m));
    const near=clamp(1-md/900);
    for(const k in s.prices){
      const l=s.prices[k];if(!l||l.length<3||V[k]==null||s.econ.FOOD.includes(k))continue;
      let p=0;for(const x of l.slice(-10))p+=x.p;p/=min(10,l.length);
      const ratio=p/max(.05,V[k]/max(.2,V.f||.6));
      V[k]*=1+.18*near*clamp(ratio-1,-.5,.8);
    }
  }
  // Adornos cerimoniais (S-V1): metais nobres e tinturas valem como prestígio, mais para quem tem status ou busca ganhá-lo.
  function adornment(s,a,V){
    for(const k of ['au','ag','tu','tj']){
      if(V[k]==null||!s.econ.GOODS[k])continue;
      V[k]=max(V[k],(V.f||.6)*(.12+.2*(a.status||0)+.1*(a.cul?.[2]||0)));
    }
  }
  // Limite de crédito pela produção futura (S-V2): quanto se pode dever sem comprometer o que a pessoa produz em dez minutos.
  function creditLimit(s,a){
    const V=s.econ.values(a);let p=0;for(const k in a.rate)p+=(a.rate[k]||0)*(V[k]||0);
    return clamp(10*p*.35,.4,12);
  }
  // Medir bens: o que apodrece ou é líquido custa mais para medir e vigiar do que bem durável e contável (S-N8).
  function measureOf(s,a,b){
    let r=0,n=0;
    for(const x of [a,b])for(const k of s.econ.KEYS){const G=s.econ.GOODS[k];if(!G||!(x.stock[k]>.5))continue;r+=(G.rot||0)+(s.econ.unit(k)?-.03:.05);n++}
    return n?clamp(r/n,-.05,.4):0;
  }

  // ---------- Composição: ofício e várias condições juntas (pactos e normas) ----------
  // Cada cláusula composta tem um verbo, uma ação do dia a dia e uma condição que combina fatos (E/OU, até aninhado),
  // inclusive o ofício de quem se obriga. O que decide ser proposto é o mesmo cálculo de qualquer pacto: os dois lados têm de ganhar.
  const ACT_OF={f:'gather',w:'gather',s:'mine',g:'harvest',m:'hunt',p:'extract',k:'craft',guard:'guard'};
  const SEASONS=['primavera','verão','outono','inverno'];
  const CRAFT=k=>({f:'oficio',arg:k,cmp:'==',v:1});
  const POOL={
    need:[{f:'famintos',cmp:'>=',v:1},{f:'vizinhoPobre',cmp:'<',v:1.5},{f:'fundo',cmp:'<',v:4}],
    means:[{f:'comida',cmp:'>=',v:3},{f:'comida',cmp:'>=',v:6},{f:'energia',cmp:'>=',v:55}],
    time:[...SEASONS.map(x=>({f:'estacao',cmp:'==',v:x})),{f:'noite',cmp:'==',v:1},{f:'noite',cmp:'==',v:0}],
    danger:[{f:'guerra',cmp:'==',v:1},{f:'ataque',cmp:'==',v:1},{f:'incendio',cmp:'==',v:1},{f:'foraGrupo',cmp:'==',v:1}],
    state:[{f:'filhos',cmp:'>=',v:2},{f:'status',cmp:'>=',v:50},{f:'grupo',cmp:'>=',v:8},{f:'temFundo',cmp:'==',v:1}]
  };
  const pickOf=(s,l)=>l[floor(s.rng()*l.length)];
  const hash36=str=>{let h=5381;for(let i=0;i<str.length;i++)h=(h*33^str.charCodeAt(i))>>>0;return h.toString(36)};
  function clauseOf(s,verb,act,items,join='all',extra={}){
    const cond={join,items:items.map(x=>({...x}))};
    const sig=hash36(verb+act+join+JSON.stringify(cond.items));
    const c={verb,act,tgt:{type:'any'},cond,frac:0,res:'all',window:6,sig,...extra};
    const R=s.reg;(s.composedDefs||(s.composedDefs={}));
    if(!s.composedDefs[sig]){
      const nm=Conduct.ACTS[act]||act;
      s.composedDefs[sig]={clause:{verb,act,tgt:{type:'any'},cond,window:6},label:(verb==='do'?'Deve ':'Não deve ')+nm+' quando '+Cond.text(cond)};
      if(R)R.composedMade=(R.composedMade||0)+1;
    }
    return c;
  }
  // Desenhos compostos para um encontro: vários temas, cada um com condições e ofícios diferentes.
  function compose(s,a,b,C){
    const R=s.reg;if(!R||s.cfg.langAdicoGate!==0&&typeof Lang!=='undefined'&&Lang.effective(s,a,b)<4)return [];
    const ca=Cond.craftOf(s,a),cb=Cond.craftOf(s,b),out=[];
    const mk=(theme,ta,tb)=>out.push({kind:theme,composed:true,make:()=>({ta:ta.map(c=>({...c,cond:{...c.cond,items:c.cond.items.map(x=>({...x}))},tgt:{...c.tgt}})),tb:tb.map(c=>({...c,cond:{...c.cond,items:c.cond.items.map(x=>({...x}))},tgt:{...c.tgt}}))})});
    // 1. Ofícios complementares: cada um se obriga a produzir o seu bem quando alguém passa necessidade e ele está bem.
    if(ca&&cb&&ca!==cb&&ACT_OF[ca]&&ACT_OF[cb]){
      const need=pickOf(s,POOL.need),means=pickOf(s,POOL.means);
      mk('ofícios complementares',[clauseOf(s,'do',ACT_OF[ca],[CRAFT(ca),need,means])],[clauseOf(s,'do',ACT_OF[cb],[CRAFT(cb),need,means])]);
    }
    // 2. Trégua de safra: cada ofício se abstém da própria atividade numa estação ou condição de risco.
    for(const [x,cx] of [[a,ca],[b,cb]]){
      if(!cx||!ACT_OF[cx]||cx==='guard')continue;
      const t=pickOf(s,POOL.time),st=s.rng()<.5?pickOf(s,POOL.state):null;
      const mine=clauseOf(s,'not',ACT_OF[cx],[CRAFT(cx),t,...(st?[st]:[])]);
      const other=x===a?cb:ca;
      const theirs=other&&ACT_OF[other]&&other!=='guard'&&s.rng()<.6?clauseOf(s,'not',ACT_OF[other],[CRAFT(other),t]):clauseOf(s,'not',ACT_OF[cx],[CRAFT(cx),t,...(st?[st]:[])]);
      mk('trégua de ofício',x===a?[mine]:[theirs],x===a?[theirs]:[mine]);
      break;
    }
    // 3. Mutirão condicional: quem tem folga e vê perigo ou necessidade trabalha para o coletivo.
    {
      const act=pickOf(s,['build','pave','plantTree','extinguish','fence','guard']);
      const items=[pickOf(s,POOL.means),{join:'any',items:[pickOf(s,POOL.danger),pickOf(s,POOL.need)]}];
      mk('mutirão condicional',[clauseOf(s,'do',act,items)],[clauseOf(s,'do',act,items)]);
    }
    // 4. Vigília: guardas ou combatentes vigiam quando é noite e há ameaça.
    if([ca,cb].some(x=>x==='guard'||x==='fighter')){
      const items=[{f:'noite',cmp:'==',v:1},{join:'any',items:[{f:'guerra',cmp:'==',v:1},{f:'ataque',cmp:'==',v:1}]}];
      const g=x=>x==='guard'||x==='fighter'?[clauseOf(s,'do','guard',[CRAFT(x),...items])]:[clauseOf(s,'do','gather',[{f:'comida',cmp:'>=',v:6},{f:'noite',cmp:'==',v:0}])];
      mk('vigília por ofício',g(ca),g(cb));
    }
    // 4b. Rede de ofícios (pacto-quadro): quem tem um ofício se obriga a buscar pactos de ofícios complementares com outros ofícios.
    if(ca&&cb&&ca!==cb)mk('rede de ofícios',[clauseOf(s,'do','formPact',[CRAFT(ca)],'all',{tgt:{type:'pactkind',kind:'ofícios complementares'}})],[clauseOf(s,'do','formPact',[CRAFT(cb)],'all',{tgt:{type:'pactkind',kind:'ofícios complementares'}})]);
    // 5. Banquete e retribuição: quem tem fartura e prestígio oferece; o outro comparece e retribui.
    if(s.rng()<.5)mk('banquete combinado',[clauseOf(s,'do','feast',[{f:'comida',cmp:'>=',v:8},pickOf(s,POOL.state)])],[clauseOf(s,'do','attend',[pickOf(s,POOL.time)])]);
    // 6. Cuidado condicional: tratar quem adoece ou cozinhar para quem tem filhos, conforme o ofício.
    if(s.rng()<.4)mk('cuidado combinado',[clauseOf(s,'do',pickOf(s,['treat','cook','repair']),[pickOf(s,POOL.means),pickOf(s,POOL.state)])],[clauseOf(s,'do',ACT_OF[cb]||'gather',[pickOf(s,POOL.means),pickOf(s,POOL.time)])]);
    return out.slice(0,4);
  }
  // ---------- Marca das condições iniciais (perfis de conduta e regras de partida) ----------
  // Os seis traços de estratégia (coop, fraud, loyal, copy, trade, claim) e as regras iniciais passam a pesar de verdade:
  // o perfil muda quais pactos cada pessoa aceita, quanto cumpre, o que imita e que costumes difunde. `cfg.imprint` (padrão 1) dosa; 0 desliga.
  const IMP=s=>s.cfg.imprint??1;
  const AFF={
    aid:{coop:1},share:{coop:1},care:{coop:.8},'cuidado combinado':{coop:1},'socorro e informação':{coop:.8,loyal:.3},'mutirão condicional':{coop:.8,loyal:.4},
    'banquete combinado':{coop:.6},cofound:{coop:.8,loyal:.4},fund:{coop:.8},fundpeace:{coop:.5,loyal:.5},replant:{coop:.5,loyal:.5},'paz e socorro':{coop:.7,loyal:.5},'partilha e paz':{coop:.7,loyal:.4},
    nosteal:{fraud:-1,loyal:.6},peace:{fraud:-.8,loyal:.6},'trégua de ofício':{fraud:-.6,loyal:.7},nofire:{loyal:.6},fishtruce:{loyal:.6,coop:.3},truce:{loyal:.6,fraud:-.5},
    defense:{loyal:.8,coop:.4},union:{loyal:1},pledge:{loyal:1},custody:{loyal:.8},mandate:{loyal:.6},alliance:{loyal:.7,coop:.3},
    boycott:{fraud:.7,claim:.5,coop:-.6},outgroup:{fraud:.8,claim:.6,coop:-.8},expedition:{fraud:.8,claim:.6,coop:-.8},hit:{fraud:1,coop:-.8},revenge:{fraud:.6,claim:.4,loyal:-.3},
    guardian:{claim:.6,fraud:.4},sanctionRaid:{claim:.6},execution:{loyal:.5,claim:.3},exclude:{claim:.7,coop:-.5},territory:{claim:1},vassal:{claim:.4,fraud:.3},tribute:{claim:.4,fraud:.3},
    exchange:{trade:1},lend:{trade:.8,loyal:.3},'ofícios complementares':{trade:.8},'rede de ofícios':{trade:.7,copy:.4},access:{claim:.6,loyal:.4},reserve:{claim:.5,trade:.4},
    // Espelhos dos pactos que proíbem.
    mutualraid:{fraud:.8,coop:-.6,loyal:-.4},duel:{fraud:.5,coop:-.5,loyal:.2},fundloot:{fraud:1,coop:-.8},fishrush:{claim:-.3,coop:-.4,fraud:.4},burnpact:{fraud:.5,claim:.3,coop:-.3},
    commonuse:{coop:.7,claim:-.6},commonland:{coop:.6,claim:-.5},guseswap:{coop:.5,claim:-.5},gopen:{coop:.5,claim:-.5},flagswap:{fraud:.6,claim:.4,loyal:-.4},warpact:{fraud:.7,claim:.5,coop:-.7},
    inform:{copy:.6,coop:.3},recognize:{copy:.5},gathering:{copy:.6,coop:.3},'vigília por ofício':{loyal:.6,coop:.3}
  };
  // Quais costumes cada perfil tende a apoiar (vota e repete) ou a evitar.
  const RAFF={aid:{coop:1},care:{coop:1},deposit:{coop:.8,loyal:.4},give:{coop:.8},share:{coop:.6},report:{loyal:.6,fraud:-.8},ritual:{loyal:.7,copy:.5},peace:{loyal:.6,fraud:-.8},
    nosteal:{fraud:-1,loyal:.5},noassault:{fraud:-1,loyal:.4},nofire:{loyal:.5},honor:{loyal:1,fraud:-.6},fine:{loyal:.6,fraud:-1},execute:{loyal:.4},
    boycott:{fraud:.6,claim:.6,coop:-.5},outgroup:{fraud:.8,claim:.6,coop:-.8},raidOutsiders:{fraud:.8,claim:.5,coop:-.7},property:{claim:1},gclaim:{claim:1},exclusive:{loyal:.7},
    market:{trade:1},repay:{loyal:.8,trade:.4},quota:{claim:.4,loyal:.4},composed:{trade:.3,loyal:.3},replant:{coop:.6,loyal:.4},
    // Normas que nascem de reações a eventos (polity, claims, conduct): cada perfil as reconhece ou as evita.
    grespect:{loyal:.8,claim:.4,fraud:-.4},respect:{loyal:.6,claim:.6,fraud:-.5},nofundraid:{coop:.8,loyal:.5,fraud:-.8},build:{coop:.9,loyal:.3},endogamy:{loyal:.6,copy:.5,trade:-.5},
    noclaimself:{claim:-.8,coop:.5},gclaim:{claim:1,loyal:.4},nogclaim:{claim:-.6,loyal:.4},flagrite:{loyal:.6,copy:.6},noflagpull:{loyal:.6,fraud:-.7},gdefend:{loyal:.6,claim:.5},
    wergeld:{loyal:.7,coop:.5,fraud:-.4},feast:{coop:.7,copy:.5},secret:{fraud:.7,claim:.4,loyal:-.3},trade:{trade:1},avenge:{loyal:.5,fraud:.4,coop:-.4},defend:{loyal:.7,coop:.3},
    // Espelhos das proibições (Conduct.MIRROR): quem tende ao contrário da proibição tende a apoiar o dever contrário.
    assaultKin:{fraud:.8,coop:-.7,loyal:-.4},raidKin:{fraud:1,coop:-.8,loyal:-.6},fundraid:{fraud:1,coop:-.9,loyal:-.5},fishlow:{claim:.4,coop:-.5,fraud:.4},drain:{claim:.4,coop:-.5,fraud:.4},
    setfire:{fraud:.6,claim:.3,coop:-.4},brawl:{fraud:.6,loyal:-.3,coop:-.4},trespass:{coop:.4,claim:-.8,fraud:.3},open:{loyal:-.6,copy:.3},exogamy:{trade:.5,loyal:-.3,copy:.3},
    pardon:{coop:.7,loyal:-.1,fraud:.2},teach:{coop:.6,claim:-.6,trade:-.2},claimself:{claim:1,coop:-.4},guse:{claim:-.6,fraud:.4},flagpull:{fraud:.7,claim:.4,loyal:-.5},
    burn:{fraud:.8,claim:.3,coop:-.6},noburn:{loyal:.6,fraud:-.6},guard:{loyal:.6,claim:.4},rent:{claim:.7,trade:.4},tribute:{claim:.5,fraud:.3,loyal:.3},wed:{coop:.3,copy:.3}};
  // Média do apoio de um tipo de costume na população adulta: perfis que o apoiam o instituem com menos adesão; perfis que o evitam, com mais.
  function kindThresh(s,kind){
    const R=s.reg;if(!R||!(s.cfg.imprint??1)||!RAFF[kind])return 1;
    R.kt??={};const c=R.kt[kind];if(c&&s.tick-c.t<6)return c.v;
    let n=0,sum=0;for(const a of s.agents)if(a.adult){n++;sum+=ruleAffinity(a,kind)}
    const v=clamp(1-.4*(n?sum/n:0)*(s.cfg.imprint??1),.45,1.7);R.kt[kind]={t:s.tick,v};return v;
  }
  function ruleAffinity(a,kind){
    const w=RAFF[kind],st=a?.strategy;if(!w||!st)return 0;let v=0;for(const k in w)v+=w[k]*(((st[k]??.5)-.5)*2);return clamp(v,-1.5,1.5);
  }
  // Afinidade de uma pessoa com um tipo de pacto, de -1,5 a +1,5, conforme o perfil dela.
  function affinity(s,a,kind){
    const w=AFF[kind],st=a?.strategy;if(!w||!st)return 0;
    let v=0;for(const k in w)v+=w[k]*(((st[k]??.5)-.5)*2);
    return clamp(v,-1.5,1.5)*IMP(s);
  }
  // Quanto da obrigação de dar a pessoa de fato entrega: o trapaceiro pouco leal desconta; o leal cumpre inteiro.
  function payFactor(s,a){
    const st=a.strategy;if(!st||!IMP(s))return 1;
    const shirk=clamp((st.fraud-.5)*2)*(1-.8*clamp(st.loyal));
    return 1-.65*shirk*IMP(s);
  }
  // Costume de partida: quem está sob uma regra inicial, e a respeita, a propaga a quem vê (vira norma geral se bastante gente a adota).
  function seedMinute(s){
    if(s.tick%3||!IMP(s))return;
    for(const r of s.rules){
      if(!r.initial||r.kind==='access'||!Social.RULES[r.kind])continue;
      for(const a of s.agents){
        if(!a.adult||!Social.applies(r,a))continue;
        const p=.16*IMP(s)*(r.opinion??.6)*(.4+.6*clamp(a.strategy?.loyal??.5));
        if(hash(a.id*41+s.tick+r.kind.length)<p)Social.record(s,a,r.kind+(r.res&&r.res!=='all'&&['give','deposit'].includes(r.kind)?':'+r.res:''),r.frac||0);
      }
    }
  }
  // ---------- Ensaios, pactos-quadro e persistência por resultado ----------
  // A cada poucos minutos o vale "experimenta" os tipos de pacto que seriam viáveis mas quase nunca são assinados: durante o ensaio,
  // quem os encontra os sorteia com mais peso. Não obriga ninguém: o pacto só sai se os dois ganharem com ele.
  const THEMES=['ofícios complementares','trégua de ofício','mutirão condicional','vigília por ofício','banquete combinado','cuidado combinado','rede de ofícios'];
  function trialMinute(s){
    const R=s.reg,now=time(s);if(s.cfg.trials===0||now<6||s.tick%3)return;
    const F=R.funnel,V=R.div;if(!F||!V)return;
    const c=[];
    for(const [k,v] of F.viable){
      if(v<2)continue;const sg=V.kinds.get(k)||0;
      c.push([k,(sg+.3*(F.picked?.get(k)||0))/v]);
    }
    c.sort((x,y)=>x[1]-y[1]);
    R.trial={set:new Set(c.slice(0,3).map(x=>x[0])),until:now+3};R.trials=(R.trials||0)+1;
  }
  // Peso extra de um desenho no sorteio: ensaio em curso, pacto-quadro de quem se obrigou a buscar esse tipo e equilíbrio entre temas compostos.
  function kindWeight(s,a,b,kind,composed){
    const R=s.reg;if(!R)return 1;let w=1;
    if(R.trial&&time(s)<R.trial.until&&R.trial.set.has(kind))w*=s.cfg.noBoosts?1:(s.cfg.trialBoost??5);
    if(s.cfg.frameworks!==0)w*=1+frameworkWish(s,a,kind)+frameworkWish(s,b,kind);
    w*=Math.exp(1.1*(affinity(s,a,kind)+affinity(s,b,kind)));
    if(composed){
      w*=s.cfg.noBoosts?1:(s.cfg.composeBoost??4);
      // Equilíbrio: tema que já domina os compostos pesa menos; os pouco usados pesam mais.
      const V=R.div;if(V){let tot=0;for(const t of THEMES)tot+=V.kinds.get(t)||0;
        const share=((V.kinds.get(kind)||0)+1)/(tot+THEMES.length);w*=clamp((1/THEMES.length)/share,.25,3)}
    }
    return w;
  }
  // Quem se obrigou (em pacto ou norma) a buscar pactos de certo tipo os procura de fato: o pacto-quadro gera pactos.
  function frameworkWish(s,x,kind){
    let wish=0;
    for(const p of s.pacts){
      const side=Social.sideOf(p,x);if(!side)continue;
      for(const c of side==='a'?p.ta:p.tb){
        if(c.act!=='formPact'||c.done)continue;
        if(c.tgt?.kind!=null&&c.tgt.kind!==kind)continue;
        if(c.cond?.items?.length&&!Cond.test(s,x,c.cond))continue;
        wish+=c.tgt?.kind==null?.6:2.2;
      }
    }
    for(const r of s.rules){
      const n=Conduct.normOf(r);if(!n||n.c.act!=='formPact'||!Social.applies(r,x))continue;
      if(n.c.tgt?.kind!=null&&n.c.tgt.kind!==kind)continue;
      if(r.cond?.items?.length&&!Cond.test(s,x,r.cond))continue;
      wish+=n.c.tgt?.kind==null?.4:1.4;
    }
    return min(5,wish);
  }
  // Um pacto novo cumpre os pactos-quadro de quem o assina; o novo pacto guarda de quem nasceu (cadeia de pactos).
  function noteFormed(s,p,a,b){
    const R=s.reg;if(!R||p.parent)return;
    let parent=null;
    for(const x of [a,b]){
      for(const q of s.pacts){
        if(q===p)continue;const side=Social.sideOf(q,x);if(!side)continue;
        for(const c of side==='a'?q.ta:q.tb){
          if(c.act!=='formPact'||c.verb!=='do'||c.done||c.cond?.items?.length&&!Cond.test(s,x,c.cond))continue;
          if(c.tgt?.kind!=null&&c.tgt.kind!==p.kind)continue;
          q.last[side]=s.frame;Social.settleClause(q,side,c,x.id,true,.6);
          q.spawned=(q.spawned||0)+1;parent=parent||q;
        }
      }
    }
    if(parent){p.parent=parent.id;p.depth=(parent.depth||0)+1;R.spawned=(R.spawned||0)+1;R.depthMax=max(R.depthMax||0,p.depth)}
  }
  // Pacto que vai bem: os dois lados cumprem quase tudo, sem faltas. Esses pactos são renovados mais vezes e ganham novas cláusulas.
  function thriving(s,p){
    const r=p.review;if(!r||s.cfg.thrive===0)return false;
    const q=side=>r[side].due>0?r[side].met/r[side].due:null,qa=q('a'),qb=q('b');
    if((r.a.faults||0)||(r.b.faults||0))return false;
    if(qa==null&&qb==null)return !(p.misses>0);
    return (qa==null||qa>=.8)&&(qb==null||qb>=.8);
  }
  // Pacto veterano vira costume: pactos que persistem e funcionam semeiam a norma correspondente.
  const SEED={aid:'aid',nosteal:'nosteal',peace:'peace',defense:'defend',fundpeace:'nofundraid',replant:'replant',fishtruce:'lowfish',inform:'report',boycott:'boycott',
    nofire:'nofire',gathering:'ritual',access:'respect',recognize:'respect',cofound:'build',union:'exclusive',guard:'guard',
    mutualraid:'raidKin',duel:'assaultKin',fundloot:'fundraid',fishrush:'fishlow',burnpact:'setfire',commonuse:'trespass',guseswap:'guse',flagswap:'flagpull'};
  function veteran(s,p,A,B){
    const R=s.reg;if(!R)return;
    p.tier=(p.tier||0)+1;R.veterans=(R.veterans||0)+1;
    const k=SEED[p.kind];
    if(k&&Social.RULES[k]){Social.record(s,A,k);Social.record(s,B,k);R.seeded=(R.seeded||0)+1}
    if(Social.isIndividual(p)){Social.tie(A,B,.15);Social.observe(s,A,B.id,true,.5);Social.observe(s,B,A.id,true,.5)}
  }
  // Uma cláusula composta que está sendo cumprida vira candidata a norma.
  function composedUse(s,a,c){
    const R=s.reg;if(!R||!c.sig)return;
    Social.record(s,a,'composed:'+c.sig);R.composedUse=(R.composedUse||0)+1;
    // Família do costume: o mesmo ofício e a mesma estação, sem os limiares finos. É o que as pessoas de fato repetem e reconhecem como regra.
    const keep=c.cond.items.filter(x=>x.f==='oficio'||x.f==='estacao'||x.f==='noite');
    if(keep.length){
      const cond={join:'all',items:keep.map(x=>({...x}))},fam=hash36('f'+c.verb+c.act+JSON.stringify(cond.items));
      if(!s.composedDefs[fam])s.composedDefs[fam]={clause:{verb:c.verb,act:c.act,tgt:{type:'any'},cond,window:6},label:(c.verb==='do'?'Costume: ':'Costume, não: ')+(Conduct.ACTS[c.act]||c.act)+' quando '+Cond.text(cond)};
      Social.record(s,a,'composed:'+fam);
      // Quem tem o mesmo ofício e vê o costume sendo cumprido o adota também (imitação local entre iguais).
      const cr=keep.find(x=>x.f==='oficio');
      for(const o of s.agents){
        if(o===a||o.dead||!o.adult||dist(o,a)>180)continue;
        if(cr&&Cond.craftOf(s,o)!==cr.arg)continue;
        if(hash(o.id*13+s.tick)<.35)Social.record(s,o,'composed:'+fam);
      }
    }
  }
  // Funil de diversidade (pactos): o que foi oferecido, o que foi viável para os dois, o que foi assinado.
  function noteOffer(s,kind,viable){
    const R=s.reg;if(!R)return;
    const F=R.funnel||(R.funnel={offered:new Map(),viable:new Map()});
    F.offered.set(kind,(F.offered.get(kind)||0)+1);if(viable)F.viable.set(kind,(F.viable.get(kind)||0)+1);
  }

  // ---------- Diversidade de pactos e normas ----------
  function pactSig(p){
    const one=c=>(c.verb)+(c.act?':'+c.act:'')+(c.sig?'#'+c.sig:'')+(c.res&&c.res!=='all'?'/'+c.res:'');
    return p.kind+'|'+p.ta.map(one).join('+')+'|'+p.tb.map(one).join('+');
  }
  const entropy=m=>{const v=[...m.values()],t=v.reduce((p,q)=>p+q,0);if(t<=0||v.length<2)return 0;let h=0;for(const x of v){const q=x/t;h-=q*Math.log(q)}return h/Math.log(v.length)};
  function diversityMinute(s){
    const R=s.reg,now=time(s),V=R.div||(R.div={kinds:new Map(),sigs:new Map(),live:new Map(),dur:new Map(),rules:new Map(),ruleDur:new Map(),ruleSeen:new Map(),offered:0});
    const ids=new Set();
    for(const p of s.pacts){
      if(!Social.isIndividual(p)&&!p.group)continue;ids.add(p.id);
      if(!V.live.has(p.id)){
        const sg=pactSig(p);V.live.set(p.id,{t0:now,kind:p.kind,sig:sg,rounds:0,misses:0});
        V.kinds.set(p.kind,(V.kinds.get(p.kind)||0)+1);V.sigs.set(sg,(V.sigs.get(sg)||0)+1);
      }
      const v=V.live.get(p.id);v.rounds=p.review?.rounds||0;v.misses=p.misses||0;v.tier=p.tier||0;
    }
    const end=V.ends||(V.ends=new Map());
    for(const [id,v] of V.live){
      if(ids.has(id))continue;V.live.delete(id);
      const d=V.dur.get(v.kind)||{n:0,sum:0};d.n++;d.sum+=now-v.t0;V.dur.set(v.kind,d);
      const e=end.get(v.kind)||{n:0,broken:0,renewed:0,max:0};e.n++;if(v.misses>=2.5)e.broken++;if(v.rounds>0)e.renewed++;e.max=max(e.max,now-v.t0);end.set(v.kind,e);
    }
    // Normas emergentes: quais tipos já surgiram, quantas ao mesmo tempo e quanto duram.
    const rl=new Set();
    for(const r of s.rules){
      if(!r.emergent)continue;const key=r.convention||r.kind;rl.add(key);
      if(!V.ruleSeen.has(key))V.ruleSeen.set(key,{t0:now,n:0});
    }
    for(const [k,v] of V.ruleSeen){
      if(rl.has(k)){v.last=now;v.alive=true}
      else if(v.alive){v.alive=false;v.n++;const d=V.ruleDur.get(k)||{n:0,sum:0};d.n++;d.sum+=now-(v.t0);V.ruleDur.set(k,d);v.t0=now}
    }
    V.liveKinds=new Set([...V.live.values()].map(x=>x.kind)).size;V.liveRules=rl.size;
  }
  // Cobertura por tipo de pacto: oferecido, viável para os dois, sorteado, assinado, encerrado, quebrado, renovado, duração.
  function coverage(s){
    const R=s.reg,F=R.funnel||{offered:new Map(),viable:new Map()},V=R.div||{kinds:new Map(),dur:new Map(),ends:new Map()};
    const names=new Set([...F.offered.keys(),...V.kinds.keys()]);const out=[];
    for(const k of names){
      const d=V.dur.get(k),e=V.ends?.get(k)||{n:0,broken:0,renewed:0,max:0};
      out.push({tipo:k,oferecido:F.offered.get(k)||0,viavel:F.viable.get(k)||0,sorteado:F.picked?.get(k)||0,assinado:V.kinds.get(k)||0,encerrado:e.n,quebrado:e.broken,renovado:e.renewed,durMedia:d?+(d.sum/d.n).toFixed(1):null,durMax:+e.max.toFixed(1)});
    }
    return out.sort((x,y)=>y.assinado-x.assinado);
  }
  function diversityPanel(s,H){
    const {row,help,pct,n}=H,R=s.reg,V=R.div;if(!V)return help('Sem dados de diversidade.');
    const F=R.funnel,off=F?.offered.size||0,via=F?.viable.size||0,KC=V.kinds.size;
    const mean=m=>{let a=0,b=0;for(const x of m.values()){a+=x.sum;b+=x.n}return b?a/b:0};
    const top=[...V.kinds].sort((x,y)=>y[1]-x[1]).slice(0,5).map(([k,v])=>k+' '+v).join(' · ');
    const catalog=Object.keys(Social.RULES).length,seen=V.ruleSeen.size;
    const comp=[...V.sigs.keys()].filter(k=>k.includes('#')).length;
    return row('Tipos de desenho oferecidos · viáveis para os dois · já assinados',off+' · '+via+' · '+KC)+
      row('Assinaturas distintas de pacto (tipo e cláusulas)',V.sigs.size+' ('+comp+' compostas)')+
      row('Entropia dos tipos (0 = só um · 1 = todos iguais)',n(entropy(V.kinds),2))+row('Tipos de pacto vivos agora',V.liveKinds)+
      row('Pactos mais frequentes',top||'–')+row('Duração média dos pactos (min)',n(mean(V.dur),1))+
      row('Normas emergentes já surgidas · vivas agora · catálogo',seen+' · '+V.liveRules+' · '+catalog)+
      row('Duração média das normas que caíram (min)',n(mean(V.ruleDur),1))+
      row('Cláusulas compostas criadas · cumpridas',(R.composedMade||0)+' · '+(R.composedUse||0))+
      help('Os pactos nascem de um catálogo de desenhos mais os compostos (ofício e condições combinadas). O funil mostra quantos desenhos chegam a ser viáveis para os dois lados e quantos de fato são assinados; entropia baixa e vida curta indicam pouca base para sistemas complexos.');
  }

  // ---------- Diagnósticos (Roemer, Myrdal, Schelling, Ostrom) ----------
  function giniOf(xs){return gini(xs.filter(x=>Number.isFinite(x)))}
  function diagMinute(s){
    const R=s.reg,D=R.diag={},N=s.agents.length;
    const ad=s.agents.filter(a=>a.adult);
    const wealth=a=>s.econ.quantity(a.stock)+s.econ.quantity(a.cave.stock);
    // Exploração por retirada (aproximação do jogo de Roemer): quem sairia ganhando levando a sua parte per capita dos ativos do grupo?
    D.exploit=[];
    for(const g of s.groups){
      const ms=g.members.map(id=>s.all[id]).filter(m=>m&&!m.dead&&m.adult);if(ms.length<6)continue;
      const W=ms.reduce((p,m)=>p+wealth(m),0)/ms.length;
      const T=R.tax?.[g.id];
      let cf=0,act=0,poor=0,expl=0;
      for(const m of ms){
        const V=s.econ.values(m);let prod=0;for(const k in m.rate)prod+=(m.rate[k]||0)*(V[k]||0);
        const w=wealth(m),take=(m.service?.share||0)+(T&&m.group===g.id&&m!==s.all[g.leader]?min(.25,T.due/max(1,5*max(.2,prod))):0);
        const a=prod*(1-take),c=prod*(1+.5*clamp((W-w)/max(1,W)));
        if(w<W){poor++;cf+=c;act+=a;if(c>a*1.05)expl++}
      }
      D.exploit.push({grupo:g.name,indice:act>0?(cf-act)/act:0,pobres:poor,exploradosPct:poor?expl/poor:0});
    }
    // Polarização entre grupos (Myrdal): desigualdade da riqueza média dos grupos e entre moradias.
    const gm=s.groups.map(g=>{const ms=g.members.map(id=>s.all[id]).filter(m=>m&&!m.dead);return ms.reduce((p,m)=>p+wealth(m),0)/max(1,ms.length)});
    D.polarGrupos=giniOf(gm);
    D.giniRiqueza=giniOf(ad.map(wealth));
    // Segregação (Schelling): excesso de vizinhos do próprio grupo sobre o esperado ao acaso.
    let same=0,cnt=0;const gc={};for(const a of ad)if(a.group>=0)gc[a.group]=(gc[a.group]||0)+1;
    const tot=Object.values(gc).reduce((p,q)=>p+q,0)||1,base=Object.values(gc).reduce((p,q)=>p+(q/tot)*(q/tot),0);
    for(const a of ad){if(a.group<0)continue;let n=0,sg=0;for(const b of ad){if(b===a||b.group<0||dist(a,b)>170)continue;n++;if(b.group===a.group)sg++}if(n){same+=sg/n;cnt++}}
    D.segregacao=cnt&&base<1?clamp((same/cnt-base)/(1-base),-1,1):0;
    // Critérios de avaliação explícitos (Schelling: o analista declara o critério).
    const food=ad.reduce((p,a)=>p+(s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock))/(1.5*max(1,a.household||1)),0)/max(1,ad.length);
    const ops=[...R.commons?.values()||[]].filter(e=>e.regime);
    D.criterios={eficiencia:clamp(food/3),equidade:1-D.giniRiqueza,estabilidade:1-clamp(R.violRate*12),legitimidade:ops.length?ops.reduce((p,e)=>p+e.opinion,0)/ops.length:.5};
    // Indicadores de Ostrom: sanção graduada e prestação de contas, sustentabilidade do recurso e participação.
    D.ostrom={responsabilizacao:R.commonsBreach?min(1,(R.commonsFines||0)/R.commonsBreach):null,
      sustentabilidade:ops.length?1-ops.reduce((p,e)=>p+e.depl,0)/ops.length:null,
      participacao:s.groups.length?s.groups.reduce((p,g)=>p+(R.commons?1:1)*min(1,g.members.length/8),0)/s.groups.length:0};
    // Pontos de virada: variação recente muito maior que a variabilidade passada.
    const ser=R.series||(R.series=[]);ser.push({t:time(s),pacts:s.pacts.length,viol:R.violRate,pop:N,rules:s.rules.length,coop:s.stats.cooperation||0});
    if(ser.length>120)ser.shift();
    D.virada=[];
    if(ser.length>=24){
      for(const k of ['pacts','viol','pop','rules','coop']){
        const old=ser.slice(0,-4).map(x=>x[k]),mean=old.reduce((p,q)=>p+q,0)/old.length,sd=sqrt(old.reduce((p,q)=>p+(q-mean)*(q-mean),0)/old.length)||1e-9;
        const rec=ser.slice(-4).reduce((p,x)=>p+x[k],0)/4;
        if(abs(rec-mean)>2.5*sd&&abs(rec-mean)>.05*max(1,abs(mean)))D.virada.push({serie:k,de:mean,para:rec});
      }
    }
    // Métricas de rede (S-Q4): grau, agrupamento, componentes e centralização dos laços fortes.
    {
      const nodes=ad.slice(0,70),idx=new Map(nodes.map((a,i)=>[a.id,i])),adj=nodes.map(()=>new Set());
      nodes.forEach((a,i)=>{for(const [j,w] of a.ties){const k=idx.get(j);if(k!=null&&k!==i&&w>.3){adj[i].add(k);adj[k].add(i)}}});
      const deg=adj.map(x=>x.size),n=nodes.length||1;
      let tri=0,trip=0;adj.forEach(S=>{const l=[...S];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){trip++;if(adj[l[i]].has(l[j]))tri++}});
      const seen=new Array(nodes.length).fill(false);let comp=0,big=0;
      for(let i=0;i<nodes.length;i++){if(seen[i])continue;comp++;let c=0;const st=[i];seen[i]=true;while(st.length){const u=st.pop();c++;for(const v of adj[u])if(!seen[v]){seen[v]=true;st.push(v)}}big=max(big,c)}
      D.rede={grau:deg.reduce((p,q)=>p+q,0)/n,agrup:trip?tri/trip:0,componentes:comp,maior:big/n,central:n>1?max(0,...deg)/(n-1):0};
    }
    // Exploração por status (S-R3): quão concentrada está a riqueza em quem tem status, e quanto recebem os mais prestigiados.
    {
      const by=ad.slice().sort((p,q)=>(q.status||0)-(p.status||0)),k=max(1,floor(by.length*.2));
      const tw=by.reduce((p,x)=>p+wealth(x),0)||1,top=by.slice(0,k).reduce((p,x)=>p+wealth(x),0);
      D.statusRiqueza={topo20:top/tw,esperado:k/max(1,by.length)};
    }
    // Congruência (S-O6), aninhamento (S-O8) e fragilidade (S-O9) dos regimes de comuns; regimes sem centro (S-P5).
    {
      const regs=[...R.commons?.values()||[]].filter(e=>e.regime);
      const cong=regs.map(e=>{const n=e.okN+e.badN;return n>4?e.okN/n:null}).filter(x=>x!=null);
      const nest=regs.filter(e=>{const gs=new Set();for(const id of e.members||[]){const x=s.all[id];if(x&&x.group>=0)gs.add(x.group)}return gs.size>=2}).length;
      const frag=regs.filter(e=>e.hist&&e.opinion<.35||(e.okN+e.badN>6&&e.badN/(e.okN+e.badN)>.5)).length;
      const aceph=s.groups.filter(g=>g.members.length>=6&&!['guerra','juizo','partilha','rito'].some(d=>['chefe','conselho'].includes(g.gov?.[d]?.mode))).length;
      D.regimes={congruencia:cong.length?cong.reduce((p,q)=>p+q,0)/cong.length:null,aninhados:nest,frageis:frag,total:regs.length,semCentro:aceph,grupos:s.groups.length};
    }
    // Duas esferas (S-B4): trocas em que um bem de prestígio vai contra comida contam como conversão entre esferas.
    // O histórico inclui falecidos, mas é exclusivo desta simulação.
    const sph=D.esferas={conversoes:0,fluxoPrestigio:0};
    for(const a of s.all){sph.conversoes+=a?.reg?.cross||0;sph.fluxoPrestigio+=a?.reg?.prestigeFlow||0}
    // Perfis de regras (gramática).
    D.gram=R.gram;
  }
  const TXT={comum:'Comuns',trab:'Trabalho'};
  // Painel da aba de análise (HTML), com os mesmos auxiliares de analysis.js.
  function panel(s,H){
    const {row,help,pct,n,safe}=H,R=s.reg;if(!R)return help('Sem dados.');
    const block=(t,body)=>`<div class="an-block"><h3>${t}</h3>${body}</div>`;
    const cols=(...b)=>`<div class="an-columns an-gap" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${b.join('')}</div>`;
    let nd=0,ni=0,nb=0,pu=0,th=0,nn=0;
    for(const a of s.agents){const r=a.reg;if(!r)continue;nn++;nd+=1-r.disc;let c=0,w=0;for(const k in r.intern){c++;w+=r.intern[k]}ni+=c?w/c:0;nb+=r.bel.comply;pu+=r.punisher;th+=r.th}
    const dv=x=>nn?x/nn:0;
    const base=block('Base estrutural',
      row('Horizonte médio (1 = olha longe)',pct(dv(nd)))+row('Internalização média das normas',pct(dv(ni)))+row('Crença no cumprimento alheio',pct(dv(nb)))+
      row('Pactos com custo de transação',n(R.txN,0))+row('Custo de transação acumulado',n(R.txPaid,1))+row('Assimetria de poder média por pacto',n(R.threatN?R.powerGap/R.threatN:0,2))+
      help('Ponto de ameaça: quem tem saída melhor leva mais do pacto (Roemer, North). Custos: medir, negociar, vigiar e executar, por tipo de cláusula.'));
    const modes={};for(const p of s.pacts){if(p.misunderstood||p.ga!=null||p.gb!=null)continue;const a=s.all[p.a],b=s.all[p.b];if(a&&b){const m=mode(s,a,b);modes[m]=(modes[m]||0)+1}}
    const rel=block('Modos de relação e costume',
      (Object.entries(modes).map(([k,v])=>row({comunista:'Comunismo cotidiano (sem contas)',troca:'Troca (com contas)',hierarquia:'Hierarquia (costume de mão única)'}[k]||k,v)).join('')||help('Sem pactos individuais.'))+
      row('Relações com costume',n(s.agents.reduce((p,a)=>p+(a.reg?.custom?.size||0),0),0))+help('Graeber: fluxos de mão única repetidos viram costume; quem dá passa a sentir que deve continuar.'));
    const gs=s.groups.map(g=>{const K=constOf(s,g.id);return `<tr><td>${safe(g.name)}</td><td>${pct(K.thresh)}</td><td>${pct(K.quorum)}</td><td>${pct(K.fail)}</td></tr>`}).join('');
    const cons=block('Nível constitucional',
      row('Adesão exigida para norma geral',pct(R.general.thresh))+row('Mudanças de procedimento',n(R.constEvents,0))+
      (gs?`<div class="an-funds"><table><thead><tr><th>Grupo</th><th>Adesão</th><th>Quórum</th><th>Votos que falharam</th></tr></thead><tbody>${gs}</tbody></table></div>`:'')+
      help('O limiar, a janela e o quórum não são código fixo: mudam com violações e votos que falham (Ostrom, três níveis).'));
    const cm=commonsSummary(s),by={};for(const x of cm)by[x.nome]=(by[x.nome]||0)+1;
    const com=block('Regimes de acesso a comuns',
      (Object.entries(by).map(([k,v])=>row(k,v)).join('')||help('Nenhum regime ainda.'))+
      row('Criados · reformados · abandonados',(R.commonsMade||0)+' · '+(R.commonsReformed||0)+' · '+(R.commonsAbandoned||0))+
      row('Infrações · multas',(R.commonsBreach||0)+' · '+(R.commonsFines||0))+row('Taxas de uso recolhidas',n(R.commonsFees||0,1))+
      help('Rodízio, cota, temporada, limite de ferramenta, taxa e fronteira nascem da pressão sobre o recurso, são votados por quem usa e reformados depois de crise (Ostrom).'));
    const lb=R.laborBy||{};
    const lab=block('Regime de trabalho, dívida e jubileu',
      Object.entries(lb).map(([k,v])=>row(k,v)).join('')+row('Custo de guarda acumulado',n(R.guardCost||0,2))+
      row('Servidões por dívida · quitadas · jubileus',(R.debtBonds||0)+' · '+(R.debtPaid||0)+' · '+(R.jubilees||0))+row('Endividados',pct(R.indebtedRate||0))+row('Fugas recentes',n(R.flights||0,0))+
      help('Lagerlöf/Domar: a coerção aparece quando a guarda é barata (poucas tarefas) e a terra livre não permite fuga fácil; senão o contrato vence. Graeber: dívida, êxodo e perdão.'));
    const tx=Object.values(R.tax||{});
    const tri=block('Tributo, racionamento e crise',
      (tx.map(t=>row('Tributo em '+safe(s.econ.GOODS[t.good]?.name||t.good),'pago '+n(t.paid,1)+' · atrasos '+n(t.arrears,1))).join('')||help('Nenhuma chefia cobra tributo ainda.'))+
      row('Racionamentos · volume redistribuído',(R.rations||0)+' · '+n(R.rationed||0,1))+row('Índice de crise',pct(R.crisis||0))+
      help('Via chartalista: o bem cobrado como tributo passa a ser demandado por quem deve entregá-lo e pode virar moeda.'));
    const apr=block('Aprendizado e jogos',
      row('Disposição média de punir à própria custa',pct(dv(pu)))+row('Limiar médio de adesão',pct(dv(th)))+row('Imitações de quem se deu melhor',n(R.imitations||0,0))+row('Punições públicas (vergonha)',n(R.shames||0,0))+
      help('Tipos (egoísta, recíproco, punidor) e limiares (Granovetter) mudam por imitação de quem se dá melhor (Bowles e Gintis).'));
    const D=R.diag||{},g=R.gram;
    const dia=block('Diagnósticos',
      (D.exploit||[]).map(e=>row('Exploração por retirada · '+safe(e.grupo),n(e.indice,2)+' ('+pct(e.exploradosPct)+' dos mais pobres)')).join('')+
      row('Polarização entre grupos',n(D.polarGrupos||0,2))+row('Gini da riqueza',n(D.giniRiqueza||0,2))+row('Segregação (Schelling)',n(D.segregacao||0,2))+
      (D.criterios?row('Eficiência · equidade · estabilidade · legitimidade',[D.criterios.eficiencia,D.criterios.equidade,D.criterios.estabilidade,D.criterios.legitimidade].map(x=>pct(x)).join(' · ')):'')+
      (D.ostrom?row('Responsabilização · sustentabilidade',(D.ostrom.responsabilizacao==null?'–':pct(D.ostrom.responsabilizacao))+' · '+(D.ostrom.sustentabilidade==null?'–':pct(D.ostrom.sustentabilidade))):'')+
      (D.virada?.length?D.virada.map(v=>row('Ponto de virada · '+v.serie,n(v.de,2)+' → '+n(v.para,2))).join(''):help('Sem ponto de virada recente.')));
    const ext=block('Itens do segundo lote',
      row('Preço de pessoas · média por vida',n(R.pricedLives||0,0)+' · '+n(R.pricedLives?R.priceSum/R.pricedLives:0,2))+
      row('Multas na unidade de conta',n(R.finesInUnit||0,1))+row('Vendas do armazém (preço administrado)',n(R.adminSales||0,1))+
      row('Big-men · tutelados',(R.bigmen?.length||0)+' · '+(R.wards||0))+row('Fissões de grupos',n(R.fissions||0,0))+
      row('Ferramentas reinvestidas pelo patrão',n(R.reinvest||0,0))+row('Salário capturado pela guarda',n(R.captured||0,2))+
      (D.rede?row('Rede: grau · agrupamento · componentes',n(D.rede.grau,1)+' · '+pct(D.rede.agrup)+' · '+D.rede.componentes+' (maior '+pct(D.rede.maior)+')')+row('Centralização da rede',pct(D.rede.central)):'')+
      (D.statusRiqueza?row('Riqueza dos 20% de maior status',pct(D.statusRiqueza.topo20)+' (esperado '+pct(D.statusRiqueza.esperado)+')'):'')+
      (D.esferas?row('Conversões entre esferas · fluxo de prestígio',D.esferas.conversoes+' · '+n(D.esferas.fluxoPrestigio,1)):'')+
      (D.regimes?row('Regimes: congruência · aninhados · frágeis',(D.regimes.congruencia==null?'–':pct(D.regimes.congruencia))+' · '+D.regimes.aninhados+' · '+D.regimes.frageis)+row('Grupos sem centro de autoridade',D.regimes.semCentro+' de '+D.regimes.grupos):'')+
      help('Preço de pessoas e multa em bem de tributo (unidade de conta), dádiva competitiva, big-man e tutelados, fissão, reinvestimento e captura, preço administrado, rede, status e regimes.'));
    const dvb=block('Diversidade de pactos e normas',diversityPanel(s,H));
    const cv=Object.entries(R.curve||{}).sort((a,b)=>a[0]-b[0]).map(([b,r])=>row('Crise '+b*10+'–'+(b*10+10)+'%','partilha '+n(r.n?r.gift/r.n:0,2)+' /min')).join('');
    const gr=block('Gramática das regras (sete tipos)',g?row('Cláusulas e normas lidas',g.n)+Object.entries(g.choice).map(([k,v])=>row(k,v)).join('')+row('Visibilidade média (custo de vigiar)',pct(g.info))+Object.entries(g.aggregation).map(([k,v])=>row('Decidida por: '+k,v)).join(''):help('Sem dados.'));
    return help('Mecanismos vindos do material de apoio (Ostrom, North, Roemer, Graeber, Sahlins, Lagerlöf, Myrdal, Schelling, Squazzoni). Nada aqui está pronto: cada um nasce de regras simples e é medido.')+
      cols(base,rel,cons)+cols(com,lab,tri)+cols(apr,dia,ext)+cols(dvb,block('Generosidade × crise',cv||help('Sem dados.')),gr);
  }

  // ---------- Minuto ----------
  function minute(s,m){
    const R=s.reg||(init(s),s.reg);
    if(s.tick%5===0)diagMinute(s);
    diversityMinute(s);trialMinute(s);seedMinute(s);
    commonsMinute(s);
    laborMinute(s);
    customMinute(s);taxMinute(s);debtMinute(s);crisisMinute(s);stdMinute(s);rationMinute(s);imitMinute(s);lateMinute(s,m);
    for(const a of s.agents)inwardMinute(s,a);
    let g=0;for(const a of s.agents)if(Social.role(a,'guard'))g++;
    R.guardShare+=.3*(g/max(1,s.agents.length)-R.guardShare);
    if(s.tick%3===0)drift(s,m);
    if(s.tick%5===0)R.gram=grammar(s);
    // Resumo para análise.
    let wsum=0,n=0,dsum=0,isum=0;
    for(const a of s.agents){const r=of(s,a);dsum+=r.disc;let w=0,c=0;for(const k in r.intern){w+=r.intern[k];c++}isum+=c?w/c:0;wsum+=r.bel.comply;n++}
    const adults=s.agents.filter(a=>a.adult&&!a.dead);
    m.horizonteMin=adults.length?adults.reduce((v,a)=>v+Valor.horizonte(s,a),0)/adults.length:0;
    m.horizonte=n?1-dsum/n:0;m.internalizacao=n?isum/n:0;m.crencaCumprimento=n?wsum/n:0;
    m.custoTransacao=R.txPaid;m.pactosComCusto=R.txN;
  }

  return {KINDS,REGIMES,measureOf,kindThresh,metaPressure,affinity,payFactor,coverage,kindWeight,noteFormed,thriving,veteran,trialMinute,compose,composedUse,noteOffer,peoplePrice,fineUnit,rivalry,agglom,migrantBias,creditLimit,partner,reserveArmy,coalition,panel,conditional,shame,adopts,neutral,flow,mode,modeAdj,custom,values,generosity,noteFlight,labor,freeLand,commonsAccess,useCommons,commonsSummary,init,of,minute,patience,guilt,disagree,surplus,txCost,paid,learn,faith,profile,grammar,constOf,quorum,voted,reserve,claimed,outside};
})();
