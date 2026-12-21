/* Laboratório local. O mesmo núcleo serve ao navegador e ao Node. */
function Laboratorio(host){
  'use strict';
  const api={World,Nature,Economy,Life,Social,Conduct,Polity,Lang,Cond,Technic,Climate,Agro,Health,Cuisine,Works,Estratos};
  const aliases={npc:'agents',mob:'world.animals',fundo:'world.funds',grupo:'groups',regra:'rules',pacto:'pacts',
    templo:'temples',obra:'works',guerra:'pol.wars',rixa:'feuds',banquete:'pol.feasts',sangue:'pol.blood',
    mercado:'pol.markets',dispositivo:'tech.devices',receita:'tech.recipes',idioma:'lang.list',
    fogo:'fires',arvore:'world.trees',pedra:'world.rocks',casa:'world.caves',lote:'world.cells',
    deposito:'world.deposits',ponte:'world.bridges',evento:'events',bem:'econ.GOODS',propriedade:'props'};
  const state=()=>host.state();
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const integer=(n,max)=>{check(Number.isInteger(n)&&n>=0&&n<=max,'Número fora do intervalo 0–'+max);return n};
  const safe=k=>!['__proto__','constructor','prototype'].includes(String(k));
  function path(p){
    const keys=String(p).split('.');keys[0]=aliases[keys[0]]||keys[0];
    return keys.join('.').split('.');
  }
  function get(p){
    return path(p).reduce((v,k)=>{
      check(safe(k)&&v!=null,'Caminho inválido '+p);
      if(v instanceof Map)return v.get(v.has(k)?k:Number(k));
      check(Object.hasOwn(v,k),'Campo ausente '+k);
      return v[k];
    },state());
  }
  const active=o=>o&&!o.dead;
  const npc=id=>{const a=state().all[id];check(active(a),'NPC ausente '+id);return a};
  const group=id=>{const g=state().groups.find(x=>x.id===id);check(g,'Grupo ausente '+id);return g};
  const obj=uid=>{const o=state().objects.get(uid);check(o,'UID ausente '+uid);return o};
  function point(o,base){
    const {x=base.x,y=base.y}=o,w=state().world;
    check(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<w.w&&y>=0&&y<w.h,'Fora do mapa');
    return {x,y};
  }
  function list(p,limit=20){
    const v=get(p),rows=v instanceof Map?[...v].map(([key,value])=>({key,value})):
      v instanceof Set?[...v]:Array.isArray(v)||ArrayBuffer.isView(v)?Array.from(v):Object.entries(v).map(([key,value])=>({key,value}));
    return rows.slice(0,integer(limit,100000)).map((r,i)=>{
      if(!r||typeof r!=='object')return {i,value:r};
      const row={i};
      for(const k of ['uid','id','key','value','kind','type','name','species','group','leader','built','dead','x','y','energy','a','b','label','text','tick','stock','rites','lastN']){
        if(Object.hasOwn(r,k)&&typeof r[k]!=='object')row[k]=r[k];
      }
      return row;
    });
  }
  function catalog(){
    const s=state(),collections={};
    for(const root of ['', 'world','pol','tech','lang','climate','agro','health','cuisine','all.0','world.cells.0','world.funds.0','cfg','stats']){
      const node=root?get(root):s;
      for(const [k,v] of Object.entries(node)){
        const key=root?root+'.'+k:k;
        if(v instanceof Map||v instanceof Set||Array.isArray(v)||ArrayBuffer.isView(v))collections[key]=v.size??v.length;
        else if(!root&&v&&typeof v==='object')collections[key]=Object.keys(v).length+' campos';
      }
    }
    return {aliases,collections,especies:Object.keys(Nature.SPECIES),bens:s.econ.KEYS,normas:Object.keys(Social.RULES),
      acoes:[...new Set([...Object.keys(Conduct.ACTS),...Economy.TECHKINDS,...[Agro,Health,Cuisine,Works,Polity].flatMap(m=>[...m.KINDS]),
        'sleep','follow','deliver','store','settle','rest','clear','upgrade','raid','assault','craft','gather','hunt','build','guard','redeem','shells','leaves','burnoffer'])].sort(),
      pactos:'aid guard fund commons third lend custody vassal peace alliance boycott exchange territory tribute defense admission access exclude union pledge gathering guardian revenge hit truce surrender nosteal nofire fundpeace replant fishtruce expedition cofound credit inform recognize share'.split(' '),
      instalacoes:Object.keys(Technic.DEVICES),oficios:Object.keys(Technic.OPS),dominios:Polity.DOMAINS,
      fenomenos:Object.keys(phenomena),observados:[...new Set(s.events.map(e=>e.type))],
      fatos:Object.keys(Cond.FACTS),doencas:Object.keys(Health.DIS),culturas:Object.keys(Agro.CROPS),obras:Object.keys(Works.DESIGNS),
      clima:Object.keys(Climate.EVENTS),fluxos:Object.keys(s.acc.flows),indicadores:Object.keys(s.stats),
      modulos:Object.fromEntries(Object.entries(api).map(([k,v])=>[k,Object.keys(v)]))};
  }
  function totals(){
    const s=state(),m={};Economy.bind(s);Economy.totals(s,m);return m.totals;
  }
  let journal=[],report,watching;
  function edit(fn,label='intervenção'){
    const s=state();host.pause(true);watch();
    const before=totals(),delta={};
    try{return fn(s,api)}
    finally{
      const after=totals();
      // A medição anterior também pertence ao histórico. Preserve a cópia publicada.
      s.prevTotals={...s.prevTotals};
      for(const [k,n] of Object.entries(after)){
        const d=n-(before[k]||0);
        if(d){s.prevTotals[k]=(s.prevTotals[k]||0)+d;delta[k]=d}
      }
      journal.push({frame:s.frame,label,delta});
      host.refresh();
    }
  }
  function patch(o,values){
    check(o&&values&&typeof values==='object','Objeto esperado');
    for(const [k,v] of Object.entries(values)){
      check(safe(k)&&Object.hasOwn(o,k)&&!['id','uid','kind','dead','group','owner','members','built'].includes(k),'Campo protegido ou ausente '+k);
      check(['number','string','boolean'].includes(typeof v)&&typeof o[k]===typeof v&&
        (typeof v!=='number'||Number.isFinite(v)),'Tipo inválido '+k);
    }
    Object.assign(o,values);
  }
  function detach(g,id){
    g.members=g.members.filter(i=>i!==id);
    if(g.leader===id)g.leader=g.members[0]??-1;
    g.gov={};
    const a=state().all[id];if(a?.group===g.id)a.group=-1;
  }
  function end(p){
    const s=state();Social.endPact(s,p);s.pacts.splice(s.pacts.indexOf(p),1);
  }
  function dissolve(g){
    const s=state();
    for(const p of [...s.pacts])if(p.ga===g.id||p.gb===g.id)end(p);
    for(const id of [...g.members])detach(g,id);
    for(const a of s.all)a.adopt?.delete(g.id);
    for(const f of [...s.world.funds,...s.temples])if(f.group===g.id)f.group=-1;
    s.rules=s.rules.filter(r=>r.scope!==g.id);
    s.pol.wars=s.pol.wars.filter(w=>w.a!==g.id&&w.b!==g.id);
    for(const k of s.feuds.keys())if(k.split(':').map(Number).includes(g.id))s.feuds.delete(k);
    s.groups.splice(s.groups.indexOf(g),1);
  }
  function choices(o){
    const ga=o.groups||o.ga?group(o.a):null,gb=o.groups||o.gb?group(o.b):null;
    const a=npc(ga?ga.leader:o.a),b=npc(gb?gb.leader:o.b);
    check(a!==b,'Partes iguais');
    const designs=ga||gb?Social.groupDesigns(state(),ga,gb,a,b):Social.designs(state(),a,b);
    return designs.map(d=>({kind:d.kind,...d.make(o.x??.2,o.y??.2)}));
  }
  function add(type,o={}){
    const s=state(),w=s.world;
    switch(type){
      case 'npc':{
        const cave=w.caves[o.cave??0];check(cave,'Casa ausente');
        const age=o.age??22,sex=o.sex??'f';
        check(age>=Life.ADULT&&Number.isFinite(age)&&['f','m'].includes(sex),'Use adulto e sexo f ou m');
        const g=o.group!=null?group(o.group):null;
        const a=s.makeAgent({...point(o,cave),cave,age,sex});
        Lang.fields(s,a);Health.prep(a);Polity.fields(a);
        if(o.name)a.name=String(o.name);
        if(g){a.group=g.id;g.members.push(a.id);Social.tie(a,s.all[g.leader],1)}
        if(cave.abandoned){cave.owner=a;cave.abandoned=false}
        return a.uid;
      }
      case 'mob':{
        const species=o.species||'cabra';check(Object.hasOwn(Nature.SPECIES,species),'Espécie inválida');
        const pen=o.pen==null?null:obj(o.pen),owner=pen?npc(o.tamer):null;
        if(pen)check(pen.kind==='plot'&&pen.fence>0,'Exige lote cercado');
        const {x,y}=point(o,pen||w.caves[0]),m=Nature.makeAnimal(w.animals.length,species,x,y,!pen);
        if(pen){m.pen=pen;m.tamer=owner.id;Social.claim(s,owner,m,2)}
        w.animals.push(m);s.register(m);return m.uid;
      }
      case 'fundo':{
        const f=o.id==null?w.funds.find(x=>!x.built):w.funds[o.id];
        check(f&&!f.built,'Escolha um local livre ou reinicie com mais fundos');
        if(o.group!=null)group(o.group);
        if(o.stock){check(Object.values(o.stock).every(v=>v>=0),'Estoque negativo');patch(f.stock,o.stock)}
        f.group=o.group??-1;f.built=true;return f.uid;
      }
      case 'grupo':{
        const members=[...new Set(o.members||[])].map(npc);check(members.length,'Informe members');
        const id=s.groupSerial++,leader=members[0],name=String(o.name||'Grupo '+id);
        for(const a of members){
          const prev=s.groups.find(g=>g.id===a.group);
          if(prev){detach(prev,a.id);if(!prev.members.length)dissolve(prev)}
          a.group=id;if(a!==leader)Social.tie(a,leader,1.2);
        }
        s.groupNames[id]=name;
        s.groups.push({id,name,leader:leader.id,members:members.map(a=>a.id),born:s.frame/Life.FPM,cul:[...leader.cul],initial:true});
        return id;
      }
      case 'regra':{
        const {kind,frac=0,emergent=true,scope=null,site=null,res='all',when='always',cond}=o;
        check(Object.hasOwn(Social.RULES,kind)&&Number.isFinite(frac)&&frac>=0&&frac<=1,'Norma ou fração inválida');
        if(scope!=null)group(scope);
        if(site!=null)check(w.funds[site]?.built,'Fundo ausente');
        Social.register(s,kind,frac,emergent,{scope,site,res,when,cond:cond?Cond.normal(cond):null});
        return s.rules.length-1;
      }
      case 'pacto':{
        const party=(id,g)=>o.groups||g?group(id):{leader:npc(id).id,id:null};
        const A=party(o.a,o.ga),B=party(o.b,o.gb);check(A.leader!==B.leader,'Partes iguais');
        if(o.kind&&o.kind!=='peace'&&!o.ta&&!o.tb){
          const option=choices(o).filter(x=>x.kind===o.kind)[o.variant??0];
          check(option,'Desenho indisponível. Use propostas ou informe ta e tb.');
          o={...o,...option};
        }
        check((o.len??25)>0,'Duração inválida');
        const clauses=cs=>(cs||[{verb:'peace'}]).map(c=>Social.C(c.verb,c.frac??0,c));
        const p=Social.imposePact(s,A,B,clauses(o.ta),clauses(o.tb),o.kind||'peace',o.len??25);
        check(p,'Partes sem representante');p.group=A.id!=null||B.id!=null;return p.id;
      }
      case 'templo':{
        const f=w.funds[o.fund??0];check(f?.built&&!s.temples.some(t=>t.fund===f.id),'Fundo indisponível');
        const id=Math.max(-1,...s.temples.map(t=>t.id))+1;
        const t={id,uid:'T'+id,kind:'temple',...point(o,f),fund:f.id,group:f.group,creed:[...s.agents[0].cul],
          officiant:o.officiant==null?null:npc(o.officiant).id,rites:0,lastN:0,founders:[]};
        s.temples.push(t);s.register(t);return t.uid;
      }
      case 'fogo':{const t=obj(o.uid);check(t.kind==='tree','Escolha uma árvore');return Life.ignite(s,t)}
      case 'ponte':{const p=w.addBridge(integer(o.y,w.h-15));return {x:p.x,y:p.y}}
      case 'propriedade':{const a=npc(o.id),t=obj(o.uid);Social.claim(s,a,t,o.value??1);return t.uid}
      case 'cerca':{const t=obj(o.uid);check(t.kind==='plot','Escolha um lote');const a=npc(o.id);t.fence=1;Social.claim(s,a,t,2);return t.uid}
      case 'rixa':group(o.a);group(o.b);check(o.a!==o.b,'Grupos iguais');s.feuds.set(Social.key2(o.a,o.b),o.value??3);return true;
      default:throw Error('Use inserir para coleções livres ou edit para estados relacionados');
    }
  }
  function remove(type,id){
    const s=state();
    switch(type){
      case 'npc':{
        const a=npc(id),g=s.groups.find(g=>g.id===a.group);Life.die(s,a,'laboratorio');
        if(g){detach(g,id);if(!g.members.length)dissolve(g)}
        break;
      }
      case 'mob':{
        const m=obj(id);check(m.kind==='animal'&&!m.dead,'Animal ausente');m.dead=true;m.hp=0;break;
      }
      case 'fundo':{
        const f=s.world.funds[id];check(f?.built,'Fundo ausente');
        check(!s.temples.some(t=>t.fund===id)&&!s.works.some(t=>!t.done&&t.fund===id),'Remova primeiro o templo ou obra');
        Object.assign(f,{built:false,stock:s.econ.bag(),group:-1,shelter:0,level:0,offerings:0,sleepers:0,
          progress:{w:0,s:0,h:0},sprog:{w:0,s:0,h:0},depositors:new Map(),builders:new Map()});
        for(const a of s.agents){if(a.fund===id)a.fund=null;a.ledger[id]={sum:{},drawn:{}}}
        s.rules=s.rules.filter(r=>r.site!==id);
        for(const p of [...s.pacts])if([...p.ta,...p.tb].some(c=>c.fund===id||c.obj===f.uid))end(p);
        break;
      }
      case 'grupo':dissolve(group(id));break;
      case 'regra':integer(id,s.rules.length-1);s.rules.splice(id,1);break;
      case 'pacto':{const p=s.pacts.find(x=>x.id===id);check(p,'Pacto ausente');end(p);break}
      case 'templo':{const i=s.temples.findIndex(t=>t.id===id);check(i>=0,'Templo ausente');s.objects.delete(s.temples[i].uid);s.temples.splice(i,1);break}
      case 'rixa':s.feuds.delete(id);break;
      case 'cerca':{const t=obj(id);check(t.kind==='plot','Exige lote');check(!s.world.animals.some(n=>!n.dead&&n.pen===t),'Cercado ocupado');t.fence=0;break}
      case 'propriedade':{const t=obj(id);for(const i of t.claims.keys())s.all[i]?.claims.delete(id);t.claims.clear();s.props.delete(id);break}
      default:throw Error('Tipo sem remoção gerenciada');
    }
    return true;
  }
  function watch(){
    const s=state();
    if(watching===s)return report;
    watching=s;journal=[];
    report={inicio:s.tick,opcoes:{},acoes:{},sucessos:{},ritos:[],pactos:{},fluxos:{},erro:0};
    const count=(map,k,n=1)=>map[k]=(map[k]||0)+n;
    s.labOption=(a,t,v)=>{
      const o=report.opcoes[t.kind]??={n:0,max:-Infinity};
      o.n++;o.max=Math.max(o.max,v);
    };
    s.labAction=(a,t,n)=>{count(report.acoes,t.kind);if(n>0)count(report.sucessos,t.kind)};
    s.labRite=(t,ps)=>report.ritos.push({frame:s.frame,templo:t.id,n:ps.length});
    s.labMinute=m=>{
      for(const [k,x] of Object.entries(m.flows))count(report.fluxos,k,x);
      report.erro=Math.max(report.erro,Math.abs(m.error));
      report.guerras=m.warsStarted;report.fim=m.tick;
    };
    s.labRequests??=new Map();
    const old=s.probePact;
    s.probePact=(k,ok,x,y)=>{
      old?.(k,ok,x,y);
      const r=report.pactos[k]??={avaliados:0,viaveis:0};
      r.avaliados++;if(ok)r.viaveis++;
    };
    return report;
  }
  function advance(frames,stop){
    const s=state();host.pause(true);watch();
    integer(frames,1200000);
    try{
      for(let i=0;i<frames;i++){
        if(stop&&stop(s,report))break;
        Economy.advance(s);
        if(s.frame%Life.FPM===0)check(report.erro<1e-8&&Object.values(s.stats.flows).every(Number.isFinite),'Balanço inválido no minuto '+s.tick);
      }
    }finally{
      for(const a of s.agents){a.px=a.x;a.py=a.y}
      host.refresh();
    }
    return {frame:s.frame,min:s.tick,pop:s.agents.length,erro:report.erro};
  }
  // Edição estrutural avançada para coleções sem fábrica. Índices físicos são explícitos.
  function raw(p,key,value,del){
    const v=get(p);check(safe(key),'Chave inválida');
    if(v instanceof Map){if(del)v.delete(key);else v.set(key,value)}
    else if(v instanceof Set){if(del)v.delete(key);else v.add(key)}
    else if(Array.isArray(v)){
      if(del)v.splice(integer(key,v.length-1),1);
      else v.splice(key==null?v.length:integer(key,v.length),0,value);
    }else if(ArrayBuffer.isView(v)){v[integer(key,v.length-1)]=del?0:value}
    else {check(v&&typeof v==='object','Coleção inválida');if(del)delete v[key];else v[key]=value}
    return true;
  }
  // Referências JSON permitem passar instâncias reais às funções do motor.
  function resolve(v){
    if(Array.isArray(v))return v.map(resolve);
    if(!v||typeof v!=='object')return v;
    if(Object.hasOwn(v,'$ref'))return v.$ref==='s'?state():get(v.$ref);
    if(Object.hasOwn(v,'$uid'))return obj(v.$uid);
    if(Object.hasOwn(v,'$map'))return new Map(resolve(v.$map));
    if(Object.hasOwn(v,'$set'))return new Set(resolve(v.$set));
    return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,resolve(x)]));
  }
  function call(name,args=[]){
    const [mod,key]=name.split('.');
    check(Object.hasOwn(api,mod)&&Object.hasOwn(api[mod],key)&&typeof api[mod][key]==='function','Função ausente');
    check(Array.isArray(args),'Passe uma lista JSON');
    return edit(()=>api[mod][key](...resolve(args)),name);
  }
  const phenomena={
    morte:'vítima [agressor]',ferida:'vítima dano [agressor]',doenca:'npc chave dose',laco:'a b peso',rancor:'a b peso',
    autoridade:'a b domínio',captura:'captor vítima saque',multa:'infrator vítima',estrada:'célula',dia:'fração',
    cheia:'true ou false',tecnica:'npc instalação',nascimento:'mãe grávida',encontro:'a b',extinguir:'uid da árvore'
  };
  const help={
    mapa:'mapa [colecao|especies|acoes|modulos|normas|doencas|clima|fluxos|indicadores]',
    listar:'listar npc 12',ver:'ver all.0.energy',novo:'novo {"seed":"a1","population":30}',
    add:'add mob {"species":"lobo"}',rem:'rem npc 2',set:'set all.0 {"energy":45}',
    estoque:'estoque c0 {"f":8}',mover:'mover a0 300 300',passo:'passo 1',rodar:'rodar 5',
    relatorio:'relatorio [acoes|opcoes|pactos|fluxos|ritos]',historico:'historico',pausa:'pausa',continuar:'continuar',
    inserir:'inserir feuds "0:1" 3',apagar:'apagar feuds "0:1"',evento:'evento doenca 0 chave 1',
    pedir:'pedir 0 hunt',cancelar:'cancelar 0',lote:'lote ["listar grupo","rodar 1"]',foco:'foco a0',
    chamar:'chamar Life.day [{"$ref":"s"}]',campos:'campos all.0',eventos:'eventos',ajuda:'Manual completo em CONSOLE.md'
  };
  function trigger(kind,a,b,c){
    const s=state();
    switch(kind){
      case 'morte':Life.die(s,npc(a),b==null?'laboratorio':'conflito',b==null?null:npc(b));break;
      case 'ferida':Life.hurt(s,npc(a),b,'conflito',c==null?null:npc(c));break;
      case 'doenca':return Health.expose(s,npc(a),b,c??1);
      case 'laco':Social.tie(npc(a),npc(b),c??1);break;
      case 'rancor':Social.grudge(npc(a),b,c??1);break;
      case 'autoridade':check(Polity.DOMAINS.includes(c),'Domínio ausente');Polity.addDefer(npc(a),npc(b),c,2);break;
      case 'captura':Estratos.capture(s,npc(a),npc(b),c??1);break;
      case 'multa':Polity.offense(s,npc(a),npc(b),npc(a));break;
      case 'estrada':s.world.buildRoad(integer(a,s.world.road.length-1));break;
      case 'dia':s.dayOffset=Math.round(a*Life.DAY)-s.frame%Life.DAY+Life.DAY;break;
      case 'cheia':s.world.flood(Boolean(a));break;
      case 'tecnica':check(Object.hasOwn(Technic.DEVICES,b),'Instalação ausente');npc(a).devKnow.add(b);break;
      case 'nascimento':check(npc(a).pregnant,'Exige gestação');return Life.birth(s,npc(a)).uid;
      case 'encontro':Lang.meet(s,npc(a),npc(b));break;
      case 'extinguir':{const t=obj(a),i=s.fires.indexOf(t);check(i>=0,'Árvore sem fogo');t.burning=0;s.fires.splice(i,1);break}
      default:throw Error('Use eventos para consultar argumentos');
    }
    return true;
  }
  const commands={
    campos:p=>Object.keys(p?get(p):state()),chamar:call,eventos:()=>phenomena,propostas:choices,
    ajuda:()=>help,mapa:k=>k?catalog()[k==='colecao'?'collections':k]:catalog(),listar:list,ver:get,
    novo:(cfg={})=>{
      const options={...Economy.defaults(),...cfg};
      check(integer(options.population,Life.CAP)>0&&integer(options.funds,100)>0,'Use população e fundos positivos');
      check(Number.isFinite(options.mapSize)&&options.mapSize>=.5&&options.mapSize<=5,'Tamanho de mapa inválido');
      host.reset(options);host.pause(true);watch();return state().cfg.seed
    },
    pausa:()=>host.pause(true),continuar:()=>host.pause(false),
    add:(t,o)=>edit(()=>add(t,o),'add '+t),rem:(t,id)=>edit(()=>remove(t,id),'rem '+t),
    set:(p,v)=>edit(()=>{patch(get(p),v);return v},'set '+p),
    estoque:(id,v)=>edit(()=>{check(Object.values(v).every(n=>n>=0),'Estoque negativo');patch(obj(id).stock,v);return v},'estoque '+id),
    mover:(uid,x,y)=>edit(()=>{const o=obj(uid);check(['agent','animal'].includes(o.kind)&&active(o),'Precisa estar vivo');
      Object.assign(o,point({x,y},o),{px:x,py:y});if(o.kind==='animal'){o.tx=x;o.ty=y}
      else if(o.task?.phase==='walk'){
        const t=o.task;
        t.path=state().world.walk(o,t.dest);t.travelled=0;t.dist=t.path(0).dist;
        if(t.dist<2)t.phase='work';
      }
      return uid},'mover '+uid),
    inserir:(p,k,v)=>edit(()=>raw(p,k,resolve(v),false),'inserir '+p),apagar:(p,k)=>edit(()=>raw(p,k,null,true),'apagar '+p),
    evento:(...args)=>edit(()=>trigger(...args),'evento '+args[0]),
    pedir:(id,kind)=>edit(s=>{npc(id);s.labRequests.set(id,kind);return kind},'pedir '+id+' '+kind),
    cancelar:id=>edit(s=>s.labRequests.delete(id),'cancelar '+id),
    passo:(n=1)=>advance(n),rodar:(n=1)=>advance(n*Life.FPM),
    relatorio:k=>k?watch()[k]:watch(),historico:()=>journal,
    foco:uid=>host.focus?.(obj(uid)),lote:lines=>lines.map(exec)
  };
  function exec(line){
    const text=String(line).trim(),i=text.search(/[\[{]/);
    const words=(i<0?text:text.slice(0,i)).trim().split(/\s+/);
    const cmd=words.shift()||'ajuda';
    check(Object.hasOwn(commands,cmd),'Comando inválido. Use ajuda');
    const args=words.map(w=>{try{return JSON.parse(w)}catch{return w}});
    if(i>=0)args.push(JSON.parse(text.slice(i)));
    return commands[cmd](...args);
  }
  function panel(){
    host.pause(true);
    let d=document.getElementById('labConsole');
    if(!d){
      d=document.createElement('dialog');d.id='labConsole';
      d.style.cssText='width:min(760px,90vw);background:#162826;color:#f4efd8;border:1px solid #7aa898;border-radius:14px;padding:18px;font:15px system-ui;z-index:9999';
      d.innerHTML='<button style="float:right" aria-label="Fechar">Fechar ×</button><b>Entrevales · Laboratório</b><p>F8 · Esc fecha e mantém a pausa. Use ↑ e ↓ para recuperar comandos.</p><form style="display:flex;gap:8px"><input aria-label="Comando" autocomplete="off" style="flex:1;min-width:0;padding:10px;font:14px monospace" value="ajuda"><button>Executar</button></form><pre style="white-space:pre-wrap;overflow:auto;max-height:50vh;font:13px monospace"></pre>';
      document.body.append(d);
      const input=d.querySelector('input'),pre=d.querySelector('pre'),history=[];let pos=0;
      d.querySelector('button').onclick=()=>d.close();
      input.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();pos=Math.max(0,Math.min(history.length,pos+(e.key==='ArrowUp'?-1:1)));input.value=history[pos]||''}};
      d.querySelector('form').onsubmit=e=>{
        e.preventDefault();const line=input.value.trim();if(!line)return;
        history.push(line);pos=history.length;
        try{
          const out=exec(line),seen=new WeakSet();
          const result=JSON.stringify(out,(k,v)=>{
            if(v&&typeof v==='object'){
              if(seen.has(v))return '[referência]';seen.add(v);
              if(v instanceof Set||v instanceof Map)return [...v].slice(0,120);
              if((ArrayBuffer.isView(v)||Array.isArray(v))&&v.length>120)return Array.from(v).slice(0,120);
            }
            return v;
          },2);
          pre.textContent=('› '+line+'\n'+(result??'OK')+'\n\n'+pre.textContent).slice(0,50000);
        }catch(err){pre.textContent=err.message+'\n'+pre.textContent}
        input.select();input.focus();
      };
      pre.textContent=Object.values(help).join('\n');
    }
    if(!d.open)d.showModal();d.querySelector('input').select();
  }
  return {...commands,exec,api,edit,get,npc,obj,panel,watch,get s(){return state()},
    ate:(predicate,maxMinutes=30)=>advance(maxMinutes*Life.FPM,predicate)};
}
