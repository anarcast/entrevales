/* Instituições que podem emergir, sem que nenhuma delas esteja escrita como regra pronta.
   Ostrom: quem flagra cobra multas graduadas e fica com elas; tolerância com quem passa fome; expulsão após reincidência.
   Sahlins: quem tem fartura oferece banquetes; quem come fica em dívida e retribui (centro que junta e redistribui).
   Graeber: dívidas de sangue saldadas com conchas e bens; a moeda nasce como reconhecimento de dívidas.
   Menger e Polanyi: bens duráveis muito aceitos nas trocas passam a valer como meio de pagamento; lugares de troca viram mercados.
   Myrdal: gente migra para onde prospera, o que reforça a prosperidade do lugar (causação cumulativa).
   Commons: regras que dizem o que se pode, deve ou não deve fazer valem num lugar (o fundo) e são votadas por quem o usa.
   Chayanov: quem tem mais bocas para alimentar aceita trabalhar mais.

   Autoridade: não existe um "líder" com poderes definidos. Cada pessoa acumula deferência a outras em domínios
   separados (guerra, fala, partilha, juízo, rito, ofício), conforme o que vê cada uma fazer bem. Em cada grupo e
   domínio, a distribuição dessa deferência e a cultura do grupo dizem como se decide: alguém decide sozinho,
   um conselho decide, todos votam, ou só vale o consenso. O que "liderar" significa varia de grupo para grupo. */
