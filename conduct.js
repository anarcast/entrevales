/* Conduta: uma gramática geral de obrigações e proibições sobre qualquer ação.
   Uma cláusula de conduta é {verb, act, tgt, cond, window}:
     verb   'do' (deve fazer) ou 'not' (não deve fazer)
     act    qualquer tipo de ação que os agentes têm (agredir, roubar, colher, caçar, pescar, plantar,
            replantar, vigiar, construir, calçar, atear fogo, retirar do fundo, oferecer banquete...)
     tgt    sobre quem ou o quê: uma pessoa (e o que é dela), um grupo, um objeto, uma área,
            quem atacou alguém, quem é de fora, qualquer um
     cond   quando vale: sempre, quando alguém protegido for atacado, em guerra, à noite,
            quando alguém passa fome, quando um recurso está baixo, depois de derrubar árvores
   Pactos e normas usam a mesma gramática. A cláusula não executa nada: muda o quanto cada opção
   vale para quem está obrigado e é cobrada por quem vê (reputação, rancor, multas, fim do pacto).
   Quem presencia agressões, roubos e quebras de promessa guarda a notícia e a repassa nas conversas. */
const Conduct = (() => {
  'use strict';
  const {min,max,sqrt,abs,floor,log1p,exp}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const fmt=x=>x.toFixed(1).replace('.',',');
  const ACTS={
    assault:'agredir',execute:'executar',raid:'roubar',gather:'colher',mine:'extrair pedra',plant:'plantar',harvest:'colher plantações',hunt:'caçar',
    slaughter:'abater animais',extract:'tirar recursos',burn:'atear fogo',clear:'desmatar',plantTree:'replantar árvores',guard:'vigiar',
    build:'construir',pave:'calçar caminhos',fund:'retirar do fundo',feast:'oferecer banquete',ritual:'comparecer às oferendas',
    extinguish:'apagar incêndios',market:'ir ao mercado',fence:'cercar',tame:'domesticar',collect:'recolher armadilhas',install:'instalar armadilhas',formPact:'buscar pactos',
    craft:'fabricar',cook:'cozinhar',repair:'consertar',process:'beneficiar materiais',fertilize:'adubar',compost:'compostar',contribute:'contribuir com obras',
    cavePickup:'pegar o que está guardado em caverna',settle:'tomar vaga em caverna',mineCave:'minerar em caverna',tampar:'tampar caverna',cavar:'desobstruir caverna',escorar:'escorar galeria',armarUrso:'armar armadilha de urso',hospedar:'dar pouso',dividirPoco:'dividir o cuidado do poço',combinarSocorro:'combinar socorro entre fundos',tomarFundo:'tomar o fundo comum',cobrarFundo:'buscar a parte de quem tomou o fundo',devolverFundo:'devolver comida ao fundo',tirarMeu:'tirar do fundo o que é seu',combinarGrao:'combinar quem põe e quem guarda',porGrao:'pôr no fundo a comida do trato',receberGuarda:'receber pela guarda do fundo',levarSocorro:'levar socorro a outro fundo',entregarSocorro:'entregar socorro a outro fundo',queixarFumo:'reclamar da fumaça',
    treat:'tratar doentes',rest:'descansar',redistribute:'redistribuir do fundo',attend:'ir a banquetes',repay:'retribuir banquetes',construct:'construir obras'
  };
  // Universalização (SPEC §18.4): toda tarefa que algum módulo cria (o `kind` da opção) pode ser sujeito de uma cláusula de conduta.
  // Aqui só entram os rótulos das ações que ainda não tinham; a chave é o próprio kind, então o matching direto já cobre o resto.
  const MORE={
    digwell:'cavar poços',tendwell:'cuidar de poços',digditch:'cavar valas',cleanditch:'limpar valas',trainhorse:'treinar cavalos',fletch:'fabricar flechas',
    capture:'capturar',setpot:'pôr a panela no fogo',stove:'montar fogão',muster:'convocar tropas',march:'marchar',buildsmithy:'erguer forjas',smelt:'fundir minério',
    forge:'forjar',tendsmithy:'cuidar da forja',digore:'extrair minério',buildfire:'acender fogueiras comuns',feedfire:'alimentar fogueiras',relight:'reacender fogueiras',
    claimland:'tomar terra',landrule:'ditar regra de terra',reverRegra:'rever a regra da terra',cobrarUso:'cobrar pelo uso de uma obra',prometerCuidar:'prometer conservar uma obra',pedirPassagem:'pedir para usar a terra',fenceland:'cercar terra',placebox:'pôr caixas',commonize:'tornar terra comum',foundfund:'fundar fundos',
    mendbridge:'consertar pontes',plan:'planejar obras',monument:'erguer monumentos',compensate:'compensar',migrate:'migrar',buildarchive:'erguer casas de tabuletas',
    archive:'cuidar das tabuletas',found:'fundar obras coletivas',rite:'ir aos ritos',plaza:'visitar praças',adorn:'ornamentar obras',roam:'vagar',
    tinker:'mexer em engenhos',plant:'plantar',harvest:'colher plantações',cook:'cozinhar',
    consign:'deixar mercadoria em consignação',skim:'desviar o que guarda',fossa:'cavar fossa',cuidarObra:'cuidar de obra comum',levarLonge:'levar bens para longe',audit:'prestar contas',keepgoods:'guardar mercadoria alheia',duty:'cumprir turno em posto'
  };
  for(const k in MORE)if(!ACTS[k])ACTS[k]=MORE[k];
  // Famílias: uma cláusula sobre a família vale para qualquer tarefa dela (ex.: "construir" cobre fundar, contribuir, erguer forja...).
  const FAMILY={
    build:new Set(['construct','found','contribute','buildsmithy','buildarchive','buildfire','digwell','digditch']),
    ritual:new Set(['rite','plaza']),
    extract:new Set(['digore','mine'])
  };
  // Ações que passam bens a outro (entrega a pessoa, fundo ou obra): uma só entrega não paga duas cláusulas por inteiro (#155).
  const TRANSFER=new Set(['contribute','repay','feast','redistribute','compensate','deposit','give','deliver']);
  // A cláusula de uma norma: do catálogo, ou composta (a norma carrega a própria cláusula, com condições e especialidade).
  const normOf=r=>r.clause?{label:r.label,c:r.clause}:NORMS[r.kind];
  // Complexidade semantica da clausula, avaliada antes de criar um compromisso.
  function languageLevel(c){
    if(c.proof==='tablet_record'||c.proof==='inventory_audit'||c.writing_system)return 5;
    if(c.mandateRef||c.excuse||typeof c.orElse==='object'||c.sig||c.actorRole||['formPact','claimgroup','archive'].includes(c.act)||['rulebreaker','cheaterClaim','foreignClaim','foreignUse','groupAssets'].includes(c.tgt?.type))return 4;
    if(c.cond?.items?.length>1||c.cond?.items?.some(x=>x.items?.length))return 4;
    if(c.cond?.items?.length||(c.cond?.type&&c.cond.type!=='always'))return 3;
    if(c.verb==='peace')return 1;
    if(['aid','report','brigade'].includes(c.verb))return 2;
    if(['do','not'].includes(c.verb)&&['assault','raid'].includes(c.act)&&['agent','any'].includes(c.tgt?.type))return c.verb==='not'||c.once?2:3;
    return 3;
  }
  function pactLanguageLevel(terms){
    return max(terms.ta.length>1||terms.tb.length>1?4:1,...terms.ta.map(languageLevel),...terms.tb.map(languageLevel));
  }
  function canEncode(s,a,b,terms){
    return s.cfg.langAdicoGate===0||typeof Lang==='undefined'||Lang.effective(s,a,b)>=pactLanguageLevel(terms)||(typeof Fala!=='undefined'&&Fala.allows(s,a,b,terms));
  }
  function normLanguageLevel(r){
    const n=normOf(r);
    return languageLevel(n?{...n.c,cond:r.cond||n.c.cond}:{verb:r.kind,cond:r.cond});
  }
  // Normas de conduta que podem emergir (o rótulo e a cláusula; a adoção vem das convenções).
  const NORMS={
    avenge:{label:'Revidar contra quem atacar um parente',c:{verb:'do',act:'assault',tgt:{type:'attacker',of:'kin'},cond:{type:'attacked',of:'kin'}}},
    defend:{label:'Defender quem é do grupo quando for atacado',c:{verb:'do',act:'assault',tgt:{type:'attacker',of:'group'},cond:{type:'attacked',of:'group'}}},
    noassault:{label:'Não agredir gente do próprio grupo',c:{verb:'not',act:'assault',tgt:{type:'ingroup'},cond:{type:'always'}}},
    nosteal:{label:'Não roubar abrigos nem pessoas do próprio grupo',c:{verb:'not',act:'raid',tgt:{type:'ingroup'},cond:{type:'always'}}},
    nooutgroupraid:{label:'Não saquear pessoas de fora do grupo',c:{verb:'not',act:'raid',tgt:{type:'outsider'},cond:{type:'always'}}},
    nooutgroupassault:{label:'Não agredir pessoas de fora do grupo',c:{verb:'not',act:'assault',tgt:{type:'outsider'},cond:{type:'always'}}},
    // Governança do fogo (SPEC §27.2): proibições com prova pericial (proof:'pericia') e escusa de guerra; cada uma tem a obrigação espelho (MIRROR).
    noburnkin:{label:'Não atear fogo a bens e lavouras do próprio grupo',c:{verb:'not',act:'burn',tgt:{type:'ingroup'},cond:{type:'always'},proof:'pericia',excuse:'guerra',orElse:{tier:3}}},
    noburndry:{label:'Não atear fogo em tempo de seca',c:{verb:'not',act:'burn',tgt:{type:'any'},cond:{join:'all',items:[{f:'seca',cmp:'>',v:.6}]},proof:'pericia',excuse:'guerra',orElse:{tier:2,fine:.3}}},
    feedhearth:{label:'Alimentar a fogueira comum à noite',c:{verb:'do',act:'feedfire',tgt:{type:'any'},cond:{join:'all',items:[{f:'noite',cmp:'==',v:1}]}}},
    // Fogo vigiado e contido (Issue #61, SPEC §27.1): prova pericial como as de cima; cada proibição tem o espelho em MIRROR.
    nounattended:{label:'Não acender fogueira sem ninguém acordado por perto',c:{verb:'not',act:'buildfire',tgt:{type:'any'},cond:{join:'all',items:[{f:'gente120',cmp:'==',v:0}]},proof:'pericia',excuse:'guerra',orElse:{tier:2,fine:.2}}},
    nostoneless:{label:'Não acender fogueira sem pedra para cercá-la',c:{verb:'not',act:'buildfire',tgt:{type:'any'},cond:{join:'all',items:[{f:'pedra',cmp:'<',v:1}]},proof:'pericia',orElse:{tier:2,fine:.2}}},
    cleanbrush:{label:'Limpar o mato seco ao redor em tempo de seca',c:{verb:'do',act:'clear',tgt:{type:'any'},cond:{join:'all',items:[{f:'seca',cmp:'>',v:.5}]}}},
    dutykeeper:{label:'Quem está junto de fogueira acesa à noite a alimenta',c:{verb:'do',act:'feedfire',tgt:{type:'any'},cond:{join:'all',items:[{f:'noite',cmp:'==',v:1},{f:'fogueira120',cmp:'==',v:1}]}}},
    keephearth:{label:'Reacender a fogueira comum quando se apaga à noite',c:{verb:'do',act:'relight',tgt:{type:'any'},cond:{join:'all',items:[{f:'noite',cmp:'==',v:1}]}}},
    executeRulebreaker:{label:'Executar quem descumpre as regras do grupo',c:{verb:'do',act:'execute',tgt:{type:'rulebreaker'},cond:{type:'always'}}},
    guardExecuteRulebreaker:{label:'Vigias executam infratores reconhecidos pelo grupo',c:{verb:'do',act:'execute',tgt:{type:'rulebreaker'},actorRole:'guard',cond:{type:'always'}}},
    fightOutsiders:{label:'Atacar pessoas de fora do grupo',c:{verb:'do',act:'assault',tgt:{type:'outsider'},cond:{type:'always'}}},
    guardFightOutsiders:{label:'Combatentes atacam pessoas de fora do grupo',c:{verb:'do',act:'assault',tgt:{type:'outsider'},actorRole:'fighter',cond:{type:'always'}}},
    raidOutsiders:{label:'Saquear pessoas de fora do grupo',c:{verb:'do',act:'raid',tgt:{type:'outsider'},cond:{type:'always'}}},
    specialistRaidOutsiders:{label:'Saqueadores atacam pessoas de fora do grupo',c:{verb:'do',act:'raid',tgt:{type:'outsider'},actorRole:'raider',cond:{type:'always'}}},
    raidRulebreakers:{label:'Saquear infratores reconhecidos pelo grupo',c:{verb:'do',act:'raid',tgt:{type:'rulebreaker'},cond:{type:'always'}}},
    pactAid:{label:'Buscar pactos de ajuda mútua com outros membros',c:{verb:'do',act:'formPact',tgt:{type:'pactkind',kind:'aid'},cond:{type:'always'}}},
    pactGuard:{label:'Buscar pactos de proteção com outros membros',c:{verb:'do',act:'formPact',tgt:{type:'pactkind',kind:'guard'},cond:{type:'always'}}},
    pactPeace:{label:'Buscar pactos de paz com outros membros',c:{verb:'do',act:'formPact',tgt:{type:'pactkind',kind:'peace'},cond:{type:'always'}}},
    pactRaid:{label:'Buscar pactos de saque conjunto com outros membros',c:{verb:'do',act:'formPact',tgt:{type:'pactkind',kind:'expedition'},cond:{type:'always'}}},
    pactOutgroup:{label:'Buscar pactos de agressão contra outsiders',c:{verb:'do',act:'formPact',tgt:{type:'pactkind',kind:'outgroup'},cond:{type:'always'}}},
    pactBoycott:{label:'Buscar pactos de boicote contra outsiders',c:{verb:'do',act:'formPact',tgt:{type:'pactkind',kind:'boycott'},cond:{type:'always'}}},
    pactAny:{label:'Buscar algum pacto mutuamente aceitável',c:{verb:'do',act:'formPact',tgt:{type:'pactkind'},cond:{type:'always'}}},
    nofundraid:{label:'Não saquear fundos comuns',c:{verb:'not',act:'raid',tgt:{type:'kind',kind:'fund'},cond:{type:'always'}}},
    replant:{label:'Quem derruba árvore planta outra',c:{verb:'do',act:'plantTree',tgt:{type:'any'},cond:{type:'cut'}}},
    lowfish:{label:'Não pescar em cardume quase esgotado',c:{verb:'not',act:'extract',tgt:{type:'low',res:'p'},cond:{type:'always'}}},
    // ---- Espelhos: para cada proibição, a obrigação de fazer exatamente a mesma ação. Nenhuma é favorecida: cada uma só vale se alguém a adota. ----
    assaultKin:{label:'Agredir gente do próprio grupo',c:{verb:'do',act:'assault',tgt:{type:'ingroup'},cond:{type:'always'}}},
    raidKin:{label:'Roubar abrigos e pessoas do próprio grupo',c:{verb:'do',act:'raid',tgt:{type:'ingroup'},cond:{type:'always'}}},
    fundraid:{label:'Saquear fundos comuns',c:{verb:'do',act:'raid',tgt:{type:'kind',kind:'fund'},cond:{type:'always'}}},
    fishlow:{label:'Pescar em cardume quase esgotado',c:{verb:'do',act:'extract',tgt:{type:'low',res:'p'},cond:{type:'always'}}},
    drain:{label:'Tirar de cardumes, juncais e trigais quase esgotados',c:{verb:'do',act:'extract',tgt:{type:'low'},cond:{type:'always'}}},
    setfire:{label:'Atear fogo à mata',c:{verb:'do',act:'burn',tgt:{type:'any'},cond:{type:'always'}}},
    burnkin:{label:'Atear fogo a bens e lavouras do próprio grupo',c:{verb:'do',act:'burn',tgt:{type:'ingroup'},cond:{type:'always'}}},
    unattended:{label:'Acender fogueira sem ninguém por perto',c:{verb:'do',act:'buildfire',tgt:{type:'any'},cond:{join:'all',items:[{f:'gente120',cmp:'==',v:0}]}}},
    stoneless:{label:'Acender fogueira sem pedra para cercá-la',c:{verb:'do',act:'buildfire',tgt:{type:'any'},cond:{join:'all',items:[{f:'pedra',cmp:'<',v:1}]}}},
    burndry:{label:'Atear fogo mesmo em tempo de seca',c:{verb:'do',act:'burn',tgt:{type:'any'},cond:{join:'all',items:[{f:'seca',cmp:'>',v:.6}]}}},
    brawl:{label:'Brigar perto do lugar das trocas',c:{verb:'do',act:'assault',tgt:{type:'any'},cond:{type:'always',join:'all',items:[{f:'distancia',arg:'fundo',cmp:'<',v:160}]}}}
  };
  // Acordos sobre caverna (CV-3, Issue #553; SPEC cavernas 3.4): 'others' é a caverna que outra pessoa reivindica. Nenhuma vale de partida.
  for(const [p,m,act,tipo,np,mp] of [
    ['nocavetake','cavetake','cavePickup','others','Não pegar o que outro guardou na caverna','Pegar o que outro guardou na caverna'],
    ['nocavesettle','cavesettle','settle','others','Não tomar vaga na caverna de outro','Tomar vaga na caverna de outro'],
    ['nocaveseal','caveseal','tampar','any','Não tampar caverna','Tampar caverna'],
    ['nocavemine','cavemine','mineCave','others','Não minerar na caverna de outro','Minerar na caverna de outro']]){
    NORMS[p]={label:np,c:{verb:'not',act,tgt:{type:tipo},cond:{type:'always'}}};NORMS[m]={label:mp,c:{verb:'do',act,tgt:{type:tipo},cond:{type:'always'}}};
  }
  NORMS.caveshore={label:'Escorar a galeria que se usa',c:{verb:'do',act:'escorar',tgt:{type:'any'},cond:{type:'always'}}};
  NORMS.beartrap={label:'Armar armadilha de urso',c:{verb:'do',act:'armarUrso',tgt:{type:'any'},cond:{type:'always'}}};
  NORMS.nobeartrap={label:'Não armar armadilha de urso',c:{verb:'not',act:'armarUrso',tgt:{type:'any'},cond:{type:'always'}}};
  NORMS.cavehost={label:'Dar pouso a quem não tem onde dormir',c:{verb:'do',act:'hospedar',tgt:{type:'any'},cond:{type:'always'}}};
  NORMS.nocavehost={label:'Não dar pouso a ninguém de fora',c:{verb:'not',act:'hospedar',tgt:{type:'any'},cond:{type:'always'}}};
  NORMS.caveunblock={label:'Desobstruir a caverna que foi tampada',c:{verb:'do',act:'cavar',tgt:{type:'any'},cond:{type:'always'}}};
  // Cada proibição (ou regra de recusa) e a obrigação que faz o contrário. Vale para normas e para pactos (veja designs).
  // Os espelhos que não são cláusulas de conduta (trespass, open, exogamy, pardon, teach) têm efeito próprio em social.js e polity.js.
  const MIRROR={
    noassault:'assaultKin',peace:'assaultKin',nosteal:'raidKin',nooutgroupraid:'raidOutsiders',nooutgroupassault:'fightOutsiders',nofundraid:'fundraid',
    lowfish:'fishlow',quota:'drain',nofire:'setfire',market:'brawl',respect:'trespass',exclusive:'open',endogamy:'exogamy',boycott:'pardon',secret:'teach',
    noclaimself:'claimself',nogclaim:'gclaim',grespect:'guse',noflagpull:'flagpull',noburnkin:'burnkin',noburndry:'burndry',nounattended:'unattended',nostoneless:'stoneless',
    nocavetake:'cavetake',nocavesettle:'cavesettle',nocaveseal:'caveseal',nocavemine:'cavemine',nobeartrap:'beartrap',nocavehost:'cavehost'
  };
  const PRACTICE=['assaultKin','raidKin','fundraid','fishlow','drain','setfire','brawl','burnkin','burndry','unattended','stoneless','cavetake','cavesettle','caveseal','cavemine'];
  for(const k of [...PRACTICE,'nocavetake','nocavesettle','nocaveseal','nocavemine','caveunblock','caveshore','beartrap','nobeartrap','cavehost','nocavehost'])if(typeof Social!=='undefined'&&!Social.RULES[k])Social.RULES[k]={label:()=>NORMS[k].label};
  // ---------- Notícias ----------
  // ADICO de 7 campos (SPEC §10): Attribute=actorRole, Deontic=verb, aIm=act, Condition=cond, Or else=orElse, mais proof (como a quebra se prova) e excuse
  // (força maior). Cláusula sem esses campos se comporta como antes. cfg.adico=0 desliga; cfg.adicoExcuse=1 (padrão 0) deriva a escusa de fome para
  // proibições de tomar, sem campo escrito: quem está faminto e sem comida não é tratado como infrator.
  // excuse: 'fome' (energia baixa e sem comida), 'perigo' (ameaça perto), 'doenca'. proof: 'testemunha' (só vale se alguém desperto viu), 'registro' (sempre vale).
  const hungry=(s,a)=>a.energy<35&&s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock)<1;
  function excused(s,a,c){
    if(s.cfg.adico===0)return false;
    let ex=c.excuse;
    if(!ex&&s.cfg.adicoExcuse===1&&c.verb==='not'&&['raid','gather','hunt','slaughter'].includes(c.act))ex='fome';
    if(!ex)return false;
    return ex==='fome'?hungry(s,a):ex==='perigo'?(a.danger||0)>.5:ex==='doenca'?typeof Health!=='undefined'&&Health.doente(a):ex==='guerra'?!!(typeof Polity!=='undefined'&&Polity.warOf?.(s,a)):false;
  }
  function proven(s,a,c,place){
    if(s.cfg.adico===0)return true;
    // Perícia factual (SPEC §27.4): acusação de fogo criminoso exige testemunha ou vestígio; sem testemunha e sob seca forte, presume-se desastre natural.
    if(c.proof==='pericia'){
      if(s.agents.some(b=>b!==a&&!b.dead&&b.task?.kind!=='sleep'&&dist(b,place)<170))return true;
      return (s.dryAt?.(place)||0)<.8;
    }
    if(c.proof!=='testemunha')return true;
    return s.agents.some(b=>b!==a&&!b.dead&&b.task?.kind!=='sleep'&&dist(b,place)<170);
  }
  // Or else em 4 níveis: 1 reputação (já ocorre), 2 multa em comida ao parceiro, 3 rompe o pacto, 4 rancor forte do parceiro.
  function orElse(s,a,c,p,partner){
    const o=c.orElse;if(s.cfg.adico===0||!o||typeof o!=='object')return;
    const t=s.tot??={};t.adicoOrElse=(t.adicoOrElse||0)+1;
    if(o.tier>=2&&partner){
      let due=o.fine??.3;
      for(const k of s.econ.FOOD){if(due<=1e-9)break;const n=s.econ.give(a,partner,k,Math.min(due,a.stock[k]||0));due-=n;t.adicoFine=(t.adicoFine||0)+n}
    }
    if(o.tier>=3&&p)p.until=Math.min(p.until,s.frame/FPM);
    if(o.tier>=4&&partner)Social.grudge(partner,a.id,1);
  }
  function witness(s,actor,victim,kind,place,extra=''){
    const fact={kind,actor:actor.id,victim:victim?.id??null,frame:s.frame,x:place.x,y:place.y,extra};
    for(const b of s.agents){
      if(b===actor||b===victim||abs(b.x-place.x)>170||dist(b,place)>170||b.task?.kind==='sleep')continue;
      remember(b,fact,1);
      if(typeof CombateVisual!=='undefined')CombateVisual.witness(s,b,actor,kind);
      // O que se vê muda a opinião sobre quem age, conforme o julgamento de quem vê.
      let deserved=kind==='defense'||victim&&(Social.cheater(b,victim.id)||(b.grudge.get(victim.id)||0)>.8);
      if(victim&&kind==='raid'){
        const favorsVictim=b.group>=0&&victim.group===b.group&&actor.group!==b.group;
        const favorsActor=b.group>=0&&actor.group===b.group&&victim.group!==b.group&&Life.estrangement(b,victim)>.55;
        if(favorsVictim)deserved=false;else if(favorsActor)deserved=true;
      }
      Social.observe(s,b,actor.id,deserved,deserved?.4:.7);
      if(victim&&(Life.kin(b,victim)||(b.ties.get(victim.id)||0)>.8))Social.grudge(b,actor.id,.5);
    }
  }
  function remember(b,fact,trust){
    b.news??=[];
    if(b.news.some(f=>f.frame===fact.frame&&f.actor===fact.actor&&f.kind===fact.kind))return;
    b.news.push({...fact,trust});if(b.news.length>10)b.news.shift();
  }
  // Repassar notícias numa conversa: o ouvinte acredita conforme confia em quem conta e entende a língua.
  function share(s,a,b){
    for(const [src,dst] of [[a,b],[b,a]]){
      if(!src.news?.length)continue;
      const lang=typeof Lang!=='undefined'?Lang.intel(src,dst):1;
      const w=Social.rel(dst,src.id)*lang;
      for(const f of src.news.slice(-3)){
        if(f.actor===dst.id||s.frame-f.frame>12*FPM)continue;
        if(s.rng()>w)continue;
        remember(dst,f,f.trust*w);
        const v=f.victim!=null?s.all[f.victim]:null;
        const deserved=v&&Social.cheater(dst,v.id);
        Social.observe(s,dst,f.actor,!!deserved,.35*f.trust*w);
        if(v&&(Life.kin(dst,v)||(dst.ties.get(v.id)||0)>.8))Social.grudge(dst,f.actor,.3*w);
        s.acc.news=(s.acc.news||0)+1;
      }
    }
  }
  // ---------- Ataques recentes (para as condições) ----------
  function attacked(s,by,victim,place){
    (s.attacks??=[]).push({by:by.id,victim:victim.id,group:victim.group,frame:s.frame,x:place.x,y:place.y});
    if(typeof Estado!=='undefined')Estado.note(s,by,victim,'assault',0);
    if(s.attacks.length>80)s.attacks.shift();
  }
  const recent=s=>(s.attacks||[]).filter(x=>s.frame-x.frame<3*FPM);
  // Quem são os "protegidos" de uma cláusula: parentes, o grupo, o outro lado do pacto.
  function protectedBy(s,a,of,ctx){
    if(of==='kin')return v=>Life.kin(a,v);
    if(of==='group')return v=>a.group>=0&&v.group===a.group&&v!==a;
    if(of==='partner'&&ctx){const p=ctx.pact,side=ctx.side==='a'?'b':'a';return v=>Social.sideOf(p,v)===side}
    if(typeof of==='number')return v=>v.id===of;
    return ()=>false;
  }
  function attackersOf(s,a,of,ctx){
    const isP=protectedBy(s,a,of,ctx),out=new Set();
    for(const x of recent(s)){const v=s.all[x.victim];if(v&&!v.dead&&isP(v)&&x.by!==a.id)out.add(x.by)}
    return out;
  }
  function condActive(s,a,c,ctx){
    if(c.cond?.items?.length&&!Cond.test(s,a,c.cond))return false;
    const k=c.cond?.type||'always';
    switch(k){
      case 'always':return true;
      case 'need':return hungry(s,a); // permissão a quem passa fome (#527)
      case 'attacked':return attackersOf(s,a,c.cond.of,ctx).size>0;
      case 'war':return typeof Polity!=='undefined'&&!!Polity.warOf(s,a);
      case 'night':return Life.isNight(s);
      case 'day':return !Life.isNight(s);
      case 'hungry':{const v=s.all[c.cond.who];return v&&!v.dead&&v.energy<40}
      case 'cut':return (a.cutDebt||0)>.5;
      case 'fire':return s.fires.length>0;
      case 'ill':{const v=s.all[c.cond.who];return !!v&&!v.dead&&typeof Doentes!=='undefined'&&Doentes.doente(v)}
    }
    return false;
  }
  // ---------- Correspondência entre cláusula e ação ----------
  function ownerId(s,site){
    if(!site)return null;
    if(site.kind==='agent')return site.id;
    if(site.kind==='cave')return site.owner?.id??null;
    const o=Social.owner(s,site);return o?o.id:null;
  }
  function matchTarget(s,a,c,site,ctx){
    const t=c.tgt||{type:'any'};
    if(typeof Doentes!=='undefined'){const r=Doentes.target(s,a,t,site);if(r!==undefined)return r}
    if(t.type==='any')return true;
    if(t.type==='doctrine')return typeof Faccoes!=='undefined'&&Faccoes.affiliation(a)===t.id;
    const oid=ownerId(s,site),ow=oid!=null?s.all[oid]:null;
    switch(t.type){
      case 'agent':return oid===t.id;
      case 'others':return !!ow&&ow!==a;
      case 'group':return (ow&&ow.group===t.id)||(site?.kind==='fund'&&site.group===t.id);
      case 'obj':return site&&site.uid===t.uid;
      case 'area':{const o=s.objects.get(t.uid);return o&&site&&dist(o,site)<(t.r||120)}
      case 'kind':return site?.kind===t.kind;
      case 'heredit':return typeof Heredit!=='undefined'&&Heredit.target(s,a,t,ow);
      case 'ingroup':return a.group>=0&&((ow&&ow.group===a.group&&ow!==a)||(site?.kind==='fund'&&site.group===a.group));
      case 'outsider':case 'notingroup':return !!ow&&(a.group<0||ow.group!==a.group);
      case 'ungrouped':return !!ow&&ow.group<0;
      case 'stranger':return !!ow&&Life.estrangement(a,ow)>=.55;
      case 'rulebreaker':{
        // Infrator reconhecido: além de quem age, ao menos dois do próprio grupo o têm por trapaceiro.
        if(!ow||ow===a||!Social.cheater(a,ow.id))return false;
        if(a.group<0)return true;
        let n=0;for(const x of s.agents)if(x!==a&&x!==ow&&x.group===a.group&&Social.cheater(x,ow.id)&&++n>=2)return true;
        return false;
      }
      case 'attacker':return oid!=null&&attackersOf(s,a,t.of,ctx).has(oid);
      case 'low':return site?.kind==='deposit'&&(!t.res||site.res===t.res)&&site.stock<site.max*.35;
    }
    // Alvos de reivindicação por grupo (claims.js).
    if(typeof FogoGuerra!=='undefined'){const r=FogoGuerra.target(s,a,t,site);if(r!==undefined)return r}
    if(typeof Claims!=='undefined'){const r=Claims.target(s,a,t,site);if(r!==undefined)return r}
    if(typeof Lands!=='undefined'){const r=Lands.target(s,a,t,site);if(r!==undefined)return r}
    return false;
  }
  // 'use' (de claims.js) vale para qualquer ação que tira algo de um recurso.
  const actMatches=(c,kind)=>c.act===kind||FAMILY[c.act]?.has(kind)||c.act==='execute'&&kind==='assault'||(c.act==='use'&&typeof Claims!=='undefined'&&Claims.USE.has(kind));
  // ---------- Itens ativos para um agente ----------
  function items(s,a){
    const out=[];
    for(const p of s.pacts){
      const side=Social.sideOf(p,a);if(!side)continue;
      const list=side==='a'?p.ta:p.tb;
      for(const c of list){
        if(c.verb!=='do'&&c.verb!=='not')continue;
        if(c.done)continue;
        const partner=Social.repOf(s,p,side==='a'?'b':'a');
        // O que está em jogo ao descumprir: a pressão social, o laço com o parceiro e o que se perde se o pacto acabar
        // (o valor que o outro lado ainda daria pelo tempo que resta: sombra do futuro).
        const rest=max(0,p.until-s.frame/FPM),other=side==='a'?p.tb:p.ta;
        const future=(partner?min(1.2,.045*min(20,rest)*other.reduce((v,o)=>v+(o.verb==='do'||o.verb==='not'?.8:.5),0)):0)*(typeof Regras!=='undefined'?Regras.patience(s,a):1);
        let stake=s.cfg.pressure*(.35+.6*(partner?Social.rel(a,partner.id):.5))+.25*min(2,a.ties.get(partner?.id)||0)+(p.ga!=null||p.gb!=null?.25:0)+future+(p.reg&&s.cfg.registro!==0?.4:0)+.2*ProvaEscrita.strength(s,p);
        if((p.ea||p.eb)&&typeof Entes!=='undefined')stake*=Entes.binding(s,p,side,a); // mandato do ente (#149)
        out.push({c,ctx:{pact:p,side},stake,partner});
      }
    }
    const pode=[];
    for(const r of s.rules){
      const n=normOf(r);if(!n||!Social.applies(r,a))continue;
      if(n.c.verb==='may'){pode.push(r.cond?{...n.c,cond:r.cond}:n.c);continue} // permissão: não é dever, só abre exceção à proibição
      if(typeof Faccoes!=='undefined'&&Faccoes.overruled(s,a,r))continue;
      // Pressão social, na medida em que a pessoa tem a regra por real (#579), mais o peso interno da norma (culpa, vergonha), que existe mesmo sem ninguém olhando.
      out.push({c:r.cond?{...n.c,cond:r.cond}:n.c,ctx:{rule:r},stake:(s.cfg.pressure*(.25+.6*(r.opinion??.55))*(typeof Reify!=='undefined'?Reify.peso(s,a,r):1)+(typeof Regras!=='undefined'?Regras.guilt(s,a,r):0))*(typeof Regras!=='undefined'?Regras.conditional(s,a):1)});
    }
    // Exceção (may): enquanto a condição vale, a proibição do mesmo ato não se aplica a quem decide.
    if(pode.length)return out.filter(it=>!(it.ctx.rule&&it.c.verb==='not'&&pode.some(m=>m.act===it.c.act&&condActive(s,a,m,it.ctx))));
    return out;
  }
  // Ajuste do valor de uma opção pelas obrigações e proibições que valem para quem decide.
  function adjust(s,a,list,o){
    let d=0;
    for(const it of list){
      const c=it.c;if(!actMatches(c,o.kind))continue;
      if(c.actorRole&&!Social.role(a,c.actorRole))continue;
      if(!matchTarget(s,a,c,o.site,it.ctx))continue;
      // Proibição e obrigação valem só quando a condição vale (inclusive as de especialidade e as combinadas).
      if(c.verb==='not'){if(condActive(s,a,c,it.ctx)){
        const observed=it.ctx.rule&&s.cfg.opportunityCost!==0&&typeof Oportunidade!=='undefined';
        d-=(it.stake+(observed?0:.22*s.cfg.punishment))*(1.1-.5*a.social.betray);
        if(observed&&!excused(s,a,c))d-=Oportunidade.penalty(s,a,it.ctx.rule);
      }}
      else if(condActive(s,a,c,it.ctx))d+=it.stake*(1.25-.5*a.social.betray);
    }
    return d;
  }
  // ---------- Opções: agredir sem roubar e cumprir obrigações ----------
  function options(s,a,ctx,list){
    if(!Life.canFight(a)||a.pregnant)return;
    const cands=new Map();
    const want=(b,why,v,clause=null)=>{if(!b||b===a||b.dead||!b.adult&&why!=='duty')return;const x=cands.get(b.id);if(!x||x.v<v)cands.set(b.id,{b,why,v,clause})};
    // Rancor: revide pessoal.
    // O valor do revide: acertar a conta (rancor) e dissuadir novas ofensas (quanto mais a pessoa já sofreu, mais vale mostrar que revida).
    for(const [j,w] of a.grudge){if(w<.6)continue;const b=s.all[j];if(b&&dist(a,b)<420)want(b,'grudge',(.5*min(4,w)+.25*min(2,a.victimized||0)+.2*min(2,a.threat||0))*(.55+.7*a.boldness)*(typeof Moral!=='undefined'?Moral.revengeFactor(s,a):1))}
    // Guerra: inimigos próximos.
    const w=typeof Polity!=='undefined'?Polity.warOf(s,a):null;
    if(w){const enemy=a.group===w.a?w.b:w.a;for(const b of s.agents)if(b.group===enemy&&b.adult&&dist(a,b)<380)want(b,'war',.6*(s.cfg.war??1))}
    // Obrigações de agredir alguém (pactos, normas de revide e defesa).
    for(const it of list){
      const c=it.c;if(c.verb!=='do'||!['assault','execute'].includes(c.act)||!condActive(s,a,c,it.ctx)||c.actorRole&&!Social.role(a,c.actorRole))continue;
      // O valor de cumprir já entra pelo ajuste da obrigação (Conduct.adjust); aqui só a opção passa a existir.
      if(c.tgt.type==='agent')want(s.all[c.tgt.id],'duty',.1,c);
      else if(c.tgt.type==='attacker')for(const id of attackersOf(s,a,c.tgt.of,it.ctx))want(s.all[id],'duty',.1,c);
      else if(c.tgt.type==='group'){for(const b of s.agents)if(b.group===c.tgt.id&&b.adult&&dist(a,b)<380)want(b,'duty',.1,c)}
      else if(c.tgt.type==='heredit'){for(const b of s.agents)if(!b.dead&&dist(a,b)<380&&matchTarget(s,a,c,b,it.ctx))want(b,'duty',.1,c)}
      else if(['outsider','notingroup','ungrouped','stranger','rulebreaker','ingroup'].includes(c.tgt.type)){for(const b of s.agents)if(b.adult&&b!==a&&dist(a,b)<380&&matchTarget(s,a,c,b,it.ctx))want(b,'duty',.1,c)}
    }
    // Rival por parceria: ciúme de quem se deita com quem está unido a si.
    const ex=Social.exclusivePartner(s,a);
    if(ex!=null){const p=s.all[ex];if(p)for(const [j,f] of p.mates||[])if(j!==a.id&&s.frame-f<5*FPM)want(s.all[j],'jealous',.35*(a.cul[4]+.2)*(.5+a.boldness))}
    for(let {b,why,v,clause} of cands.values()){
      if(clause?.actorRole&&!Social.role(a,clause.actorRole))continue;
      const d=dist(a,b);if(d>450)continue;
      const pa=a.strength*(1+.35*s.econ.toolTier(a,'spear')),pb=b.strength*(1+.35*s.econ.toolTier(b,'spear'))*(Life.isNight(s)?.8:1);
      const allies=s.agents.filter(x=>x!==b&&x.adult&&x.group>=0&&x.group===b.group&&dist(x,b)<90).length;
      const chance=pa/(pa+pb*(1+.4*allies)+.1);
      const risk=(1-chance)*(.35+.5*pb)*(1.2-a.boldness*.5);
      // Quem vê julga: revide contra quem ofendeu e cumprimento de obrigação pesam menos que agressão gratuita.
      let legit=why==='duty'?.3:why==='war'?.35:why==='grudge'?(Social.cheater(a,b.id)?.35:.55):1;
      // Sanção coletiva: quando muitos dos que conhecem o alvo guardam rancor dele ou o têm por trapaceiro,
      // punir deixa de ser visto como agressão e passa a ser visto como justiça (Boehm, Ostrom).
      let judges=0,agree=0;
      for(const x of s.agents){if(x===a||x===b||!x.adult||dist(x,b)>320)continue;judges++;if((x.grudge.get(b.id)||0)>.5||Social.cheater(x,b.id))agree++}
      const consensus=judges>=3?agree/judges:0;
      legit*=1-.8*clamp((consensus-.15)/.45);
      if(consensus>.3)v+=.25*consensus;
      const pen=Social.raidCost(s,a,b,b)*.8*legit;
      const val=v*(.4+chance)+chance*.2-risk*.6-pen-ctx.work(.4,.4)-ctx.travel(b);
      ctx.consider({kind:'assault',site:b,t:.4,why,aim:true,lethal:clause?.act==='execute'},val);
    }
  }
  function finish(s,a,t){
    const v=t.site;
    if(v.dead||dist(a,v)>(typeof ArmasDistancia!=='undefined'?ArmasDistancia.meleeRange(s,a,t,80):80)){a.detail=v.dead?'O alvo já tinha morrido.':v.name+' escapou.';return 0}
    fight(s,a,v,t.why,t.lethal);
    if(t.why!=='defense')Social.raided(s,a,v,v,0);
    if(t.why==='grudge')a.grudge.set(v.id,(a.grudge.get(v.id)||0)*.4);
    return 1;
  }
  const WHY={defense:' em defesa propria',grudge:' por vingança',war:' na guerra',duty:' cumprindo o que prometeu',jealous:' por ciúme',theft:' ao ser pego roubando'};
  // Uma briga: força, armas e quem está junto decidem; quem perde se fere, às vezes morre.
  function fight(s,a,v,why,lethal=false){
    s.acc.assaults=(s.acc.assaults||0)+1;s.violence??={assaults:0,deaths:0,why:{}};s.violence.assaults++;s.violence.why[why]=(s.violence.why[why]||0)+1;
    const pa=a.strength*(1+.35*s.econ.toolTier(a,'spear'))*(1+.28*(1-Math.exp(-(a.exp?.violence||0)/6))),pb=v.strength*(1+.35*s.econ.toolTier(v,'spear'))*(1+.28*(1-Math.exp(-(v.exp?.violence||0)/6)));
    const helpers=s.agents.filter(x=>x!==v&&x!==a&&x.adult&&!x.dead&&dist(x,v)<70&&(Life.kin(x,v)||(x.group>=0&&x.group===v.group))).length;
    const chao=typeof LutaLugar!=='undefined'?LutaLugar.fator(s,a,v,true):1; // altura e tocaia (MV-41)
    const win=s.rng()<chao*pa/(chao*pa+pb*(1+.4*helpers)+.1);
    attacked(s,a,v,v);
    if(typeof Combate!=='undefined')Combate.noteHit(s,v,a);
    if(win){
      const dmg=(10+18*s.rng())*a.strength*(1+.4*s.econ.toolTier(a,'spear'))*(lethal?3:1);
      Life.hurt(s,v,dmg,'agressão',a,{combatReason:why});v.threat+=1;
      if(typeof Combate!=='undefined')Combate.noteStrike(s,a,v,dmg);
      if(v.dead)s.violence.deaths++;
      a.detail='Agrediu '+v.name+(v.dead?', que morreu.':'.');
      s.emit('attack',a.id,a.name+' agrediu '+v.name+(WHY[why]||'')+'.',dmg);
    }else{
      const dmg=(6+14*s.rng())*v.strength*(1+.4*s.econ.toolTier(v,'spear'))*(1+.3*helpers);
      if(typeof CombateVisual!=='undefined')CombateVisual.miss(s,a,v,why,'agressão');
      Life.hurt(s,a,dmg,'agressão',v,{combatReason:why});
      if(typeof Combate!=='undefined'){Combate.noteHit(s,a,v);Combate.noteStrike(s,v,a,dmg)}
      a.detail='Tentou agredir '+v.name+' e levou a pior.';
      s.emit('attack',a.id,a.name+' atacou '+v.name+(WHY[why]||'')+' e foi repelido'+(helpers?' por quem estava junto':'')+'.',dmg);
    }
    witness(s,a,v,why==='defense'?'defense':'assault',v);
    a.energy=max(0,a.energy-5);
    return win;
  }
  // Reação na hora: quem vê alguém roubando o que é seu pode partir para cima.
  // Decide comparando o que foi levado e o rancor com o risco de apanhar e o que os outros vão pensar.
  function caught(s,thief,victim,site,loot){
    if(!victim||victim===thief||victim.dead||!Life.canFight(victim)||victim.pregnant||victim.task?.kind==='sleep')return;
    if(dist(victim,site)>110)return;
    const fv=x=>x.strength*(1+.35*s.econ.toolTier(x,'spear'));
    const chance=fv(victim)/(fv(victim)+fv(thief)+.1);
    const V=victim.lastV||{};
    const lost=Object.entries(loot||{}).reduce((v,[k,q])=>v+q*(V[k]??.4),0);
    const anger=.45*lost+.3*min(3,victim.grudge.get(thief.id)||0)+.25*min(2,victim.victimized||0);
    const risk=(1-chance)*(.35+.5*fv(thief))*(1.2-victim.boldness*.5);
    // Defender o que é seu é visto como legítimo: a penalidade social é pequena.
    const pen=Social.raidCost(s,victim,thief,thief)*.15;
    if(anger*(.4+chance)*(.6+.6*victim.boldness)-risk*.6-pen>0){
      victim.detail='Pegou '+thief.name+' roubando e partiu para cima.';
      fight(s,victim,thief,'theft');
    }
  }
  // ---------- Base e Sacra (Gudeman; SPEC §18.3, §20.3) ----------
  // Patrimônio comum (fundo, casa de tabuletas) e bens rituais (templo, praça) são chaves de a.instBelief (reify.js). Tirar daí
  // à força é pior do que o valor do que se levou: quem trata a instituição como real (a.instBelief[chave].s) reage em
  // proporção a isso, abalando a confiança nela, guardando rancor do autor e passando o fato adiante. Quem não a tem por real
  // reage só pelo que perdeu (já tratado em witness/raid). Nada é fixo: o peso de cada um é a própria crença.
  function sacraKey(obj){
    if(!obj)return null;
    if(obj.kind==='sacra')return 'sacra:'+obj.uid;
    if(obj.kind==='fund')return 'fund:'+obj.id;
    if(obj.kind==='well'&&obj.uid)return 'well:'+obj.uid;
    if(obj.kind==='tablets')return 'house:'+obj.id;
    if(obj.kind==='temple')return 'temple:'+(obj.id??obj.uid??'0');
    if((obj.kind==='work'||obj.type==='praca')&&obj.done&&obj.collective!==false)return 'work:'+obj.id;
    return null;
  }
  function sacraViolation(s,actor,obj){
    const key=sacraKey(obj);if(!key||typeof Reify==='undefined')return 0;
    let n=0,total=0;
    for(const b of s.agents){
      if(b===actor||b.dead||!b.adult||dist(b,obj)>420)continue;
      const bel=b.instBelief?.[key]?.s||0;if(bel<.15)continue;
      Reify.shock(b,key);
      Social.grudge(b,actor.id,1.1*bel);
      Social.observe(s,b,actor.id,false,1.4*bel);
      total+=bel;n++;
    }
    if(n){
      const t=s.tot??={};t.sacraViol=(t.sacraViol||0)+1;t.sacraReact=(t.sacraReact||0)+total;
      s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:actor.id,text:actor.name+' tomou do que era de todos ('+n+' pessoas o tinham por real) e a confiança nisso caiu.'});
    }
    return total;
  }
  // ---------- Depois de cada ação: cumprimento e violação ----------
  function after(s,a,t,got){
    const list=a.conduct||items(s,a);
    if(t.kind==='raid'||t.kind==='assault'){
      const v=t.site.kind==='agent'?t.site:t.site.kind==='cave'?t.site.owner:null;
      if(t.kind==='raid'){witness(s,a,v,t.site.kind==='fund'?'fundraid':'raid',t.site);if(v&&!v.dead&&dist(v,t.site)<80)attacked(s,a,v,t.site);if(got>0&&!a.dead)caught(s,a,v,t.site,t.loot||{[t.r||'f']:got})}
      if(t.site.kind==='fund')for(const b of s.agents)if(b!==a&&b.fund===t.site.id&&dist(b,t.site)<250)Social.record(s,b,'nofundraid');
      if(t.site.kind==='fund'&&typeof Federacao!=='undefined')Federacao.raided(s,a,t.site,t.r||'f',got);
      if(got>0)sacraViolation(s,a,t.site);
      if(got>0&&t.why==='grudge'&&typeof Moral!=='undefined')Moral.sanction(s,a,v,'private');
      if(v&&v.group>=0&&v.group===a.group)for(const b of s.agents)if(b!==a&&b.group===a.group&&dist(b,a)<200)Social.record(s,b,t.kind==='raid'?'nosteal':'noassault');
    }
    // Uma entrega, um desconto (Issue #155, COORDENACAO_SOCIAL agenda #2): se a mesma transferência cumpre cláusulas de mais de um pacto
    // (a colheita prometida a um vizinho e a cota ao fundo, por exemplo), a quantidade física conta uma vez só e se divide entre elas.
    // Cada uma recebe 1/n do crédito. Uma cláusula de entrega única só se dá por cumprida quando as partes somam 1.
    // Cláusula com c.joint (os termos aceitam a mesma entrega para as duas) conta por inteiro. cfg.clausulaUnica=0 volta a contar cheio para todas.
    let share=1;
    if(got>0&&TRANSFER.has(t.kind)&&s.cfg.clausulaUnica!==0){
      let n=0;
      for(const it of list)if(it.ctx.pact&&it.c.verb==='do'&&!it.c.done&&!it.c.joint&&actMatches(it.c,t.kind)&&matchTarget(s,a,it.c,t.site,it.ctx)&&condActive(s,a,it.c,it.ctx))n++;
      if(n>1){share=1/n;const T=s.tot??={};T.clausulaDividida=(T.clausulaDividida||0)+1}
    }
    for(const it of list){
      const c=it.c;if(!actMatches(c,t.kind)||!matchTarget(s,a,c,t.site,it.ctx))continue;
      if(c.verb==='not'){
        if(!condActive(s,a,c,it.ctx))continue;
        if(c.actorRole&&!Social.role(a,c.actorRole))continue;
        if(excused(s,a,c)){const t=s.tot??={};t.adicoExcused=(t.adicoExcused||0)+1;continue}
        if(!proven(s,a,c,t.site||a)){const t=s.tot??={};t.adicoUnproven=(t.adicoUnproven||0)+1;continue}
        s.acc.violations++;
        const victimId=ownerId(s,t.site),victim=victimId!=null?s.all[victimId]:it.partner||null;
        if(it.ctx.pact){
          const p=it.ctx.pact;Social.settleClause(p,it.ctx.side,c,a.id,false);
          if(it.partner){Social.observe(s,it.partner,a.id,false,1.2);Social.grudge(it.partner,a.id,.6)}
          if(p.misses<=1)s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:a.id,text:a.name+' quebrou o compromisso de não '+ACTS[c.act]+' '+describeTarget(s,c.tgt,a)+'.'});
        }else if(it.ctx.rule){Social.tally(s,a,false,it.ctx.rule)}
        const tributeBefore=s.acc.flows.tribute||0;
        if(typeof Polity!=='undefined')Polity.offense(s,a,victim,t.site||a,{conduct:true});
        if(it.ctx.rule&&typeof Oportunidade!=='undefined')Oportunidade.observe(s,a,it.ctx.rule,t.site||a,(s.acc.flows.tribute||0)-tributeBefore);
        witness(s,a,victim,'breach',t.site,ACTS[c.act]);
        orElse(s,a,c,it.ctx.pact,it.partner);
      }else if(got>0&&condActive(s,a,c,it.ctx)){
        if(it.ctx.pact){
          const k=c.joint?1:share;
          const p=it.ctx.pact;p.last[it.ctx.side]=s.frame;Social.settleClause(p,it.ctx.side,c,typeof FogoGuerra!=='undefined'?FogoGuerra.responsible(s,p,it.ctx.side,c,a):a.id,true,(c.once?1:.5)*k);
          if(it.partner){Social.observe(s,it.partner,a.id,true,.9*k);Social.tie(a,it.partner,.2*k)}
          if(c.once){if(k<1)c.part=(c.part||0)+k;if(k>=1||c.part>=1-1e-9){c.done=true;p.until=min(p.until,s.frame/FPM+1)}}
        }else if(it.ctx.rule)Social.tally(s,a,true,it.ctx.rule);
        if(c.act==='assault'&&c.tgt.type==='attacker')Social.record(s,a,c.tgt.of==='kin'?'avenge':'defend');
        if(c.act==='plantTree')a.cutDebt=max(0,(a.cutDebt||0)-1);
      }
    }
    if(t.kind==='plantTree')Social.record(s,a,'replant');
    if(typeof Heredit!=='undefined')Heredit.observe(s,a,t);
    if(typeof Doentes!=='undefined')Doentes.after(s,a,t,got);
    if(got>0&&t.kind==='burn'&&t.motive==='attack'&&!t.warArson&&s.cfg.warFireReform!==0&&typeof FogoGuerra!=='undefined')FogoGuerra.observe(s,a,t);
    // Fazer o que a proibição espelhada proíbe, e ser visto fazendo, é como esse costume nasce: só se difunde se muitos o repetem.
    if(got>0||t.kind==='assault')for(const k of PRACTICE){
      const n=NORMS[k].c;
      // Só uma parte das vezes: um costume nasce de prática repetida e vista, não de um ato isolado (e agir sobre estoque baixo é comum na escassez).
      if(s.rng()<.25&&actMatches(n,t.kind)&&matchTarget(s,a,n,t.site,{})&&condActive(s,a,n,{}))Social.record(s,a,k);
    }
  }
  // Obrigações de fazer que não foram cumpridas a tempo.
  function minute(s,m){
    for(const p of s.pacts){
      if(!Social.isIndividual(p))continue;
      for(const side of ['a','b']){
        const list=side==='a'?p.ta:p.tb,who=s.all[side==='a'?p.a:p.b];if(!who||who.dead)continue;
        for(const c of list){
          // Cláusula composta cumprida na prática vira candidata a norma: quem a vê repetida adota o costume (diversidade de regras).
          if(c.sig&&s.rng()<.4&&!c.done&&p.misses<=1&&condActive(s,who,c,{pact:p,side}))Regras.composedUse(s,who,c);
          if(c.verb!=='do'||c.done)continue;
          if(c.act==='burn'&&typeof FogoGuerra!=='undefined'&&FogoGuerra.isFirePact(p.kind)&&!FogoGuerra.opportunity(s,who,c)){if(c.since)c.since[side]=null;continue}
          // Buscar pactos é esforço, não ato isolado: só falha quem passa muito tempo sem tentar nenhum (janela longa).
          if(c.act==='formPact'&&s.frame-p.last[side]<30*FPM&&s.frame-(p.frame||0)<30*FPM)continue;
          const ctx={pact:p,side},on=condActive(s,who,c,ctx);
          c.since??={};
          // Falhou quem deixou o prazo passar com a condição ativa, ou quem deixou a ocasião passar sem cumprir.
          const missedChance=!on&&c.since[side]!=null&&p.last[side]<c.since[side];
          if(!on&&!missedChance){c.since[side]=null;continue}
          if(on)c.since[side]??=s.frame;
          if(missedChance||s.frame-c.since[side]>(c.window||6)*FPM&&s.frame-p.last[side]>(c.window||6)*FPM){
            c.since[side]=on?s.frame:null;Social.settleClause(p,side,c,who.id,false,1);
            // Num mal-entendido, só quem acredita no pacto se sente traído.
            const partner=Social.binds(p,side==='a'?'b':'a')?Social.repOf(s,p,side==='a'?'b':'a'):null;
            if(partner){Social.observe(s,partner,who.id,false,1);Social.grudge(partner,who.id,.4)}
            s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:who.id,text:who.name+' não cumpriu a obrigação de '+(ACTS[c.act]+' '+describeTarget(s,c.tgt,who)).trim()+'.'});
          }
        }
      }
    }
    for(const a of s.agents){a.conduct=null;if(a.news)a.news=a.news.filter(f=>s.frame-f.frame<15*FPM)}
    m.assaults=s.acc.assaults||0;m.assaultsTotal=s.violence?.assaults||0;
  }
  // ---------- Desenhos de pacto com conduta ----------
  const D=(verb,act,tgt,cond={type:'always'},extra={})=>({verb,act,tgt,cond,frac:0,res:'all',...extra});
  function designs(s,a,b,C){
    const out=[];
    // Não roubar nem agredir o outro (e o que é dele).
    out.push({kind:'nosteal',make:()=>({ta:[D('not','raid',{type:'agent',id:b.id})],tb:[D('not','raid',{type:'agent',id:a.id})]})});
    // Defesa mútua: revidar contra quem atacar o outro.
    out.push({kind:'defense',make:()=>({ta:[D('do','assault',{type:'attacker',of:b.id},{type:'attacked',of:b.id},{window:3})],tb:[D('do','assault',{type:'attacker',of:a.id},{type:'attacked',of:a.id},{window:3})]})});
    // Proteção paga: um paga, o outro revida por ele.
    out.push({kind:'guardian',grid:true,make:(x)=>({ta:[C('give',x,{res:'all'})],tb:[D('do','assault',{type:'attacker',of:a.id},{type:'attacked',of:a.id},{window:3})]})});
    // Encomenda: um paga para que o outro agrida alguém de quem o primeiro guarda rancor.
    let foe=null,fw=1.2;for(const [j,w] of a.grudge){const x=s.all[j];if(x&&!x.dead&&w>fw&&j!==b.id&&!Life.kin(b,x)){fw=w;foe=x}}
    if(foe)out.push({kind:'hit',grid:true,target:foe.id,make:(x)=>({ta:[C('give',x,{res:'all'})],tb:[D('do','assault',{type:'agent',id:foe.id},{type:'always'},{window:6,once:true})]})});
    // Vingança conjunta contra quem os dois odeiam.
    const both=[...a.grudge.keys()].find(j=>(b.grudge.get(j)||0)>.8&&(a.grudge.get(j)||0)>.8&&s.all[j]&&!s.all[j].dead);
    if(both!=null)out.push({kind:'revenge',make:()=>({ta:[D('do','assault',{type:'agent',id:both},{type:'always'},{window:6,once:true})],tb:[D('do','assault',{type:'agent',id:both},{type:'always'},{window:6,once:true})]})});
    // Não saquear um fundo que os dois usam.
    const f=a.fund!=null&&a.fund===b.fund?s.world.funds[a.fund]:null;
    if(f?.built)out.push({kind:'fundpeace',make:()=>({ta:[D('not','raid',{type:'obj',uid:f.uid})],tb:[D('not','raid',{type:'obj',uid:f.uid})]})});
    if(typeof Claims!=='undefined')out.push(...Claims.designs(s,a,b,C));
    // Acesso à mata em troca de replantio.
    const grove=[...a.claims].map(u=>s.objects.get(u)).find(o=>o?.kind==='tree'&&!o.removed);
    if(grove&&dist(b,grove)<400)out.push({kind:'replant',make:()=>({ta:[C('grant',0,{obj:grove.uid})],tb:[D('do','plantTree',{type:'any'},{type:'cut'},{window:8})]})});
    // Trégua de pesca num cardume que os dois usam e que está baixo.
    const dep=s.world.deposits.find(d=>d.res==='p'&&(typeof Sombra!=='undefined'?(Sombra.low(s,a,d)||Sombra.low(s,b,d)):d.stock<d.max*.45)&&(a.usage.get(d.uid)||0)>.5&&(b.usage.get(d.uid)||0)>.5);
    if(dep)out.push({kind:'fishtruce',make:()=>({ta:[D('not','extract',{type:'obj',uid:dep.uid})],tb:[D('not','extract',{type:'obj',uid:dep.uid})]})});
    // ---- Espelhos dos pactos que proíbem: o mesmo ato, agora como dever dos dois lados ----
    // Obrigação de roubar um ao outro (espelho de não roubar nem agredir o outro).
    out.push({kind:'mutualraid',make:()=>({ta:[D('do','raid',{type:'agent',id:b.id},{type:'always'},{window:8})],tb:[D('do','raid',{type:'agent',id:a.id},{type:'always'},{window:8})]})});
    // Duelo: cada um se obriga a agredir o outro, uma vez (espelho de paz entre os dois).
    out.push({kind:'duel',make:()=>({ta:[D('do','assault',{type:'agent',id:b.id},{type:'always'},{window:6,once:true})],tb:[D('do','assault',{type:'agent',id:a.id},{type:'always'},{window:6,once:true})]})});
    // Saque conjunto do fundo que os dois usam (espelho de não saquear o fundo).
    if(f?.built)out.push({kind:'fundloot',make:()=>({ta:[D('do','raid',{type:'obj',uid:f.uid},{type:'always'},{window:8,once:true})],tb:[D('do','raid',{type:'obj',uid:f.uid},{type:'always'},{window:8,once:true})]})});
    // Pescar juntos num cardume que os dois usam (espelho da trégua de pesca).
    const shoal=s.world.deposits.find(d=>d.res==='p'&&(a.usage.get(d.uid)||0)>.5&&(b.usage.get(d.uid)||0)>.5);
    if(shoal)out.push({kind:'fishrush',make:()=>({ta:[D('do','extract',{type:'obj',uid:shoal.uid},{type:'always'},{window:8})],tb:[D('do','extract',{type:'obj',uid:shoal.uid},{type:'always'},{window:8})]})});
    // Queimada conjunta da mata em volta (espelho de não queimar a mata em volta um do outro).
    const wa=s.world.cellAt(a.cave.x,a.cave.y),wb=s.world.cellAt(b.cave.x,b.cave.y);
    if(s.fires.length||s.econ.toolTier(a,'torch')||s.econ.toolTier(b,'torch'))
      out.push({kind:'burnpact',make:()=>({ta:[D('do','burn',{type:'area',uid:wb.uid,r:200},{type:'always'},{window:10,once:true})],tb:[D('do','burn',{type:'area',uid:wa.uid,r:200},{type:'always'},{window:10,once:true})]})});
    // Expedição contra um grupo com que os dois têm rixa.
    const enemy=s.groups.find(g=>g.id!==a.group&&g.id!==b.group&&(s.feuds.get(Social.key2(a.group,g.id))||0)>1&&(b.group===a.group||(s.feuds.get(Social.key2(b.group,g.id))||0)>1));
    if(enemy)out.push({kind:'expedition',make:()=>({ta:[D('do','raid',{type:'group',id:enemy.id},{type:'always'},{window:8,once:true})],tb:[D('do','raid',{type:'group',id:enemy.id},{type:'always'},{window:8,once:true})]})});
    if(typeof FogoGuerra!=='undefined')out.push(...FogoGuerra.designs(s,a,b));
    return out;
  }
  // [custo para quem se obriga, benefício para o outro] por minuto.
  function value(s,actor,partner,c,Va,Vp){
    const wealth=x=>s.econ.quantity(x.stock)+s.econ.quantity(x.cave.stock);
    const fight=x=>x.strength*(1+.35*s.econ.toolTier(x,'spear'));
    if(typeof FogoGuerra!=='undefined'){const v=FogoGuerra.value(s,actor,partner,c);if(v)return v}
    if(typeof Claims!=='undefined'){const v=Claims.value(s,actor,partner,c,Va,Vp);if(v)return v}
    if(typeof Doentes!=='undefined'){const v=Doentes.value(s,actor,partner,c,Va,Vp);if(v)return v}
    if(c.verb==='not'){
      if(c.act==='raid'||c.act==='assault'){
        if(c.tgt.type==='agent'){const t=s.all[c.tgt.id];if(!t)return [0,0];
          return [.03+.2*actor.boldness*(1-actor.solidarity/2.5)*min(1.5,wealth(t)/12)+.15*min(2,actor.grudge.get(t.id)||0),.08+.3*min(1,partner.threat+(partner.danger||0))+.02*min(10,wealth(partner))]}
        if(c.tgt.type==='obj'){const o=s.objects.get(c.tgt.uid);return [.03+.15*actor.boldness,.12+.02*min(10,o?.stock?s.econ.quantity(o.stock):0)]} // árvore/rocha não têm estoque
        return [.05,.1];
      }
      if(c.act==='extract'){const o=s.objects.get(c.tgt.uid);const u=actor.usage.get(c.tgt.uid)||0;
        return [.05+.25*min(3,u)*(Va[o?.res]||.4),.1+.3*min(3,partner.usage.get(c.tgt.uid)||0)*(Vp[o?.res]||.4)*(o?1-o.stock/o.max:0)+.1*(partner.cul[3])]}
      return generic(c,partner);
    }
    if(c.act==='execute'){
      const t=c.tgt.type==='rulebreaker'?partner:null;
      return [.48+.42*(actor.boldness||.5)+.15*(actor.grudge?.size||0),.08+.3*(partner.threat||0)+.25*(t&&Social.cheater(actor,t.id)?1:0)];
    }
    if(c.act==='assault'){
      if(['outsider','notingroup','ungrouped','stranger'].includes(c.tgt.type)){
        const estranged=c.tgt.type==='stranger';
        const likelihood=clamp(.2+.25*(actor.boldness||.5)+.35*(actor.threat||0)+.25*(actor.danger||0));
        return [.28+.42*(actor.boldness||.5)+.2*fight(actor),.08+.25*likelihood+.18*(estranged?1:0)];
      }
      if(c.tgt.type==='attacker'){
        const p=c.cond?.of!=null?s.all[c.cond.of]:partner;
        const prob=min(1,(p?.threat||0)*.5+(p?.danger||0)*.4+.05);
        return [prob*(.2+.6/(fight(actor)+.3))*(1.3-actor.boldness*.5),prob*(.4+.6*fight(actor))+.05];
      }
      if(c.tgt.type==='agent'){const t=s.all[c.tgt.id];if(!t)return [0,0];
        return [.3+.5*fight(t)/(fight(actor)+.2)+(Life.kin(actor,t)?3:0)+.6*Social.rel(actor,t.id)*(actor.ties.get(t.id)?1:0)-.15*min(3,actor.grudge.get(t.id)||0),.15+.35*min(3,partner.grudge.get(t.id)||0)]}
    }
    if(c.act==='raid'&&['outsider','notingroup','ungrouped','stranger'].includes(c.tgt.type)){
      const hostility=clamp(.15+.25*(actor.boldness||.5)+.25*(actor.threat||0)+.2*(actor.grudge?.size||0));
      return [.22+.28*(actor.boldness||.5),.08+.3*hostility+.16*(c.tgt.type==='stranger'?1:0)];
    }
    if(c.act==='raid')return [.25+.3*(1-actor.boldness),.15+.15*min(3,(s.feuds.get(Social.key2(partner.group,c.tgt.id))||0))];
    if(c.act==='plantTree')return [.15+.2*(Va.f||.3)*.4,.12+.25*(Vp.w||.3)];
    return generic(c,partner);
  }
  // Obrigação ou proibição composta sobre uma ação qualquer: quanto mais condições juntas, mais rara a ocasião, menor o custo e o benefício esperados.
  function generic(c,partner){
    const n=typeof Cond!=='undefined'?Cond.leaves(c.cond):0,any=c.cond?.join==='any',freq=n?(any?min(1,.55+.15*n):1/(1+.7*(n-1))):1;
    const need=clamp(.2+.5*(1-min(1,partner.energy/100))+.2*min(1,(partner.threat||0)));
    if(!c.sig)return c.verb==='not'?[.04,.06]:[.1,.1];
    // Cláusula de ofício dá mais valor a quem recebe: é trabalho especializado que ele não faz.
    const spec=JSON.stringify(c.cond).includes('"oficio"')?1.35:1;
    const f=Math.sqrt(freq);
    return [(.05+.03*(c.verb==='do'?1:0))*f*(1+.3*(c.act==='guard'?1:0)),(.22+.4*need)*f*spec];
  }
  function pactPreference(s,a,b,kind){
    let value=0;
    for(const it of items(s,a)){
      const c=it.c;if(c.act!=='formPact'||!condActive(s,a,c,it.ctx))continue;
      const applies=c.tgt?.kind==null||c.tgt.kind===kind;
      if(applies)value+=(c.verb==='not'?-1:1)*it.stake;
    }
    return value;
  }
  function describeTarget(s,t,a){
    const nm=id=>s.all[id]?.name||'?';
    switch(t?.type){
      case 'agent':return nm(t.id)+' nem o que é seu';
      case 'group':return 'gente de '+Social.groupName(s,t.id);
      case 'doctrine':return 'da doutrina '+t.id;
      case 'obj':{const o=s.objects.get(t.uid);return o?.kind==='fund'?'o fundo '+(o.id+1):o?.kind==='deposit'?'no '+Nature.DEPOSITS[o.res].name+' combinado':'o lugar combinado'}
      case 'area':return 'perto do lugar combinado';
      case 'kind':return t.kind==='fund'?'fundos comuns':t.kind;
      case 'ingroup':return 'gente do próprio grupo';
      case 'outsider':return 'gente de fora';
      case 'notingroup':return 'quem não pertence ao seu grupo';
      case 'ungrouped':return 'quem não tem grupo';
      case 'stranger':return 'quem lhe parece culturalmente distante';
      case 'heredit':return t.of==='kids'?'os próprios filhos com doença de família':'quem tem doença de família';
      case 'rulebreaker':return 'quem você reconhece como infrator';
      case 'pactkind':return ({aid:'de ajuda mútua',peace:'de paz',guard:'de proteção',expedition:'de saque conjunto',outgroup:'de agressão contra outsiders',boycott:'de boicote contra outsiders'})[t.kind]||'de '+t.kind;
      case 'attacker':return 'quem atacar '+(t.of==='kin'?'um parente':t.of==='group'?'alguém do grupo':typeof t.of==='number'?nm(t.of):'o outro');
      case 'low':return 'cardumes quase esgotados';
    }
    if(typeof FogoGuerra!=='undefined'){const name=FogoGuerra.describeTarget(s,t);if(name)return name}
    if(typeof Claims!=='undefined')return Claims.describeTarget(s,t)||'';
    return '';
  }
  function describe(s,c,a){
    if(typeof Doentes!=='undefined'){const d=Doentes.describe(s,c);if(d)return d}
    const cond=c.cond?.items?.length?' quando '+Cond.text(c.cond):c.cond?.type==='attacked'?'':c.cond?.type==='cut'?' sempre que derrubar árvores':c.cond?.type==='war'?' durante a guerra':c.cond?.type==='night'?' à noite':'';
    if(c.verb==='not')return 'não '+(c.act==='raid'&&c.tgt.type==='agent'?'rouba nem agride':ACTS[c.act])+' '+describeTarget(s,c.tgt,a)+cond;
    if(c.act==='assault'&&c.tgt.type==='attacker')return 'revida contra '+describeTarget(s,c.tgt,a).replace(/^quem/,'quem');
    if(c.act==='assault'&&c.tgt.type==='agent')return 'agride '+(s.all[c.tgt.id]?.name||'?')+(c.once?' (uma vez)':'');
    if(c.act==='raid'&&c.tgt.type==='agent')return 'rouba '+(s.all[c.tgt.id]?.name||'?')+(c.once?' (uma vez)':'');
    if(c.act==='raid'&&c.tgt.type==='group')return 'saqueia '+describeTarget(s,c.tgt,a)+(c.once?' (uma expedição)':'');
    return ACTS[c.act]+' '+describeTarget(s,c.tgt,a)+cond;
  }
  function label(s,a,t){
    if(t.kind==='assault')return [(t.why==='defense'?'Defendendo-se de ':t.why==='war'?'Atacando o inimigo ':t.why==='duty'?'Cumprindo a promessa de atacar ':'Indo atacar ')+t.site.name,'raid'];
    return null;
  }
  const opposite=k=>MIRROR[k]||Object.keys(MIRROR).find(n=>MIRROR[n]===k)||null;
  return {languageLevel,pactLanguageLevel,canEncode,normLanguageLevel,sacraViolation,sacraKey,ACTS,NORMS,MIRROR,opposite,normOf,items,adjust,options,finish,after,minute,designs,value,pactPreference,describe,describeTarget,witness,share,attacked,label,matchTarget,condActive};
})();
