/* Economia em tempo contínuo.
   Economy.advance(s) avança um subpasso fixo de 0,5 s simulado; 120 subpassos formam um minuto.
   Cada agente decide sozinho quando termina o que estava fazendo. A aleatoriedade vem de s.rng.
   O motor não conhece "propriedade": só controle imediato, esconderijos, guardas e acordos (Social). */
const Economy = (() => {
  'use strict';
  const {min,max,sqrt,log1p,abs,exp,floor}=Math;
  const EPS=1e-8, FPM=120, SPEED=2.1, HAND=8;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const GOODS={
    f:{name:'frutas',food:1,rot:1},g:{name:'grãos',food:1,rot:.2},m:{name:'carne',food:1.7,rot:2},
    w:{name:'madeira'},s:{name:'pedra'},
    kw:{name:'machado de madeira',tool:'axe',tier:1},ks:{name:'machado de pedra',tool:'axe',tier:2},
    pw:{name:'picareta de madeira',tool:'pick',tier:1},ps:{name:'picareta de pedra',tool:'pick',tier:2},
    hw:{name:'enxada de madeira',tool:'hoe',tier:1},hs:{name:'enxada de pedra',tool:'hoe',tier:2},
    lw:{name:'lança de madeira',tool:'spear',tier:1},ls:{name:'lança de pedra',tool:'spear',tier:2},
    tc:{name:'tocha',tool:'torch',tier:1},
    vz:{name:'vela',tool:'candle',tier:1},
    // Armas de longo alcance: o arco (madeira e pontas de pedra) e os dardos de arremesso (cavalaria.js usa o alcance na caça).
    ar:{name:'arco e flechas',tool:'bow',tier:2},dd:{name:'dardos',tool:'dart',tier:1},
    c:{name:'conchas',rot:0,symbolic:true},v:{name:'folhas',rot:.35,symbolic:true},
    p:{name:'peixe',food:1.4,rot:1.7},a:{name:'argila',rot:0},j:{name:'junco',rot:.02},o:{name:'minério de cobre',rot:0},l:{name:'sal',rot:0},
    // Ingredientes dos biomas e dos animais domesticados.
    r:{name:'raízes',food:.9,rot:.3},u:{name:'cogumelos',food:.6,rot:1.2},n:{name:'castanhas',food:1.5,rot:.04},q:{name:'temperos',rot:.1},
    z:{name:'ervas medicinais',rot:.35},y:{name:'feijão',food:1.1,rot:.04},t:{name:'tâmaras',food:1.1,rot:.15},i:{name:'mel',food:1.3,rot:0},
    e:{name:'ovos',food:1.2,rot:1},h:{name:'leite',food:.9,rot:2.2},cr:{name:'carroça',rot:0,cart:1},ad:{name:'adubo',rot:.03},
    // Minérios, carvões e metais (oficios.js): extraídos com picareta, fundidos com carvão na forja.
    fe:{name:'minério de ferro',rot:0},ag:{name:'minério de prata',rot:0},au:{name:'pepitas de ouro',rot:0},cm:{name:'carvão mineral',rot:0},cv:{name:'carvão vegetal',rot:.005},
    bc:{name:'cobre',rot:0},bf:{name:'ferro',rot:0},bp:{name:'prata',rot:0,symbolic:true},bo:{name:'ouro',rot:0,symbolic:true},
    // Fibras, peles e tinturas: matéria das roupas.
    al:{name:'algodão',rot:.01},la:{name:'lã',rot:.01},pe:{name:'pele crua',rot:.12},cc:{name:'couro curtido',rot:.004},
    tu:{name:'urucum',rot:.05},ta:{name:'anil',rot:.05},tj:{name:'açafroa',rot:.05},co:{name:'cocos',food:1.2,rot:.06},sm:{name:'sal marinho',rot:.01},fl:{name:'flores',rot:.12},rs:{name:'resina',rot:.002},ce:{name:'cera',rot:.002},pp:{name:'própolis',rot:.004},pu:{name:'púrpura',rot:.02},es:{name:'especiarias',rot:.04},
    // Materiais finitos do interior das cavernas; so entram no estoque ao minerar.
    gu:{name:'guano',rot:.04,caveRaw:true},sl:{name:'salitre',rot:0,caveRaw:true},ex:{name:'enxofre',rot:0,caveRaw:true},
    cq:{name:'cristal',rot:0,caveRaw:true},ct:{name:'calcita',rot:0,caveRaw:true},cg:{name:'cogumelo de caverna',rot:1.4,caveRaw:true},
    // Pecas feitas na forja e pelo carpinteiro.
    kf:{name:'machado de ferro',tool:'axe',tier:3,forge:true},pf:{name:'picareta de ferro',tool:'pick',tier:3,forge:true},
    hf:{name:'enxada de ferro',tool:'hoe',tier:3,forge:true},lf:{name:'lança de ferro',tool:'spear',tier:3,forge:true},
    ac:{name:'couraça de couro',rot:.004,unit:true,armor:.22},am:{name:'armadura de ferro',rot:0,unit:true,armor:.45,forge:true},
    gr:{name:'grelha de ferro',rot:0,unit:true,forge:true},cn:{name:'canoa',rot:.003,unit:true,boat:1,needTool:'axe'},vl:{name:'barco à vela',rot:.002,unit:true,boat:2,needTool:'axe'}
  };
  if(typeof Seda!=='undefined')GOODS.cs=Seda.good;
  // Espaços para bens que ainda não existem: a técnica os preenche quando alguém descobre uma combinação.
  const SLOT_N=42,INACTIVE={name:'—',inactive:true,rot:0};
  for(let i=0;i<SLOT_N;i++)GOODS['x'+i]=INACTIVE;
  const BASEGOODS=Object.keys(GOODS).filter(k=>!GOODS[k].inactive);
  const KEYS=Object.keys(GOODS), TOOLS=KEYS.filter(k=>GOODS[k].tool), FOOD=['m','f','g','p'], ROTTING=[], DECAYING=[], PACKS=[];
  // Bens unitários (ferramentas, carroça, mochilas, recipientes, enfeites): só existem em unidades inteiras.
  // Não se gastam em frações: cada recipiente de bens guarda o desgaste acumulado da unidade em uso
  // (0 a 1); quando chega a 1, uma unidade inteira se quebra e sai da contabilidade como insumo.
  const unit=k=>{const g=GOODS[k];return !!g&&!g.inactive&&!!(g.tool||g.tools||g.cart||g.unit)};
  const whole=(k,x)=>unit(k)?floor(x+1e-9):x;
  const WEAR=new WeakMap();
  const wearOf=b=>{let w=WEAR.get(b);if(!w){w={};WEAR.set(b,w)}return w};
  // Cada simulação tem seus próprios bens derivados; ao avançar uma, a tabela é ajustada a ela.
  let bound=null,LOOSE=[];
  function relist(){
    TOOLS.length=0;FOOD.length=0;ROTTING.length=0;DECAYING.length=0;PACKS.length=0;
    for(const k of KEYS){const g=GOODS[k];if(g.inactive)continue;if(g.tool||g.tools)TOOLS.push(k);if(g.aff?.pack)PACKS.push(k);if(g.food)FOOD.push(k);if(g.rot>0)(unit(k)?DECAYING:ROTTING).push(k)}
    // Come-se primeiro o que estraga mais depressa.
    FOOD.sort((x,y)=>(GOODS[y].rot||0)-(GOODS[x].rot||0));
    // Desempenho (mesmo resultado): bens que não são ferramenta nem unidade; social.js os somava refazendo a lista a cada conta de pacto.
    LOOSE=KEYS.filter(k=>{const g=GOODS[k];return !g.inactive&&!g.tool&&!g.tools&&!g.cart&&!unit(k)});
  }
  function bind(s){
    if(bound===s)return;bound=s;
    // Módulos que guardam a partida corrente trocam junto: duas partidas na mesma página não se misturam.
    Nature.use(s);Social.use(s);if(typeof Works!=='undefined')Works.use(s);if(typeof Entes!=='undefined')Entes.use(s);if(typeof Reify!=='undefined')Reify.use(s);
    for(let i=0;i<SLOT_N;i++){const k='x'+i;GOODS[k]=s.slots?.[k]||INACTIVE}
    relist();
  }
  function define(s,k,g){(s.slots??={})[k]=g;GOODS[k]=g;relist()}
  relist();
  const RECIPES={kw:{w:.6},ks:{w:.35,s:.5},pw:{w:.7},ps:{w:.35,s:.6},hw:{w:.6},hs:{w:.35,s:.5},lw:{w:.5},ls:{w:.3,s:.4},tc:{w:.4},ar:{w:.6},dd:{w:.4},
    vz:{ce:.3,al:.05},kf:{w:.3,bf:.5},pf:{w:.3,bf:.6},hf:{w:.3,bf:.5},lf:{w:.3,bf:.4},ac:{cc:1.4},am:{bf:1.4,cc:.5},gr:{bf:.8},cn:{w:4},vl:{w:8,j:3}};
  // Esconderijos e fundos podem crescer muito, mas cada nível custa mais.
  const SILO_CAP=40,CAVE_CAP=[8,20,45,90,150,230,330], FUND_CAP=[14,36,80,170,290,440,640];
  const CAVE_UP=[null,{w:3},{w:4,s:3},{w:6,s:6},{w:9,s:10},{w:13,s:15},{w:18,s:22}], FUND_UP=[null,{w:4},{w:6,s:4},{w:9,s:8},{w:14,s:13},{w:20,s:20},{w:28,s:30}];
  const KEEP=[1,.85,.7,.55,.47,.4,.34];
  function storageKeep(s,site,level=site.level){
    const keep=KEEP[level||0]*(site.store?.rot??1);
    if(s.cfg.granaryAdvantage===0||site.kind!=='fund'||!site.built)return keep;
    const paved=s.world.road?.[s.world.cellOf(site.x,site.y)]>=2;
    return keep*(site.shelter>0||paved?.3:.5)*FundoGrupo.spoilMul(s,site);
  }
  // Construção de um fundo comum e do abrigo coletivo junto a ele: materiais e horas de trabalho.
  const FUND_BUILD={w:5,s:2,h:2.4}, SHELTER_UP=[{w:5,s:2,h:2},{w:8,s:5,h:3},{w:12,s:9,h:4.5},{w:18,s:15,h:6},{w:26,s:22,h:8},{w:36,s:32,h:10},{w:48,s:44,h:12}];
  // Módulos de mundo (clima, saúde, culinária, obras): cada um oferece só os ganchos que usa.
  const MODS=()=>[typeof Climate!=='undefined'&&Climate,typeof Agro!=='undefined'&&Agro,typeof Health!=='undefined'&&Health,typeof Cuisine!=='undefined'&&Cuisine,typeof Works!=='undefined'&&Works,typeof Claims!=='undefined'&&Claims,typeof Lands!=='undefined'&&Lands,typeof Planning!=='undefined'&&Planning,typeof Registro!=='undefined'&&Registro,typeof Estado!=='undefined'&&Estado,typeof Exercito!=='undefined'&&Exercito,typeof Fogueiras!=='undefined'&&Fogueiras,typeof Agua!=='undefined'&&Agua,typeof Urbano!=='undefined'&&Urbano,typeof Cavalaria!=='undefined'&&Cavalaria,typeof Ferraria!=='undefined'&&Ferraria,typeof Pluvio!=='undefined'&&Pluvio,typeof Genome!=='undefined'&&Genome,typeof Regras!=='undefined'&&Regras,typeof Oficios!=='undefined'&&Oficios,typeof Conselhos!=='undefined'&&Conselhos,typeof Marcos!=='undefined'&&Marcos,typeof Reify!=='undefined'&&Reify,typeof Knowledge!=='undefined'&&Knowledge,typeof Moral!=='undefined'&&Moral,typeof Relig!=='undefined'&&Relig,typeof Ideology!=='undefined'&&Ideology].filter(Boolean);
  // Capacidade de carga: as mãos, mais uma carroça se houver.
  // A mochila (a melhor que a pessoa tem) aumenta o que se leva no corpo.
  function packOf(a){
    let best=null,bv=0;
    for(const k of PACKS){const v=GOODS[k].aff.pack;if(v>bv&&(a.stock[k]||0)+(a.cave?.stock[k]||0)>=1){best=k;bv=v}}
    return best;
  }
  const hand=a=>{const p=packOf(a);const hz=a.mount&&!a.mount.dead&&a.mount.train>=.25?HAND*(.35+.5*a.mount.train)*((a.stock.cr||0)>.5?1.6:1):0;return HAND*(1+1.1*min(1,(a.stock.cr||0)+(a.cave?.stock.cr||0)))+(p?HAND*.55*GOODS[p].aff.pack:0)+hz};
  // Obstáculos: árvores e jazidas perto de onde se quer construir, plantar ou cercar.
  const CLEAR_R={fund:46,shelter:58,cave:30};
  const DEFAULTS={miraMovimento:1,armasCorpo:0,seed:'abc',fogoAncestral:1,relatoFundo:1,planLag:0,population:48,funds:6,scarcityF:.25,scarcityW:.3,scarcityS:.35,growth:1,prodF:1,prodW:1,prodK:1,
    prodS:1,prodG:1,hunting:1,wild:1,docile:1,fertility:1,utility:1,disutility:1,crowding:1,collective:1,spoilage:.08,
    altruism:1,pressure:1,gossip:1,punishment:1,evolve:true,contribution:0,reciprocity:0,protection:0,rho:.62,terms:[],
    fecundity:1,mortality:1,nightDanger:1,fireSpread:1,drift:1,conformity:1,diversity:1,learning:1,specialization:1,groups:[],
    escritaRelatos:1,mapSize:2.4,innovation:1,ecology:1,war:1,institutions:1,trail:80,languages:3,langDrift:1,climate:1,disease:1,cuisine:1};
  const bag=()=>{const b={};for(const k of KEYS)b[k]=0;return b};
  // Uma encomenda contém apenas as chaves dos bens carregados.
  const quantity=b=>{let n=0;for(const k of KEYS)n+=b[k]??0;return n};
  const load=b=>{let n=0;for(const k of KEYS){const x=b[k];if(x)n+=unit(k)?.3*x:x}return n};
  const foodOf=b=>{let n=0;for(const k of FOOD)n+=b[k];return n};
  const fmt=x=>x.toFixed(1).replace('.',',');
  const word=k=>GOODS[k]?.name||k;
  function gini(values){
    values.sort((a,b)=>a-b);let t=0,w=0;
    for(let i=0;i<values.length;i++){t+=values[i];w+=(2*i+1-values.length)*values[i]}
    return t>EPS?clamp(w/(values.length*t)):0;
  }
  const names=("Lia Beto Íris Joel Dara Tom Nina Caio Luna Juca Raí Cora Dalva Davi Mel Bento Léo Mai Rui Ana Dora Teo Luísa Érico Noé Luma Nara Gael Vini Ju Ema Hugo Ivo Liz Mila Yuri Lua Zeca Jô Ravi Bia Tito Zoe Bob Vivi Rita Ian Sofia Uli Tainá Ágata Cris Raul Nilo Lila Luan Jade Yara Iara Jéssica Ulisses Joana Olívia César Sara Yumi Moa Eno Tiê Nino Pedro Elisa Alan Duda Ney Raquel Heitor Carlota Omar Isis Cleo Lara Felipe Eva Alice Aila Bruno Mia Mara Maia Max Theo Abel Paulo Lucas Dandara Dália").split(' ').filter((x,i,l)=>l.indexOf(x)===i);
  const shuffle=(list,rng)=>{for(let i=list.length-1;i>0;--i){const j=floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list};
  function stats(tick){
    return {tick,fruit:0,wood:0,tools:0,stone:0,grain:0,meat:0,food:0,gini:0,energy:0,pacts:0,cooperation:0,
      flows:{own:0,gift:0,common:0,raid:0,trade:0,teach:0,credit:0,rent:0,tribute:0,wage:0,work:0,forced:0,repay:0,compensation:0},
      produced:bag(),input:bag(),eaten:bag(),spoiledBag:bag(),lost:bag(),
      consumed:0,spoiled:0,surplus:0,balance:0,labor:0,need:0,inputW:0,wearK:0,error:0,collectors:0,deposits:0,
      due:0,honored:0,raids:0,guarding:0,direct:0,gross:0,rules:0,emergent:0,games:0,mixed:0,sequential:0,
      planted:0,harvested:0,crops:0,fenced:0,hunts:0,kills:0,attacks:0,tamed:0,domestic:0,wildAnimals:0,
      tokens:0,tokenValue:0,tokenMoves:0,issued:0,redeemed:0,defaults:0,swaps:0,violations:0,punish:0,gossip:0,
      properties:0,claimed:0,groups:0,grouped:0,statusGini:0,shelter:0,breaches:0,priceCV:null,prices:{},
      population:0,children:0,adults:0,women:0,births:0,deaths:0,deathCauses:{},pregnant:0,matings:0,refusals:0,unions:0,
      exclusiveF:0,exclusiveM:0,guardedF:0,guardedM:0,patriarchy:0,control:0,sat:0,cultDiv:0,estr:0,cultMean:null,
      rituals:0,offerings:0,burned:0,fires:0,treesBurned:0,arson:0,fundsBuilt:0,sheltered:0,groupPacts:0,votes:0,
      merges:0,splits:0,meanAge:0,specialization:0,estrBoycott:0,controlM:0,reproRules:0,groupList:[]};
  }
  function totals(s,m){
    const t=bag();
    const addB=b=>{for(const k of KEYS)t[k]+=b[k]};
    for(const a of s.agents){addB(a.stock);addB(a.carry)}
    for(const o of s.world.caves)addB(o.stock);
    for(const o of s.world.camps)addB(o.stock);
    for(const o of s.world.funds)addB(o.stock);
    for(const w of s.works||[])if(w.consStock)addB(w.consStock);
    if(typeof Estantes!=='undefined')Estantes.each(s,addB);
    for(const a of s.dead||[]){addB(a.stock);addB(a.carry)}
    // Ferramentas emprestadas saem da caverna do dono e ficam com quem pegou até a devolução.
    for(const a of s.agents.concat(s.dead||[]))for(const b of a.borrowed||[])if(t[b.key]!=null)t[b.key]+=b.n;
    for(const d of s.tech?.devices||[])if(!d.dead&&d.stock>0)t[d.type==='armadilha'?'m':'p']+=d.stock;
    // Grão guardado nas reservas mútuas (reserva.js) continua sendo comida do vale: entra na conta de conservação.
    for(const r of s.reservas||[])t.g+=r.g;
    m.fruit=t.f;m.wood=t.w;m.stone=t.s;m.grain=t.g;m.meat=t.m;m.food=foodOf(t);
    m.tools=TOOLS.reduce((v,k)=>v+t[k],0);
    m.totals=t;
  }
  function measure(s,m){
    const wealth=[];m.energy=0;
    for(const a of s.agents){
      m.energy+=a.energy/s.agents.length;
      wealth.push(quantity(a.stock)+quantity(a.carry)+quantity(a.cave.stock));
    }
    totals(s,m);
    m.surplus=m.gross*(1-(s.cfg.rho??.62));
    m.gini=gini(wealth);
    m.pacts=s.pacts.filter(p=>!p.misunderstood).length;m.rules=s.rules.length;m.emergent=s.rules.filter(r=>r.emergent).length;
    m.games=s.games?.n||0;m.mixed=s.games?.mixed||0;m.sequential=s.games?.seq||0;
    m.due=s.games?.due||0;m.honored=s.games?.honored||0;m.cooperation=m.due?m.honored/m.due:0;
    m.consumed=FOOD.reduce((v,k)=>v+m.eaten[k],0);
    m.spoiled=FOOD.reduce((v,k)=>v+m.spoiledBag[k]+m.lost[k],0);
    const foodMade=FOOD.reduce((v,k)=>v+m.produced[k],0);
    m.foodProduced=foodMade;
    m.balance=foodMade-m.consumed-m.spoiled-FOOD.reduce((v,k)=>v+m.input[k],0);
    m.direct=m.flows.gift;
    m.inputW=m.input.w;m.wearK=TOOLS.reduce((v,k)=>v+m.input[k],0);
    m.crops=s.world.cells.filter(c=>c.crop).length;
    m.fenced=s.world.cells.filter(c=>c.fence>0).length;
    m.domestic=s.world.animals.filter(n=>!n.wild).length;
    m.wildAnimals=s.world.animals.filter(n=>n.wild).length;
    const live=s.tokens.filter(t=>!t.dead);
    m.tokens=live.length;m.tokenValue=live.reduce((v,t)=>v+t.value,0);
    m.shelter=s.world.caves.reduce((v,c)=>v+c.level,0)/max(1,s.world.caves.length);
    const L=s.agents;
    m.population=L.length;m.children=L.filter(a=>!a.adult).length;m.adults=L.length-m.children;m.women=L.filter(a=>a.sex==='f'&&a.adult).length;
    m.pregnant=L.filter(a=>a.pregnant).length;
    m.sat=L.reduce((v,a)=>v+a.sat,0)/max(1,L.length);
    m.meanAge=L.reduce((v,a)=>v+a.age,0)/max(1,L.length);
    m.fundsBuilt=s.world.funds.filter(f=>f.built).length;
    // Especialização: quanto do trabalho de cada adulto se concentra na atividade principal.
    let sp=0,ns=0;
    for(const a of L){if(!a.adult)continue;const v=Object.values(a.exp),t=v.reduce((x,y)=>x+y,0);if(t>.5){sp+=max(...v)/t;ns++}}
    m.specialization=ns?sp/ns:0;
    Social.measure(s,m);
    if(s.prevTotals){
      let e=0;
      for(const k of KEYS){
        const d=m.totals[k]-s.prevTotals[k]-m.produced[k]+m.input[k]+m.eaten[k]+m.spoiledBag[k]+m.lost[k];
        e=max(e,abs(d));
      }
      m.error=e;
    }
    s.prevTotals=m.totals;
  }

  // ---------- Criação ----------
  function create(cfg,world,rng){
    for(const [k,v] of Object.entries(DEFAULTS))if(cfg[k]==null)cfg[k]=Array.isArray(v)?[]:v;
    Nature.extend(world,cfg);
    const s={cfg,world,rng,frame:0,tick:0,agents:[],all:[],events:[],effects:[],history:[],pacts:[],rules:[],tokens:[],stats:null,
      objects:new Map(),fires:[],graves:[],dayOffset:Math.round(.04*Life.DAY),slots:{}};
    bound=null;bind(s);
    // Canal visual (AN-1, #664): só avisa a tela; sem texto nem sorteio, ignorado sem tela (s.visualOn).
    s.vis=[];s.visualOn=false;s.visual=(t,d)=>{if(s.visualOn&&s.vis.length<300)s.vis.push({t,d})};
    s.emit=(type,agent,text,amount=0,x,y)=>{
      const a=s.all[agent];
      if(text)s.events.push({tick:s.tick,frame:s.frame,type,text,agent});
      if(a||x!=null)s.effects.push({type,agent,amount,x:x??a?.x,y:y??a?.y});
    };
    const order=shuffle(names.slice(),rng);
    let nameIndex=0;
    const reg=o=>{o.claims??=new Map();o.guards??=new Set();o.crew??=0;s.objects.set(o.uid,o)};
    s.register=reg;
    // Fábrica de agentes: usada no início e a cada nascimento.
    s.makeAgent=o=>{
      const id=s.all.length,base=order[nameIndex%order.length],round=floor(nameIndex/order.length);nameIndex++;
      const energy=o.energy??66+31*rng();
      const a={
        id,uid:'a'+id,type:'agent',kind:'agent',name:base+(round?' '+(round+1):''),
        x:o.x,y:o.y,cave:o.cave,fund:null,stock:bag(),carry:bag(),production:bag(),promised:{},
        action:'Explorando a clareira',detail:'Procurando recursos nas redondezas.',
        walking:false,dir:rng()<.5?-1:1,taskType:'eat',progress:0,task:null,queue:[],
        energy,strength:.5+energy/115,capacity:.42+.012*energy,ate:0,demand:0,q:1,
        solidarity:.2+1.6*rng(),boldness:.3+1.2*rng(),
        skill:{f:.72+.6*rng(),w:.72+.6*rng(),k:.72+.6*rng(),s:.72+.6*rng(),g:.72+.6*rng(),h:.72+.6*rng()},
        exp:{f:0,w:0,k:0,s:0,g:0,h:0,b:0,raid:0,violence:0,guard:0},learn:{},
        effort:.8+.4*rng(),appetite:.8+.4*rng(),threat:0,target:null,extra:0,
        wait:floor(rng()*50),trips:0,lastGot:0,lastObj:null,
        tokens:[],know:new Map(),claims:new Set(),usage:new Map(),claims0:0,status:.5,group:-1,
        borrowed:[],
        sex:o.sex,age:o.age,born:s.frame,mother:o.mother??null,father:o.father??null,kids:[],
        hp:100,cfgSpec:cfg.specialization,adult:true,child:false,dev:{work:1,pact:1,body:1},talent:Life.talents(rng),libido:.5+rng(),
        cul:Life.culture(rng,null,cfg.diversity),sat:45+20*rng(),mates:new Map(),pregnant:null,lactating:0,didRitual:{},
        tech:new Set(),devKnow:new Set(),curiosity:.35+1.15*rng()
      };
      for(const k of KEYS)a.promised[k]=0;
      reg(a);s.all.push(a);s.agents.push(a);
      if(s.ready)Social.join(s,a);
      return a;
    };
    // Estratos de idade distribuídos pela população: mesmo com poucos fundadores,
    // cada simulação começa com coortes ao longo da pirâmide, sem depender de sorteio agrupado.
    const initialAges=cfg.pyramid===0?null:Array.from({length:cfg.population},(_,i)=>{
      const q=(i+rng())/cfg.population;
      return 15-25*Math.log(1-q*(1-Math.exp(-2)));
    });
    if(initialAges)for(let i=initialAges.length-1;i>0;i--){const j=floor(rng()*(i+1));[initialAges[i],initialAges[j]]=[initialAges[j],initialAges[i]]}
    for(let id=0;id<cfg.population;id++){
      // Ninguém começa com caverna: só com um pouso improvisado no chão (sem sprite, sem melhorias) que guarda o pouco que se leva.
      const st=world.starts[id],cave={x:st.x,y:st.y,type:'camp',id:-1-id,camp:true,spawn:st.spawn,stock:Object.assign(bag(),{f:1.3+1.4*rng()}),level:0,kind:'cave',uid:'k'+id};
      // Idade dos fundadores (#200): com cfg.pyramid (padrão) segue uma pirâmide decrescente de 15 a 65 anos, para que a
      // geração inicial não envelheça e morra toda junto; cfg.pyramid=0 volta ao sorteio antigo (só 15–41).
      const age=initialAges?initialAges[id]:15+26*Math.pow(rng(),1.4);
      const a=s.makeAgent({x:cave.x+Math.round(18*rng()-9),y:cave.y+6+Math.round(7*rng()),cave,sex:rng()<.5?'f':'m',age});
      cave.owner=a;world.camps.push(cave);
    }
    // Famílias fundadoras (#200): cada mulher pode chegar com filhos nascidos nos anos anteriores, espaçados como os
    // partos de verdade e com chance cfg.pyramidKids de cada um ter nascido e sobrevivido. O pai é o homem mais próximo
    // com idade compatível. Nada além disso: os filhos moram com a mãe e crescem pelas regras normais.
    const founderKids=[];
    if(cfg.pyramid!==0){
      const men=s.agents.filter(a=>a.sex==='m'),pk=cfg.pyramidKids??.45;
      for(const w of s.agents.filter(a=>a.sex==='f'&&a.age>=17)){
        let dad=null,bd=Infinity;
        for(const m of men){if(m.age<w.age-8||m.age>w.age+20)continue;const d=Math.hypot(m.x-w.x,m.y-w.y);if(d<bd){bd=d;dad=m}}
        for(let c=3.5*rng();c<15;c+=3.5+2*rng()){
          if(w.age-c<17||w.age-c>44||rng()>=pk)continue;
          const k=Life.makeChild(s,w,dad,c);
          const d=Math.min(1,c/14);k.dev={work:d,pact:d,body:d};k.energy=75;k.hp=90;
          w.kids.push(k.id);if(dad)dad.kids.push(k.id);
          if(c<1.5)w.lactating=Math.max(w.lactating||0,Math.round((1.5-c)*Life.YEAR));
          founderKids.push(k);
        }
      }
    }
    // Cavernas livres: sem dono até alguém ocupá-las.
    for(const c of world.caves){c.stock=bag();c.owner=null;c.abandoned=true;c.wild=true;c.level=0;c.kind='cave';c.uid='c'+c.id}
    // Locais de fundo: clareiras onde um fundo comum pode ser construído. Nenhum existe no início.
    for(const f of world.funds){
      f.stock=bag();f.level=0;f.kind='fund';f.uid='F'+f.id;
      f.built=false;f.progress={w:0,s:0,h:0};f.shelter=0;f.sprog={w:0,s:0,h:0};f.builders=new Map();f.offerings=0;f.sleepers=0;f.group=-1;
    }
    for(const t of world.trees){t.season=rng()*Math.PI*2;t.kind='tree';t.uid='t'+t.id;t.burning=0}
    // Lotes ocupados por árvores ou pedras: só se planta ou cerca depois de limpar.
    for(const o of world.trees.concat(world.rocks)){const c=world.cellAt(o.x,o.y);if(c.arable)(c.block??=[]).push(o)}
    for(const list of [world.trees,world.rocks,world.cells,world.animals,world.caves,world.camps,world.funds,world.shores,world.deposits])for(const o of list)reg(o);
    s.release=(a,t)=>release(s,a,t);
    s.natureLabor=0;
    s.econ={values:a=>values(s,a),use,draw,bag,foodOf,quantity,load,KEYS,FOOD,TOOLS,GOODS,HAND,hand,give:transfer,toolTier,sk,FUND_BUILD,SHELTER_UP,KEEP,
      contest,wearTool,produce:(s2,a,r,n)=>produce(s2,a,r,n),define:(k,g)=>define(s,k,g),BASEGOODS,believed,learnPlot:learn,stock,
      unit,whole,move,wearUnit:(a,k,x)=>wearUnit(s,a,k,x),wornOf,passWear,mkTask:(a,o)=>task(s,a,o)};
    Technic.init(s);
    Social.init(s);
    Lang.init(s);
    if(typeof Polity!=='undefined')Polity.init(s);
    // Módulos novos se registram no próprio arquivo, sem editar a linha MODS (fonte de conflito entre PRs; docs/GIT_PROTOCOLO.md §7):
    //   (globalThis.EntrevalesMods??=[]).push({nome:'Pluvio',ordem:100,mod:Pluvio});
    // Entram depois dos de MODS, por ordem e depois por nome (determinístico).
    const extraMods=(globalThis.EntrevalesMods||[]).slice().sort((x,y)=>(x.ordem??100)-(y.ordem??100)||(x.nome<y.nome?-1:x.nome>y.nome?1:0)).map(x=>x.mod).filter(Boolean);
    s.mods=MODS();for(const M of extraMods)if(!s.mods.includes(M))s.mods.push(M);for(const M of s.mods)M.init?.(s);
    // Filhos fundadores: o genoma é herdado dos pais (no momento da criação os pais ainda não tinham genoma).
    if(typeof Genome!=='undefined')for(const k of founderKids){const m=s.all[k.mother],f=k.father!=null?s.all[k.father]:null;if(m?.genome){k.genome=null;Genome.birth(s,k,m,f)}}
    s.ready=true;
    s.stats=stats(0);
    measure(s,s.stats);
    s.acc=stats(1);
    return s;
  }

  // ---------- Natureza viva ----------
  function renew(s,m){
    const {growth,spoilage}=s.cfg,W=s.world,minute=s.frame/FPM;
    const base=1-Math.pow(1-clamp(spoilage,0,.99),1/FPM);
    if(s.frame%10===0){
      for(const h of W.shores)if(h.stock<h.max)h.stock=min(h.max,h.stock+10*.07*growth/FPM);
      for(const t of W.trees){
        if(t.burning>0||t.removed)continue;
        if(t.burnt&&t.regrow<=0)t.burnt=false;
        if(t.type==='fruit'&&t.regrow>0){t.regrow=max(0,t.regrow-10);if(t.regrow<=0)t.stock=0;continue}
        if(t.type==='fruit'){
          const season=1+.35*Math.cos(minute*Math.PI/18+t.season);
          t.stock=min(t.max,t.stock+10*t.max*.4*season*growth*(s.grow?s.grow(t):1)/(5.5*FPM));
        }else if(t.regrow>0){
          t.regrow=max(0,t.regrow-10);
          if(t.regrow<=0){t.stock=t.max;t.regrow=0}
        }else if(t.stock<t.max)t.stock=min(t.max,t.stock+10*.055*growth/FPM);
      }
      for(const r of W.rocks)if(r.stock<r.max&&!r.removed)r.stock=min(r.max,r.stock+10*.012*growth/FPM);
      Technic.every10(s);
      for(const M of s.mods||[])M.every10?.(s);
      for(const c of W.cells){
        const p=c.crop;if(!p)continue;
        if(p.growth<1)p.growth=min(1,p.growth+10*growth*(p.speed||1)*(s.grow?s.grow(c):1)*(.55+.45*(c.fert+(c.ash||0)))/(5.5*FPM));
        else if((p.ripe=(p.ripe||0)+10)>9*FPM){const T=s.tot??={};T.safraPerdida=(T.safraPerdida||0)+(p.yield||0);T.safraPerdidaLotes=(T.safraPerdidaLotes||0)+1;if(typeof Lavoura!=='undefined')Lavoura.lost(s,p.planter);c.crop=null;s.emit('destroy',null,'',0,c.x,c.y)}
      }
    }
    // Entropia dos estoques: tudo que é orgânico se degrada; recipientes, celeiros, sal e secagem retardam.
    const rot=(b,keep=1)=>{
      for(const k of ROTTING){const v=b[k];if(v<=0)continue;const x=v*base*GOODS[k].rot*keep;b[k]-=x;m.spoiledBag[k]+=x}
      // Bens unitários orgânicos (trançados, cestos) envelhecem por inteiro: o desgaste se acumula até uma unidade se desfazer.
      for(const k of DECAYING){const v=b[k];if(!(v>=1))continue;const w=wearOf(b);w[k]=(w[k]||0)+v*base*GOODS[k].rot*keep;
        while(w[k]>=1&&b[k]>=1){w[k]-=1;b[k]-=1;m.spoiledBag[k]+=1}}
    };
    if(s.frame%60===0)for(const c of W.caves.concat(W.funds))c.store=Technic.storeOf(s,c);
    // Mochila forrada ou revestida protege a comida que se leva no corpo.
    for(const a of s.agents){const p=PACKS.length?packOf(a):null,dry=p?GOODS[p].aff.dry||0:0;rot(a.stock,1-dry);rot(a.carry,1-dry)}
    const fr=typeof Estacoes!=='undefined'&&Estacoes.on(s)?Estacoes.frio:()=>1,gl=typeof BiomasNovos!=='undefined'&&BiomasNovos.on(s)?o=>BiomasNovos.guarda(s,o)*(typeof Despensa!=='undefined'?Despensa.guarda(s,o):1):()=>1; // neve e frio conservam o que está guardado
    for(const c of W.caves)rot(c.stock,storageKeep(s,c)*fr(c)*gl(c));
    for(const c of W.camps)rot(c.stock,KEEP[0]*.8*fr(c)*gl(c));
    for(const f of W.funds)rot(f.stock,storageKeep(s,f)*fr(f)*gl(f));
    for(const w of s.works||[])if(w.consStock)rot(w.consStock,.8);
    if(typeof Estantes!=='undefined')Estantes.each(s,(bag,o)=>rot(bag,o.kind==='cave'||o.kind==='fund'?storageKeep(s,o):.8));
    animals(s,m);
  }
  const SPEC=n=>Nature.SPECIES[n.species]||{};
  function animals(s,m){
    const W=s.world,rng=s.rng,VE=typeof Visao!=='undefined'&&Visao.on(s),FA=typeof Fauna!=='undefined'&&Fauna.on(s);
    for(const n of W.animals){
      if(n.dead)continue;
      if(n.hibernating)continue;
      if(n.cool>0)n.cool--;
      if(n.rideAt!=null&&s.frame-n.rideAt<8)continue;
      let speed=n.speed;
      if(!n.wild&&n.pen){
        const p=n.pen;
        if(dist(n,{x:n.tx,y:n.ty})<3||rng()<.006){const sp=p.kind==='land'?min(.9*p.r,70):15;n.tx=p.x+(rng()-.5)*2*sp;n.ty=p.y+(rng()-.5)*1.7*sp}
        speed*=dist(n,p)>(p.kind==='land'?p.r:40)?2:.5;
      }else if(SPEC(n).predator&&!n.leaving&&s.frame%10===n.id%10&&n.cool<=0){
        // Predadores procuram presas próximas: crianças, enfraquecidos e, à noite, quem dorme desprotegido.
        // Tochas os afastam; muros também.
        const night=Life.isNight(s),P=SPEC(n).predator;
        // Feras noturnas (onça, suçuarana) dormem de dia e caçam longe à noite.
        if(SPEC(n).nocturnal&&!night){n.prey=null;continue}
        let best=null,bd=(night?(SPEC(n).nocturnal?280:210):130)*min(1.3,P);
        const sleepingPack=night?s.agents.filter(a=>a.task?.kind==='sleep'&&dist(a,n)<82):[];
        if(sleepingPack.length>=4&&night&&!(UrsoInvasao.on(s)&&n.caveTarget)){
          n.prey=null;
          const away=Math.atan2(n.y-sleepingPack[0].y,n.x-sleepingPack[0].x);
          n.tx=clamp(n.x+Math.cos(away)*150,20,W.w-20);n.ty=clamp(n.y+Math.sin(away)*150,40,W.h-20);
          n.cool=Math.max(n.cool,80);
          continue;
        }
        for(const a of s.agents){
          const d=dist(a,n);if(d>=bd)continue;
          if(VE&&!Visao.fera(s,n,a))continue;
          if(night&&(toolTier(a,'torch')&&d<90||s.cfg.fireTactics!==0&&Fogueiras.lightAt(s,a,n)))continue;
          if(s.walled?.(a))continue;
          if(a.dentro&&Dentro.escondida(a,n))continue; // CV-4: quem está na caverna não é presa de fera comum
          const sleeping=night&&a.task?.kind==='sleep';
          const weak=!a.adult||a.energy<70||a.hp<60||(night&&(sleeping||Life.defense(s,a)<.45));
          // Com fome, a fera arrisca atacar gente; saciada, só ataca os fracos à noite.
          const hungry=(n.food??.5)<.55;
          if((hungry&&(weak||rng()<.2*P)||night&&weak&&rng()<.3)&&!(a.task?.kind==='guard')){best=a;bd=d}
        }
        for(const g of W.animals)if(SPEC(g).docile&&!g.dead&&!(g.pen&&(g.pen.fence>0||g.pen.kind==='land'))){const d=dist(g,n);if(d<bd){best=g;bd=d}}
        n.prey=best;
        if(typeof UrsoFome!=='undefined')UrsoFome.fury(s,n);
      }else if(!n.leaving&&(dist(n,{x:n.tx,y:n.ty})<4||rng()<.004)){
        // Procura de comida: entre alguns lugares, o de mais pasto no hábitat; quem gosta de bando vai para perto dos seus.
        const G=n.genes||{roam:.5,herd:.5};
        let bx=n.x,by=n.y,bs=-1e9;
        const mate=G.herd>.4?W.animals.find(o=>o!==n&&!o.dead&&o.species===n.species&&abs(o.x-n.x)<220&&abs(o.y-n.y)<220):null;
        for(let k=0;k<5;k++){
          const a=rng()*6.28,d=30+rng()*(60+160*G.roam);
          const tx=clamp(n.x+Math.cos(a)*d,20,W.w-20),ty=clamp(n.y+Math.sin(a)*d,40,W.h-20);
          if(W.bank(tx,ty)<10)continue;
          // Espécie de ilha (tartaruga) só anda onde há ilha: o hábitat 'ilha' não é um nome de bioma.
          const isl=SPEC(n).island;if(isl&&W.island&&!W.island(tx,ty))continue;
          const c=W.cellAt(tx,ty),home=isl?1:SPEC(n).habitat?.includes(W.biome(tx,ty))?1:0;
          const sc=(c?.veg||0)*(1.2-(n.food??.5))+.6*home+(mate?-G.herd*Math.hypot(tx-mate.x,ty-mate.y)/200:0)+.2*rng()+(FA?Fauna.gosta(s,n,tx,ty):0);
          if(sc>bs){bs=sc;bx=tx;by=ty}
        }
        n.tx=bx;n.ty=by;
      }
      // Fuga: bichos selvagens que não são predadores correm de gente; os mais ousados deixam chegar mais perto.
      if(n.wild&&!SPEC(n).predator&&!SPEC(n).venom&&s.frame%10===n.id%10){
        const fl=(25+110*(1-(n.genes?.bold??.5)))*(FA?Fauna.foge(s,n):1);
        for(const a of s.agents){if(abs(a.x-n.x)<fl&&abs(a.y-n.y)<fl&&a.adult&&(!VE||Visao.arisco(s,n,a))&&!((a.task?.kind==='tame'||a.task?.kind==='conviver'||a.task?.kind==='adotar')&&a.task.site===n)&&!(a.task?.kind==='hunt'&&a.task.site===n&&s.rng()<.85)){const g=Math.atan2(n.y-a.y,n.x-a.x);n.tx=clamp(n.x+Math.cos(g)*120,20,W.w-20);n.ty=clamp(n.y+Math.sin(g)*120,40,W.h-20);n.fleeing=20;break}}
      }
      if(typeof Combate!=='undefined')Combate.animal(s,n,bite);
      if(n.dead)continue;
      if(n.fleeing>0){n.fleeing--;speed*=1.7}
      // Cobras: não perseguem, mas picam quem passa muito perto.
      if(SPEC(n).venom&&n.wild&&s.frame%20===n.id%20&&n.cool<=0){
        for(const a of s.agents)if(!a.dentro&&abs(a.x-n.x)<9&&abs(a.y-n.y)<9&&rng()<.25){
          n.cool=600;m.attacks++;
          if(typeof Health!=='undefined')Health.expose(s,a,'veneno',.6+.4*rng());
          s.emit('attack',a.id,a.name+' foi picad'+(a.sex==='f'?'a':'o')+' por uma cobra.',4);break;
        }
      }
      if(n.prey&&n.cool<=0&&SPEC(n).predator){
        if(n.prey.dead||dist(n,n.prey)>200||n.prey.dentro&&Dentro.escondida(n.prey,n)){n.prey=null}
        else if(s.cfg.fireTactics!==0&&Life.isNight(s)&&Fogueiras.lightAt(s,n.prey,n)){
          const ang=Math.atan2(n.y-n.prey.y,n.x-n.prey.x);n.prey=null;n.cool=max(n.cool,40);
          n.tx=clamp(n.x+Math.cos(ang)*100,20,W.w-20);n.ty=clamp(n.y+Math.sin(ang)*100,40,W.h-20);
          const tot=s.tot??={};tot.lightRepels=(tot.lightRepels||0)+1;
        }
        else{n.tx=n.prey.x;n.ty=n.prey.y;speed=1.9;
          if(dist(n,n.prey)<11)bite(s,m,n,n.prey);
        }
      }
      UrsoInvasao.steer(s,n);
      const dx=n.tx-n.x,dy=n.ty-n.y,d=Math.hypot(dx,dy);
      n.walking=d>1.5;
      if(n.walking){
        let ux=dx/d,uy=dy/d;
        // Troncos e pedras: o bicho desliza pela borda do obstáculo, do lado mais perto do alvo.
        const st=min(speed,d);
        let hit=W.blockAt(n.x+ux*(st+3),n.y+uy*(st+3),null,1);
        if(hit&&Math.hypot(hit.o.x-n.tx,hit.o.y-n.ty)>hit.r+4){
          const ox=n.x-hit.o.x,oy=n.y-hit.o.y,ol=Math.hypot(ox,oy)||1;
          let tx=-oy/ol,ty=ox/ol;if(tx*ux+ty*uy<0){tx=-tx;ty=-ty}
          ux=tx*.85+ox/ol*.15;uy=ty*.85+oy/ol*.15;n.bumped=s.frame;
        }
        const nx=n.x+ux*st,ny=n.y+uy*st;
        // O caribu atravessa rio a nado (migração, S2).
        if(n.species!=='caribu'&&W.near(nx,ny,8)&&!W.onBridge(nx,ny,4)){n.tx=n.x+(rng()-.5)*80;n.ty=n.y+(rng()-.5)*80}
        else if(!W.blockAt(nx,ny,null,-1)||W.blockAt(n.x,n.y,null,-1)||Math.hypot(nx-n.tx,ny-n.ty)<6){n.x=nx;n.y=ny;n.dir=dx<0?-1:1}
        else{n.tx=n.x+(rng()-.5)*60;n.ty=n.y+(rng()-.5)*60}
        n.running=speed>n.speed*1.3;
      }
      // Javalis reviram plantações sem cerca.
      if(SPEC(n).crops&&s.frame%15===n.id%15){
        const c=W.cellAt(n.x,n.y);
        if(c.crop&&c.fence<1&&rng()<.35&&!(typeof Vigia!=='undefined'&&Vigia.repels(s,n,c))){
          c.crop.growth-=.35;
          if(typeof Causal!=='undefined')Causal.harm(s,'solo',null,s.all[c.crop.planter],c.x,c.y);
          if(c.crop.growth<0){
            const who=s.all[c.crop.planter];if(typeof Lavoura!=='undefined')Lavoura.lost(s,c.crop.planter);c.crop=null;
            s.emit('destroy',null,'Um javali destruiu a plantação'+(who?' de '+who.name:'')+'.',0,c.x,c.y);
          }
        }
      }
    }
    if(s.frame%FPM===0){
      for(let i=W.animals.length-1;i>=0;i--)if(W.animals[i].dead){{const n=W.animals[i],D=(s.tot??={}).animalDeaths??={},k=n.species+':'+(n.wild?'sel':'dom')+':'+(n.cause||'?');D[k]=(D[k]||0)+1}s.objects.delete(W.animals[i].uid);W.animals.splice(i,1)}
      // Os selvagens comem, passam fome, envelhecem e se reproduzem (Nature.ecoMinute).
      Nature.ecoMinute(s,m);
      // Migração: só quando uma espécie quase some do vale, de vez em quando chega um casal de fora.
      for(const [sp,target] of Object.entries(W.targets)){
        if(!target)continue;
        const n=W.animals.filter(x=>x.species===sp&&x.wild&&!x.dead).length;
        if(n<2&&rng()<.04*(s.cfg.ecology??1))if(typeof Fauna!=='undefined'&&Fauna.on(s))Fauna.chega(s,sp);else for(let pair=0;pair<2;pair++){
          for(let k=0;k<6;k++){
            const x=30+rng()*(W.w-60),y=50+rng()*(W.h-80);
            if(W.bank(x,y)>20&&(Nature.SPECIES[sp]?.island?(W.island?.(x,y)):Nature.HABITAT[sp]?.includes(W.biome(x,y)))&&!s.agents.some(a=>abs(a.x-x)<160&&abs(a.y-y)<160)){
              const a=Nature.makeAnimal(W.animals.length,sp,x,y);W.animals.push(a);s.register(a);break;
            }
          }
        }
      }
      const pens=new Map();
      for(const n of W.animals)if(!n.wild&&!n.dead&&(n.pen||((s.cfg.cavalosCria??1)>0&&n.species==='cavalo'&&s.all[n.tamer]?.cave))){const key=n.species==='cavalo'&&(s.cfg.cavalosCria??1)>0?'H'+floor(n.x/400)+','+floor(n.y/400):n.pen.uid+':'+n.species;if(!pens.has(key))pens.set(key,[]);pens.get(key).push(n)}
      for(const list of pens.values()){
        const loose=list[0].species==='cavalo'&&(s.cfg.cavalosCria??1)>0,pen=loose?list[0]:list[0].pen,sp=list[0].species;
        // Cavalo solto junto ao abrigo do dono (sem cercado) também cria, mais devagar; antes nenhum cavalo domado se reproduzia e todos morriam de velhice.
        if(list.length>=2&&list.length<7&&(typeof Criacao==='undefined'||Criacao.cruza(s,sp))&&(loose||pen.fence>0||pen.kind==='land')&&rng()<(loose?.06:.22)){
          const b=Nature.makeAnimal(W.animals.length,sp,pen.x,pen.y,false,Nature.genesOf(rng,list[0].genes,list[1].genes));b.age=0;
          b.pen=list[0].pen;b.tamer=list[0].tamer;b.born=s.frame;if(typeof Criacao!=='undefined')Criacao.nasce(s,b,[list[0],list[1]]);
          for(const [k,v] of list[0].claims)b.claims.set(k,v*.8);
          W.animals.push(b);s.register(b);
          s.emit('tame',null,'Nasceu '+Nature.animalName(b)+(loose?' junto ao abrigo':' no cercado')+(s.all[b.tamer]?' de '+s.all[b.tamer].name:'')+'.',1,pen.x,pen.y);
        }
      }
      // Leite e ovos dos animais domesticados vão para o abrigo de quem cuida deles.
      for(const n of W.animals){
        if(n.dead||n.wild||!n.pen)continue;
        const sp=SPEC(n),who=s.all[n.tamer];if(!who||who.dead||!(sp.milk||sp.eggs||sp.wool))continue;
        const young=(n.born!=null&&s.frame-n.born<4*FPM?0:1)*(typeof Criacao!=='undefined'?Criacao.rende(s,n):1);
        if(sp.milk||sp.eggs){const k=sp.milk?'h':'e',x=(sp.milk?.35:.25)*young;if(x>0){CavernaUso.animalProduct(s,who,n.pen,k,x)}}
        // Lã: a ovelha é tosquiada aos poucos.
        if(sp.wool){const x=.12*young;if(x>0){CavernaUso.animalProduct(s,who,n.pen,'la',x)}}
      }
    }
  }
  function bite(s,m,wolf,prey){
    wolf.cool=wolf.combatHunter===prey&&s.cfg.reactiveCombat!==0?30:260;
    if(prey.kind==='agent'&&typeof Combate!=='undefined')Combate.noteHit(s,prey,wolf);
    const a=s.rng()*6.28;wolf.tx=wolf.x+Math.cos(a)*160;wolf.ty=wolf.y+Math.sin(a)*160;wolf.prey=null;
    if(s.torreN&&Torre.warns(s,wolf))return;
    if(s.caesN&&Caes.warns(s,wolf,prey))return;
    if(prey.kind==='animal'){
      if(prey.tamer!=null&&typeof Vigia!=='undefined'&&Vigia.repels(s,wolf,prey))return;
      prey.dead=true;prey.cause='predação';wolf.food=Math.min(1,(wolf.food??.5)+.6);
      s.emit('attack',null,Nature.animalName(wolf).replace(/^u/,'U')+' abateu '+Nature.animalName(prey)+(prey.tamer!=null&&s.all[prey.tamer]?' de '+s.all[prey.tamer].name:'')+'.',0,prey.x,prey.y);
      return;
    }
    const def=Life.defense(s,prey);
    // Couraça e armadura amortecem a mordida.
    const dmg=(16+14*s.rng())*(1-def)*(prey.adult?1:1.6)*(1-(s.armorOf?.(prey)||0))*(typeof UrsoFome!=='undefined'?UrsoFome.biteMul(s,wolf):1)*UrsoInvasao.biteMul(s,wolf,prey);
    prey.energy=max(0,prey.energy-dmg*.6);
    m.attacks++;
    // Quem está por perto ajuda a espantar o lobo.
    if(s.rng()<def*.45){
      wolf.dead=true;
      const meat=Math.min(wolf.meat,max(0,hand(prey)-load(prey.stock)));
      prey.stock.m+=meat;m.produced.m+=meat;
      s.emit('hunt',prey.id,prey.name+' e quem estava perto abateram '+Nature.animalName(wolf)+'.',meat);
    }else{
      s.emit('attack',prey.id,Nature.animalName(wolf).replace(/^u/,'U')+' atacou '+prey.name+(prey.task?.kind==='sleep'?' enquanto dormia':'')+'.',dmg);
      const site=prey.task?.kind==='sleep'?prey.task.site:null;if(site?.kind==='fund')site.attacks=(site.attacks||0)+1;
      for(const b of s.agents)if(b!==prey&&dist(b,prey)<200)b.danger=min(1,(b.danger||0)+.15);
      if(typeof Health!=='undefined')Health.wound(s,prey,dmg);
      Life.hurt(s,prey,dmg,wolf.species==='lobo'?'lobo':'fera:'+wolf.species);
      // AN-11 (#674): a fera que atacou investe e quem levou recua; só sinal de tela, sem mexer na simulação.
      if(s.visualOn)s.visual('golpe',{de:'b'+(wolf.uid??wolf.id??''),em:prey.id,x0:wolf.x,y0:wolf.y,x1:prey.x,y1:prey.y,dano:dmg,motivo:'fera',morreu:false,tom:prey.look?.tone??prey.id%9});
    }
  }

  // ---------- Utilidades ----------
  // Tirar de um estoque: bens unitários saem só em unidades inteiras (2,7 pedidos → 2).
  const draw=(b,r,v)=>{let t=clamp(v,0,b[r]);if(unit(r))t=floor(t+1e-9);b[r]-=t;return t};
  const stock=(a,r)=>CavernaUso.available(a,r);
  const k0=stock;
  function use(a,r,v){const d=draw(a.stock,r,v),home=CavernaUso.localBag(a);return d+(home?draw(home,r,v-d):0)}
  // Passar bens de um estoque a outro. Se a origem fica sem nenhuma unidade, o desgaste vai junto com a última.
  function move(from,to,r,v){
    const x=draw(from,r,v);if(x<=0)return 0;
    if(unit(r)&&from[r]<1){const wf=WEAR.get(from);if(wf?.[r]){if(!(to[r]>=1))wearOf(to)[r]=wf[r];wf[r]=0}}
    to[r]+=x;return x;
  }
  function transfer(from,to,r,n){if(CavernaUso.enabled(from)&&to.kind==='cave'){if(!CavernaUso.inside(from,to))return 0;n=whole(r,min(n,CavernaUso.room(bound,to)/(unit(r)?.3:1)))}const x=use(from,r,n);to.stock[r]+=x;if(x>1e-9&&typeof Regras!=='undefined')Regras.flow(from,to,r,x);return x}
  // Desgaste de um bem unitário em uso: soma ao desgaste da unidade; ao passar de 1, uma unidade inteira quebra.
  function wearUnit(s,a,k,amount){
    const box=a.stock[k]>=1?a.stock:CavernaUso.localBag(a)?.[k]>=1?a.cave.stock:null;if(!box)return 0;
    const w=wearOf(box);if(a.livro&&typeof ContaHoras!=='undefined'&&ContaHoras.on(s)){const e=a.livro,d=e.desgaste??={};d[k]=(d[k]||0)+min(amount,max(0,box[k]-(w[k]||0)))}w[k]=(w[k]||0)+amount;let broke=0;
    while(w[k]>=1&&box[k]>=1){w[k]-=1;box[k]-=1;s.acc.input[k]+=1;broke++}
    if(broke&&s.rng()<.35)s.emit('tool',a.id,a.name+' quebrou '+(GOODS[k].name.startsWith('tocha')?'a ':'')+word(k)+'.',0);
    if(broke&&a.livro&&typeof ContaHoras!=='undefined'&&ContaHoras.on(s)){const d=a.livro.quebras??={};d[k]=(d[k]||0)+broke}return broke;
  }
  function wornOf(b,k){return WEAR.get(b)?.[k]||0}
  // Numa troca (marca.js): o desgaste dos estoques de quem deu que ficaram sem nenhuma peça vai para o estoque de quem recebeu.
  function passWear(from,to,k){
    let w=0;for(const b of [from.stock,from.cave.stock]){const f=WEAR.get(b);if(b[k]<1&&f?.[k]>0){w+=f[k];f[k]=0}}
    w=min(w,.95);if(w>0){const t=wearOf(to.stock);t[k]=(t[k]||0)+w}return w;
  }
  function toolTier(a,kind){
    let t=0;
    for(const k of TOOLS)if(stock(a,k)>=.999)t=max(t,tierOf(k,kind));
    for(const b of a.borrowed||[])if(GOODS[b.key])t=max(t,tierOf(b.key,kind));
    return t;
  }
  // Qualidade de um bem como ferramenta: as de receita fixa têm nível 1 ou 2; as derivadas têm um valor contínuo.
  function tierOf(k,kind){const g=GOODS[k];return g.tool===kind?g.tier:(g.tools?.[kind]||0)}
  function toolKey(a,kind){
    let best=null,bt=0;
    for(const k of TOOLS){const v=tierOf(k,kind);if(v>bt&&stock(a,k)>=.999){best=k;bt=v}}
    return best;
  }
  const tierMult=t=>t<=0?0:t<=1?1:1+.6*(t-1);
  // Caça: a melhor arma entre lança, arco (alcance) e dardos; as de longe pesam um pouco mais que a lança do mesmo grau.
  const huntTier=(a,s)=>s&&typeof ArmasDistancia!=='undefined'&&ArmasDistancia.on(s)&&!ArmasDistancia.equipped(s,a)?toolTier(a,'spear'):max(toolTier(a,'spear'),1.15*toolTier(a,'bow'),1.3*toolTier(a,'dart'));
  // Habilidade efetiva: aptidão inata, prática acumulada (especialização), maturidade, gravidez e ânimo.
  function sk(a,k){
    const practice=1+.8*(a.cfgSpec??1)*(1-exp(-(a.exp[k]||0)/7));
    return (a.skill[k]??1)*practice*Life.workMult(a)*(.94+.12*(a.sat??50)/100)*(typeof PCD!=='undefined'?PCD.skill(a,k):1);
  }
  const EXPKEY={clear:'b',gather:null,mine:'s',plant:'g',harvest:'g',hunt:'h',tame:'h',slaughter:'h',craft:'k',build:'b',fence:'b',upgrade:'b',process:'k',tinker:'k',install:'b',repair:'b'};
  const TECHKINDS=new Set(['extract','process','tinker','install','collect','repair','plantTree']);
  // amount: fração da vida útil de uma unidade gasta neste uso (antes era tirada do estoque como fração).
  function wearTool(s,a,kind,amount){
    const k=toolKey(a,kind);if(!k)return;
    wearUnit(s,a,k,amount);
  }
  function effortCost(a,t,force=0,q=1){return a.appetite*(.23+.23*t+.31*t*t+.68*force/sqrt(q))}
  // A reserva distante continua sendo patrimônio, mas não pode alimentar a próxima tarefa.
  function foodHere(a){const local=CavernaUso.localBag(a);return foodOf(a.stock)+(local?foodOf(local):0)}
  function values(s,a){
    // A reserva conta por boca: quem sustenta filhos precisa de mais para se sentir seguro.
    const c=s.cfg,hunger=1-a.energy/100,fd=foodHere(a)/(a.household||1);
    const fv=(.16+2.3*exp(-fd/2.8)+2*hunger)*c.utility+11*hunger**6;
    // Fome de proteína: quanto mais baixa a proteína recente, mais carne e peixe valem (o corpo cobra em força, não só em energia).
    const hungerP=a.nut?clamp((.7-a.nut.prot)/.7):0,wantP=1+1.6*hungerP*(s.cfg.proteinNeed??1);
    const V={};for(const k of KEYS)V[k]=0;V.f=fv;V.g=fv*1.04;V.m=fv*1.45*wantP;V.p=fv*1.3*wantP;
    const toolsN=TOOLS.reduce((v,k)=>v+stock(a,k),0);
    const upNeed=a.cave.level<CAVE_UP.length-1&&quantity(a.cave.stock)>CavernaUso.capacity(s,a.cave,CAVE_CAP[a.cave.level]+(a.cave.store?.cap||0)+(a.cave.silo?SILO_CAP:0))*.6?.45:0;
    V.w=.05+1.35*exp(-stock(a,'w')/2.05-toolsN/4)+upNeed;
    V.s=.04+1.05*exp(-stock(a,'s')/2.2)+(a.cave.level>=1?upNeed:0);
    const use={axe:1.15,pick:.55+.5*(a.nearRocks?1:0),hoe:.5+.45*(a.planted?1:0),spear:.45+.6*min(1,a.threat+(a.danger||0))};
    {const hq=min(1,.55*(a.nut?clamp((.7-a.nut.prot)/.7):0)+.35*min(1,a.threat+(a.danger||0))+.25*(a.strategy?.explore??.5));const he=min(1,(a.exp?.h||0)/4);use.bow=.95+1.1*hq+.55*he;use.dart=.7+.8*hq+.4*he}
    // A tocha vale por permitir trabalhar à noite, afastar predadores e abrir roça com fogo.
    use.torch=.3+.55*min(1,(a.danger||0)+(Life.isNight(s)||Life.isDusk(s)?.5:0))+.25*(a.kids.length?1:0)+.25*(a.planted?1:0)+(typeof Pavor!=='undefined'?Pavor.need(s,a):0);
    // A vela vale pelo escuro que afasta (pavor.js) e só nasce onde há cera e pavio (velas.js, #312/S12). cfg.velas=0 zera o uso.
    use.candle=s.cfg.velas===0?0:(.4+1.6*(typeof Pavor!=='undefined'?Pavor.need(s,a):0)+.2*(Life.isNight(s)||Life.isDusk(s)?1:0)*(a.kids.length?1:0));
    for(const k of TOOLS){
      const g=GOODS[k];if(!g.tool)continue;
      const have=toolTier(a,g.tool);
      V[k]=g.tier>have?use[g.tool]*(g.tier===2?1.35:1)*(have?0.55:1):.06;
    }
    // Bens novos e derivados: o valor vem do que suas propriedades permitem fazer.
    const ctx={use,food:fd,hot:Life.isNight(s)||Life.isDusk(s),inputWorth:Technic.inputWorth(s,a,V)};
    for(const k of KEYS){const g=GOODS[k];if(g.inactive||g.tool||k==='f'||k==='g'||k==='m'||k==='p'||k==='w'||k==='s'||k==='c'||k==='v')continue;V[k]=Technic.value(s,a,k,V,ctx)}
    // Lenha e pedra também valem como insumo de técnicas conhecidas.
    for(const k of ['w','s','f','m','g','p'])if(ctx.inputWorth[k])V[k]=max(V[k],ctx.inputWorth[k]*exp(-stock(a,k)/3));
    if(k0(a,'tc')<1.2)V.tc=use.torch*exp(-k0(a,'tc'));
    // Bens sem uso material: valem pelo que a cultura de cada um atribui a eles.
    V.c=(.06+1.5*a.cul[0]*(.55+.6*a.cul[2]))*exp(-stock(a,'c')/4);
    V.v=(.03+.6*(.4*a.cul[0]+.6*a.cul[1]))*exp(-stock(a,'v')/3);
    for(const M of s.mods||[])M.values?.(s,a,V,stock);
    return V;
  }
  // Proteína constante dá força: quem só come fruta e grão segue disposto, mas rende menos esforço bruto (caça, luta, carga pesada).
  const protForce=a=>a.nut?(.7+.46*clamp(a.nut.prot)):1;
  const power=(a,t,k)=>a.strength*protForce(a)*log1p(2*t+1.45*k);
  const raidPower=(a,t,k)=>power(a,t,k)*(1+.32*(1-exp(-(a.exp?.raid||0)/6)));
  const success=(p,res)=>p/(p+.66*res+.09);
  function resistance(s,site,a){
    // Carregado no caminho (SPEC §18.1, Issue #117): quem leva carga além de mãos e mochila anda mais devagar e se defende pior,
    // na mesma proporção do passo (cfg.loadSlow). cfg.carryRisk=0 desliga; sem excesso de carga o fator é exatamente 1.
    if(site.kind==='agent')return site.strength*(1+.35*toolTier(site,'spear'))*(s.cfg.carryRisk===0||site.task?.phase!=='walk'?1:1/(1+.15*max(0,quantity(site.carry)-1-(PACKS.length&&packOf(site)?GOODS[packOf(site)].aff.pack||0:0))));
    let d=0;
    if(site.kind==='cave'&&!site.abandoned){const o=site.owner;if(o)d+=.55*o.strength*(dist(o,site)<70?1:.45);d+=.35*site.level}
    if(s.wallAt)d+=s.wallAt(site);
    d+=Social.access(s,a,site,'raid').resist+FundoGrupo.guardFence(s,site);
    return d;
  }
  function believed(a,cell){
    const k=a.know.get(cell.id);
    return k?{fert:k.sum/k.n,known:true}:{fert:.95,known:false};
  }
  function learn(a,cell,fert,w=1){
    const k=a.know.get(cell.id)||{sum:0,n:0};k.sum+=fert*w;k.n+=w;a.know.set(cell.id,k);
  }
  function crewOf(s,site,kind){let n=0;for(const b of s.agents){const t=b.task;if(t&&t.site===site&&t.kind===kind)n++}return n}

  // ---------- Escolha ----------
  function plan(s,a){
    const c=s.cfg,rng=s.rng,left=max(.08,a.capacity),W=s.world;
    const home=dist(a,a.cave)<160;
    let best={kind:'rest',site:home?a.cave:null,t:0,value:.035};
    const escolha=Escolha.iniciar(s,a,best.value);
    const infoChoice=typeof InfoBusca!=='undefined'?InfoBusca.begin(s,a):null;
    Comportamento.begin(s,a);
    Valor.iniciarEscolha(s,a);
    const V=values(s,a);a.lastV=V;
    const fd=foodHere(a);
    const costF=.44+.68*c.utility*(1-a.energy/100);
    const work=(t,force=0,q=1)=>(costF*(effortCost(a,t,force,q)-effortCost(a,0))+a.effort*c.disutility*(.28*t+.15*t*t))*(a.drudgery||1)*(a.burnedUntil>s.frame?1.67:1)*(a.panicUntil>s.frame?1.5:1);
    // Obrigações e proibições de conduta (pactos e normas) entram no valor de cada opção.
    const duties=a.conduct=Conduct.items(s,a);
    const gain=(r,n)=>V[r]*2.8*log1p(n/2.8);
    const keep=r=>1-(a.promised[r]||0)*(1-clamp(.30+.21*a.solidarity*c.altruism+.1*a.trust));
    const free=max(0,hand(a)-load(a.stock));
    // Custo de ir: pela distância de viagem real (o rio só se atravessa em pontes e vaus).
    const unreach=site=>{const f=a.unreach?.get(site.uid);return f!=null&&s.frame-f<6*FPM?4:0};
    // Com canoa, o mar e o rio viram caminho (mais lento que a terra, mas abre as ilhas).
    // Barco à vela (SPEC §11.4, #134): atravessa a água mais depressa que a canoa (boat=2 em world.reach). cfg.barcoVela=0 desliga.
    const boat=typeof Barco!=='undefined'?Barco.level(s,a)||false:(s.cfg.barcoVela!==0&&(a.stock.vl||0)+(a.cave.stock.vl||0)>=1)?2:(a.stock.cn||0)+(a.cave.stock.cn||0)>=1;
    // Exploradores pesam menos a distância e se sentem atraídos por onde nunca estiveram.
    const ex=a.strategy?.explore??.5,exK=(s.cfg.exploreDrive??1)*(ex-.5);
    const travel=site=>(.0031*W.reach(a,site,boat)+.00055*W.reach(a.cave,site,boat))*(boat&&typeof Works!=='undefined'&&W.landOf(a.x,a.y)!==W.landOf(site.x,site.y)?Works.caisFator(s,a,site):1)*(1-.7*exK)+unreach(site)-(a.know?.has(site.id??site.cell)?0:.12*max(0,exK));
    const times=[.36*left,.68*left,left];
    const night=Life.isNight(s),torch=toolTier(a,'torch')>0,fighter=Life.canFight(a)&&!a.pregnant;
    const NIGHTOK={rest:1,guard:1,burnoffer:1,extinguish:1,build:0,buildfire:1,relight:1};
    // Aprendizado: cada um ajusta o valor das atividades pelo sucesso que teve nelas.
    let requested=null;
    if(typeof Oportunidade!=='undefined')Oportunidade.begin(s,a);
    // Medo da emboscada (SPEC #223/#225 §19.4): em guerra do próprio grupo, trabalho solitário longe do abrigo perde valor.
    // Risco_isolado = dist_abrigo/400 × (1 − aliados perto/3) × 0.35. cfg.warFear=0 desliga.
    let warRisk=null;
    const ambush=o=>{
      if(!o.site||o.site.x==null||!(s.cfg.warFear??1))return 0;
      if(warRisk===null){
        warRisk=0;
        if(a.group>=0&&s.pol?.wars?.some(w=>!w.over&&(w.a===a.group||w.b===a.group))){
          let al=0;for(const b of s.agents)if(b!==a&&b.group===a.group&&!b.dead&&abs(b.x-a.x)<160&&abs(b.y-a.y)<160)al++;
          warRisk=.35*(s.cfg.warFear??1)*(1-min(1,al/3));
        }
      }
      return warRisk>0?warRisk*min(1,dist(a.cave,o.site)/400):0;
    };
    const AMBUSH=new Set(['gather','mine','hunt','clear','plant','harvest']);
    const consider=(o,value)=>{
      if(typeof Dentro!=='undefined'&&Dentro.alvo(a,o))return;
      if(s.tampaN&&Tampa.barra(a,o))return;
      if(typeof Combate!=='undefined'&&['hunt','assault','raid'].includes(o.kind)&&Combate.avoid(s,a,o.site))return;
      if(!fighter&&(o.kind==='raid'||o.kind==='hunt'||o.kind==='burn'))return;
      value=ProvaEscrita.adjust(s,a,o,value,V);
      if(AMBUSH.has(o.kind)){const r=ambush(o);if(r>0){value-=r;(s.tot??={}).warAmbushCuts=(s.tot.warAmbushCuts||0)+1}}
      // Cozinhar junto ao fogo é coisa da noite: a própria chama ilumina (cuisine 'cook', receitas de fogo do technic).
      const byFire=s.cfg.cookPlan!==0&&s.cfg.cookNight!==0&&(o.kind==='cook'||o.kind==='process'&&o.recipe?.fire&&o.recipe.op!=='carbonizar'&&o.recipe.op!=='fundir');
      if(night&&!NIGHTOK[o.kind]&&!byFire)value=value*(torch?.7:.3)-(torch?.04:.15);
      if(a.medoEscuro)value-=Pavor.late(s,a,o);
      value+=clamp((a.learn[o.kind]||0)*.3,-.2,.2)*c.learning;
      if(duties.length)value+=Conduct.adjust(s,a,duties,o);
      if(s.danoTaxas)value-=Danos.preco(s,a,o); // #527: ato com preço votado pelo grupo
      if(typeof Knowledge!=='undefined')value+=Knowledge.mapBias(s,a,o);
      if(typeof Genome!=='undefined')value+=Genome.goalBias(s,a,o);
      value+=Comportamento.goalBias(s,a,o);
      if(a.vistos&&typeof MapaFundo!=='undefined')value+=MapaFundo.peso(s,a,o);
      if(a.postoObra)value+=CasaAdmin.peso(s,a,o);
      if(typeof Relig!=='undefined')value+=Relig.actionBias(s,a,o);
      if(typeof Ideology!=='undefined')value+=Ideology.bias(s,a,o);
      if(s.pl?.zones.length&&typeof Planning!=='undefined')value+=Planning.adjust(s,a,o);
      if(s.est?.states.length&&typeof Estado!=='undefined')value+=Estado.adjust(s,a,o);
      if(a.army!=null&&typeof Exercito!=='undefined')value+=Exercito.adjust(s,a,o);
      if(typeof EliteCoesao!=='undefined')value+=EliteCoesao.bias(s,a,o);
      // Programa genético e aprendido (genome.js): empurrões por tipo de ação enquanto uma regra está ativa.
      if(a.drive){const d=a.drive[o.kind+':'+(o.r||o.site?.res)]||a.drive[o.kind];if(d){value+=d.v;o.gene=d.rule}}
      if(typeof Oportunidade!=='undefined')Oportunidade.option(s,a,o,value);
      if(s.probe)s.probe(a,o.kind,value);
      Comportamento.observe(s,a,o,value);
      Valor.observar(s,a,o,value);
      s.labOption?.(a,o,value);
      if(s.labRequests?.get(a.id)===o.kind&&(!requested||value>requested.value))requested={...o,value};
      if(infoChoice)InfoBusca.option(s,a,infoChoice,o,value);
      if(escolha.consider(value)){o.value=value;best=o}
    };
    // Pausa: sentar e recuperar o fôlego onde se está, sem dormir. Vale mais quanto mais cansado.
    {const tired=1-(a.stamina??100)/100;
      if(tired>.25)consider({kind:'pause',site:null,t:0},1.3*tired*tired+.15*tired*(a.traits?.calm??.5)-.06);}

    // Acesso: custo social de usar o objeto e resistência de quem o vigia agora.
    const access=site=>{
      const x=Social.access(s,a,site);
      if(x.resist>EPS){const p=power(a,left,toolTier(a,'spear'));x.chance=success(p,x.resist)}else x.chance=1;
      return x;
    };
    // Árvores: as melhores de cada tipo segundo distância, estoque e companhia.
    const locations={f:null,w:null},metric={f:Infinity,w:Infinity};
    const VE=typeof Visao!=='undefined'&&Visao.on(s),VL=VE&&Visao.lugares(s); // mundo novo: só o que a pessoa viu ou ouviu contar
    for(const site of W.trees){
      if(VL?!Visao.sabe(s,a,site)||(site.type==='fruit'?Visao.espera(s,a,site)<.08:site.stock<.08||site.regrow>0||site.removed):site.stock<.08||site.regrow>0||site.burning>0||site.removed)continue;
      const r=site.type==='fruit'?'f':'w';
      const dx=a.x-site.x,dy=a.y-site.y;
      if(max(abs(dx),abs(dy))>metric[r]+130)continue;
      const n=site.crew,distance=sqrt(dx*dx+dy*dy);
      const est=VL?Visao.espera(s,a,site):site.stock,rank=distance+.09*dist(a.cave,site)+41*max(0,1.9-est/(n+1))
        -min(120,c.collective*42)*(n>0&&est>=2.5*(n+1)?1:0)+(a.usage.get(site.uid)||0)*-6;
      if(rank<metric[r]){locations[r]=site;metric[r]=rank}
    }
    for(const r of ['f','w']){
      const site=locations[r];if(!site||free<.1)continue;
      const q=1+site.crew,acc=access(site),interest=.91+.18*rng();
      const axe=tierMult(toolTier(a,'axe'));
      for(const t of times){
        const out=min(free,(VL?Visao.espera(s,a,site):site.stock)/q,harvest(s,a,r,t,axe,q));
        const v=acc.chance*interest*gain(r,out)*keep(r)-work(t)-travel(site)-acc.cost;
        consider({kind:'gather',site,r,t,acc},v);
      }
    }
    // Pedra.
    let rock=null,rd=Infinity;
    for(const site of W.rocks){if(site.stock<.1)continue;const d=dist(a,site);if(d<rd){rd=d;rock=site}}
    a.nearRocks=rd<420;
    // Minerar não é tarefa própria (nunca vencia, #516): a pedra vem de remover pedras do terreno (clear).
    // Terra: plantar onde se acredita haver fertilidade e colher o que amadureceu.
    const seed=a.stock.f+a.cave.stock.f+a.stock.g+a.cave.stock.g;
    const hoe=toolTier(a,'hoe');
    let plots=[];
    // Desempenho (mesmo resultado): só as células dentro dos dois quadrados onde as condições abaixo podem valer
    // (colher a < 420 px da pessoa, plantar a < 300 px do abrigo), visitadas na mesma ordem de id da lista completa.
    const near=[],CS=W.CELL,box=(x,y,R)=>{const c0=max(0,floor((x-R)/CS)-1),c1=min(W.cols-1,floor((x+R)/CS)+1),r0=max(0,floor((y-R)/CS)-1),r1=min(W.rows-1,floor((y+R)/CS)+1);for(let r=r0;r<=r1;r++)for(let q=c0;q<=c1;q++)near.push(r*W.cols+q)};
    box(a.x,a.y,420);if(seed>=.4)box(a.cave.x,a.cave.y,300);
    near.sort((p,q)=>p-q);
    for(let i=0;i<near.length;i++){
      if(i&&near[i]===near[i-1])continue;
      const cell=W.cells[near[i]];
      if(!cell||!cell.arable)continue;
      const d=dist(a.cave,cell);
      if(cell.crop&&cell.crop.growth>=1&&dist(a,cell)<420)plots.push(['harvest',cell,dist(a,cell)]);
      else if(!cell.crop&&d<300&&seed>=.4)plots.push([blockers(cell).length?'clearplot':'plant',cell,d]);
    }
    plots.sort((x,y)=>x[2]-y[2]);
    let planting=0,harvesting=0;
    for(const [kind,cell] of plots){
      if(kind==='clearplot'){
        // Terra com árvores ou pedras precisa ser limpa antes de plantar.
        if(planting++>=6)continue;
        const b=believed(a,cell),ob=blockers(cell)[0];
        clearOption(ob,.35*gain('g',(b.fert+.1)*2.4*c.prodG*sk(a,'g'))+(a.claims.has(cell.uid)?.1:0));
      }else if(kind==='harvest'){
        if(typeof Agro!=='undefined')continue;
        if(harvesting++>=3||free<.1)continue;
        const acc=access(cell),out=min(free,cell.crop.yield);
        consider({kind:'harvest',site:cell,r:'g',t:.3,acc},acc.chance*gain('g',out)*keep('g')*(typeof Works!=='undefined'?Works.mechanicalBonus(s,cell):1)-work(.3)-travel(cell)-acc.cost);
      }else{
        if(typeof Agro!=='undefined')continue;
        if(planting++>=6)continue;
        const b=believed(a,cell),acc=access(cell);
        const explore=b.known?0:.12*a.boldness;
        const exp=(b.fert+explore)*(2.4+1.3*hoe)*c.prodG*sk(a,'g')*.9;
        const t=min(left,.55);
        const v=acc.chance*.55*gain('g',exp)*(typeof Lavoura!=='undefined'?Lavoura.plantFactor(s,a,[cell]):1)-work(t)-.35*V.f-travel(cell)-acc.cost+(a.claims.has(cell.uid)?.12:0);
        if(!(cell.noPlantUntil>s.frame))consider({kind:'plant',site:cell,r:'g',t,acc},v);
      }
    }
    // Animais: caçar, domesticar ou abater.
    const spear=toolTier(a,'spear'),hspear=huntTier(a,s);
    let pen=null;
    for(const uid of a.claims){const o=s.objects.get(uid);if(o?.kind==='plot'&&o.fence>0&&dist(a,o)<380){pen=o;break}}
    // Uma terra própria (ou do grupo) já cercada em boa parte também serve de cercado.
    if(!pen&&typeof Lands!=='undefined')for(const l of s.lands||[]){if(!l.dead&&(l.owner===a.id||(a.group>=0&&l.group===a.group))&&dist(a,l)<380&&Lands.fenceStat(l).frac>=.5){pen=l;break}}
    for(const n of W.animals){
      if(n.dead)continue;
      const d=dist(a,n);if(d>380)continue;
      if(VE&&n.wild&&!Visao.sabeBicho(s,a,n))continue;
      if(!n.wild){
        if(n.pen&&free>1){
          // Abater é trocar o que o bicho daria vivo (cria, leite, ovos, tração) pela carne de agora.
          // Rebanho pequeno vale muito pela cria; com o cercado cheio, ou com fome, a carne pesa mais.
          const acc=access(n),SPn=Nature.SPECIES[n.species]||{},same=W.animals.filter(x=>x.pen===n.pen&&!x.dead&&x.species===n.species).length;
          const keepV=n.tamer===a.id||s.all[n.tamer]?.cave===a.cave?(same<=2?1.5:same>=6?.1:.3)*V.m+(SPn.milk?.5*V.m:0)+(SPn.eggs?.45*V.m:0)+(SPn.draft?.35*(V.w+V.s):0):0;
          // Montaria vale viva para todos (é o que leva, carrega e puxa); só a fome grande a põe na panela.
          const mealG=gain('m',min(free,max(1,.6*n.meat))),rideV=SPn.ride?((V.m>8?.5:1.25)*mealG+2.5)*(n.tamer===a.id||s.all[n.tamer]?.cave===a.cave?1:2.4):0;
          // O valor de mantê-lo cai com a idade, com o cercado cheio e com a fome de quem decide (#516).
          const life=(Nature.LIFE?.[n.species])||50,old=clamp((n.age-.6*life)/(.3*life)),crowd=clamp((same-2)/4),hunger=clamp((45-a.energy)/35),spare=max(.1,1-.7*old-.5*crowd-.6*hunger);
          // Custo esperado de reprovação por abater o bicho de outro (#633): menor com fome, nunca zero. cfg.posseAnimal=0 desliga.
          let reprov=0;if(s.cfg.posseAnimal!==0){const own=Social.owner(s,n);if(own&&own.id!==a.id&&own.cave!==a.cave)reprov=(1.4+.6*(SPn.ride?(V.m>8?.5:1.25)*mealG+2.5:0))*(1-.4*hunger)*(1+.5*(1-clamp(Social.rel(s.all[own.id]||a,a.id))))}
          consider({kind:'slaughter',site:n,r:'m',t:.3,acc},acc.chance*gain('m',min(free,max(1,.6*n.meat)))-work(.3)-travel(n)-acc.cost-reprov-(keepV+rideV)*spare-(n.cao?Caes.keep(s,a,n):0));
        }
        continue;
      }
      const q=1+n.crew;
      const p=power(a,.6,1.4*tierMult(hspear))*sqrt(q)*c.hunting*sk(a,'h');
      const chance=success(p,n.tough*(typeof ObrasLugar!=='undefined'?ObrasLugar.dureza(s,n):1));
      const SP=Nature.SPECIES[n.species]||{};
      const risk=(1-chance)*(SP.risk||0)*max(.1,1-.3*hspear)*V.f*1.2*(SP.venom?1.6:1)*(Comportamento.on(s)? .5+(Comportamento.prefs(a).riskAversion??.5):1);
      // Quem tem cercado poupa o cavalo bravo para domar, a menos que a fome aperte.
      const spare=SP.ride&&V.m<1.8;
      // Matar o cavalo bravo custa o que ele valeria vivo (montaria, tração) quando há com que domá-lo: sem isso a caça o abatia antes de alguém chegar (#162). cfg.cavaloVivo=0 volta.
      const viveria=s.cfg.cavaloVivo!==0&&SP.ride&&SP.tame&&seed>=.6?.9*(V.m+.6*V.f)+.4*(a.strategy?.explore??.5)+2.4:0;
      if(free>1&&!spare)consider({kind:'hunt',site:n,r:'m',t:.6,q},chance*gain('m',min(free,n.meat/q))-work(.6,.4,q)-risk-travel(n)-(hspear?0:.25)-viveria);
      // Domesticar: vale pela carne futura e pelo que o animal dá vivo (leite, ovos, tração).
      // O cavalo não precisa de cercado: vive solto junto ao abrigo de quem o domou (cria só nasce em cercado).
      const tpen=pen||(SP.ride?a.cave:null)||(typeof Domar!=='undefined'?Domar.stakeOption(s,a):null);
      if(SP.tame&&tpen&&seed>=.6){
        const d=SP.difficulty||1,alive=(SP.milk?.5*V.m:0)+(SP.eggs?.45*V.m:0)+(SP.draft?.35*(V.w+V.s):0)+(SP.ride?.9*(V.m+.6*V.f)+.4*(a.strategy?.explore??.5):0);
        // Um par no cercado se reproduz: o segundo bicho da mesma espécie vale pela cria futura.
        const mates=W.animals.filter(x=>x.pen===tpen&&!x.dead&&x.species===n.species).length;
        if(mates>=7)continue;
        const breed=mates===1?1.4*V.m:mates>=2?.3*V.m:.15*V.m;
        consider({kind:'tame',site:n,pen:tpen,t:.5*d},.55*sk(a,'h')/d*(typeof Criacao!=='undefined'?Criacao.facil(s,a,n):1)*(.9+.1*a.solidarity)*(V.m*1.3+alive+breed)-work(.5*d)-.5*V.f-travel(n)-(SP.risk||0)*.6*(1-chance)+(SP.ride?2.4+.8*(a.strategy?.explore??.5):0));
      }
    }
    // Fabricação na caverna.
    for(const [k,rec] of Object.entries(RECIPES)){
      if(typeof Knowledge!=='undefined'&&!Knowledge.canCraft(s,a,k))continue;
      if(V[k]<.2)continue;
      // Peças de metal só na forja; a canoa pede machado.
      if(GOODS[k].forge&&!s.forgeAt?.(a))continue;
      if(GOODS[k].needTool&&!toolTier(a,GOODS[k].needTool))continue;
      if(Object.entries(rec).some(([r,n])=>stock(a,r)<n))continue;
      const cost=Object.entries(rec).reduce((v,[r,n])=>v+n*V[r]*.45,0);
      const fL=typeof Lugares!=='undefined'?Lugares.passo(s,a,'fabricar',a.cave):1,tt=.5*fL;
      consider({kind:'craft',site:a.cave,r:k,t:tt,...(fL<1?{lugarF:fL}:{})},V[k]-cost-work(tt)-.43*travel(a.cave));
    }
    // Cercas nas plantações e cercados próprios.
    if(stock(a,'w')>=2){
      for(const uid of a.claims){
        const o=s.objects.get(uid);
        if(o?.kind!=='plot'||o.fence>=2||dist(a,o)>400||blockers(o).length)continue;
        const goats=W.animals.filter(n=>n.pen===o&&!n.dead).length;
        // Um cercado vale pelo que os bichos domesticáveis por perto dariam vivos (carne futura, leite, ovos, tração).
        let penWorth=0;
        if(o.fence===0&&!pen)for(const n of W.animals){const SP=Nature.SPECIES[n.species];if(n.wild&&SP?.tame&&abs(n.x-a.x)<380&&dist(n,a)<380){penWorth=max(penWorth,(.5+(SP.milk?.5:0)+(SP.eggs?.45:0)+(SP.draft?.35:0))/(SP.difficulty||1))}}
        const worth=(o.crop?.5+.4*o.crop.growth:0)+(goats?.8:0)+penWorth+.15*(a.danger||0)+(typeof Lavoura!=='undefined'?Lavoura.fenceWorth(s,a,o):0);
        if(worth<=0)continue;
        consider({kind:'fence',site:o,t:.6},worth*V.f-work(.6)-2*V.w*.4-travel(o));
      }
    }
    // Ampliar o abrigo quando falta espaço.
    const lvl=a.cave.level;
    if(lvl<CAVE_UP.length-1&&!a.cave.camp){
      const ob=obstacles(s,a.cave,CLEAR_R.cave+4*lvl);
      if(ob.length&&(CavernaUso.on(s)?load(a.cave.stock)/CavernaUso.capacity(s,a.cave,CAVE_CAP[lvl]):quantity(a.cave.stock)/CAVE_CAP[lvl])>.5)clearOption(ob[0],.6);
    }
    if(lvl<CAVE_UP.length-1&&!a.cave.camp&&!obstacles(s,a.cave,CLEAR_R.cave+4*lvl).length){
      const cost=CavernaUso.cost(s,CAVE_UP[lvl+1]),fill=(CavernaUso.on(s)?load(a.cave.stock):quantity(a.cave.stock))/CavernaUso.capacity(s,a.cave,CAVE_CAP[lvl]);
      if(CavernaUso.interior(a,a.cave)){
        const q=CavernaUso.upgradeQuote(a,a.cave,cost);
        if(q.amount>.05&&(fill>.55||q.progress>0)){
          const part=q.amount/max(q.remaining,EPS),t=.8*max(.25,part);
          consider({kind:'upgrade',site:a.cave,t,upgradeLevel:lvl},1.1*max(fill,q.progress>0?.55:0)*(1+V.f*.3)*part-work(t)-.25*travel(a.cave));
        }
      }else if(Object.entries(cost).every(([r,n])=>stock(a,r)>=n)&&fill>.55)
        consider({kind:'upgrade',site:a.cave,t:.8},1.1*fill*(1+V.f*.3)-work(.8)-.25*travel(a.cave));
    }
    // Depósitos dos biomas, transformações, experimentos e instalações.
    const octx={V,consider,access,gain,work,travel,free,food:fd,hot:night||Life.isDusk(s),keep};
    Technic.options(s,a,octx);
    if(typeof Polity!=='undefined')Polity.options(s,a,octx);
    Conduct.options(s,a,octx,duties);
    for(const M of s.mods)M.options?.(s,a,octx);
    // Fundos comuns.
    const unauthorized=[];
    for(const site of W.funds){
      if(!site.built)continue;
      if(typeof Relatos!=='undefined')Relatos.observe(s,a,site);
      const report=typeof Relatos!=='undefined'&&Relatos.on(s)?Relatos.stock(s,a,site):null;
      for(const r of KEYS){
        const known=(report||site.stock)[r]||0;
        if(known<.045)continue;
        const possible=Social.allow(s,a,site,r,false,report);
        const n=min(known-FundoGrupo.ahead(s,a,site,r),possible,FOOD.includes(r)?2.45:1.7,free);
        const t=min(left,.13+.04*n);
        if(n>.035){
          const task={kind:'fund',site,r,t,n};
          if(report)task.relatoFrame=Relatos.report(a,'fundo:'+site.id)?.frame;
          consider(task,gain(r,n)-work(t)-travel(site)*.63-(typeof FundoVivido!=='undefined'?FundoVivido.deixa(s,a,site,r,n):0));
        }
        if(known-possible>.12)unauthorized.push([site,r]);
      }
    }
    // Resgate de marcas de crédito.
    for(const tok of a.tokens){
      if(tok.authority)continue;
      const issuer=s.all[tok.issuer];if(!issuer||issuer.dead||!issuer.cave)continue; // #188: não se viaja para resgatar com quem morreu
      const trust=Social.rel(a,issuer.id);
      const v=trust*gain('f',tok.value)*(1.2-a.energy/120)-work(.2)-travel(issuer.cave)*.8;
      consider({kind:'redeem',site:issuer.cave,token:tok,t:.2},v);
    }
    // Apropriação: quem está perto e com pouca defesa vem primeiro.
    const difficulty={},targets={};
    const inspect=(site,r,distance)=>{
      const known=site.kind==='fund'&&typeof Relatos!=='undefined'&&Relatos.on(s)?Relatos.stock(s,a,site):null;
      const n=(known||site.stock)[r]||0;if(n<.12)return;
      const res=resistance(s,site,a);
      const q=1+crewOf(s,site,'raid');
      const d=(.23+res+.004*distance)/(min(2.25,n/q)*sqrt(q));
      if(!(d>=difficulty[r])){difficulty[r]=d;targets[r]={site,q,res,distance}}
    };
    for(const [site,r] of unauthorized)inspect(site,r,dist(a,site));
    const radius=172+218*(1-a.energy/100);
    for(const other of s.agents){
      if(other===a)continue;
      for(const site of [other,other.cave]){
        const distance=dist(a,site);if(distance>radius)continue;
        for(const r of FOOD.concat(['w','s']))inspect(site,r,distance);
      }
    }
    for(const r of Object.keys(targets)){
      const {site,q,res,distance}=targets[r];
      const victim=site.kind==='agent'?site:site.kind==='cave'&&!site.abandoned?site.owner:null;
      const regret0=Social.raidCost(s,a,victim,site);
      // O alívio do freio moral pela fome (RE-9A) saiu: nunca mudou uma escolha (#518); a fome já pesa no valor da comida tomada.
      const regret=regret0;
      for(const t of times){
        const k=tierMult(spear),weight=power(a,t,k);
        const chance=success(q*raidPower(a,t,k),res);
        const known=site.kind==='fund'&&typeof Relatos!=='undefined'&&Relatos.on(s)?Relatos.stock(s,a,site):null;
        const out=min(free,((known||site.stock)[r]||0)/q,3.15*weight);
        if(site.kind==='fund'&&out<=Social.allow(s,a,site,r,false,known)+EPS)continue;
        // Saque por excedente exposto e assimetria (SPEC §19.1): alvo mais farto que o atacante e bando por perto contra alvo isolado. cfg.raidOpp=0 desliga.
        let opp=0;
        if((s.cfg.raidOpp??1)>0&&victim&&victim.group!==a.group){
          const tf=s.econ.foodOf(victim.stock)+s.econ.foodOf(victim.cave.stock),mf=s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
          const exposed=clamp(Math.log2((tf+.5)/(mf+.5))/3,0,1);
          let mates=0,foes=0;for(const b of s.agents){if(b===a||b.dead||abs(b.x-victim.x)>160||abs(b.y-victim.y)>160)continue;if(b.group===a.group&&a.group>=0)mates++;else if(b.group===victim.group&&b.id!==victim.id)foes++}
          const asym=clamp((mates-foes)/3,0,1);
          opp=(s.cfg.raidOpp??1)*(.3*exposed+.25*asym);
        }
        const raidV=chance*gain(r,out)-work(t,t,q)-.0027*distance-regret+opp;
        if(victim)Social.peaceOpportunity(s,a,victim,raidV); // Issue #154: oportunidade de atacar quem um pacto de paz protege
        consider({kind:'raid',site,r,t,q},raidV);
      }
    }
    // Vigiar o que se reivindica quando há gente por perto ou ameaça recente.
    for(const uid of a.claims){
      const o=s.objects.get(uid);if(!o||o.dead)continue;
      const st=o.claims.get(a.id)||0;if(st<.6||dist(a,o)>360)continue;
      let risk=0;
      for(const b of s.agents)if(b!==a&&dist(b,o)<130)risk+=.5;
      if(o.kind==='tree')risk*=o.stock/o.max;
      if(o.kind==='plot')risk*=(o.crop?.6:0)+W.animals.filter(n=>n.pen===o&&!n.dead).length*.4;
      if(o.kind==='cave')risk=a.threat*(s.caesN?Caes.relief(s,o):1);
      risk+=(o.breached||0);
      if(risk<.3)continue;
      const h=min(left,.5);
      consider({kind:'guard',site:o,h,t:h,claim:true},min(2,risk)*.55*(1+V.f*.15)-work(h)-travel(o));
    }
    // Conchas na beira do rio e folhas das árvores: só servem à cultura.
    if(free>.3&&V.c>.1){
      let h=null,hd=Infinity;
      for(const x of W.shores){if(x.stock<.3)continue;const d=dist(a,x);if(d<hd){hd=d;h=x}}
      if(h&&hd<750){const out=min(free,h.stock,1+.7*a.skill.f);consider({kind:'shells',site:h,r:'c',t:.4},gain('c',out)-work(.4)-.6*travel(h))}
    }
    const anyTree=locations.w||locations.f;
    // Folhas não são tarefa própria (nunca vencia, #516): vêm junto de quem colhe numa árvore.
    // Rituais ao entardecer: reunir-se e oferecer conchas; queimar folhas ou frutas no fogo.
    const gsite=Social.gatherSite(s,a);
    if(gsite&&Life.isDusk(s)&&stock(a,'c')>=.4){
      const others=s.agents.filter(b=>b.task?.kind==='ritual'&&b.task.site===gsite).length;
      consider({kind:'ritual',site:gsite,t:.4},(.12+1.25*a.cul[2]*(a.cul[0]+.3))*(1+.12*min(8,others))-work(.4)-travel(gsite)*.6+Social.ritualPull(s,a,'ritual'));
    }
    if((Life.isDusk(s)||(night&&Life.phase(s)<.8))&&(stock(a,'f')>=.6||stock(a,'v')>=.5)){
      const fire=gsite?.built?gsite:a.cave,leaves=stock(a,'v')>=.5;
      consider({kind:'burnoffer',site:fire,t:.25},.08+1.05*a.cul[1]*(.6+.4*a.cul[2])-(leaves?0:V.f*.45)-work(.25)-travel(fire)*.6+Social.ritualPull(s,a,'burn'));
    }
    // Construir um fundo comum ou o abrigo coletivo junto a ele.
    let proj=Social.buildProject(s,a,V);
    // Um pacto pode apontar para um abrigo que já chegou ao nível máximo.
    if(proj&&proj.kind!=='fund'&&!(proj.site.shelter<SHELTER_UP.length))proj=null;
    if(proj&&proj.kind==='fund'&&proj.site.built)proj=null;
    if(proj){
      const f=proj.site,need=proj.kind==='fund'?FUND_BUILD:SHELTER_UP[f.shelter],prog=proj.kind==='fund'?f.progress:f.sprog;
      const ob=obstacles(s,f,proj.kind==='fund'?CLEAR_R.fund:CLEAR_R.shelter+10*f.shelter);
      const lw=max(0,need.w-prog.w),ls=max(0,need.s-prog.s);
      const bring={w:min(stock(a,'w'),lw,2.5),s:min(stock(a,'s'),ls,1.5)};
      // Abrigo: o ganho do estágio vem inteiro só ao terminar; cada visita vale a fração do estágio que adianta (material levado e
      // trabalho .6·sk), e o material levado custa o que vale (V.w, V.s).
      let share=1;
      if(proj.derived){const P=p=>(min(1,p.w/need.w)+min(1,p.s/need.s)+min(1,p.h/need.h))/3;share=max(0,P({w:prog.w+bring.w,s:prog.s+bring.s,h:prog.h+.6*sk(a,'b')})-P(prog))}
      if(ob.length)clearOption(ob[0],proj.derived?proj.value*share:1.6*proj.value);
      if(!ob.length&&(bring.w+bring.s>.3||(prog.h<need.h&&lw+ls<.5)))
        consider({kind:'build',site:f,proj:proj.kind,bring,t:.6},proj.derived?proj.value*share-work(.6)-(bring.w*V.w+bring.s*V.s)-.6*travel(f):2.2*proj.value-work(.6)-(bring.w*V.w+bring.s*V.s)*.25-.6*travel(f));
    }
    // Fogo: apagar perto do que importa; atear com uma tocha.
    if(s.fires.length){
      let fire=null,fd=Infinity;
      for(const t of s.fires){const d=dist(a,t);if(d<fd){fd=d;fire=t}}
      const mine=[a.cave,...[...a.claims].map(u=>s.objects.get(u)).filter(Boolean)].some(o=>dist(o,fire)<180);
      // O que se protege ao apagar: o que é seu e os abrigos de quem mora perto (mais se for parente ou do grupo).
      let others=0;
      if(fire)for(const b of s.agents)if(b!==a&&abs(b.cave.x-fire.x)<260&&dist(b.cave,fire)<260)others+=(Life.kin(a,b)||(a.group>=0&&b.group===a.group)?.5:.2)*(.5+a.solidarity);
      if(fire&&fd<420&&!a.pregnant)consider({kind:'extinguish',site:fire,t:.4},(mine?1.3:.2)+min(1.2,others)+.7*min(1,Social.brigade(s,a,fire))-work(.4)-travel(fire));
    }
    if(fighter&&s.fires.length<(typeof FogoGuerra!=='undefined'?FogoGuerra.limit(s,a):3)){
      // Sem tocha, leva-se uma brasa do fogo de casa: custa a ida até o abrigo e o risco de ela apagar no caminho.
      const tg=Social.arsonTarget(s,a);
      if(tg)consider({kind:'burn',site:tg.tree,t:.3,motive:tg.motive,enemy:tg.enemy,warArson:tg.motive==='attack'&&s.cfg.warFireReform!==0&&typeof FogoGuerra!=='undefined'},tg.value-work(.3)-travel(tg.tree)-Social.arsonCost(s,a,tg.tree,tg.motive)-(torch?0:.12+.6*travel(a.cave)));
    }
    // Quem ainda mora no abrigo dos pais pode ocupar um abrigo abandonado.
    if(!CavernaUso.on(s)&&a.adult&&(a.cave.owner!==a||a.cave.camp)){
      const homeless=a.cave.camp;
      let cv=null,cd=homeless?1100:650;
      for(const x of W.caves)if(x.abandoned&&x.status!=='hibernating'&&!x.closed){const d=dist(a,x);if(d<cd){cd=d;cv=x}}
      if(cv){
        // Casa própria vale mais quanto mais gente se aperta no abrigo de agora, quanto mais filhos pequenos se tem,
        // quanto mais se brigou com o dono e quanto mais coisa ficou guardada na casa vazia.
        let res=0;for(const b of s.agents)if(b.cave===a.cave)res++;
        const crowd=max(0,res/(2+a.cave.level)-1);
        let kids=0;for(const id of a.kids){const k=s.all[id];if(k&&!k.dead&&!k.adult)kids++}
        const rift=a.cave.owner?(a.grudge?.get(a.cave.owner.id)||0):0;
        const left=min(1.2,quantity(cv.stock)*.08);
        consider({kind:'settle',site:cv,t:.2},.4+(homeless?.9+.4*min(1,s.frame/(40*FPM)):0)+.35*min(2,crowd)+.3*min(2,kids)+.3*min(1.5,rift)+left-travel(cv));
      }
    }
    // Cortejar: ir atrás de quem se deseja, em vez de esperar o acaso de um encontro. O peso cresce com a fartura
    // (energia folgada e comida guardada) e com a falta de filhos pequenos; a escala é o valor habitual das próprias
    // tarefas, de modo que quem está saciado passa a gastar tempo com relações. cfg.court=0 desliga.
    // Escala: média móvel do valor da melhor tarefa, atualizada em toda decisão de dia (não só quando se pode cortejar).
    if(a.adult&&!night)a.vAvg=a.vAvg==null?max(.5,escolha.maior()):.95*a.vAvg+.05*max(.5,escolha.maior());
    // Cortejo como busca (cfg.courtSeek=0 volta ao antigo): além de quem já tem laço, entra quem se encontrou nos últimos
    // 20 min e quem se vê por perto (até 350 px). E quem tem poucos parceiros possíveis morando perto (sem parentesco) quer
    // mais ir atrás: sem isso, quem vive cercado de parentes quase nunca encontra com quem ter filhos.
    const seek=s.cfg.courtSeek!==0;
    if(s.cfg.court!==0&&a.adult&&!night&&s.frame>=(a.nextMate||0)&&(a.ties?.size||seek)){
      let kids=0;for(const id of a.kids){const k=s.all[id];if(k&&!k.dead&&!k.adult)kids++}
      const readiness=clamp((a.energy-38)/35)*clamp((foodOf(a.stock)+foodOf(a.cave.stock)+.8)/3);
      const plan=Life.reproductivePlan(s,a);
      let desire=(a.libido||0)*(1+max(0,2-kids))*(.12+.88*readiness)*(1+1.35*plan)*(typeof Reproducao!=='undefined'?Reproducao.procura(s,a):1);
      if(seek&&desire>.025){
        let near=0;for(const y of s.agents)if(y.adult&&!y.dead&&y.sex!==a.sex&&abs(y.cave.x-a.cave.x)<200&&abs(y.cave.y-a.cave.y)<200&&Life.fertile(s,y)&&!Life.kin(a,y)&&++near>=3)break;
        desire*=2-near/3;
        s.acc.courtLonely=(s.acc.courtLonely||0)+(near===0?1:0);
      }
      if(desire>.05){
        let by=null,bu=0;
        const look=y=>{
          if(!y||y.dead||!y.adult||y.sex===a.sex||Life.kin(a,y)||s.frame<(y.nextMate||0))return;
          if(abs(y.x-a.x)>600||abs(y.y-a.y)>600)return;
          const u=Social.mateUtility(s,a,y).u;if(u>bu){bu=u;by=y}
        };
        for(const [id] of a.ties)look(s.all[id]);
        if(seek){
          for(const [id,h] of a.contactHistory||[])if(s.frame-h.last<20*FPM&&!a.ties.has(id))look(s.all[id]);
          for(const y of s.agents)if(y!==a&&!a.ties.has(y.id)&&!a.contactHistory?.has(y.id)&&abs(y.x-a.x)<350&&abs(y.y-a.y)<350&&dist(a,y)<350)look(y);
        }
        if(by)consider({kind:'court',site:by,t:.15},desire*min(1,bu)*a.vAvg-work(.15)-travel(by)-(typeof Casamento!=='undefined'?Casamento.searchCost(s,a,by):0));
      }
    }
    if(infoChoice)InfoBusca.evaluate(s,a,octx,infoChoice);
    best=Comportamento.choose(s,a,best,requested);
    if(requested)s.labRequests.delete(a.id);
    return Valor.escolher(s,a,best,requested);
    // Derrubar a árvore ou quebrar a pedra que ocupa o lugar: rende material e libera espaço.
    function clearOption(ob,worth){
      if(!ob||worth<=0)return;
      const acc=access(ob),isTree=ob.kind==='tree';
      const out=min(free,ob.stock);
      const tool=isTree?tierMult(toolTier(a,'axe')):tierMult(toolTier(a,'pick'));
      const t=isTree?.7:.8;
      consider({kind:'clear',site:ob,r:isTree?(ob.type==='fruit'?'f':'w'):'s',t,acc,worth},acc.chance*(worth+.5*gain(isTree?'w':'s',out))-work(t*(tool?1:1.6))-travel(ob)-acc.cost);
    }
  }
  function obstacles(s,site,r){
    const c=site._ob;
    if(c&&c.r===r&&s.frame-c.frame<300)return c.list.filter(o=>!o.removed);
    const list=findObstacles(s,site,r);site._ob={r,frame:s.frame,list};return list;
  }
  function findObstacles(s,site,r){
    const W=s.world,out=[];
    for(const t of W.trees)if(!t.removed&&abs(t.x-site.x)<r&&abs(t.y-site.y)<r*.8&&dist(t,site)<r)out.push(t);
    for(const o of W.rocks)if(!o.removed&&abs(o.x-site.x)<r&&dist(o,site)<r)out.push(o);
    return out.sort((x,y)=>dist(x,site)-dist(y,site));
  }
  const blockers=cell=>(cell.block||[]).filter(o=>!o.removed);
  function harvest(s,a,r,t,k,q){
    const c=s.cfg;
    const technique=(r==='f'?2.98*c.prodF:2.55*c.prodW)*sk(a,r);
    const alpha=r==='f'?.45:1.3;
    const synergy=1+.78*c.collective*(1-1/q);
    const crowd=1+.012*c.crowding*s.natureLabor;
    return technique*log1p((t+alpha*k)*synergy)/crowd;
  }

  // ---------- Tarefas ----------
  function spot(s,a,site){
    const angle=(a.id*2.4+s.frame*.013)%6.28;
    for(let j=0;j<8;j++){
      const phase=angle+j*.7854,range=site.kind==='agent'||site.kind==='animal'?10:site.kind==='plot'?6+((a.id*5)%14):13+((a.id*7)%11);
      const x=Math.round(clamp(site.x+Math.cos(phase)*range,9,s.world.w-9));
      const y=Math.round(clamp(site.y+8+Math.sin(phase)*range*.66,17,s.world.h-6));
      if(s.world.bank(x,y)>4&&(typeof Urbano==='undefined'||Urbano.canEnter(s,a,{x,y})))return {x,y};
    }
    return {x:site.x,y:site.y+6};
  }
  const frames=h=>Math.round(30+36*h);
  const HEAVY=new Set(['gather','mine','mineCave','clear','build','hunt','raid','assault','plant','harvest','fence','upgrade','extract','install','pave','extinguish','slaughter']);
  // ---------- Andar, correr, tropeçar ----------
  // O caminho contorna troncos e pedras. Quem é distraído (gene de atenção) pode não reparar num obstáculo
  // longe e tromba nele; quem tem o passo mais solto serpenteia mais (gene de errância).
  function walkOpts(s,a,t,fresh){
    const att=a.traits?.attention??.6,wan=a.traits?.wander??.5;
    const site=t.site;
    const boat=typeof Barco!=='undefined'?Barco.level(s,a)>0:(a.stock.cn||0)+(a.cave?.stock.cn||0)+(s.cfg.barcoVela!==0?(a.stock.vl||0)+(a.cave?.stock.vl||0):0)>=1;
    // À noite sem tocha a pessoa enxerga pouco: tropeça mais e serpenteia (a tocha ajuda só um pouco).
    const dark=Life.isNight(s)?(toolTier(a,'torch')?.35:1):0;
    return {boat,pesado:!!s.world.ladeira&&Ladeira.pesado(s,a),avoid:true,miss:fresh?0:clamp(.04+.3*(1-att)+.25*dark,0,.6),wobble:.35+.9*wan+1.2*dark,seed:a.id*7.31+(s.frame>>7)*.37,
      ignore:site&&(site.kind==='tree'||site.kind==='rock')?site:null,rng:s.rng};
  }
  function route(s,a,t,to,fresh=false){
    t.path=s.world.walk({x:a.x,y:a.y},{x:to.x,y:to.y},walkOpts(s,a,t,fresh));t.dist=t.path(0).dist;t.travelled=0;
  }
  // Correr: vale quando o tempo ganho importa (fera por perto, presa ou alvo fugindo, noite caindo longe de casa,
  // fome com comida à vista, pressa de temperamento) mais do que o fôlego e a comida que se gastam.
  function urgency(s,a,t){
    let u=0;
    u+=2.2*min(1,a.danger||0);
    if(t.aim&&t.site&&!t.site.dead&&dist(a,t.site)>40)u+=t.kind==='hunt'?1.3:1;
    if(t.kind==='sleep'&&(Life.isNight(s)||Life.isDusk(s)))u+=.6;
    if(a.energy<28&&(t.kind==='rest'||t.kind==='fund'||t.kind==='redeem'))u+=.6;
    if(t.kind==='extinguish'||t.kind==='assault')u+=1.1;
    if(t.kind==='combatFlee'||t.kind==='combatReposition'||t.kind==='shotFlee'||t.kind==='shotShelter')u+=2.8;
    if(t.kind==='deliver'||t.kind==='ritual')u+=.15;
    u+=.5*(a.traits?.haste??.4);
    return u;
  }
  function choosePace(s,a,t){
    const left=max(0,t.dist-t.travelled);
    if(a.stamina==null)a.stamina=100;
    const loadF=load(a.stock)/max(1,hand(a));
    const want=urgency(s,a,t)*min(1,left/140)-(.55+.7*(1-a.stamina/100)+.6*max(0,loadF-.5)+(a.energy<22?.8:0)+(a.pregnant?.6:0));
    const running=a.running?a.stamina>10&&want>-.15:a.stamina>32&&want>0;
    a.running=running&&left>14&&Life.canWork(a);
  }
  function task(s,a,o){
    const t=Object.assign({phase:'walk',elapsed:0,travelled:0,dist:0},o);
    if(t.dest){route(s,a,t,t.dest,false);
      // Sem caminho por terra, ponte ou vau: desiste e lembra que aquele lugar está fora de alcance por um tempo.
      if(t.path(0).stuck){if(t.site?.uid)(a.unreach??=new Map()).set(t.site.uid,s.frame);a.queue.length=0;
        return {phase:'work',elapsed:0,travelled:0,dist:0,kind:'rest',site:null,t:0,dur:24,main:true}}}
    if(!t.dest||t.dist<2)t.phase='work';
    return t;
  }
  function label(s,a,t){
    const site=t.site;
    if(t.kind==='shotFlee'||t.kind==='shotShelter')return [t.kind==='shotShelter'?'Buscando abrigo contra disparos':'Fugindo de disparos','raid'];
    if(t.kind==='combatReposition')return ['Recuando para atirar','raid'];
    if(t.kind==='combatFlee')return ['Fugindo de '+(site?.name||Nature.animalName(site)),'raid'];
    let tl=Technic.label(s,a,t)||Conduct.label(s,a,t)||(typeof Polity!=='undefined'&&Polity.label(s,a,t));
    if(!tl)for(const M of s.mods){if(M.KINDS?.has(t.kind)){tl=M.label(s,a,t);break}}
    if(tl)return tl;
    const owner=o=>o?.kind==='cave'?(o.owner?'a caverna de '+o.owner.name:'uma caverna livre'):o?.kind==='fund'?'o fundo '+(o.id+1):o?.kind==='agent'?o.name:o?.kind==='plot'?'um terreno':o?.kind==='tree'?'uma árvore':o?.kind==='rock'?'uma jazida':o?.kind==='animal'?'um animal':'';
    switch(t.kind){
      case 'gather':return [t.r==='f'?'Colhendo frutas':'Cortando madeira',t.r==='f'?'fruit':'wood'];
      case 'mine':return ['Minerando pedra','stone'];
      case 'plant':return ['Plantando','plant'];
      case 'harvest':return ['Colhendo grãos','grain'];
      case 'hunt':return ['Caçando '+(site.species==='cabra'?'uma cabra':'um '+site.species),'hunt'];
      case 'tame':return ['Domesticando uma cabra','tame'];
      case 'slaughter':return ['Abatendo uma cabra','meat'];
      case 'craft':return ['Fabricando '+word(t.r),'tool'];
      case 'fence':return ['Construindo cerca','fence'];
      case 'upgrade':return ['Ampliando o abrigo','build'];
      case 'fund':return ['Retirando '+word(t.r)+' do fundo '+(site.id+1),'take'];
      case 'raid':return ['Disputando '+word(t.r)+' com '+owner(site).replace(/^o |^a /,''),'raid'];
      case 'guard':return [site===a.cave?'Protegendo a caverna':'Protegendo '+owner(site),'guard'];
      case 'deliver':return [t.to.kind==='fund'?'Levando bens ao fundo '+(t.to.id+1):'Levando bens para '+t.to.name,t.to.kind==='fund'?'store':'give'];
      case 'store':return ['Guardando bens na caverna','store'];
      case 'redeem':return ['Cobrando uma marca de '+s.all[t.token.issuer].name,'token'];
      case 'shells':return ['Catando conchas na beira do rio','shell'];
      case 'leaves':return ['Colhendo folhas','leaf'];
      case 'ritual':return ['Reunido '+(site.kind==='fund'?'no fundo '+(site.id+1):'')+' para oferecer conchas','ritual'];
      case 'burnoffer':return ['Queimando oferendas no fogo','offer'];
      case 'build':return [t.proj==='fund'?((site.progress?.h||0)<FUND_BUILD.h*.35?'Nivelando o terreno do fundo ':'Construindo o fundo comum ')+(site.id+1):'Erguendo o abrigo coletivo do fundo '+(site.id+1),'build'];
      case 'extinguish':return ['Apagando o incêndio','extinguish'];
      case 'burn':return ['Ateando fogo à mata','burn'];
      case 'settle':return ['Ocupando um abrigo abandonado','cave'];
      case 'clear':return [site.kind==='tree'?'Desmatando para abrir espaço':'Removendo pedras e nivelando o terreno',site.kind==='tree'?'wood':'stone'];
      case 'sleep':return [site?.kind==='fund'?'Dormindo no abrigo do fundo '+(site.id+1):'Dormindo','sleep'];
      case 'pause':return ['Sentado, recuperando o fôlego','pause'];
      case 'follow':return [site?.kind==='agent'?'Acompanhando '+site.name:'Brincando perto do abrigo','child'];
      default:return [a.ate>0?'Repondo as energias':'Descansando','eat'];
    }
  }
  function assign(s,a,t){
    if(t.combatPaused){
      const previous=t;
      t=task(s,a,{...t,phase:'walk',elapsed:0,travelled:0,dist:0,started:false,combatPaused:false});
      if(previous.kind==='deliver'&&t.kind!=='deliver')for(const [r,n] of Object.entries(previous.parcel.goods))a.stock[r]+=draw(a.carry,r,n);
    }
    a.task=t;
    if(typeof LivroTempo!=='undefined')LivroTempo.sai(s,a,t);
    if(t.site&&t.site.crew!=null)t.site.crew++;
    if(t.kind==='gather')s.natureLabor+=t.t;
    const [action,type]=label(s,a,t);
    a.action=t.phase==='walk'&&!['deliver','store'].includes(t.kind)?'A caminho · '+action.toLowerCase():action;
    a.taskType=type;a.target=t.site?{uid:t.site.uid,id:t.site.id,type:t.site.kind}:null;a.progress=0;
  }
  function release(s,a,t){
    if(typeof LivroTempo!=='undefined')LivroTempo.larga(s,a);
    if(t.site&&t.site.crew!=null)t.site.crew=max(0,t.site.crew-1);
    if(t.kind==='gather')s.natureLabor=max(0,s.natureLabor-t.t);
    if(t.kind==='guard')t.site.guards.delete(a);
    if(a.guarding===t.site){a.guarding=null;a.guardAgainst=null}
  }
  function caretaker(s,a){
    const tutor=s.all[a.reg?.ward];if(tutor&&!tutor.dead&&tutor.cave===a.cave)return tutor;
    const m=s.all[a.mother];if(m&&!m.dead)return m;
    const f=s.all[a.father];if(f&&!f.dead&&f.cave===a.cave)return f;
    return s.agents.find(b=>b.adult&&b.cave===a.cave)||Social.carer(s,a);
  }
  // Crianças pequenas acompanham quem cuida delas e dormem onde essa pessoa dorme.
  function childTask(s,a){
    const c=caretaker(s,a);
    if(Life.isNight(s)){
      let site=c?.task?.kind==='sleep'?c.task.site:a.cave;
      if(!CavernaUso.canSleep(s,a,site))site=null;
      return task(s,a,{kind:'sleep',site,t:0,dur:Life.untilMorning(s),dest:site?spot(s,a,site):null,main:true});
    }
    if(c&&dist(c,a)>16)return task(s,a,{kind:'follow',site:c,t:0,dur:18,dest:{x:c.x+6,y:c.y+5},aim:{x:c.x,y:c.y},main:true});
    return task(s,a,{kind:'follow',site:c||a.cave,t:0,dur:26+floor(s.rng()*26),main:true});
  }
  function choose(s,a){
    if(a.preso)return task(s,a,Tampa.escolhe(s,a));
    if(!Life.canWork(a))return childTask(s,a);
    if(a.correUntil>s.frame)return task(s,a,Pavor.flee(s,a));
    if(Life.isNight(s)){
      const w=Social.nightWatch(s,a);
      if(w)return task(s,a,{kind:'guard',site:w,h:.6,t:.6,dur:frames(.6)+60,dest:spot(s,a,w),main:true,claim:false,night:true});
    }
    if(Life.isNight(s)&&s.rng()<(toolTier(a,'torch')?.75:.94)){
      const site=Social.sleepSite(s,a);
      return task(s,a,{kind:'sleep',site,t:0,dur:Life.untilMorning(s),dest:site?spot(s,a,site):null,main:true});
    }
    if(a.threat>.3&&quantity(a.cave.stock)>.25&&s.rng()<min(.7,a.threat*.5)*(s.caesN?Caes.relief(s,a.cave):1)){
      const h=min(a.capacity*.48,.42*a.threat);
      return task(s,a,{kind:'guard',site:a.cave,h,t:h,dur:frames(h),dest:spot(s,a,a.cave),main:true,claim:true});
    }
    const p=plan(s,a);
    const dest=p.site?spot(s,a,p.site):null;
    if(p.kind==='rest')return task(s,a,{kind:'rest',site:p.site,t:0,dur:28+floor(s.rng()*20),dest,main:true});
    if(p.kind==='pause')return task(s,a,{kind:'pause',site:null,t:0,dur:40+floor(s.rng()*50*(1-(a.stamina??100)/100)+20),main:true});
    const o={...p,dur:frames(p.t||.3),dest,main:true,q:1};
    if(p.kind==='guard'){o.h=p.h;if(p.watch)Vigia.start(s,o)}
    if((['raid','hunt','tame','slaughter','assault'].includes(p.kind)||p.kind==='burn'&&p.warArson)&&['agent','animal'].includes(p.site.kind))o.aim={x:p.site.x,y:p.site.y};
    // Quem vai cortejar segue a pessoa, que anda, como no saque e na caça; sem isso chegava aonde ela estava e 70% das vezes
    // ela já tinha ido embora. cfg.courtTrack=0 volta ao antigo.
    else if((p.kind==='cuidar'||p.kind==='court'&&s.cfg.courtTrack!==0)&&p.site?.kind==='agent')o.aim={x:p.site.x,y:p.site.y};
    if(p.kind==='ritual')o.dur=frames(.4)+40;
    return task(s,a,o);
  }
  // Bens unitários nascem inteiros: a fração vira a chance de sair mais uma unidade (o valor esperado se mantém).
  function produce(s,a,r,n){if(unit(r)){const f=floor(n+1e-9);n=f+(s.rng()<n-f?1:0)}s.acc.produced[r]+=n;a.stock[r]+=n;a.production[r]+=n;return n}
  // Disputa de acesso: se há quem vigie contra o agente, ele precisa vencer.
  function contest(s,a,t){
    const acc=Social.access(s,a,t.site);
    t.breach=acc.cost>EPS||acc.resist>EPS;
    if(acc.resist<=EPS)return true;
    const p=power(a,t.t||.5,tierMult(toolTier(a,'spear')));
    const ok=s.rng()<success(p,acc.resist);
    s.acc.raids++;
    if(!ok){
      a.energy=max(0,a.energy-4-6*s.rng());
      const g=[...(t.site.guards||[])][0];
      Life.hurt(s,a,(4+10*s.rng())*min(2,acc.resist),'conflito',g||null);
      Social.blocked(s,a,t.site,acc);
      a.detail='Foi impedido por quem vigiava '+(t.site.kind==='tree'?'a árvore':t.site.kind==='plot'?'o terreno':t.site.kind==='rock'?'a jazida':'o local')+'.';
      s.emit('punish',a.id,a.name+' foi barrado por vigias.',0);
    }
    return ok;
  }
  function finishMain(s,a,t){
    const m=s.acc,W=s.world;
    let got=0,force=0,obj=t.site;
    a.q=t.q||1;a.lastObj=null;
    if(typeof ArmasDistancia!=='undefined')ArmasDistancia.noteMelee(s,a,t);
    const free=()=>max(0,hand(a)-load(a.stock));
    if(t.shot){force=t.t;got=t.kind==='hunt'?0:Number(t.shot.hit)}
    else if(TECHKINDS.has(t.kind)){got=Technic.finish(s,a,t)}
    else if(t.kind==='assault'){force=t.t;got=Conduct.finish(s,a,t)}
    else if(typeof Polity!=='undefined'&&Polity.KINDS.has(t.kind)){got=Polity.finish(s,a,t)}
    else if(s.mods.some(M=>M.KINDS?.has(t.kind))){got=s.mods.find(M=>M.KINDS?.has(t.kind)).finish(s,a,t)}
    else if(t.kind==='court'){
      const y=t.site;
      if(y&&!y.dead&&dist(a,y)<90&&Social.mating(s,a,y)){s.acc.courted=(s.acc.courted||0)+1;a.detail='Cortejou '+y.name+'.'}
      else a.detail='Procurou '+(y?.name||'alguém')+' sem sucesso.';
    }
    else if(t.kind==='gather'){
      if(contest(s,a,t)){
        const axe=tierMult(toolTier(a,'axe'));
        got=draw(obj,'stock',min(free(),harvest(s,a,t.r,t.t,axe,a.q)));
        produce(s,a,t.r,got);
        if(s.visualOn&&got>0&&(obj.kind==='tree'||obj.kind==='rock'))s.visual('lasca',{em:obj.uid,x:obj.x,y:obj.y,res:t.r});
        if(t.r==='w'&&typeof Resina!=='undefined')Resina.collect(s,a,obj,got);
        if(axe)wearTool(s,a,'axe',t.r==='w'?.06:.02);
        if(a.q>1){m.collectors++;if(a.q>2&&s.rng()<.2)s.events.push({tick:s.tick,frame:s.frame,type:obj.type,agent:a.id,text:a.name+' e mais '+(a.q-1)+' coletaram '+word(t.r)+' em grupo.'})}
        // Árvore derrubada não volta sozinha: só se alguém replantar.
        if(obj.type==='wood'&&obj.stock<.02){obj.stock=0;obj.removed=true;obj.removedAt=s.frame;obj.regrow=0;a.cutDebt=(a.cutDebt||0)+1;s.emit('cut',a.id,a.name+' derrubou uma árvore.',got,obj.x,obj.y)}
        s.emit(obj.type,a.id,'',got);
        a.detail='Coletou '+fmt(got)+' de '+word(t.r)+(a.q>1?' com '+(a.q-1)+' parceiro'+(a.q>2?'s':''):'')+'.';
        if(obj.kind==='tree'&&free()>.3&&(.03+.6*(.4*a.cul[0]+.6*a.cul[1]))*Math.exp(-stock(a,'v')/3)>.09){produce(s,a,'v',min(free(),.4));(s.tot??={}).folhas=(s.tot.folhas||0)+1}
        a.usage.set(obj.uid,(a.usage.get(obj.uid)||0)*.9+1);
        a.lastObj=obj;
      }
    }else if(t.kind==='plant'){
      if(!obj.crop&&contest(s,a,t)){
        const seedKey=stock(a,'f')>=.35?'f':'g';
        const seed=use(a,seedKey,.35);m.input[seedKey]+=seed;
        const hoe=toolTier(a,'hoe');
        const base=(2.4+1.3*hoe)*s.cfg.prodG*sk(a,'g')*(.75+.45*min(1,t.t/.5));
        obj.crop={planter:a.id,sown:s.frame,growth:0,yield:base*obj.fert,base};
        if(hoe)wearTool(s,a,'hoe',.04);
        m.planted++;a.planted=true;
        Social.claim(s,a,obj,1);
        s.emit('plant',a.id,s.rng()<.08?a.name+' plantou um terreno.':'',1);
        a.detail='Plantou um terreno. A colheita sai em alguns minutos.';a.lastObj=obj;
      }else if(obj.crop)a.detail='Alguém plantou antes.';
    }else if(t.kind==='harvest'){
      if(obj.crop&&obj.crop.growth>=1&&contest(s,a,t)){
        const crop=obj.crop;
        if(typeof Causal!=='undefined'&&crop.planter!==a.id&&s.all[crop.planter])Causal.harm(s,'lavoura',a,s.all[crop.planter],obj.x,obj.y);
        got=min(free(),crop.yield);
        obj.crop=null;
        produce(s,a,'g',got);m.harvested++;
        // Cada colheita esgota um pouco o solo; o pousio, as cinzas e o esterco o recuperam.
        obj.fert=max(.12,obj.fert*(1-.085*(s.cfg.ecology??1)));
        const fert=crop.yield/crop.base;
        learn(a,obj,fert);
        for(const b of s.agents)if(b!==a&&dist(b,obj)<110)learn(b,obj,fert,.5);
        if(crop.planter!==a.id){
          const p=s.all[crop.planter];
          a.detail='Colheu '+fmt(got)+' de grãos plantados por '+p.name+'.';
        }else a.detail='Colheu '+fmt(got)+' de grãos. A terra rendeu '+fmt(fert*100/1.0)+'% do esperado.';
        s.emit('grain',a.id,'',got);a.lastObj=obj;a.lastCrop=crop;
        Social.claim(s,a,obj,crop.planter===a.id?.4:.1);
      }else a.detail='A plantação não estava mais lá.';
    }else if(t.kind==='hunt'){
      const n=obj;
      if(t.prepaid){got=t.prepaid}
      else if(n.dead||dist(a,n)>(typeof ArmasDistancia!=='undefined'?ArmasDistancia.meleeRange(s,a,t,60):60)){a.detail='O animal escapou.';(s.tot??={}).esc=(s.tot.esc||0)+1}
      else{
        m.hunts++;(s.tot??={}).hunts=(s.tot.hunts||0)+1;
        const spear=typeof ArmasDistancia!=='undefined'&&ArmasDistancia.on(s)?toolTier(a,'spear'):huntTier(a,s);
        const hunters=s.agents.filter(b=>b!==a&&!b.dead&&b.task&&b.task.site===n&&b.task.kind==='hunt'&&b.task.phase==='work'&&dist(b,n)<=(typeof ArmasDistancia!=='undefined'?ArmasDistancia.meleeRange(s,b,b.task,60):60)&&(typeof ArmasDistancia==='undefined'||!ArmasDistancia.closeOn(s)||!b.task.shot));
        const q=1+hunters.length;
        const p=power(a,t.t,1.4*tierMult(spear))*sqrt(q)*s.cfg.hunting*sk(a,'h');
        force=t.t;
        if(s.rng()<success(p,n.tough*(typeof ObrasLugar!=='undefined'?ObrasLugar.dureza(s,n):1))){
          n.hp-=1;(s.tot??={}).hit=(s.tot.hit||0)+1;if(s.visualOn)s.visual('golpe',typeof CombateVisual!=='undefined'&&CombateVisual.on(s)?CombateVisual.data(s,a,n,1,'caça','hunt'):{de:a.id,em:'b'+(n.uid??n.id??''),x0:a.x,y0:a.y,x1:n.x,y1:n.y,dano:3,motivo:'caça',morreu:false,tom:0});
          if(typeof Combate!=='undefined')Combate.noteStrike(s,a,n,100/(Nature.SPECIES[n.species]?.hp||1));
          if(n.hp<=0){
            n.dead=true;n.cause='caça';m.kills++;(s.tot??={}).kills=(s.tot.kills||0)+1;
            // A pele do bicho abatido fica com quem deu o golpe final.
            const hide=Nature.SPECIES[n.species]?.hide||0;if(hide>0){const x=min(hide,max(0,hand(a)-load(a.stock)-n.meat/q));if(x>.05)produce(s,a,'pe',x)}
            const share=n.meat/q;
            for(const b of hunters)if(b!==a)b.task.prepaid=min(share,max(0,hand(b)-load(b.stock)));
            got=min(share,free());
            s.emit('hunt',a.id,(q>1?a.name+' e mais '+(q-1)+' caçaram ':a.name+' caçou ')+Nature.animalName(n)+'.',got);
            if(!n.wild)Social.used(s,a,n,{got,kind:'slaughter'});
          }else a.detail='Feriu o animal, que fugiu.';
        }else{if(typeof ObrasLugar!=="undefined")ObrasLugar.falhou(s,a);
          if(typeof CombateVisual!=='undefined')CombateVisual.miss(s,a,n,'hunt','caça');
          const SP=Nature.SPECIES[n.species]||{};
          if(SP.risk>0){
            const dmg=18*SP.risk*max(.1,1-.3*spear)*s.rng();
            a.energy=max(0,a.energy-dmg);m.attacks++;
            if(SP.venom&&typeof Health!=='undefined')Health.expose(s,a,'veneno',.8);
            else if(dmg>6&&typeof Health!=='undefined')Health.wound(s,a,dmg);
            s.emit('attack',a.id,dmg>5||SP.venom?a.name+(SP.venom?' foi picado por ':' foi ferido por ')+Nature.animalName(n)+'.':'',dmg);
          }
          a.detail='A caça falhou.';
          const ang=s.rng()*6.28;n.tx=n.x+Math.cos(ang)*120;n.ty=n.y+Math.sin(ang)*120;
        }
        if(toolTier(a,'spear'))wearTool(s,a,'spear',.05);
        if(typeof ArmasDistancia==='undefined'||!ArmasDistancia.on(s)){if(toolTier(a,'bow'))wearTool(s,a,'bow',.06);else if(toolTier(a,'dart'))wearTool(s,a,'dart',.1)}
      }
      if(got>0){produce(s,a,'m',got);a.detail='Obteve '+fmt(got)+' de carne na caça.'}
    }else if(t.kind==='tame'){
      const n=obj;
      const riding=Nature.SPECIES[n.species]?.ride;
      if(!n.dead&&n.wild&&dist(a,n)<(riding?130:60)&&t.pen&&!t.pen.dead){
        // A isca é fruta ou, na falta dela, grão (o planejamento já conta os dois).
        const bait=stock(a,'f')>=.5?'f':stock(a,'g')>=.5?'g':'f';
        const fruit=use(a,bait,.5);m.input[bait]+=fruit;
        if(fruit>.2&&s.rng()<min(.95,.55*sk(a,'h')/(Nature.SPECIES[n.species]?.difficulty||1)*(riding?1.5:1)*(typeof Criacao!=='undefined'?Criacao.facil(s,a,n):1))){
          if(t.pen.pending){const st=typeof Domar!=='undefined'?Domar.makeStake(s,a,t.pen):null;if(!st){a.detail='Faltou corda para prender o animal.';return 0}t.pen=st}
          n.wild=false;n.pen=t.pen;n.tamer=a.id;n.prey=null;
          Social.claim(s,a,n,2.2);Social.claim(s,a,t.pen,.6);
          m.tamed++;(s.tot??={}).tame=(s.tot.tame||0)+1;
          s.emit('tame',a.id,a.name+' domesticou '+Nature.animalName(n)+'.',1);
          a.detail='Domesticou '+Nature.animalName(n)+' e levou ao cercado.';
        }else a.detail='O animal não se deixou levar.';
      }else a.detail='O animal se afastou.';
    }else if(t.kind==='slaughter'){
      const n=obj;
      if(!n.dead&&dist(a,n)<70&&contest(s,a,t)){
        // Posse do animal domado (#633): abater o bicho de outro é infração por si só (vergonha, ofensa, rancor), sem depender de regra prévia.
        if(s.cfg.posseAnimal!==0&&!n.wild){const own=Social.owner(s,n);Social.used(s,a,n,{got:0,kind:'slaughter',breach:!!own&&own.id!==a.id&&own.cave!==a.cave});if(own&&own.id!==a.id&&own.cave!==a.cave){const T=s.tot??={};T.abateAlheio=(T.abateAlheio||0)+1;T['abateAlheio_'+n.species]=(T['abateAlheio_'+n.species]||0)+1}}
        n.dead=true;n.cause='caça';got=min(free(),max(1,.6*n.meat));produce(s,a,'m',got);
        {const hide=Nature.SPECIES[n.species]?.hide||0,x=min(hide,free());if(x>.05)produce(s,a,'pe',x)}
        s.emit('meat',a.id,n.tamer!==a.id&&s.all[n.tamer]?a.name+' abateu '+Nature.animalName(n)+' de '+s.all[n.tamer].name+'.':'',got);
        a.detail='Abateu '+Nature.animalName(n)+' e obteve '+fmt(got)+' de carne.';a.lastObj=n;
      }else a.detail='Não conseguiu abater o animal.';
    }else if(t.kind==='craft'){
      const rec=RECIPES[t.r];
      // Uma ferramenta é uma peça inteira. A habilidade decide quanto material se perde no caminho
      // e se a peça sai bem-feita (nasce menos gasta) ou malfeita (nasce com desgaste).
      const skill=clamp(.55+.5*sk(a,'k')*s.cfg.prodK*min(1,t.t/(t.lugarF||1)/.4),.3,1.4);
      const waste=1.25-.25*min(1,skill);
      if(Object.entries(rec).every(([r,n])=>stock(a,r)>=n*waste)){
        for(const [r,x] of Object.entries(rec)){const u=use(a,r,x*waste);m.input[r]+=u}
        // Com pouca habilidade a peça às vezes não sai: o material se perde.
        if(s.rng()<clamp(.35+.55*skill,.3,.97)){
          got=produce(s,a,t.r,1);
          const box=a.stock,w=wearOf(box);if(!(box[t.r]>1))w[t.r]=clamp(.45-.4*skill,0,.4);
          s.emit('tool',a.id,s.rng()<.15?a.name+' fabricou '+word(t.r)+'.':'',got);
          a.detail='Fabricou 1 '+word(t.r)+'.';
        }else a.detail='Tentou fazer '+word(t.r)+', mas a peça rachou.';
      }
    }else if(t.kind==='fence'){
      if(stock(a,'w')>=1.5&&obj.fence<2){
        const w=use(a,'w',2);m.input.w+=w;obj.fence++;
        Social.claim(s,a,obj,1.5);
        s.emit('fence',a.id,a.name+' cercou um terreno.',1,obj.x,obj.y);a.detail='Ergueu uma cerca em volta do terreno.';
      }
    }else if(t.kind==='upgrade'){
      const lvl=a.cave.level,cost=CavernaUso.cost(s,CAVE_UP[lvl+1]);
      if(cost&&(t.upgradeLevel==null||t.site===a.cave&&t.upgradeLevel===lvl)){
        let done=false;
        if(CavernaUso.interior(a,a.cave)){
          const paid=CavernaUso.payUpgrade(s,a,a.cave,cost);done=!!paid?.done;if(paid)got=1;
          if(paid&&!done)a.detail='Reforçou a entrada. Faltam '+fmt(paid.remaining)+' unidades de material.';
        }else if(Object.entries(cost).every(([r,n])=>stock(a,r)>=n)){
          for(const [r,n] of Object.entries(cost)){m.input[r]+=use(a,r,n)}
          a.cave.level++;done=true;if(CavernaUso.on(s))Social.claim(s,a,a.cave,.45);
        }
        if(done){
          s.emit('build',a.id,a.name+' ampliou o abrigo para o nível '+a.cave.level+'.',1,a.cave.x,a.cave.y);
          a.detail='Ampliou o abrigo. Agora cabem '+CavernaUso.capacity(s,a.cave,CAVE_CAP[a.cave.level])+' unidades.';
        }
      }
    }else if(t.kind==='fund'){
      const cap=Social.allow(s,a,obj,t.r);
      got=draw(obj.stock,t.r,min(cap,FOOD.includes(t.r)?2.45:1.7,free()));
      a.stock[t.r]+=got;m.flows.common+=got;FundoGrupo.drawn(s,obj,t.r,got);if(typeof FundoVivido!=='undefined')FundoVivido.foi(s,a,obj,t.r,got);
      if(got<.05&&typeof Tecnicas!=='undefined'){Tecnicas.aperto(s,a,'viagem');Tecnicas.aperto(s,a,'erro',.5)}
      if(got<.05&&typeof Cabeca!=='undefined')Cabeca.vazio(s,a,obj,t.r);
      if(got>0)Social.take(s,a,obj,t.r,got);
      if(typeof Relatos!=='undefined')Relatos.finish(s,a,obj,t,got);
      s.emit('take',a.id,'',got);
      a.detail=got>0?'Retirou '+fmt(got)+' de '+word(t.r)+' do fundo '+(obj.id+1)+'.':'O estoque do fundo se esgotou.';
    }else if(t.kind==='raid'){
      force=t.t;m.raids++;
      const spear=tierMult(toolTier(a,'spear'));
      const q=1+crewOf(s,obj,'raid');
      const pw=raidPower(a,t.t,spear)*sqrt(q)*(a.army!=null&&typeof Exercito!=='undefined'?Exercito.power(s,a):1);
      const escaped=obj.kind==='agent'&&(obj.dead||dist(a,obj)>(typeof ArmasDistancia!=='undefined'?ArmasDistancia.meleeRange(s,a,t,85):85));
      const chance=escaped?0:success(pw,typeof FlechaFogo!=='undefined'?FlechaFogo.apply(s,a,obj,resistance(s,obj,a)):resistance(s,obj,a));
      const loot=s.rng()<chance?draw(obj.stock,t.r,min(free(),raidPower(a,t.t,spear)*3.15)):0;
      got=loot;a.stock[t.r]+=loot;m.flows.raid+=loot;if(typeof CombateVisual!=='undefined')CombateVisual.loot(s,a,obj,t.r,loot);
      if(obj.kind==='fund'&&loot>0)Social.take(s,a,obj,t.r,loot);
      const victim=obj.kind==='cave'&&!obj.abandoned?obj.owner:obj.kind==='agent'?obj:null;
      if(victim)victim.threat+=obj.kind==='cave'?1:.6;
      // Luta corporal: quem defende pode ferir quem ataca, e vice-versa.
      const present=!escaped&&victim&&!victim.dead&&dist(victim,obj.kind==='cave'?obj:victim)<75&&Life.canFight(victim);
      if(present&&!loot){const dmg=(6+16*s.rng())*victim.strength*(1+.4*toolTier(victim,'spear'));if(typeof CombateVisual!=='undefined')CombateVisual.miss(s,a,victim,'raid');Life.hurt(s,a,dmg,'conflito',victim,{combatReason:'raid'});if(typeof Combate!=='undefined'){Combate.noteHit(s,a,victim);Combate.noteStrike(s,victim,a,dmg)}}
      else if(present&&loot){
        // Primeiro golpe (SPEC §19.1, #111): quem saqueia com arma um alvo ISOLADO (sem colega de grupo a <160 px, nem parente em casa) acerta antes de a vítima reagir:
        // dano x(1+.8) com lança, x(1+.4) sem; se a vítima já tem hp baixo (<35%) o golpe pode ser letal (o hurt normal já mata se hp<=0). cfg.primeiroGolpe=0 desliga.
        let first=1;
        if((s.cfg.primeiroGolpe??1)>0&&victim.kind!=='cave'&&obj.kind==='agent'){
          let mates=0;for(const b of s.agents){if(b===victim||b.dead||b.group<0||b.group!==victim.group||abs(b.x-victim.x)>160||abs(b.y-victim.y)>160)continue;mates++;break}
          if(!mates){first=1+(spear?.8:.4);const T=s.tot??={};T.primeiroGolpe=(T.primeiroGolpe||0)+1}
        }
        const dmg=(3+12*s.rng())*a.strength*(1+.4*toolTier(a,'spear'))*first;
        Life.hurt(s,victim,dmg,'conflito',a,{combatReason:'raid'});
        if(typeof Combate!=='undefined'){Combate.noteHit(s,victim,a);Combate.noteStrike(s,a,victim,dmg)}
      }
      Social.raided(s,a,victim,obj,loot);
      if(a.army!=null&&typeof Exercito!=='undefined')Exercito.loot(s,a,loot);
      if(spear)wearTool(s,a,'spear',.04);
      const source=obj.kind==='agent'?'de '+obj.name:obj.kind==='cave'?'no abrigo de '+(obj.owner?.name||'ninguém'):'no fundo '+(obj.id+1);
      s.emit('raid',a.id,a.name+(loot>0?' tomou '+fmt(loot)+' de '+word(t.r):escaped?' não alcançou '+obj.name:' falhou na disputa')+(escaped?'':' '+source)+'.',loot);
      a.detail=(loot>0?'Tomou '+fmt(loot)+' de '+word(t.r):'Não obteve recursos')+' '+source+'.';
    }else if(t.kind==='guard'){
      m.guarding+=t.h;CavernaUso.defended(s,a,t.site,t.h);
      if(t.claim)Social.claim(s,a,obj,.35*t.h);
      a.detail='Dedicou '+fmt(t.h)+' h vigiando '+(obj===a.cave?'a caverna':obj.kind==='tree'?'uma árvore':obj.kind==='plot'?'um terreno':obj.kind==='rock'?'uma jazida':obj.kind==='animal'?'um animal':'o local')+'.';
    }else if(t.kind==='redeem'){
      const tok=t.token;
      if(!tok.dead&&tok.holder===a.id){
        const issuer=s.all[tok.issuer];
        const res=Social.redeem(s,a,issuer,tok);
        got=res.paid;
        a.detail=res.honored?'Recebeu '+fmt(got)+' em comida por uma marca de '+issuer.name+'.':issuer.name+' não honrou a marca.';
      }
    }
    else if(t.kind==='shells'){
      got=min(obj.stock,free(),(1+.7*a.skill.f)*Life.workMult(a));obj.stock-=got;
      produce(s,a,'c',got);s.emit('shell',a.id,'',got);a.detail='Catou '+fmt(got)+' de conchas.';
    }else if(t.kind==='leaves'){
      got=min(free(),(1+.6*s.rng())*Life.workMult(a));produce(s,a,'v',got);a.detail='Colheu '+fmt(got)+' de folhas.';
    }else if(t.kind==='ritual'){
      // Oferenda coletiva: o valor depende de quem mais está ali ao mesmo tempo.
      const offer=use(a,'c',min(1,stock(a,'c')));m.input.c+=offer;obj.offerings+=offer;
      const others=s.agents.filter(b=>b!==a&&b.task?.kind==='ritual'&&b.task.site===obj&&b.task.phase==='work');
      const gainSat=(5+5*sqrt(others.length))*a.cul[2]*(a.cul[0]+.35)*2;
      a.sat=clamp(a.sat+gainSat,0,100);a.satGain=gainSat;
      m.rituals++;m.offerings+=offer;a.didRitual.shell=true;
      Social.ritual(s,a,obj,others,'ritual');
      if(others.length>=3&&s.rng()<.2)s.events.push({tick:s.tick,frame:s.frame,type:'ritual',agent:a.id,text:a.name+' e mais '+others.length+' se reuniram no fundo '+(obj.id+1)+' e ofereceram conchas.'});
      a.detail=others.length?'Ofereceu conchas junto com '+others.length+' pessoa'+(others.length>1?'s':'')+'.':'Ofereceu conchas sozinho.';
      got=others.length?1:0;
    }else if(t.kind==='burnoffer'){
      const k=stock(a,'v')>=.5?'v':'f';
      const x=use(a,k,min(k==='v'?1.2:.8,stock(a,k)));m.input[k]+=x;m.burned+=x;
      const others=s.agents.filter(b=>b!==a&&b.task?.kind==='burnoffer'&&b.task.site===obj&&b.task.phase==='work');
      const gainSat=(6+4*sqrt(others.length))*a.cul[1]*(k==='f'?1.5:1)*1.8;
      a.sat=clamp(a.sat+gainSat,0,100);a.satGain=gainSat;a.didRitual.fire=true;
      Social.ritual(s,a,obj,others,'burn');
      s.emit('offer',a.id,s.rng()<.06?a.name+' queimou '+(k==='v'?'folhas':'frutas')+' como oferenda.':'',x,obj.x,obj.y);
      a.detail='Queimou '+fmt(x)+' de '+word(k)+' como oferenda.';got=1;
    }else if(t.kind==='build'){
      const f=obj,isFund=t.proj==='fund';
      if(isFund?!f.built:f.built&&f.shelter<SHELTER_UP.length){
        const need=isFund?FUND_BUILD:SHELTER_UP[f.shelter],prog=isFund?f.progress:f.sprog;
        let gave=0;
        for(const r of ['w','s']){const x=use(a,r,min(t.bring[r]||0,max(0,need[r]-prog[r])));prog[r]+=x;m.input[r]+=x;gave+=x}
        prog.h+=t.t*sk(a,'b');
        f.builders.set(a.id,(f.builders.get(a.id)||0)+gave+t.t);
        Social.contributed(s,a,f,gave+t.t);
        if(prog.w>=need.w-EPS&&prog.s>=need.s-EPS&&prog.h>=need.h-EPS){
          if(isFund){f.built=true;Social.founded(s,f)}
          else{f.shelter++;f.sprog={w:0,s:0,h:0};s.emit('build',a.id,'O fundo '+(f.id+1)+' ganhou um abrigo coletivo'+(f.shelter>1?' maior':'')+'.',1,f.x,f.y)}
        }
        a.detail=isFund?'Trabalhou na construção do fundo '+(f.id+1)+'.':'Trabalhou no abrigo coletivo do fundo '+(f.id+1)+'.';got=1;
      }
    }else if(t.kind==='extinguish'){
      const n=Life.extinguish(s,a,obj);
      if(n){Social.extinguished(s,a,obj);if(Social.brigade(s,a,obj)>0){const T=s.tot??={};T.brigadeActs=(T.brigadeActs||0)+1}a.detail='Ajudou a conter o fogo.';got=1}else a.detail='O fogo já tinha passado.';
    }else if(t.kind==='burn'&&t.warArson&&typeof FogoGuerra!=='undefined'){
      got=FogoGuerra.finish(s,a,t,m);if(got>0&&toolTier(a,'torch'))wearTool(s,a,'torch',.35);
    }else if(t.kind==='burn'){
      const controlled=s.cfg.fireTactics!==0&&t.motive==='clear';
      if(!obj.burning&&!obj.regrow&&Life.ignite(s,obj,0,a.id,controlled)){
        if(s.cfg.fireTactics!==0){const tot=s.tot??={};if(controlled)tot.controlledBurns=(tot.controlledBurns||0)+1;else if(t.motive==='attack'&&Polity.warOf(s,a))tot.warBurns=(tot.warBurns||0)+1}
        if(toolTier(a,'torch'))wearTool(s,a,'torch',.35);m.arson++;
        Social.arson(s,a,obj,t.motive);
        // Fogo de ataque que alcança lavoura e celeiro do outro (SPEC §26.3, #66, queimadura.js): até 2 lavouras alheias a <70 px e um celeiro (caverna construída) a <80 px;
        // com acelerante na mão (Technic.accelOf, consome .1) o celeiro arde por inteiro. Só age se o módulo Queimadura existir. cfg.burnInjury=0 desliga.
        if(t.motive==='attack'&&typeof Queimadura!=='undefined'&&s.cfg.burnInjury!==0){
          let n=0;for(const c of W.cells){if(n>=2)break;if(!c.crop||dist(c,obj)>70||c.crop.planter===a.id)continue;Queimadura.burnCrop(s,a,c);n++}
          const cv=W.caves.find(x=>!x.camp&&!x.abandoned&&x.owner&&x.owner!==a&&dist(x,obj)<80);
          if(cv){let acc=0,ak=null;if(typeof Technic.accelOf==='function')for(const k of KEYS){const v=Technic.accelOf(GOODS[k]?.props);if(v>acc&&stock(a,k)>=.1){acc=v;ak=k}}
            if(ak){const x=use(a,ak,.1);m.input[ak]+=x}
            Queimadura.burnGranary(s,a,cv,acc)}
        }
        s.emit('burn',a.id,a.name+' ateou fogo à mata'+(t.motive==='clear'?' para abrir terra de plantio':'')+'.',1,obj.x,obj.y);
        a.detail='Ateou fogo à mata.';got=1;
      }
    }else if(t.kind==='clear'){
      if(!obj.removed&&contest(s,a,t)){
        const isTree=obj.kind==='tree';
        const tool=isTree?toolTier(a,'axe'):toolTier(a,'pick');
        got=min(free(),obj.stock);obj.stock-=got;produce(s,a,t.r,got);
        if(isTree&&obj.type==='fruit'&&got<free()){const w=min(free()-got,2);produce(s,a,'w',w);got+=w}
        obj.removed=true;obj.stock=0;obj.regrow=0;obj.removedAt=s.frame;if(isTree)a.cutDebt=(a.cutDebt||0)+1;
        if(isTree&&t.r==='w'&&typeof Resina!=='undefined')Resina.collect(s,a,obj,got);
        if(tool)wearTool(s,a,isTree?'axe':'pick',.08);
        m.cleared=(m.cleared||0)+1;
        s.emit(isTree?'cut':'stone',a.id,s.rng()<.2?a.name+(isTree?' derrubou uma árvore para abrir espaço.':' removeu pedras do terreno.'):'',got,obj.x,obj.y);
        a.detail=isTree?'Desmatou o lugar e levou '+fmt(got)+' de madeira.':'Removeu as pedras e nivelou o chão.';
        a.lastObj=null;
      }
    }else if(t.kind==='settle'){
      if(CavernaUso.on(s)){got=CavernaUso.settle(s,a,obj)?1:0;}
      else if(obj.abandoned){
        const old=obj.owner,prev=a.cave;obj.abandoned=false;obj.owner=a;a.cave=obj;
        // Ao ocupar uma caverna, leva-se o que estava no pouso improvisado, que deixa de existir.
        if(prev.camp){for(const k of KEYS){obj.stock[k]+=prev.stock[k];prev.stock[k]=0}prev.dead=true;prev.abandoned=true;prev.owner=null}
        if(obj.wild&&!obj.claimed){obj.claimed=true;(s.tot??={}).cavesClaimed=(s.tot.cavesClaimed||0)+1}
        for(const id of a.kids){const k=s.all[id];if(k&&!k.dead&&!k.adult&&k.cave===prev)k.cave=obj}
        for(const k of s.agents)if(!k.adult&&k.reg?.ward===a.id&&k.cave===prev)k.cave=obj;
        s.emit('cave',a.id,a.name+(old?' passou a morar no antigo abrigo de '+old.name+'.':' ocupou uma caverna livre.'),1);got=1;
      }
    }else if(t.kind==='follow'){
      const c=obj?.kind==='agent'?obj:null;
      if(c&&dist(c,a)<45){
        a.protectedNow=true;
        const key=c.task?.phase==='work'?(EXPKEY[c.task.kind]??(c.task.kind==='gather'?c.task.r:null)):null;
        if(key){a.mentored=1;a.exp[key]=(a.exp[key]||0)+.06;a.detail='Aprendendo vendo '+c.name+' trabalhar.'}
        if(c.task?.kind==='process'&&s.rng()<.12*(s.cfg.learning??1)&&Technic.learn(s,a,c.task.recipe,c))a.detail='Aprendeu a fazer '+word(c.task.recipe.out)+' com '+c.name+'.';
        else a.detail='Perto de '+c.name+'.';
      }else a.detail='Brincando perto do abrigo.';
    }else if(t.kind==='pause'){
      a.detail='Descansou um pouco sem dormir. Fôlego em '+Math.round(a.stamina??100)+'%.';
    }else if(t.kind==='sleep'){
      a.detail=obj?.kind==='fund'?'Dormiu no abrigo coletivo do fundo '+(obj.id+1)+'.':obj?'Dormiu no abrigo.':'Dormiu ao relento.';
      if(a.lodge&&obj&&typeof Urbano!=='undefined')Urbano.lodged(s,a,obj);
      if(a.adult===false&&s.agents.some(b=>b.adult&&dist(b,a)<40))a.protectedNow=true;
    }
    if(a.lastObj&&got>0)Social.used(s,a,a.lastObj,{got,kind:t.kind,breach:t.breach,goods:a.production});
    s.labAction?.(a,t,got);
    Comportamento.learned(s,a,t,got);
    Valor.avancar(s,a,t,got);
    Conduct.after(s,a,t,got);
    if(typeof EscritaRelatos!=='undefined')EscritaRelatos.after(s,a,t,got);
    if(typeof InfoBusca!=='undefined')InfoBusca.after(s,a,t,got);
    if(typeof Danos!=='undefined')Danos.after(s,a,t,got);
    if(typeof RelevoPoder!=='undefined')RelevoPoder.after(s,a,t,got);
    m.labor+=t.t||0;
    a.lastGot=got;
    // Especialização: a prática acumulada melhora o rendimento naquela atividade.
    const key=EXPKEY[t.kind]??(t.kind==='gather'?t.r:t.kind==='raid'?'raid':t.kind==='assault'?'violence':t.kind==='guard'?'guard':null);
    if(key)a.exp[key]=(a.exp[key]||0)+(t.t||.3);
    if(typeof Poupanca!=='undefined')Poupanca.lived(s,a,t);
    if(typeof Aparelhos!=='undefined')Aparelhos.usou(s,a,t);
    // Aprendizado por reforço: o sucesso ou o fracasso ajusta o apreço pela atividade.
    if(!['sleep','follow','rest','pause'].includes(t.kind)){
      const ok=got>EPS;
      a.learn[t.kind]=.88*(a.learn[t.kind]||0)+.12*(ok?.35:-.35);
    }
    return force;
  }
  // Depois de cada atividade: obrigações, consumo e destino do que está em mãos.
  function settle(s,a,t,force){
    const m=s.acc;
    const plan=Social.decide(s,a);
    for(const p of plan.parcels){
      let n=0;
      for(const [r,x] of Object.entries(p.goods)){
        const src=p.src==='cave'?CavernaUso.localBag(a):a.stock;
        const y=src?draw(src,r,x):0;a.carry[r]+=y;n+=y;p.goods[r]=y;
      }
      if(n<EPS)continue;
      if(a.livro?.destino)a.livro.destino.push({tipo:p.to.kind,id:p.to.id,goods:{...p.goods}});
      const target=p.to.kind==='agent'?p.to.cave:p.to;
      const far=!CavernaUso.on(s)&&dist(a,target)>300;
      a.queue.push(task(s,a,{kind:'deliver',to:p.to,site:null,parcel:p,dur:far?34:14,dest:far?null:spot(s,a,target)}));
    }
    for(const k of KEYS)if(a.production[k]>EPS)a.promised[k]=.64*(a.promised[k]||0)+.36*(plan.shared[k]||0)/a.production[k];
    for(const k of KEYS)if(a.production[k]>EPS)m.flows.own+=max(0,a.production[k]-(plan.shared[k]||0));
    // Medidor (Roemer, PLANO_ACORDADO fase 0): o que cada um produz e come, em comida, como média móvel.
    {let pf=0;for(const k of FOOD)pf+=(a.production[k]||0)*(GOODS[k].food||0);a.outE=(a.outE||0)*.95+.05*pf}
    for(const M of s.mods)M.turno?.(s,a,t); // produção deste turno, antes de zerar (#262)
    a.production=bag();
    // Alimentação: repõe o esforço e parte da energia perdida. Carne rende mais.
    let need=effortCost(a,(t.t||0)+a.extra,force,a.q)*(a.adult?1:.35+.5*a.dev.body)*(a.pregnant?1.35:1)*(a.lactating>s.frame?((a.alloUntil||0)>s.frame?1.04:1.2):1);
    // rho: parcela da capacidade gasta para repor o próprio esforço (0,62 é o padrão). Mais alto, trabalhar consome mais.
    need*=(s.cfg.rho??.62)/.62;
    if(a.army!=null&&typeof Campanha!=='undefined')need*=Campanha.effort(s,a,t);
    if(typeof AtaqueRapido!=='undefined')need*=AtaqueRapido.effortShare(s,a,t);
    a.extra=0;a.demand=need;
    let want=need+(100-a.energy)/71,ate=0;
    if(typeof Technic!=='undefined'&&s.cfg.cookPlan!==0&&s.cfg.cookMeal!==0)Technic.mealCook(s,a,want);
    for(const k of typeof Moagem!=='undefined'?Moagem.ordem(s,a,FOOD):FOOD){
      if(want<=EPS)break;
      if(stock(a,k)<=EPS)continue;
      // Aversão aprendida: o que fez mal da última vez só se come em último caso.
      if(a.avoid?.has(k)&&a.energy>18)continue;
      // Semente guardada para a próxima roça só se come na fome.
      // Também o que se guarda para processar (technic.js: procKeep), enquanto a fome não aperta.
      const keep=(a.seedKeep?.[k]&&a.energy>25?a.seedKeep[k]:0)+(s.cfg.cookPlan!==0&&s.cfg.cookKeep!==0&&a.procKeep?.[k]&&a.energy>60?a.procKeep[k]:0);
      if(stock(a,k)<=keep+EPS)continue;
      const x=use(a,k,min(want/GOODS[k].food,stock(a,k)-keep));m.eaten[k]+=x;
      if(x>EPS)for(const M of s.mods)M.ate?.(s,a,k,x);if((k==='m'||k==='p')&&x>.05)a.ateMeat=1;ate+=x*GOODS[k].food;want-=x*GOODS[k].food;
      if(GOODS[k].aff?.drink&&x>EPS)a.sat=clamp(a.sat+8*x*(.3+a.cul[2]),0,100);
      // Comida elaborada satisfaz mais que comida crua.
      if(GOODS[k].props?.depth&&x>EPS)a.sat=clamp(a.sat+1.6*x*GOODS[k].props.depth,0,100);
    }
    a.ate=ate;m.need+=need;a.ateE=(a.ateE||0)*.95+.05*ate;
    a.energy=clamp(a.energy+(typeof Velhice!=='undefined'?Velhice.recovery(s,a,34*(ate-need)):34*(ate-need)),0,100);
    const ageVigor=1-.35*Life.senescence(a);
    const body=(a.adult?1:.25+.75*a.dev.body)*(a.pregnant?.6:1)*(.5+.5*a.hp/100)*ageVigor;
    a.strength=(.36+.0065*a.energy+.43*log1p(ate)+.17*log1p(toolTier(a,'spear')))*body*(typeof PCD!=='undefined'?PCD.power(a):1)*(typeof Velhice!=='undefined'?Velhice.strength(s,a):1);
    a.capacity=(.42+.012*a.energy)*(a.adult?1:.4+.6*a.dev.work)*(a.pregnant?.55:1)*(.92+.16*a.sat/100)*(.82+.18*(a.stamina??100)/100)*(a.traits?.vigor??1)*(.85+.15*ageVigor)*(typeof PCD!=='undefined'?PCD.capacity(a):1)*(typeof Velhice!=='undefined'?Velhice.capacity(s,a):1);
    if(ate>EPS)s.emit('eat',a.id,'',ate);
    if(t.kind==='rest')a.detail=ate>0?'Consumiu '+fmt(ate)+' de comida.':'Sem comida disponível.';
    for(const g of plan.guards){
      const h=a.capacity*g.frac;
      if(!g.obj||g.obj.dead||h<.02)continue;
      a.queue.push(task(s,a,{kind:'guard',site:g.obj,h,t:h,dur:frames(h),dest:spot(s,a,g.obj),pledge:g.pledge,against:g.against}));
    }
    // Empréstimos de ferramentas vencidos voltam ao dono.
    for(let i=a.borrowed.length-1;i>=0;i--){
      const b=a.borrowed[i];
      if(s.frame>=b.until){const o=s.all[b.from];if(CavernaUso.on(s)){if(o&&!o.dead&&dist(a,o)>65)continue;a.borrowed.splice(i,1);(o&&!o.dead?o.stock:a.stock)[b.key]+=b.n}else{a.borrowed.splice(i,1);o.cave.stock[b.key]+=b.n}a.detail+=' Devolveu a ferramenta emprestada.'}
    }
    const ld=load(a.stock),H=hand(a);
    a.trips++;
    // Mãos cheias com frequência: é o que dá valor a uma mochila.
    a.fullHands=.85*(a.fullHands||0)+.15*(ld>.55*H?1:0);
    // Volta para guardar quando está perto de casa, quando a carga já pesa, ou depois de muitas idas com alguma carga.
    if(ld>.05&&(dist(a,a.cave)<120||ld>min(4.5*H/HAND,.7*H)||a.trips>=5&&ld>.8)&&Guardar.worth(s,a,ld,H)){
      a.trips=0;
      a.queue.push(task(s,a,{kind:'store',site:null,dur:12,dest:spot(s,a,a.cave)}));
    }
  }
  function finishAux(s,a,t){
    const m=s.acc;if(typeof Tecnicas!=='undefined')Tecnicas.costume(s,a,t);
    if(t.kind==='deliver'){
      const p=t.parcel,isFund=p.to.kind==='fund';
      if(p.to.dead||(isFund&&!p.to.built)){
        // Cancelamento neutro. A carga das próximas entregas continua em trânsito.
        for(const [r,n] of Object.entries(p.goods))a.stock[r]+=draw(a.carry,r,n);
        return;
      }
      const dest=isFund?p.to:p.to.cave;
      const room=isFund?max(0,FUND_CAP[dest.level]-load(dest.stock)):CavernaUso.on(s)?max(0,CavernaUso.capacity(s,dest,Infinity)-load(dest.stock)):Infinity;
      if(CavernaUso.on(s)&&!isFund&&!CavernaUso.inside(a,dest)){for(const [r,n] of Object.entries(p.goods))a.stock[r]+=draw(a.carry,r,n);return;}
      let n=0,left=room,cut=0;
      for(const r of KEYS){
        const want=p.goods[r]||0;if(want<=EPS)continue;
        const held=draw(a.carry,r,want),wt=unit(r)?.3:1;
        const x=whole(r,min(held,left/wt));
        if(held>x+EPS&&held*wt>left-EPS)cut+=held-x;
        // O que não coube no fundo volta para as mãos.
        a.stock[r]+=held-x;
        dest.stock[r]+=x;n+=x;left-=x*wt;
        if(isFund){m.deposits+=x;if(x>0)Social.put(s,a,p.to,r,x)}
        else{CavernaUso.deposited(s,a,dest,r,x);m.flows[p.flow||'gift']+=x;if(typeof ContasIdade!=='undefined')ContasIdade.fluxo(a,p.to,r,x)}
      }
      const total=quantity(p.goods);
      const ok=n>=total*.98-EPS;
      if(typeof Sustento!=='undefined'&&p.pledges.some(pl=>pl.clause?.sus))Sustento.paid(s,n);
      for(const pl of p.pledges)Social.fulfill(s,a,pl,ok);
      Social.delivered(s,a,p,n);
      const text=n>.6||s.rng()<.12?a.name+(isFund?' depositou ':' entregou ')+fmt(n)+' em bens'+(isFund?' no fundo '+(p.to.id+1):' para '+p.to.name)+'.':'';
      s.emit(isFund?'store':'give',a.id,text,n,dest.x,dest.y);
      a.detail=(isFund?'Depositou ':'Entregou ')+fmt(n)+' em bens'+(isFund?' no fundo '+(p.to.id+1):' para '+p.to.name)+(ok?'.':cut>EPS?' (fundo cheio).':' (parte estragou ou se perdeu no caminho).');
      if(isFund)upgradeFund(s,p.to);
    }else if(t.kind==='guard'){
      m.guarding+=t.h;m.labor+=t.h;a.extra+=t.h;CavernaUso.defended(s,a,t.site,t.h);
      Social.fulfill(s,a,t.pledge,true);
      a.detail='Dedicou '+fmt(t.h)+' h à proteção prometida.';
    }else if(t.kind==='store'){
      if(CavernaUso.on(s)&&!CavernaUso.inside(a))return;
      const cap=CavernaUso.capacity(s,a.cave,CAVE_CAP[a.cave.level]+(a.cave.store?.cap||0)+(a.cave.silo?SILO_CAP:0));
      let room=max(0,cap-load(a.cave.stock)-(typeof Estantes!=='undefined'&&Estantes.on(s)?Estantes.carga(s,a.cave):0)),n=0;
      for(const r of KEYS){
        const wt=unit(r)?.3:1;
        const x=move(a.stock,a.cave.stock,r,min(a.stock[r],room/wt));
        room-=x*wt;n+=x;CavernaUso.deposited(s,a,a.cave,r,x);
      }
      // O que não cabe nas mãos nem no abrigo se perde.
      let over=load(a.stock)-hand(a)*.75;
      if(over>0){for(const r of KEYS){if(over<=0)break;const x=whole(r,min(a.stock[r],over));if(x<=0)continue;a.stock[r]-=x;m.lost[r]+=x;over-=x}}
      if(n>.05)s.emit('store',a.id,'',n,a.cave.x,a.cave.y);
      // A mochila se gasta com o peso que carregou.
      const pk=PACKS.length?packOf(a):null;if(pk&&n>HAND*.5)wearUnit(s,a,pk,.012*n/(.6+(GOODS[pk].props?.D||.3)));
      a.detail=room<=.01?'O abrigo está cheio. Guardou '+fmt(n)+'.':'Guardou '+fmt(n)+' em bens na caverna.';
    }
  }
  function upgradeFund(s,f){
    const lvl=f.level,cost=FUND_UP[lvl+1];
    if(!cost)return;
    if(load(f.stock)<FUND_CAP[lvl]*.5)return;
    if(!Object.entries(cost).every(([r,n])=>f.stock[r]>=n))return;
    for(const [r,n] of Object.entries(cost)){f.stock[r]-=n;s.acc.input[r]+=n}
    f.level++;
    s.emit('build',null,'O fundo '+(f.id+1)+' foi ampliado com materiais depositados (nível '+f.level+').',1,f.x,f.y);
  }
  function begin(s,a,t){
    if(typeof LivroTempo!=='undefined')LivroTempo.chega(s,a);
    if(t.kind==='guard'){t.site.guards.add(a);a.guarding=t.site;a.guardAgainst=t.against||null}
    const [action,type]=label(s,a,t);a.action=action;a.taskType=type;
  }
  // Suspender a atividade sem perder a carga que ja estava a caminho.
  function combatReplace(s,a,o){
    const previous=a.task;
    if(previous){
      release(s,a,previous);
      if(!previous.main)a.queue.unshift(previous);
      a.task=null;
    }
    for(const queued of a.queue)queued.combatPaused=true;
    a.wait=0;
    if(o)assign(s,a,task(s,a,o));
    return !!o&&a.task?.kind===o.kind;
  }
  function walkStep(s,a,t,charging=false){
      if(!charging&&t.aim&&s.frame%20===0&&!t.site.dead&&dist(t.site,t.aim)>25&&dist(a,t.site)<300){
        t.aim={x:t.site.x,y:t.site.y};
        route(s,a,t,t.aim,true);
      }
      if(t.travelled===0||(s.frame+a.id)%30===0)choosePace(s,a,t);
      // A carroça rende nas estradas e atrapalha fora delas; doença e frio deixam o passo lento.
      const cart=(a.stock.cr||0)>.5?(s.world.road[s.world.cellOf(a.x,a.y)]?1:.78):1;
      // Mochila pesada e cansaço deixam o passo mais curto; correr quase dobra a velocidade.
      const pk=PACKS.length?packOf(a):null,packSlow=pk?1-.035*(GOODS[pk].aff.packWt||1):1;
      // Peso (#223.1): carga além do que mãos e mochila levam encurta o passo; quem leva muito fica mais tempo exposto no caminho. cfg.loadSlow=0 desliga.
      const load=s.cfg.loadSlow===0?1:1/(1+.15*max(0,quantity(a.carry)-1-(pk?GOODS[pk].aff.pack||0:0)-(typeof Barco!=='undefined'?Barco.carga(s,a):0)));
      const tired=(a.stamina<20?.8+.01*a.stamina:1)*load;
      const run=a.running?1.75:1;
      const ride=typeof Cavalaria!=='undefined'?Cavalaria.ride(s,a,cart<1):1;
      const tr0=t.travelled;
      t.travelled+=SPEED*s.world.speedAt(a.x,a.y)*cart*(a.pace??1)*packSlow*tired*run*ride*(s.world.ladeira?Ladeira.anda(s,a,t):1)*(typeof MarAberto!=='undefined'&&MarAberto.on(s)?MarAberto.passo(s,a,t):1)*(typeof PCD!=='undefined'?PCD.walk(a):1)*(typeof Velhice!=='undefined'?Velhice.speed(s,a):1);
      // Fôlego: correr gasta depressa e custa comida (entra como esforço extra); andar recupera devagar.
      // Custo calórico da carga (SPEC §25.3, #76): cada unidade levada além de 1 nas mãos custa .0004 de esforço por passo, a metade na estrada; a mesma carga
      // cobra mais fora dela. cfg.loadEnergy=0 desliga. s.tot.cargaEsforco soma o esforço extra.
      if(s.cfg.loadEnergy!==0){const ex=max(0,quantity(a.carry)-1-(typeof Barco!=='undefined'?Barco.carga(s,a):0));if(ex>0){const c=.0004*min(5,ex)*(s.world.road[s.world.cellOf(a.x,a.y)]?.5:1);a.extra+=c;const T=s.tot??={};T.cargaEsforco=(T.cargaEsforco||0)+c}}
      if(a.running){a.stamina=max(0,a.stamina-.55);a.extra+=.0042;if(a.stamina<=10)a.running=false}
      else a.stamina=min(100,(a.stamina??100)+.05);
      if((s.frame+a.id)%4===0)s.world.step(a.x,a.y,a.running?6:4);
      const f=t.dist>0?min(1,t.travelled/t.dist):1;
      const p=t.path(f);
      // Trombada: um tronco ou pedra que não se viu ao planejar. Para, recua um pouco e refaz o caminho.
      const hit=f<1&&s.world.blockAt(p.x,p.y,t.site);
      const goal=t.aim||t.dest;
      if(hit&&!(goal&&dist(hit.o,goal)<hit.r+12)&&dist(a,hit.o)>hit.r+3){
        const o=hit.o,d=Math.hypot(a.x-o.x,a.y-o.y)||1,r=hit.r+2;
        if(d>=r){const q={x:o.x+(a.x-o.x)/d*r,y:o.y+(a.y-o.y)/d*r};if(typeof Urbano==='undefined'||Urbano.move(s,a,q)){a.x=q.x;a.y=q.y}}
        a.bumped=s.frame;a.walking=false;a.wait=(a.running?10:4)+floor(s.rng()*6);
        if(a.running){a.running=false;a.stamina=max(0,a.stamina-4);if(s.rng()<.12)Life.hurt?.(s,a,1+2*s.rng(),'queda')}
        s.acc.bumps=(s.acc.bumps||0)+1;
        route(s,a,t,t.aim||t.dest,true);
        return;
      }
      // Cerca fechada (SPEC §13.1, colisao.js): o passo que atravessa um trecho erguido é barrado; a pessoa desliza pela cerca até a abertura. Preso demais, pula e conta como invasão.
      if(s.wallBlock&&f<1){const end=t.path(1),q=s.wallBlock(a,p,end);if(q?.via){const last=q.via[q.via.length-1],rest=s.world.walk(last,{x:end.x,y:end.y},walkOpts(s,a,t,false));t.path=s.world.poly([{x:a.x,y:a.y},...q.via,...(rest.points||[]).slice(1)]);t.dist=t.path(0).dist;t.travelled=0;return false}if(q){t.travelled=tr0;if(typeof Urbano==='undefined'||Urbano.move(s,a,q)){a.x=q.x;a.y=q.y;t.urbanBlocked=0}else{a.walking=false;t.urbanBlocked=(t.urbanBlocked||0)+1;return false}if(q.dir)a.dir=q.dir;a.walking=true;if(!charging)a.progress=0;return false}}
      if(typeof Urbano!=='undefined'&&!Urbano.move(s,a,p)){
        t.travelled=tr0;a.walking=false;t.urbanBlocked=(t.urbanBlocked||0)+1;
        return false;
      }
      t.urbanBlocked=0;
      a.x=p.x;a.y=p.y;a.dir=p.dir;a.walking=true;if(!charging)a.progress=0;
      return f>=1;
  }
  function tick(s,a){
    if(a.dead)return;
    if(typeof Combate!=='undefined')Combate.tick(s,a,combatReplace);
    if(s.tampaN&&a.task&&Tampa.segura(s,a,release))return;
    if(a.wait>0){a.wait--;a.walking=false;return}
    if(!a.task)assign(s,a,a.queue.shift()||(typeof CustosTroca!=='undefined'?CustosTroca.next(s,a):null)||choose(s,a));
    const t=a.task;
    const pursuing=typeof AtaqueRapido!=='undefined'&&AtaqueRapido.mobile(s,t);
    if(t.phase==='walk'&&pursuing&&!t.site.dead&&AtaqueRapido.inRange(a,t,s)){
      t.phase='work';t.started=true;begin(s,a,t);
    }
    if(t.phase==='walk'){
      const arrived=walkStep(s,a,t);
      if(t.urbanBlocked>=90){
        // A entrada continua bloqueada. Escolhe outra atividade sem concluir
        // a tarefa a distancia nem perder mercadorias em transporte.
        if(t.site?.uid)(a.unreach??=new Map()).set(t.site.uid,s.frame);
        if(t.kind==='deliver')for(const [r,n] of Object.entries(t.parcel.goods))a.stock[r]+=draw(a.carry,r,n);
        release(s,a,t);a.task=null;
        if(t.kind==='sleep'){
          a.lodge?.cave?.guests?.delete(a.id);a.lodge=null;
          assign(s,a,task(s,a,{kind:'sleep',site:null,t:0,dur:Life.untilMorning(s),main:true}));
        }else a.wait=12;
        return;
      }
      if(arrived||pursuing&&!t.site.dead&&AtaqueRapido.inRange(a,t,s)){
        t.phase='work';t.started=true;a.running=false;begin(s,a,t);
      }
      return;
    }
    // Reavaliar uma vaga que ficou cheia, fechada ou ocupada por um urso.
    if(CavernaUso.sleepDenied(s,a,t)){
      release(s,a,t);a.lodge?.cave?.guests?.delete(a.id);a.lodge=null;
      if(!Life.canWork(a)){assign(s,a,childTask(s,a));return;}
      const site=Social.sleepSite(s,a);
      assign(s,a,task(s,a,{kind:'sleep',site,t:0,dur:Life.untilMorning(s),dest:site?spot(s,a,site):null,main:true}));return;
    }
    let chargingMove=false;
    if(t.shot&&!t.shot.done){a.walking=false;return}
    if(pursuing&&!t.shot&&!t.prepaid&&!t.site.dead){
      if(dist(a,t.site)>10&&!(typeof ArmasDistancia!=='undefined'&&ArmasDistancia.weapon(s,a,t)&&AtaqueRapido.inRange(a,t,s))){
        if(!t.path||!t.aim||dist(t.site,t.aim)>3||t.travelled>=t.dist){
          t.aim={x:t.site.x,y:t.site.y};route(s,a,t,t.aim,true);
        }
        if(!t.path(0).stuck){walkStep(s,a,t,true);chargingMove=a.walking}
      }
      if(a.wait>0)return;
      if(!AtaqueRapido.inRange(a,t,s)){
        t.outOfRangeAt??=s.frame;
        if(s.frame-t.outOfRangeAt<115&&dist(a,t.site)<280&&!t.path?.(0)?.stuck)return;
      }else t.outOfRangeAt=null;
    }
    if(Comportamento.waitJoint(s,a,t)){if(typeof ContaHoras!=='undefined')ContaHoras.waiting(s,a);return;}
    if(!chargingMove)a.running=false;
    // Fôlego parado: trabalho pesado cansa; pausa e sono recuperam.
    if(typeof AtaqueRapido!=='undefined')AtaqueRapido.prepare(s,t);
    if(a.stamina==null)a.stamina=100;
    if(t.kind==='pause'||t.kind==='rest')a.stamina=min(100,a.stamina+.45*(typeof Urbano!=='undefined'?Urbano.recovery(s,a):1));
    else if(t.kind==='sleep')a.stamina=min(100,a.stamina+.9*(typeof Urbano!=='undefined'?Urbano.recovery(s,a):1));
    else if(HEAVY.has(t.kind))a.stamina=max(0,a.stamina-.06*(typeof AtaqueRapido!=='undefined'?AtaqueRapido.staminaFactor(t):1));
    else a.stamina=min(100,a.stamina+.04);
    if(!t.started){t.started=true;begin(s,a,t)}
    if(!chargingMove)a.walking=false;
    t.elapsed++;
    if(t.prepaid&&t.kind==='hunt')t.elapsed=max(t.elapsed,t.dur);
    a.progress=min(1,t.elapsed/t.dur);
    if(t.kind==='gather'||t.kind==='mine'){
      let q=0;for(const b of s.agents){const u=b.task;if(u&&u.site===t.site&&u.kind===t.kind&&u.phase==='work')q++}
      t.q=max(t.q||1,q);
    }
    if(t.elapsed<t.dur)return;
    if(pursuing&&!t.shot&&!t.prepaid&&!t.site.dead&&typeof ArmasDistancia!=='undefined'&&ArmasDistancia.launch(s,a,t))return;
    release(s,a,t);a.task=null;
    if(t.main){const antes=a.livro&&typeof ContaHoras!=='undefined'&&ContaHoras.on(s)?{...s.acc.input}:null;const lg0=a.lastGot;a.lastGot=null;const f=finishMain(s,a,t);if(antes&&a.livro){a.livro.insumos={};a.livro.destino=[];for(const k of KEYS){const n=s.acc.input[k]-antes[k]-(a.livro.quebras?.[k]||0);if(n>0)a.livro.insumos[k]=n}}const lg1=a.lastGot;if(lg1==null)a.lastGot=lg0;if(a.livro)a.livro.got=lg1;
      // Contador genérico de desfecho (#209, CONTADORES_CEGOS): fin_<tipo> = conclusões; fin0_<tipo> = conclusões sem ganho (got<=0). Atenção: nem todo 0 é falha
      // (finishMain devolve 'force', então o ganho vem de a.lastGot, gravado no fim dele; ex.: muster longe do ponto de reunião, deveres de posto, tarefas cujo ganho não é um bem). Só contador: nada decide por ele.
      {const T=s.tot??={},k='fin_'+t.kind;T[k]=(T[k]||0)+1;if(!(lg1>0)){const k0='fin0_'+t.kind;T[k0]=(T[k0]||0)+1}}
      if(!a.dead){if(typeof Combate!=='undefined')Combate.after(s,a,t);settle(s,a,t,f)}}
    else {finishAux(s,a,t);s.labAction?.(a,t,null)}
    if(typeof LivroTempo!=='undefined')LivroTempo.fim(s,a);
    if(typeof Reify!=='undefined')Reify.act(s,a,t);
    a.wait=pursuing?1:3+floor(s.rng()*8);
  }
  function advance(s){
    bind(s);
    s.effects=[];s.frame++;s.tick=floor(s.frame/FPM);
    const m=s.acc;
    if(typeof Dentro!=='undefined')Dentro.frame(s);
    if(typeof ArmasDistancia!=='undefined')ArmasDistancia.frame(s);
    if(typeof Combate!=='undefined')Combate.frame(s);
    renew(s,m);
    Life.nightAnimals(s);
    Life.fires(s,m);
    for(const a of s.agents.slice())if(a.pregnant&&s.frame>=a.pregnant.until)Life.birth(s,a);
    Social.update(s);
    const list=s.agents.slice(),n=list.length,start=n?s.frame%n:0;
    for(let i=0;i<n;i++)tick(s,list[(start+i)%n]);
    // Desempenho (mesmo resultado): a lista de feras soltas é montada uma vez por subpasso, na mesma ordem.
    const VEP=typeof Visao!=='undefined'&&Visao.on(s),preds=[];for(const w of s.world.animals)if(!w.dead&&w.wild&&Nature.SPECIES[w.species]?.predator)preds.push(w);
    for(const a of s.agents){
      m.gross+=a.capacity/FPM;
      a.danger=max(0,(a.danger||0)*.999);
      if((s.frame+a.id)%4===0)for(const w of preds)if(abs(w.x-a.x)<120&&dist(w,a)<120&&(!VEP||Visao.nota1(s,a,w))){a.danger=min(1,(a.danger||0)+.04)}
    }
    if(s.frame%FPM===0){
      m.tick=s.tick;
      const produced=quantity(m.produced);
      Life.bodyMinute(s,m);
      for(const M of s.mods)M.minute?.(s,m);
      Life.cultureMinute(s,m);
      for(const c of s.world.cells)if(c.ash)c.ash=c.ash<.02?0:c.ash*.96;
      m.sheltered=s.agents.filter(a=>a.task?.kind==='sleep'&&a.task.site?.kind==='fund').length;
      Technic.minute(s,m);
      Lang.minute(s,m);
      Conduct.minute(s,m);
      Social.minute(s,m);
      if(typeof Polity!=='undefined')Polity.minute(s,m);
      measure(s,m);
      if(typeof Conselhos!=='undefined')Conselhos.observe(s,m);
      s.history.push(m);s.stats=m;s.labMinute?.(m);
      Social.report(s);
      for(const a of s.agents)a.threat*=.65;
      s.idle=produced>EPS?0:(s.idle||0)+1;
      if(s.idle===5||s.idle>5&&s.idle%25===0)s.events.push({tick:s.tick,frame:s.frame,type:'eat',agent:null,text:'Sem produção há '+s.idle+' minutos.'});
      s.acc=stats(s.tick+1);
    }
    if(s.events.length>220)s.events.splice(0,s.events.length-220);
    return s;
  }
  function step(s){for(let i=0;i<FPM;i++)advance(s);return s}
  return {loose:()=>LOOSE,storageKeep,create,advance,step,totals,TECHKINDS,bind,hand,MODS,defaults:()=>JSON.parse(JSON.stringify(DEFAULTS)),GOODS,KEYS,TOOLS,FOOD,BASEGOODS,CAVE_CAP,SILO_CAP,FUND_CAP,FUND_BUILD,SHELTER_UP,believed,sk,toolTier,tierOf,unit,whole,wornOf,wearTool};
})();
