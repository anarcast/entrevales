/* Condições: uma gramática simples para o "quando" das normas e cláusulas.
   Uma condição é uma lista de testes ligados por E (todas) ou OU (qualquer):
     {join:'all'|'any', items:[{f:'fato', arg:'argumento', cmp:'<', v:3, not:false}, ...]}
   Cada fato é lido do ponto de vista de quem decide (o habitante): a própria comida, o vizinho mais pobre,
   a distância até o fundo, os lobos por perto, a estação, a guerra... Os números vêm da própria simulação:
   a condição não executa nada, só diz se a norma vale agora para aquela pessoa.
   As chaves antigas (always, safe, need, low) continuam valendo como atalhos. */
const Cond = (() => {
  'use strict';
  const {min,hypot}=Math;
  const near=(a,o)=>hypot(a.x-o.x,a.y-o.y);
  const food=(s,st)=>st?s.econ.foodOf(st):0;
  const mine=(s,a)=>food(s,a.stock)+food(s,a.cave?.stock);
  const neigh=(s,a)=>(a.neighbors||[]).slice(0,6).map(i=>s.all[i]).filter(b=>b&&!b.dead);
  const myFund=(s,a)=>{
    const W=s.world.funds;
    if(a.group>=0){const g=W.find(f=>f.built&&f.group===a.group);if(g)return g}
    return a.fund!=null&&W[a.fund]?.built?W[a.fund]:null;
  };
  const isPred=o=>o.kind==='animal'&&!o.dead&&!o.pen&&typeof Nature!=='undefined'&&Nature.SPECIES[o.species]?.predator;
  const RES={f:'frutas',g:'grãos',m:'carne',w:'madeira',s:'pedra',c:'conchas',v:'folhas',p:'peixe'};
  // Lugares e coisas do mundo cuja distância (ou presença) pode ser testada.
  const PLACES={
    fundo:{label:'o fundo comum',list:s=>s.world.funds.filter(f=>f.built)},
    templo:{label:'um templo',list:s=>s.temples||[]},
    fogo:{label:'um incêndio',list:s=>s.fires||[]},
    lobo:{label:'um predador',list:s=>[...s.objects.values()].filter(isPred)},
    caverna:{label:'a própria caverna',list:(s,a)=>a.cave?[a.cave]:[]},
    agua:{label:'a água',list:s=>[...s.objects.values()].filter(o=>o.kind==='shore')},
    estranho:{label:'alguém de outro grupo',list:(s,a)=>s.agents.filter(b=>b!==a&&b.adult&&b.group!==a.group)},
    parente:{label:'um parente',list:(s,a)=>s.agents.filter(b=>b!==a&&typeof Life!=='undefined'&&Life.kin(a,b))}
  };
  const nearest=(s,a,k)=>{const P=PLACES[k];if(!P)return 1e9;let d=1e9;for(const o of P.list(s,a))d=min(d,near(a,o));return d};
  const within=(s,a,k,r=160)=>{const P=PLACES[k];if(!P)return 0;let n=0;for(const o of P.list(s,a))if(near(a,o)<r)n++;return n};
  // Ofícios: o bem que a pessoa mais produz (se for bem mais que os outros) ou o papel que a prática lhe deu.
  const CRAFTS={f:'coletor de frutas',w:'lenhador',s:'minerador',g:'agricultor',m:'caçador',p:'pescador',k:'artesão',guard:'guarda',raider:'saqueador',fighter:'combatente'};
  const ROLES={servo:'servo','senhor feudal':'senhor feudal','trabalhador assalariado':'trabalhador assalariado',capitalista:'capitalista',guerreiro:'guerreiro',oficiante:'oficiante','político':'político',nobre:'nobre','pessoa escravizada':'pessoa escravizada'};
  const craftOf=(s,a)=>{
    if(typeof Social!=='undefined'){for(const r of ['guard','fighter','raider'])if(Social.role(a,r))return r}
    const R=a.rate||{};let tot=0,best=null,bv=0;
    for(const k in R){const v=R[k]||0;tot+=v;if(v>bv){bv=v;best=k}}
    return best&&tot>.1&&bv>=.4*tot?best:null;
  };
  // Fatos: rótulo, tipo (num, bool ou lista de valores), argumento opcional e leitura.
  const FACTS={
    energia:{label:'Minha energia',type:'num',max:100,get:(s,a)=>a.energy},
    saude:{label:'Minha saúde',type:'num',max:100,get:(s,a)=>a.hp??100},
    comida:{label:'Minha comida (mão e caverna)',type:'num',max:30,get:mine},
    bem:{label:'Quanto tenho de',type:'num',max:30,arg:RES,get:(s,a,r)=>(a.stock?.[r]||0)+(a.cave?.stock?.[r]||0)},
    vizinhoPobre:{label:'Comida do vizinho mais pobre',type:'num',max:30,get:(s,a)=>{let m=1e9;for(const b of neigh(s,a))m=min(m,mine(s,b));return m<1e9?m:0}},
    famintos:{label:'Vizinhos com fome',type:'num',max:6,get:(s,a)=>neigh(s,a).filter(b=>b.energy<40).length},
    fundo:{label:'Comida no meu fundo',type:'num',max:60,get:(s,a)=>{const f=myFund(s,a);return f?food(s,f.stock):0}},
    temFundo:{label:'Existe fundo do meu grupo ou vizinhança',type:'bool',get:(s,a)=>!!myFund(s,a)},
    distancia:{label:'Distância até',type:'num',max:600,arg:Object.fromEntries(Object.entries(PLACES).map(([k,v])=>[k,v.label])),get:(s,a,k)=>min(9999,nearest(s,a,k))},
    perto:{label:'Quantos há por perto de',type:'num',max:10,arg:Object.fromEntries(Object.entries(PLACES).map(([k,v])=>[k,v.label])),get:(s,a,k)=>within(s,a,k)},
    cardume:{label:'Estoque do recurso mais próximo (%)',type:'num',max:100,arg:{p:'peixe',r:'juncos',u:'trigo silvestre',n:'nozes',y:'mel'},get:(s,a,r)=>{
      let best=null,d=1e9;for(const o of s.objects.values())if(o.kind==='deposit'&&o.res===r){const x=near(a,o);if(x<d){d=x;best=o}}
      return best?100*best.stock/Math.max(1e-6,best.max):0}},
    noite:{label:'É noite',type:'bool',get:s=>typeof Life!=='undefined'&&Life.isNight(s)},
    seca:{label:'Secura do lugar onde estou (0 a 1,5)',type:'num',max:1.5,get:(s,a)=>s.dryAt?s.dryAt(a):0},
    gente120:{label:'Pessoas acordadas a menos de 120 px (sem contar a si)',type:'num',max:20,get:(s,a)=>s.agents.reduce((n,b)=>n+(b!==a&&!b.dead&&b.energy>20&&Math.hypot(b.x-a.x,b.y-a.y)<120?1:0),0)},
    pedra:{label:'Pedra que carrego e guardo no abrigo',type:'num',max:20,get:(s,a)=>(a.stock.s||0)+(a.cave?.stock?.s||0)},
    fogueira120:{label:'Há fogueira acesa a menos de 120 px',type:'bool',get:(s,a)=>typeof Fogueiras!=='undefined'&&Fogueiras.lit(s).some(h=>Math.hypot(h.x-a.x,h.y-a.y)<120)},
    estacao:{label:'Estação do ano',type:'enum',values:{primavera:'primavera','verão':'verão',outono:'outono',inverno:'inverno'},get:s=>typeof Climate!=='undefined'&&Climate.seasonOf?Climate.seasonOf(s):'primavera'},
    incendio:{label:'Há incêndio no vale',type:'bool',get:s=>(s.fires?.length||0)>0},
    guerra:{label:'Meu grupo está em guerra',type:'bool',get:(s,a)=>typeof Polity!=='undefined'&&!!Polity.warOf(s,a)},
    ataque:{label:'Um parente ou alguém do grupo foi atacado há pouco',type:'bool',get:(s,a)=>(s.attacks||[]).some(x=>s.frame-x.frame<360&&x.victim!==a.id&&((a.group>=0&&x.group===a.group)||(typeof Life!=='undefined'&&s.all[x.victim]&&Life.kin(a,s.all[x.victim]))))},
    idade:{label:'Minha idade (anos)',type:'num',max:70,get:(s,a)=>a.age||0},
    filhos:{label:'Filhos vivos',type:'num',max:8,get:(s,a)=>(a.kids||[]).filter(id=>s.all[id]&&!s.all[id].dead).length},
    gravida:{label:'Estou grávida ou amamentando',type:'bool',get:(s,a)=>!!(a.pregnant||a.lactating)},
    doente:{label:'Estou doente',type:'bool',get:(s,a)=>typeof Health!=='undefined'&&Health.doente(a)},
    enfermidade:{label:'Meu nível de enfermidade (0 a 10)',type:'num',max:10,get:(s,a)=>typeof Health!=='undefined'?10*Health.sick(a):0},
    grupo:{label:'Tamanho do meu grupo',type:'num',max:60,get:(s,a)=>a.group>=0?(s.groups.find(g=>g.id===a.group)?.members.length||0):0},
    semGrupo:{label:'Não tenho grupo',type:'bool',get:(s,a)=>!(a.group>=0)},
    foraGrupo:{label:'Há alguém de outro grupo por perto',type:'bool',get:(s,a)=>s.agents.some(b=>b!==a&&b.adult&&b.group!==a.group&&near(a,b)<160)},
    estranhamento:{label:'Estranhamento cultural das pessoas próximas',type:'num',max:1,get:(s,a)=>{let v=0;for(const b of neigh(s,a))v=Math.max(v,Life.estrangement(a,b));return v}},
    status:{label:'Meu prestígio (%)',type:'num',max:100,get:(s,a)=>100*(a.status||0)},
    // Especialidade e papel (o "quem" de uma regra ou pacto): o ofício principal vem do que a pessoa mais produz; os papéis, da prática e dos estratos.
    oficio:{label:'Meu ofício é',type:'bool',arg:CRAFTS,get:(s,a,r)=>craftOf(s,a)===r},
    papel:{label:'Meu papel é',type:'bool',arg:ROLES,get:(s,a,r)=>!!(a.roles||[]).includes(r)},
    parceiroOficio:{label:'Há por perto alguém cujo ofício é',type:'bool',arg:CRAFTS,get:(s,a,r)=>neigh(s,a).some(b=>craftOf(s,b)===r)},
    populacao:{label:'População do vale',type:'num',max:150,get:s=>s.agents.length},
    tempo:{label:'Minutos desde o início',type:'num',max:240,get:s=>s.frame/120}
  };
  const CMP={'<':'menor que','<=':'até','>':'maior que','>=':'pelo menos','==':'igual a','!=':'diferente de'};
  // Atalhos antigos do editor.
  const LEGACY={
    safe:{join:'all',items:[{f:'comida',cmp:'>=',v:3}]},
    need:{join:'all',items:[{f:'vizinhoPobre',cmp:'<',v:1}]},
    low:{join:'all',items:[{f:'temFundo',cmp:'==',v:1},{f:'fundo',cmp:'<',v:3}]}
  };
  const normal=w=>!w||w==='always'?null:typeof w==='string'?LEGACY[w]||null:w.items?.length?w:null;
  // Um item pode ser outro grupo de condições ({join, items}), para combinar E com OU: (A e B) ou (C e D).
  function group(s,a,e){return e.join==='any'?e.items.some(t=>one(s,a,t)):e.items.every(t=>one(s,a,t))}
  const one=(s,a,t)=>t.items?group(s,a,t):atom(s,a,t);
  function atom(s,a,t){
    const F=FACTS[t.f];if(!F)return true;
    let x=F.get(s,a,t.arg);
    let ok;
    if(F.type==='enum'){ok=t.cmp==='!='?x!==t.v:x===t.v}
    else{
      if(F.type==='bool')x=x?1:0;
      const v=+t.v;
      ok=t.cmp==='<'?x<v:t.cmp==='<='?x<=v:t.cmp==='>'?x>v:t.cmp==='>='?x>=v:t.cmp==='!='?x!==v:x===v;
    }
    return t.not?!ok:ok;
  }
  const KEYS=new WeakMap();
  // Avaliação com memória curta: a mesma condição para a mesma pessoa no mesmo quadro sai do cache.
  function test(s,a,w){
    const e=normal(w);if(!e)return true;
    let key=KEYS.get(e);if(!key){key=JSON.stringify(e.items)+e.join;KEYS.set(e,key)}
    const c=a.__cond;
    if(c&&c.f===s.frame){const r=c.m.get(key);if(r!==undefined)return r}
    else a.__cond={f:s.frame,m:new Map()};
    let r;
    try{r=group(s,a,e)}catch(err){r=true}
    a.__cond.m.set(key,r);
    return r;
  }
  const num=v=>String(Math.round(+v*10)/10).replace('.',',');
  function textAtom(t){
    const F=FACTS[t.f];if(!F)return '?';
    const arg=t.arg&&F.arg?' '+F.arg[t.arg]:'';
    let out;
    if(F.type==='bool')out=((t.cmp!=='!=')===(+t.v===1)?'':'não é verdade que ')+F.label.toLowerCase()+(F.arg&&t.arg?' '+F.arg[t.arg]:'');
    else if(F.type==='enum')out=F.label.toLowerCase()+(t.cmp==='!='?' não é ':' é ')+t.v;
    else out=F.label.toLowerCase()+arg+' '+CMP[t.cmp]+' '+num(t.v);
    return (t.not?'não (':'')+out+(t.not?')':'');
  }
  function text(w){
    const e=normal(w);if(!e)return 'sempre';
    const join=e.join==='any'?' ou ':' e ';
    return e.items.map(t=>t.items?'('+text(t)+')':textAtom(t)).join(join);
  }
  // Quantas condições simples (folhas) a condição tem: serve para estimar quão rara é a ocasião.
  const leaves=w=>{const e=normal(w);return e?e.items.reduce((n,t)=>n+(t.items?leaves(t):1),0):0};
  return {FACTS,CMP,LEGACY,PLACES,CRAFTS,ROLES,craftOf,test,text,normal,leaves};
})();
