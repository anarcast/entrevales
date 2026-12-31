/* Cenarios iniciais: pessoas, recursos, saberes e costumes. Nenhum regime pronto. */
const CenariosMenu=(()=>{
  'use strict';
  const list=[
  {
    "id": "free",
    "name": "Sem normas iniciais"
  },
  {
    "id": "aid",
    "name": "Normas de ajuda mútua"
  },
  {
    "id": "share",
    "name": "Normas de contribuição e partilha"
  },
  {
    "id": "scarce",
    "name": "Escassez de alimento e madeira"
  },
  {
    "id": "property",
    "name": "Respeito a reivindicações e repasses"
  },
  {
    "id": "market",
    "name": "Normas de honra e troca"
  },
  {
    "id": "chief",
    "name": "Tributo e defesa entre grupos"
  },
  {
    "id": "clans",
    "name": "Dois povos com costumes diferentes"
  },
  {
    "id": "lineage",
    "name": "Uniões, parentesco e cuidado"
  },
  {
    "id": "drought",
    "name": "Clima severo e escassez"
  },
  {
    "id": "commons",
    "name": "Normas de fundo e pastagens"
  },
  {
    "id": "frontier",
    "name": "Grupos de fronteira com rixas"
  },
  {
    "id": "raidprobe",
    "name": "Margens com reservas desiguais"
  },
  {
    "id": "trade",
    "name": "Mercadores, artesãos e agricultores"
  },
  {
    "id": "war",
    "name": "Povos em rixa e mediadores"
  },
  {
    "id": "island",
    "name": "Vale pequeno e recursos escassos"
  },
  {
    "id": "cidade",
    "name": "Cidade cheia"
  }
];
  function apply(cfg,id,base){
    if(!list.some(x=>x.id===id))return false;
        const seed=cfg.seed;for(const k of Object.keys(cfg))delete cfg[k];Object.assign(cfg,JSON.parse(JSON.stringify(base)),{seed});
        cfg.profiles=[];cfg.spawns=[];
        cfg.scarcityF=id==='scarce'?.8:base.scarcityF;
        cfg.scarcityW=id==='scarce'?.75:base.scarcityW;
        cfg.terms=[];
        cfg.contribution=id==='share'?.35:0;
        cfg.reciprocity=id==='aid'?.25:0;
        cfg.protection=0;
        for(const k of ['pressure','gossip','punishment','fertility'])cfg[k]=base[k];
        cfg.groups=[];
        if(id==='property'){cfg.population=54;cfg.funds=5;cfg.mapSize=2.5;cfg.terms=[{when:'always',action:'respect',resource:'all',fund:-1,frac:0},{when:'always',action:'rent',resource:'all',fund:-1,frac:.2},{when:'always',action:'replant',resource:'all',fund:-1,frac:0}];cfg.pressure=1.3;cfg.fertility=1.3;cfg.scarcityF=.6;cfg.groups=[{name:'Grupo das terras',share:.45,culture:[.55,.55,.45,.45,.75,.35],terms:[{action:'respect',resource:'all',frac:0},{action:'rent',resource:'all',frac:.18}]},{name:'Lavradores',share:.4,culture:[.65,.35,.7,.6,.55,.3],terms:[{action:'replant',resource:'all',frac:0}]}]}
        if(id==='market'){cfg.population=56;cfg.funds=6;cfg.mapSize=2.7;cfg.gossip=1.6;cfg.punishment=1.4;cfg.institutions=1.25;cfg.terms=[{when:'always',action:'honor',resource:'all',fund:-1,frac:0},{when:'always',action:'report',resource:'all',fund:-1,frac:0},{when:'always',action:'market',resource:'all',fund:-1,frac:0}];cfg.groups=[{name:'Feirantes',share:.32,culture:[.5,.45,.6,.55,.5,.85],terms:[{action:'honor',resource:'all',frac:0},{action:'report',resource:'all',frac:0}]},{name:'Artesãos',share:.34,culture:[.4,.65,.5,.75,.45,.65],terms:[{action:'secret',resource:'all',frac:0}]},{name:'Produtores',share:.34,culture:[.7,.4,.65,.35,.7,.4],terms:[{action:'give',resource:'food',frac:.1}]}]}
        if(id==='chief'){cfg.population=58;cfg.funds=5;cfg.pressure=1.3;cfg.institutions=1.3;cfg.contribution=.15;cfg.groups=[{name:'Grupo central',share:.2,culture:[.6,.55,.5,.45,.75,.45],terms:[{action:'tribute',resource:'all',frac:.12},{action:'defend',resource:'all',frac:0}]},{name:'Aldeias do entorno',share:.68,culture:[.55,.5,.65,.5,.55,.35],terms:[{action:'tribute',resource:'all',frac:.1},{action:'peace',resource:'all',frac:0}]}];cfg.terms=[{when:'always',action:'tribute',resource:'all',fund:-1,frac:.12},{when:'always',action:'boycott',resource:'all',fund:-1,frac:0},{when:'always',action:'defend',resource:'all',fund:-1,frac:0}]}
        if(id==='aid'){cfg.population=52;cfg.funds=7;cfg.collective=1.2;cfg.reciprocity=.35;cfg.terms=[{when:'need',action:'aid',resource:'all',fund:-1,frac:.22},{when:'safe',action:'give',resource:'food',fund:-1,frac:.12}];cfg.groups=[{name:'Vizinhos do Vale',share:.65,culture:[.7,.4,.8,.55,.6,.3],terms:[{action:'aid',resource:'all',frac:.2},{action:'care',resource:'all',frac:.15}]}]}
        if(id==='share'){cfg.population=60;cfg.funds=8;cfg.collective=1.3;cfg.contribution=.3;cfg.reciprocity=.35;cfg.terms=[{when:'low',action:'deposit',resource:'food',fund:-1,frac:.2},{when:'need',action:'give',resource:'food',fund:-1,frac:.18},{when:'always',action:'guard',resource:'all',fund:-1,frac:.08}];cfg.groups=[{name:'Comunidade da Clareira',share:.7,culture:[.75,.35,.8,.5,.6,.3],terms:[{action:'deposit',resource:'food',frac:.15},{action:'build',resource:'all',frac:0}]}]}
        if(id==='free'){cfg.population=48;cfg.funds=6;cfg.contribution=0;cfg.reciprocity=0;cfg.groups=[];cfg.terms=[]}
        if(id==='drought'){cfg.population=56;cfg.funds=4;cfg.mapSize=2.8;cfg.scarcityF=.82;cfg.scarcityW=.42;cfg.fertility=.7;cfg.growth=.85;cfg.climate=1.35;cfg.disease=1.15;cfg.pressure=1.35;cfg.groups=[{name:'Gente do Rio',share:.42,culture:[.8,.35,.75,.5,.6,.25],terms:[{action:'aid',resource:'all',frac:.22}]},{name:'Povo da Serra',share:.36,culture:[.35,.7,.45,.65,.4,.55],terms:[{action:'peace',resource:'all',frac:0},{action:'give',resource:'food',frac:.12}]}]}
        if(id==='commons'){cfg.population=60;cfg.funds=8;cfg.mapSize=2.5;cfg.scarcityF=.38;cfg.scarcityW=.5;cfg.collective=1.35;cfg.institutions=1.4;cfg.contribution=.18;cfg.reciprocity=.2;cfg.terms=[{when:'low',action:'deposit',resource:'food',fund:-1,frac:.16},{when:'always',action:'guard',resource:'all',fund:-1,frac:.08},{when:'always',action:'quota',resource:'all',fund:-1,frac:0},{when:'always',action:'build',resource:'all',fund:-1,frac:0}];cfg.groups=[{name:'Moradores do Vale',share:.68,culture:[.72,.4,.72,.55,.62,.35],terms:[{action:'deposit',resource:'food',frac:.12},{action:'build',resource:'all',frac:0}]}]}
        if(id==='raidprobe'){cfg.population=48;cfg.funds=4;cfg.mapSize=1.4;cfg.scarcityF=.78;cfg.scarcityW=.5;cfg.growth=.7;cfg.war=2;cfg.pressure=1.1;cfg.punishment=.9;cfg.raidOpp=1.5;cfg.languages=2;cfg.wild=.65}
        if(id==='frontier'){cfg.population=64;cfg.funds=5;cfg.mapSize=3;cfg.scarcityF=.55;cfg.wild=1.3;cfg.docile=.8;cfg.pressure=1.35;cfg.protection=.3;cfg.war=1.35;cfg.groups=[{name:'Povo do Leste',share:.42,culture:[.3,.8,.4,.6,.35,.55],terms:[{action:'defend',resource:'all',frac:0},{action:'peace',resource:'all',frac:0}]},{name:'Povo do Oeste',share:.42,culture:[.65,.35,.7,.4,.65,.3],terms:[{action:'defend',resource:'all',frac:0},{action:'respect',resource:'all',frac:0}]}]}
        if(id==='trade'){cfg.population=54;cfg.funds=6;cfg.mapSize=2.8;cfg.scarcityF=.32;cfg.scarcityW=.38;cfg.gossip=1.35;cfg.learning=1.3;cfg.trail=105;cfg.terms=[{when:'always',action:'honor',resource:'all',fund:-1,frac:0},{when:'always',action:'report',resource:'all',fund:-1,frac:0},{when:'always',action:'market',resource:'all',fund:-1,frac:0}];cfg.groups=[{name:'Mercadores do Rio',share:.36,culture:[.55,.45,.6,.55,.55,.8],terms:[{action:'honor',resource:'all',frac:0}]},{name:'Artesãos da Mata',share:.34,culture:[.4,.65,.5,.7,.5,.6],terms:[{action:'secret',resource:'all',frac:0}]},{name:'Agricultores',share:.3,culture:[.7,.4,.65,.35,.7,.35],terms:[{action:'give',resource:'food',frac:.1}]}]}
        if(id==='war'){cfg.population=60;cfg.funds=4;cfg.mapSize=2.7;cfg.scarcityF=.62;cfg.pressure=1.4;cfg.war=1.7;cfg.protection=.35;cfg.punishment=1.3;cfg.groups=[{name:'Povo do Norte',share:.42,culture:[.35,.75,.5,.65,.35,.4],terms:[{action:'defend',resource:'all',frac:0},{action:'avenge',resource:'all',frac:0}]},{name:'Povo do Sul',share:.42,culture:[.42,.72,.45,.6,.4,.38],terms:[{action:'defend',resource:'all',frac:0},{action:'wergeld',resource:'all',frac:0}]}];cfg.terms=[{when:'always',action:'peace',resource:'all',fund:-1,frac:0},{when:'always',action:'wergeld',resource:'all',fund:-1,frac:0}]}
        if(id==='island'){cfg.population=34;cfg.funds=3;cfg.mapSize=1.5;cfg.scarcityF=.62;cfg.scarcityW=.68;cfg.scarcityS=.75;cfg.trail=45;cfg.languages=1;cfg.langDrift=.65;cfg.climate=1.25;cfg.ecology=1.2;cfg.groups=[{name:'Comunidade do Vale',share:.72,culture:[.75,.3,.8,.55,.7,.25],terms:[{action:'aid',resource:'all',frac:.2},{action:'endogamy',resource:'all',frac:0},{action:'build',resource:'all',frac:0}]}]}
        if(id==='cidade'){cfg.population=96;cfg.funds=6;cfg.mapSize=1.5;cfg.scarcityF=.3;cfg.scarcityW=.3;cfg.gossip=1.4} // muita gente em pouco chão; nenhum prédio pronto
        if(id==='clans')cfg.groups=[
          {name:'Povo das Conchas',share:.4,culture:[.9,.2,.85,.6,.5,.2],terms:[{action:'ritual',resource:'all',frac:0},{action:'build',resource:'all',frac:0},{action:'deposit',resource:'food',frac:.15}]},
          {name:'Gente do Fogo',share:.4,culture:[.15,.9,.4,.3,.4,.35],terms:[{action:'burn',resource:'all',frac:0},{action:'peace',resource:'all',frac:0}]}];
        if(id==='lineage')cfg.groups=[
          {name:'Os Leais',share:.5,culture:[.4,.5,.5,.4,.9,.15],terms:[{action:'exclusive',resource:'all',frac:0},{action:'endogamy',resource:'all',frac:0},{action:'care',resource:'all',frac:.2},{action:'tribute',resource:'all',frac:.1}]},
          {name:'Os Abertos',share:.3,culture:[.5,.4,.6,.7,.2,.9],terms:[{action:'aid',resource:'all',frac:.2}]}];
        // Perfis de conduta (traços iniciais de cada pessoa) + regras de partida: a marca das condições iniciais (regras.js, cfg.imprint).
        // Mistura completa de partida por cenário: perfis de agentes (traços), regras gerais (inclusive com condição e por ofício), grupos com costumes e viés próprio.
        {
          const P=(name,share,coop,fraud,loyal,copy,trade,claim)=>({name,share,coop,fraud,loyal,copy,trade,claim});
          const T=(action,extra={})=>({when:'always',action,resource:'all',fund:-1,frac:0,...extra});
          const G=(name,share,culture,terms,extra={})=>({name,share,culture,terms,...extra});
          const CR=k=>({join:'all',items:[{f:'oficio',arg:k,cmp:'==',v:1}]}),ATK={join:'all',items:[{f:'ataque',cmp:'==',v:1}]},HUNGRY={join:'all',items:[{f:'famintos',cmp:'>=',v:1}]},
            NIGHT={join:'all',items:[{f:'noite',cmp:'==',v:1}]},POOR={join:'all',items:[{f:'comida',cmp:'<',v:3},{f:'filhos',cmp:'>=',v:1}]};
          const g=i=>cfg.groups[i];
          const X={
            free:()=>{cfg.profiles=[P('Solidários',.3,.75,.15,.5,.5,.4,.3),P('Independentes',.4,.4,.5,.4,.3,.5,.6),P('Oportunistas',.2,.15,.8,.2,.3,.6,.8),P('Imitadores',.1,.5,.4,.5,.95,.5,.4)]},
            aid:()=>{cfg.profiles=[P('Cooperativos',.45,.9,.05,.85,.6,.3,.2),P('Cautelosos',.3,.5,.3,.7,.5,.4,.4),P('Mercadores',.15,.4,.3,.6,.8,.95,.7),P('Oportunistas',.1,.15,.8,.2,.3,.6,.8)];
              cfg.terms.push(T('nosteal'),T('noassault'),T('report'),T('care',{frac:.1,cond:POOR}));
              g(0).terms.push(T('honor'),T('ritual'));g(0).fraud=.3;
              cfg.groups.push(G('Viajantes',.2,[.45,.6,.55,.6,.4,.7],[T('market'),T('repay'),T('aid',{frac:.1,cond:HUNGRY})],{claim:.6}))},
            share:()=>{cfg.profiles=[P('Contribuintes',.45,.8,.1,.8,.6,.3,.3),P('Beneficiários',.25,.5,.5,.4,.5,.4,.4),P('Fiscais do fundo',.15,.6,.05,.95,.5,.3,.5),P('Aproveitadores',.15,.1,.85,.15,.3,.5,.7)];
              cfg.terms.push(T('report'),T('fine'),T('nofundraid'),T('quota'),T('aid',{frac:.15,cond:HUNGRY}));
              g(0).terms.push(T('nofundraid'),T('report'));
              cfg.groups.push(G('Guardiães do Fundo',.15,[.6,.4,.85,.4,.7,.3],[T('guard',{frac:.1}),T('fine'),T('defend',{cond:ATK}),T('report')],{claim:.6,fraud:.2}))},
            scarce:()=>{cfg.profiles=[P('Prudentes',.4,.6,.2,.6,.5,.4,.5),P('Acumuladores',.25,.25,.5,.4,.3,.6,.85),P('Solidários',.25,.8,.1,.7,.7,.3,.3),P('Desesperados',.1,.2,.7,.2,.4,.4,.7)];
              cfg.terms.push(T('quota'),T('replant'),T('lowfish'),T('aid',{frac:.12,cond:HUNGRY}),T('nosteal'));
              cfg.groups.push(G('Coletores',.4,[.6,.4,.7,.55,.6,.3],[T('replant'),T('quota'),T('aid',{frac:.1,cond:POOR}),T('lowfish')]),G('Caçadores do Vale',.3,[.35,.65,.45,.6,.4,.6],[T('defend',{cond:ATK}),T('nosteal'),T('feast')],{claim:.6}))},
            property:()=>{cfg.profiles=[P('Proprietários zelosos',.35,.3,.2,.7,.4,.6,.9),P('Lavradores',.4,.6,.1,.6,.6,.4,.3),P('Invasores',.15,.15,.75,.2,.3,.4,.8),P('Arrendatários',.1,.45,.3,.6,.5,.6,.35)];
              cfg.terms.push(T('nosteal'),T('noassault'),T('fine'),T('report'));
              g(0).terms.push(T('nosteal'),T('fine'),T('exclusive'));g(0).claim=.75;
              g(1).terms.push(T('rent',{frac:.15,cond:CR('g')}),T('repay'));
              cfg.groups.push(G('Arrendatários',.15,[.5,.45,.6,.55,.55,.45],[T('rent',{frac:.15}),T('repay'),T('honor')]))},
            market:()=>{cfg.profiles=[P('Mercadores',.3,.4,.3,.6,.8,.95,.7),P('Artesãos',.25,.5,.3,.6,.6,.7,.6),P('Produtores',.25,.65,.2,.6,.5,.4,.3),P('Fraudadores',.1,.1,.85,.1,.4,.7,.6),P('Informantes',.1,.5,.2,.7,.9,.5,.3)];
              cfg.terms.push(T('repay'),T('fine'),T('nosteal'),T('quota'));
              g(0).terms.push(T('repay'),T('fine'));g(0).claim=.7;g(1).terms.push(T('honor'),T('market',{cond:CR('k')}));g(2).terms.push(T('report'),T('aid',{frac:.1,cond:HUNGRY}))},
            chief:()=>{cfg.profiles=[P('Súditos obedientes',.45,.5,.1,.85,.7,.4,.3),P('Nobres',.2,.3,.3,.6,.4,.5,.85),P('Rebeldes',.15,.3,.6,.15,.3,.4,.6),P('Comerciantes',.1,.4,.3,.5,.7,.9,.6)];
              cfg.terms.push(T('fine'),T('nosteal'),T('report'),T('feast'),T('guard',{frac:.1,cond:NIGHT}));
              g(0).terms.push(T('feast'),T('fine'),T('exclusive'));g(0).claim=.8;g(1).terms.push(T('honor'),T('report'));
              cfg.groups.push(G('Rebeldes das Margens',.12,[.4,.7,.35,.35,.3,.6],[T('boycott'),T('noassault'),T('avenge')],{fraud:.6,claim:.6}))},
            clans:()=>{cfg.profiles=[P('Devotos',.35,.6,.05,.9,.8,.3,.3),P('Guerreiros',.3,.2,.5,.5,.4,.3,.8),P('Andarilhos',.2,.5,.4,.3,.5,.8,.3),P('Aproveitadores',.1,.1,.85,.15,.3,.5,.7)];
              cfg.terms.push(T('peace'),T('nosteal'));
              g(0).terms.push(T('feast'),T('nosteal'),T('report'),T('aid',{frac:.1,cond:HUNGRY}));g(0).fraud=.3;
              g(1).terms.push(T('avenge'),T('defend',{cond:ATK}),T('raidOutsiders'));g(1).claim=.75;g(1).fraud=.6;
              cfg.groups.push(G('Andarilhos do Meio',.15,[.5,.5,.5,.5,.5,.6],[T('market'),T('honor')]))},
            lineage:()=>{cfg.profiles=[P('Leais',.45,.5,.1,.95,.7,.2,.5),P('Abertos',.3,.7,.3,.3,.4,.7,.2),P('Desertores',.1,.2,.6,.1,.2,.5,.5),P('Anciões',.1,.6,.05,.9,.6,.2,.4)];
              cfg.terms.push(T('wergeld'),T('avenge'),T('secret'),T('peace'));
              g(0).terms.push(T('wergeld'),T('defend',{cond:ATK}),T('ritual'),T('feast'));g(0).claim=.7;
              g(1).terms.push(T('market',{cond:CR('k')}),T('report'),T('repay'));
              cfg.groups.push(G('Estrangeiros',.15,[.5,.5,.5,.6,.4,.7],[T('honor'),T('market')],{fraud:.4}))},
            drought:()=>{cfg.profiles=[P('Migrantes',.3,.6,.3,.4,.8,.6,.3),P('Agricultores',.35,.6,.1,.7,.5,.4,.6),P('Acumuladores',.15,.2,.5,.4,.3,.6,.9),P('Solidários',.2,.85,.05,.7,.7,.3,.2)];
              cfg.terms.push(T('quota'),T('noassault'),T('report'),T('aid',{frac:.15,cond:HUNGRY}),T('lowfish'));
              g(0).terms.push(T('lowfish'),T('quota'));g(1).terms.push(T('nosteal'),T('defend',{cond:ATK}));
              cfg.groups.push(G('Migrantes da Estrada',.2,[.5,.55,.5,.7,.35,.65],[T('market'),T('repay'),T('aid',{frac:.15,cond:POOR})]))},
            commons:()=>{cfg.profiles=[P('Guardiões',.35,.8,.05,.85,.5,.3,.4),P('Pastores',.3,.5,.3,.5,.5,.5,.6),P('Aproveitadores',.15,.15,.8,.2,.3,.5,.7),P('Imitadores',.2,.5,.3,.5,.95,.5,.4)];
              cfg.terms.push(T('lowfish'),T('replant'),T('fine'),T('nofundraid'),T('report'));
              g(0).terms.push(T('quota'),T('fine'),T('report'));
              cfg.groups.push(G('Pastores das Encostas',.22,[.55,.5,.6,.5,.6,.45],[T('quota'),T('replant'),T('lowfish'),T('guard',{frac:.08,cond:NIGHT})],{claim:.6}))},
            raidprobe:()=>{
              cfg.profiles=[
                {...P('Famílias em escassez',.45,.25,.85,.35,.4,.25,.8),boldness:.94,initialFood:.25},
                {...P('Famílias com reservas',.4,.6,.15,.8,.55,.6,.65),boldness:.38,initialFood:6},
                {...P('Intermediários oportunistas',.15,.35,.65,.45,.6,.85,.5),boldness:.72,initialFood:2}
              ];
              cfg.groups=[
                G('Margem seca',.45,[.25,.75,.3,.25,.8,.4],[T('pactRaid'),T('raidOutsiders'),T('peace')],{claim:.8,fraud:.85}),
                G('Margem fértil',.4,[.75,.25,.75,.7,.25,.6],[T('nosteal'),T('defend',{cond:ATK}),T('report'),T('guard',{frac:.1}),T('wergeld')],{claim:.6,fraud:.15})
              ];
              cfg.terms=[T('noassault'),T('report')];
              cfg.spawns=[{x:.43,y:.46,share:.4,profile:0,group:0},{x:.58,y:.46,share:.35,profile:1,group:1},{x:.52,y:.58,share:.1,profile:2,group:-1}];
            },
            frontier:()=>{cfg.profiles=[P('Colonos',.35,.5,.2,.6,.5,.5,.8),P('Saqueadores',.2,.1,.8,.2,.3,.3,.7),P('Milícia',.2,.5,.1,.85,.5,.3,.6),P('Comerciantes de fronteira',.15,.4,.3,.5,.7,.9,.6)];
              cfg.terms.push(T('fightOutsiders'),T('noassault'),T('nosteal'),T('defend',{cond:ATK}),T('guard',{frac:.12,cond:NIGHT}));
              g(0).terms.push(T('fightOutsiders'),T('avenge'));g(0).claim=.7;g(1).terms.push(T('nooutgroupraid'),T('wergeld'));
              cfg.groups.push(G('Forasteiros',.12,[.5,.5,.5,.6,.4,.7],[T('market'),T('honor'),T('repay')],{fraud:.4}))},
            trade:()=>{cfg.profiles=[P('Mercadores',.3,.4,.3,.6,.8,.95,.7),P('Artesãos',.25,.5,.3,.6,.6,.7,.6),P('Agricultores',.25,.6,.1,.6,.5,.4,.4),P('Trapaceiros',.1,.1,.85,.1,.4,.7,.6),P('Informantes',.1,.5,.2,.7,.9,.5,.3)];
              cfg.terms.push(T('repay'),T('fine'),T('nosteal'),T('quota'));
              g(0).terms.push(T('repay'),T('report'),T('fine'));g(0).claim=.7;g(1).terms.push(T('honor'),T('market',{cond:CR('k')}));g(2).terms.push(T('aid',{frac:.1,cond:HUNGRY}),T('nosteal'))},
            war:()=>{cfg.profiles=[P('Guerreiros',.3,.25,.5,.6,.4,.3,.8),P('Pacificadores',.25,.75,.05,.75,.6,.4,.3),P('Camponeses',.3,.5,.2,.5,.7,.4,.4),P('Oportunistas',.15,.1,.75,.2,.3,.5,.7)];
              cfg.terms.push(T('noassault'),T('executeRulebreaker'),T('fine'),T('report'),T('defend',{cond:ATK}));
              g(0).terms.push(T('raidOutsiders'),T('fightOutsiders'));g(0).claim=.75;g(1).terms.push(T('nooutgroupraid'),T('peace'));
              cfg.groups.push(G('Mediadores',.16,[.6,.4,.7,.5,.6,.4],[T('peace'),T('wergeld'),T('honor'),T('report')],{fraud:.1}))},
            island:()=>{cfg.profiles=[P('Ilhéus unidos',.5,.8,.1,.8,.8,.3,.3),P('Navegadores',.2,.4,.3,.4,.5,.8,.4),P('Isolacionistas',.2,.3,.3,.6,.4,.1,.8),P('Aproveitadores',.1,.15,.8,.2,.3,.5,.7)];
              cfg.terms.push(T('nosteal'),T('noassault'),T('replant'),T('lowfish'),T('ritual'));
              g(0).terms.push(T('lowfish'),T('replant'),T('feast'));
              cfg.groups.push(G('Pescadores do Cais',.28,[.6,.4,.7,.5,.6,.35],[T('lowfish'),T('quota'),T('aid',{frac:.12,cond:POOR}),T('guard',{frac:.08,cond:NIGHT})]))}
          };
          X[id]?.();
        }

        // As condicoes sao iniciais, as instituicoes continuam surgindo por decisao.
        if(id==='war'||id==='frontier')cfg.groups[1].rel=[-.7];
        if(id==='clans'){
          cfg.groups[0].inicio={...cfg.groups[0].inicio,fe:.25,moral_purity:.2,relig_eco_sacred:.25};
          cfg.groups[1].inicio={...cfg.groups[1].inicio,fe:.05,moral_honor:.2,relig_moralizing:.2};
        }
        if(id==='trade'||id==='market'){
          cfg.inicioEscrita=.2;
          cfg.groups[1].inicio={...cfg.groups[1].inicio,tec:['trancar_j','moldar_a']};
        }
    return true;
  }
  const html=()=>'<option value="">Escolher um cenário</option>'+list.map(x=>'<option value="'+x.id+'">'+x.name+'</option>').join('');
  return {list,apply,html};
})();
