/* Técnica: uma gramática de transformações, não uma lista de invenções.
   Todo bem é um vetor de propriedades físicas:
     E energia alimentar · H umidade · D dureza · S gume · F fibra · P plasticidade
     Q poder de queima · M metal · B brilho · Z sal · C capacidade de conter
   As operações (secar, assar, cozer, carbonizar, fundir, lascar, moldar, trançar, encabar, salgar,
   fermentar, moer, enfeitar, polir, revestir, defumar) são funções sobre essas propriedades.
   Elas valem para qualquer bem que satisfaça suas condições, inclusive bens já transformados,
   de modo que as combinações se encadeiam sem que nenhuma cadeia esteja escrita de antemão.
   Os usos (comida, ferramenta, recipiente, rede, enfeite, combustível, bebida) são lidos das
   propriedades do resultado. Instalações (armadilha, covo, forno, celeiro, canal) usam esses bens
   para produzir, guardar ou transformar sem trabalho contínuo: só exigem manutenção.
   A descoberta é um acaso: quem experimenta combina o que tem à mão e só às vezes acerta.
   O conhecimento passa por observação, aprendizado das crianças e acordos de ensino, e se perde
   quando morre a última pessoa que o tinha.
   Entropia: tudo decai. Comida apodrece, ferramentas se gastam, instalações desmoronam, o solo se
   esgota, cardumes e caça colapsam se explorados. Produzir ordem custa energia e estoque ecológico. */