const Polity = (() => {
  'use strict';
  const {min,max,exp,sqrt,abs,floor,log1p}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const fmt=x=>x.toFixed(1).replace('.',',');
  const DOMAINS=['guerra','fala','partilha','juizo','rito','oficio'];
  const DOMAIN_TEXT={guerra:'guerra',fala:'falar pelo grupo',partilha:'partilha',juizo:'julgar disputas',rito:'rituais',oficio:'ofícios'};
  const MODE_TEXT={chefe:'uma pessoa decide',conselho:'um conselho decide',assembleia:'todos votam',consenso:'só por consenso',ninguem:'ninguém se destaca'};
  const LOCAL=['peace','market','nofire','fine','share','ritual','noassault','nosteal','nooutgroupraid','nooutgroupassault','nofundraid'];
  const LOCAL_TEXT={peace:'Não brigar perto do fundo',market:'Trocar em paz perto do fundo',nofire:'Não atear fogo perto do fundo',
    fine:'Quem descumpre algo perto do fundo paga multa',share:'Quem come no fundo divide com quem está lá',ritual:'Reunir-se no fundo ao entardecer',
    noassault:'Não agredir quem frequenta o fundo',nosteal:'Não roubar quem frequenta o fundo',nooutgroupraid:'Não saquear outsiders perto do fundo',nooutgroupassault:'Não agredir outsiders perto do fundo',nofundraid:'Não saquear o fundo comum'};
  const time=s=>s.frame/FPM;

  function init(s){
    s.pol={feasts:[],wars:[],blood:[],tradeCells:new Map(),markets:[],settlements:[],readings:[],warLog:[],
      fines:0,refused:0,expelled:0,feasts_n:0,migrations:0,paved:0,taught:0,wergeld:0,localVotes:0,nextLocal:0,serial:0};
    for(const a of s.agents)fields(a);
  }
  function fields(a){
    a.defer??=Object.fromEntries(DOMAINS.map(d=>[d,new Map()]));
    a.debtTo??=new Map();a.secret??=new Set();a.offenses??=0;a.ritualN??=0;a.lastRitualSeen??=-1;a.drudgery??=1;
    // Facilidade de aprender outras línguas e de aceitar hierarquias: características pessoais.
    return a;
  }
  const F=a=>a.defer?a:fields(a);
  function addDefer(a,b,d,w){
    if(!a||!b||a===b||a.dead||b.dead)return;F(a);
    // Quem valoriza a partilha resiste a concentrar deferência numa só pessoa.
    const m=a.defer[d];m.set(b.id,(m.get(b.id)||0)+w*(1.15-.5*a.cul[3]));
  }
  const G=(s,id)=>s.groups.find(g=>g.id===id)||null;
  const kinOrClose=(a,b)=>Life.kin(a,b)||(a.ties.get(b.id)||0)>1.2;
  const foodKeys=s=>s.econ.FOOD;
  function foodOf(s,a){let n=0;for(const k of foodKeys(s))n+=a.stock[k]+a.cave.stock[k];return n}
  // COORD. agenda #4 (Issue #157): fração da comida de quem oferece banquete que saiu do fundo comum nos últimos 10 min
  // (retiradas registradas em a.ledger[fundo].drawn). Banquete custeado pelo fundo não rende o prestígio privado
  // de um banquete pago pela família anfitriã. cfg.feastFundCredit=0 desliga (todo o banquete conta como dádiva do anfitrião).
  function fundShare(s,a,food){
    const k0=s.cfg.feastFundCredit??1;if(!(k0>0)||!(food>0)||!a.ledger)return 0;
    const since=s.frame-10*FPM,keys=foodKeys(s);let got=0;
    for(const z of a.ledger)if(z?.drawn)for(const k of keys)for(const d of z.drawn[k]||[])if(d.frame>=since)got+=d.qty;
    return k0*min(1,got/food);
  }
  function payFood(s,from,to,amt){
    let left=amt,paid=0;
    for(const k of foodKeys(s)){if(left<=EPS)break;const x=s.econ.use(from,k,left);to.stock[k]+=x;paid+=x;left-=x}
    return paid;
  }
  // Pagamento com o que a pessoa tiver: comida, depois conchas e bens aceitos como moeda.
  function payAny(s,from,to,amt){
    let paid=payFood(s,from,to,amt);
    if(paid<amt-EPS){
      const recipient=to.kind==='agent'?to:to.owner;
      const money=recipient?.exchangeLog?Estratos.views(s,recipient).filter(r=>r.liquid>.12&&!s.econ.FOOD.includes(r.k)).map(r=>r.k):[];
      for(const k of money){
        if(paid>=amt-EPS)break;
        const x=s.econ.use(from,k,(amt-paid)*1.2);to.stock[k]+=x;paid+=x/1.2;
      }
    }
    return paid;
  }

  // ---------- Governança ----------
  function hierarchy(a){return clamp(.3+.5*a.cul[4]-.45*(a.cul[3]-.5)+.15*(1-a.cul[5]))}
  function govern(s){
    for(const g of s.groups){
      const members=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead);
      if(!members.length)continue;
      const acc=members.reduce((v,a)=>v+hierarchy(a),0)/members.length;
      const share=members.reduce((v,a)=>v+a.cul[3],0)/members.length;
      g.gov={};g.hier=acc;
      for(const d of DOMAINS){
        const tot=new Map();let sum=0;
        for(const a of members){F(a);for(const [j,w] of a.defer[d]){const b=s.all[j];if(!b||b.dead||b.group!==g.id)continue;tot.set(j,(tot.get(j)||0)+w);sum+=w}}
        const ranked=[...tot.entries()].sort((x,y)=>y[1]-x[1]);
        const top=ranked[0]?.[1]||0,c=sum>0?top/sum:0;
        const strength=sum*sqrt(s.cfg.institutions??1)/members.length;
        let mode,holders=[];
        if(strength<.12){mode=share>.62&&members.length>=4?'consenso':'ninguem'}
        else if(c>.5&&acc>.45){mode='chefe';holders=[ranked[0][0]]}
        else if(c>.22&&ranked.length>=3&&acc>.3){mode='conselho';holders=ranked.slice(0,3).map(x=>x[0])}
        else mode=share>.62?'consenso':'assembleia';
        g.gov[d]={mode,holders,c,strength};
        if(typeof Faccoes!=='undefined')Faccoes.council(s,g,d,g.gov[d],ranked);
        if(typeof Cargos!=='undefined')Cargos.aplica(s,g,d,g.gov[d],ranked); // #528: prazo e destituição votados pelo grupo
      }
      // Quem fala pelo grupo nos acordos: quem recebe deferência nesse domínio; sem isso, quem tem mais prestígio.
      const fala=g.gov.fala;
      if(fala.holders.length){g.leader=fala.holders[0];g.speakerBy='deferência'}else g.speakerBy='prestígio';
    }
  }
  // Apuração conforme o modo do grupo naquele domínio.
  function tally(s,g,domain,yes,n,ballots){
    const gov=g?.gov?.[domain],mode=gov?.mode||'assembleia';
    if(s.visualOn&&ballots)for(const [id,sim] of ballots){const v=s.all[id];if(v&&!v.dead)s.visual('ato',{tipo:'voto',sim,de:id,em:id,x0:v.x,y0:v.y,x1:v.x,y1:v.y})}
    if(typeof DividaVoto!=='undefined')yes=DividaVoto.sway(s,g,yes,ballots);
    let ok;
    if(mode==='chefe'){const h=gov.holders[0];ok=ballots?.has(h)?ballots.get(h)&&yes>=n*.2:yes>=n*.5}
    else if(mode==='conselho'){const hs=gov.holders.filter(h=>ballots?.has(h));const y=hs.filter(h=>ballots.get(h)).length;ok=hs.length?y*2>hs.length&&yes>=n*.25:yes>=n*.5}
    else if(mode==='consenso')ok=yes>=n*.8;
    else ok=yes>=n*(typeof Regras!=='undefined'&&g?Regras.quorum(s,g):.5);
    if(typeof Cargos!=='undefined'&&g)ok=Cargos.veta(s,g,domain,yes,n,ok,mode); // #528: o grupo pode ter votado o veto da maioria
    if(typeof Regras!=='undefined'&&g&&n>0)Regras.voted(s,g,ok);
    return {yes,n,ok:n>0&&ok,mode};
  }
  // Quem exerce a autoridade num domínio; mortos e quem saiu do grupo não contam (o governo é recalculado só de minuto em minuto).
  const holderOf=(s,g,d)=>{const h=g?.gov?.[d];if(!h||!(h.mode==='chefe'||h.mode==='conselho'))return null;
    for(const id of h.holders){const x=s.all[id];if(x&&!x.dead&&x.group===g.id)return x}return null};

  // ---------- Normas locais dos fundos ----------
  function siteRule(s,kind,a){return s.rules.find(r=>r.kind===kind&&r.site!=null&&near(s,a,r.site))}
  function near(s,a,fid){const f=s.world.funds[fid];return f&&f.built&&dist(a,f)<(240+20*(f.shelter||0))}
  function localUtility(s,a,kind,f){
    const own=a.fund===f.id?1:.5;
    switch(kind){
      case 'peace':return own*(.05+.5*min(1,a.threat+(a.danger||0))+.25*a.cul[3]-.35*a.boldness*(1-a.solidarity/2)+.15*(f.attacks||0));
      case 'market':return own*(.04+.06*(s.pol.tradeCells.get(s.world.cellOf(f.x,f.y))||0)+.15*a.cul[5]-.1*a.boldness);
      case 'nofire':return own*(-.05+.4*min(1,[...a.claims].length/4)-.35*a.cul[1]+.2*(s.acc.fires>0?1:0)+(typeof Incendio!=='undefined'?Incendio.voteWeight(s,a):0));
      case 'fine':return own*(-.05+.3*min(1,(a.victimized||0))-.25*min(2,a.offenses)+.1*a.cul[4]);
      case 'share':return own*(.02+.45*(a.cul[3]-.45)+.3*(1-a.energy/100)-.12*min(3,foodOf(s,a)/5));
      case 'ritual':return own*(-.1+.5*a.cul[2]+.1*a.cul[1]);
      case 'noassault':return own*(.05+.45*min(1,a.threat+(a.danger||0))+.2*(a.victimized||0)-.3*a.boldness);
      case 'nosteal':return own*(.08+.35*min(1,a.victimized||0)+.15*a.grudge.size-.2*a.boldness);
      case 'nooutgroupraid':return own*(.1+.2*min(1,a.threat||0)+.15*a.cul[3]);
      case 'nooutgroupassault':return own*(.1+.3*min(1,a.danger||0)+.2*a.cul[3]);
      case 'nofundraid':return own*(.1+.4*(f.attacks||0)+.2*min(1,a.fund===f.id?1:0));
    }
    return 0;
  }
  function localVotes(s){
    if(s.frame<s.pol.nextLocal)return;
    s.pol.nextLocal=s.frame+Math.round((2.5+2*s.rng())*FPM);
    const funds=s.world.funds.filter(f=>f.built);
    if(!funds.length)return;
    const f=funds[floor(s.rng()*funds.length)];
    const users=s.agents.filter(a=>a.adult&&(a.fund===f.id||dist(a.cave,f)<260));
    if(users.length<4)return;
    // Revisão: uma norma local existente pode cair; ou uma nova é proposta.
    const existing=s.rules.filter(r=>r.site===f.id);
    const g=G(s,f.group);
    const ballot=(kind,proposer=null)=>{let yes=0;const b=new Map();for(const a of users){if(proposer&&s.cfg.langAdicoGate!==0&&Lang.effective(s,a,proposer)<max(3,Conduct.normLanguageLevel({kind}))){b.set(a.id,false);continue}const u=localUtility(s,a,kind,f)+(a.cul[4]-.5)*.05;b.set(a.id,u>0);if(u>0)yes++}return tally(s,g&&users.filter(a=>a.group===g.id).length>=users.length*.6?g:null,'juizo',yes,users.length,b)};
    if(existing.length&&s.rng()<.4){
      const r=existing[floor(s.rng()*existing.length)];
      const v=ballot(r.kind);s.acc.votes++;s.pol.localVotes++;
      if(!v.ok){s.rules=s.rules.filter(x=>x!==r);s.events.push({tick:s.tick,frame:s.frame,type:'vote',agent:null,text:'Quem usa o fundo '+(f.id+1)+' revogou em votação ('+v.yes+' de '+v.n+'): '+r.label+'.'})}
      return;
    }
    const cand=LOCAL.filter(k=>!existing.some(r=>r.kind===k));
    if(!cand.length)return;
    // Propõe o que mais interessa a quem propõe.
    const proposer=users[floor(s.rng()*users.length)];
    const kind=cand.sort((x,y)=>localUtility(s,proposer,y,f)-localUtility(s,proposer,x,f))[0];
    if(localUtility(s,proposer,kind,f)<=0)return;
    const v=ballot(kind,proposer);s.acc.votes++;s.pol.localVotes++;
    if(v.ok){
      const r=Social.register(s,kind==='share'?'give':kind,kind==='share'?.15:0,true,{label:'Fundo '+(f.id+1)+': '+LOCAL_TEXT[kind],site:f.id,local:kind,res:kind==='share'?'food':'all'});
      s.events.push({tick:s.tick,frame:s.frame,type:'vote',agent:proposer.id,text:'Votação no fundo '+(f.id+1)+' ('+v.yes+' de '+v.n+', '+MODE_TEXT[v.mode]+'): '+LOCAL_TEXT[kind]+'. Vale só ali.'});
    }else if(s.rng()<.3)s.events.push({tick:s.tick,frame:s.frame,type:'vote',agent:proposer.id,text:proposer.name+' propôs no fundo '+(f.id+1)+' "'+LOCAL_TEXT[kind].toLowerCase()+'", mas não passou ('+v.yes+' de '+v.n+').'});
  }

  // ---------- Infrações, multas e expulsão ----------
  function offense(s,off,victim,obj,info={}){
    if(typeof EscritaRelatos!=='undefined')EscritaRelatos.dispute(s,off,victim,obj);
    F(off);off.offenses+=1;
    if(victim)victim.victimized=(victim.victimized||0)+1;
    // Quem pode cobrar: a vítima por perto, alguém que vigia, ou quem tem autoridade de juízo no grupo.
    const g=G(s,off.group),judge=holderOf(s,g,'juizo');
    const local=siteRule(s,'fine',off),general=Social.rule(s,'fine',off);
    let monitor=null;
    if(judge&&judge!==off&&dist(judge,obj)<450&&(!victim||typeof Moral==='undefined'||Moral.preferCourt(s,victim)))monitor=judge;
    else if(victim&&victim!==off&&!victim.dead&&dist(victim,obj)<240)monitor=victim;
    else for(const b of s.agents){if(b===off||b.dead||!b.adult||dist(b,obj)>150)continue;if((b.group>=0&&b.group===off.group)||local||Social.rule(s,'fine',b)){monitor=b;break}}
    if(!monitor)return;
    if(!(local||general||monitor===victim||monitor===judge))return;
    // Tolerância em emergência: quem está faminto é perdoado.
    if(off.energy<25){Social.record(s,monitor,'aid');return}
    const severity=s.cfg.punishment??1;
    if(severity<=0||s.rng()>=min(1,severity*(s.cfg.institutions??1)))return;
    // Nível 1 (RE-12A, #389): primeira falta leve = advertência pública, sem multa; vale uma vez a cada 60 min por pessoa. O fogo tem a sua escada (fogueiras.js/incendio.js): não pune de novo.
    if(s.cfg.sancoes!==0&&!info.arson&&off.offenses<=1.5&&!(off.warnedAt>s.frame-60*FPM)){
      off.warnedAt=s.frame;s.pol.warned=(s.pol.warned||0)+1;s.acc.warnings=(s.acc.warnings||0)+1;
      Social.observe(s,monitor,off.id,false,.5);Social.grudge(monitor,off.id,.2);Social.witnesses(s,off,monitor,false,.35,200);
      if(s.rng()<.4)s.emit('punish',monitor.id,monitor.name+' advertiu '+off.name+' diante dos outros.',0);
      return;
    }
    const lvl=min(3,off.offenses-1),fine=min(.35*severity*Math.pow(2,lvl),foodOf(s,off)+off.stock.c+off.cave.stock.c);
    if(fine<.1)return;
    const V=s.econ.values(off);
    const size=g?g.members.length:1;
    const refuse=s.cfg.pressure*(.3+.12*sqrt(size)+.25*off.offenses+(local||general?.3:0))*(.6+Social.rel(off,monitor.id))*(s.cfg.institutions??1);
    const pay=fine*V.f*.8;
    if(pay<refuse||s.rng()<.15){
      // Se o grupo tem um bem de tributo, a multa é contada nele primeiro (unidade de conta, regras.js).
      let paid=typeof Regras!=='undefined'?Regras.fineUnit(s,off,monitor,fine):0;
      if(paid<fine-EPS)paid+=payAny(s,off,monitor,fine-paid);
      if(paid<=EPS)return;
      if(s.cfg.sancoes!==0&&!info.arson&&off.offenses>=3)suspend(s,off,monitor,obj);
      s.acc.punish++;s.acc.fines=(s.acc.fines||0)+1;s.pol.fines++;s.acc.flows.tribute+=paid;
      if(typeof Moral!=='undefined')Moral.sanction(s,monitor,off,monitor===judge?'court':'public');
      Social.record(s,monitor,'fine');
      for(const b of s.agents)if(b!==monitor&&b.group>=0&&b.group===monitor.group&&dist(b,monitor)<220)addDefer(b,monitor,'juizo',.25);
      if(s.rng()<.3)s.emit('punish',monitor.id,monitor.name+' cobrou de '+off.name+' uma multa de '+fmt(paid)+(lvl>0?' (reincidência '+(lvl+1)+')':'')+'.',paid);
    }else{
      s.pol.refused++;s.acc.refusedFines=(s.acc.refusedFines||0)+1;
      if(s.cfg.sancoes!==0&&!info.arson&&off.offenses===3)suspend(s,off,monitor,obj);
      Social.observe(s,monitor,off.id,false,1);Social.grudge(monitor,off.id,.6);
      Social.witnesses(s,off,monitor,false,.5,200);
      if(off.offenses>=4&&g&&monitor.group===g.id){
        for(const id of g.members){const b=s.all[id];if(!b||b===off)continue;const w=b.ties.get(off.id);if(w){b.ties.set(off.id,w*.25);off.ties.set(b.id,(off.ties.get(b.id)||0)*.25)}}
        off.adopt.delete(g.id);s.pol.expelled++;s.acc.expelled=(s.acc.expelled||0)+1;off.offenses=1;
        s.emit('punish',monitor.id,off.name+' foi expulso de '+g.name+' por reincidir e recusar as multas.',0);
      }else if(s.rng()<.25)s.emit('punish',off.id,off.name+' recusou pagar a multa cobrada por '+monitor.name+'.',0);
    }
  }

  // Nível 3 (RE-12A, #389): suspensão temporária do uso dos poços comuns perto do infrator (w.excl, agua.js) por 20 min. Não expulsa; o guarda ou o grupo pode ver e cobrar.
  function suspend(s,off,monitor,obj){
    if(typeof Agua==='undefined'||!s.wat?.wells)return;
    let n=0;const until=s.frame+20*FPM;
    for(const w of s.wat.wells){if(w.dead||dist(w,off.cave)>380&&dist(w,obj||off)>260)continue;(w.excl??=new Map());if((w.excl.get(off.id)||0)<until){w.excl.set(off.id,until);n++}}
    if(n){s.pol.suspended=(s.pol.suspended||0)+1;s.acc.suspensions=(s.acc.suspensions||0)+1;s.emit('punish',monitor.id,off.name+' ficou suspenso do poço comum por 20 min, por reincidir.',0)}
  }

  // ---------- Morte: vingança ou compensação ----------
  function death(s,a,cause,killer){
    for(const w of s.pol.wars){if(w.over)continue;if(a.group===w.a)w.loss.a++;else if(a.group===w.b)w.loss.b++;else continue;(w.dead??=[]).push(a.id)}
    if(!killer||killer.dead||Life.kin(a,killer))return;
    const kin=s.agents.filter(b=>b!==a&&b!==killer&&!b.dead&&b.adult&&(Life.kin(a,b)||(b.ties.get(a.id)||0)>1)).map(b=>b.id);
    if(!kin.length)return;
    s.pol.blood.push({id:++s.pol.serial,killer:killer.id,victim:a.id,kin,due:typeof Regras!=='undefined'?Regras.peoplePrice(s,a,killer):2.5+1.5*(a.status||0),paid:0,until:s.frame+18*FPM,group:a.group,kgroup:killer.group});
  }
  function truceDebts(s,A,B){
    if(s.cfg.truceBloodLock===0||!A||!B)return [];
    return (s.pol?.blood||[]).filter(d=>!d.done&&!d.dano&&d.paid<d.due-.05&&((d.group===A.id&&d.kgroup===B.id)||(d.group===B.id&&d.kgroup===A.id)));
  }
  // A familia aceita adiar o pagamento se o custo da guerra supera a perda esperada da espera.
  function moratoriumTerms(s,A,B,w){
    const debts=truceDebts(s,A,B);
    for(const d of debts){
      const kin=d.kin.map(id=>s.all[id]).filter(a=>a&&!a.dead);
      const loss=w.loss.a+w.loss.b,duration=time(s)-w.since;
      const yes=kin.filter(a=>.12*duration+.16*loss+.2*(1-a.energy/100)>.45*(1-d.paid/max(.05,d.due))+.1*(a.grudge.get(d.killer)||0)).length;
      if(kin.length&&yes<=kin.length/2)return null;
    }
    return debts.length?{bloodMoratorium:debts.map(d=>d.id)}:{};
  }
  // Lança o que o devedor entregou por uma dívida de sangue ou de dano e a encerra quando está quitada.
  function payBlood(s,a,to,b,x){
    const m=s.acc,P=s.pol;
    b.paid+=x;m.flows.compensation+=x;
    if(x>0&&typeof Moral!=='undefined')Moral.sanction(s,a,to,'compensation');
    if(b.paid>=b.due-.05){
      b.done=true;P.wergeld++;m.wergeld=(m.wergeld||0)+1;if(b.dano){s.tot??={};s.tot.danoPago=(s.tot.danoPago||0)+1}
      for(const id of b.kin){const k=s.all[id];if(!k)continue;k.grudge.delete(a.id);Social.observe(s,k,a.id,true,.8);Social.record(s,k,'wergeld')}
      Social.record(s,a,'wergeld');
      if(b.group>=0&&b.kgroup>=0&&b.group!==b.kgroup){const key=Social.key2(b.group,b.kgroup);s.feuds.set(key,max(0,(s.feuds.get(key)||0)-2))}
      s.emit('give',a.id,b.dano?a.name+' reparou '+s.all[b.victim].name+' pelo dano; a rixa acabou.':b.fire?a.name+' indenizou '+s.all[b.victim].name+' pelo fogo que causou.':a.name+' pagou à família de '+s.all[b.victim].name+' pelo sangue derramado; a vingança foi suspensa.',x);
    }
  }
  function bloodMinute(s){
    for(const b of s.pol.blood){
      if(b.done)continue;
      const k=s.all[b.killer];
      if(!k||k.dead||s.cfg.truceBloodLock!==0&&!b.kin.some(id=>s.all[id]&&!s.all[id].dead)){b.done=true;continue}
      if(s.frame>b.until&&!b.defaulted){
        if(typeof Registro!=='undefined'&&Registro.guaranteeBlood?.(s,b,k))continue;
        if(s.cfg.truceBloodLock===0)b.done=true;else b.defaulted=true;
        if(k&&!k.dead){for(const id of b.kin){const x=s.all[id];if(x)Social.grudge(x,k.id,.8)}
          if(b.group>=0&&b.kgroup>=0&&b.group!==b.kgroup){const key=Social.key2(b.group,b.kgroup);s.feuds.set(key,(s.feuds.get(key)||0)+1.2)}}
      }
    }
    s.pol.blood=s.pol.blood.filter(b=>!b.done||s.frame-b.until<10*FPM);
  }

  // ---------- Guerra entre grupos ----------
  function strength(s,g){return g.members.reduce((v,id)=>{const a=s.all[id];return v+(a&&Life.canFight(a)?a.strength*(1+.3*s.econ.toolTier(a,'spear')):0)},0)}
  function warMinute(s){
    const P=s.pol;
    for(const w of P.wars){
      if(w.over)continue;
      const A=G(s,w.a),B=G(s,w.b);
      if(!A||!B){w.over=true;w.end='dissolução';continue}
      const dur=time(s)-w.since;
      // RE-9B (Issue #382), com cfg.warVote ligado (padrão). A paz custa caro depois que há mortos: aceitar a trégua é deixar sem
      // vingança os mortos do próprio lado (mais ainda os parentes de quem vota) e pagar a dívida de sangue pelos que se matou.
      // Continuar custa a fração do próprio grupo que já morreu (cresce em quadrado: a guerra fica insustentável), a fome e o
      // ferimento de quem vota, e um pouco o tempo sem nenhum combate nem saque. Só se vota pela paz quando continuar custa mais
      // que a paz. O primeiro voto vem aos 10 min. A trava da dívida de sangue (truceBloodLock) segue valendo. cfg.warVote=0: antigo.
      const wv=s.cfg.warVote!==0;
      if(wv){const act=w.loss.a+w.loss.b+w.raids.a+w.raids.b;if(act!==w.act){w.act=act;w.actT=time(s)}
        w.size??={a:A.members.length,b:B.members.length}}
      // #605: o saque pesa pelo que rendeu nos últimos 5 min e pelo que ainda há para levar; as perdas contam quem saiu do grupo desde o
      // primeiro voto. Quem lucra continua podendo querer a guerra. cfg.warFreshLoot=0: soma a guerra toda e conta só mortos, como antes.
      const fresh=wv&&s.cfg.warFreshLoot!==0;
      if(fresh){w.roster??={a:[...A.members],b:[...B.members]};if(w.lootLog)w.lootLog=w.lootLog.filter(e=>time(s)-e[0]<=5)}
      if(dur<(wv?10:3))continue;
      const idle=wv?time(s)-(w.actT??w.since):0;
      // Cada lado avalia continuar: perdas, duração e cansaço pesam contra; rancor e saque, a favor.
      const judge=(g,side)=>{
        const mine=w.loss[side],theirs=w.loss[side==='a'?'b':'a'];
        let loot=w.loot[side],gone=0;
        if(fresh){
          loot=0;for(const e of w.lootLog||[])if(e[1]===side)loot+=e[2];
          let left=0;const lares=new Set();for(const id of (side==='a'?B:A).members){const y=s.all[id];if(y&&!y.dead){left+=s.econ.foodOf(y.stock);if(y.cave&&!lares.has(y.cave)){lares.add(y.cave);left+=s.econ.foodOf(y.cave.stock)}}}
          loot=min(loot,left);
          for(const id of w.roster[side]){const y=s.all[id];if(y&&!y.dead&&y.group!==g.id)gone++}
        }
        const frac=wv?(mine+gone)/max(3,w.size?.[side]||g.members.length):0;
        let yes=0,n=0;const ballots=new Map();
        for(const id of g.members){const x=s.all[id];if(!x||!x.adult)continue;n++;
          let u;
          if(wv){
            let kinDead=0;for(const d of w.dead||[]){const y=s.all[d];if(y&&y.group===g.id&&Life.kin(x,y))kinDead++}
            const peaceCost=.3*mine+.9*kinDead+(s.cfg.truceBloodLock===0?0:.25*theirs);
            const goOn=8*frac*frac+.8*clamp((45-x.energy)/45)+.4*clamp(1-x.hp/100)+.03*idle+(typeof Campanha!=='undefined'?Campanha.weary(s,w,side):0);
            u=.4*(s.feuds.get(Social.key2(w.a,w.b))||0)/3+.15*loot+.3*x.boldness+peaceCost-goOn+(typeof Exercito!=='undefined'?Exercito.resolve(s,g.id):0);
          }else u=.4*(s.feuds.get(Social.key2(w.a,w.b))||0)/3+.15*loot-.5*mine+.2*theirs-.08*dur+.3*x.boldness-.2+(typeof Exercito!=='undefined'?Exercito.resolve(s,g.id):0);
          ballots.set(x.id,u>0);if(u>0)yes++}
        return tally(s,g,'guerra',yes,n,ballots);
      };
      const va=judge(A,'a'),vb=judge(B,'b');
      if(va.ok&&vb.ok)continue;
      const quitter=!va.ok&&(vb.ok||w.loss.a>=w.loss.b)?'a':'b';
      const winner=quitter==='a'?B:A,loser=quitter==='a'?A:B;
      const lw=w.loss[quitter],ww=w.loss[quitter==='a'?'b':'a'];
      let kind='truce',p;
      const surrender=lw>=ww+2||(lw>ww&&strength(s,winner)>1.5*strength(s,loser));
      if(!surrender){
        const terms=moratoriumTerms(s,A,B,w);
        if(!terms){s.tot??={};s.tot.truceBlocked=(s.tot.truceBlocked||0)+1;continue}
        p=Social.imposePact(s,A,B,[Social.C('peace',0,terms)],[Social.C('peace',0,terms)],'truce',20);
        if(!p)continue;
      }
      w.over=true;w.endT=time(s);
      if(surrender){
        kind='surrender';
        p=Social.imposePact(s,loser,winner,[Social.C('give',.15,{res:'food'})],[Social.C('peace',0)],'surrender',30);
        w.end='rendição de '+loser.name;
        if(typeof Estado!=='undefined')Estado.imposed(s,winner,loser);
        // Alguns derrotados sem laços fortes no próprio grupo passam a viver com os vencedores.
        for(const id of loser.members.slice()){const x=s.all[id];if(!x||!x.adult)continue;
          let tw=0;for(const j of loser.members)tw+=x.ties.get(j)||0;
          if(tw<.8&&s.rng()<.35){
            // Destino do derrotado: quem do lado vencedor teria mais a ganhar decide entre escravizar e incorporar.
            let master=null,best=0;
            if(typeof Estratos!=='undefined'&&Estratos.enslaveValue)for(const id of winner.members){const y=s.all[id];if(!y||y.dead||!y.adult)continue;const v=Estratos.enslaveValue(s,y,x);if(v>best){best=v;master=y}}
            if(master&&s.rng()<Math.min(.8,best*1.5)){Estratos.enslave(s,x,master,'derrota na guerra');s.pol.enslavedWar=(s.pol.enslavedWar||0)+1}
            else{const host=s.all[winner.leader];if(host){Social.tie(x,host,1.2);x.adopt.add(winner.id);s.pol.captives=(s.pol.captives||0)+1}}}}
      }else{w.end=p.bloodMoratorium?.length?'trégua com moratória':'trégua'}
      s.feuds.set(Social.key2(w.a,w.b),(s.feuds.get(Social.key2(w.a,w.b))||0)*.3);
      s.events.push({tick:s.tick,frame:s.frame,type:'vote',agent:winner.leader,text:'Fim da guerra entre '+A.name+' e '+B.name+': '+(kind==='surrender'?loser.name+' se rendeu e passa a pagar tributo a '+winner.name:w.end)+' (mortes: '+w.loss.a+' × '+w.loss.b+').'});
      P.warLog.push({a:A.name,b:B.name,since:w.since,end:w.end,loss:{...w.loss}});
    }
    P.wars=P.wars.filter(w=>!w.over||time(s)-w.endT<30);
    // Declaração: rancor acumulado, estranhamento e força relativa; apurada conforme o modo do grupo em guerra.
    for(const [key,f] of s.feuds){
      const escalation=f*(s.cfg.war??1);
      if(escalation<.9)continue;
      const [x,y]=key.split(':').map(Number);
      if(P.wars.some(w=>!w.over&&((w.a===x&&w.b===y)||(w.a===y&&w.b===x))))continue;
      if(P.wars.some(w=>w.over&&((w.a===x&&w.b===y)||(w.a===y&&w.b===x))&&time(s)-w.endT<12))continue;
      const A=G(s,x),B=G(s,y);if(!A||!B||A.members.length<3||B.members.length<3)continue;
      if(s.pacts.some(p=>((p.ga===x&&p.gb===y)||(p.ga===y&&p.gb===x))&&[...p.ta,...p.tb].some(c=>c.verb==='peace')))continue;
      if(s.rng()>.35)continue;
      const ratio=strength(s,A)/max(.1,strength(s,B));
      let yes=0,n=0;const ballots=new Map();
      for(const id of A.members){const a=s.all[id];if(!a||!a.adult)continue;n++;
        let gr=0;for(const j of B.members)gr+=a.grudge.get(j)||0;
        let tiesAcross=0;for(const j of B.members)tiesAcross+=a.ties.get(j)||0;
        const e=B.cul?Life.estrangement(a,{cul:B.cul}):0;
        const u=.25*escalation+.3*gr+.6*(ratio-1)+.8*e+.5*(1-a.energy/100)+.35*a.boldness-.6*tiesAcross-.55;
        ballots.set(a.id,u>0);if(u>0)yes++}
      const v=tally(s,A,'guerra',yes,n,ballots);s.acc.votes++;
      if(!v.ok)continue;
      P.warsStarted=(P.warsStarted||0)+1;
      P.wars.push({a:x,b:y,since:time(s),loss:{a:0,b:0},loot:{a:0,b:0},raids:{a:0,b:0}});
      s.acc.wars=(s.acc.wars||0)+1;
      s.events.push({tick:s.tick,frame:s.frame,type:'raid',agent:A.leader,text:A.name+' entrou em guerra contra '+B.name+' ('+v.yes+' de '+v.n+' a favor, '+MODE_TEXT[v.mode]+').'});
    }
  }
  function warOf(s,a){
    if(a.group<0)return null;
    for(const w of s.pol.wars)if(!w.over&&(w.a===a.group||w.b===a.group))return w;
    return null;
  }
  function raided(s,a,victim,obj,loot){
    if(!victim)return;
    if(typeof Estado!=='undefined')Estado.note(s,a,victim,'raid',loot);
    const w=warOf(s,a);
    if(w&&(victim.group===w.a||victim.group===w.b)&&victim.group!==a.group){
      const side=a.group===w.a?'a':'b';w.loot[side]+=loot;w.raids[side]++;if(loot>0)(w.lootLog??=[]).push([time(s),side,loot]);
      for(const b of s.agents)if(b!==a&&b.group===a.group&&dist(b,a)<300)addDefer(b,a,'guerra',loot>0?.35:.1);
    }else if(loot>0&&victim.group!==a.group&&a.group>=0)for(const b of s.agents)if(b!==a&&b.group===a.group&&dist(b,a)<200)addDefer(b,a,'guerra',.08);
  }
  function raidPenalty(s,a,victim,site,pen){
    const c=s.cfg;
    if(typeof Postos!=='undefined'&&Postos.gate(s,site))pen+=.8*c.pressure;
    if(typeof Degraus!=='undefined')pen+=.6*c.pressure*Degraus.neutral(s,a,victim);
    if(siteRule(s,'peace',a)||siteRule(s,'market',a)||(site.kind!=='agent'&&siteRule(s,'peace',site)))pen+=.9*c.pressure;
    if(Social.rule(s,'market',a)&&s.pol.markets.some(m=>dist(m,a)<160))pen+=.6*c.pressure;
    // Lugar neutro de troca: onde há comércio regular entre vários pares a violência é malvista, mesmo sem norma escrita (regras.js).
    else if(typeof Regras!=='undefined')pen+=.45*c.pressure*Regras.neutral(s,a);
    // No porto, quem rouba de um grupo com que o seu troca ali perde o prÃ³prio acesso Ã  praÃ§a: o custo Ã© a troca futura dos seus.
    if(s.cfg.ports!==0&&victim&&victim.group>=0&&a.group>=0&&victim.group!==a.group){
      const key=min(a.group,victim.group)+'/'+max(a.group,victim.group);
      for(const k of s.pol.markets)if(k.port&&k.groups.includes(key)&&dist(k,a)<200){
        // Porto num gargalo (ponte ou vau; SPEC §18.1, Issue #117): por ali passa o tráfego que não tem outro caminho, e quem saqueia
        // perde a passagem dos seus, não só a praça. O custo vai até 4× o do porto comum, conforme a proximidade da travessia.
        pen+=.6*c.pressure*clamp(k.v/4,.25,1)*(k.choke>0?1+3*k.choke:1);s.pol.portDeter=(s.pol.portDeter||0)+1;
        if(k.choke>0)s.pol.chokeDeter=(s.pol.chokeDeter||0)+1;break}
    }
    const w=warOf(s,a);
    if(w&&victim&&victim.group!==a.group&&(victim.group===w.a||victim.group===w.b))pen*=.25;
    return pen;
  }

  // ---------- Troca, aceitação e mercados ----------
  function traded(s,a,b,r1,r2,got){
    if(!(got>EPS)||a.id===b.id)return;
    const P=s.pol;
    const c=s.world.cellOf((a.x+b.x)/2,(a.y+b.y)/2);
    P.tradeCells.set(c,(P.tradeCells.get(c)||0)+1);
    if(typeof Estado!=='undefined')Estado.toll?.(s,a,b,got);
    // Duas direções de troca entre as mesmas pessoas constituem uma só relação.
    P.tradePairs??=new Map();
    if(!P.tradePairs.has(c))P.tradePairs.set(c,new Map());
    P.tradePairs.get(c).set(min(a.id,b.id)+'/'+max(a.id,b.id),s.frame);
    // Porto de troca (Polanyi; Fase 2C, #223): a mesma praÃ§a usada por gente de grupos diferentes. Nada Ã© construÃ­do:
    // conta-se sÃ³ quem trocou com quem, e de que grupos, nos Ãºltimos 10 min.
    if(s.cfg.ports!==0&&a.group>=0&&b.group>=0&&a.group!==b.group){
      P.interPairs??=new Map();if(!P.interPairs.has(c))P.interPairs.set(c,new Map());
      P.interPairs.get(c).set(min(a.group,b.group)+'/'+max(a.group,b.group),s.frame);
    }
  }
  function moneyValues(s,a,V){
    Estratos.values(s,a,V);
  }
  function marketMinute(s,m){
    const P=s.pol;
    Estratos.money(s,m);
    for(const [c,v] of P.tradeCells){const x=v*.9;if(x<.2)P.tradeCells.delete(c);else P.tradeCells.set(c,x)}
    const W=s.world;
    for(const [c,pairs] of P.tradePairs||[]){
      for(const [key,at] of pairs)if(s.frame-at>=10*FPM)pairs.delete(key);
      if(!pairs.size||!P.tradeCells.has(c))P.tradePairs.delete(c);
    }
    for(const [c,gp] of P.interPairs||[]){
      for(const [key,at] of gp)if(s.frame-at>=10*FPM)gp.delete(key);
      if(!gp.size||!P.tradeCells.has(c))P.interPairs.delete(c);
    }
    P.markets=[...P.tradeCells.entries()].filter(([c,v])=>v>1.2&&P.tradePairs?.get(c)?.size>=2).sort((x,y)=>y[1]-x[1]).slice(0,4)
      .map(([c,v])=>{const gp=P.interPairs?.get(c);return {c,v,x:(c%W.gc)*W.GS+W.GS/2,y:floor(c/W.gc)*W.GS+W.GS/2,groups:gp?[...gp.keys()]:[],port:!!gp?.size}});
    // Gargalo: quão perto da ponte ou do vau mais próximo está o porto (1 até 60 px, 0 a partir de 180 px). cfg.portChoke=0 desliga.
    if(s.cfg.portChoke!==0)for(const k of P.markets)if(k.port){
      let d=1e9;for(const b of W.bridges||[])d=min(d,dist(b,k));for(const f of W.fords||[])d=min(d,dist(f,k));
      k.choke=clamp(1-(d-60)/120);
    }
    m.markets=P.markets.length;m.ports=P.markets.filter(k=>k.port).length;m.chokePorts=P.markets.filter(k=>k.choke>0).length;
  }

  // ---------- Assentamentos e migração ----------
  function settleMinute(s,m){
    const W=s.world,caves=W.caves.filter(c=>!c.abandoned&&c.owner&&!c.owner.dead);
    const parent=caves.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
    for(let i=0;i<caves.length;i++)for(let j=i+1;j<caves.length;j++)if(abs(caves[i].x-caves[j].x)<240&&dist(caves[i],caves[j])<240)parent[find(i)]=find(j);
    const sets=new Map();caves.forEach((c,i)=>{const r=find(i);if(!sets.has(r))sets.set(r,[]);sets.get(r).push(c)});
    const out=[];
    for(const list of sets.values()){
      let x=0,y=0;for(const c of list){x+=c.x;y+=c.y}x/=list.length;y/=list.length;
      const people=s.agents.filter(a=>list.includes(a.cave));
      const energy=people.reduce((v,a)=>v+a.energy,0)/max(1,people.length);
      const trade=s.pol.markets.filter(k=>Math.hypot(k.x-x,k.y-y)<300).reduce((v,k)=>v+k.v,0);
      const fund=W.funds.some(f=>f.built&&Math.hypot(f.x-x,f.y-y)<300);
      const danger=people.reduce((v,a)=>v+(a.danger||0)+a.threat*.3,0)/max(1,people.length);
      const prosper=energy/100+.06*log1p(trade)+(fund?.12:0)+.05*log1p(list.length)-.5*danger+(typeof Regras!=='undefined'?Regras.agglom(s,people.length,trade):0);
      out.push({x,y,n:list.length,people:people.length,prosper,caves:list,kind:list.length>=14&&trade>3?'vila':list.length>=6?'aldeia':list.length>=3?'povoado':'casas isoladas'});
    }
    if(typeof Myrdal!=='undefined')Myrdal.apply(s,out);
    s.pol.settlements=out.sort((a,b)=>b.n-a.n);
    for(const st of out)for(const c of st.caves)c.settlement=st;
    m.settlements=out.filter(x=>x.n>=3).length;m.largest=out[0]?.people||0;
  }
  function migrateSpot(s,st,a){
    const W=s.world;
    // R2-12: com cfg.vizinhanca, quem se muda escolhe entre até 10 lugares livres pelo valor da vizinhança (vizinhanca.js).
    if(a&&typeof Vizinhanca!=='undefined'&&s.cfg.vizinhanca!==0){const c=[];for(let it=0;it<40&&c.length<10;it++){const p=migrateTry(s,st);if(p)c.push(p)}return Vizinhanca.pick(s,a,c)}
    for(let it=0;it<40;it++){
      const ang=s.rng()*6.28,d=60+s.rng()*170,x=Math.round(st.x+Math.cos(ang)*d),y=Math.round(st.y+Math.sin(ang)*d*.8);
      if(x<45||x>W.w-45||y<60||y>W.h-40||W.bank(x,y)<33)continue;
      if(W.caves.some(c=>abs(c.x-x)<70&&dist(c,{x,y})<70)||W.funds.some(f=>dist(f,{x,y})<60))continue;
      if(W.trees.some(t=>!t.removed&&abs(t.x-x)<26&&dist(t,{x,y})<26)||W.rocks.some(r=>!r.removed&&dist(r,{x,y})<26))continue;
      return {x,y};
    }
    return null;
  }
  // Um sorteio de lugar livre com as mesmas regras de migrateSpot (null se o sorteado não serve).
  function migrateTry(s,st){
    const W=s.world,ang=s.rng()*6.28,d=60+s.rng()*170,x=Math.round(st.x+Math.cos(ang)*d),y=Math.round(st.y+Math.sin(ang)*d*.8);
    if(x<45||x>W.w-45||y<60||y>W.h-40||W.bank(x,y)<33)return null;
    if(W.caves.some(c=>abs(c.x-x)<70&&dist(c,{x,y})<70)||W.funds.some(f=>dist(f,{x,y})<60))return null;
    if(W.trees.some(t=>!t.removed&&abs(t.x-x)<26&&dist(t,{x,y})<26)||W.rocks.some(r=>!r.removed&&dist(r,{x,y})<26))return null;
    return {x,y};
  }

  // ---------- Opções de atividade ----------
  function options(s,a,ctx){
    if(!a.adult)return;F(a);
    const P=s.pol,V=ctx.V,food=ctx.food,night=Life.isNight(s);
    // Banquete: quem tem fartura oferece; ganha prestígio e deixa os convidados em dívida.
    if(!night&&food>=7&&P.feasts.filter(f=>!f.done).length<3&&!P.feasts.some(f=>!f.done&&f.host===a.id)){
      const f=s.world.funds.find(f=>f.built&&dist(f,a.cave)<320)||a.cave;
      const rule=Social.rule(s,'feast',a);
      // A parte que veio do fundo não rende prestígio próprio (Issue #157): quem sabe disso espera menos do banquete.
      const notOwn=fundShare(s,a,food),rival=typeof Regras!=='undefined'?Regras.rivalry(s,a):0;
      const v=(.1+.55*(1-a.status)+.35*a.cul[2]+.25*a.cul[3]+(rule?.35:0)+rival+(typeof Elite!=='undefined'?.8*Elite.push(a):0)+(typeof Destilar!=='undefined'?.2*Destilar.has(s,a):0)-(notOwn>0?(.55*(1-a.status)+rival)*notOwn:0))*min(1.5,food/10)-.18*V.f*min(4,food*.4);
      ctx.consider({kind:'feast',site:f,t:.4},v-ctx.work(.4)-ctx.travel(f)*.5);
    }
    for(const fe of P.feasts){
      if(fe.done||fe.host===a.id||fe.guests.has(a.id)||fe.served>=fe.pot)continue;
      const site=fe.site;if(dist(a,site)>600)continue;
      ctx.consider({kind:'attend',site,feast:fe,t:.25},ctx.gain('f',min(1.3,fe.pot-fe.served))+.45+.35*a.cul[2]+(fe.spirit>0?.3*a.cul[2]:0)-ctx.work(.25)-ctx.travel(site));
    }
    // Retribuir a quem ofereceu.
    for(const [hid,debt] of a.debtTo){
      const h=s.all[hid];if(!h||h.dead||debt<.2||food<2.5)continue;
      const x=min(debt,1.5,food-2),rule=Social.rule(s,'repay',a);
      const v=.25+.42*min(1,debt)*s.cfg.pressure+.35*Social.rel(a,hid)+.2*a.cul[3]+.15*a.cul[4]+(rule?.35:0)+.1*min(3,debt)-x*V.f*.3;
      ctx.consider({kind:'repay',site:h.cave,host:h,amt:x,t:.2},v-ctx.work(.2)-ctx.travel(h.cave)*.7);
      break;
    }
    // Redistribuir o fundo do grupo: só faz sentido para quem recebe deferência em partilha.
    const g=G(s,a.group),pf=g&&g.gov?.partilha;
    if(pf&&pf.holders.includes(a.id)&&!night){
      for(const f of s.world.funds){
        if(!f.built||f.group!==g.id)continue;
        const fs=typeof Relatos!=='undefined'&&Relatos.on(s)?Relatos.food(s,a,f):s.econ.foodOf(f.stock);
        const recipients=needyAt(s,g,f,a);
        if(!recipients.length||fs<.2)continue;
        // Até quatro porções. Só conta o benefício de quem pode receber agora.
        let left=fs,benefit=0;
        for(const b of recipients){
          const portion=min(left,.8);
          benefit+=portion*(.4+clamp((60-b.energy)/40));
          left-=portion;
        }
        const t=.12+.04*recipients.length;
        ctx.consider({kind:'redistribute',site:f,t},benefit*sqrt(s.cfg.institutions??1)+.2*a.cul[3]-ctx.work(t)-ctx.travel(f));
      }
    }
    // Compensação pelo sangue.
    for(const b of P.blood){
      if(b.done||b.killer!==a.id)continue;
      const kid=b.kin.map(id=>s.all[id]).filter(x=>x&&!x.dead&&x!==a)
        .sort((x,y)=>ctx.travel(x.cave)-ctx.travel(y.cave))[0];if(!kid)continue;
      let grudge=0;for(const id of b.kin)grudge+=s.all[id]?.grudge.get(a.id)||0;
      const rule=Social.rule(s,'wergeld',a);
      const have=food+a.stock.c+a.cave.stock.c;if(have<1)continue;
      const v=.2+.45*log1p(b.kin.length)*s.cfg.pressure+.25*grudge+(rule?.45:0)+.2*(a.group>=0&&a.group===s.all[b.victim]?.group?1:0)-.25*V.f*min(2,b.due-b.paid,have);
      ctx.consider({kind:'compensate',site:kid.cave,blood:b,to:kid,t:.25},v-ctx.work(.25)-ctx.travel(kid.cave)+(typeof Moral!=='undefined'?Moral.compensationBias(s,a):0)+(b.dano&&typeof Reparacao!=='undefined'?Reparacao.defaultCost(s,a,b):0));
    }
    // Ir ao mercado com sobras.
    if(P.markets.length&&!night&&s.frame-(a.atMarket??-1e9)>=2*FPM){
      const mk=P.markets.reduce((b,m)=>dist(a,m)<dist(a,b)?m:b,P.markets[0]);
      // Excedente institucional: só sobra o que passa do que as reivindicações do grupo, o rito e as dívidas já pedem (regras.js).
      let surplus=0;for(const k of s.econ.KEYS){const x=a.stock[k]+a.cave.stock[k];if(x>2.5+(typeof Regras!=='undefined'?Regras.reserve(s,a,k):0))surplus+=1}
      // Ganho esperado da troca: o que falta vale mais do que a sobra que se leva.
      let want=0,give=9;for(const k of s.econ.KEYS){const x=a.stock[k]+a.cave.stock[k],v=V[k]||0;if(x<.5&&v>want&&!s.econ.GOODS?.[k]?.symbolic)want=v;if(x>2.5)give=Math.min(give,v)}
      const gainT=surplus?.55*Math.max(0,want-give)*Math.min(1,.3+mk.v/4):0;
      if(dist(a,mk)<1000&&surplus)ctx.consider({kind:'market',site:mk,t:.5},.12+.12*min(4,surplus)+gainT+.26*log1p(mk.v)+.15*a.cul[5]+(Social.rule(s,'honor',a)?.16:0)+(Social.rule(s,'report',a)?.12*s.cfg.gossip:0)-ctx.work(.5)*.5-ctx.travel(mk)*.8);
    }
    // Abrir ou calçar caminho: pedra e madeira trocadas por tempo ganho por todos que passam.
    if(a.stock.s+a.cave.stock.s>=.6&&s.rng()<.3){
      const W=s.world;let best=-1,bt=0;
      const c0=W.cellOf(a.x,a.y),p0=c0%W.gc,q0=floor(c0/W.gc);
      for(let dq=-6;dq<=6;dq++)for(let dp=-6;dp<=6;dp++){const P2=p0+dp,Q=q0+dq;if(P2<0||Q<0||P2>=W.gc||Q>=W.gr)continue;const c=Q*W.gc+P2;if(W.road[c]===1&&W.traffic[c]>bt){bt=W.traffic[c];best=c}}
      if(best>=0){const x=(best%W.gc)*W.GS+W.GS/2,y=floor(best/W.gc)*W.GS+W.GS/2,site={x,y,kind:'spot',cell:best};
        const rule=Social.rule(s,'build',a);
        ctx.consider({kind:'pave',site,t:.6},min(1.8,1.7*bt/max(1,s.cfg.trail))+(rule?.35:0)+.5*a.solidarity-.3*V.s-ctx.work(.6)-ctx.travel(site))}
    }
    // Migrar para onde a vida parece melhor.
    if(a.cave.owner===a&&a.stock.w+a.cave.stock.w>=2.5&&s.frame-(a.migrated||-1e9)>25*FPM&&P.settlements.length>1){
      const mine=a.cave.settlement;
      if(mine){
        const best=P.settlements.filter(x=>x!==mine&&x.n>=2&&Math.hypot(x.x-a.x,x.y-a.y)>260).sort((x,y)=>y.prosper-x.prosper)[0];
        if(best&&best.prosper>mine.prosper+.15){
          const ties=[...a.ties.entries()].filter(([j])=>mine.caves.includes(s.all[j]?.cave)).reduce((v,[,w])=>v+w,0);
          ctx.consider({kind:'migrate',site:{x:best.x,y:best.y,kind:'spot'},dest:best,t:.8},2*(best.prosper-mine.prosper)-.25*ties-.2+(typeof Regras!=='undefined'?.5*Regras.migrantBias(s,a):0)-ctx.work(.8)-(typeof RelevoPoder!=='undefined'?RelevoPoder.mudar(s,a,best):0));
        }
      }
    }
  }
  function needyAt(s,g,f,a){
    const r=needyBase(s,g,f,a);return typeof Previdencia!=='undefined'?Previdencia.ordena(s,g,f,a,r):r;
  }
  function needyBase(s,g,f,a){
    // R2-6 b: o grupo pode ter votado outro critério de partilha (partilha.js); senão, os mais famintos.
    if(typeof Partilha!=='undefined'){const r=Partilha.recipients(s,g,f,a);if(r)return r}
    return g.members.map(id=>s.all[id]).filter(b=>b&&b!==a&&!b.dead&&b.energy<60&&
      dist(b,f)<500&&s.econ.foodOf(b.stock)<.8).concat(typeof Base!=='undefined'?Base.guests(s,g,f,a):[]).sort((x,y)=>x.energy-y.energy).slice(0,4);
  }
  function finish(s,a,t){
    const m=s.acc,P=s.pol;F(a);
    switch(t.kind){
      case 'feast':{
        const food=foodOf(s,a);if(food<4){a.detail='Não tinha comida suficiente para o banquete.';return 0}
        const fe={host:a.id,site:t.site,pot:min(food*.55,12),served:0,until:s.frame+2.5*FPM,guests:new Set(),fund:fundShare(s,a,food)};
        if(typeof Destilar!=='undefined')Destilar.open(s,a,fe);
        P.feasts.push(fe);P.feasts_n++;m.feasts=(m.feasts||0)+1;
        Social.record(s,a,'feast');
        s.emit('ritual',a.id,a.name+' ofereceu um banquete '+(t.site.kind==='fund'?'no fundo '+(t.site.id+1):'em seu abrigo')+'.',fe.pot);
        a.detail='Ofereceu um banquete com '+fmt(fe.pot)+' de comida.';a.sat=clamp(a.sat+6,0,100);
        return 1;
      }
      case 'attend':{
        const fe=t.feast,h=s.all[fe.host];
        if(fe.done||!h||h.dead){a.detail='O banquete já tinha acabado.';return 0}
        const x=payFood(s,h,a,min(1.3,fe.pot-fe.served));
        // Só a parte paga pela família anfitriã é dádiva dela (Issue #157): prestígio (given), dívida de retribuição e deferência.
        // A parte que veio do fundo é bem comum repassado: conta como fluxo comum e deixa só um laço pessoal mais fraco.
        const shared=fe.fund>0,own=shared?1-fe.fund:1,fx=shared?x*own:x;
        if(typeof Destilar!=='undefined'&&!fe.guests.has(a.id))Destilar.guest(s,h,a,fe);
        fe.served+=x;fe.guests.add(a.id);m.flows.gift+=fx;h.given+=fx;
        if(shared){m.flows.common+=x-fx;P.feastFund=(P.feastFund||0)+x-fx}
        P.feastOwn=(P.feastOwn||0)+fx;
        if(!shared||fx>0)a.debtTo.set(h.id,(a.debtTo.get(h.id)||0)+fx);
        Social.tie(a,h,shared?.35*(.4+.6*own):.35);addDefer(a,h,'partilha',.5*fx);Social.observe(s,a,h.id,true,shared?.4*max(.1,own):.4);
        for(const id of fe.guests){const g=s.all[id];if(g&&g!==a)Social.tie(a,g,.06)}
        a.sat=clamp(a.sat+3+2*a.cul[2],0,100);
        a.detail='Comeu '+fmt(x)+' no banquete de '+h.name+'.';
        return x;
      }
      case 'repay':{
        const h=t.host;if(h.dead)return 0;
        const x=payFood(s,a,h.cave,t.amt);
        if(x<=EPS){a.detail='Não teve comida para retribuir o banquete.';return 0}
        a.debtTo.set(h.id,max(0,(a.debtTo.get(h.id)||0)-x*1.2));
        if((a.debtTo.get(h.id)||0)<.2)a.debtTo.delete(h.id);
        m.flows.repay+=x;Social.tie(a,h,.2);Social.record(s,a,'repay');addDefer(a,h,'partilha',.1);
        a.detail='Retribuiu '+fmt(x)+' a '+h.name+', que tinha oferecido um banquete.';
        return x;
      }
      case 'redistribute':{
        const f=t.site,g=G(s,a.group);if(!g)return 0;
        let given=0;
        if(!f.built||f.group!==g.id)return 0;
        const needy=needyAt(s,g,f,a);
        // Prestígio de quem distribui (COORD #4, Graeber): só a parte do fundo que veio dele conta como dádiva sua;
        // o resto é bem comum e não deixa dívida pessoal com quem apenas o repassa.
        const tot=L=>{let v=0;for(const k in L?.sum||{})v+=L.sum[k]||0;return v};
        let all=0;for(const id of g.members){const b=s.all[id];if(b)all+=tot(b.ledger?.[f.id])}
        const mine=all>EPS?min(1,tot(a.ledger?.[f.id])/all):0,credit=.25+.75*mine;
        const fair=min(.8,s.econ.foodOf(f.stock)/max(1,needy.length));
        for(const b of needy){
          const offered=min(.8,s.econ.foodOf(f.stock));if(!Comportamento.acceptShare(s,b,offered,fair))continue;
          let received=0;
          for(const k of s.econ.FOOD){
            const x=min(f.stock[k],.8-received);
            if(x<=EPS)continue;
            f.stock[k]-=x;b.stock[k]+=x;received+=x;
            if(received>=.8-EPS)break;
          }
          given+=received;
          if(received>EPS)addDefer(b,a,'partilha',.35*credit*received/.8);
        }
        if(typeof Base!=='undefined')given+=Base.gift(s,a,g,f);
        m.flows.common+=given;a.given+=given*.5;
        if(given>0&&s.rng()<.3)s.emit('give',a.id,a.name+' distribuiu '+fmt(given)+' do fundo do grupo a quem precisava.',given);
        a.detail=given>0?'Distribuiu '+fmt(given)+' do fundo comum.':'Não havia o que distribuir.';
        return given;
      }
      case 'compensate':{
        const b=t.blood;if(b.done||t.to.dead||t.to===a)return 0;
        const x=payAny(s,a,t.to,min(b.due-b.paid,2));
        payBlood(s,a,t.to,b,x);
        a.detail='Entregou '+fmt(x)+(b.dano?' como reparação a ':' como compensação pela morte de ')+s.all[b.victim].name+'.';
        return x;
      }
      case 'market':{a.detail='Esteve no lugar de trocas.';a.atMarket=s.frame;return 1}
      case 'pave':{
        const W=s.world,c=t.site.cell;
        if(W.road[c]>=2){a.detail='O caminho já estava calçado.';return 0}
        const st=s.econ.use(a,'s',.6);m.input.s+=st;
        if(st<.3){a.detail='Faltou pedra para calçar o caminho.';return 0}
        W.buildRoad(c);P.paved++;m.paved=(m.paved||0)+1;Social.record(s,a,'build');
        for(const b of s.agents)if(b!==a&&dist(b,a)<200&&s.rng()<.3)Social.observe(s,b,a.id,true,.2);
        if(s.rng()<.15)s.emit('build',a.id,a.name+' calçou um trecho de caminho com pedras.',1,t.site.x,t.site.y);
        a.detail='Calçou um trecho do caminho mais usado.';
        return 1;
      }
      case 'migrate':{
        const spot=migrateSpot(s,t.dest,a);
        if(!spot){a.detail='Não encontrou lugar livre para morar lá.';return 0}
        const W=s.world,old=a.cave;
        const w=s.econ.use(a,'w',2.5);m.input.w+=w;
        const c={type:'cave',id:W.caves.length,x:spot.x,y:spot.y,stock:s.econ.bag(),owner:a,level:0,kind:'cave',uid:'c'+W.caves.length+'_'+s.frame};
        W.caves.push(c);s.register(c);
        for(const k of s.econ.KEYS){const x=s.econ.whole(k,old.stock[k]*.6);old.stock[k]-=x;c.stock[k]+=x}
        a.cave=c;a.migrated=s.frame;
        for(const id of a.kids){const k=s.all[id];if(k&&!k.dead&&!k.adult&&k.cave===old)k.cave=c}
        for(const k of s.agents)if(!k.adult&&k.reg?.ward===a.id&&k.cave===old)k.cave=c;
        if(!s.agents.some(b=>b.cave===old)){old.abandoned=true}
        P.migrations++;m.migrations=(m.migrations||0)+1;W.dirty=true;
        s.emit('cave',a.id,a.name+' se mudou para '+(t.dest.kind)+' maior e mais próspera.',1,spot.x,spot.y);
        a.detail='Mudou-se para perto de onde a vida parece melhor.';
        return 1;
      }
    }
    return 0;
  }
  function label(s,a,t){
    switch(t.kind){
      case 'feast':return ['Preparando um banquete','offer'];
      case 'attend':return ['Indo ao banquete de '+s.all[t.feast.host].name,'eat'];
      case 'repay':return ['Retribuindo a '+t.host.name,'give'];
      case 'redistribute':return ['Distribuindo o fundo do grupo','give'];
      case 'compensate':return ['Pagando pelo sangue a '+t.to.name,'give'];
      case 'market':return ['No lugar das trocas','token'];
      case 'pave':return ['Calçando o caminho','build'];
      case 'migrate':return ['Mudando de morada','cave'];
    }
    return null;
  }
  const KINDS=new Set(['feast','attend','repay','redistribute','compensate','market','pave','migrate']);

  // ---------- Ensino, segredo de ofício e guildas ----------
  function secretFrom(s,a,b,r){
    if(!a.secret?.has(r.id))return 0;
    // Espelho do segredo: onde vale o dever de ensinar o ofício a qualquer um, não há segredo.
    if(Social.rule(s,'teach',a))return 0;
    return kinOrClose(a,b)||(a.group>=0&&a.group===b.group&&Social.rule(s,'secret',a))?0:1;
  }
  function learned(s,to,from){if(from)addDefer(to,from,'oficio',.3)}
  function encounter(s,a,b){
    if(typeof Knowledge!=='undefined'&&!Knowledge.canTeach(s,a,b))return false;
    // Ideias de instalações também circulam nas conversas.
    for(const [t,l] of [[a,b],[b,a]])for(const d of t.devKnow||[])if(!l.devKnow?.has(d)&&s.rng()<.08*(typeof Lang!=='undefined'?Lang.intel(t,l):1)){(l.devKnow??=new Set()).add(d);if(typeof Descoberta!=='undefined')Descoberta.learned(s,l,'dev:'+d,'ensino',t);s.tech.stats.diffused++}
    if(s.rng()>(Social.rule(s,'teach',a)||Social.rule(s,'teach',b)?.3:.18))return false;
    for(const [t,l] of [[a,b],[b,a]]){
      if(!t.tech?.size||!l.adult)continue;
      const teachRule=Social.rule(s,'teach',t);
      const list=[...t.tech].map(id=>s.tech.byId.get(id)).filter(r=>r&&!l.tech.has(r.id));
      if(!list.length)continue;
      const r=list[floor(s.rng()*list.length)];
      const worth=(s.tech.worth[r.out]??.3)*2;
      const kin=kinOrClose(t,l);
      // Segredo: quem tem um saber raro e valioso pode guardá-lo para si e para os seus.
      F(t);
      if(!kin&&!teachRule&&r.known<=max(2,s.agents.length*.12)&&worth>.4&&t.cul[5]<.55&&s.rng()<.5){
        if(!t.secret.has(r.id)){t.secret.add(r.id);Social.record(s,t,'secret')}
      }
      if(secretFrom(s,t,l,r))continue;
      const lang=typeof Lang!=='undefined'?Lang.intel(t,l):1;
      if(s.rng()>lang)continue;
      let paid=0;
      // Ensinar a quem não é parente e sem segredo, sem pagamento, é o costume de que "teach" nasce; onde ele vale, ensina-se de graça.
      if(!kin&&!t.secret.has(r.id)){if(teachRule)Social.tally(s,t,true,teachRule);else if(s.rng()<.08)Social.record(s,t,'teach')}
      if(!kin&&!teachRule){
        const price=min(2,.6*worth);
        const V=s.econ.values(l);
        if(price*V.f>worth*1.2)continue;
        if(typeof Knowledge!=='undefined'&&Knowledge.startApprenticeship(s,t,l,r,price))return true;
        paid=payAny(s,l,t,price);
        if(paid<price*.5)continue;
        // Ensino pago: uma ponta (o pagamento); canal próprio para não ser dividido por dois como o escambo (#180).
        s.acc.flows.teach+=paid;
      }
      Technic.learn(s,l,r,t,false,'ensino');learned(s,l,t);if(s.visualOn)s.visual('ato',{tipo:'ensino',de:t.id,em:l.id,x0:t.x,y0:t.y,x1:l.x,y1:l.y});s.pol.taught++;s.acc.taught=(s.acc.taught||0)+1;
      Social.tie(t,l,.3);
      if(s.rng()<.3)s.emit('trade',t.id,t.name+' ensinou '+l.name+' a fazer '+s.econ.GOODS[r.out].name+(paid?' em troca de '+fmt(paid)+' em bens':'')+'.',paid);
      return true;
    }
    return false;
  }

  // ---------- Leituras: o que parece estar emergindo ----------
  function readings(s,m){
    const out=[];
    for(const g of s.groups){
      const gov=g.gov||{},L=g.members.map(id=>s.all[id]).filter(Boolean);
      const chefes={};for(const d of DOMAINS){const x=gov[d];if(x?.mode==='chefe')(chefes[x.holders[0]]??=[]).push(d)}
      const multi=Object.entries(chefes).sort((x,y)=>y[1].length-x[1].length)[0];
      const tributes=s.pacts.filter(p=>p.gb===g.id&&(p.kind==='surrender'||p.kind==='tribute'||p.kind==='vassal')).length;
      const fines=L.reduce((v,a)=>v+(a.defer?0:0),0);
      let kinPairs=0,pairs=0;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){pairs++;if(Life.kin(L[i],L[j]))kinPairs++}
      const kinShare=pairs?kinPairs/pairs:0;
      const fund=s.world.funds.find(f=>f.built&&f.group===g.id);
      const tags=[];
      if(multi&&multi[1].length>=3&&tributes&&L.length>=12)tags.push({k:'estado',t:'proto-Estado: '+s.all[multi[0]].name+' concentra '+multi[1].map(d=>DOMAIN_TEXT[d]).join(', ')+' e recebe tributo de outros grupos'});
      else if(multi&&multi[1].length>=2)tags.push({k:'chefia',t:'chefia: '+s.all[multi[0]].name+' decide sobre '+multi[1].map(d=>DOMAIN_TEXT[d]).join(' e ')});
      if(gov.partilha?.mode==='chefe'&&!multi?.[1]?.includes('guerra'))tags.push({k:'bigman',t:'grande-homem: prestígio pela partilha'});
      if(gov.guerra?.mode==='chefe'&&(gov.fala?.mode!=='chefe'))tags.push({k:'guerreiro',t:'chefe de guerra sem poder fora da guerra'});
      if(DOMAINS.every(d=>gov[d]?.mode==='ninguem'||gov[d]?.mode==='assembleia'||gov[d]?.mode==='consenso'))tags.push({k:'acefalo',t:'sem chefes: decisões coletivas'});
      if(kinShare>.25&&L.length>=4)tags.push({k:'cla',t:'clã: '+Math.round(kinShare*100)+'% dos pares são parentes'});
      if(fund&&s.rules.some(r=>(r.scope===g.id||r.site===fund.id)&&['deposit','give','share','build'].includes(r.kind)))tags.push({k:'comunidade',t:'comunidade com fundo comum e normas de partilha'});
      g.tags=tags;
      for(const t of tags)out.push({group:g.name,...t});
    }
    // Ofícios fechados: um saber guardado em segredo, conhecido por poucos ligados entre si.
    const guilds=[];
    for(const r of s.tech?.recipes||[]){
      const holders=s.agents.filter(a=>a.secret?.has(r.id));
      if(holders.length>=2){
        let tied=0;for(const x of holders)for(const y of holders)if(x!==y&&(x.ties.get(y.id)||0)>.5)tied++;
        if(tied>=2)guilds.push({name:s.econ.GOODS[r.out].name,n:holders.length,knowers:r.known});
      }
    }
    for(const g of guilds)out.push({group:'—',k:'guilda',t:'ofício fechado de '+g.name+': '+g.n+' guardam o segredo'});
    if(s.pol.markets.length&&m.money&&m.money.acc>.2)out.push({group:'—',k:'mercado',t:'Meio de troca observado · '+m.money.name+' · '+m.money.passes+' repasses indiretos em 20 min'});
    else if(s.pol.markets.length)out.push({group:'—',k:'mercado',t:s.pol.markets.length+' lugar(es) de troca frequente'});
    for(const st of s.pol.settlements.filter(x=>x.n>=6))out.push({group:'—',k:'assentamento',t:st.kind+' com '+st.n+' moradas'});
    s.pol.readings=out;s.pol.guilds=guilds;
    m.readings=out.map(x=>x.k);
  }

  // ---------- Ciclo ----------
  function minute(s,m){
    const P=s.pol;
    for(const a of s.agents){
      F(a);
      for(const d of DOMAINS)for(const [j,w] of a.defer[d]){const x=w*.95;if(x<.03||s.all[j]?.dead)a.defer[d].delete(j);else a.defer[d].set(j,x)}
      a.offenses*=.96;a.victimized=(a.victimized||0)*.9;
      for(const [j,w] of a.debtTo){const x=w*.985;if(x<.1||s.all[j]?.dead)a.debtTo.delete(j);else a.debtTo.set(j,x)}
      // Rituais: quem comparece reconhece quem os conduz com frequência.
      if(a.lastRitual>a.lastRitualSeen){a.lastRitualSeen=a.lastRitual;a.ritualN++}
      a.ritualN*=.97;
      // Chayanov: quanto mais bocas por braço no abrigo, mais se aceita trabalhar.
      const house=s.agents.filter(b=>b.cave===a.cave),workers=house.filter(b=>b.adult).length;
      a.drudgery=clamp(1/(1+.18*max(0,house.length/max(1,workers)-1)),.6,1);a.household=max(1,house.length/max(1,workers));
    }
    for(const g of s.groups){
      const L=g.members.map(id=>s.all[id]).filter(Boolean);
      const ritualist=L.reduce((b,x)=>(x.ritualN||0)>(b?.ritualN||0)?x:b,null);
      if(ritualist&&ritualist.ritualN>.8)for(const x of L)if(x!==ritualist&&s.frame-x.lastRitual<FPM*2.5)addDefer(x,ritualist,'rito',.3);
      // Quem mais trabalhou para erguer os fundos do grupo é ouvido sobre o que é comum.
      const f=s.world.funds.find(f=>f.built&&f.group===g.id);
      if(f&&f.builders.size){const [bid]=[...f.builders.entries()].sort((p,q)=>q[1]-p[1])[0];const b=s.all[bid];if(b&&b.group===g.id)for(const x of L)if(x!==b&&s.rng()<.3)addDefer(x,b,'partilha',.08)}
      // Quem tem mais prestígio por reputação é ouvido para falar pelo grupo.
      const fam=L.reduce((b,x)=>x.status>(b?.status||0)?x:b,null);
      if(fam)for(const x of L)if(x!==fam&&Social.rel(x,fam.id)>.6&&s.rng()<.25)addDefer(x,fam,'fala',.06);
      // Quem negociou acordos que seguem de pé ganha deferência para falar pelo grupo.
      for(const p of s.pacts){
        if(p.misses>0)continue;
        const rep=p.ga===g.id?s.all[p.a]:p.gb===g.id?s.all[p.b]:null;
        if(rep)for(const x of L)if(x!==rep&&s.rng()<.4)addDefer(x,rep,'fala',.12);
      }
      // Quem sabe muitas técnicas ganha deferência em ofícios.
      const master=L.reduce((b,x)=>(x.tech?.size||0)>(b?.tech?.size||0)?x:b,null);
      if(master&&master.tech.size>=3)for(const x of L)if(x!==master&&s.rng()<.2)addDefer(x,master,'oficio',.05);
      // Nivelamento: quem preza a partilha zomba de quem concentra demais.
      for(const x of L){if(x.cul[3]<.62)continue;for(const d of DOMAINS){const top=[...x.defer[d].entries()].sort((p,q)=>q[1]-p[1])[0];if(top&&top[1]>1.2)x.defer[d].set(top[0],top[1]*.85)}}
    }
    govern(s);
    if(typeof Faccoes!=='undefined')Faccoes.posts(s);
    Estratos.minute(s,m);
    for(const fe of P.feasts)if(!fe.done&&(s.frame>fe.until||fe.served>=fe.pot-.05)){fe.done=true;const h=s.all[fe.host];if(h&&fe.guests.size>=3&&s.rng()<.5)s.events.push({tick:s.tick,frame:s.frame,type:'ritual',agent:h.id,text:fe.guests.size+' pessoas comeram no banquete de '+h.name+'.'})}
    P.feasts=P.feasts.filter(f=>!f.done||s.frame-f.until<FPM);
    bloodMinute(s);
    warMinute(s);
    marketMinute(s,m);
    if(s.tick%3===0)settleMinute(s,m);
    localVotes(s);
    const rs=s.world.roadMinute(s.cfg.trail??160);m.trails=rs.trails;m.roads=rs.built;
    if(s.tick%2===0)readings(s,m);
    m.warsStarted=P.warsStarted||0;
    m.wars=P.wars.filter(w=>!w.over).length;
    m.localRules=s.rules.filter(r=>r.site!=null).length;
    m.gov={};for(const g of s.groups)for(const d of DOMAINS){const x=g.gov?.[d]?.mode;if(x)m.gov[x]=(m.gov[x]||0)+1}
  }
  return {init,minute,options,finish,payBlood,label,KINDS,offense,death,raided,raidPenalty,traded,moneyValues,encounter,secretFrom,learned,tally,
    truceDebts,fields,siteRule,near,addDefer,DOMAINS,DOMAIN_TEXT,MODE_TEXT,LOCAL_TEXT,hierarchy,warOf};
})();
