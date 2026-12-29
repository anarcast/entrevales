/* Domínio de grupo: reivindicar para o grupo, bandeiras, hinos e ritos de passagem.
   Nada aqui cria "território" pronto. Há só três coisas simples:
     1. uma reivindicação de grupo sobre um objeto (o.gclaims: grupo → força), feita por alguém do grupo;
     2. bandeiras, objetos físicos fincados por alguém do grupo, que reforçam as reivindicações do grupo em volta delas
        e perdem força se ninguém as vigia nem se reúne junto delas;
     3. a identificação de cada pessoa com o seu grupo (a.ident), que sobe nos ritos junto à bandeira e no rito de
        passagem de quem acabou de crescer, e desce com o tempo.
   O que os outros fazem com isso (respeitar, ignorar, arrancar bandeiras, proibir que alguém reivindique em nome do
   grupo, pagar para que reivindique) passa pela mesma gramática de conduta (do/not) de pactos e normas: as normas
   abaixo só emergem se a prática se difundir, e os pactos só são assinados se valerem para os dois lados. */
const Claims = (() => {
  'use strict';
  const {min,max,abs,floor,exp,sqrt}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const KINDS=new Set(['claimself','claimgroup','plantflag','flagrite','pullflag']);
  // Ações que contam como "usar" um recurso (para cláusulas do tipo "não usar o que outro grupo reivindica").
  const USE=new Set(['gather','mine','extract','hunt','harvest','collect','plant','clear','slaughter','tame']);
  const CLAIMABLE=new Set(['tree','rock','deposit','plot','device','animal']);
  const claimable=(s,o)=>CLAIMABLE.has(o.kind)||CavernaUso.on(s)&&o.kind==='cave';
  // ---------- Normas sobre domínio (podem emergir ou ser dadas no início) ----------
  const NORMS={
    gclaim:{label:'Reivindicar para o grupo o que se encontra e se usa',c:{verb:'do',act:'claimgroup',tgt:{type:'any'},cond:{type:'always'}}},
    noclaimself:{label:'Não reivindicar recursos só para si',c:{verb:'not',act:'claimself',tgt:{type:'any'},cond:{type:'always'}}},
    nogclaim:{label:'Ninguém reivindica em nome do grupo por conta própria',c:{verb:'not',act:'claimgroup',tgt:{type:'any'},cond:{type:'always'}}},
    grespect:{label:'Não usar o que outro grupo reivindica',c:{verb:'not',act:'use',tgt:{type:'gclaim'},cond:{type:'always'}}},
    gdefend:{label:'Vigiar o que o grupo reivindica',c:{verb:'do',act:'guard',tgt:{type:'ourclaim'},cond:{type:'always'}}},
    noflagpull:{label:'Não arrancar bandeiras de outros grupos',c:{verb:'not',act:'pullflag',tgt:{type:'any'},cond:{type:'always'}}},
    flagrite:{label:'Reunir-se junto à bandeira do grupo para cantar o hino',c:{verb:'do',act:'flagrite',tgt:{type:'any'},cond:{type:'always'}}},
    // Espelhos das proibições acima (nogclaim ↔ gclaim já existe).
    claimself:{label:'Reivindicar recursos para si',c:{verb:'do',act:'claimself',tgt:{type:'any'},cond:{type:'always'}}},
    guse:{label:'Usar o que outro grupo reivindica',c:{verb:'do',act:'use',tgt:{type:'gclaim'},cond:{type:'always'}}},
    flagpull:{label:'Arrancar bandeiras de outros grupos',c:{verb:'do',act:'pullflag',tgt:{type:'any'},cond:{type:'always'}}}
  };
  for(const [k,n] of Object.entries(NORMS)){
    if(!Social.RULES[k])Social.RULES[k]={label:()=>n.label};
    if(!Conduct.NORMS[k])Conduct.NORMS[k]={label:n.label,c:n.c};
  }
  Object.assign(Conduct.ACTS,{claimself:'reivindicar para si',claimgroup:'reivindicar para o grupo',plantflag:'fincar bandeira',
    flagrite:'cantar o hino junto à bandeira',pullflag:'arrancar bandeiras',use:'usar'});

  // ---------- Bandeira e hino de um grupo: lidos da cultura do grupo ----------
  const PALETTE=['#d8473f','#f0a23b','#f4d35e','#6ab04c','#2f8f83','#3b7dd8','#7b5cc4','#c4508f','#f4efe2','#2b2a33','#8a5a3c','#5fc3e4'];
  const EMBLEMS=['sol','lua','peixe','árvore','pedra','espiral','olho','montanha','onda','estrela','cervo','mão'];
  const PATTERNS=['liso','listras','metade','faixa','bordas','cruz'];
  const SONG=['do Rio','da Colina','das Pedras','do Fogo','da Mata','da Chuva','do Vale','das Águas','do Vento','da Lua','do Sol','dos Antigos'];
  function hashCul(cul,salt=0){let h=2166136261^salt;for(const v of cul||[]){h^=Math.round(v*997);h=Math.imul(h,16777619)}return h>>>0}
  function banner(s,g){
    if(g.banner)return g.banner;
    const h=hashCul(g.cul,g.id*31+7),pick=(l,k)=>l[(h>>>k)%l.length];
    let c1=pick(PALETTE,0),c2=pick(PALETTE,5);if(c2===c1)c2=PALETTE[(PALETTE.indexOf(c1)+5)%PALETTE.length];
    const emblem=pick(EMBLEMS,11),pattern=pick(PATTERNS,17);
    // O hino: uma melodia curta (alturas de 0 a 7) e um nome.
    const notes=[];let x=h;for(let i=0;i<8;i++){x=Math.imul(x^(x>>>13),0x5bd1e995)>>>0;notes.push(x%8)}
    g.banner={c1,c2,emblem,pattern,born:s.frame};
    g.hymn={name:'Canto '+pick(SONG,23),notes};
    s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:g.name+' passou a ter bandeira ('+emblem+', '+pattern+') e um hino, o «'+g.hymn.name+'».'});
    return g.banner;
  }
  // ---------- Consulta: de que grupo é este objeto? ----------
  const CACHE=new WeakMap(); // por partida
  const cacheOf=s=>{let c=CACHE.get(s);if(!c)CACHE.set(s,c={m:new Map(),f:-1});return c};
  function flagsNear(s,o,R=180){
    const out=[];for(const f of s.flags||[])if(!f.dead&&abs(f.x-o.x)<R&&abs(f.y-o.y)<R){const d=dist(f,o);if(d<f.radius)out.push([f,d])}
    return out;
  }
  function gclaimsOf(s,o){
    const m=new Map(o.gclaims||[]);
    if(o.kind==='tree'||o.kind==='rock'||o.kind==='deposit'||o.kind==='device'){
      const c=s.world.cellAt(o.x,o.y);if(c?.gclaims)for(const [g,v] of c.gclaims)m.set(g,(m.get(g)||0)+.8*v);
    }
    // A bandeira reforça o que o grupo reivindica em volta dela, mais perto do mastro.
    for(const [f,d] of flagsNear(s,o))m.set(f.group,(m.get(f.group)||0)+.9*f.strength*(1-d/f.radius));
    return m;
  }
  function gowner(s,o){
    if(!o||!claimable(s,o))return null;
    const C=cacheOf(s),cache=C.m;if(s.frame-C.f>=20||s.frame<C.f){cache.clear();C.f=s.frame}
    if(cache.has(o.uid))return cache.get(o.uid);
    let best=null,bv=0,second=0;
    for(const [g,v] of gclaimsOf(s,o)){if(v>bv){second=bv;bv=v;best=g}else if(v>second)second=v}
    const r=best!=null&&bv>=.8&&bv>=1.4*second?{group:best,strength:bv}:null;
    cache.set(o.uid,r);return r;
  }
  function gclaim(s,o,g,x){
    if(!o||g==null||g<0)return;
    o.gclaims??=new Map();o.gclaims.set(g,(o.gclaims.get(g)||0)+x);cacheOf(s).m.delete(o.uid);
  }
  const G=(s,id)=>s.groups.find(g=>g.id===id)||null;
  const resOf=o=>o.kind==='tree'?(o.type==='fruit'?'f':'w'):o.kind==='rock'?'s':o.kind==='deposit'?o.res:o.kind==='animal'?'m':'g';

  // ---------- Início ----------
  function init(s){
    s.flags=[];s.flagSerial=0;s.cstats={gclaims:0,flags:0,rites:0,initiations:0,pulled:0,selfclaims:0};
    for(const a of s.agents){a.ident=a.group>=0?.4+.15*s.rng():0;a.initiated=a.adult?-1:null}
  }
  // Recém-chegados: a identificação começa pela da mãe.
  function prep(s,a){
    if(a.ident!=null)return;
    const m=s.all[a.mother];a.ident=m?.ident!=null?.5*m.ident:0;a.initiated=a.adult?-1:null;
  }
  // ---------- Opções ----------
  function options(s,a,ctx){
    prep(s,a);
    if(!a.adult||s.rng()>.5)return;
    const g=a.group>=0?G(s,a.group):null,V=ctx.V;
    const solid=clamp(a.solidarity/1.8),bold=clamp(a.boldness/1.5);
    // Recursos que a pessoa usa: candidatos a ser reivindicados por ela ou pelo grupo.
    let bestSelf=null,bs=0,bestGrp=null,bg=0;
    let n=0;
    for(const [uid,u] of a.usage){
      if(u<.6||n++>40)continue;
      const o=s.objects.get(uid);if(!o||o.dead||o.removed||!claimable(s,o))continue;
      const d=dist(a,o);if(d>450||!CavernaUso.canClaim(s,a,o))continue;
      const own=Social.owner(s,o),go=gowner(s,o);
      const worth=min(3,u)*(V[resOf(o)]||.3);
      if(!own||own.id!==a.id){const v=worth*(own?.6:1)*(go&&go.group!==a.group?.5:1)-.002*d;if(v>bs){bs=v;bestSelf=o}}
      if(g&&(!go||go.group!==a.group||go.strength<1.6)){
        // Para o grupo vale o uso de todos os membros, não só o próprio.
        let gu=0;for(const id of g.members){const m=s.all[id];if(m&&m!==a)gu+=min(1,(m.usage?.get(uid)||0)*.4)}
        const v=(worth*.6+.25*min(4,gu))*(go&&go.group!==a.group?.55:1)-.002*d;if(v>bg){bg=v;bestGrp=o}
      }
    }
    // Reivindicar para si: vale o que se tira dali; quem se identifica com o grupo e é solidário sente menos vontade.
    if(bestSelf)ctx.consider({kind:'claimself',site:bestSelf,t:.15},.2+.22*bs*(1.1-.6*(a.ident||0))*(1.15-.5*solid)-ctx.work(.15)-.6*ctx.travel(bestSelf)+(typeof Creds!=='undefined'?Creds.bias(s,a,'claimself'):0));
    if(g&&bestGrp){
      const go=gowner(s,bestGrp),risk=go&&go.group!==a.group?.25*(1.2-bold):0;
      ctx.consider({kind:'claimgroup',site:bestGrp,t:.15},.2+.4*bg*(.5+a.ident)*(.6+.6*solid)+.3*(a.ident||0)-risk-ctx.work(.15)-.6*ctx.travel(bestGrp));
    }
    if(!g)return;
    const flags=(s.flags||[]).filter(f=>!f.dead);
    const mine=flags.filter(f=>f.group===g.id);
    // Fincar bandeira: onde o grupo trabalha e ainda não há bandeira dele; mais vontade quando há intrusos.
    const fiber=fiberKey(s,a);
    if(ctx.free>.2&&(a.stock.w+a.cave.stock.w)>=(fiber?1:1.5)&&mine.length<2+floor(g.members.length/4)){
      const spot=flagSpot(s,a,g,mine);
      if(spot){
        const intr=min(2,g.intrusions||0);
        ctx.consider({kind:'plantflag',site:spot,fiber,t:.3},.3+.5*(a.ident||0)+.3*intr+(mine.length?0:.7)-ctx.work(.3)-ctx.travel(spot)-.25*(V.w||.3));
      }
    }
    // Rito junto à bandeira: ao entardecer, com quem é do grupo. Quem acabou de crescer passa pelo rito de passagem.
    if(mine.length&&(Life.isDusk(s)||s.rng()<.08)){
      const f=mine.reduce((b,x)=>dist(a,x)<dist(a,b)?x:b,mine[0]);
      if(dist(a,f)<650){
        const here=f.gather&&s.frame-f.gather.frame<90?f.gather.ids.size:0;
        const candidate=a.initiated==null&&a.adult?.35:0,elders=candidatesNear(s,g,f)>0?.15:0;
        const since=min(1,(s.frame-(g.lastRite??-1e9))/(10*FPM));
        ctx.consider({kind:'flagrite',site:f,t:.3},.2+.35*since+.3*(a.ident||0)+.25*a.cul[2]+.08*min(4,here)+candidate+elders-ctx.work(.3)-.7*ctx.travel(f));
      }
    }
    // Vigiar a bandeira quando há intrusos (é também vigiar o que o grupo reivindica).
    if(mine.length&&(g.intrusions||0)>.4){
      const f=mine[floor(s.rng()*mine.length)],h=min(a.capacity*.4,.35);
      ctx.consider({kind:'guard',site:f,h,t:h},.1+.3*(a.ident||0)*min(2,g.intrusions)-ctx.work(h)-ctx.travel(f));
    }
    // Arrancar a bandeira de outro grupo: rixa, ousadia e a bandeira estar no caminho de quem a arranca.
    for(const f of flags){
      if(f.group===g.id||dist(a,f)>420)continue;
      const feud=s.feuds?.get(Social.key2(g.id,f.group))||0;
      const inMyWay=a.usage&&[...a.usage.keys()].some(u=>{const o=s.objects.get(u);return o&&dist(o,f)<f.radius});
      const guards=[...(f.guards||[])].filter(x=>!x.dead).length;
      const v=.04+.2*min(3,feud)+.2*bold*(inMyWay?1:.3)+.1*(a.ident||0)-.3*guards-ctx.work(.2)-ctx.travel(f);
      if(v>.1)ctx.consider({kind:'pullflag',site:f,t:.2},v);
      break;
    }
  }
  function fiberKey(s,a){
    const E=s.econ;let best=null,bv=0;
    for(const k of E.KEYS){const p=E.GOODS[k].props;if(!p||!(p.F>=.4)||p.E>0||p.C||E.unit(k))continue;const q=a.stock[k]+a.cave.stock[k];if(q>=.5&&p.F>bv){bv=p.F;best=k}}
    return best;
  }
  function candidatesNear(s,g,f){let n=0;for(const id of g.members){const m=s.all[id];if(m&&m.adult&&m.initiated==null&&dist(m,f)<500)n++}return n}
  // Onde fincar: no lugar mais usado pelo grupo que ainda não está sob uma bandeira dele, em terra seca.
  function flagSpot(s,a,g,mine){
    const W=s.world;let bx=0,by=0,bw=0;
    for(const id of g.members){const m=s.all[id];if(!m)continue;
      for(const [uid,u] of m.usage||[]){if(u<.5)continue;const o=s.objects.get(uid);if(!o||o.x==null)continue;
        if(mine.some(f=>dist(f,o)<f.radius*.8))continue;
        bx+=o.x*u;by+=o.y*u;bw+=u}}
    if(bw<1)return null;
    let x=bx/bw,y=by/bw;
    for(let k=0;k<8&&(!W.dry(x,y)||W.blockAt(x,y,null,4));k++){x+=(s.rng()-.5)*40;y+=(s.rng()-.5)*30}
    if(!W.dry(x,y))return null;
    if(dist(a,{x,y})>700)return null;
    return {x,y,kind:'spot',uid:'spot'};
  }
  // ---------- Execução ----------
  function finish(s,a,t){
    const g=a.group>=0?G(s,a.group):null,o=t.site;
    switch(t.kind){
      case 'claimself':{
        if(!o||o.dead||o.removed||!CavernaUso.canClaim(s,a,o))return 0;
        Social.claim(s,a,o,1);s.cstats.selfclaims++;
        // Quem se identifica com o grupo e via aquilo como do grupo não gosta.
        for(const b of s.agents){if(b===a||b.group<0||b.group!==a.group||dist(b,o)>160)continue;
          const go=gowner(s,o);if(go?.group===b.group&&(b.ident||0)>.55){Social.observe(s,b,a.id,false,.4);Social.record(s,b,'noclaimself')}}
        a.detail='Marcou '+what(o)+' como seu.';
        if(s.rng()<.25)s.emit('fence',a.id,a.name+' marcou '+what(o)+' como seu.',1,o.x,o.y);
        return 1;
      }
      case 'claimgroup':{
        if(!g||!o||o.dead||o.removed||!CavernaUso.canClaim(s,a,o))return 0;
        // Se a pessoa tinha uma reivindicação própria ali, ela a cede ao grupo.
        const mineV=o.claims?.get(a.id)||0;
        if(mineV>0){o.claims.set(a.id,mineV*.3);gclaim(s,o,g.id,.7*mineV);Social.record(s,a,'noclaimself')}
        gclaim(s,o,g.id,1);s.cstats.gclaims++;
        Social.record(s,a,'gclaim');
        a.ident=min(1,(a.ident||0)+.02);
        // Quem usava aquilo por conta própria e não foi consultado se ressente: daí pode nascer a proibição.
        for(const b of s.agents){
          if(b===a||dist(b,o)>200)continue;
          const u=b.usage?.get(o.uid)||0;
          if(u>.6&&(b.group!==a.group||(b.ident||0)<.4)){Social.grudge(b,a.id,.3);Social.observe(s,b,a.id,false,.3);if(b.group===a.group)Social.record(s,b,'nogclaim')}
        }
        a.detail='Reivindicou '+what(o)+' para '+g.name+'.';
        if(s.rng()<.3)s.emit('fence',a.id,a.name+' reivindicou '+what(o)+' para '+g.name+'.',1,o.x,o.y);
        return 1;
      }
      case 'plantflag':{
        if(!g)return 0;
        const E=s.econ,m=s.acc;
        const cloth=t.fiber&&a.stock[t.fiber]+a.cave.stock[t.fiber]>=.5;
        if(a.stock.w+a.cave.stock.w<(cloth?1:1.5))return 0;
        m.input.w+=E.use(a,'w',cloth?1:1.5);if(cloth)m.input[t.fiber]+=E.use(a,t.fiber,.5);
        const first=!g.banner,b=banner(s,g);
        const f={id:s.flagSerial++,kind:'flag',group:g.id,x:Math.round(t.site.x),y:Math.round(t.site.y),strength:1,radius:130,born:s.frame,by:a.id,banner:b,cloth:!!cloth};
        f.uid='B'+f.id;s.register(f);s.flags.push(f);s.cstats.flags++;
        a.ident=min(1,(a.ident||0)+.05);
        s.emit('build',a.id,a.name+' fincou '+(first?'a primeira bandeira':'uma bandeira')+' de '+g.name+'.',1,f.x,f.y);
        a.detail='Fincou a bandeira de '+g.name+'.';
        s.world.resetObstacles?.();
        return 1;
      }
      case 'flagrite':{
        const f=o;if(!f||f.dead||!g||f.group!==g.id)return 0;
        if(!f.gather||s.frame-f.gather.frame>150)f.gather={frame:s.frame,ids:new Set()};
        f.gather.ids.add(a.id);f.gather.frame=s.frame;
        const present=s.agents.filter(b=>b.group===g.id&&dist(b,f)<70&&(b.task?.kind==='flagrite'||f.gather.ids.has(b.id)));
        const n=present.length;
        a.ident=min(1,(a.ident||0)+.04+.025*min(5,n-1));
        for(const b of present)if(b!==a){Social.tie(a,b,.1);Life.influence(s,a,b,.35)}
        Social.record(s,a,'flagrite');
        f.strength=min(3,f.strength+.04*n);
        g.lastRite=s.frame;s.cstats.rites++;s.acc.flagrites=(s.acc.flagrites||0)+1;
        a.singing=s.frame;
        // Rito de passagem: quem cresceu e ainda não passou por ele, diante de ao menos outra pessoa do grupo.
        if(a.initiated==null&&a.adult&&n>=2){
          a.initiated=s.frame;a.ident=min(1,a.ident+.25);a.status=min(1,(a.status||.5)+.05);
          for(const b of present)if(b!==a)Social.tie(a,b,.25);
          s.cstats.initiations++;s.acc.initiations=(s.acc.initiations||0)+1;
          s.emit('ritual',a.id,a.name+' passou pelo rito de passagem de '+g.name+' junto à bandeira, ao som do «'+(g.hymn?.name||'hino')+'».',1,f.x,f.y);
        }else if(n>=3&&s.rng()<.15)s.emit('ritual',a.id,n+' pessoas de '+g.name+' cantaram o «'+(g.hymn?.name||'hino')+'» junto à bandeira.',0,f.x,f.y);
        a.detail='Cantou o hino de '+g.name+' junto à bandeira'+(n>1?' com mais '+(n-1)+'.':'.');
        return 1;
      }
      case 'pullflag':{
        const f=o;if(!f||f.dead)return 0;
        const guards=[...(f.guards||[])].filter(x=>!x.dead&&x.group===f.group&&dist(x,f)<60);
        if(guards.length&&s.rng()<.5+.15*guards.length){
          for(const x of guards)Social.grudge(x,a.id,.8);
          a.detail='Tentou arrancar a bandeira de '+(G(s,f.group)?.name||'outro grupo')+', mas foi impedido.';
          return 0;
        }
        f.dead=true;s.cstats.pulled++;s.objects.delete(f.uid);
        if(a.group>=0)s.feuds?.set(Social.key2(a.group,f.group),(s.feuds.get(Social.key2(a.group,f.group))||0)+1.2);
        for(const b of s.agents)if(b.group===f.group){Social.grudge(b,a.id,dist(b,f)<300?.8:.3);if(dist(b,f)<400)Social.record(s,b,'noflagpull')}
        Conduct.witness(s,a,null,'flagpull',f);
        s.emit('destroy',a.id,a.name+' arrancou a bandeira de '+(G(s,f.group)?.name||'outro grupo')+'.',1,f.x,f.y);
        a.detail='Arrancou a bandeira de '+(G(s,f.group)?.name||'outro grupo')+'.';
        return 1;
      }
    }
    return 0;
  }
  function what(o){return o.kind==='tree'?(o.type==='fruit'?'uma árvore frutífera':'uma árvore'):o.kind==='plot'?'um terreno':o.kind==='rock'?'uma jazida':o.kind==='animal'?'um animal':o.kind==='deposit'?'um lugar de '+(Nature.DEPOSITS[o.res]?.name||'coleta'):'um recurso'}
  function label(s,a,t){
    const g=G(s,a.group);
    switch(t.kind){
      case 'claimself':return ['Marcando '+what(t.site)+' como seu','fence'];
      case 'claimgroup':return ['Reivindicando '+what(t.site)+' para '+(g?.name||'o grupo'),'fence'];
      case 'plantflag':return ['Fincando a bandeira de '+(g?.name||'seu grupo'),'fence'];
      case 'flagrite':return ['Cantando o hino junto à bandeira','ritual'];
      case 'pullflag':return ['Arrancando a bandeira de '+(G(s,t.site.group)?.name||'outro grupo'),'raid'];
    }
    return null;
  }
  // ---------- Ganchos chamados por Social ----------
  // Custo e resistência de usar algo que outro grupo reivindica: cautela de quem não é do grupo e quem vigia as bandeiras.
  function access(s,a,obj,mode){
    const out={cost:0,resist:0};
    if(mode==='raid'||!obj||!claimable(s,obj))return out;
    const go=gowner(s,obj);if(!go||go.group===a.group)return out;
    const flagged=flagsNear(s,obj);
    out.cost+=.035*min(3,go.strength)*(1.2-.5*clamp(a.boldness/1.5))*(flagged.length?1.6:1);
    for(const [f] of flagged)if(f.group===go.group)for(const x of f.guards||[])if(!x.dead&&x!==a&&dist(x,f)<90)out.resist+=.8*x.strength;
    return out;
  }
  // Uso de algo reivindicado por outro grupo: quem é do grupo e vê, reage; e a reivindicação automática de quem se
  // identifica com o grupo (ou segue a norma de reivindicar para ele) vai para o grupo, não para si.
  function used(s,a,obj,info){
    if(!obj||!claimable(s,obj))return;
    const go=gowner(s,obj);
    if(go&&go.group!==a.group){
      const g=G(s,go.group);if(g)g.intrusions=(g.intrusions||0)+.3;
      obj.gbreached=(obj.gbreached||0)+1;
      for(const b of s.agents){if(b.group!==go.group||dist(b,obj)>170||b.task?.kind==='sleep')continue;
        Social.observe(s,b,a.id,false,.4*(.5+(b.ident||0)));Social.grudge(b,a.id,.25+.4*(b.ident||0));Social.record(s,b,'grespect')}
      if(a.group>=0&&s.feuds)s.feuds.set(Social.key2(a.group,go.group),(s.feuds.get(Social.key2(a.group,go.group))||0)+.08);
      if(info?.got>.3&&s.rng()<.06)s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:a.id,text:a.name+' tirou '+info.got.toFixed(1).replace('.',',')+' de '+what(obj)+' que '+(g?.name||'outro grupo')+' reivindica.'});
      return;
    }
    if(a.group>=0&&!Social.owner(s,obj)&&obj.kind!=='animal'&&CavernaUso.canClaim(s,a,obj)&&((a.ident||0)>.6||Social.hasRule(s,'gclaim',a)||Social.hasRule(s,'noclaimself',a))){
      gclaim(s,obj,a.group,.1);
      return true;
    }
    return false;
  }
  // ---------- Pactos sobre domínio ----------
  const D=(verb,act,tgt,cond={type:'always'},extra={})=>({verb,act,tgt,cond,frac:0,res:'all',...extra});
  function designs(s,a,b,C){
    const out=[];
    if(a.group>=0&&a.group===b.group){
      const g=G(s,a.group);
      // Encomenda: b paga para que a reivindique para o grupo o que encontrar (incentivo).
      if(g&&g.leader===b.id)out.push({kind:'mandate',grid:true,make:(x,y)=>({ta:[D('do','claimgroup',{type:'any'},{type:'always'},{window:10})],tb:[C('give',y,{res:'food'})]})});
      // Ressalva: a promete não reivindicar para o grupo o que b usa; b dá parte do que tira dali (proibição).
      const used=[...(b.usage||new Map())].some(([,u])=>u>1);
      if(used)out.push({kind:'reserve',make:()=>({ta:[D('not','claimgroup',{type:'usedby',id:b.id})],tb:[C('give',.1,{res:'all'})]})});
    }else if(a.group>=0&&b.group>=0){
      // Reconhecimento mútuo do que cada grupo reivindica, e trégua de bandeiras.
      out.push({kind:'grecognize',make:()=>({ta:[D('not','use',{type:'gclaimof',id:b.group})],tb:[D('not','use',{type:'gclaimof',id:a.group})]})});
      // Espelho: cada um se obriga a usar o que o outro grupo reivindica.
      out.push({kind:'guseswap',make:()=>({ta:[D('do','use',{type:'gclaimof',id:b.group},{type:'always'},{window:10})],tb:[D('do','use',{type:'gclaimof',id:a.group},{type:'always'},{window:10})]})});
      if((s.flags||[]).some(f=>!f.dead&&(f.group===a.group||f.group===b.group))){
        out.push({kind:'flagtruce',make:()=>({ta:[D('not','pullflag',{type:'gclaimof',id:b.group})],tb:[D('not','pullflag',{type:'gclaimof',id:a.group})]})});
        out.push({kind:'flagswap',make:()=>({ta:[D('do','pullflag',{type:'gclaimof',id:b.group},{type:'always'},{window:10,once:true})],tb:[D('do','pullflag',{type:'gclaimof',id:a.group},{type:'always'},{window:10,once:true})]})});
      }
      // Licença: um paga para poder usar o que o outro grupo reivindica (o outro se obriga a não reivindicar contra ele).
      out.push({kind:'glicense',make:()=>({ta:[C('give',.1,{res:'all'})],tb:[D('not','claimgroup',{type:'usedby',id:a.id})]})});
    }
    return out;
  }
  // Entre grupos inteiros (votados pelos membros, como os outros pactos de grupo).
  function groupDesigns(s,A,B,a,b){
    if(!A||!B)return [];
    return [
      {kind:'gterritory',make:()=>({ta:[D('not','use',{type:'gclaimof',id:B.id}),D('not','pullflag',{type:'gclaimof',id:B.id})],tb:[D('not','use',{type:'gclaimof',id:A.id}),D('not','pullflag',{type:'gclaimof',id:A.id})]})},
      // Espelho do pacto de território: cada grupo se obriga a usar o que o outro reivindica.
      {kind:'gopen',make:()=>({ta:[D('do','use',{type:'gclaimof',id:B.id},{type:'always'},{window:10})],tb:[D('do','use',{type:'gclaimof',id:A.id},{type:'always'},{window:10})]})},
      {kind:'gcession',grid:true,make:(x,y)=>({ta:[D('not','use',{type:'gclaimof',id:B.id})],tb:[{verb:'give',frac:y*.4,res:'food'}]})}
    ];
  }
  // [custo para quem se obriga, benefício para o outro lado] por minuto. null: não é uma cláusula daqui.
  function usageOn(s,x,gid){let u=0;for(const [uid,v] of x.usage||[]){const o=s.objects.get(uid);if(o&&gowner(s,o)?.group===gid)u+=v}return u}
  function claimedBy(s,gid){let n=0;for(const o of s.objects.values())if(o.gclaims?.get(gid)>.5)n++;return n+3*(s.flags||[]).filter(f=>!f.dead&&f.group===gid).length}
  function value(s,actor,partner,c,Va,Vp){
    const t=c.tgt||{};
    // Obrigação de usar ou de arrancar (espelho das proibições): custa pouco a quem se obriga e rende pouco ao outro lado.
    if(c.verb==='do'&&(c.act==='use'||c.act==='pullflag')&&t.type==='gclaimof')return [.07+.06*clamp(actor.boldness/1.5),.04];
    if(c.act==='use'&&t.type==='gclaimof')return [.04+.18*min(3,usageOn(s,actor,t.id)),.06+.03*min(8,claimedBy(s,t.id))+.2*min(2,G(s,t.id)?.intrusions||0)];
    if(c.act==='pullflag')return [.02+.08*clamp(actor.boldness/1.5),.08+.05*min(4,(s.flags||[]).filter(f=>!f.dead&&f.group===t.id).length)];
    if(c.act==='claimgroup'&&c.verb==='do')return [.06+.12*(1-(actor.ident||0)),.1+.25*(partner.ident||0)];
    if(c.act==='claimgroup'&&c.verb==='not')return [.05+.15*(actor.ident||0),.08+.2*min(2,[...(partner.usage||new Map()).values()].filter(u=>u>1).length/3)];
    if(c.act==='claimself')return [.1,.05];
    if(c.act==='flagrite')return [.05,.08];
    if(c.act==='guard'&&t.type==='ourclaim')return [.12,.1+.1*min(2,G(s,actor.group)?.intrusions||0)];
    return null;
  }
  // Correspondência de alvo para as cláusulas de conduta.
  function target(s,a,t,site){
    switch(t.type){
      case 'gclaim':{if(site?.kind==='flag')return site.group!==a.group;const g=gowner(s,site);return !!g&&g.group!==a.group}
      case 'gclaimof':{if(site?.kind==='flag')return site.group===t.id;const g=gowner(s,site);return !!g&&g.group===t.id}
      case 'usedby':{const x=s.all[t.id];return !!x&&!!site?.uid&&(x.usage?.get(site.uid)||0)>.6}
      case 'ourclaim':{if(a.group<0)return false;if(site?.kind==='flag')return site.group===a.group;const g=gowner(s,site);return !!g&&g.group===a.group}
    }
    return undefined;
  }
  function describeTarget(s,t){
    switch(t?.type){
      case 'gclaim':return 'o que outro grupo reivindica';
      case 'gclaimof':return 'o que '+Social.groupName(s,t.id)+' reivindica';
      case 'ourclaim':return 'o que o próprio grupo reivindica';
      case 'usedby':return 'o que '+(s.all[t.id]?.name||'?')+' usa';
    }
    return null;
  }
  // ---------- Minuto: decaimento, bandeiras, identificação ----------
  function minute(s,m){
    for(const o of s.objects.values()){
      if(!o.gclaims?.size)continue;
      for(const [g,v] of o.gclaims){const x=v*.975;if(x<.05||!G(s,g)&&x<.4)o.gclaims.delete(g);else o.gclaims.set(g,G(s,g)?x:x*.9)}
    }
    for(const f of s.flags){
      if(f.dead)continue;
      const g=G(s,f.group);
      const guards=[...(f.guards||[])].filter(x=>!x.dead&&dist(x,f)<90).length;
      if(guards)for(const x of f.guards)if(!x.dead&&x.group===f.group)Social.record(s,x,'gdefend');
      f.strength=min(3,f.strength*(g?.988:.93)+.03*guards);
      f.radius=110+40*min(2,f.strength);
      if(f.strength<.15){f.dead=true;s.objects.delete(f.uid);s.emit('destroy',null,'Uma bandeira de '+(g?.name||'um grupo que já não existe')+' caiu esquecida.',0,f.x,f.y)}
    }
    if(s.flags.length>60)s.flags=s.flags.filter(f=>!f.dead);
    for(const g of s.groups){g.intrusions=(g.intrusions||0)*.85;if(g.flags==null&&s.flags.some(f=>f.group===g.id))banner(s,g)}
    for(const a of s.agents){
      prep(s,a);
      // A identificação tende a um patamar dado pela vida em grupo; bandeiras do grupo por perto a mantêm.
      const g=a.group>=0;
      let near=false;if(g)for(const f of s.flags)if(!f.dead&&f.group===a.group&&abs(f.x-a.x)<f.radius&&dist(f,a)<f.radius){near=true;break}
      // Patamar: a vida em grupo (laços com quem é do grupo, proximidade cultural) e o tamanho do grupo.
      let goal=0;
      if(g){const G0=G(s,a.group);let t=0;for(const id of G0?.members||[])if(id!==a.id)t+=min(1,a.ties.get(id)||0);goal=clamp(.2+.08*min(4,t)+.15*a.cul[2]+.1*(a.initiated>0?1:0))}
      a.ident=clamp((a.ident||0)+.03*(goal-(a.ident||0))+(near?.006:0));
      // Quem passa perto de bandeiras de outro grupo e não usa o que é delas está respeitando: a prática que pode virar norma.
      if(s.rng()<.15)for(const f of s.flags)if(!f.dead&&f.group!==a.group&&dist(f,a)<f.radius){
        const touched=a.lastObj&&gowner(s,a.lastObj)?.group===f.group;
        if(!touched)Social.record(s,a,'grespect');break;
      }
    }
    m.flags=s.flags.filter(f=>!f.dead).length;
    let gc=0;for(const o of s.objects.values())if(o.gclaims?.size&&gowner(s,o))gc++;
    m.gclaimed=gc;
    m.ident=s.agents.reduce((v,a)=>v+(a.ident||0),0)/max(1,s.agents.length);
    m.initiations=s.cstats.initiations;m.flagRites=s.cstats.rites;m.flagsPulled=s.cstats.pulled;m.selfClaims=s.cstats.selfclaims;m.groupClaims=s.cstats.gclaims;
  }
  return {KINDS,NORMS,USE,init,options,finish,label,minute,access,used,designs,groupDesigns,value,target,describeTarget,gowner,gclaim,gclaimsOf,banner,flagsNear};
})();