const Technic = (() => {
  'use strict';
  const {min,max,exp,log1p,sqrt,abs,floor}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const EPS=1e-8,FPM=120;
  const SLOTS=Array.from({length:42},(_,i)=>'x'+i);
  // Propriedades dos bens de base. gn: gênero e número para formar nomes.
  const BASE={
    f:{E:1,H:.8,B:.05,gn:'fp',stem:'frutas'}, g:{E:1,H:.15,gn:'mp',stem:'grãos'}, m:{E:1.7,H:.7,gn:'fs',stem:'carne'},
    p:{E:1.4,H:.8,gn:'ms',stem:'peixe'}, w:{D:.5,F:.3,Q:1,H:.3,gn:'fs',stem:'madeira'}, s:{D:1,S:.5,gn:'fs',stem:'pedra'},
    c:{D:.6,B:.8,S:.1,gn:'fp',stem:'conchas'}, v:{F:.4,H:.5,Q:.3,B:.15,gn:'fp',stem:'folhas'},
    a:{P:1,H:.6,D:.1,gn:'fs',stem:'argila'}, j:{F:1,H:.3,Q:.3,gn:'ms',stem:'junco'}, o:{M:1,D:.8,mt:'cu',melt:1.9,gn:'ms',stem:'minério de cobre'},
    // Minérios (melt: calor necessário para fundir), carvões e metais.
    fe:{M:1,D:.9,mt:'fe',melt:2.55,gn:'ms',stem:'minério de ferro'}, ag:{M:.7,D:.6,B:.3,mt:'ag',melt:1.6,gn:'ms',stem:'minério de prata'},
    au:{M:.8,D:.4,B:.8,mt:'au',melt:1.7,gn:'fp',stem:'pepitas de ouro'}, cm:{Q:2.4,D:.4,gn:'ms',stem:'carvão mineral'},
    cv:{Q:2.2,D:.1,H:.02,coal:1,gn:'ms',stem:'carvão vegetal'},
    bc:{M:.8,D:1.1,S:.55,B:.55,metal:1,mt:'cu',gn:'ms',stem:'cobre'}, bf:{M:1,D:1.5,S:.85,B:.2,metal:1,mt:'fe',gn:'ms',stem:'ferro'},
    bp:{M:.7,D:.7,S:.3,B:1.1,metal:1,mt:'ag',gn:'fs',stem:'prata'}, bo:{M:.8,D:.6,S:.2,B:1.5,metal:1,mt:'au',gn:'ms',stem:'ouro'},
    // Fibras, peles e tinturas.
    al:{F:.95,H:.1,warm:.35,gn:'ms',stem:'algodão'}, la:{F:.85,H:.15,warm:.7,gn:'fs',stem:'lã'}, pe:{F:.5,D:.3,H:.6,hide:1,warm:.5,gn:'fs',stem:'pele crua'},
    cc:{F:.7,D:.55,H:.1,leather:1,warm:.55,wet:.6,gn:'ms',stem:'couro curtido'},
    tu:{dye:'vermelho',B:.5,H:.4,gn:'ms',stem:'urucum'}, ta:{dye:'azul',B:.5,H:.4,gn:'ms',stem:'anil'}, tj:{dye:'amarelo',B:.5,H:.4,gn:'fs',stem:'açafroa'},
    co:{E:1.2,H:.5,D:.3,gn:'mp',stem:'cocos'},sm:{Z:1.3,D:.2,gn:'ms',stem:'sal marinho'},fl:{B:.5,H:.5,dye:'rosa',gn:'fp',stem:'flores'},rs:{B:.1,Z:.3,D:.2,resin:1,gn:'fs',stem:'resina'},ce:{B:.2,Z:.7,D:.15,wax:1,gn:'fs',stem:'cera'},pp:{B:.15,Z:.5,gn:'fs',stem:'própolis'},pu:{dye:'púrpura',B:.6,H:.3,gn:'fs',stem:'púrpura'},es:{F:.55,B:.25,H:.3,Z:.15,gn:'fp',stem:'especiarias'},
    l:{Z:1,D:.2,gn:'ms',stem:'sal'},
    r:{E:.9,H:.6,gn:'fp',stem:'raízes'}, u:{E:.6,H:.9,gn:'mp',stem:'cogumelos'}, n:{E:1.5,H:.1,D:.4,gn:'fp',stem:'castanhas'},
    q:{F:.35,B:.2,H:.3,Z:.1,gn:'mp',stem:'temperos'}, z:{F:.4,H:.5,B:.1,gn:'fp',stem:'ervas'}, y:{E:1.1,H:.12,gn:'ms',stem:'feijão'},
    t:{E:1.1,H:.35,B:.1,gn:'fp',stem:'tâmaras'}, i:{E:1.3,H:.2,B:.4,gn:'ms',stem:'mel'}, e:{E:1.2,H:.75,gn:'mp',stem:'ovos'},
    h:{E:.9,H:.9,gn:'ms',stem:'leite'}, ad:{F:.3,H:.5,gn:'ms',stem:'adubo'},
    gu:{F:.3,H:.45,nutrient:1.3,gn:'ms',stem:'guano'},sl:{Z:1.05,D:.2,caveToxin:.32,gn:'ms',stem:'salitre'},
    ex:{D:.2,Q:.8,repel:1.2,fume:1,gn:'ms',stem:'enxofre'},cq:{D:1.35,S:.7,B:1.1,gn:'ms',stem:'cristal'},
    ct:{D:.75,S:.3,P:.2,carbonate:1,gn:'fs',stem:'calcita'},cg:{E:.8,H:.9,caveToxin:.55,gn:'ms',stem:'cogumelo de caverna'}
  };
  const ADJ=(stem,gn)=>({ms:stem+'o',fs:stem+'a',mp:stem+'os',fp:stem+'as'})[gn]||stem+'o';
  const nm=(x)=>x.name;
  // Operações. need: condição sobre as propriedades dos insumos. fire: exige fogo (lar ou fundo).
  // heat: poder de queima mínimo do combustível. keep: insumos que são instrumento (só se desgastam).
  // amt: quantidade de cada insumo por lote. y: rendimento por lote.
  const OPS={
    secar:{n:1,t:.35,y:.7,amt:[1],need:x=>x.H>=.35&&(x.E>0||x.F>0||x.P>0)&&!x.dried&&!x.brew,
      f:([x])=>({...x,H:x.H*.3,dried:1}),name:([x])=>x.name+' '+ADJ('sec',x.gn),gn:([x])=>x.gn},
    defumar:{n:1,t:.45,y:.8,amt:[1],fire:true,heat:.5,need:x=>x.E>0&&x.H>=.3&&!x.smoked&&!x.brew,
      f:([x])=>({...x,H:x.H*.35,Z:max(x.Z||0,.4),smoked:1}),name:([x])=>x.name+' '+ADJ('defumad',x.gn),gn:([x])=>x.gn},
    assar:{n:1,t:.3,y:.95,amt:[1],fire:true,heat:.5,need:x=>x.E>0&&!x.cooked&&!x.brew&&!x.ground,
      f:([x])=>({...x,E:x.E*1.22,H:x.H*.6,cooked:1}),name:([x])=>x.name+' '+ADJ('assad',x.gn),gn:([x])=>x.gn},
    enriquecerSolo:{n:1,t:.45,y:.8,amt:[1],caveProcess:true,need:x=>(x.nutrient||0)>.4&&!x.fertilizer,
      f:([x])=>({F:.3,H:.15,fertilizer:x.nutrient*1.5}),name:([x])=>'composto de '+x.stem,gn:()=>'ms'},
    prepararRepelente:{n:1,t:.4,y:.65,amt:[1],caveProcess:true,need:x=>(x.repel||0)>.4&&!x.repellent,
      f:([x])=>({D:.15,repellent:x.repel*1.4}),name:([x])=>'preparado de '+x.stem,gn:()=>'ms'},
    calcinar:{n:1,t:.65,y:.7,amt:[1],caveProcess:true,fire:true,heat:1.1,need:x=>(x.carbonate||0)>=.5&&!x.binder,
      f:([x])=>({D:1.02,S:.85,P:.75,H:.1,binder:1}),name:([x])=>'argamassa de '+x.stem,gn:()=>'fs'},
    cozer:{n:1,t:.5,y:1,amt:[1],fire:true,heat:.8,need:x=>x.P>=.5,
      f:([x])=>({...x,P:0,D:max(x.D||0,.82),H:.04,fired:1}),name:([x])=>x.name+' '+ADJ('cozid',x.gn),gn:([x])=>x.gn},
    carbonizar:{n:1,t:.5,y:.45,amt:[1.2],fire:true,heat:0,need:x=>x.Q>=.8&&x.D>=.3&&!x.coal&&!x.haft&&!x.garment&&!x.pack,
      f:([x])=>({Q:x.Q*2.2,D:.1,H:.02,coal:1}),name:([x])=>x.stem==='madeira'?'carvão vegetal':x.stem==='carvão mineral'?'coque':'carvão de '+x.stem,gn:()=>'ms'},
    // Fundir: o minério precisa de um combustível quente o bastante (Q do carvão + o bônus da forja ou do alto-forno ≥ melt).
    fundir:{n:2,t:.7,y:.6,amt:[1,1],fire:true,heat:1.8,need:(x,y)=>x.M>=.5&&!x.metal&&(y.Q||0)>=1.4&&!y.M&&!y.haft,
      f:([x])=>({...METALS[x.mt||'cu'],metal:1,mt:x.mt||'cu'}),name:([x])=>METALS[x.mt||'cu'].stem,gn:([x])=>METALS[x.mt||'cu'].gn},
    // Roupas: fiar a fibra, tecer o fio, curtir a pele, tingir e costurar a peça.
    fiar:{n:1,t:.4,y:.85,amt:[1],need:x=>(x.F||0)>=.75&&!x.yarn&&!x.woven&&!x.C&&!x.cloth&&!x.haft&&!x.line&&!x.pack&&!x.garment&&!x.leather&&!x.hide&&!(x.E>0),
      f:([x])=>({F:1,H:.1,yarn:1,warm:x.warm||.25,B:x.B||0,color:x.color,dyed:x.dyed}),name:([x])=>'fio de '+x.stem,gn:()=>'ms'},
    tecer:{n:1,t:.6,y:.7,amt:[1.4],need:x=>x.yarn&&!x.cloth,
      f:([x])=>({F:1,D:.3,H:.1,cloth:1,warm:(x.warm||.25)+.15,B:x.B||0,color:x.color,dyed:x.dyed}),name:([x])=>'tecido de '+x.stem.replace(/^fio de /,''),gn:()=>'ms'},
    // Calafetar (SPEC S9, #320): peça de madeira, trançado ou recipiente + resina = peça impermeável (waterproof), mais durável. Exige resina (resina.js).
    calafetar:{n:2,t:.4,y:1,amt:[1,.2],need:(x,y)=>(x.woven||x.Q>=.8||x.C>=.6)&&!x.waterproof&&!(x.E>0)&&!x.brew&&y.resin>0&&!(y.E>0),
      f:([x])=>({...x,waterproof:1,D:(x.D||0)+.15,H:(x.H||0)*.5}),name:([x])=>x.name+' calafetad'+(x.gn?.[0]==='f'?'a':'o'),gn:([x])=>x.gn},
    // Selar (SPEC S9, #320): vaso de argila + cera = recipiente hermético (sealed), de boa conservação (Z .8): o que se guarda nele não mofa. Exige ter cera (S1, #312).
    selar:{n:2,t:.4,y:1,amt:[1,.25],need:(x,y)=>x.C>=1&&!x.sealed&&!x.brew&&y.wax>0&&!(y.E>0),
      f:([x])=>({...x,sealed:1,Z:Math.max(x.Z||0,.8),D:(x.D||0)+.1}),name:([x])=>x.name+' selad'+(x.gn?.[0]==='f'?'a':'o'),gn:([x])=>x.gn},
    curtir:{n:2,t:.6,y:.8,amt:[1,.3],need:(x,y)=>x.hide&&!x.leather&&(((y.Z||0)>=.5&&!(y.E>0))||((y.Q||0)>=.8&&(y.D||0)>=.3&&!y.haft&&!y.C&&!y.coal&&!(y.E>0))),
      f:()=>({F:.7,D:.55,H:.1,leather:1,warm:.55,wet:.6}),name:()=>'couro curtido',gn:()=>'ms'},
    pisarFibra:{n:1,t:.55,y:.8,amt:[1],motriz:true,need:x=>(x.F||0)>=.55&&!x.pisada&&!x.yarn&&!x.woven&&!x.cloth&&!x.C&&!x.haft&&!x.line&&!x.pack&&!x.garment&&!x.hide&&!x.leather&&!(x.E>0),
      f:([x])=>({...x,F:min(1.25,x.F+.25),D:max(.15,(x.D||0)*.75),pisada:1}),
      name:([x])=>'fibra amaciada de '+x.stem,gn:()=>'fs'},
    pisarCouro:{n:1,t:.65,y:.9,amt:[1],motriz:true,need:x=>x.leather&&!x.pisada&&!x.garment,
      f:([x])=>({...x,F:min(1.2,(x.F||0)+.25),D:max(.25,(x.D||0)*.75),warm:(x.warm||0)+.12,pisada:1}),
      name:()=>'couro amaciado',gn:()=>'ms'},
    tingir:{n:2,t:.35,y:1,amt:[1,.4],need:(x,y)=>(x.yarn||x.cloth||x.leather||x.garment)&&!x.dyed&&!!y.dye,
      f:([x,y])=>({...x,dyed:1,color:y.dye,B:(x.B||0)+.35}),name:([x,y])=>x.name+' tingid'+(x.gn?.[0]==='f'?'a':'o')+' de '+y.dye,gn:([x])=>x.gn},
    // Costurar uma roupa: o modelo (túnica, manto, poncho...) é imaginado por quem inventa.
    vestir:{n:2,t:.6,y:1,amt:[1.2,.3],design:true,dress:true,
      need:(x,y)=>(x.cloth||x.leather||x.hide)&&!x.garment&&(y.F||0)>=.6&&!y.C&&!(y.E>0)&&!y.haft&&!y.garment&&!y.pack&&!y.hide,
      f:([x],D)=>({garment:1,style:D.style,cover:D.cover,warm:(x.warm||.3)*D.warm,shade:D.shade,wet:(x.wet||(x.leather?.6:x.hide?.4:.15))*D.wetK,
        B:(x.B||0)+D.orn,color:x.color||(x.leather?'couro':x.hide?'pele':'cru'),F:x.F||.6,D:x.D||.3,leather:x.leather||0}),
      name:([x],D)=>D.noun+' de '+x.stem,gn:(xs,D)=>D.gn},
    // Refino intermediário (SPEC §11.4): tábua (serrar madeira com machado/picareta), pedra talhada (talhar pedra com ferramenta de cabo) e corda (torcer fio).
    // Nada aqui diz para que servem: obras (works.js) aceitam esses bens no lugar de madeira e pedra brutas, com rendimento maior.
    serrar:{n:2,t:.5,y:.8,amt:[1.2,.4],keep:[1],need:(x,y)=>x.D>=.4&&x.D<.9&&x.Q>=.8&&x.F>=.2&&!x.coal&&!x.haft&&!x.plank&&!x.C&&!x.line&&!x.rod&&!x.metal&&y.haft&&(y.S||0)>=.5,
      f:([x])=>({D:min(.9,x.D*1.15),F:.25,H:.15,Q:x.Q*.9,plank:1}),name:([x])=>'tábua de '+x.stem,gn:()=>'fs'},
    talhar:{n:2,t:.55,y:.8,amt:[1.2,.4],keep:[1],need:(x,y)=>x.D>=.9&&!(x.M>0)&&!x.edge&&!x.dressed&&!x.C&&!x.haft&&y.haft&&y.D>=.7,
      f:([x])=>({D:1.15,S:0,B:.12,dressed:1}),name:([x])=>x.stem==='pedra'?'pedra talhada':x.stem+' talhad'+(x.gn?.[0]==='f'?'a':'o'),gn:([x])=>x.gn},
    torcer:{n:1,t:.4,y:.85,amt:[1.2],need:x=>x.yarn&&!x.rope&&!x.cloth,
      f:([x])=>({F:1,D:.4,H:.1,rope:1,warm:.1}),name:([x])=>'corda de '+x.stem.replace(/^fio de /,''),gn:()=>'fs'},
    lascar:{n:1,t:.4,y:.7,amt:[1],need:x=>x.D>=.75&&((x.S||0)>=.3||x.metal)&&!x.edge&&!x.haft&&!x.C,
      f:([x])=>({...x,S:min(1.6,(x.S||0)+.55),edge:1}),name:([x])=>'lâmina de '+x.stem,gn:()=>'fs'},
    moldar:{n:1,t:.4,y:1,amt:[1],need:x=>x.P>=.6&&!x.C,
      f:([x])=>({...x,C:1.2}),name:([x])=>'vaso de '+x.stem,gn:()=>'ms'},
    trancar:{n:1,t:.45,y:.9,amt:[1],need:x=>x.F>=.6&&!x.C&&!x.haft,
      f:([x])=>({...x,C:.8,woven:1}),name:([x])=>'trançado de '+x.stem,gn:()=>'ms'},
    encabar:{n:2,t:.45,y:1,amt:[1,.6],need:(x,y)=>(x.edge||x.metal)&&!x.haft&&y.D>=.3&&y.F>=.2&&!y.C&&!y.edge&&!y.metal&&!y.coal,
      f:([x,y])=>({D:x.D*.75+y.D*.25,S:x.S||0,M:x.M||0,F:y.F,haft:1,metal:x.metal||0}),
      name:([x,y])=>{const p={S:x.S||0,D:x.D};return ((p.S>=.9?'machado':'picareta')+' de '+x.stem+' com cabo de '+y.stem)},gn:()=>'ms'},
    salgar:{n:2,t:.3,y:1,amt:[1,.3],need:(x,y)=>x.E>0&&y.Z>=.5&&!(y.E>0)&&!x.salted&&!x.brew,
      f:([x,y])=>({...x,Z:.85,salted:1,...(y.caveToxin?{caveToxin:(x.caveToxin||0)+.3*y.caveToxin}:{})}),name:([x])=>x.name+' '+ADJ('salgad',x.gn),gn:([x])=>x.gn},
    fermentar:{n:2,t:.5,y:.8,amt:[1,1],keep:[1],need:(x,y)=>x.E>0&&x.H>=.4&&!x.brew&&!x.cooked&&y.C>=.8,
      f:([x])=>({E:x.E*.75,H:.9,B:.55,brew:1}),name:([x])=>'bebida de '+x.stem,gn:()=>'fs'},
    // Destilar (S11, #322): bebida fermentada no vaso ao fogo; rende pouco, é forte e quase não estraga.
    destilar:{n:2,t:.6,y:.45,amt:[1.6,1],keep:[1],fire:true,heat:.8,need:(x,y)=>x.brew&&!x.spirit&&y.C>=1&&!(y.E>0)&&!y.haft,
      f:([x])=>({E:x.E*.6,H:.7,B:1,brew:1,spirit:1}),name:([x])=>'aguardente de '+x.stem.replace(/^bebida de /,''),gn:()=>'fs'},
    moer:{n:2,t:.4,y:.95,amt:[1,1],keep:[1],need:(x,y)=>x.E>0&&x.H<.35&&!x.ground&&!x.brew&&y.D>=.9&&!y.C&&!y.haft,
      f:([x])=>({...x,E:x.E*1.25,H:.08,ground:1}),name:([x])=>'farinha de '+x.stem,gn:()=>'fs'},
    enfeitar:{n:2,t:.4,y:1,amt:[1,.4],need:(x,y)=>x.B>=.3&&!x.orn&&!(x.E>0)&&y.F>=.6&&!y.C,
      f:([x])=>({B:(x.B||0)*1.5+.3,D:x.D||.3,orn:1}),name:([x])=>'colar de '+x.stem,gn:()=>'ms'},
    amarrar:{n:2,t:.35,y:1,amt:[1,.4],need:(x,y)=>x.D>=.3&&x.D<.9&&x.Q>=.5&&x.Q<1.5&&!x.haft&&!x.coal&&!x.C&&y.F>=.6&&!y.C&&!(y.E>0),
      f:([x,y])=>({D:x.D,F:y.F,Q:x.Q*.8,rod:.6+.6*y.F,line:1}),name:([x,y])=>'vara de pescar de '+x.stem+' e '+y.stem,gn:()=>'fs'},
    // Cozinha: misturar alimentos numa panela, temperar com sal ou folhas, assar pão no forno.
    cozinhar:{n:2,t:.45,y:1.2,amt:[1,.7],fire:true,heat:.5,pot:true,need:(x,y)=>x.E>0&&y.E>0&&!x.brew&&!y.brew&&!x.mixed&&!y.mixed&&x.name!==y.name,
      f:([x,y])=>({E:(x.E+y.E*.7)/1.7*1.4,H:.7,mixed:1,cooked:1}),name:([x,y])=>'ensopado de '+x.stem+' com '+y.stem,gn:()=>'ms'},
    temperar:{n:2,t:.25,y:1,amt:[1,.15],need:(x,y)=>x.E>0&&!x.seasoned&&!x.brew&&((y.Z>=.5&&!(y.E>0))||(y.F>=.3&&y.B>=.1&&!(y.E>0)&&!y.C)),
      f:([x,y])=>({...x,seasoned:1,Z:max(x.Z||0,(y.Z||0)*.5),B:(x.B||0)+.1}),name:([x])=>x.name+' '+ADJ('temperad',x.gn),gn:([x])=>x.gn},
    panificar:{n:1,t:.45,y:1.1,amt:[1],fire:true,heat:.6,oven:true,need:x=>x.ground&&x.E>0&&!x.baked,
      f:([x])=>({E:x.E*1.2,H:.22,baked:1}),name:([x])=>'pão de '+x.stem.replace('farinha de ',''),gn:()=>'ms'},
    polir:{n:1,t:.4,y:1,amt:[1],need:x=>(x.metal||x.B>=.5)&&!x.polished&&!(x.E>0),
      f:([x])=>({...x,B:(x.B||0)+.5,polished:1}),name:([x])=>x.name+' '+ADJ('polid',x.gn),gn:([x])=>x.gn},
    revestir:{n:2,t:.45,y:1,amt:[1,.6],need:(x,y)=>x.woven&&!x.coated&&y.P>=.6,
      f:([x])=>x.pack?{...x,D:max(x.D||0,.5),coated:1,dry:min(.7,(x.dry||0)+.4),pw:(x.pw||1)+.25}:({...x,C:1.3,D:max(x.D||0,.5),coated:1}),
      name:([x])=>x.name+(x.pack?' revestid'+(x.gn?.[0]==='f'?'a':'o')+' de argila':' revestido de argila'),gn:([x])=>x.pack?x.gn:'ms'},
    // Mochilas: um recipiente que se carrega no corpo. O modelo (forma, alças) é sorteado por quem inventa,
    // então os mesmos materiais podem dar bens diferentes. Capacidade, peso e durabilidade saem das propriedades.
    // O corpo da peça pode ser um recipiente trançado ou fibra crua costurada (mais fraca, mas sem precisar do cesto antes).
    costurar:{n:2,t:.55,y:1,amt:[1,.6],design:true,
      need:(x,y)=>(x.C>=.6&&(x.woven||(x.F||0)>=.5)||!x.C&&(x.F||0)>=.8&&!x.haft&&!x.line&&!x.rod)&&!x.pack&&!(x.E>0)&&!x.coated&&(y.F||0)>=.4&&!y.C&&!(y.E>0)&&!y.haft&&!y.line,
      f:([x,y],D)=>{const C=x.C||.45*x.F;return {C,F:max(x.F||0,y.F),D:max(.2,x.D||0),H:min(x.H||0,y.H||0),woven:1,
        pack:C*(.75+.5*min(1,y.F))*D.cap,pw:D.wt*(.8+.4*(x.D||.3)),strap:y.F*D.strap,dry:0}},
      name:([x,y],D)=>D.noun+' de '+x.stem.replace(/^trançado de /,'')+' com '+D.strapName+' de '+y.stem,gn:(xs,D)=>D.gn},
    // Armação de vara: carrega mais, pesa mais.
    armar:{n:2,t:.5,y:1,amt:[1,.8],need:(x,y)=>x.pack&&!x.frame&&(y.D||0)>=.4&&(y.F||0)>=.2&&!y.C&&!y.edge&&!y.metal&&!y.coal&&!y.line&&!(y.E>0)&&!y.haft,
      f:([x])=>({...x,pack:x.pack*1.45,pw:(x.pw||1)*1.35,D:max(x.D||0,.45),frame:1}),
      name:([x,y])=>x.name+' com armação de '+y.stem,gn:([x])=>x.gn},
    // Forro de folhas ou fibras: protege a comida carregada da umidade.
    forrar:{n:2,t:.3,y:1,amt:[1,.4],need:(x,y)=>x.pack&&!x.lined&&(y.F||0)>=.3&&!y.C&&!(y.E>0)&&!y.haft,
      f:([x])=>({...x,lined:1,dry:min(.7,(x.dry||0)+.25),pw:(x.pw||1)+.05}),
      name:([x,y])=>x.name+' forrad'+(x.gn?.[0]==='f'?'a':'o')+' de '+y.stem,gn:([x])=>x.gn}
  };
  // Modelos de mochila que podem ser imaginados. cap: capacidade; wt: peso; strap: firmeza das alças.
  const DESIGNS=[
    {noun:'mochila',gn:'fs',cap:1,wt:1,strap:1,strapName:'alças'},
    {noun:'bornal',gn:'ms',cap:.7,wt:.6,strap:.9,strapName:'alça de ombro'},
    {noun:'cesto de costas',gn:'ms',cap:1.3,wt:1.3,strap:.8,strapName:'tira de testa'},
    {noun:'alforje',gn:'ms',cap:1.15,wt:1.1,strap:.85,strapName:'alça cruzada'},
    {noun:'saco de alça',gn:'ms',cap:.85,wt:.75,strap:.7,strapName:'cordão'},
    {noun:'bolsa de carga',gn:'fs',cap:1.2,wt:1.2,strap:1.1,strapName:'alças largas'}
  ];
  // Metais que saem de cada minério.
  const METALS={cu:{M:.8,D:1.1,S:.55,B:.55,H:0,stem:'cobre',gn:'ms'},fe:{M:1,D:1.5,S:.85,B:.2,H:0,stem:'ferro',gn:'ms'},
    ag:{M:.7,D:.7,S:.3,B:1.1,H:0,stem:'prata',gn:'fs'},au:{M:.8,D:.6,S:.2,B:1.5,H:0,stem:'ouro',gn:'ms'}};
  // Modelos de roupa. cover: quanto cobre; warm, shade, wetK: multiplicadores de calor, sombra e proteção contra a chuva.
  const GARMENTS=[
    {noun:'túnica',gn:'fs',style:'tunica',cover:.6,warm:.8,shade:.5,wetK:.6,orn:.05},
    {noun:'manto',gn:'ms',style:'manto',cover:.9,warm:1.3,shade:.6,wetK:.8,orn:.1},
    {noun:'poncho',gn:'ms',style:'poncho',cover:.7,warm:1,shade:.5,wetK:1.3,orn:.1},
    {noun:'tanga',gn:'fs',style:'tanga',cover:.2,warm:.2,shade:.1,wetK:.3,orn:0},
    {noun:'capa com capuz',gn:'fs',style:'capa',cover:.9,warm:1.1,shade:.7,wetK:1.2,orn:.05},
    {noun:'chapéu de aba larga',gn:'ms',style:'chapeu',cover:.15,warm:.1,shade:.9,wetK:.5,orn:.15},
    {noun:'saia bordada',gn:'fs',style:'saia',cover:.4,warm:.4,shade:.2,wetK:.3,orn:.35}
  ];
  // Instalações: o que é preciso, onde se instala e o que fazem.
  const DEVICES={
    // Forja e alto-forno: tijolos de argila cozida; esquentam o fogo para fundir (+.5 e +.9 no calor).
    forja:{name:'forja',need:p=>p.fired&&p.D>=.75&&!p.C,amt:3,t:1.2,decay:.005,heat:.5},
    altoforno:{name:'alto-forno',need:p=>p.fired&&p.D>=.75&&!p.C,amt:6,t:2,decay:.004,heat:.9},
    armadilha:{name:'armadilha',need:p=>p.F>=.6&&(p.woven||p.F>=.9)&&!p.garment&&!p.cloth&&!p.yarn&&!p.leather&&!p.pack,amt:1,t:.6,decay:.03},
    covo:{name:'jiqui',need:p=>p.woven&&p.C>=.6&&p.F>=.8,amt:1.2,t:.7,decay:.025},
    cerco:{name:'cerco de pesca',need:p=>p.D>=.9&&!p.C&&!p.haft&&!(p.E>0)&&!p.M&&!p.metal,amt:3,t:1.3,decay:.006},
    forno:{name:'forno',need:p=>p.fired&&p.D>=.75&&!p.C,amt:2,t:1,decay:.006},
    celeiro:{name:'celeiro',need:p=>(p.fired&&p.C>=1)||(p.coated&&p.C>=1.2),amt:2,t:1,decay:.008},
    canal:{name:'canal de irrigação',need:null,amt:0,t:1.4,decay:.01},
    // Varal de secar (SPEC S5, #316): 3 peças de madeira montadas no abrigo; secar carne e peixe fica ×1.5 mais produtivo ao sol (e pior com chuva). Sem lenha: a operação secar já não tem fogo. cfg.varal=0 desliga o efeito.
    varal:{name:'varal de secar',need:p=>p.Q>=.8&&p.D>=.4&&!p.haft&&!p.coal&&!p.C&&!(p.E>0),amt:3,t:.6,decay:.02},
    // Pote evaporativo (S4, #315): dois vasos cozidos com areia molhada no meio. Efeito, água e valor em pote.js; só se aprende por faísca ou vendo.
    pote:{name:'pote evaporativo',need:p=>p.fired&&p.C>=.5&&!p.garment,amt:2,t:.5,decay:.008},
    moquem:{name:'moquém',need:p=>p.Q>=.8&&p.D>=.4&&!p.haft&&!p.coal&&!p.C&&!(p.E>0),amt:1.5,t:.7,decay:.015}
  };
  // ---------- Registro ----------
  function init(s){
    const G=s.econ.GOODS,K=s.econ.KEYS;
    s.tech={recipes:[],byId:new Map(),slot:0,known:new Map(),lost:[],log:[],worth:{},inventions:0,devices:[],devSerial:0,
      stats:{inventions:0,lost:0,diffused:0,devices:0}};
    for(const k of Object.keys(BASE))if(G[k]){G[k].props=propsOf(k);G[k].aff=afford(G[k].props)}
    // Algumas técnicas simples já existem: cada pessoa conhece umas poucas, por acaso.
    const seeds=[['secar',['f']],['assar',['m']],['assar',['p']],['trancar',['j']],['secar',['m']],['moldar',['a']],['amarrar',['w','j']]];
    for(const a of s.agents){a.tech=new Set();a.curiosity=Life.talentCuriosity?Life.talentCuriosity(s.rng):.4+1.1*s.rng()}
    for(const [op,ins] of seeds){
      const r=recipe(s,op,ins,null,true);if(!r)continue;
      if(s.cfg.knowledgeZero!==1||s.cfg.epistemology===0)for(const a of s.agents)if(s.rng()<(op==='trancar'||op==='moldar'?.1:.22))learn(s,a,r,null,true);
    }
  }
  function propsOf(k){const b=BASE[k];if(!b)return {};const {gn,stem,...p}=b;return {...p,gn,stem,name:stem}}
  function sig(op,ins,design=null){return op+'('+ins.join(',')+')'+(design!=null?'#'+design:'')}
  // Cria (ou encontra) a receita e o bem resultante. Devolve null se não houver espaço para bens novos.
  // design: modelo sorteado para operações de forma livre (mochilas); o mesmo par de materiais dá bens diferentes.
  function recipe(s,op,ins,inventor,silent=false,design=null){
    const id=sig(op,ins,design);
    if(s.tech.byId.has(id))return s.tech.byId.get(id);
    const G=s.econ.GOODS,O=OPS[op],D=design!=null?(O.dress?GARMENTS:DESIGNS)[design]:null;
    const xs=ins.map(k=>({...(G[k].props||{}),name:G[k].name,stem:G[k].props?.stem||G[k].name,gn:G[k].props?.gn||'ms'}));
    const props=O.f(xs,D);
    if(typeof Seda!=='undefined')Seda.inherit(props,xs);
    props.name=O.name(xs,D);props.gn=O.gn(xs,D);props.stem=props.name;
    props.depth=1+max(...ins.map(k=>G[k].props?.depth||0));
    const cave=ins.some(k=>G[k].caveRaw||G[k].props?.caveOrigin);if(cave)props.caveOrigin=1;
    const proteinRot=['m','p'].includes(ins[0])?G[ins[0]].rot:G[ins[0]].props?.proteinRot;
    if(proteinRot&&!props.mixed&&!props.brew)props.proteinRot=proteinRot;
    // Mesmo resultado por outro caminho: reaproveita o bem.
    let out=Object.keys(G).find(k=>G[k].props&&G[k].props.name===props.name);
    if(!out){
      if(s.tech.slot>=(cave&&typeof MineracaoCaverna!=='undefined'&&MineracaoCaverna.on(s)?SLOTS.length:30))return null;
      out=SLOTS[s.tech.slot++];
      activate(s,out,props);
    }
    const r={id,op,ins,out,depth:props.depth,inventor,born:s.frame,known:0,uses:0,fire:!!O.fire,heat:O.heat||0,t:O.t,y:O.y,amt:O.amt,keep:O.keep||[],design};
    s.tech.recipes.push(r);s.tech.byId.set(id,r);
    return r;
  }
  function activate(s,k,props){
    const G=s.econ.GOODS,A=afford(props);
    const g={name:props.name,derived:true,props,aff:A,rot:rotOf(props,s.cfg.preservationChain!==0)*(props.ground&&s.cfg.moerFarinha!==0?1.6:1),symbolic:!!A.orn&&!A.food};
    if(A.food)g.food=A.food;
    const tools={};for(const kind of ['axe','pick','hoe','spear','torch'])if(A[kind])tools[kind]=A[kind];
    if(Object.keys(tools).length)g.tools=tools;
    // Objetos (ferramentas, recipientes, varas, mochilas, enfeites) existem só em unidades inteiras.
    if(!A.food&&(g.tools||A.store||A.rod||A.net||A.pack||A.orn||A.wear))g.unit=true;
    s.econ.define(k,g);
  }
  // Usos lidos das propriedades.
  function afford(p){
    const A={};
    // Mochila: aumenta a carga que se leva no corpo; forro e revestimento protegem a comida carregada.
    if(p.pack){A.pack=p.pack;A.packWt=p.pw||1;if(p.dry)A.dry=p.dry;return A}
    // Roupa: o que protege (frio, sol, chuva) e o que enfeita.
    if(p.garment){A.wear={cover:p.cover||0,warm:p.warm||0,shade:p.shade||0,wet:p.wet||0,orn:p.B||0,color:p.color,style:p.style};return A}
    if(p.E>0&&!(p.P>.5))A.food=p.E;
    if(p.C>0){A.store=p.C*(.4+.6*min(1,p.D||0));if(p.woven){A.carry=.8*p.C;A.net=p.F||0}}
    if(p.F>=.6&&!p.haft&&!p.line)A.cord=p.F;
    if(p.rod)A.rod=p.rod;
    if(p.haft){
      const S=p.S||0,D=p.D||0;
      if(S>=.35)A.axe=clamp(1+(S*D-.2)/.55,1,3.4);
      if(D>=.45){A.pick=clamp(1+(D-.5)*2.4,1,3.2);A.hoe=A.pick}
      if(S>=.5)A.spear=clamp(1+(S-.45)*1.8,1,3.2);
    }
    if(p.Q>=.8&&!p.haft)A.fuel=p.Q;
    if((p.B||0)>=.45)A.orn=p.B;
    if(p.brew)A.drink=p.B;
    if((p.Z||0)>=.5&&!(p.E>0))A.preserve=p.Z;
    if(p.fertilizer)A.fertilizer=p.fertilizer;
    if(p.repellent)A.repellent=p.repellent;
    if(p.binder)A.binder=p.binder;
    return A;
  }
  function rotOf(p,preserve=true){
    // Mochilas se desfazem com o tempo; armação e revestimento as tornam mais duráveis.
    if(p.pack)return clamp(.03*(1.25-min(1,p.D||.2))*(p.coated?.5:1)*(p.frame?.8:1),.004,.04);
    if(p.garment)return p.leather?.003:.007;
    if(p.leather||p.metal)return p.leather?.004:0;
    if(p.E>0){
      if(p.ration)return .005;
      if(p.spirit)return .01;
      if(p.brew)return .25;
      const rot=clamp((.12+1.3*Math.pow(p.H||0,1.4))*(1-.85*(p.Z||0)),.03,2.2);
      if(preserve&&p.proteinRot&&(p.cooked||p.salted||p.smoked))return min(rot,p.proteinRot/(p.salted||p.smoked?5:3));
      return rot;
    }
    if(p.F>=.6&&!p.fired)return .02;
    return 0;
  }
  // ---------- Conhecimento ----------
  function knows(a,r){return a.tech?.has(r.id)}
  function learn(s,a,r,from=null,quiet=false,origem=null){
    if(!a.tech)a.tech=new Set();
    if(a.tech.has(r.id))return false;
    a.tech.add(r.id);r.known++;
    if(typeof Descoberta!=='undefined')Descoberta.learned(s,a,r.id,origem||(quiet?'inicial':from?'observacao':'faisca'),from);
    if(r.manualOnly){r.manualOnly=false;revive(r)}
    if(from&&typeof Polity!=='undefined')Polity.learned(s,a,from);
    if(from){s.tech.stats.diffused++;s.acc.diffused=(s.acc.diffused||0)+1}
    return true;
  }
  // Quem morre leva o que sabe. Se ninguém mais sabe, a técnica se perde.
  function forget(s,a){
    if(!a.tech)return;
    for(const id of a.tech){
      const r=s.tech.byId.get(id);if(!r)continue;
      r.known=max(0,r.known-1);
      if(r.known===0&&r.lostAt==null){
        if(typeof Registro!=='undefined'&&Registro.hasManual?.(s,r.id)){r.manualOnly=true;continue}
        markLost(s,r,a);
      }
    }
  }
  function markLost(s,r,a=null){
    if(r.lostAt!=null)return;
    r.manualOnly=false;r.lostAt=s.frame;s.tech.stats.lost++;s.acc.techLost=(s.acc.techLost||0)+1;s.tech.lost.push(r.id);
    if(typeof Descoberta!=='undefined')Descoberta.lost(s,r.id);
    s.emit('death',a?.id??null,'A técnica de fazer '+s.econ.GOODS[r.out].name+(a?' se perdeu com '+a.name:' se perdeu com a destruição do último manual')+'.',0);
  }
  // Volta a existir quando alguém a redescobre.
  function revive(r){if(r.lostAt!=null)r.lostAt=null}
  // ---------- Valor dos bens ----------
  function haveTier(s,a,kind){return s.econ.toolTier(a,kind)}
  function value(s,a,k,V,ctx){
    const G=s.econ.GOODS,g=G[k];if(!g)return .02;
    // Um bem ainda nunca feito (inativo) vale pelo que as propriedades da receita prometem.
    const A=g.aff||(g.props?.pack?afford(g.props):{}),own=CavernaUso.available(a,k);
    let v=.02;
    if(A.food)v=max(v,V.f*A.food*(1+.4*(1-min(1,g.rot||0))));
    for(const kind of ['axe','pick','hoe','spear']){
      if(!A[kind])continue;const have=haveTier(s,a,kind);
      if(A[kind]>have+.05)v=max(v,ctx.use[kind]*(.75+.35*(A[kind]-have))*(have?.6:1));
    }
    if(A.wear&&typeof Oficios!=='undefined')v=max(v,Oficios.garmentValue(s,a,k,A.wear,own));
    if(A.pack){
      // Vale pelo quanto a pessoa costuma ficar com as mãos cheias e pela distância que percorre.
      const have=bestAff(s,a,'pack'),full=clamp((a.fullHands||0)+.25*(a.trips||0)/5,0,1.4);
      if(A.pack>have+.05)v=max(v,(.45+1.1*full)*(.7+.6*(A.pack-have))*(have?.6:1)/(.85+.15*A.packWt));
      else v=max(v,.04*exp(-own));
    }
    if(A.store)v=max(v,(.18+.45*A.store*min(1,(ctx.food||0)/5))*exp(-own/1.5));
    if(A.net)v=max(v,(.15+.4*A.net*(a.fished?1:.35))*exp(-own/1.2));
    if(A.rod){const have=bestAff(s,a,'rod');if(A.rod>have)v=max(v,(.25+.5*(a.fished?1:.4))*exp(-own/1.5))}
    if(A.orn)v=max(v,(.06+1.5*a.cul[0]*(.55+.6*a.cul[2]))*A.orn*exp(-own/4));
    if(A.drink)v=max(v,(.12+.9*a.cul[2]*A.drink)*exp(-own/3));
    if(A.fuel)v=max(v,(.05+.12*A.fuel+(ctx.hot?.35:0))*exp(-own/3));
    if(A.preserve)v=max(v,(.04+.25*min(1,(ctx.food||0)/6))*exp(-own/2));
    if(A.fertilizer||A.repellent)v=max(v,(.1+.8*(a.planted?1:.25))*(A.fertilizer||A.repellent)*exp(-own/3));
    if(A.binder)v=max(v,((V.a||.2)+(V.s||.2))*(a.intent?1.4:.8)*exp(-own/4));
    // Curiosidade: o que ainda não se tem desperta algum interesse.
    if(own<.5&&!g.derived)v=max(v,.08+.18*(a.curiosity||.6));
    // Valor de opção: insumo de receitas que a pessoa conhece.
    const w=ctx.inputWorth?.[k];if(w)v=max(v,w*exp(-own/3));
    return typeof Racao!=='undefined'?Racao.value(s,a,k,v):v;
  }
  // Calcula, para quem conhece receitas, o valor dos insumos a partir do valor dos produtos.
  function inputWorth(s,a,V){
    const out={};
    if(!a.tech?.size)return out;
    for(const id of a.tech){
      const r=s.tech.byId.get(id);if(!r)continue;
      const w=(s.tech.worth[r.out]??V[r.out]??.3)*r.y*.55;
      for(const k of r.ins)out[k]=max(out[k]||0,w);
    }
    // Material de instalação: vale pelo que a instalação renderia, repartido pela quantidade que ela pede.
    for(const d of a.devKnow||[]){
      const m=DEVICES[d];if(!m?.need)continue;
      if(s.tech.devices.some(x=>!x.dead&&x.type===d&&x.owner===a.id&&(d==='forno'||d==='celeiro'||d==='moquem'||d==='varal'||d==='pote')))continue;
      let est=.5;
      if(d==='armadilha'){let n=0;for(const x of s.world.animals)if(x.wild&&!x.dead&&x.species!=='lobo'&&abs(x.x-a.cave.x)<420&&dist(x,a.cave)<420)n++;est=min(4,.15*n)*.22*1.4*(V.m??.5)*12*.55}
      else if(d==='covo')est=.3*(V.p??.5)*12*.55*.8;
      else if(d==='cerco')est=.8*(V.p??.5)*12*.3*.8;
      const w=min(2,.55*est/max(.5,m.amt));
      for(const k of s.econ.KEYS){const p=s.econ.GOODS[k].props;if(p&&m.need(p))out[k]=max(out[k]||0,w,.3)}
    }
    // Necessidade antes da receita: quem vive de mãos cheias e não tem em que carregar passa a reparar em fibras
    // (junco, folhas, cipó). É o elo que precede a ideia de costurar uma mochila.
    const full=a.fullHands||0;
    if(full>.25&&bestAff(s,a,'pack')<.05){
      // As primeiras unidades valem muito (bastam ~2 para uma peça); o valor cai com o que já se tem (exp(-own/3) em value).
      const w=.4+1.1*min(1,full);
      for(const k of s.econ.KEYS){const g=s.econ.GOODS[k],p=g.props;if(!p||g.inactive||p.E>0||p.C||p.haft||p.line||p.rod||g.tools)continue;
        if((p.F||0)>=.4)out[k]=max(out[k]||0,w*min(1,p.F))}
    }
    return out;
  }
  // ---------- Fogo e lugares ----------
  // Calor da forja ou do alto-forno instalados junto ao fogo.
  function forgeHeat(s,site){let h=0;for(const d of s.tech.devices)if(!d.dead&&d.home===site&&DEVICES[d.type]?.heat)h=max(h,DEVICES[d.type].heat);return h}
  function meltOK(s,r,site){const G=s.econ.GOODS,ore=G[r.ins[0]]?.props,fu=G[r.ins[1]]?.props;return !!ore&&!!fu&&(fu.Q||0)+forgeHeat(s,site)>=(ore.melt||1.8)}
  // O fogo de cozinhar, defumar e fundir: o abrigo de cada um ou uma fogueira acesa mais perto (um fundo comum não é fogo).
  function hearth(s,a,durable){
    let best=a.cave,bd=dist(a,a.cave);
    if(typeof Fogueiras!=='undefined'&&s.cfg.fogueiras!==0)for(const h of Fogueiras.lit(s,durable)){
      const d=dist(a,h);
      if(d<bd*.7){
        const f=h.fund!=null?s.world.funds[h.fund]:null;
        if(f&&Social.access(s,a,f).cost>=.25)continue;
        best=h;bd=d;
      }
    }
    return best;
  }
  function kilnAt(s,site){return s.tech.devices.some(d=>!d.dead&&d.type==='forno'&&d.home===site)}
  function fuelFor(s,a,heat,site){
    if(typeof Knowledge!=='undefined'&&!Knowledge.canIgnite(s,a,site))return null;
    const G=s.econ.GOODS,kiln=kilnAt(s,site);
    const need=kiln?max(0,heat-.7):heat;
    let best=null;
    for(const k of s.econ.KEYS){
      const q=G[k].props?.Q||0;if(q<need||q<.8)continue;
      if((CavernaUso.available(a,k))<.35)continue;
      if(G[k].tools)continue;
      if(!best||q>G[best].props.Q)best=k;
    }
    return best?{k:best,amt:(kiln?.18:.32)/max(.8,G[best].props.Q)*1.6}:null;
  }
  // ---------- Opções de atividade ----------
  const RATE={a:1.5,j:1.7,p:2.3,o:1.2,l:1.1,g:1.3,r:1.4,u:1.1,n:1.2,q:.8,z:.9,y:1.2,t:1.3,i:.7,e:.8,fe:1.1,ag:.7,au:.5,cm:1.4,cv:1.6,al:1.2,tu:1,ta:1,tj:1,co:1.1,sm:1.2,es:.7,pu:.6,fl:1.3};
  // Minérios: só com picareta.
  const ORES=new Set(['o','fe','ag','au']);
  function G0(s,k){return s.econ.GOODS[k]?.props}
  function deposits(s,a,ctx){
    const W=s.world;if(!W.deposits?.length)return;
    const VE=typeof Visao!=='undefined'&&Visao.on(s),ES=typeof Estacoes!=='undefined'&&Estacoes.on(s);
    const best={};
    // Curiosidade: quem tem folga e nunca teve na mão um material à vista tem motivo para recolher uma amostra.
    // Sem isso, um material sem uso conhecido (argila) nunca é pego e as invenções que dependem dele nunca começam.
    const tried=a.tried??=new Set();
    for(const k of s.econ.KEYS)if(!tried.has(k)&&(CavernaUso.available(a,k))>=.1)tried.add(k);
    const leisure=clamp(a.energy/100-.35,0,1),curious=(a.curiosity||.6)*(s.cfg.innovation||0)*(s.cfg.sampleW??0);
    for(const d of W.deposits){
      if(d.stock<.25)continue;
      if(VE&&!Visao.sabeJazida(s,a,d)||ES&&Estacoes.coberto(s,d))continue;
      if(Math.abs(a.x-d.x)>900||Math.abs(a.y-d.y)>900)continue; // desempenho: descarta sem raiz (mesmo resultado)
      const dd=dist(a,d);if(dd>900)continue;
      const score=dd+120*(1-d.stock/d.max)+25*d.crew;
      if(!best[d.res]||score<best[d.res].score)best[d.res]={d,score};
    }
    // Quem sabe cozer (ou conhece forno/forja) e não tem barro para isso tem motivo para ir buscá-lo (cfg.clayIdea=0 desliga).
    const KILN=['forno','forja','altoforno','celeiro'];
    const wantsClay=(s.cfg.clayIdea??1)>0&&(s.cfg.cozerIdea??1)>0&&([...(a.tech||[])].some(id=>s.tech.byId.get(id)?.op==='cozer')||KILN.some(t=>a.devKnow?.has(t)))
      &&!s.tech.devices.some(d=>!d.dead&&d.owner===a.id&&KILN.includes(d.type));
    let clayHave=0;if(wantsClay)for(const k of s.econ.KEYS){const p=G0(s,k);if(p&&(p.P>=.5||p.fired))clayHave+=CavernaUso.available(a,k)}
    for(const r of Object.keys(best)){
      const d=best[r].d,Vr=ctx.V[r]??.05;if(Vr<.05)continue;
      const clayW=r==='a'&&wantsClay&&clayHave<6?(s.cfg.clayIdea??1)*(1.6+.8*(a.curiosity||.6))*(1-clayHave/6):0;
      const acc=ctx.access(d);
      for(const tt of [.45,.8]){
        const n=yieldOf(s,a,d,tt,1+d.crew);
        const out=min(ctx.free,n,d.stock/(1+d.crew));
        if(out<.1)continue;
        const nov=tried.has(r)||tt>.5?0:curious*leisure*min(1,out/.4);
        ctx.consider({kind:'extract',site:d,r,t:tt,acc},acc.chance*ctx.gain(r,out)*(ctx.keep?ctx.keep(r):1)*(r==='p'&&typeof Sombra!=='undefined'?Sombra.factor(s,a,d):1)+nov+clayW*min(1,out/.4)+(r==='a'&&typeof Registro!=='undefined'?Registro.clayWant(s,a)*min(1,out/.4):0)-ctx.work(tt)-ctx.travel(d)-acc.cost-(d.sting&&!s.econ.toolTier(a,'torch')?.35*d.sting:0));
      }
    }
  }
  function yieldOf(s,a,d,t,q){
    const r=d.res,sk=s.econ.sk(a,r==='p'?'h':r==='g'?'g':ORES.has(r)||r==='cm'?'s':'f');
    let mult=1;
    if(r==='p'){const net=bestAff(s,a,'net'),rod=bestAff(s,a,'rod');mult=max(.75,rod?1+.6*rod:0,net?1+.9*net:0)}
    // Produtividade marginal decrescente: com o estoque baixo, cada hora de esforço rende menos.
    if(d.living)mult*=Math.pow(clamp(d.stock/d.max,.02,1),.65);
    if(r==='a'||r==='l'){const dig=s.econ.toolTier(a,'pick');mult=1+.25*dig}
    if(ORES.has(r)){const dig=s.econ.toolTier(a,'pick');mult=dig?.45+.45*dig:0}
    if(r==='cm'){const dig=s.econ.toolTier(a,'pick');mult=dig?1+.2*dig:.5}
    if(r==='j'){const cut=s.econ.toolTier(a,'axe');mult=1+.2*cut}
    const crowd=1+.18*max(0,q-2);
    return (RATE[r]??1)*sk*mult*log1p(t*2.2)/crowd*(s.cfg.prodS??1)**(ORES.has(r)?1:0);
  }
  function bestAff(s,a,aff){
    let v=0;const G=s.econ.GOODS;
    for(const k of s.econ.KEYS){const A=G[k].aff;if(A?.[aff]&&(CavernaUso.available(a,k))>=.3)v=max(v,A[aff])}
    return v;
  }
  // Reserva para processar (PLANO_ACORDADO, cozinha): quem conhece uma receita que melhora o alimento cru
  // (rende mais ou estraga bem menos) e tem como fazer fogo guarda o cru para ela em vez de comê-lo na hora.
  function procKeep(s,a){
    const G=s.econ.GOODS,K={};
    const wood=CavernaUso.available(a,'w')+CavernaUso.available(a,'cv');
    const fire=wood>=1||(typeof Fogueiras!=='undefined'&&Fogueiras.lit(s).some(h=>dist(h,a.cave)<180));
    for(const id of a.tech||[]){
      const r=s.tech.byId.get(id);if(!r||!G[r.out])continue;
      if(r.ins.length!==1){
        if(s.cfg.preservationChain===0||r.op!=='salgar')continue;
        if(r.ins.slice(1).some((key,i)=>CavernaUso.available(a,key)<r.amt[i+1]))continue;
      }
      const k=r.ins[0],gi=G[k],go=G[r.out];if(!gi?.food||!go.food||s.econ.unit(k))continue;
      if(r.fire&&!fire)continue;
      const better=go.food*r.y>gi.food*r.amt[0]*1.05||(go.rot||0)<(gi.rot||0)*.5;
      if(better)K[k]=max(K[k]||0,r.amt[0]);
    }
    a.procKeep=K;
  }
  // Assar na hora de comer: quem come junto a um fogo aceso (fogueira, fogão de pedra aceso) e conhece a receita
  // de assar aquele alimento assa antes de comer. Gasta chama da fogueira; carne e peixe passam pelo livro como
  // insumo e saem como assados (mais comida, sem o risco do cru). Não é tarefa: é parte da refeição.
  function mealCook(s,a,want){
    if(!a.tech?.size||!(want>0)||typeof Cuisine==='undefined')return;
    const E=s.econ,G=E.GOODS,m=s.acc;let src=null;
    for(const id of a.tech){
      const r=s.tech.byId.get(id);if(!r||r.op!=='assar'||r.ins.length!==1||!G[r.out])continue;
      const k=r.ins[0];const have=CavernaUso.available(a,k);if(have<.05||!G[k].food)continue;
      src??=Cuisine.heat(s,a,{amt:.1});if(!src||src.type!=='fogueira')return;
      const x0=min(have,want/G[k].food);if(x0<.05)continue;
      if(!Cuisine.burn(s,a,{...src,fuel:{hearth:true,amt:.1*x0}}))return;
      const x=E.use(a,k,x0);m.input[k]+=x;const nOut=E.produce(s,a,r.out,x*r.y);a.production[r.out]-=nOut;r.uses++;m.mealCooked=(m.mealCooked||0)+x;
      want-=x*G[k].food;if(want<=0)return;
    }
  }
  function process(s,a,ctx){
    if(!a.tech?.size)return;
    const G=s.econ.GOODS;
    procKeep(s,a);
    const site=hearth(s,a);
    let tried=0;
    for(const id of a.tech){
      if(tried>=10)break;
      const r=s.tech.byId.get(id);if(!r||!G[r.out])continue;
      // Ninguém fabrica uma segunda mochila igual à que já tem.
      if(G[r.out].aff?.pack&&(CavernaUso.available(a,r.out))>=1)continue;
      let ok=true;
      const O=OPS[r.op];
      // Fogo de cozinha: fogueira acesa (panela instalada sobre ela, se a receita pede panela), grelha ou fornalha instaladas.
      const cookFire=r.fire&&r.op!=='carbonizar'&&r.op!=='fundir'&&typeof Cuisine!=='undefined'&&Cuisine.heat;
      const src=cookFire?Cuisine.heat(s,a,{pot:!!O.pot,oven:!!O.oven,amt:.35*max(.5,r.heat)}):null;
      if(cookFire&&!src)continue;
      const need={};r.ins.forEach((k,i)=>{need[k]=(need[k]||0)+(s.econ.unit(k)?Math.ceil(r.amt[i]-1e-9):r.amt[i]*.9)});
      for(const k in need)if((CavernaUso.available(a,k))<need[k]){ok=false;break}
      if(!ok)continue;
      tried++;
      let fuel=null;
      if(r.op==='fundir'&&!meltOK(s,r,site))continue;
      if(r.fire){
        fuel=r.op==='carbonizar'||r.op==='fundir'?{k:null,amt:0}:src?src.fuel:fuelFor(s,a,r.heat,site);
        if(!fuel)continue;
      }
      const vo=ctx.V[r.out]??.2;
      // Cozer barro vale pelo que se poderia fazer com o tijolo (forno, forja, celeiro), não pelo tijolo em si, que ninguém quer.
      // Só enquanto não se tem tijolo suficiente na mão e ninguém desse abrigo conhece essas instalações.
      let bake=0;
      if(r.op==='cozer'&&(s.cfg.cozerIdea??1)>0){
        let firedHave=0;for(const k of s.econ.KEYS)if(G[k].props?.fired)firedHave+=CavernaUso.available(a,k);
        // Quem já conhece uma instalação continua cozendo até juntar o material que ela pede; quem já a construiu para.
        const KILN=['forno','forja','altoforno','celeiro'],known=KILN.filter(t=>a.devKnow?.has(t));
        const need=Math.max(2,...known.map(t=>DEVICES[t].amt));
        const built=s.tech.devices.some(d=>!d.dead&&d.owner===a.id&&KILN.includes(d.type));
        if(firedHave<need&&!built)bake=1.5*(.5+(a.curiosity||.6))*(s.cfg.cozerIdea??1);
        // Um vaso cru vale ser cozido: o vaso cozido é o material do celeiro (fired com C>=1).
        if((s.cfg.vasoIdea??1)>0&&G[r.ins[0]].props?.C>=1&&!built){
          let vf=0;for(const k of s.econ.KEYS){const p=G[k].props;if(p?.fired&&p.C>=1)vf+=CavernaUso.available(a,k)}
          if(vf<2)bake=max(bake,1.8*(.5+(a.curiosity||.6))*(s.cfg.vasoIdea??1));
        }
      }
      // Moldar barro em vaso vale pelo celeiro que o vaso cozido permitiria (cfg.vasoIdea=0 desliga).
      if(r.op==='moldar'&&(s.cfg.vasoIdea??1)>0&&(s.cfg.cozerIdea??1)>0&&[...(a.tech||[])].some(id=>s.tech.byId.get(id)?.op==='cozer')&&!s.tech.devices.some(d=>!d.dead&&d.owner===a.id&&d.type==='celeiro')){
        let vh=0;for(const k of s.econ.KEYS){const p=G[k].props;if(p?.P>=.5&&p.C>=1)vh+=CavernaUso.available(a,k)}
        if(vh<1)bake=1.4*(.5+(a.curiosity||.6))*(s.cfg.vasoIdea??1);
      }
      if(vo<.08&&!bake)continue;
      // Lote: no fogo de cozinha, assa-se de uma vez o que se tem (até 3), e o fogo aceso serve a todos.
      let batch=1;
      if(cookFire&&!r.ins.some(k=>s.econ.unit(k)))batch=max(1,min(3,floor(min(...r.ins.map((k,i)=>(CavernaUso.available(a,k))/r.amt[i])))));
      if(batch>1&&fuel?.k)fuel={...fuel,amt:fuel.amt+(batch-1)*.35*max(.5,r.heat)};
      // Na mochila, a fibra só valia tanto por causa da própria mochila: contar esse valor como custo seria contar duas vezes.
      const own=G[r.out].aff?.pack?.35:1;
      const cost=own*batch*r.ins.reduce((v,k,i)=>v+(r.keep.includes(i)?.08:r.amt[i]*(ctx.V[k]??.1)*.6),0)+(fuel?.k?fuel.amt*(ctx.V[fuel.k]??.1)*.6:0);
      const out=batch*r.y*(.8+.35*s.econ.sk(a,'k'));
      const val=ctx.gain(r.out,out)+bake-cost-ctx.work(r.t*(1+.3*(batch-1)))-(typeof Moagem!=='undefined'?Moagem.cost(s,a,r,ctx):0)-(r.fire?.6*ctx.travel(src?src.site:site):.3*ctx.travel(a.cave));
      const task={kind:'process',site:r.fire?(src?src.site:site):a.cave,recipe:r,fuel,batch,t:r.t*(1+.3*(batch-1))};
      ctx.consider(task,val);ForcaMotriz.offer(s,a,ctx,r,out,val,task);
      if(typeof Moinho!=='undefined')Moinho.offer(s,a,ctx,r,out,val);
      // A leva do dia (#598): moer de uma vez o que a casa come cru em até dois dias, valendo o que alimenta a mais.
      const lv=typeof Moagem!=='undefined'?Moagem.leva(s,a,r):null;
      if(lv){
        const t=Moagem.tempoLeva(r,lv),rl={...r,t},v=Moagem.valorDia(s,a,r,ctx,lv,Moagem.yieldMul(s,a,r))-ctx.work(t)-Moagem.cost(s,a,rl,ctx)-.3*ctx.travel(a.cave),tk={kind:'process',site:a.cave,recipe:r,fuel:null,batch:lv,t};
        ctx.consider(tk,Moagem.porTempo(s,a,v,t,a.cave));ForcaMotriz.offer(s,a,ctx,rl,out,v,tk);
      }
      if(typeof Moinho!=='undefined'&&typeof Moagem!=='undefined'){const lm=Moagem.leva(s,a,r,3,8);if(lm)Moinho.offerDay(s,a,ctx,r,lm,Moagem.tempoLeva(r,lm))}
    }
  }
  // Experimentar: combinar o que se tem. Mais provável com necessidade, tempo livre e curiosidade.
  function tinker(s,a,ctx){
    const c=s.cfg;if(!(c.innovation>0))return;
    const needy=(a.fullHands||0)>.3&&bestAff(s,a,'pack')<.05;
    const inv=(a.strategy?.invent??.5)-.5,drive=c.inventDrive??1;
    if(!needy&&s.rng()>.6+drive*(.3+.6*inv))return;
    const G=s.econ.GOODS,K=s.econ.KEYS;
    const have=K.filter(k=>(CavernaUso.available(a,k))>=.5&&!G[k].tool&&!(G[k].tools&&!G[k].props));
    if(!have.length)return;
    const pressure=min(1,(1-a.energy/100)*1.5+(a.rotLoss||0)*.6+(a.danger||0)*.5+(a.idleSpell||0)*.15);
    const leisure=clamp(a.energy/100-.35,0,1);
    const base=(a.curiosity||.6)*c.innovation*(.12+.25*pressure+.22*leisure);
    // Escolhe uma operação e insumos ao acaso entre os que satisfazem as condições.
    // Quem anda de mãos cheias pensa mais vezes em algo para carregar (costurar, armar, forrar).
    const ops=Object.keys(OPS).filter(k=>!OPS[k].situated&&(!OPS[k].motriz||ForcaMotriz.on(s))&&(!OPS[k].caveProcess||typeof MineracaoCaverna!=='undefined'&&MineracaoCaverna.on(s))&&!(k==='destilar'&&s.cfg.destilar===0)),dops=ops.filter(k=>OPS[k].design||k==='armar'||k==='forrar');
    let op=s.rng()<.35*min(1,a.fullHands||0)?dops[floor(s.rng()*dops.length)]:ops[floor(s.rng()*ops.length)],O=OPS[op];
    const pick=pred=>{const l=have.filter(k=>{const p=G[k].props;return p&&pred(p)});return l.length?l[floor(s.rng()*l.length)]:null};
    let ins=null;
    // Ideia dirigida pela necessidade: quem vive sobrecarregado, sem mochila, e tem fibra ou cesto na mão pensa em costurar algo para as costas.
    if(needy){
      const C=OPS.costurar,x=pick(p=>C.need(p,{F:1}));
      const y=x&&pick(p=>C.need(G[x].props,p));
      if(x&&y&&(y!==x||(CavernaUso.available(a,x))>=1.8)){op='costurar';O=OPS[op];ins=[x,y]}
    }
    // Ideias puxadas pelo que se tem na mão: minério e carvão juntos sugerem fundir; pele ou pano com frio, vestir.
    if(!ins){
      const ore=pick(p=>p.M>=.5&&!p.metal&&p.melt),fu=ore&&pick(p=>(p.Q||0)>=1.4&&!p.M&&!p.haft);
      // Barro na mão e fogo por perto sugerem levá-lo à brasa (cozer); dele saem tijolos, forno, forja e celeiro.
      const clay=!ore&&(s.cfg.cozerIdea??1)>0&&pick(p=>p.P>=.5&&!p.fired&&!p.garment),fire=clay&&(a.tech?.size||(CavernaUso.available(a,'w'))>=.5);
      if(ore&&fu&&s.rng()<.45){op='fundir';O=OPS[op];ins=[ore,fu]}
      else if(clay&&fire&&s.rng()<.5*(s.cfg.cozerIdea??1)){op='cozer';O=OPS[op];ins=[clay]}
      else{
        const cold=(a.chill||0)>0||(a.climate&&(a.climate.temp<.35||a.climate.temp>.78||a.climate.rain>.75));
        const cl=cold&&pick(p=>(p.cloth||p.leather||p.hide)&&!p.garment),fb=cl&&pick(p=>OPS.vestir.need(G[cl].props,p));
        if(cl&&fb&&s.rng()<.4){op='vestir';O=OPS[op];ins=[cl,fb]}
        else{const h=pick(p=>p.hide&&!p.leather),tan=h&&pick(p=>OPS.curtir.need(G[h].props,p));if(h&&tan&&s.rng()<.25){op='curtir';O=OPS[op];ins=[h,tan]}}
      }
    }
    if(!ins&&typeof MineracaoCaverna!=='undefined'){const idea=MineracaoCaverna.experiment(s,a,have,OPS);if(idea){op=idea.op;O=OPS[op];ins=idea.ins}}
    if(O.pot&&bestAff(s,a,'store')<.8)return;
    if(O.oven&&!kilnAt(s,hearth(s,a)))return;
    if(ins){}
    else if(O.n===1){const x=pick(p=>O.need(p));if(x)ins=[x]}
    else{
      for(let i=0;i<4&&!ins;i++){
        const x=pick(()=>true);if(!x)break;
        const y=pick(p=>O.need(G[x].props,p));
        // Na costura, a mesma fibra pode fazer o corpo e as alças (junco com alças de junco), se houver o bastante.
        if(y&&(y!==x||O.design&&(CavernaUso.available(a,x))>=1.8)&&O.need(G[x].props,G[y].props))ins=[x,y];
      }
    }
    // Também pode imaginar uma instalação com o que tem.
    let device=null;
    // Quem tem tijolo em mãos tem mais motivo para imaginar o que fazer com ele (cfg.kilnPull=0 desliga).
    let kilnPull=0;
    if((s.cfg.kilnPull??1)>0){let fh=0;for(const k of have)if(G[k].props?.fired)fh+=CavernaUso.available(a,k);kilnPull=(s.cfg.kilnPull??1)*min(1,fh/2)}
    if(!ins||s.rng()<.4+.5*kilnPull){
      const cand=[];
      for(const [type,m] of Object.entries(DEVICES)){
        if(a.devKnow?.has(type)||type==='pote')continue;
        // #160: o canal entra no sorteio como os demais; antes era sobrescrito por qualquer outra instalação possível (moquém, forno...). cfg.tinkerDeviceFix=0 volta ao antigo.
        if(type==='canal'){if(s.econ.toolTier(a,'pick')>=1.6||s.econ.toolTier(a,'hoe')>=1.6){if(s.cfg.tinkerDeviceFix===0)device={type};else cand.push({type,mat:null})}continue}
        // O material pode estar na mão ou à vista: quem passa pelo brejo pode imaginar o que fazer com o junco.
        const k=have.find(k=>G[k].props&&m.need(G[k].props))||s.world.deposits?.find(d=>d.stock>.5&&G[d.res]?.props&&m.need(G[d.res].props)&&abs(d.x-a.x)<260&&dist(d,a)<260)?.res;
        if(k)cand.push({type,mat:k});
      }
      // Sorteia entre as instalações possíveis com o que se tem, em vez de sempre a primeira da lista (a forja vinha antes do forno).
      if(cand.length){
        const w=cand.map(c=>G[c.mat]?.props?.fired?(1+3*kilnPull)*(c.type==='celeiro'?2.5:1):1),tot=w.reduce((x,y)=>x+y,0);
        let r=s.rng()*tot,j=0;while(j<cand.length-1&&r>=w[j]){r-=w[j];j++}
        device=cand[j];
      }
    }
    if(!ins&&!device)return;
    // Operações de forma livre: a pessoa imagina um modelo ao acaso (bornal, cesto de costas...).
    const design=ins&&O.design?(O.dress?(typeof Oficios!=='undefined'?Oficios.pickGarment(s,a,GARMENTS):floor(s.rng()*GARMENTS.length)):floor(s.rng()*DESIGNS.length)):null;
    if(ins&&s.tech.byId.has(sig(op,ins,design))&&knows(a,s.tech.byId.get(sig(op,ins,design))))return;
    const site=(ins&&O.fire)?hearth(s,a,true):a.cave;
    if(ins&&O.fire&&typeof Knowledge!=='undefined'&&!Knowledge.canIgnite(s,a,site))return;
    // Quem vive com as mãos cheias tem mais motivo para imaginar algo em que carregar.
    const carryNeed=O.design?(needy?1:.6)*min(1.4,a.fullHands||0):0;
    const kilnIdea=device&&G[device.mat]?.props?.fired?1.8*kilnPull:0;
    const bakeIdea=kilnIdea+(op==='cozer'&&ins&&ins.length===1&&G[ins[0]].props?.P>=.5?1.6*(s.cfg.cozerIdea??1)*(.5+(a.curiosity||.6)):0);
    ctx.consider({kind:'tinker',site,op:ins?op:null,ins,device,design,t:.4},base*(2+.8*a.cul[5])+carryNeed+bakeIdea+drive*c.innovation*(.16+.5*max(0,inv+.25))*(.35+.65*max(leisure,(a.idleSpell||0)/6))-ctx.work(.4)-.4*ctx.travel(site)-.04);
  }
  function devicesOptions(s,a,ctx){
    const G=s.econ.GOODS,W=s.world;
    // Instalar o que se sabe fazer.
    for(const type of a.devKnow||[]){
      const m=DEVICES[type];
      let mat=null;
      const dbg=s.cfg.dbgInstall?((s.tech.dbg??=[]),r=>s.tech.dbg.push({f:s.frame,who:a.name,type,...r})):null;
      if(m.need){mat=s.econ.KEYS.find(k=>G[k].props&&m.need(G[k].props)&&(CavernaUso.available(a,k))>=m.amt);if(!mat){dbg?.({why:'sem material'});continue}}
      const plan=placeFor(s,a,type);if(!plan){dbg?.({why:'sem lugar'});continue}
      let worth=deviceWorth(s,a,type,plan,ctx);
      if(worth>0&&typeof Poupanca!=='undefined')worth+=Poupanca.bonus(s,a,type,ctx);
      if(worth<=0){dbg?.({why:'valor<=0',worth});continue}
      const net=worth-ctx.work(m.t)-(mat?m.amt*(ctx.V[mat]??.2)*.6:0)-ctx.travel(plan.site);
      dbg?.({why:'ofertada',worth:+worth.toFixed(2),work:+ctx.work(m.t).toFixed(2),mat:mat?+(m.amt*(ctx.V[mat]??.2)*.6).toFixed(2):0,travel:+ctx.travel(plan.site).toFixed(2),net:+net.toFixed(2)});
      ctx.consider({kind:'install',site:plan.site,type,mat,where:plan,t:m.t},net);
    }
    // Recolher o que as instalações produziram e consertar as que se desgastam.
    for(const d of s.tech.devices){
      if(d.dead)continue;
      const dd=dist(a,d);if(dd>650)continue;
      const r=d.type==='armadilha'?'m':d.type==='covo'||d.type==='cerco'?'p':null;
      if(r&&d.stock>.3&&ctx.free>.3){
        const acc=ctx.access(d),n=min(d.stock,ctx.free);
        ctx.consider({kind:'collect',site:d,r,t:.15,acc},acc.chance*ctx.gain(r,n)-ctx.work(.15)-ctx.travel(d)-acc.cost);
      }
      if(d.owner===a.id&&d.integrity<.45){
        const m=DEVICES[d.type],has=k=>(CavernaUso.available(a,k))>=m.amt*.4,mat=d.mat&&has(d.mat)?d.mat:(m.need?s.econ.KEYS.find(k=>G[k].props&&m.need(G[k].props)&&has(k))||null:null);
        if(m.need&&!mat)continue;
        // Consertar vale pelo que a instalação ainda vai render nos minutos de vida que ganha.
        let rv=.9*(1-d.integrity);
        if(r){const age=max(3,(s.frame-d.born)/FPM),rate=(d.trapped||0)/age,gained=min(12,(1-d.integrity)/max(.004,m.decay*(1.4-.6*min(1,(G[d.mat]?.props?.D)||.5))));rv=max(rv,min(3,rate*(ctx.V[r]??.5)*gained*.55))}
        ctx.consider({kind:'repair',site:d,mat,t:.4},rv-ctx.work(.4)-ctx.travel(d)-(mat?m.amt*.4*(ctx.V[mat]??.2)*.6:0));
      }
    }
  }
  function placeFor(s,a,type){
    const W=s.world;
    if(type==='pote')return typeof Pote!=='undefined'?Pote.place(s,a):null;
    if(type==='forno'||type==='celeiro'||type==='moquem'||type==='varal'||type==='forja'||type==='altoforno'){
      if(s.tech.devices.some(d=>!d.dead&&d.type===type&&d.home===a.cave))return null;
      if(type==='altoforno'&&!s.tech.devices.some(d=>!d.dead&&d.type==='forja'&&d.home===a.cave))return null;
      const off={forno:[-22,10],moquem:[2,-16],varal:[-4,22],celeiro:[24,10],forja:[-30,24],altoforno:[32,26]}[type];
      return {site:a.cave,x:a.cave.x+off[0],y:a.cave.y+off[1],home:a.cave};
    }
    if(type==='covo'||type==='cerco'){
      let best=null,bd=700;
      for(const d of W.deposits)if(d.res==='p'&&d.stock>d.max*.2&&s.tech.devices.filter(x=>!x.dead&&(x.type==='covo'||x.type==='cerco')&&x.dep===d).length<(type==='covo'?3:1)){const dd=dist(a,d);if(dd<bd){bd=dd;best=d}}
      return best?{site:best,x:best.x+(s.rng()-.5)*30,y:best.y+(s.rng()-.5)*14,dep:best}:null;
    }
    if(type==='armadilha'){
      let n=0;for(const x of W.animals)if(x.wild&&!x.dead&&x.species!=='lobo'&&dist(x,a.cave)<420)n++;
      if(n<1)return null;
      const ang=(a.id*1.7+s.frame*.01)%6.28,x=a.cave.x+Math.cos(ang)*140,y=a.cave.y+Math.sin(ang)*100;
      if(W.bank(x,y)<20)return null;
      return {site:{x,y,kind:'spot'},x,y,game:n};
    }
    if(type==='canal'){
      let best=null,bd=Infinity;
      for(const c of W.cells){
        if(!c.arable||c.canal)continue;
        const b=W.bank(c.x,c.y);if(b>230)continue;
        const d=dist(a,c)+(a.claims.has(c.uid)?-200:0)+b;
        if(d<bd){bd=d;best=c}
      }
      return best?{site:best,x:best.x,y:best.y,cell:best}:null;
    }
    return null;
  }
  function deviceWorth(s,a,type,plan,ctx){
    // Instalações rendem por muitos minutos: o valor futuro entra com desconto (.55), não só o do primeiro uso.
    const V=ctx.V,H=12;
    if(type==='armadilha')return min(4,.15*plan.game)*.22*1.4*V.m*H*.55;
    if(type==='covo')return .3*V.p*H*.55*min(1,plan.dep.stock/plan.dep.max+.3);
    if(type==='cerco')return .8*V.p*H*.3*min(1,plan.dep.stock/plan.dep.max+.2);
    if(type==='forno'){
      // O primeiro forno da vizinhança vale mais: os outros podem usar o fogo dele (cfg.kilnIdea=0 tira o acréscimo).
      const shared=s.tech.devices.some(d=>!d.dead&&d.type==='forno'&&dist(d,a.cave)<300);
      return (a.tech?.size?.6:0)+(ctx.hot?.8:0)+([...(a.tech||[])].some(id=>s.tech.byId.get(id)?.op==='panificar')?.8:0)+(shared?0:(s.cfg.kilnIdea??1)*(2.1+.9*(a.curiosity||.6)));
    }
    if(type==='moquem')return .3+.5*min(1,((CavernaUso.available(a,'m')+CavernaUso.available(a,'p'))||0)/4);
    if(type==='pote')return Pote.worth(s,a,ctx);
    if(type==='varal')return s.cfg.varal===0?0:.25+.45*min(1,((CavernaUso.available(a,'m')+CavernaUso.available(a,'p'))||0)/4);
    if(type==='celeiro')return .9*min(1,(ctx.food||0)/6)*(1+(a.rotLoss||0));
    if(type==='forja'||type==='altoforno'){
      // Vale para quem tem minério, conhece a fundição ou já quer peças de metal.
      const G=s.econ.GOODS,ore=['o','fe','ag','au'].reduce((v,k)=>v+CavernaUso.available(a,k),0);
      const knows=[...(a.tech||[])].some(id=>s.tech.byId.get(id)?.op==='fundir');
      const want=max(V.kf||0,V.pf||0,V.lf||0,V.am||0)*.6;
      // Quem já tem uma oficina compartilhada ao alcance (ferraria.js) tem pouco motivo para uma forja só sua.
      const smith=typeof Ferraria!=='undefined'&&Ferraria.near?.(s,a)?1:0;
      return (type==='forja'?1:.7)*(.2+.35*min(3,ore)+(knows?.8:0)+want)*(1+.3*(a.exp?.k||0)/(1+(a.exp?.k||0)))*(1-.7*smith);
    }
    if(type==='canal'){let n=0;for(const c of s.world.cells)if(c.arable&&dist(c,plan.cell)<80&&(a.claims.has(c.uid)||c.crop?.planter===a.id))n++;return .5*n*V.g}
    return 0;
  }
  // Replantar: árvores só voltam se alguém plantar. Quem planta passa a ter uma reivindicação forte sobre a árvore.
  function planting(s,a,ctx){
    const W=s.world,have={f:CavernaUso.available(a,'f'),w:CavernaUso.available(a,'w')};
    if(have.f<.4&&have.w<.6)return;
    let near={f:0,w:0},spot=null,sd=Infinity;
    for(const t of W.trees){
      const d=dist(t,a.cave);if(d>340)continue;
      if(!t.removed){near[t.type==='fruit'?'f':'w']+=1;continue}
      if(t.burning>0)continue;
      const c=W.cellAt(t.x,t.y);if(c.crop||c.fence>0)continue;
      if(W.caves.some(v=>abs(v.x-t.x)<36&&dist(v,t)<36)||W.funds.some(f=>f.built&&dist(f,t)<60))continue;
      const sc=d-(a.claims.has(t.uid)?120:0);
      if(sc<sd){sd=sc;spot=t}
    }
    if(!spot)return;
    const kind=have.f>=.4&&(near.f<near.w||have.w<.6)?'fruit':'wood';
    const scarce=kind==='fruit'?exp(-near.f/4):exp(-near.w/5);
    const V=ctx.V,base=(kind==='fruit'?V.f*1.4:V.w*1.1)*scarce*(.6+.5*(a.cul[3]+.2));
    ctx.consider({kind:'plantTree',site:spot,tree:kind,t:.35},base-ctx.work(.35)-ctx.travel(spot)-(kind==='fruit'?.4*V.f:.5*V.w)*.5);
  }
  function options(s,a,ctx){
    planting(s,a,ctx);
    deposits(s,a,ctx);
    process(s,a,ctx);
    tinker(s,a,ctx);
    devicesOptions(s,a,ctx);
  }
  // ---------- Execução ----------
  function finish(s,a,t){
    const m=s.acc,G=s.econ.GOODS,E=s.econ;
    if(t.kind==='extract'){
      const d=t.site;
      if(!E.contest(s,a,t))return 0;
      const n=min(d.stock,max(0,E.hand(a)-E.load(a.stock)),yieldOf(s,a,d,t.t,a.q||1)*(typeof Flores!=='undefined'?Flores.melMult(s,d):1));
      d.stock-=n;E.produce(s,a,t.r,n);
      if(typeof Seda!=='undefined')Seda.harvested(s,t.r,n);
      if(t.r==='i'&&typeof Cera!=='undefined')Cera.harvest(s,a,d,n);
      if(t.r==='p')a.fished=1;
      // Colmeias: as abelhas picam, a menos que haja fumaça (tocha).
      if(d.sting&&!E.toolTier(a,'torch')&&!(typeof Cera!=='undefined'&&Cera.fogoPerto(s,d))&&s.rng()<d.sting){a.energy=max(0,a.energy-6);a.detail+=' ';s.emit('attack',a.id,s.rng()<.3?a.name+' foi picad'+(a.sex==='f'?'a':'o')+' por abelhas.':'',3)}
      if(d.res==='p'&&d.stock<d.max*.35)for(const b of s.agents)if(b!==a&&(b.usage.get(d.uid)||0)>.3&&dist(b,d)<300&&s.rng()<.3)Social.record(s,b,'lowfish');
      a.usage.set(d.uid,(a.usage.get(d.uid)||0)*.9+1);a.lastObj=d;
      a.detail='Obteve '+fmt(n)+' de '+G[t.r].name+' em um '+Nature.DEPOSITS[d.res].name+'.';
      if(d.living&&d.stock<d.max*.12&&s.rng()<.15)s.emit('destroy',a.id,'O '+Nature.DEPOSITS[d.res].name+' perto de '+a.name+' está quase esgotado.',0,d.x,d.y);
      return n;
    }
    if(t.kind==='process'){
      if(typeof Moinho!=='undefined'&&!Moinho.allowed(s,a,t))return 0;
      if(!ForcaMotriz.valid(s,a,t))return 0;
      const r=t.recipe;
      if(t.site?.kind==='hearth'){if(t.site.dead||!t.site.lit)return 0;Fogueiras.used(s,a,t.site)}
      if(!r.ins.every((k,i)=>(CavernaUso.available(a,k))>=r.amt[i]*.5))return 0;
      if(t.fuel?.hearth){const h=t.site;if(h?.kind!=='hearth'||h.dead||!h.lit)return 0;h.fuel=max(0,h.fuel-t.fuel.amt*4)}
      if(t.fuel?.k){if((CavernaUso.available(a,t.fuel.k))<t.fuel.amt*.5)return 0;const x=E.use(a,t.fuel.k,t.fuel.amt);m.input[t.fuel.k]+=x;m.fuel=(m.fuel||0)+x*(G[t.fuel.k].props?.Q||1);if(t.fuel.kindle)Cuisine.lightUp(s,a,{site:t.site});if(typeof MineracaoCaverna!=='undefined')MineracaoCaverna.smoke(s,a,t.fuel.k,x)}
      // Objetos inteiros entram inteiros: sem a peça toda, não se faz.
      if(r.ins.some((k,i)=>E.unit(k)&&!r.keep.includes(i)&&(CavernaUso.available(a,k))<Math.ceil(r.amt[i]-1e-9)))return 0;
      const outUnit=E.unit(r.out);
      const scale=outUnit?1:min(t.batch||1,...r.ins.map((k,i)=>E.unit(k)?1:(CavernaUso.available(a,k))/r.amt[i]));
      for(let i=0;i<r.ins.length;i++){
        const k=r.ins[i];
        // Instrumento (pilão, vaso de fermentar): se é objeto, gasta-se a vida útil, não o estoque.
        if(r.keep.includes(i)&&E.unit(k)){E.wearUnit(a,k,.06);continue}
        const x=E.use(a,k,r.keep.includes(i)?.06*scale:E.unit(k)?Math.ceil(r.amt[i]-1e-9):r.amt[i]*scale);m.input[k]+=x;
        if(r.op==='fundir'&&i===1)m.fuel=(m.fuel||0)+x*(G[k].props?.Q||1);
      }
      const kiln=(r.fire&&kilnAt(s,t.site)?1.2:1)*((r.op==='defumar'||r.op==='secar')&&s.tech.devices.some(d=>!d.dead&&d.type==='moquem'&&d.home===a.cave)?1.4:1)*(r.op==='secar'&&s.cfg.varal!==0&&s.tech.devices.some(d=>!d.dead&&d.type==='varal'&&d.home===a.cave)?1.5*(1-.4*Math.max(0,((typeof Climate!=='undefined'&&Climate.at?Climate.at(s,a.cave.x,a.cave.y).rain:.4)-.45)/.55)):1);
      // Um objeto sai inteiro ou não sai; a habilidade dá a chance de dar certo.
      let n=outUnit?min(1,.55+.4*E.sk(a,'k')*kiln):r.y*scale*(.8+.35*E.sk(a,'k'))*kiln;
      n=E.produce(s,a,r.out,n*(typeof Moinho!=='undefined'?Moinho.yieldMul(s,t):1)*(typeof Moagem!=='undefined'&&!t.mill?Moagem.yieldMul(s,a,r):1));r.uses++;
      if(typeof Moagem!=='undefined'&&!t.mill)Moagem.finish(s,a,r,n,t.motive?.factor??1);
      if(typeof ContaHoras!=='undefined'&&ContaHoras.on(s)){const used=[];if(r.fire){const d=s.tech.devices.find(d=>!d.dead&&d.type==='forno'&&d.home===t.site);if(d)used.push(d)}if(r.op==='defumar'||r.op==='secar'){const d=s.tech.devices.find(d=>!d.dead&&d.type==='moquem'&&d.home===a.cave);if(d)used.push(d)}if(r.op==='secar'&&s.cfg.varal!==0){const d=s.tech.devices.find(d=>!d.dead&&d.type==='varal'&&d.home===a.cave);if(d)used.push(d)}for(const d of used)ContaHoras.capitalUse(s,a,d,'device',d.type)}
      ForcaMotriz.used(s,a,t);
      if(typeof Moinho!=='undefined')Moinho.finish(s,a,t,n);
      if(typeof MoinhoUso!=='undefined')MoinhoUso.done(s,a,t,n);
      if(typeof Seda!=='undefined')Seda.produced(s,r,n);
      a.exp.k=(a.exp.k||0)+.2;
      a.detail=outUnit?(n>=1?'Fez '+G[r.out].name+'.':'Tentou fazer '+G[r.out].name+', mas não deu certo.'):'Fez '+fmt(n)+' de '+G[r.out].name+'.';
      if(outUnit&&n>=1&&G[r.out].aff?.pack&&s.rng()<.5)s.emit('build',a.id,a.name+' fez '+(G[r.out].props?.gn?.[0]==='f'?'uma ':'um ')+G[r.out].name+'.',1);
      observe(s,a,r);
      if(typeof Racao!=='undefined')Racao.produced(s,r,n);
      return n;
    }
    if(t.kind==='tinker'){
      const c=s.cfg;
      if(t.ins&&OPS[t.op]?.fire&&typeof Knowledge!=='undefined'&&!Knowledge.canIgnite(s,a,t.site))return 0;
      // #160: a tarefa pode trazer experimento (ins) E ideia de instalação (device); antes o ramo ins retornava sempre e a ideia nunca era sorteada.
      // cfg.tinkerDeviceFix=0 volta ao antigo.
      const both=s.cfg.tinkerDeviceFix!==0;let rIns=0;
      if(t.ins){rIns=(()=>{
        const r0=s.tech.byId.get(sig(t.op,t.ins,t.design??null));
        const depth=1+max(...t.ins.map(k=>G[k].props?.depth||0));
        const neighbors=s.agents.filter(b=>b!==a&&dist(a,b)<260).reduce((v,b)=>v+(b.tech?.size||0),0);
        const base=clamp(.4*c.innovation*(a.curiosity||.6)*(1+.18*log1p(neighbors))/(1+.4*(depth-1)),.01,.85);
        const p=typeof Knowledge!=='undefined'?clamp(Knowledge.discovery(s,a,base),.001,.85):base;
        // Experimentar gasta parte do material, dê certo ou não.
        for(const k of t.ins){const x=E.use(a,k,.25);m.input[k]+=x}
        if(s.rng()<p){
          const r=r0||recipe(s,t.op,t.ins,a.id,false,t.design??null);
          if(!r){a.detail='Tentou algo novo, mas não deu em nada.';return 0}
          const fresh=!r0,wasLost=!!r.lostAt;
          revive(r);learn(s,a,r);
          if(fresh){
            s.tech.stats.inventions++;m.inventions=(m.inventions||0)+1;
            s.tech.log.push({frame:s.frame,who:a.id,name:G[r.out].name,op:t.op});if(s.tech.log.length>60)s.tech.log.shift();
            s.emit('build',a.id,a.name+' descobriu como fazer '+G[r.out].name+' ('+t.op+').',1);
          }else if(wasLost)s.emit('build',a.id,a.name+' redescobriu como fazer '+G[r.out].name+'.',1);
          else if(s.rng()<.25)s.emit('build',a.id,a.name+' aprendeu sozinho a fazer '+G[r.out].name+'.',0);
          a.learn.tinker=.8*(a.learn.tinker||0)+.2*.6;
          a.detail='Experimentou '+t.op+' com '+t.ins.map(k=>G[k].name).join(' e ')+' e descobriu '+G[r.out].name+'.';
          return 1;
        }
        a.detail='Experimentou '+t.op+' com '+t.ins.map(k=>G[k].name).join(' e ')+', sem resultado.';
        return 0;
      })();if(!(both&&t.device))return rIns}
      if(t.device){
        const p=clamp(.3*c.innovation*(a.curiosity||.6),.01,.6);
        if(s.rng()<p){
          (a.devKnow??=new Set()).add(t.device.type);
          if(typeof Descoberta!=='undefined')Descoberta.learned(s,a,'dev:'+t.device.type,'faisca');
          const first=!s.tech.known.has('dev:'+t.device.type);
          s.tech.known.set('dev:'+t.device.type,(s.tech.known.get('dev:'+t.device.type)||0)+1);
          if(first){s.tech.stats.inventions++;m.inventions=(m.inventions||0)+1;s.tech.log.push({frame:s.frame,who:a.id,name:DEVICES[t.device.type].name,op:'instalação'});
            s.emit('build',a.id,a.name+' imaginou um'+(t.device.type==='armadilha'?'a ':' ')+DEVICES[t.device.type].name+'.',1)}
          a.detail='Teve a ideia de fazer '+DEVICES[t.device.type].name+'.';
          return 1;
        }
        if(!rIns)a.detail='Pensou em novas formas de usar o que tem, sem chegar a nada.';
        return rIns;
      }
      return rIns;
    }
    if(t.kind==='install'){
      const M=DEVICES[t.type],pl=t.where;
      if(t.mat){if((CavernaUso.available(a,t.mat))<M.amt*.8)return 0;const x=E.use(a,t.mat,M.amt);m.input[t.mat]+=x}
      if(t.type==='canal'&&pl.cell.canal)return 0;
      const p=t.mat?G[t.mat].props:{D:.6};
      const d={uid:'D'+(s.tech.devSerial++),id:s.tech.devSerial,kind:'device',type:t.type,x:Math.round(pl.x),y:Math.round(pl.y),owner:a.id,mat:t.mat,
        eff:clamp(.6+.5*(p.F||p.D||.5),.5,1.5),integrity:1,stock:0,born:s.frame,home:pl.home||null,dep:pl.dep||null,cell:pl.cell||null,
        claims:new Map(),guards:new Set(),crew:0};
      s.tech.devices.push(d);s.register(d);if(typeof ContaHoras!=='undefined')ContaHoras.capitalBuild(s,a,'device',d.type,1);
      Social.claim(s,a,d,2);
      if(t.type==='canal'){
        for(const c of s.world.cells)if(c.arable&&dist(c,pl.cell)<80){c.canal=d.uid;c.irrig=(c.irrig||0)+.35*d.eff;c.fert+=.35*d.eff}
      }
      s.tech.stats.devices++;m.devicesBuilt=(m.devicesBuilt||0)+1;
      s.emit('build',a.id,a.name+' construiu '+(t.type==='armadilha'||t.type==='canal'?'uma ':'um ')+M.name+'.',1,d.x,d.y);
      a.detail='Construiu '+M.name+'.';
      for(const b of s.agents)if(b!==a&&dist(a,b)<120&&!b.devKnow?.has(t.type)&&s.rng()<.15*(s.cfg.innovation||1)){(b.devKnow??=new Set()).add(t.type);if(typeof Descoberta!=='undefined')Descoberta.learned(s,b,'dev:'+t.type,'observacao');s.tech.stats.diffused++}
      return 1;
    }
    if(t.kind==='plantTree'){
      const tr=t.site;if(!tr.removed){a.detail='Alguém já tinha replantado ali.';return 0}
      const k=t.tree==='fruit'?'f':'w',x=E.use(a,k,t.tree==='fruit'?.4:.6);m.input[k]+=x;
      if(x<.2)return 0;
      tr.removed=false;tr.burnt=false;tr.type=t.tree;tr.max=t.tree==='fruit'?7:8;tr.stock=0;tr.regrow=Math.ceil(16*FPM/(s.cfg.growth||1));tr.planter=a.id;if(typeof Criacao!=='undefined')Criacao.muda(s,a,tr);
      Social.claim(s,a,tr,1.6);
      m.replanted=(m.replanted||0)+1;
      if(s.rng()<.15)s.emit('plant',a.id,a.name+' plantou '+(t.tree==='fruit'?'uma árvore frutífera':'uma árvore')+'.',1,tr.x,tr.y);
      a.detail='Plantou uma muda de '+(t.tree==='fruit'?'árvore frutífera':'árvore')+'. Vai levar um tempo para crescer.';
      return 1;
    }
    if(t.kind==='collect'){
      const d=t.site;if(d.dead)return 0;
      if(!E.contest(s,a,t))return 0;
      const n=min(d.stock,max(0,E.hand(a)-E.load(a.stock)));if(n>0&&typeof ContaHoras!=='undefined'){ContaHoras.capitalUse(s,a,d,'device',d.type,n/d.stock);ContaHoras.collected(s,a,t.r,n)}d.stock-=n;
      a.stock[t.r]+=n;
      if(d.owner!==a.id)s.acc.flows.raid+=0;
      a.lastObj=d;
      a.detail='Recolheu '+fmt(n)+' de '+G[t.r].name+' '+(t.r==='p'?'do '+DEVICES[d.type].name+'.':'da armadilha.');
      return n;
    }
    if(t.kind==='repair'){
      const d=t.site;if(d.dead)return 0;
      if(t.mat){const x=E.use(a,t.mat,DEVICES[d.type].amt*.4);m.input[t.mat]+=x}
      if(typeof ContaHoras!=='undefined')ContaHoras.capitalBuild(s,a,'device',d.type,max(0,1-d.integrity));d.integrity=1;a.detail='Consertou '+DEVICES[d.type].name+'.';
      return 1;
    }
    return 0;
  }
  // Quem vê alguém fazendo pode aprender. Segredos de ofício reduzem isso.
  function observe(s,a,r){
    for(const b of s.agents){
      if(b===a||!b.adult&&b.age<5||knows(b,r))continue;
      const d=dist(a,b);if(d>110)continue;
      if(b.task?.kind==='sleep')continue;
      const secret=typeof Polity!=='undefined'&&Polity.secretFrom?Polity.secretFrom(s,a,b,r):0;
      const tie=a.ties?.get(b.id)||0;
      const p=.035*(s.cfg.innovation||1)*(1+min(2,tie))*(1-Life.estrangement(a,b))*(1-.85*secret)*(b.adult?1:1.6)*(.5+.5*Lang.intel(a,b));
      if(s.rng()<p){learn(s,b,r,a);if(s.rng()<.12)s.emit('trade',b.id,b.name+' aprendeu a fazer '+s.econ.GOODS[r.out].name+' vendo '+a.name+'.',0)}
    }
  }
  // Ensinar diretamente (acordos de ensino, crianças).
  function teach(s,from,to,pick='any'){
    if(typeof Knowledge!=='undefined'&&!Knowledge.canTeach(s,from,to))return null;
    if(!from.tech?.size)return null;
    const list=[...from.tech].map(id=>s.tech.byId.get(id)).filter(r=>r&&!knows(to,r));
    if(!list.length)return null;
    const r=pick==='best'?list.sort((x,y)=>(s.tech.worth[y.out]||0)-(s.tech.worth[x.out]||0))[0]:list[floor(s.rng()*list.length)];
    learn(s,to,r,from,false,'ensino');
    return r;
  }
  // ---------- Ciclo: natureza, instalações e medidas ----------
  function every10(s){
    const W=s.world;
    const gone=[];
    Nature.regrow(W,s.cfg.growth*(s.cfg.ecology??1),10/FPM,gone);
    for(const d of gone){s.tech.stats.collapses=(s.tech.stats.collapses||0)+1;s.acc.collapses=(s.acc.collapses||0)+1;
      s.emit('destroy',null,'Os peixes de um cardume '+(d.water==='rio'?'do rio':'da '+d.water)+' acabaram: pescaram mais do que o cardume conseguia repor.',0,d.x,d.y)}
  }
  // Uma instalação pode continuar um lote de uma técnica que seu dono já praticou.
  function processBatch(s,d,m){
    const owner=s.all[d.owner],home=d.home;
    if(!home||!owner||owner.dead||owner.cave!==home||home.abandoned)return;
    for(const id of owner.tech||[]){
      const r=s.tech.byId.get(id);
      if(!r||!r.uses||r.ins.length!==1||s.econ.unit(r.out))continue;
      const suitable=d.type==='forno'?r.op==='panificar':['secar','defumar'].includes(r.op);
      if(!suitable)continue;
      const k=r.ins[0],bag=home.stock;
      if(s.econ.unit(k)||bag[k]<2*r.amt[0]||bag[r.out]>=2)continue;
      const fuel=r.fire?fuelFor(s,owner,r.heat,home):null;
      if(r.fire&&(!fuel||s.econ.unit(fuel.k)||bag[fuel.k]<fuel.amt+(fuel.k===k?r.amt[0]:0)))continue;
      const out=r.y*min(1,d.eff);
      if(s.econ.quantity(bag)-r.amt[0]+out>Economy.CAVE_CAP[home.level]+(home.store?.cap||0)+(home.silo?Economy.SILO_CAP:0))continue;
      bag[k]-=r.amt[0];m.input[k]+=r.amt[0];
      if(fuel){bag[fuel.k]-=fuel.amt;m.input[fuel.k]+=fuel.amt}
      bag[r.out]+=out;m.produced[r.out]+=out;
      m.batchOutput=(m.batchOutput||0)+out;
      return;
    }
  }
  function minute(s,m){
    const W=s.world,G=s.econ.GOODS;
    // Solo: plantar esgota; o pousio recupera; cinzas e esterco fertilizam.
    for(const c of W.cells){
      if(!c.arable)continue;
      if(!c.crop&&c.fert<c.base+(c.irrig||0))c.fert=min(c.base+(c.irrig||0),c.fert+.018*c.base*(s.cfg.ecology??1));
    }
    // Instalações: produzem sozinhas e se desgastam (entropia).
    for(const d of s.tech.devices){
      if(d.dead)continue;
      const M=DEVICES[d.type];
      const antesConta=d.integrity;d.integrity-=M.decay*(1.4-.6*min(1,(G[d.mat]?.props?.D)||.5));if(typeof ContaHoras!=='undefined')ContaHoras.capitalWear(s,d,max(0,antesConta-max(0,d.integrity)));
      if(d.integrity<=0){
        d.dead=true;if(d.stock>0){s.acc.lost[d.type==='armadilha'?'m':'p']+=d.stock;d.stock=0}
        if(d.type==='canal')for(const c of W.cells)if(c.canal===d.uid){c.canal=null;c.fert=max(.12,c.fert-(c.irrig||0));c.base=c.base;c.irrig=0}
        s.emit('destroy',null,'Um'+(d.type==='armadilha'||d.type==='canal'?'a ':' ')+M.name+(s.all[d.owner]?' de '+s.all[d.owner].name:'')+' desmoronou.',0,d.x,d.y);
        continue;
      }
      if(d.integrity<.25)continue;
      if(s.cfg.batchProcessing!==0&&(d.type==='moquem'||d.type==='forno'))processBatch(s,d,m);
      if(d.type==='armadilha'){
        let prey=null,pd=230;
        for(const n of W.animals)if(n.wild&&!n.dead&&n.species!=='lobo'){const dd=dist(n,d);if(dd<pd){pd=dd;prey=n}}
        if(prey&&d.stock<4&&s.rng()<.22*d.eff){prey.dead=true;prey.cause='armadilha';const x=min(prey.meat*.7,4-d.stock);d.stock+=x;m.produced.m+=x;d.trapped=(d.trapped||0)+x;m.automated=(m.automated||0)+x}
        // Carne parada na armadilha estraga.
        const lost=d.stock*.05;d.stock-=lost;m.spoiledBag.m+=lost;m.produced.m+=0;
      }else if(d.type==='covo'||d.type==='cerco'){
        const dep=d.dep,rate=d.type==='cerco'?1.1:.45,cap=d.type==='cerco'?10:6;
        if(dep&&d.stock<cap&&(typeof Sombra==='undefined'||Sombra.armadilhaAberta(s,d))){const x=min(dep.stock*(d.type==='cerco'?.16:.08),rate*d.eff*Math.pow(clamp(dep.stock/dep.max,.02,1),.5),cap-d.stock);dep.stock-=x;d.stock+=x;d.trapped=(d.trapped||0)+x;m.produced.p+=x;m.automated=(m.automated||0)+x}
        const lost=d.stock*.04;d.stock-=lost;m.spoiledBag.p+=lost;
      }
    }
    // Quem passa perto de uma instalação pode entender como ela funciona e copiá-la.
    for(const d of s.tech.devices){
      if(d.dead||d.type==='canal')continue;
      for(const b of s.agents)if(b.adult&&!b.devKnow?.has(d.type)&&abs(b.x-d.x)<70&&dist(b,d)<70&&s.rng()<.05*(s.cfg.innovation||1)*(.6+.4*(b.curiosity||.6))){(b.devKnow??=new Set()).add(d.type);if(typeof Descoberta!=='undefined')Descoberta.learned(s,b,'dev:'+d.type,'observacao');s.tech.stats.diffused++}
    }
    // Valor médio de cada bem, que dá o valor de opção dos insumos.
    for(const k of s.econ.KEYS){
      if(!G[k].derived&&!['a','j','o','l','p'].includes(k))continue;
      let sum=0,n=0;
      for(const a of s.agents){if(!a.adult)continue;const V=a.lastV;if(V&&V[k]!=null){sum+=V[k];n++}}
      if(n)s.tech.worth[k]=.7*(s.tech.worth[k]??sum/n)+.3*sum/n;
    }
    // Conhecimento vivo: técnicas distintas conhecidas por alguém vivo.
    const live=new Set();for(const a of s.agents)if(a.tech)for(const id of a.tech)live.add(id);
    for(const r of s.tech.recipes)if(r.manualOnly&&r.known===0&&!(typeof Registro!=='undefined'&&Registro.hasManual?.(s,r.id)))markLost(s,r);
    m.techKnown=live.size;m.techWritten=s.tech.recipes.filter(r=>r.manualOnly).length;m.techTotal=s.tech.recipes.length;
    m.devices=s.tech.devices.filter(d=>!d.dead).length;
    m.goodsKinds=s.econ.KEYS.length;
    entropy(s,m);
  }
  // Contas de energia e de ordem.
  function entropy(s,m){
    const G=s.econ.GOODS,W=s.world;
    let gotE=0,gotQ=0,diss=0;
    for(const k of s.econ.KEYS){
      const p=G[k].props||{},E=p.E||0,Q=p.Q||0;
      if(!G[k].derived){gotE+=(m.produced[k]||0)*E;gotQ+=(m.produced[k]||0)*Q}
      diss+=((m.eaten[k]||0)+(m.spoiledBag[k]||0)+(m.lost[k]||0))*E;
    }
    diss+=(m.fuel||0)+(m.burned||0)*.5;
    m.energyIn=gotE+gotQ;m.dissipated=diss;
    // Ordem acumulada: bens duráveis, instalações e construções.
    let order=0;
    const t=m.totals||{};
    for(const k of s.econ.KEYS){const g=G[k],p=g.props||{};if((p.E||0)>0)continue;order+=(t[k]||0)*((p.D||0)*.6+(g.tools||g.tool?.8:0)+((p.C||0)*.4))}
    for(const d of s.tech.devices)if(!d.dead)order+=4*d.integrity;
    for(const c of W.caves)order+=2.5*(c.level||0)+(c.hut?2:0);
    for(const f of W.funds)if(f.built)order+=8+5*(f.shelter||0)+2*(f.level||0);
    m.order=order;
    // Capital ecológico: o quanto da natureza ainda está de pé (0 a 1).
    const trees=W.trees.reduce((v,x)=>v+(x.regrow>0?0:x.stock/x.max),0)/max(1,W.trees.length);
    const living=W.deposits.filter(d=>d.living);const dep=living.reduce((v,d)=>v+d.stock/d.max,0)/max(1,living.length);
    const wild=W.animals.filter(n=>n.wild&&!n.dead&&n.species!=='lobo').length/max(1,Object.entries(W.targets).filter(([k])=>k!=='lobo').reduce((v,[,x])=>v+x,0));
    const ar=W.cells.filter(c=>c.arable&&c.base>0);const soil=ar.reduce((v,c)=>v+min(1.3,c.fert/c.base),0)/max(1,ar.length);
    m.eco=(trees+dep+min(1.2,wild)+min(1.2,soil))/4;
    m.ecoParts={trees,dep,wild,soil};
  }
  // Armazenamento: recipientes e celeiros reduzem a perda e ampliam o espaço.
  function storeOf(s,site){
    const G=s.econ.GOODS;let c=0,pottery=0;
    for(const k of s.econ.KEYS){const A=G[k].aff;if(A?.store){const n=min(6,site.stock[k]||0)*A.store;c+=n;if(G[k].props?.fired)pottery+=n}}
    const granary=s.tech?.devices.some(d=>!d.dead&&d.type==='celeiro'&&d.home===site);
    let rot=clamp(1-.12*min(4,c),.4,1)*(granary?.4:1);
    if(s.cfg.preservationChain!==0&&pottery>0){
      const food=s.econ.FOOD.reduce((n,k)=>n+(site.stock[k]||0),0);
      const covered=min(1,6*min(4,pottery)/max(.01,food));
      rot*=1-.7*covered;
    }
    if(typeof Pote!=='undefined')rot*=Pote.keep(s,site);
    return {cap:6*min(4,c)+(granary?30:0),rot};
  }
  function describe(s,d){
    const M=DEVICES[d.type],o=s.all[d.owner];
    return {title:M.name[0].toUpperCase()+M.name.slice(1),owner:o?o.name:'—',integrity:d.integrity,stock:d.stock,type:d.type,mat:d.mat?s.econ.GOODS[d.mat]?.name:null};
  }
  function label(s,a,t){
    const G=s.econ.GOODS;
    switch(t.kind){
      case 'extract':return [{a:'Tirando argila',j:'Cortando junco',p:'Pescando',o:'Extraindo minério',l:'Recolhendo sal',g:'Colhendo trigo selvagem'}[t.r]||'Extraindo','stone'];
      case 'process':return ['Fazendo '+G[t.recipe.out].name,'tool'];
      case 'tinker':return ['Experimentando combinações','tool'];
      case 'plantTree':return ['Plantando uma muda','plant'];
      case 'install':return ['Construindo '+DEVICES[t.type].name,'build'];
      case 'collect':return ['Recolhendo '+(t.r==='p'?'peixes do '+DEVICES[t.site.type].name:'a caça da armadilha'),'take'];
      case 'repair':return ['Consertando '+DEVICES[t.site.type].name,'build'];
    }
    return null;
  }
  const fmt=x=>x.toFixed(1).replace('.',',');
  // Ignição (SPEC §26.2/§26.4, #65). Acender um fogo novo é uma tentativa que pode falhar. O método é o melhor ao alcance:
  // brasa (fogo ou brasa guardada por perto), pederneira (pedra à mão; sem o saber lascar, só em estado zero não vale) ou fricção de madeira.
  // Acelerante vem das propriedades do bem, sem lista: bebida fermentada (brew) pesa .8 ("álcool"), folha/junco seco com poder de queima pesa .4.
  // Resina e óleo de gordura não existem como bens neste motor e ficam de fora. fireSkill (0..1) cresce a cada fogo aceso e eleva a chance.
  // cfg.fireSkill=0 desliga (acender sempre dá certo, como antes).
  function accelOf(p){if(!p)return 0;if(p.brew)return .8;if(p.dried&&(p.Q||0)>=.3&&!(p.E>0))return .4;return 0}
  function ignite(s,a,site){
    const T=s.tot??={};
    if(s.cfg.fireSkill===0||!a)return {ok:true,method:'livre',accel:0};
    const E=s.econ,G=E.GOODS,at=site||a.cave,sk=a.fireSkill||0;
    const brasa=(typeof AncestralFire!=='undefined'&&AncestralFire.canRestore(s,a,at))||(a.emberUntil||0)>s.frame||(s.hearths||[]).some(h=>!h.dead&&h.lit&&dist(h,at)<120)||(s.fires||[]).some(t=>dist(t,at)<100);
    const stone=CavernaUso.available(a,'s')>=.2&&(s.cfg.knowledgeZero!==1||a.flintKnapping);
    const method=brasa?'brasa':stone?'pederneira':'fricção',base=brasa?.95:stone?.78:.5;
    let best=null,bv=0;
    for(const k of E.KEYS){const v=accelOf(G[k]?.props);if(v>bv&&CavernaUso.available(a,k)>=.1){bv=v;best=k}}
    if(best&&method!=='brasa'){const x=E.use(a,best,.1);s.acc.input[best]=(s.acc.input[best]||0)+x;T.igniteAccel=(T.igniteAccel||0)+1}else bv=0;
    const p=clamp(base+.25*sk+.3*bv,.05,.99),ok=s.rng()<p;
    T['ignite_'+method+(ok?'_ok':'_fail')]=(T['ignite_'+method+(ok?'_ok':'_fail')]||0)+1;
    if(ok)a.fireSkill=min(1,sk+.04*(1-sk)+.01);else a.fireSkill=min(1,sk+.01);
    return {ok,method,accel:bv,p};
  }
  return {accelOf,ignite,init,options,finish,label,minute,every10,value,inputWorth,storeOf,forget,teach,learn,knows,describe,afford,rotOf,mealCook,
    OPS,DEVICES,BASE,SLOTS,hearth,kilnAt,DESIGNS,GARMENTS,bestAff,recipe};
})();
