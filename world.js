const World=(()=>{
const {round,floor,sin,cos,hypot,min,max,abs,sqrt}=Math;
function random(seed) {
  let h=1779033703;
  for(let ch of String(seed))h=Math.imul(h^ch.charCodeAt(0),3432918353);
  return function(){h=(h+0x6D2B79F5)|0;let z=h;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);return ((z^(z>>>14))>>>0)/4294967296}
}
// Ruído de valor suave, usado para relevo e umidade.
function field(r,w,h,scale){
  const gw=Math.ceil(w/scale)+3,gh=Math.ceil(h/scale)+3,g=[];
  for(let k=0;k<gw*gh;k++)g.push(r());
  const sm=t=>t*t*(3-2*t);
  return (x,y)=>{const u=x/scale,v=y/scale,a=floor(u),b=floor(v),fu=sm(u-a),fv=sm(v-b),at=(p,q)=>g[min(gw-1,max(0,p))+min(gh-1,max(0,q))*gw];
    return (at(a,b)*(1-fu)+at(a+1,b)*fu)*(1-fv)+(at(a,b+1)*(1-fu)+at(a+1,b+1)*fu)*fv};
}
// Biomas: dependem da altitude, da umidade e da temperatura (o sul do vale é mais quente, o norte mais frio).
// várzea e pântano junto à água; serra nas terras altas; taiga no frio; floresta e campo no temperado;
// selva, savana e deserto no calor, conforme a umidade.
const clampN=v=>Math.max(0,Math.min(1,+v||0));
const BIOMES={varzea:'várzea',pantano:'pântano',serra:'serra',taiga:'taiga',floresta:'floresta',campo:'campo',selva:'selva',savana:'savana',deserto:'deserto'};
function make(cfg){
  const K=Math.max(1,Math.min(4,cfg.mapSize??2.4));
  const w=round(1600*K),h=round(1050*K),mid=round(520*K),r=random(cfg.seed+'map'),i=(a,b)=>floor(r()*(b-a+1))+a;
  const trees=[],caves=[],funds=[],decor=[],paths=[],pools=[],water=[],bridges=[];
  // cfg.mundo=2: terra, água e clima vêm do gerador novo (mundo-altura.js, mundo-agua.js, mundo-bioma.js). Sem isso, tudo abaixo é o mapa de sempre.
  const G=+cfg.mundo===2&&typeof Mundo!=='undefined'?Mundo.gera(cfg,w,h):null;
  let phase=r()*6.28,freq=(75+r()*32)*K,width=28+r()*9,offset=i(-25,18)*K;
  const river=y=>round(729*K+offset+85*K*sin((y-mid)/freq)+21*sin((y-mid)/39+phase)+3*sin(y*.143)+1.5*sin(y*.34+phase));
  const size=y=>round(width+3.5*sin(y*.036+phase)+5*sin(y*.012)+sin(y*.2));
  const rbank=G?G.rbank:(x,y)=>abs(x-river(y))-size(y),side=(x,y)=>x>river(y)?1:-1;
  // Lagoas: corpos d'água isolados, com cardumes próprios.
  const lakes=G?G.lakes:[];
  const lakeBank=G?G.lakeBank:(x,y)=>{let b=1e9;for(const l of lakes){const dx=(x-l.x)/l.rx,dy=(y-l.y)/l.ry,d=(Math.sqrt(dx*dx+dy*dy)-1)*min(l.rx,l.ry);if(d<b)b=d}return b};
  // Oceano nas bordas do mundo, com ilhas ao largo (cfg.ocean=false desliga). O litoral varia com o ruído;
  // em volta de cada ilha o mar se alarga, para que ela fique separada do continente por um canal.
  const oceanOn=G?G.temMar:cfg.ocean!==false,sr=random(cfg.seed+'mar'),SK=sqrt(K/2.4),OS=max(.5,min(2.5,cfg.oceanScale??1));
  // cfg.oceanScale (SPEC §14.2, #135): 1 = o mar de sempre (mesmos números; o sorteio não muda); >1 alarga o litoral e afasta/multiplica as ilhas, <1 aproxima.
  const coastN=oceanOn&&!G?field(sr,w,h,330*K/1.6):()=>0;
  const islands=G?G.islands:[];
  if(oceanOn&&!G){
    const want=max(2,round(1.5*K*OS));
    for(let it=0;it<500&&islands.length<want;it++){
      const sd=floor(sr()*4),t=.12+.76*sr(),rx=round((90+80*sr())*SK),ry=round((70+55*sr())*SK),d0=round((240+90*sr())*SK*OS);
      const x=sd===0?d0:sd===1?w-d0:round(t*w),y=sd===2?d0:sd===3?h-d0:round(t*h);
      if(abs(x-river(y))<420*SK)continue;
      if(islands.some(I=>hypot(I.x-x,I.y-y)<I.rx+rx+300))continue;
      islands.push({x,y,rx,ry,id:islands.length,ph:sr()*6.28});
    }
  }
  const isleIn=(x,y)=>{let b=-1e9;for(const I of islands){const dx=(x-I.x)/I.rx,dy=(y-I.y)/I.ry,an=Math.atan2(dy,dx),rr=1+.12*sin(3*an+I.ph)+.07*sin(5*an+2*I.ph),d=(1-sqrt(dx*dx+dy*dy)/rr)*min(I.rx,I.ry);if(d>b)b=d}return b};
  const bump=(x,y)=>{let b=0;for(const I of islands){const d=hypot((x-I.x)/(I.rx+300*SK),(y-I.y)/(I.ry+260*SK));if(d<1)b=max(b,(1-d*d)*(I.rx+260*SK))}return b};
  const seaBank=G?G.seaBank:oceanOn?(x,y)=>max(min(x,w-x,y,h-y)-((70+190*coastN(x,y))*SK*OS+bump(x,y)),isleIn(x,y)):()=>1e9;
  const island=G?G.island:(x,y)=>oceanOn&&isleIn(x,y)>0;
  const islandOf=G?G.islandOf:(x,y)=>{if(!oceanOn)return null;for(const I of islands){const dx=(x-I.x)/I.rx,dy=(y-I.y)/I.ry;if(dx*dx+dy*dy<1.6)return I}return null};
  const fresh=(x,y)=>min(rbank(x,y),lakeBank(x,y));
  // Desempenho (mesmo resultado): o mar só pesa perto da borda. Um piso garantido da distância ao mar
  // (borda − maior recuo possível do litoral − maior alargamento por ilha − folga) basta para dispensar o cálculo caro
  // quando o rio ou a lagoa já estão mais perto: o mínimo não muda.
  const seaFloorCut=oceanOn?260*SK+islands.reduce((v,I)=>max(v,I.rx+260*SK),0)+1:0;
  const bank=G?G.bank:(x,y)=>{const m=min(rbank(x,y),lakeBank(x,y));if(min(x,w-x,y,h-y)-seaFloorCut>=m)return m;return min(m,seaBank(x,y))};
  // Desempenho (mesmo resultado que bank(x,y)<t): responde sem raiz quando a água está claramente longe. A folga de 1 px cobre o arredondamento.
  const near_=(x,y,t)=>{
    if(G||OS>1)return bank(x,y)<t; // o atalho de bank não conta oceanScale>1; aqui vale o mesmo número dele
    if(rbank(x,y)<t)return true;
    for(const l of lakes){
      const m=min(l.rx,l.ry),k=1+t/m;if(abs(x-l.x)>l.rx*k+1||abs(y-l.y)>l.ry*k+1)continue;
      const dx=(x-l.x)/l.rx,dy=(y-l.y)/l.ry;if((Math.sqrt(dx*dx+dy*dy)-1)*m<t)return true;
    }
    return min(x,w-x,y,h-y)-seaFloorCut<t&&seaBank(x,y)<t;
  };
  const er=random(cfg.seed+'relevo'),elevN=field(er,w,h,260*K/1.6),elevM=field(er,w,h,90),moistN=field(er,w,h,300*K/1.6),tempN=field(er,w,h,420*K/1.6);
  const elev=G?G.elev:(x,y)=>.72*elevN(x,y)+.28*elevM(x,y)-.22*max(0,1-max(0,bank(x,y))/420);
  const moist=G?G.moist:(x,y)=>1.25*(moistN(x,y)-.5)+.5+.25*max(0,1-max(0,bank(x,y))/300);
  // Temperatura média: gradiente norte-sul, manchas regionais e esfriamento com a altitude.
  const temp=G?G.temp:(x,y)=>min(1,max(0,.08+.78*(y/h)+.5*(tempN(x,y)-.5)-.45*max(0,elev(x,y)-.5)));
  function biome(x,y){
    if(G)return G.biome(x,y);
    const b=bank(x,y),e=elev(x,y),t=temp(x,y),m=moist(x,y);
    if(e>.62)return 'serra';
    if(fresh(x,y)<125&&e<.6)return m>.72&&t>.45?'pantano':'varzea';
    if(t<.28)return 'taiga';
    if(t>.6){if(m>.58)return 'selva';if(m<.4)return 'deserto';return 'savana'}
    return m>.58?'floresta':'campo';
  }
  function bridge(y){if(G){const p=typeof y==='number'?lugarPonte({x:w/2,y}):y.nx!=null?y:lugarPonte(y)||{x:round(y.x),y:round(y.y),nx:1,ny:0,vao:20};const q={x:round(p.x),y:round(p.y),nx:p.nx,ny:p.ny,vao:p.vao,a:p.x-p.vao*abs(p.nx),b:p.x+p.vao*abs(p.nx)};bridges.push(q);return q}
    let a=10000,b=0;for(let k=y-14;k<=y+14;k++){a=min(a,river(k)-size(k)-6);b=max(b,river(k)+size(k)+6)}let p={x:river(y),y,a,b};bridges.push(p);return p}
  // Nenhuma ponte existe no início: só as que os moradores construírem (Works). O vau continua.
  const main=G?null:{x:river(mid-20),y:mid-20,a:river(mid-20)-size(mid-20)-6,b:river(mid-20)+size(mid-20)+6};
  if(cfg.bridges>0&&!G){bridge(mid-20);for(let y=round(1150*K);y<h-140&&bridges.length<cfg.bridges;y+=round(560+i(-60,60)))bridge(y)}
  const noVao=(p,x,y,m,larg)=>{const dx=x-p.x,dy=y-p.y;return abs(dx*p.nx+dy*p.ny)<=p.vao+m&&abs(dx*p.ny-dy*p.nx)<larg+m}; // passagem em qualquer direção
  function onBridge(x,y,margin=0){if(G)return bridges.some(p=>noVao(p,x,y,margin,13));return bridges.some(p=>abs(y-p.y)<13+margin&&x>=p.a-margin&&x<=p.b+margin)}
  // Vaus: trechos rasos e estreitos do rio, onde se atravessa a pé, devagar e com a água pela cintura.
  const fords=G?G.fords:[];
  if(!G){
    // cfg.fords (#209): número de vaus; 0 tira todos (só se atravessa por ponte construída). Sem a chave, o padrão de antes.
    const fr=random(cfg.seed+'vaus'),want=cfg.fords!=null?max(0,round(cfg.fords)):max(2,round(2.2*K));
    const cands=[];for(let y=90;y<h-90;y+=7)if(seaBank(river(y),y)>140)cands.push([y,size(y)+3*sin(y*.05+phase)]);
    cands.sort((p,q)=>p[1]-q[1]);
    for(const [y] of cands){
      if(fords.length>=want)break;
      if(fords.some(f=>abs(f.y-y)<260)||bridges.some(b=>abs(b.y-y)<200))continue;
      if(fr()<.35)continue;
      fords.push({x:river(y),y,a:river(y)-size(y)-4,b:river(y)+size(y)+4});
    }
  }
  const onFord=(x,y,m=0)=>G?fords.some(f=>noVao(f,x,y,m,15)):fords.some(f=>abs(y-f.y)<15+m&&x>=f.a-m&&x<=f.b+m);
  // Lado do rio (ou dentro de uma lagoa): usado para estimar desvios sem rodar a busca de caminho.
  const crossings=()=>bridges.map(b=>({x:b.x,y:b.y,slow:1})).concat(fords.map(f=>({x:f.x,y:f.y,slow:2.2})));
  function place(t,l,x,y){let o={type:t,id:l.length,x,y,stock:{f:0,w:0,k:0}};l.push(o);return o}
  const dist=(a,b,x,y)=>hypot(a-x,(b-y)*1.18);
  // Núcleos de povoamento: onde as primeiras cavernas se agrupam. Não há fundos no início:
  // qualquer um pode fundar um, em qualquer lugar (Social.buildProject / World.addFund).
  const anchors=[];
  const landed=(x,y)=>{for(let g=0;g<60&&bank(x,y)<70;g++){x+=(w/2-x)*.06;y+=(h/2-y)*.06}return [round(x),round(y)]};
  if(G)for(const p of G.pontosDePartida(max(1,cfg.funds)))anchors.push(p);
  let core=G?anchors[0]:(([x,y])=>{const o={x,y};anchors.push(o);return o})(landed(max(main.b+72,round(855*K))+i(-8,12),mid+25+i(-9,14)));
  const sites=G?[]:[[main.a-87,mid-52],[1110*K,300*K],[470*K,735*K],[1180*K,800*K],[280*K,295*K],[880*K,150*K],[240*K,905*K],[1340*K,500*K],[800*K,910*K],[520*K,150*K],[350*K,490*K]];
  if(!G){
    const er0=random(cfg.seed+'lagoas'),want=max(2,round(3.2*K*K));
    for(let it=0;it<3000&&lakes.length<want;it++){
      const x=90+er0()*(w-180),y=110+er0()*(h-200),rx=38+er0()*55,ry=24+er0()*30;
      // #209 (Gemini): lagoa também não nasce no mar, colada à costa nem sobre ilha.
      if(rbank(x,y)<rx+90||elev(x,y)>.55||seaBank(x,y)<rx+80||island(x,y))continue;
      if(lakes.some(l=>hypot(l.x-x,l.y-y)<l.rx+rx+160))continue;
      if(sites.some(([u,v])=>hypot(u-x,v-y)<rx+110))continue;
      lakes.push({x:round(x),y:round(y),rx:round(rx),ry:round(ry),id:lakes.length});
    }
  }
  // Mapa maior, mais clareiras para fundos comuns.
  const NF=cfg.funds;
  for(let it=0;!G&&sites.length<NF+4&&it<4000;it++){
    const x=i(120,w-120),y=i(130,h-110);
    if(sites.every(([u,v])=>hypot(u-x,v-y)>330))sites.push([x,y]);
  }
  for(let j=1;!G&&j<NF;j++){
    let [x,y]=sites[j-1];x=round(x)+i(-29,29);y=round(y)+i(-32,32);
    x=max(90,min(w-90,x));y=max(110,min(h-90,y));
    for(let g=0;g<40&&fresh(x,y)<66;g++)x+=side(x,y)*10;
    [x,y]=landed(x,y);anchors.push({x,y});
  }
  // Pontos de partida configurados: cfg.spawns=[{x,y,share}] com x e y de 0 a 1 e share a fração da população.
  const spawnAt=[];
  if(Array.isArray(cfg.spawns)){let acc=0;for(const sp of cfg.spawns){const sh=max(0,min(1-acc,+sp.share||0));if(!sh)continue;const [x,y]=G?G.pousa(clampN(sp.x)*w,clampN(sp.y)*h):landed(clampN(sp.x)*w,clampN(sp.y)*h);spawnAt.push({x,y,from:round(acc*cfg.population),to:round((acc+sh)*cfg.population),spec:sp});acc+=sh}}
  function route(a,b,ww){
    let n=max(3,round(hypot(b.x-a.x,b.y-a.y)/4)),phase=r()*6.28,amp=min(n*.65,19);
    for(let j=0;j<=n;j++){
      let t=j/n,dx=b.x-a.x,dy=b.y-a.y,u=amp*sin(t*Math.PI)*cos(t*5+phase)/max(1,hypot(dx,dy));
      paths.push({x:round(a.x+t*dx-u*dy),y:round(a.y+t*dy+u*dx),rx:ww*(.8+.4*r())})
    }
  }
  const entry=(b,s)=>({x:s<0?b.a:b.b,y:b.y});
  // Não há estradas prontas: os caminhos surgem do uso e da construção.
  function near(t,x,y,range){return t.some(p=>abs(p.x-x)<range&&dist(p.x,p.y,x,y)<range)}
  const starts=[];
  const pads=[[100,-60],[-32,-88],[47,93],[-90,83],[-7,-147],[150,34],[-52,166],[220,-42]];
  for(let n=0;n<cfg.population;n++){
    const sp=spawnAt.find(q=>n>=q.from&&n<q.to);
    for(let it=0;it<600;it++){
      let p=anchors[n%anchors.length],x,y;
      if(sp){const a=r()*6.28,d=it<200?i(20,150+it):i(60,420);x=sp.x+round(d*cos(a));y=sp.y+round(.85*d*sin(a))}
      else if(G){p=anchors[n%11===0?0:n%anchors.length];const a=r()*6.28,d=i(60,240+it);x=p.x+round(d*cos(a));y=p.y+round(.85*d*sin(a));if(G.massa(x,y)!==G.massa(p.x,p.y))continue}
      else if(it===0&&n<6){p=anchors[n%min(2,anchors.length)];let [u,v]=pads[floor(n/2)];x=p.x+u+i(-12,12);y=p.y+v+i(-9,9)}
      else if(it<70&&n<min(cfg.population,65)){
        if(n%11===0)p=core;
        let a=r()*6.28,d=i(75,289);x=p.x+round(d*cos(a));y=p.y+round(.85*d*sin(a))
      }else{x=i(55,w-55);y=i(66,h-50)}
      if(x<45||x>w-45||y<60||y>h-38||bank(x,y)<33||near(starts,x,y,88)||near(funds,x,y,55)||near(paths,x,y,20))continue;
      const cv=place('start',starts,x,y);if(sp)cv.spawn=sp.spec;
      break
    }
  }
  // Cavernas livres: espalhadas pelo mapa inteiro, sem dono. Quem as encontra pode ocupá-las, guardar coisas e melhorá-las.
  // Cada pessoa começa apenas com um pouso improvisado no chão (sem sprite), e não com uma caverna própria.
  // Cavernas como recurso (SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE §3.1, CV-1, #552). cfg.cavernasEscassas=1 liga; desligada por padrão até a CV-2 (#370).
  // A quantidade sai do tamanho do mapa (11 no padrão, ±15%), nunca da população, e cfg.cavernas a multiplica. Ficam a 380 px ou mais uma da outra.
  // De três pontos possíveis fica o mais alto: serra e encosta têm mais. cave.prof: 1 = rasa, 3 = profunda (1 a 4, ou cfg.cavernasFundas).
  const escassas=cfg.cavernasEscassas===1;
  if(escassas){
    const r=random(cfg.seed+'cavernas'),i=(a,b)=>floor(a+r()*(b-a+1)); // sorteio próprio: a população não muda nem a conta
    const want=max(1,round(11*K*K/5.76*(cfg.cavernas??1)*(.85+.3*r())));
    for(let it=0,cand=[];caves.length<want&&it<12000;it++){
      const x=i(55,w-55),y=i(66,h-50);
      if(bank(x,y)<33||caves.some(c=>hypot(c.x-x,c.y-y)<380)||near(starts,x,y,70)||near(funds,x,y,55)||near(paths,x,y,20))continue;
      cand.push({x,y,e:G?G.gruta(x,y):elev(x,y)});if(cand.length<(G?8:3))continue;
      const b=cand.reduce((p,q)=>q.e>p.e?q:p);cand=[];Object.assign(place('cave',caves,b.x,b.y),{prof:1,alt:b.e});
    }
    const fundas=cfg.cavernasFundas!=null?max(0,round(cfg.cavernasFundas)):(q=>{const m=cfg.cavernasProfundas??1;return m===1?q:m<=0?0:min(caves.length,max(1,round(q*m)))})(min(4,max(1,round(caves.length*.18+1.6*(r()-.5)))));
    for(const c of [...caves].map(c=>({c,v:c.alt+.25*r()})).sort((p,q)=>q.v-p.v).slice(0,fundas))c.c.prof=3;
    for(const c of caves)delete c.alt;
  }else{
    const want=max(cfg.population+6,round(cfg.population*1.6),round(14*K*K));
    for(let n=0,it=0;n<want&&it<9000;it++){
      let x,y;
      if(n<round(want*.4)&&starts.length){const s0=starts[i(0,starts.length-1)],a=r()*6.28,d=i(120,430);x=s0.x+round(d*cos(a));y=s0.y+round(.85*d*sin(a))}
      else{x=i(55,w-55);y=i(66,h-50)}
      if(x<45||x>w-45||y<60||y>h-38||bank(x,y)<33||near(caves,x,y,120)||near(starts,x,y,70)||near(funds,x,y,55)||near(paths,x,y,20))continue;
      place('cave',caves,x,y);n++;
    }
  }
  for(let p of funds)paths.push({x:p.x,y:p.y,rx:22,clearing:true});
  for(let p of caves)paths.push({x:p.x,y:p.y,rx:11,clearing:true});
  for(let p of bridges)for(let x=p.a;x<=p.b;x+=3)paths.push({x,y:p.y,rx:12});
  const area=K*K;
  for(let n=0;n<round(90*area);n++)pools.push({x:i(0,w),y:i(0,h),d:i(35,120)});
  // Gera o conjunto potencial antes de aplicar a escassez para manter as posições comparáveis.
  // A densidade e o tipo das árvores dependem do bioma.
  const all=[],keep={floresta:1,varzea:.6,campo:.3,serra:.08,selva:1,pantano:.55,taiga:.75,savana:.16,deserto:.035},
    fruitP={floresta:.27,varzea:.62,campo:.5,serra:.14,selva:.5,pantano:.3,taiga:.07,savana:.35,deserto:.5};
  // Vales maiores são mais esparsos: o total de árvores cresce menos que a área (área^0,65),
  // para que a população inicial não fique com fartura proporcional ao tamanho do mapa.
  const dens=Math.pow(area,-.35);
  const terraG=G?max(.15,min(1,G.fracTerra/.75)):1;
  for(let j=0;j<round(16000*area)&&all.length<round(1000*area*dens*terraG);j++){
    let p=pools[j%pools.length],x=i(8,w-8),y=i(24,h-9);
    if(j%4!==0){x=p.x+i(-p.d,p.d);y=p.y+i(-p.d,p.d)}
    if(G&&r()>(G.MATA[G.bioma(x,y)]||[0])[0])continue; // mundo novo: o bioma decide antes das buscas caras
    if(x<10||x>w-10||y<18||y>h-12||bank(x,y)<16||near(funds,x,y,60)||near(caves,x,y,38)||near(paths,x,y,19)||near(all,x,y,33)||onBridge(x,y,12))continue;
    const bio=biome(x,y),mata=G&&G.MATA[G.bioma(x,y)];
    if(!mata&&r()>keep[bio])continue;
    let type=r()<(mata?mata[1]:fruitP[bio])?'fruit':'wood',cap=type==='fruit'?7:8;
    all.push({x,y,type,max:cap,stock:cap===7?i(4,7):8,regrow:0,variant:i(0,100),chance:r(),biome:bio,...(G?{bioma:G.bioma(x,y)}:{})})
  }
  for(let t of all)if(t.chance>=(t.type==='fruit'?cfg.scarcityF:cfg.scarcityW)){t.id=trees.length;trees.push(t)}
  for(let n=0;n<round(1200*area);n++){
    let x=i(2,w-2),y=i(0,h);
    if(bank(x,y)<7||near(caves,x,y,24)||near(funds,x,y,34)||near(paths,x,y,13)||near(trees,x,y,14)||near(decor,x,y,19))continue;
    const bio=biome(x,y),rockChance=(bio==='serra'||bio==='deserto') ? 0.78 : 0.12;
    decor.push({x,y,type:r()<rockChance?'rock':'bush',variant:i(1,38)})
  }
  // ---------- Caminhos: grade de deslocamento, trilhas emergentes e estradas construídas ----------
  const GS=32,gc=Math.ceil(w/GS),gr=Math.ceil(h/GS),N=gc*gr;
  const pass=new Uint8Array(N),road=new Uint8Array(N),traffic=new Float32Array(N),wear=new Float32Array(N);
  // Atravessa-se água só por pontes e vaus. No vau anda-se a menos da metade da velocidade.
  const slow=new Float32Array(N).fill(1);
  // Água navegável: quem tem canoa atravessa rio, lagoa e mar por ela.
  const wet=new Uint8Array(N);
  const raso=G?(x,y)=>G.raso(x,y):()=>false,vau=new Uint8Array(N); // riacho: atravessa-se a pé, devagar
  function setCell(k){
    const p=k%gc,q=floor(k/gc),x=p*GS+GS/2,y=q*GS+GS/2;
    // Célula seca só se o centro e as bordas estiverem fora d'água (senão o caminho raspa a margem).
    const dry=bank(x,y)>4&&min(bank(x-12,y),bank(x+12,y),bank(x,y-12),bank(x,y+12))>-1;
    slow[k]=1;vau[k]=0;wet[k]=bank(x,y)<-3?1:0;
    if(G&&!dry){let molha=false,fundo=false;for(let a=-12;a<=12;a+=12)for(let b=-12;b<=12;b+=12)if((!a||!b)&&bank(x+a,y+b)<=2){if(raso(x+a,y+b))molha=true;else fundo=true}if(!fundo){pass[k]=1;if(molha)slow[k]=.72;return}}
    if(dry||onBridge(x,y,10)){pass[k]=1;return}
    if(onFord(x,y,6)&&rbank(x,y)<lakeBank(x,y)&&!flooded){pass[k]=1;slow[k]=.42;vau[k]=1;return}
    if(G&&onFord(x,y,6))vau[k]=1;
    pass[k]=0;
  }
  let flooded=false;
  for(let k=0;k<N;k++)setCell(k);
  // 0 terreno, 1 trilha (uso), 2 calçada (pedra, polity.js), 3 pavimentada (pedra e argila, vias.js; SPEC §25.4: 2,20/1,75 da calçada).
  const ROADSPEED=[1,1.05,1.3,1.63];
  const cellOf=(x,y)=>min(gr-1,max(0,floor(y/GS)))*gc+min(gc-1,max(0,floor(x/GS)));
  const speedAt=(x,y)=>{const c=cellOf(x,y);return ROADSPEED[road[c]]*slow[c]*(LD&&!road[c]?LD.chao[c]:1)};
  const LD=G&&cfg.ladeira!==0&&typeof Ladeira!=='undefined'?Ladeira.monta(G,GS,gc,gr,road):null; // mundo novo: custo do chão e da ladeira (MV-8)
  const abertas=new Uint8Array(N); // mundo novo: água que virou passagem por um tempo (gelo, maré baixa)
  const dry=G?(x,y)=>bank(x,y)>2||raso(x,y)||onBridge(x,y,2)||onFord(x,y)||abertas[cellOf(x,y)]>0:(x,y)=>bank(x,y)>2||onBridge(x,y,2)||onFord(x,y);
  // Distância de viagem estimada: em linha reta se não há rio no meio; senão, pelo melhor ponto de travessia.
  const CROSS=crossings();
  function reach(a,b,boat=false){
    const d=hypot(a.x-b.x,a.y-b.y);
    if(landOf(a.x,a.y)!==landOf(b.x,b.y))return boat?(boat===2?d*.95+60:d*1.35+60):d*8;
    if(G)return desvio(a,b,d)+(LD&&d>=34?LD.olho(a,b,d):0);
    if(side(a.x,a.y)===side(b.x,b.y))return d;
    let best=1e9;for(const c of CROSS){if(c.closed)continue;const v=hypot(a.x-c.x,a.y-c.y)+hypot(c.x-b.x,c.y-b.y)+(c.slow-1)*70;if(v<best)best=v}
    return min(best,d*6);
  }
  // Mundo novo: em linha reta se nada impede; senão, a distância pela grade a partir do destino, guardada até a passagem mudar.
  const campos=new Map();let passV=0,camposV=-1;
  function livreAte(a,b){const n=max(1,Math.ceil(hypot(a.x-b.x,a.y-b.y)/20));for(let k=1;k<n;k++){const t=k/n;if(!pass[cellOf(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)])return false}return true}
  function campo(c0){
    let F=campos.get(c0);if(F)return F;F=new Uint16Array(N).fill(65535);F[c0]=0;let L=[c0];const fila=[L];
    for(let v=0;v<fila.length;v++){L=fila[v];if(!L)continue;for(const c of L){if(F[c]!==v)continue;const p=c%gc,q=floor(c/gc);for(let dq=-1;dq<=1;dq++)for(let dp=-1;dp<=1;dp++){if(!dp&&!dq)continue;const P=p+dp,Q=q+dq;if(P<0||Q<0||P>=gc||Q>=gr)continue;const k=Q*gc+P;if(!pass[k]||dp&&dq&&(!pass[q*gc+P]||!pass[Q*gc+p]))continue;const g=v+(dp&&dq?7:5);if(g<F[k]){F[k]=g;(fila[g]??=[]).push(k)}}}fila[v]=null}
    if(campos.size>700)campos.delete(campos.keys().next().value);campos.set(c0,F);return F;
  }
  function desvio(a,b,d){
    if(d<34||livreAte(a,b))return d;if(camposV!==passV){campos.clear();camposV=passV}
    const ca=nearestPass(cellOf(a.x,a.y)),cb=nearestPass(cellOf(b.x,b.y)),F=campos.get(ca),v=F?F[cb]:campo(cb)[ca];return v===65535?d*8:max(d,v*GS/5*.96);
  }
  function segDry(p,q){const n=max(1,Math.ceil(hypot(q.x-p.x,q.y-p.y)/6));for(let k=1;k<n;k++){const t=k/n;if(!dry(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t))return false}return true}
  // Ponto seco mais próximo na direção de quem vem: para pescar numa lagoa fica-se na margem.
  function shore(from,to){
    if(dry(to.x,to.y))return to;
    // Procura em anéis crescentes ao redor do alvo; no menor anel com terra seca, fica o ponto mais perto de quem vem.
    for(let r=10;r<=420;r+=r<60?10:24){
      let best=null,bd=1e9;
      for(let k=0;k<20;k++){const a=k/20*6.2832,x=to.x+cos(a)*r,y=to.y+sin(a)*r*.85;
        if(x<4||y<4||x>w-4||y>h-4||!(bank(x,y)>6||onBridge(x,y)||G&&raso(x,y)))continue;
        const d=hypot(x-from.x,y-from.y)+.6*hypot(x-to.x,y-to.y);if(d<bd){bd=d;best={x,y}}}
      if(best)return best;
    }
    return from;
  }
  let version=0;const cache=new Map();
  function nearestPass(c){if(pass[c])return c;const p=c%gc,q=floor(c/gc);for(let rr=1;rr<6;rr++)for(let dq=-rr;dq<=rr;dq++)for(let dp=-rr;dp<=rr;dp++){const P=p+dp,Q=q+dq;if(P<0||Q<0||P>=gc||Q>=gr)continue;const k=Q*gc+P;if(pass[k])return k}return c}
  // A*: minimiza o tempo de viagem; trilhas e estradas encurtam o tempo.
  const gS=new Float32Array(N),from=new Int32Array(N),stamp=new Int32Array(N);let run=0;
  function astar(s0,t0,boat,pesado){
    run++;const heap=[],push=(c,f)=>{heap.push([f,c]);let i=heap.length-1;while(i>0){const j=(i-1)>>1;if(heap[j][0]<=heap[i][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r2=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r2<heap.length&&heap[r2][0]<heap[m][0])m=r2;if(m===i)break;[heap[i],heap[m]]=[heap[m],heap[i]];i=m}}return top};
    const tp=t0%gc,tq=floor(t0/gc),H=c=>hypot(c%gc-tp,floor(c/gc)-tq)/1.3;
    stamp[s0]=run;gS[s0]=0;from[s0]=-1;push(s0,H(s0));let n=0;
    while(heap.length&&n++<N*1.5){
      const [,c]=pop();if(c===t0)break;
      const p=c%gc,q=floor(c/gc),g0=gS[c];
      for(let dq=-1;dq<=1;dq++)for(let dp=-1;dp<=1;dp++){
        if(!dp&&!dq)continue;const P=p+dp,Q=q+dq;if(P<0||Q<0||P>=gc||Q>=gr)continue;
        const k=Q*gc+P,ok=x=>pass[x]||boat&&wet[x];if(!ok(k))continue;
        if(dp&&dq&&(!ok(q*gc+P)||!ok(Q*gc+p)))continue;
        const sp=x=>pass[x]?ROADSPEED[road[x]]*slow[x]*(LD&&!road[x]?LD.chao[x]:1):.8;
        const step=(dp&&dq?1.4142:1)*2/(sp(c)+sp(k))+(LD&&pass[c]&&pass[k]?LD.custo[c*9+(dq+1)*3+dp+1]+(pesado?LD.barranco[c*9+(dq+1)*3+dp+1]:0):0);
        const g=g0+step;
        if(stamp[k]===run&&gS[k]<=g)continue;
        stamp[k]=run;gS[k]=g;from[k]=c;push(k,g+H(k));
      }
    }
    if(stamp[t0]!==run)return null;
    const out=[];for(let c=t0;c!==-1;c=from[c])out.push(c);
    return out.reverse();
  }
  // Onde o caminho começa. De barco, quem já está na água parte dali: antes partia da célula de terra mais próxima, e cada
  // replanejamento no meio da travessia mandava a canoa de volta à margem (vaivém no mesmo lugar). cfg.partidaNaAgua=0 volta ao antigo.
  function startCell(a,boat){
    const c=cellOf(a.x,a.y);if(!boat||cfg.partidaNaAgua===0)return nearestPass(c);
    if(pass[c]||wet[c])return c;
    const p=c%gc,q=floor(c/gc);let best=-1,bd=1e9;
    for(let rr=1;rr<6&&best<0;rr++)for(let dq=-rr;dq<=rr;dq++)for(let dp=-rr;dp<=rr;dp++){const P=p+dp,Q=q+dq;if(P<0||Q<0||P>=gc||Q>=gr)continue;const k=Q*gc+P;if(!pass[k]&&!wet[k])continue;const d=hypot(P*GS+GS/2-a.x,Q*GS+GS/2-a.y);if(d<bd){bd=d;best=k}}
    return best<0?c:best;
  }
  function cells(a,b,boat=false,pesado=false){
    const s0=startCell(a,boat),t0=nearestPass(cellOf(b.x,b.y)),key=(s0*N+t0)*4+(boat?1:0)+(pesado?2:0);
    let c=cache.get(key);
    if(c===undefined){c=astar(s0,t0,boat,pesado);if(cache.size>6000)cache.clear();cache.set(key,c)}
    return c;
  }
  // Massas de terra ligadas a pé (com pontes e vaus): ilhas e margens isoladas ficam em componentes diferentes.
  const comp=new Int32Array(N);let compV=-1;
  function comps(){
    if(compV===version)return comp;compV=version;comp.fill(-1);let id=0;const st=[];
    for(let k0=0;k0<N;k0++){if(!pass[k0]||comp[k0]>=0)continue;comp[k0]=id;st.push(k0);
      while(st.length){const c=st.pop(),p=c%gc,q=floor(c/gc);for(let dq=-1;dq<=1;dq++)for(let dp=-1;dp<=1;dp++){const P=p+dp,Q=q+dq;if(P<0||Q<0||P>=gc||Q>=gr)continue;const k=Q*gc+P;if(G&&dp&&dq&&(!pass[q*gc+P]||!pass[Q*gc+p]))continue;if(pass[k]&&comp[k]<0){comp[k]=id;st.push(k)}}}
      id++}
    return comp;
  }
  const landOf=(x,y)=>comps()[nearestPass(cellOf(x,y))];
  // ---------- Obstáculos: troncos de árvore, pedras e jazidas não se atravessam ----------
  // Índice espacial montado na primeira consulta (as jazidas chegam depois, por Nature.extend).
  const OB=40,obc=Math.ceil(w/OB),obr=Math.ceil(h/OB);let obIndex=null;
  function obstacles(){
    if(obIndex)return obIndex;
    obIndex=new Map();
    const add=(o,r)=>{const k=min(obr-1,max(0,floor(o.y/OB)))*obc+min(obc-1,max(0,floor(o.x/OB)));let l=obIndex.get(k);if(!l){l=[];obIndex.set(k,l)}l.push({o,r})};
    for(const t of trees)add(t,7);
    for(const d of decor)if(d.type==='rock')add(d,5);
    for(const r of api.rocks||[])add(r,9);
    return obIndex;
  }
  // Raio vivo: toco de árvore cortada e jazida removida não atrapalham.
  const solid=e=>e.o.removed?0:e.o.kind==='tree'||e.o.type==='fruit'||e.o.type==='wood'?(e.o.regrow>0?3:e.r):e.r;
  function nearOb(x,y,R,fn){
    const I=obstacles(),c0=max(0,floor((x-R)/OB)),c1=min(obc-1,floor((x+R)/OB)),r0=max(0,floor((y-R)/OB)),r1=min(obr-1,floor((y+R)/OB));
    for(let q=r0;q<=r1;q++)for(let p=c0;p<=c1;p++){const l=I.get(q*obc+p);if(l)for(const e of l)fn(e)}
  }
  // Obstáculo em que o ponto (x,y) esbarra. ignore: o objeto que é o próprio destino (a árvore que se vai colher).
  // Desempenho (#185, mesmo resultado): laço direto na grade, sem closure por chamada, e saída no primeiro obstáculo achado
  // (a versão com nearOb também guardava o primeiro, na mesma ordem de células e de lista).
  function blockAt(x,y,ignore=null,pad=0){
    const I=obstacles(),R=16+pad,c0=max(0,floor((x-R)/OB)),c1=min(obc-1,floor((x+R)/OB)),r0=max(0,floor((y-R)/OB)),r1=min(obr-1,floor((y+R)/OB));
    for(let q=r0;q<=r1;q++)for(let p=c0;p<=c1;p++){
      const l=I.get(q*obc+p);if(!l)continue;
      for(let i=0;i<l.length;i++){
        const e=l[i];if(e.o===ignore)continue;
        const r=solid(e);
        if(r>0&&abs(e.o.x-x)<r+pad&&hypot(e.o.x-x,(e.o.y-y)*1.15)<r+pad)return e;
      }
    }
    return null;
  }
  // Primeiro obstáculo cortado pelo segmento p→q (o mais próximo de p).
  function firstHit(p,q,skip){
    const dx=q.x-p.x,dy=q.y-p.y,L2=dx*dx+dy*dy;if(L2<1)return null;
    const mx=(p.x+q.x)/2,my=(p.y+q.y)/2,R=Math.sqrt(L2)/2+14;
    let best=null,bt=2;
    nearOb(mx,my,R,e=>{
      if(skip(e))return;const r=solid(e);if(r<=0)return;
      const t=min(1,max(0,((e.o.x-p.x)*dx+(e.o.y-p.y)*dy)/L2));
      if(t<=0||t>=1)return;
      const cx=p.x+dx*t-e.o.x,cy=p.y+dy*t-e.o.y;
      if(cx*cx+cy*cy<(r+2.5)*(r+2.5)&&t<bt){bt=t;best=e}
    });
    return best;
  }
  // Contorna um obstáculo por um pequeno arco (dois pontos ao lado dele), do lado em que o caminho já passava.
  function around(p,q,out,skip,depth){
    const e=depth<8?firstHit(p,q,skip):null;
    if(!e){out.push(q);return}
    const o=e.o,r=solid(e),dx=q.x-p.x,dy=q.y-p.y,L=hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux;
    const side=((o.x-p.x)*nx+(o.y-p.y)*ny)>0?-1:1,off=r+6;
    for(const sd of [side,-side]){
      const w1={x:o.x+nx*off*sd-ux*off*.8,y:o.y+ny*off*sd-uy*off*.8},w2={x:o.x+nx*off*sd+ux*off*.8,y:o.y+ny*off*sd+uy*off*.8};
      if(!dry(w1.x,w1.y)||!dry(w2.x,w2.y)||blockAt(w1.x,w1.y,o)||blockAt(w2.x,w2.y,o))continue;
      const sk=x=>x===e||skip(x);
      around(p,w1,out,sk,depth+1);out.push(w2);around(w2,q,out,sk,depth+1);
      return;
    }
    out.push(q);
  }
  // walk(a,b,opts): caminho de a até b.
  //   opts.avoid: contorna troncos e pedras (sem isso, só a grade e a água contam — usado para medir distâncias);
  //   opts.miss: chance de não reparar num obstáculo distante ao planejar (a pessoa tromba nele e replaneja);
  //   opts.wobble, opts.seed: o trajeto serpenteia um pouco, como gente andando, em vez de seguir a reta exata;
  //   opts.ignore: objeto de destino, que não conta como obstáculo; opts.rng: gerador de acaso.
  function walk(a,b0,opts){
    const path=route0(a,b0,!!opts?.boat,!!LD&&!!opts?.pesado);
    if(!opts||path.stuck)return finish(path.p,path.stuck,a);
    let p=path.p;
    // Meandro: pontos intermediários com pequeno desvio lateral contínuo (ondulação suave, não ruído).
    if(opts.wobble>0){
      const q=[p[0]],seed=opts.seed||0;
      for(let j=1;j<p.length;j++){
        const A=p[j-1],B=p[j],L=hypot(B.x-A.x,B.y-A.y),n=floor(L/48);
        const ux=(B.x-A.x)/(L||1),uy=(B.y-A.y)/(L||1);
        for(let k=1;k<=n;k++){
          const f=k/(n+1),amp=opts.wobble*min(11,L*.08)*Math.sin(f*Math.PI);
          const off=amp*(Math.sin(seed*1.7+j*2.3+k*1.31)+.5*Math.sin(seed*.61+k*2.9));
          const x=A.x+(B.x-A.x)*f-uy*off,y=A.y+(B.y-A.y)*f+ux*off;
          if(dry(x,y))q.push({x,y});
        }
        q.push(B);
      }
      // Suaviza as quinas (uma passada de Chaikin), sem molhar os pés.
      if(q.length>2){
        const sm=[q[0]];
        for(let j=1;j<q.length-1;j++){
          const A=q[j-1],B=q[j],C=q[j+1];
          const b1={x:.75*B.x+.25*A.x,y:.75*B.y+.25*A.y},b2={x:.75*B.x+.25*C.x,y:.75*B.y+.25*C.y};
          if(dry(b1.x,b1.y)&&dry(b2.x,b2.y)){sm.push(b1,b2)}else sm.push(B);
        }
        sm.push(q.at(-1));p=sm;
      }else p=q;
    }
    if(opts.avoid){
      const rng=opts.rng||Math.random,start=p[0],end=p.at(-1),seen=new Map();
      // Perto da saída sempre se vê; mais longe, quem é distraído pode não reparar.
      const skip=e=>{
        if(e.o===opts.ignore)return true;
        if(hypot(e.o.x-end.x,e.o.y-end.y)<solid(e)+9||hypot(e.o.x-start.x,e.o.y-start.y)<solid(e)+3)return true;
        if(!(opts.miss>0))return false;
        let v=seen.get(e);if(v==null){v=hypot(e.o.x-start.x,e.o.y-start.y)>70&&rng()<opts.miss;seen.set(e,v)}
        return v;
      };
      const out=[p[0]];
      for(let j=1;j<p.length;j++)around(out.at(-1),p[j],out,skip,0);
      p=out;
    }
    return finish(p,false,a);
  }
  // Caminho por pontos ja escolhidos (desvio de cerca).
  const poly=pts=>finish(pts,false,pts[0]);
  function finish(p,stuck,a){
    if(stuck)return t=>({x:a.x,y:a.y,dir:1,dist:0,stuck:true});
    let lengths=[0];for(let j=1;j<p.length;j++)lengths.push(lengths[j-1]+hypot(p[j].x-p[j-1].x,p[j].y-p[j-1].y));
    const fn=t=>{let d=t*lengths.at(-1),k=1;while(k<p.length-1&&lengths[k]<d)k++;
      let f=(d-lengths[k-1])/(lengths[k]-lengths[k-1]||1),l=p[k-1],rr=p[k];
      return {x:l.x+(rr.x-l.x)*f,y:l.y+(rr.y-l.y)*f,dir:rr.x-l.x<0?-1:1,dist:lengths.at(-1)}
    };
    fn.points=p;
    return fn;
  }
  function route0(a,b0,boat=false,pesado=false){
    let p=[{x:a.x,y:a.y}];
    const b=shore(a,b0);
    const d0=hypot(a.x-b.x,a.y-b.y);
    // Perto e sem água no meio: em linha reta. Caso contrário, pela grade.
    const straight=d0<40&&(G?segDry(a,b):side(a.x,a.y)===side(b.x,b.y))&&dry((a.x+b.x)/2,(a.y+b.y)/2);
    const cs=straight?null:cells(a,b,boat,pesado);
    // Sem caminho por terra, pontes ou vaus: não há como chegar.
    if(!straight&&!cs)return {p,stuck:true};
    if(cs&&cs.length>2){
      // Puxa o fio: liga cada ponto ao mais distante que se alcança em linha reta sem molhar os pés
      // e sem sair do mesmo tipo de caminho (trilha ou estrada).
      const pts=[{x:a.x,y:a.y,r:-1}];
      for(let j=1;j<cs.length-1;j++){const c=cs[j];pts.push({x:(c%gc)*GS+GS/2,y:floor(c/gc)*GS+GS/2,r:road[c]})}
      pts.push({x:b.x,y:b.y,r:-1});
      if(LD){pts[0].v=0;for(let j=1;j<pts.length;j++)pts[j].v=pts[j-1].v+LD.reta(pts[j-1],pts[j],speedAt,pesado)}
      let i=0;if(LD&&segDry(a,b)&&LD.reta(a,b,speedAt,pesado)<=pts.at(-1).v)i=pts.length; // a reta inteira já é o melhor
      while(i<pts.length-1){
        let j=min(pts.length-1,i+8);
        for(;j>i+1;j--){
          let ok=segDry(pts[i],pts[j]);
          for(let k=i+1;ok&&k<j;k++)if(pts[k].r!==pts[i+1].r)ok=false;
          if(ok&&LD&&LD.reta(pts[i],pts[j],speedAt,pesado)>(pts[j].v-pts[i].v)*1.02+1)ok=false; // não corta por cima do morro que a busca contornou
          if(ok)break;
        }
        if(j<pts.length-1)p.push({x:pts[j].x,y:pts[j].y});
        i=j;
      }
    }
    p.push({x:b.x,y:b.y});
    return {p,stuck:false};
  }
  // Passos de quem anda deixam marca; com uso frequente surge uma trilha, sem uso ela some.
  function step(x,y,amt=1){const c=cellOf(x,y);traffic[c]+=amt}
  function roadMinute(threshold=40){
    let changed=0,trails=0,built=0;const mudou=LD?[]:null;
    for(let c=0;c<N;c++){
      traffic[c]*=.93;
      if(road[c]>=2){built++;wear[c]=max(0,wear[c]-.002);continue}
      if(road[c]===0&&traffic[c]>threshold&&pass[c]){road[c]=1;changed++;mudou?.push(c)}
      else if(road[c]===1&&traffic[c]<threshold*.3){road[c]=0;changed++;mudou?.push(c)}
      if(road[c]===1)trails++;
    }
    if(mudou)for(const c of mudou)for(const v of [0,1,-1,gc,-gc,gc+1,gc-1,-gc+1,-gc-1])if(c+v>=0&&c+v<N)LD.celula(c+v);
    if(changed){version++;cache.clear()}
    return {trails,built,changed};
  }
  function build(c,lvl=2){if(road[c]>=lvl||!pass[c])return false;road[c]=lvl;version++;cache.clear();return true}
  // Uma ponte construída pelos moradores: as células sobre a água passam a ser transitáveis.
  function addBridge(p0){
    const p=bridge(typeof p0==='number'||G?p0:round(p0.y));
    for(let q=0;q<gr;q++)for(let c=0;c<gc;c++){const x=c*GS+GS/2,yy=q*GS+GS/2;if(onBridge(x,yy,10)){pass[q*gc+c]=1;slow[q*gc+c]=1}}
    passV++;p.cross={x:p.x,y:p.y,slow:1};CROSS.push(p.cross);version++;cache.clear();return p;
  }
  // Ponte que desaba: as células voltam a ser água.
  function removeBridge(p){
    const j=bridges.indexOf(p);if(j<0)return;bridges.splice(j,1);passV++;
    if(p.cross){const k=CROSS.indexOf(p.cross);if(k>=0)CROSS.splice(k,1)}
    for(let q=0;q<gr;q++)for(let c=0;c<gc;c++){const x=c*GS+GS/2,yy=q*GS+GS/2;if(G?hypot(x-p.x,yy-p.y)<p.vao+40:abs(yy-p.y)<40&&x>=p.a-20&&x<=p.b+20)setCell(q*gc+c)}
    version++;cache.clear();
  }
  // ---------- Perguntas sobre o rio (MV-1, #898) ----------
  // Os outros módulos perguntam isto em vez de ler a fórmula river(y): assim o rio pode ter curva, afluente e qualquer direção (cfg.mundo=2).
  // No mundo novo o rio é uma rede de trechos; as respostas saem do trecho mais próximo.
  const eixos=G?G.rios.flatMap(R=>R.pts.filter((p,k)=>k%2===0&&k>1&&k<R.pts.length-2).map((p,k)=>{const j=2*k+2,a=R.pts[j-2]||p,b=R.pts[j+2]||p,g=hypot(b.x-a.x,b.y-a.y)||1;return {x:p.x,y:p.y,r:p.r,nx:-(b.y-a.y)/g,ny:(b.x-a.x)/g}})):[];
  const distRio=G?(x,y)=>{const t=G.trecho(x,y);return t?t.meio:1e6}:(x,y)=>abs(x-river(y));                              // passos até o meio do rio
  const outraMargem=G?(p,q)=>{const d=hypot(p.x-q.x,p.y-q.y);return d>50&&reach(p,q)>1.5*d+60}:(p,q)=>side(p.x,p.y)!==side(q.x,q.y);            // há rio entre os dois?
  const aoLongo=G?(p,q)=>hypot(p.x-q.x,p.y-q.y):(p,q)=>abs(p.y-q.y);                                  // quanto se anda pela margem de um ponto a outro
  const travessias=()=>bridges.concat(fords);
  const travessiaPerto=p=>bridges.some(b=>aoLongo(b,p)<230)||fords.some(f=>aoLongo(f,p)<180);
  function lugarPonte(p){
    if(G){let b=null,bv=1e9;for(const e of eixos){if(e.r<MundoAgua.RASO||abs(e.x-p.x)>500)continue;const d=hypot(e.x-p.x,e.y-p.y),v=d+6*e.r;if(d>500||v>=bv||bank(e.x+e.nx*(e.r+12),e.y+e.ny*(e.r+12))<5||bank(e.x-e.nx*(e.r+12),e.y-e.ny*(e.r+12))<5)continue;bv=v;b=e}return b&&{x:round(b.x),y:round(b.y),nx:b.nx,ny:b.ny,vao:b.r+8}}
    const y=min(h-80,max(80,p.y));return {x:river(y),y}} // onde quem mora em p faria uma ponte
  // Raios que saem do meio do rio para a margem de quem pergunta: ponto do eixo e direção (nx,ny).
  const beiras=p=>{if(G)return eixos.filter(e=>e.r>=5&&abs(e.x-p.x)<240&&hypot(e.x-p.x,e.y-p.y)<240).map(e=>{const s=(p.x-e.x)*e.nx+(p.y-e.y)*e.ny>=0?1:-1;return {x:e.x,y:e.y,nx:e.nx*s,ny:e.ny*s,d:hypot(e.x-p.x,e.y-p.y)}}).sort((a,b)=>a.d-b.d).slice(0,14);const L=[];for(const dy of [0,30,-30,60,-60,90,-90]){const y=p.y+dy;if(y<50||y>h-40)continue;const x=river(y);L.push({x,y,nx:p.x>=x?1:-1,ny:0})}return L};
  const cabeceira=p=>G?{x:round(p.x-p.nx*(p.vao+8)),y:round(p.y-p.ny*(p.vao+8))}:({x:p.x-(p.b-p.a)/2-8,y:p.y});                   // onde se fica para consertar uma ponte
  // Fundo comum novo, num lugar qualquer escolhido por quem o funda.
  function addFund(x,y){const f=place('fire',funds,round(x),round(y));paths.push({x:f.x,y:f.y,rx:22,clearing:true});return f}
  // Cheia: com muita chuva os vaus ficam fundos demais para atravessar.
  // Abre água como passagem ('gelo', 'mare'), fecha vaus ('fecha') ou devolve ao normal (null) numa lista de células (MV-14 e MV-15).
  function passagem(lista,modo){for(const k of lista){if(modo==='fecha'){if(!onBridge(k%gc*GS+GS/2,floor(k/gc)*GS+GS/2,10))pass[k]=0;continue}abertas[k]=modo?1:0;if(modo){pass[k]=1;slow[k]=modo==='gelo'?.8:.5}else setCell(k)}passV++;version++;cache.clear()}
  function flood(on){
    if(on===flooded)return;flooded=on;
    passV++;for(let k=0;k<N;k++)if(G?vau[k]&&!onBridge(k%gc*GS+GS/2,floor(k/gc)*GS+GS/2,10):slow[k]<1)pass[k]=on?0:1;
    for(const c of CROSS)if(c.slow>1)c.closed=on;
    version++;cache.clear();
  }
  // §15.5 (só leitura): o ambiente de um ponto numa consulta só, para obras, agricultura, transporte e cultura usarem
  // como modificador. Não guarda nada nem consome o gerador; fauna e fertilidade corrente ficam no estado da simulação.
  function cellEnv(x,y){
    const c=cellOf(x,y),b=bank(x,y);
    let mata=0;for(const t of trees)if(!t.removed&&abs(t.x-x)<120&&(t.x-x)**2+(t.y-y)**2<14400)mata++;
    return {relevo:+elev(x,y).toFixed(3),temperatura:+temp(x,y).toFixed(3),umidade:+moist(x,y).toFixed(3),bioma:biome(x,y),
      agua:b<0?'rio':seaBank(x,y)<0?'mar':b<60?'margem':'seco',distRio:Math.round(b),estrada:road[c]||0,passo:+speedAt(x,y).toFixed(2),mata};
  }
  // 'lugares': quanta gente o mapa comporta. Antes se lia o número de cavernas, que deixou de acompanhar a população.
  const api={lugares:escassas?starts.length:caves.length,cellEnv,w,h,K,trees,funds,caves,starts,camps:[],paths,bridges,fords,flood,isFlooded:()=>flooded,water,decor,bank,river:G?null:river,size:G?null:size,onBridge,onFord,walk,poly,pools,seed:cfg.seed,biome,elev,moist,temp,lakes,
    GS,gc,gr,pass,road,traffic,cellOf,speedAt,step,roadMinute,buildRoad:build,ROADSPEED,reach,dry,shore,side,addBridge,slow,distRio,outraMargem,aoLongo,travessias,travessiaPerto,lugarPonte,beiras,cabeceira,
    blockAt,nearObstacles:nearOb,resetObstacles:()=>{obIndex=null},
    seaBank,island,islandOf,islands,fresh,near:near_,wet:(x,y)=>near_(x,y,-3),landOf,removeBridge,addFund,anchors,ocean:oceanOn};
  if(G)Object.assign(api,{novo:G,bioma:G.bioma,relevo:G.relevo,alt:G.alt,deg:G.deg,solo:G.solo,pedregoso:G.pedregoso,bankFundo:G.bankFundo,lagoDe:G.lagoDe,raso,rios:G.rios,plano:G.plano,aviso:G.aviso(anchors),vau,ladeira:LD,refaz:()=>{version++;cache.clear()},passagem});
  return api;
}
// Cores de chão de cada bioma: base e manchas.
const GROUND={
  campo:['#b3cd67',['#bcd26a','#c5d771','#a9c862','#b6cf66','#cbd877']],
  floresta:['#7db151',['#74aa4d','#86ba55','#6aa149','#7bb052','#5f9846']],
  serra:['#b2a983',['#a69d79','#c0b78f','#9b9274','#b1a780','#cfc59c']],
  varzea:['#86c27a',['#7cbb77','#92ca84','#74b571','#8ac47f','#9fd08a']],
  pantano:['#6e9a6e',['#628f66','#7aa676','#5a8a64','#86a879','#6f9070']],
  taiga:['#9db69a',['#93ad92','#a9c2a3','#87a389','#b5c9ae','#8fa88f']],
  selva:['#4f8f3e',['#468637','#5a9a45','#3f7d34','#62a24a','#4c8a3c']],
  savana:['#cfc46c',['#c6ba63','#d8cd78','#bfb35d','#ddd283','#c9bd66']],
  deserto:['#e4cf8f',['#dcc583','#ecd99d','#d6bd78','#f1e1aa','#e0c987']]
};

function paint(o){
  if(o.novo&&typeof MundoPinta!=='undefined')return MundoPinta.paint(o);
  const {w,h,bank,river,size,onBridge}=o,c=document.createElement('canvas');
  c.width=w;c.height=h;
  const ctx=c.getContext('2d',{alpha:false}),r=random(o.seed+'tiles'),i=(a,b)=>floor(r()*(b-a+1))+a;
  const rect=(x,y,a,b,k)=>{ctx.fillStyle=k;ctx.fillRect(round(x),round(y),round(a),round(b))};
  const dot=(x,y,k)=>rect(x,y,1,1,k);
  function oval(x,y,rx,ry,k){
    for(let dy=-floor(ry);dy<=floor(ry);dy++){
      let dx=round(rx*sqrt(max(0,1-dy*dy/(ry*ry))));
      rect(x-dx,y+dy,dx*2+1,1,k);
    }
  }
  // Chão de cada bioma, depois um mosaico de manchas que suaviza as fronteiras.
  const area=(w*h)/(1600*1050),bio=o.biome||(()=>'campo');
  rect(0,0,w,h,'#99c85d');
  for(let y=0;y<h;y+=12)for(let x=0;x<w;x+=12)rect(x,y,12,12,GROUND[bio(x+6,y+6)][0]);
  for(let n=0;n<round(2600*area);n++){
    let x=i(0,w),y=i(0,h),d=i(5,32),a=GROUND[bio(x,y)][1][i(0,4)];
    for(let j=0;j<i(4,9);j++)oval(x+i(-d,d),y+i(-d,d),i(5,d+2),i(3,d*.64),a)
  }
  for(let n=0;n<round(27000*area);n++){
    let x=i(0,w),y=i(0,h),a=['#dff98252','#5aa45442','#cdec7d59','#549a503a'][i(0,3)];
    rect(x,y,i(2,6),1,a);if(n%3===0)rect(x-2,y-1,i(1,3),1,a)
  }
  // Pedregulhos e capim seco nas terras altas e nos campos.
  for(let n=0;n<round(5000*area);n++){
    let x=i(0,w),y=i(0,h),b=bio(x,y);
    if(b==='serra'){rect(x,y,i(2,4),i(1,2),['#8c8470','#d4cba6','#7a725f'][i(0,2)])}
    else if(b==='campo'&&n%2===0){rect(x,y,1,i(2,4),'#d9c66e');dot(x+1,y-1,'#e8d98a')}
    else if(b==='varzea'&&n%3===0){rect(x,y,i(2,4),1,'#5fae8c88')}
    else if(b==='deserto'){if(n%2)rect(x,y,i(3,8),1,['#f6e7b6','#cfb26c','#e9d49a'][i(0,2)]);else if(n%7===0){rect(x,y-6,2,7,'#5d8a3e');rect(x-2,y-4,2,2,'#5d8a3e');rect(x+2,y-5,2,3,'#6d9a48')}}
    else if(b==='savana'&&n%2===0){rect(x,y,1,i(3,5),'#e0cf73');dot(x+1,y-2,'#bfa95a')}
    else if(b==='selva'){rect(x,y,i(2,5),i(1,3),['#2f6a2b','#3d7a33','#6aa84d'][i(0,2)]);if(n%5===0)dot(x,y,'#f06b9a')}
    else if(b==='pantano'&&n%2===0){rect(x,y,i(3,7),1,'#3f8a8c99');if(n%6===0){rect(x,y-5,1,5,'#4e7a3e');dot(x,y-6,'#7a5232')}}
    else if(b==='taiga'&&n%3===0){rect(x,y,i(2,4),1,'#e9f1ee')}
  }
  for(let n=0;n<round(14400*area);n++){
    let x=i(0,w),y=i(0,h);
    const bb=bio(x,y);
    if(bb==='serra'&&n%3||bb==='deserto'||bb==='savana'&&n%2||bb==='taiga'&&n%2)continue;
    if(n%5===0){
      let t=['#fff7c1','#ffda5e','#fffcef','#ffc586','#d4b3ff'][i(0,4)];
      for(let j=i(1,4);j>0;j--){
        let a=x+i(-6,6),b=y+i(-4,4);
        rect(a,b,1,3,'#598e44');dot(a+1,b+1,'#669f42');rect(a-1,b,3,1,t);dot(a,b-1,t);dot(a,b,'#ea9136')
      }
    }else{
      let k=['#699f42','#69aa47','#80b34d','#89b246'][n%4];
      rect(x,y,2,2,k);dot(x-1,y-1,k);dot(x+2,y,k);rect(x+3,y-2,1,2,k);dot(x,y-2,'#dbed75');dot(x+2,y-1,'#cce573')
    }
  }
  // Mar: praia de areia, água rasa e funda, espuma na arrebentação.
  if(o.ocean){
    const sb=o.seaBank;
    for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
      const b=sb(x+2,y+2);if(b>16)continue;
      rect(x,y,4,4,b>4?'#ecd9a0':b>0?'#f3e4b4':b>-10?'#8fe3d6':b>-40?'#55c6cf':b>-110?'#36a8c6':'#2788b4');
    }
    for(let n=0;n<round(9000*area);n++){const x=i(0,w),y=i(0,h),b=sb(x,y);
      if(b<-2&&b>-9)rect(x,y,i(2,6),1,'#e8fffa');else if(b<-30&&n%3===0)rect(x,y,i(2,5),1,r()<.5?'#4cc0d8':'#1f7aa8');else if(b>0&&b<14&&n%2)dot(x,y,r()<.5?'#d8c084':'#fff4cf')}
    for(let n=0;n<round(500*area);n++){const x=i(0,w),y=i(0,h);if(sb(x,y)<-20)o.water.push({x,y,t:r()*6.28})}
  }
  for(let pass=0;pass<3;pass++){
    for(let p of o.paths){
      let {x,y,rx}=p,d=rx-[0,1,3][pass]+i(-1,1);
      oval(x,y,d,d*.72,['#97b651','#cbbc62','#e5bd72'][pass]);
      if(pass==2){
        for(let n=0;n<6;n++)rect(x+i(-d,d),y+i(-d*.7,d*.7),i(1,4),i(1,2),['#cc985f','#dca967','#f8d88c','#ecca7d'][n%4]);
      }
    }
  }
  for(let y=0;y<h;y++){
    let x=river(y),d=size(y);
    if(o.ocean&&o.seaBank(x,y)<-6)continue;
    for(let s of [-1,1]){
      let xx=x+d*s;
      rect(xx-2,y,5,1,'#79b44d');
      if(r()<.3)rect(xx-3,y,7,1,'#acd656');
    }
    // Faixas de rocha e espuma recortam as margens.
    for(let [j,k] of [[0,'#508754'],[2,'#82573f'],[3,'#b5794c'],[6,'#8e5d47'],[7,'#b2815a'],[8,'#73594b'],[9,'#78ddd0'],[10,'#48c6c3'],[12,'#38b7c3'],[15,'#2ea6be']]){
      let l=x-d+j,g=x+d-j;
      if(j>=2&&j<=8){l+=i(-1,1);g+=i(-1,1)}
      if(j>=9){l+=round(1.5*cos(.3*y));g+=round(1.5*sin(.38*y))}
      rect(l,y,g-l+1,1,k)
    }
    for(let s of [-1,1]){
      let a=x+s*(d-10);
      if(r()<.42)rect(a-1,y,i(2,5),1,'#aaf1de');
      if(r()<.5)rect(x+s*(d-4),y,i(1,3),1,r()<.4?'#e2ac68':'#784f42');
    }
    if(y%3===0)rect(x+i(-d+15,d-19),y,i(2,9),1,r()<.6?'#2197b6':'#51c3cf')
    if(y%6===0&&!onBridge(x,y,6))o.water.push({x:x+i(11-d,d-15),y,t:r()*6.28});
  }
  for(let y=5;y<h;y+=i(6,24)){
    let s=r()<.5?1:-1,x=river(y)+s*(size(y)+4);if(onBridge(x,y,6))continue;
    if(r()<.37)Art.draw(ctx,'rock',x,y,i(0,9));
    else for(let j=0;j<7;j++){let a=x+i(-4,4),b=y-i(0,3),d=i(5,10);rect(a,b-d,1,d,'#447e45');rect(a-1,b-d,1,d-1,'#8cb643');if(j%2)rect(a,b-d-2,1,4,'#ad6234')}
  }
  // Lagoas.
  for(const l of o.lakes||[]){
    oval(l.x,l.y+2,l.rx+6,l.ry+5,'#79b44d');oval(l.x,l.y,l.rx+3,l.ry+3,'#8e5d47');oval(l.x,l.y,l.rx+1,l.ry+1,'#b5794c');
    oval(l.x,l.y,l.rx,l.ry,'#78ddd0');oval(l.x,l.y,l.rx-3,l.ry-3,'#48c6c3');oval(l.x,l.y,l.rx-8,l.ry-7,'#38b7c3');oval(l.x+3,l.y+2,l.rx*.6,l.ry*.55,'#2ea6be');
    for(let n=0;n<l.rx/2;n++){const a=r()*6.28;rect(l.x+cos(a)*(l.rx-6)*r(),l.y+sin(a)*(l.ry-5)*r(),i(2,6),1,r()<.5?'#aaf1de':'#2197b6')}
    for(let n=0;n<l.rx/3;n++){const a=r()*6.28,x=l.x+cos(a)*(l.rx+3),y=l.y+sin(a)*(l.ry+2);rect(x,y-i(5,9),1,i(5,9),'#447e45');rect(x+1,y-i(4,8),1,i(4,8),'#8cb643')}
    for(let y=l.y-l.ry;y<l.y+l.ry;y+=6)if(r()<.5)o.water.push({x:l.x+i(-l.rx*.5,l.rx*.5),y,t:r()*6.28});
  }
  // Vaus: água rasa com cascalho e pedras de pisar, de borda irregular (sem as linhas retas que pareciam ponte, #209).
  for(const f of o.fords||[]){
    for(let x=f.a;x<=f.b;x+=2){
      const hh=10+round(3*sin(x*.31)+2*sin(x*.07)),yy=f.y+round(2*sin(x*.2));
      rect(x,yy-hh/2,2,hh,'#8fcfb8');if(r()<.45)rect(x,yy-hh/2+i(0,hh-2),2,2,['#b9ab86','#9f9273','#cbbf9b'][i(0,2)]);
      if(r()<.25)dot(x,yy-hh/2-1,'#e4fbf2');if(r()<.25)dot(x,yy+hh/2,'#e4fbf2');
    }
    for(let x=f.a+3;x<f.b-3;x+=i(7,10)){const yy=f.y+i(-2,2);rect(x,yy-2,i(4,6),4,'#7c7466');rect(x+1,yy-2,i(2,4),2,'#b3aa98')}
  }
  for(let b of o.bridges){
    let {a,x,y}=b,len=b.b-a;
    rect(a+2,y-6,len,24,'#182b4c55');
    rect(a-2,y-11,len+4,25,'#513843');rect(a,y+11,len,2,'#91523d');
    for(let u=a;u<b.b;u+=6){
      let v=y-10+i(-1,0),mw=min(5,b.b-u);
      rect(u,v,mw,22,'#a65f3f');rect(u,v,mw,19,['#c48750','#db9959','#e2a560'][i(0,2)]);
      rect(u,v,1,20,'#fac575');rect(u+2,v+i(0,7),1,i(3,9),'#b47948');
      dot(u+2,v+3,'#694245');dot(u+2,v+17,'#694245');
    }
    for(let yy of [y-11,y+11]){
      rect(a,yy-5,len,4,'#4d3440');rect(a,yy-5,len,2,'#965a3d');rect(a,yy-5,len,1,'#ebb369');
      for(let j=0;j<=4;j++){
        let u=round(a+(len-2)*j/4)-1;
        rect(u-1,yy-9,6,12,'#513643');rect(u,yy-7,4,9,'#a8613c');rect(u,yy-8,1,9,'#d88c4d');
        rect(u,yy-9,4,3,'#ffc47a');rect(u+1,yy-8,2,1,'#b97645')
      }
    }
  }
  for(let p of o.trees){
    // Sombra projetada, mais fria que a grama.
    oval(p.x+7,p.y-1,19,6,'#164f441a')
  }
  return c
}
return {make,random,paint}
})();
