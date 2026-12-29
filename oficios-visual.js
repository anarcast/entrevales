/* AN-8 (#671): gestos e materiais da tarefa real; somente desenho. */
const OficiosVisual = (() => {
  const model=(pose,objeto,efeito=null,periodo=720)=>({pose,objeto,efeito,periodo});
  const G={
    forjar:model('forjar','martelo','faisca',560),
    fole:model('fole','fole','fumaca',850),
    pilao:model('pilao','pilão','farinha',580),
    moinho:model('moinho','saco','farinha',850),
    fiar:model('fiar','fuso',null,800),
    tecer:model('tecer','tear',null,650),
    curtir:model('curtir','couro',null,900),
    moldar:model('moldar','barro',null,850),
    cozinhar:model('cozinhar','colher','vapor',850),
    assar:model('assar','pá','fumaca',950),
    misturar:model('misturar','tigela',null,850),
    escrever:model('escrever','tabuleta e estilete',null,1000),
    ler:model('ler','tabuleta',null,1200),
    tratar:model('tratar','atadura',null,950),
    apiario:model('apiario','caixa e fumaça','fumaca',1000),
    fumigar:model('fumigar','tocha','fumaca',1000),
    serrar:model('serrar','serra','serragem',650),
    talhar:model('talhar','cinzel','poeira',600),
    trabalhar:model('trabalhar','material',null,850)
  };
  const TABELA={
    process:model('receita',null), craft:model('receita',null),
    forge:G.forjar,smelt:G.fole,tendsmithy:G.trabalhar,
    cook:model('receita',null),setpot:G.trabalhar,stove:G.trabalhar,
    archive:G.escrever,writeManual:G.escrever,writeHomeTablet:G.escrever,
    cartTitulo:G.escrever,cartTabuleta:G.escrever,cartBaixa:G.escrever,mapagruta:G.escrever,
    writeMap:G.escrever,writeTally:G.escrever,writeLedger:G.escrever,writeCensus:G.escrever,writePortableManual:G.escrever,
    studyManual:G.ler,cartConsulta:G.ler,cartVerTabuleta:G.ler,readMap:G.ler,studyPortableManual:G.ler,readInfoRecord:G.ler,readInfoAloud:G.ler,writeCouncilToken:G.escrever,writeCouncilSession:G.escrever,transferCouncilToken:G.escrever,
    treat:G.tratar,feedsick:G.tratar,sheltersick:G.tratar,
    apiary:G.apiario
  };
  const OPS={
    fundir:G.fole,calcinar:G.assar,carbonizar:G.assar,cozer:G.assar,assar:G.assar,panificar:G.assar,defumar:G.assar,
    cozinhar:G.cozinhar,destilar:G.cozinhar,fiar:G.fiar,fiarSeda:G.fiar,torcer:G.fiar,
    tecer:G.tecer,trancar:G.tecer,costurar:G.tecer,vestir:G.tecer,forrar:G.tecer,
    curtir:G.curtir,pisarCouro:G.curtir,pisarFibra:G.curtir,tingir:G.curtir,
    moldar:G.moldar,serrar:G.serrar,talhar:G.talhar,lascar:G.talhar,polir:G.talhar,
    temperar:G.misturar,fermentar:G.misturar,salgar:G.misturar,encabar:G.trabalhar
  };
  function active(a){return a.task?.phase==='work'&&!a.walking&&!a.task.give&&!a.dead}
  function recipe(t,s){
    const r=t.recipe||{},p=s?.econ?.GOODS?.[r.out]?.props||{};
    if(r.op==='moer')return t.mill||t.motive?.work?G.moinho:G.pilao;
    return OPS[r.op]||(r.fire?G.assar:p.yarn?G.fiar:p.woven||p.cloth?G.tecer:p.leather?G.curtir:p.P>=.5?G.moldar:p.ground?G.pilao:p.E>0?G.misturar:G.trabalhar);
  }
  function current(a,s){
    if(!active(a))return null;
    const t=a.task;
    if(t.kind==='process')return recipe(t,s);
    if(t.kind==='cook')return t.meth==='cozido'||t.meth==='decantado'?G.cozinhar:t.meth==='assado'||t.meth==='forno'?G.assar:G.misturar;
    if(t.kind==='craft')return s?.econ?.GOODS?.[t.r]?.forge?G.forjar:G.trabalhar;
    if(t.kind==='extract'&&t.r==='i')return s?.econ?.toolTier?.(a,'torch')?G.fumigar:G.trabalhar;
    const p=TABELA[t.kind];return p?.pose==='receita'?null:p||null;
  }
  function pose(a,now,s){
    const p=current(a,s);if(!p)return null;
    return {...p,occupation:true,t:Efeitos.reduz()?.35:((now+(a.id||0)*97)%p.periodo)/p.periodo,dir:a.dir<0?-1:1,dx:0};
  }
  // Objetos em pixel art, com mãos acompanhando o gesto.
  function draw(c,p,x,y,d,t,tom){
    const R=(dx,dy,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x+d*dx-(d<0?w:0)),Math.round(y+dy),w,h)};
    const hand=(side,dx,dy)=>Poses.braco(c,x+d*side,y-13,x+d*dx,y+dy,tom);
    const wave=Math.sin(t*2*Math.PI),stroke=(1-Math.cos(t*2*Math.PI))*.5;
    if(p==='forjar'){const hy=-20+15*stroke;hand(3,9,hy);R(9,hy-4,2,7,'#744b30');R(7,hy-5,7,3,'#9aa2a8');R(8,-4,13,3,'#43434e');R(11,-1,6,2,'#62636d');R(10,-6,6,2,'#fba13b');return}
    if(p==='fole'){const w=8+4*stroke;hand(3,7,-11+4*wave);hand(-3,6,-5);R(5,-12,w,8,'#4e3024');R(6,-11,w-2,6,'#a56a45');R(5+w,-9,4,2,'#77717d');return}
    if(p==='pilao'){const hy=-19+12*stroke;R(6,-6,12,6,'#71583e');R(7,-6,10,2,'#e7d5b1');hand(3,10,hy);hand(-3,11,hy+4);R(10,hy-3,2,11,'#ba9368');return}
    if(p==='moinho'){hand(3,8,-8+3*wave);hand(-3,5,-6);R(7,-8,9,9,'#c3ae82');R(8,-9,7,2,'#eee3bd');R(10,-11,3,3,'#f6edcb');return}
    if(p==='fiar'){hand(-3,5,-16);hand(3,9,-8+4*wave);R(9,-13+4*wave,1,11,'#8d5e38');R(7,-5+4*wave,5,2,'#e6c996');R(5,-17,1,8,'#f6dcb1');return}
    if(p==='tecer'){R(6,-17,1,16,'#8e623d');R(18,-17,1,16,'#8e623d');R(6,-17,13,2,'#be945f');for(let i=8;i<18;i+=2)R(i,-15,1,12,'#efdaad');R(7,-7,11,4,'#a585a5');hand(3,8+9*stroke,-10);hand(-3,7,-5);R(8+9*stroke,-10,4,1,'#795132');return}
    if(p==='curtir'){R(5,-4,14,4,'#8b5138');R(7,-5,10,2,'#bc8a60');hand(-3,6,-5);hand(3,8+7*stroke,-6);R(8+7*stroke,-7,3,2,'#a4a5a1');return}
    if(p==='moldar'){R(7,-7,9,8,'#995b3d');R(8,-9,7,2,'#c58056');R(9,-9,5,1,'#543227');hand(-3,7,-5+2*wave);hand(3,15,-5-2*wave);return}
    if(p==='cozinhar'||p==='misturar'){R(6,-5,13,5,'#4f403e');R(7,-7,11,3,'#a66d47');R(8,-6,9,1,'#7b9a51');hand(-3,7,-6);hand(3,10+3*wave,-11);R(10+3*wave,-11,1,6,'#c0a079');return}
    if(p==='assar'){hand(-3,5,-8);hand(3,9+3*stroke,-7);R(6,-8,12+3*stroke,2,'#875a37');R(16+3*stroke,-10,6,4,'#a4a1a1');return}
    if(p==='escrever'||p==='ler'){hand(-3,5,-10);R(5,-13,10,9,'#ad7854');R(6,-12,8,7,'#d8ad78');for(let i=0;i<3;i++)R(7,-11+i*2,3+i%2,1,'#8f603c');hand(3,p==='escrever'?8+5*stroke:14,-11);if(p==='escrever')R(8+5*stroke,-14,1,6,'#49332c');return}
    if(p==='tratar'){hand(-3,8,-8);hand(3,10+3*wave,-8);R(9,-9,5,3,'#ede2c4');R(12,-8,3,4,'#bdb294');return}
    if(p==='apiario'){R(7,-9,12,10,'#976536');R(6,-10,14,2,'#d1a56e');R(10,-6,6,1,'#eac270');hand(-3,6,-8);hand(3,13,-14+4*wave);R(12,-16+4*wave,5,4,'#775742');return}
    if(p==='fumigar'){hand(-3,6,-7);hand(3,11,-12+3*wave);R(11,-16+3*wave,2,9,'#795132');R(10,-18+3*wave,4,4,'#e97831');R(11,-19+3*wave,2,2,'#ffdf77');return}
    if(p==='serrar'||p==='talhar'){R(6,-4,14,4,p==='serrar'?'#ad8050':'#96939a');hand(-3,6,-5);hand(3,8+7*stroke,-8);R(8+7*stroke,-8,6,2,'#b6b7b2');R(8+7*stroke,-9,2,4,'#825436');return}
    if(p==='trabalhar'){hand(-3,6,-7);hand(3,9+3*wave,-8);R(6,-6,7,4,'#a79073')}
  }
  function heatSites(s){
    const result=new Set();
    for(const a of s.agents){
      if(!active(a))continue;
      const t=a.task,p=current(a,s);
      if(!p)continue;
      if(t.kind==='smelt'||t.kind==='forge'){if(t.site)result.add(t.site);continue}
      if(t.kind!=='process'&&t.kind!=='cook')continue;
      const fire=t.kind==='process'?t.recipe?.fire:!!Cuisine.METH[t.meth]?.fuel;
      if(!fire)continue;
      if(t.site?.kind==='hearth'){result.add(t.site);continue}
      const devices=(s.tech?.devices||[]).filter(d=>!d.dead&&d.home===t.site);
      const type=t.recipe?.op==='fundir'?['altoforno','forja']:t.recipe?.op==='defumar'?['moquem','forno']:t.recipe?.op==='carbonizar'?[]:['forno','forja'];
      const device=type.map(k=>devices.find(d=>d.type===k)).find(Boolean);
      const stationType=t.kind==='cook'&&t.meth==='cozido'?'panela':'fornalha';
      const station=(s.works||[]).find(w=>!w.dead&&w.done&&w.type===stationType&&(Math.hypot(w.x-a.cave.x,w.y-a.cave.y)<70||Math.hypot(w.x-a.x,w.y-a.y)<60));
      // A fornalha só é necessária nas preparações que pedem forno; receitas
      // genéricas não acendem toda instalação próxima de uma fogueira.
      if(t.kind==='cook'&&t.meth!=='forno'&&t.meth!=='cozido')continue;
      if(device)result.add(device);else if(station&&(t.kind==='cook'||t.recipe?.op==='panificar'))result.add(station);
    }
    return result;
  }
  function cenas(){
    return Object.entries(G).map(([key,p],id)=>({id:'oficio-'+key,nome:{forjar:'Forjar',fole:'Fole',pilao:'Pilão',moinho:'Moinho em uso',fiar:'Fiar',tecer:'Tecer',curtir:'Curtir',moldar:'Moldar barro',cozinhar:'Cozinhar',assar:'Forno',misturar:'Preparar alimentos',escrever:'Escrever tabuleta',ler:'Ler tabuleta',tratar:'Tratar doente',apiario:'Montar apiário',fumigar:'Colher mel com tocha',serrar:'Serrar',talhar:'Talhar',trabalhar:'Trabalhar material'}[key],dur:1800,oficio:p,actorId:100+id}));
  }
  function chimney(o,now,offset){
    const id='oficio:'+String(o.uid??o.id??(o.x+','+o.y));
    const period=900,t=(now%period)/period;
    Efeitos.g.oficio(id,o.x-9,o.y+offset,1,now,{efeito:'fumaca',periodo:period,t});
  }
  return {TABELA,pose,draw,heatSites,cenas,chimney};
})();
