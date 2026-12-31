/* Obras: o que se constrói além de abrigos e fundos.
   Domésticas (uma pessoa, junto ao abrigo): panela fixa, fornalha, decantador, poço, carroça com rodas, escavação.
   Coletivas (muitas mãos, material e trabalho somados): muro em volta de um fundo, ponte sobre o rio, templo.
   Ninguém nasce sabendo fazer tudo: cada projeto é uma ideia que alguém concebe quando tem os pré-requisitos
   e um motivo (carregar muito peso sugere a roda; atravessar o rio sempre sugere a ponte; ser atacado sugere o muro;
   adoecer da água sugere o poço). As ideias passam a quem vê a obra pronta ou em construção.
   Nas obras coletivas cada um contribui se o que ganha (o seu uso, a sua parte do bem comum pesada pela solidariedade,
   ou a fé, no caso do templo) vale mais do que o material e o esforço. Daí surgem caronas e obras que não terminam.
   Templos: a estrutura e o efeito cultural dos ritos são daqui. Quem preside, quem tem autoridade religiosa e como
   ela se transmite fica para Social (gancho Social.rite(s,temple,participants); temple.officiant fica null). */
const Works = (() => {
  'use strict';
  const {min,max,exp,sqrt,abs,floor,log1p}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  const DESIGNS={
    panela:{name:'panela fixa',parts:[['conter',1.5],['segurar fogo',1]],h:.6,home:true},
    fornalha:{name:'fornalha',parts:[['segurar fogo',3],['vedar',2]],h:1.1,home:true},
    decantador:{name:'decantador',parts:[['conter',2],['filtrar',1]],h:.8,home:true},
    poco:{name:'poço',parts:[['conduzir água',3]],h:2,home:true,tool:'pick'},
    // Defesa da entrada da caverna (SPEC §24.6): portão reforçado (+.3 de defesa) e armadilhas de entrada (+.1 cada, até 3; 4 cargas que se gastam com o tempo).
    portao:{name:'portão reforçado',parts:[['fechar',6],['ancorar',2]],h:3.5,home:true,gate:true},
    armadilha:{name:'armadilha de entrada',parts:[['prender',2],['ancorar',1]],h:1.2,home:true,trap:true},
    silo:{name:'silo elevado',parts:[['abrigar',10],['elevar',4]],h:4,home:true,silo:true},
    carroca:{name:'carroça com rodas',parts:[['girar',5]],h:1.2,good:'cr',tool:'axe'},
    escavacao:{name:'escavação',parts:[],h:1.4,tool:'pick'},
    ferrariaColetiva:{name:'oficina coletiva',parts:[['abrigar',4],['ancorar',1]],h:1.2,collective:true,capital:true},
    arquivoColetivo:{name:'casa coletiva de tabuletas',parts:[['conter',1.5],['abrigar',1]],h:.5,collective:true,capital:true},
    siloColetivo:{name:'silo coletivo',parts:[['abrigar',10],['elevar',4]],h:4,collective:true,capital:true},
    muro:{name:'muro',parts:[['barrar',8],['sustentar',2]],h:2.5,collective:true,max:3},
    ponte:{name:'ponte',parts:[['sustentar',16],['ancorar',5]],h:6,collective:true},
    templo:{name:'templo',parts:[['elevar',8],['abrigar',8]],h:6,collective:true},
    praca:{name:'praça',parts:[['cobrir',4],['pavimentar',2]],h:3,collective:true},
    casacomercio:{name:'casa de comércio',parts:[['abrigar',6],['elevar',4]],h:4,collective:true},
    // Moinho d'água (#392): mói mais rápido e rende mais (moinho.js); fica na margem do rio.
    moinhoVento:{name:'moinho de vento',parts:[['girar',8],['esmagar',4]],h:5,home:true},
    // Caldeira a vapor (#49, forca-motriz.js): argila que contém, pedra que segura o fogo e madeira que gira; só pensa nela quem já tem fornalha. cfg.vapor=0 desliga.
    // Dínamo (#49, eletricidade.js): converte a força de um moinho ou caldeira vizinhos em luz de noite. cfg.eletricidade=0 desliga.
    // Engenho (#49, automacao.js): mói sozinho com a força de um moinho ou caldeira vizinhos. cfg.automacao=0 desliga.
    engenho:{name:'engenho de moer',parts:[['girar',6],['esmagar',4],['prender',2]],h:4,home:true},
    dinamo:{name:'dínamo',parts:[['girar',6],['conter',3],['prender',2]],h:4,home:true},
    caldeira:{name:'caldeira a vapor',parts:[['conter',6],['segurar fogo',4],['girar',4]],h:5,home:true},
    moinho:{name:'moinho',parts:[['girar',8],['esmagar',6]],h:5,collective:true},
    // Torre de vigia (S7, #318): vista noturna e aviso; efeito, lenha e valor em torre.js.
    torre:{name:'torre de vigia',parts:[['avistar',8],['segurar fogo',3]],h:4,collective:true},
    // Cais (#134): ponto de atracação na margem; barcos que saem ou chegam perto dele ganham caminho (cfg.cais=0 desliga).
    cais:{name:'cais',parts:[['sustentar',7],['ancorar',3]],h:4,collective:true},
    // Escada de abrigos (SPEC §25.1): cada degrau soma capBonus à capacidade do pouso (base 10 + caverna + obras a <70 px) e exige o anterior.
    palhoca:{name:'palhoça',parts:[['abrigar',4]],h:3,home:true,capBonus:2,needs:null},
    taipa:{name:'casa de taipa',parts:[['vedar',3],['abrigar',3]],h:5,home:true,capBonus:6,needs:'palhoca'},
    sobrado:{name:'sobrado de pedra',parts:[['elevar',8],['abrigar',4]],h:9,home:true,capBonus:14,needs:'taipa'},
    monumento:{name:'monumento',parts:[['elevar',24],['abrigar',6]],h:14,home:true,capBonus:30,needs:'sobrado',civic:true}
  };
  // Obras por função e propriedade (RE-13D, Issue #397). Cada obra é feita de partes com uma função (conter, segurar fogo, abrigar,
  // elevar, girar, esmagar…), e cada função pede PROPRIEDADES do material (as de Technic.BASE: D dureza, S solidez, P plasticidade,
  // F fibra), não um material. O material de cada parte é o primeiro material bruto de obra que atende a todas as propriedades pedidas,
  // e o custo da obra (DESIGNS[k].cost, lido em analysis, app, aluguel, descoberta, social e works) sai das partes.
  // Este primeiro passo só converte as obras que já existiam: cada função foi escrita para cair no mesmo material de antes, então custo,
  // ordem das chaves e comportamento são idênticos. Combinações novas (outra parte para a mesma função, combinação ruim) vêm depois.
  const NEED={
    leve:{D:.4,F:.2},        // estrutura leve, que se corta e se encaixa (madeira)
    massa:{D:.8,S:.4},       // massa dura e pesada, que não queima (pedra)
    moldavel:{P:.5},         // massa que se molda e veda (argila)
    fibra:{F:.8}             // fibra que filtra e amarra (junco)
  };
  const FUNCS={'conter':'moldavel','vedar':'moldavel','segurar fogo':'massa','conduzir água':'massa','ancorar':'massa','barrar':'massa',
    'elevar':'massa','esmagar':'massa','pavimentar':'massa','fechar':'leve','prender':'leve','abrigar':'leve','girar':'leve',
    'sustentar':'leve','cobrir':'leve','avistar':'leve','filtrar':'fibra'};
  const RAW=['w','s','a','j'];
  const fits=(k,need)=>{const p=(typeof Technic!=='undefined'&&Technic.BASE?.[k])||{};for(const q in need)if(!((p[q]||0)>=need[q]))return false;return true};
  function materialFor(fn){const need=NEED[FUNCS[fn]];if(!need)return null;return RAW.find(k=>fits(k,need))||null}
  for(const d of Object.values(DESIGNS)){
    const cost={};
    for(const [fn,q] of d.parts){const k=materialFor(fn);if(!k)throw new Error('obra '+d.name+': nenhum material atende "'+fn+'"');cost[k]=(cost[k]||0)+q}
    d.cost=cost;
  }
  const START={panela:.3,decantador:.08,fornalha:.06,poco:.1,muro:.12,escavacao:.12};

  function init(s){
    use(s);s.works=[];s.temples=[];s.workSerial=0;s.wstats={built:0,ideas:0,rites:0};
    for(const a of s.agents)prep(s,a,true);
    s.stationNear=(a,type)=>s.works.some(w=>w.done&&w.type===type&&(dist(w,a.cave)<70||dist(w,a)<60));
    // Qualidade da melhor estação desse tipo ao alcance (1 = feita com o material de costume; 0 = nenhuma). Para quem usa a estação pesar o desempenho dela.
    s.stationQ=(a,type)=>{let q=0;for(const w of s.works)if(w.done&&w.type===type&&(dist(w,a.cave)<70||dist(w,a)<60))q=max(q,w.q??1);return q};
    s.wellNear=cave=>s.works.some(w=>w.done&&w.type==='poco'&&dist(w,cave)<140);
    s.entryDef=site=>{let d=0,n=0;for(const w of s.works)if(w.done&&dist(w,site)<45){if(DESIGNS[w.type]?.gate)d+=.3*(w.q??1);else if(DESIGNS[w.type]?.trap&&(w.charges??4)>0&&n++<3)d+=.1*(w.q??1)}return d+ObraNova.gate(s,site)};
    s.wallAt=site=>site?.kind==='fund'?.35*(site.wall||0):site?.kind==='cave'?.15*max(0,...s.world.funds.filter(f=>f.wall&&dist(f,site)<110).map(f=>f.wall),0)+(s.cfg.portao===0?0:s.entryDef(site)):0;
    s.walled=a=>s.world.funds.some(f=>f.wall&&abs(f.x-a.x)<70&&dist(f,a)<60+8*f.wall);
  }
  function prep(s,a,first=false){
    if(a.designs)return;
    a.designs=new Set();a.crossNeed=0;a.hauls=0;a.faith=.3+.3*s.rng();
    if(first)for(const [d,p] of Object.entries(START))if(s.rng()<p)a.designs.add(d);
  }
  // Substitutos refinados (SPEC §11.4): tábua vale 1,5 de madeira bruta e pedra talhada 1,4 de pedra bruta numa obra; o rendimento melhor é o motivo de refinar.
  let CUR=null;
  function use(s){if(CUR!==s){CUR=s;IMPkey=null}}
  const SUBF={w:['plank',1.5],s:['dressed',1.4]};
  const subs=k=>{const f=SUBF[k];return f&&CUR?CUR.econ.KEYS.filter(g=>CUR.econ.GOODS[g]?.props?.[f[0]]).map(g=>[g,f[1]]):[]};
  const amt=(a,k)=>CavernaUso.available(a,k);
  // Improviso por propriedade (RE-13D, 2º passo): sem o material bruto, serve qualquer bem que atenda à mesma exigência da função
  // (NEED da classe do material). Rende menos: .7 × a folga do bem diante da do material de costume, porque não é o que se sabe usar.
  // Fora: metal, minério, comida, roupa, mochila e tintura, que valem mais em outro uso. cfg.obrasFuncao=0 desliga.
  // A lista acompanha os bens que surgem (s.tech.slot).
  const CLS={w:'leve',s:'massa',a:'moldavel',j:'fibra'};
  const fit=(p,need)=>{let f=Infinity;for(const q in need)f=min(f,(p[q]||0)/need[q]);return f};
  let IMP=null,IMPkey=null;
  function improv(k){
    if(!CUR||CUR.cfg.obrasFuncao===0||!CLS[k])return [];
    const key=(CUR.tech?.slot??0)+'|'+CUR.econ.KEYS.length;
    if(IMPkey!==key){
      IMP={};IMPkey=key;
      const B=(typeof Technic!=='undefined'&&Technic.BASE)||{};
      for(const [r,c] of Object.entries(CLS)){
        const need=NEED[c],base=fit(B[r]||{},need),refined=new Set(subs(r).map(([g])=>g));
        IMP[r]=CUR.econ.KEYS.filter(g=>{
          if(g===r||refined.has(g)||CLS[g])return false;
          const p=CUR.econ.GOODS[g]?.props;
          if(!p||p.metal||p.mt||p.E>0||p.garment||p.pack||p.dye)return false;
          // Ferramenta, recipiente e o que já se cozeu não voltam a ser matéria: vara de pescar não é madeira, vaso não é barro.
          const A=CUR.econ.GOODS[g].aff||{};
          if(p.haft||p.line||p.woven||A.store||A.carry||A.fish||A.net||(c==='moldavel'&&p.fired))return false;
          // Pele e couro servem de fibra, não de estrutura.
          if(c!=='fibra'&&(p.warm||p.hide||p.leather))return false;
          return fit(p,need)>=1;
        }).map(g=>[g,.7*min(1.5,fit(CUR.econ.GOODS[g].props,need)/base)]);
      }
    }
    return IMP[k]||[];
  }
  const have=(a,k)=>amt(a,k)+subs(k).reduce((v,[g,f])=>v+f*amt(a,g),0)+improv(k).reduce((v,[g,f])=>v+f*amt(a,g),0);
  const has=(a,k,n)=>have(a,k)>=n;
  // Qualidade prevista (a mesma conta de pay, sem gastar): quem teria de improvisar sabe que a obra sai pior e pesa isso no valor dela.
  function expectQ(a,cost){
    let tot=0,bad=0;
    for(const [k,n0] of Object.entries(cost)){
      tot+=n0;let n=n0-amt(a,k)-subs(k).reduce((v,[g,f])=>v+f*amt(a,g),0);
      for(const [g,f] of improv(k)){if(n<=1e-9)break;const x=min(n,f*amt(a,g));n-=x;bad+=x*(1-min(1,f/.7))}
    }
    return tot>0?1-bad/tot:1;
  }
  const affordable=(a,cost)=>Object.entries(cost).every(([k,n])=>has(a,k,n));
  const homeWork=(s,a,type)=>s.works.find(w=>w.type===type&&w.home===a.cave);
  // Terreno e trabalho (SPEC §15.5, cellEnv): o mesmo desenho dá mais trabalho onde o chão resiste. Mata densa a menos de 120 px é limpa antes de
  // obra ampla (até +30% de horas) e declive forte de serra encarece levar e assentar material (até +25%); várzea e campo aberto não custam a mais.
  // Só mexe nas horas de obra (hOf), não no material nem no valor do desenho. cfg.ambienteObra=0 desliga (fator 1).
  function hoursMul(s,x,y){
    if(s.cfg.ambienteObra===0||!s.world.cellEnv)return 1;
    const e=s.world.cellEnv(x,y);
    return 1+.3*clamp((e.mata||0)/25)+.25*clamp(((e.relevo||0)-.55)/.3);
  }
  const hOf=w=>DESIGNS[w.type].h*(w.hm||1);
  // Posição seca para obra junto ao abrigo: o ponto de sempre (18, 14) e, se molhado, 12 pontos num anel de 18 a 60 px; só vale com margem de 14 px de água (W.bank) dentro do mapa.
  function placeDry(s,c,off){const W=s.world,ok=(x,y)=>x>30&&y>40&&x<W.w-30&&y<W.h-30&&W.bank(x,y)>=14;
    const p0={x:c.x+18+off,y:c.y+14};if(ok(p0.x,p0.y))return p0;
    for(const r of [30,45,60])for(let k=0;k<12;k++){const t=k/12*6.2832,x=c.x+r*Math.cos(t),y=c.y+r*Math.sin(t);if(ok(x,y))return {x,y}}return null}
  function make(s,type,x,y,o={}){
    const w={id:s.workSerial++,uid:'W'+s.workSerial,kind:'work',type,x,y,done:false,prog:{h:0},paid:{},level:0,builders:new Map(),born:s.frame,...o};
    for(const k of Object.keys(DESIGNS[type].cost))w.paid[k]=0;
    w.hm=hoursMul(s,x,y);
    s.works.push(w);s.register(w);return w;
  }
  // ---------- Ideias ----------
  function conceive(s,a,d,why){
    if(a.designs.has(d))return;a.designs.add(d);if(typeof Descoberta!=='undefined')Descoberta.learned(s,a,'obra:'+d,'faisca');s.wstats.ideas++;s.acc.ideas=(s.acc.ideas||0)+1;
    s.emit('tinker',a.id,a.name+' teve a ideia de '+(d==='carroca'?'uma carroça com rodas':d==='escavacao'?'escavar o chão':'fazer '+(d==='poco'?'um poço':d==='ponte'?'uma ponte':d==='templo'?'um templo':d==='muro'?'um muro':d==='moinho'?'um moinho':'uma '+DESIGNS[d].name))+' '+why+'.',1);
  }
  function uncertainty(s,a){
    // Incerteza percebida: mortes e doenças por perto, seca ou geada na região.
    const C=a.climate,sickN=s.agents.filter(b=>typeof Health!=='undefined'&&Health.doente(b)&&dist(b,a)<300).length;
    return clamp(.15*sickN+(C?.event==='seca'||C?.event==='geada'?.4:0)+.25*min(2,s.recentDeaths||0));
  }
  function minute(s,m){
    const rng=s.rng,inn=s.cfg.innovation??1,W=s.world;
    // Proteção climática da moradia (SPEC §25.1, Issue #173): quem está a <70 px da própria caverna ganha, além da roupa, proteção das casas prontas ali (palhoça .10, taipa .25, sobrado .40 de frio; chuva 60% disso; calor 40%). Composição 1−Π(1−p). cfg.casaClima=0 desliga.
    if(!s._protCasa&&s.protect&&s.cfg.casaClima!==0){s._protCasa=true;const base=s.protect;const B={palhoca:.1,taipa:.25,sobrado:.4};
      s.protect=(a,c)=>{const P=base(a,c);if(!P||!a.cave||dist(a,a.cave)>70)return P;let keep=1;for(const w of s.works)if(w.done&&(B[w.type]||DESIGNS[w.type]?.mix||DESIGNS[w.type]?.frio)&&dist(w,a.cave)<70)keep*=1-(B[w.type]??DESIGNS[w.type].mix?.frio??DESIGNS[w.type].frio);const ph=1-keep;if(ph<=0)return P;
        return {cold:clamp(1-(1-P.cold)*(1-ph),0,.95),heat:clamp(P.heat+.4*ph,-.6,.9),wet:clamp(1-(1-P.wet)*(1-.6*ph),0,.9)}}}
    if(s.frame%(1440*FPM)<FPM)for(const w of s.works)if(DESIGNS[w.type]?.trap&&w.done)w.charges=max(0,(w.charges??4)-.2);
    // Silo elevado (SPEC Sobrevivência S8, Issue #319): a obra pronta marca a caverna (c.silo, lido por mofo.js: exposição ×.1). Quem guarda grão (g, y) acima de 3 em caverna sem silo
    // numa chuva forte (>.55) acumula memória de perda a.grainMem (esquece devagar), que dá a ideia e o valor do silo. cfg.silo=0 desliga.
    if(s.cfg.silo!==0&&s.tick%5===0){for(const w of s.works)if(w.done&&DESIGNS[w.type]?.silo&&w.home&&!w.home.silo){w.home.silo=true;(s.tot??={}).siloN=((s.tot??={}).siloN||0)+1}
      if(typeof Climate!=='undefined')for(const a of s.agents){if(a.dead||!a.adult||!a.cave)continue;a.grainMem=(a.grainMem||0)*.995;if(!a.cave.silo&&((a.cave.stock.g||0)+(a.cave.stock.y||0))>3&&Climate.at(s,a.cave.x,a.cave.y).rain>.55)a.grainMem=min(3,a.grainMem+.12)}}
    s.recentDeaths=.7*(s.recentDeaths||0)+(s.acc.deaths||0);
    // Superlotação (SPEC §25.1): acima de 1 de lotação, cansaço (1/(1+.35·(L-1)) de rendimento), contágio de gripe (+.25·(L-1)) e rancor por espaço.
    if(s.cfg.lotacao!==0&&s.cfg.urbanReal===0){const T=s.tot??={};s.lotMax=0;for(const c of new Set(s.agents.filter(b=>!b.dead).map(b=>b.cave))){const L=crowdOf(s,c);if(L>s.lotMax)s.lotMax=L;if(L<=1)continue;T.lotMin=(T.lotMin||0)+1;
      const mates=s.agents.filter(b=>!b.dead&&b.cave===c&&dist(b,c)<70);
      for(const b of mates){b.energy=max(0,b.energy-.35*(1-1/(1+.35*(L-1))));if(typeof Health!=='undefined'&&rng()<.02)Health.expose(s,b,'gripe',.25*(L-1));
        if(rng()<.01*(L-1)&&mates.length>1){const o=mates[floor(rng()*mates.length)];if(o!==b&&typeof Social!=='undefined')Social.grudge(b,o.id,.05)}}}}
    for(const a of s.agents){
      prep(s,a);if(!a.adult)continue;
      const t=a.task;
      // Necessidades que sugerem ideias.
      if(t?.site&&W.outraMargem(a.cave,t.site))a.crossNeed=.85*a.crossNeed+.15;else a.crossNeed*=.93;
      if(s.econ.load(a.stock)>s.econ.hand(a)*.6)a.hauls++;
      const p=.006*inn*(a.curiosity||.6);
      const tier=k=>s.econ.toolTier(a,k);
      const bio=W.biome(a.cave.x,a.cave.y);
      if(!a.designs.has('carroca')&&tier('axe')>0&&(a.hauls>4||a.mount)&&rng()<p*(1+(W.road[W.cellOf(a.x,a.y)]?1:0))*(a.mount?6:1))conceive(s,a,'carroca',a.mount?'ao ver o cavalo aguentar peso':'de tanto carregar peso');
      if(!a.designs.has('ponte')&&a.crossNeed>.35&&rng()<p*2)conceive(s,a,'ponte','de tanto contornar o rio');
      if(!a.designs.has('muro')&&(a.threat+(a.danger||0))>.6&&rng()<p*2)conceive(s,a,'muro','depois de tantos ataques');
      if(!a.designs.has('portao')&&(a.threat+(a.danger||0))>.45&&rng()<p*2)conceive(s,a,'portao','de tanto temer a entrada aberta');
      if(!a.designs.has('silo')&&(a.grainMem||0)>1.2&&rng()<p*3)conceive(s,a,'silo','depois de perder grão para o mofo e o roedor');
      if(a.designs.has('portao')&&!a.designs.has('armadilha')&&(a.threat+(a.danger||0))>.35&&rng()<p*2)conceive(s,a,'armadilha','para guardar a entrada quando não há ninguém');
      if(!a.designs.has('poco')&&(bio==='deserto'||bio==='savana'||a.ills?.disenteria)&&rng()<p*2)conceive(s,a,'poco',bio==='deserto'?'para ter água no deserto':'depois de adoecer da água');
      if(!a.designs.has('panela')&&has(a,'a',.5)&&rng()<p*2)conceive(s,a,'panela','mexendo com argila');
      if(!a.designs.has('palhoca')&&(crowdOf(s,a.cave)>.7||(a.chill||0)>1)&&rng()<p*2)conceive(s,a,'palhoca',crowdOf(s,a.cave)>.7?'de tanta gente apertada no abrigo':'para se proteger do frio');
      if(a.designs.has('palhoca')&&!a.designs.has('taipa')&&has(a,'a',1)&&rng()<p)conceive(s,a,'taipa','ao ver a argila segurar as paredes');
      if(a.designs.has('sobrado')&&!a.designs.has('monumento')&&has(a,'s',12)&&rng()<p)conceive(s,a,'monumento','para deixar uma marca de pedra à vista de todos');
      if(a.designs.has('taipa')&&!a.designs.has('sobrado')&&has(a,'s',4)&&rng()<p)conceive(s,a,'sobrado','para morar em pedra');
      if(a.designs.has('panela')&&!a.designs.has('fornalha')&&has(a,'s',2)&&rng()<p)conceive(s,a,'fornalha','para ter um fogo mais forte');
      if(a.designs.has('panela')&&!a.designs.has('decantador')&&has(a,'j',.5)&&rng()<p)conceive(s,a,'decantador','para separar caldos e deixar fermentar');
      if(!a.designs.has('cais')&&s.cfg.cais!==0&&(CavernaUso.available(a,'cn')+CavernaUso.available(a,'vl'))>=1&&W.distRio(a.cave.x,a.cave.y)<260&&rng()<p*2)conceive(s,a,'cais','ao ver o barco encalhar na margem');
      if(!a.designs.has('moinho')&&[...(a.tech||[])].some(id=>s.tech.byId.get(id)?.op==='moer')){
        // MO-5 (#404): a ideia nasce da dor e do tempo na pedra, mais ver a água levar ou algo girar (moinhouso.js). cfg.moinhoIdeia=0 volta à regra antiga.
        if(typeof MoinhoUso!=='undefined'&&s.cfg.moinhoIdeia!==0&&s.cfg.descoberta!==0)MoinhoUso.ideia(s,a);
        else if(W.distRio(a.cave.x,a.cave.y)<180&&rng()<p*2)conceive(s,a,'moinho','para moer grão com a corrente do rio');
      }
      if(!a.designs.has('escavacao')&&tier('pick')>0&&(bio==='serra'||bio==='deserto'||bio==='campo')&&rng()<p)conceive(s,a,'escavacao','para procurar pedra e minério');
      // R1-8: a ideia nasce junto a um lugar comum vivo (fundo pronto ou, sem fundo, fogueira, poço ou abrigos juntos).
      const pl=!a.designs.has('templo')||!a.designs.has('praca')||!a.designs.has('casacomercio')?place(s,a):null;
      if(!a.designs.has('templo')&&pl&&rng()<p*3*max(0,a.cul[1]+a.cul[2]-.6)*(1+2*uncertainty(s,a)))conceive(s,a,'templo','para os ritos do grupo');
      // Quem gosta de se reunir e anda insatisfeito sente falta de um lugar de encontro.
      if(!a.designs.has('praca')&&pl&&(a.sat??50)<55&&rng()<p*3*a.cul[2]*(1+max(0,55-(a.sat??50))/55))conceive(s,a,'praca','para ter onde se reunir');
      // Quem vai muito ao lugar de trocas e leva sobras sente falta de um teto e de um guardião para a mercadoria (casa de comércio).
      if(!a.designs.has('casacomercio')&&pl&&s.frame-(a.atMarket??-1e9)<8*FPM&&rng()<p*3*(.5+a.cul[5]))conceive(s,a,'casacomercio','de tanto levar sobras ao lugar de trocas');
      // Ver uma obra ensina como fazê-la.
      if(s.frame%(FPM*2)===0)for(const w of s.works){if(!a.designs.has(w.type)&&abs(w.x-a.x)<160&&dist(w,a)<160&&rng()<(w.done?.12:.2)){a.designs.add(w.type);if(typeof Descoberta!=='undefined')Descoberta.learned(s,a,'obra:'+w.type,'observacao');break}}
    }
    // Templos: o efeito do rito sobre a fé depende de a crise passar depois dele (correlação, não causa).
    for(const T of s.temples){
      if(T.pending&&s.frame-T.pending.frame>2*FPM){
        const now=crisis(s,T),better=now<T.pending.crisis-.05;
        for(const id of T.pending.ids){const b=s.all[id];if(b&&!b.dead)b.faith=clamp(b.faith+(better?.1:T.pending.crisis>.1?-.04:0))}
        T.pending=null;
      }
      if(T.gather&&s.frame-T.gather.frame>FPM*.6)closeRite(s,T);
    }
    for(const P of s.works){
      if(P.type!=='praca'||!P.done||!P.gather||s.frame-P.gather.frame<=FPM*.6)continue;
      const ps=[...P.gather.ids].map(id=>s.all[id]).filter(b=>b&&!b.dead&&dist(b,P)<160);P.gather=null;if(!ps.length)continue;
      P.lastN=ps.length;P.visits=(P.visits||0)+ps.length;s.wstats.plaza=(s.wstats.plaza||0)+ps.length;s.acc.plaza=(s.acc.plaza||0)+ps.length;
      // O estilo da praça se move devagar com quem a frequenta; laços entre os presentes.
      const mean=[0,1,2,3,4,5].map(i=>ps.reduce((v,b)=>v+b.cul[i],0)/ps.length);
      for(let i=0;i<6;i++)P.style.cul[i]+=.08*(mean[i]-P.style.cul[i]);
      for(const a of ps)for(const b of ps)if(a!==b&&a.ties)a.ties.set(b.id,min(1,(a.ties.get(b.id)||0)+.015));
      if(ps.length>=3&&s.rng()<.3)s.emit('ritual',null,ps.length+' pessoas se encontraram na praça '+(P.fund!=null?'do fundo '+(P.fund+1):lugar(P,''))+'.',1,P.x,P.y);
    }
    m.works=s.works.filter(w=>w.done).length;m.temples=s.temples.length;m.carts=0;
    for(const a of s.agents)if(CavernaUso.available(a,'cr')>.5)m.carts++;
    m.walls=s.world.funds.filter(f=>f.wall).length;m.bridgesBuilt=s.works.filter(w=>w.type==='ponte'&&w.done).length;
    m.faith=s.agents.reduce((v,a)=>v+(a.faith||0),0)/max(1,s.agents.length);
  }
  function crisis(s,T){
    const sick=s.agents.filter(b=>typeof Health!=='undefined'&&Health.doente(b)&&dist(b,T)<500).length;
    const r=typeof Climate!=='undefined'?Climate.regionAt(s,T.x,T.y):null;
    return clamp(.12*sick+(r?.event==='seca'||r?.event==='geada'?.5:0));
  }
  // ---------- Valor dos materiais para quem tem um projeto em mente ----------
  const materialOn=s=>s.cfg.materialObra!==0&&Valor.on(s);
  function values(s,a,V,stock){
    if(!a.designs?.size||!a.adult)return;
    const want=a.intent?DESIGNS[a.intent]:null;
    // Demanda derivada (#397): o material vale o que a obra pronta rende no horizonte da pessoa, menos os turnos de erguê-la, por unidade que ainda falta.
    // Antes valia pelo rendimento de um só minuto (a obra já era avaliada pela vida toda, em Valor.projeto) e ninguém ia buscá-lo. cfg.materialObra=0 volta ao antigo.
    if(want&&materialOn(s)){for(const [k,n] of Object.entries(want.cost))if(n-stock(a,k)>0)V[k]=max(V[k]||0,a.intentV||0)}
    else if(want)for(const [k,n] of Object.entries(want.cost)){const lack=max(0,n-stock(a,k));if(lack>0)V[k]=max(V[k]||0,(.25+.35*(a.intentV||0))*min(1,lack/n+.3))}
    if(a.designs.has('carroca')&&stock(a,'cr')<.5)V.cr=max(V.cr||0,.3+.12*min(10,a.hauls)+(a.mount?1.4:0));
  }
  // ---------- Opções ----------
  // Lotação do pouso: moradores a <70 px da caverna sobre a capacidade (10 + bônus da caverna + capBonus das obras prontas a <70 px).
  const capOf=(s,c)=>s.cfg.urbanReal!==0&&typeof Urbano!=='undefined'?Urbano.capacity(s,c):10+4+Math.min(2,Math.floor((c.level||0)/3))+s.works.reduce((v,w)=>v+(w.done&&DESIGNS[w.type]?.capBonus&&dist(w,c)<70?DESIGNS[w.type].capBonus*(w.q??1):0),0);
  const crowdOf=(s,c)=>s.cfg.urbanReal!==0&&typeof Urbano!=='undefined'?Urbano.crowd(s,c):s.agents.reduce((v,b)=>v+(!b.dead&&b.cave===c&&dist(b,c)<70?1:0),0)/capOf(s,c);
  function benefit(s,a,type){
    if(DESIGNS[type].mix)return ObraNova.benefit(s,a,type);
    if(DESIGNS[type].predio)return Predio.benefit(s,a,type);
    const W=s.world,bio=W.biome(a.cave.x,a.cave.y);
    switch(type){
      case 'panela':return .45+.3*(a.curiosity||.6)+.15*min(4,a.cook?.size||0)/4;
      case 'palhoca':return .15+.9*clamp(crowdOf(s,a.cave)-.5)+.4*clamp((a.chill||0)/2);
      case 'taipa':return homeWork(s,a,'palhoca')?.2+.9*clamp(crowdOf(s,a.cave)-.5)+.3*clamp((a.chill||0)/2):0;
      case 'monumento':return homeWork(s,a,'sobrado')?.15+.7*clamp(crowdOf(s,a.cave)-.6)+.5*clamp(a.faith||0)+.3*clamp((a.status||0)/3):0;
      case 'sobrado':return homeWork(s,a,'taipa')?.2+.9*clamp(crowdOf(s,a.cave)-.6):0;
      case 'fornalha':return homeWork(s,a,'panela')?.35+.25*(a.curiosity||.6)+.1*(a.tech?.size||0)/5:0;
      case 'decantador':return homeWork(s,a,'panela')?.3+.25*(a.curiosity||.6)+(typeof Health!=='undefined'&&Health.doente(a)?.3:0):0;
      case 'portao':return s.cfg.portao===0?0:.1+.9*clamp((a.threat||0)+(a.danger||0))+.4*clamp(s.econ.quantity(a.cave.stock)/20);
      case 'silo':return s.cfg.silo===0?0:.1+.9*clamp((a.grainMem||0)/3)+.2*clamp(s.econ.quantity(a.cave.stock)/20);
      case 'armadilha':return s.cfg.portao===0?0:.1+.7*clamp((a.threat||0)+(a.danger||0))+(homeWork(s,a,'portao')?.2:0);
      case 'poco':return .25+(bio==='deserto'?1.2:bio==='savana'?.6:0)+(a.ills?.disenteria?1:0)+.04*s.agents.filter(b=>dist(b.cave,a.cave)<180).length;
      case 'carroca':return .25+.09*min(12,a.hauls)+(W.road[W.cellOf(a.cave.x,a.cave.y)]?.3:0)+(a.mount?2:0);
      case 'moinhoVento':return ForcaMotriz.worth(s,a);
      case 'engenho':return s.cfg.automacao===0||!(s.works||[]).some(w=>w.done&&!w.dead&&['moinho','moinhoVento','caldeira'].includes(w.type)&&dist(w,a.cave)<260)?0:.5+.4*min(3,(a.cave.stock.g||0))/3;
      case 'dinamo':return s.cfg.eletricidade===0||!(s.works||[]).some(w=>w.done&&!w.dead&&['moinho','moinhoVento','caldeira'].includes(w.type)&&dist(w,a.cave)<260)?0:.5*(typeof Pavor!=='undefined'?Pavor.need(s,a):0)*3;
      case 'caldeira':return s.cfg.vapor===0||!homeWork(s,a,'fornalha')?0:.8*ForcaMotriz.worth(s,a);
      case 'moinho':return .35+.12*min(8,s.agents.filter(b=>!b.dead&&dist(b,a.cave)<240).length)+(s.world.biome(a.cave.x,a.cave.y)==='campo'?.25:0);
      case 'escavacao':{
        // Cada buraco a mais perto de casa promete menos: o subsolo próximo já foi revirado.
        const dug=s.works.filter(w=>w.type==='escavacao'&&dist(w,a.cave)<260).length;
        return (.15+.3*((a.lastV?.o||.2)+(a.lastV?.s||.2)))*exp(-dug/2.5);
      }
    }
    return 0;
  }
  function options(s,a,ctx){
    prep(s,a);if(!a.adult)return;
    if(!a.designs.size){rite(s,a,ctx);plaza(s,a,ctx);adorn(s,a,ctx);return}
    const tier=k=>s.econ.toolTier(a,k);
    let intent=null,iv=0;
    for(const type of a.designs){
      const D=DESIGNS[type];
      if(D.collective)continue;
      if(type==='silo'&&CapitalColetivo.openNear(s,'siloColetivo',a.cave,60))continue;
      if(D.home&&homeWork(s,a,type))continue;
      if(D.good&&CavernaUso.available(a,D.good)>=.5)continue;
      if(D.tool&&!tier(D.tool))continue;
      let B=benefit(s,a,type);if(B<=0)continue;
      if(D.capBonus||D.gate||D.trap){const q=expectQ(a,D.cost);if(q<1)B*=q}
      const cost=Object.entries(D.cost).reduce((v,[k,n])=>v+n*(ctx.V[k]||.1)*.45,0);
      if(!affordable(a,D.cost)){
        let v=B;
        if(materialOn(s)){
          const turnos=max(1,Math.ceil(D.h/max(.6,a.capacity)));
          const liquido=turnos*(Valor.projeto(s,a,{fluxoPorMin:B,turnosFaltam:turnos,custoTurno:ctx.work(D.h/turnos)})-max(0,a.vAvg||0));
          v=liquido/max(.1,Object.entries(D.cost).reduce((n,[k,c])=>n+max(0,c-CavernaUso.available(a,k)),0));
        }
        if(v>iv){iv=v;intent=type}
        continue;
      }
      let site=a.cave;
      if(type==='escavacao'){site=digSpot(s,a);if(!site)continue}
      // Uma obra dura: o benefício conta por muitos usos futuros.
      const viagem=type==='escavacao'?ctx.travel(site):ctx.travel(a.cave)*.4;
      const turns=Math.max(1,Math.ceil(D.h/Math.max(.6,a.capacity)));
      const value=Valor.on(s)?Valor.projeto(s,a,{fluxoPorMin:B,turnosFaltam:turns,custoMaterial:cost,custoTurno:ctx.work(D.h/turns)+viagem/turns}):2.2*B-cost-ctx.work(min(1,D.h))-viagem;
      ctx.consider({kind:'construct',site,design:type,t:D.h},value);
    }
    a.intent=intent;a.intentV=iv;
    collective(s,a,ctx);
    rite(s,a,ctx);plaza(s,a,ctx);adorn(s,a,ctx);
  }
  function digSpot(s,a){
    const W=s.world;
    for(let k=0;k<8;k++){
      const ang=k/8*6.283+(a.id%7),r=60+25*(k%3);
      const x=a.cave.x+Math.cos(ang)*r,y=a.cave.y+Math.sin(ang)*r;
      if(x<30||y<40||x>W.w-30||y>W.h-30||W.bank(x,y)<30)continue;
      if(s.works.some(w=>w.type==='escavacao'&&dist(w,{x,y})<40))continue;
      return {x,y,kind:'spot',uid:'spot'};
    }
    return null;
  }
  // Obras coletivas: começar um projeto ou contribuir com material e trabalho.
  const collectiveValueOn=s=>Valor.on(s)&&s.cfg.valorColetiva!==0;
  // Benefits in pub cover a visit/day, except plaza and mill which already cover four days.
  function collectiveProject(s,a,ctx,type,site,B,w,task,mais=0){
    const D=DESIGNS[type],level=w?w.level+1:type==='muro'?(site.wall||0)+1:1;
    let deliveries=0,material=0;
    for(const [k,n] of Object.entries(D.cost)){
      const lack=max(0,n*level-(w?.paid[k]||0));
      deliveries+=Math.ceil(lack/3);
      material+=lack*(ctx.V[k]??.1);
    }
    const hours=max(0,(w?hOf(w):D.h*hoursMul(s,site.x,site.y))*level-(w?.prog.h||0));
    const labor=Math.ceil(hours/(.8*max(.1,s.econ.sk(a,'b'))));
    // Nearby adults willing to share the work reduce the expected individual burden.
    let helpers=1;
    for(const b of s.agents)if(b!==a&&!b.dead&&b.adult&&b.cave&&dist(b.cave,site)<300){
      helpers+=.3*(b.solidarity??.5);
    }
    // R2-5 M6: promessas firmes de trabalho (promessa.js) contam como ajuda certa.
    if(typeof Promessa!=='undefined')helpers+=Promessa.sure(s,a,w,site,type);
    if(typeof ContaLarga!=='undefined')helpers+=mais+ContaLarga.ajuda(s,a,w); // TC-17: quem disse sim à obra
    const total=max(1,deliveries+labor+(w?0:1));
    const turns=max(1,total/helpers);
    const chance0=clamp((helpers/total)*2+(w?progress(w):0)),chance=typeof TempoRegime!=='undefined'?TempoRegime.confia(s,a,chance0,1-1/helpers):chance0;
    const flux=B/(2*(type==='praca'||type==='moinho'?20:5));
    const share=.6+.4*a.solidarity;
    return Valor.projeto(s,a,{fluxoPorMin:flux,turnosFaltam:turns,
      custoMaterial:max(material/helpers,(task.n||0)*(ctx.V[task.give]??0)),partilha:share,chanceTerminar:chance,
      custoTurno:ctx.work(task.t)+ctx.travel(task.site)});
  }
  function proposeFound(s,a,ctx,task,B){
    if(collectiveValueOn(s)){
      const conta=(b,mais)=>collectiveProject(s,a,ctx,task.design,task.at||task.site,b,null,task,mais);
      if(B>0)ctx.consider(task,(typeof ContaLarga!=='undefined'?ContaLarga.proposta(s,a,task,B,conta):null)??conta(B,0));
    }else if(B>.4)ctx.consider(task,B*1.4-ctx.work(.3)-ctx.travel(task.design==='ponte'?task.at:task.site));
  }
  function collective(s,a,ctx){
    const W=s.world;
    const open=s.works.filter(w=>!w.done&&DESIGNS[w.type].collective&&!DESIGNS[w.type].capital&&dist(w,a)<700);
    // Começar: só quem tem a ideia e vê benefício próprio suficiente.
    if(!open.some(w=>w.starter===a.id)){
      const fund=a.fund!=null?W.funds[a.fund]:null;
      if(a.designs.has('muro')&&fund?.built&&(fund.wall||0)<DESIGNS.muro.max&&!open.some(w=>w.type==='muro'&&w.fund===fund.id)){
        const B=pub(s,a,'muro',fund);proposeFound(s,a,ctx,{kind:'found',site:fund,design:'muro',t:.3},B);
      }
      if(typeof Torre!=='undefined')Torre.found(s,a,ctx,pub,proposeFound);
      if(a.designs.has('ponte')&&a.crossNeed>.3){
        const lp=W.lugarPonte(a.cave),near=!lp||W.travessiaPerto(lp)||open.some(w=>w.type==='ponte'&&W.aoLongo(w,lp)<300);
        if(!near){const site={...lp,kind:'spot',uid:'spot'};const B=pub(s,a,'ponte',site);proposeFound(s,a,ctx,{kind:'found',site:W.shore(a,site),at:site,design:'ponte',t:.3},B)}
      }
      // O ganho previsto (pub) e o trabalho já vivido na pedra (Poupanca) medem a mesma poupança: vale o maior, não a soma.
      // R1-8: moinho, templo, praça e casa de comércio nascem no lugar comum (place): o fundo pronto ou, sem fundo, o lugar vivo.
      const pl=a.designs.has('moinho')||a.designs.has('templo')||a.designs.has('praca')||a.designs.has('casacomercio')?place(s,a):null;
      if(a.designs.has('moinho')&&pl&&W.distRio(pl.x,pl.y)<180&&!s.works.some(w=>w.type==='moinho'&&dist(w,pl)<260)&&!open.some(w=>w.type==='moinho'&&dist(w,pl)<260)){const at=millSite(s,pl),B=at?max(pub(s,a,'moinho',at,ctx),typeof Poupanca!=='undefined'?Poupanca.bonus(s,a,'moinho',ctx,1/(1+.25*s.agents.filter(b=>!b.dead&&dist(b.cave,pl)<240).length)):0):0;if(at)proposeFound(s,a,ctx,{kind:'found',site:pl,at,design:'moinho',t:.3},B);}
      if(a.designs.has('cais')&&s.cfg.cais!==0&&W.distRio(a.cave.x,a.cave.y)<260&&!s.works.some(w=>w.type==='cais'&&dist(w,a.cave)<300)&&!open.some(w=>w.type==='cais'&&dist(w,a.cave)<300)){const m0=millSite(s,{x:a.cave.x,y:a.cave.y,id:null}),at=m0&&{x:m0.x,y:m0.y,kind:'spot',uid:'spot'},B=at?pub(s,a,'cais',at,ctx):0;if(at)proposeFound(s,a,ctx,{kind:'found',site:at,at,design:'cais',t:.3},B)}
      if(a.designs.has('templo')&&pl&&!s.temples.some(T=>sameP(T,pl))&&!open.some(w=>w.type==='templo'&&sameP(w,pl))){
        const B=pub(s,a,'templo',pl);proposeFound(s,a,ctx,{kind:'found',site:pl,design:'templo',t:.3},B);
      }
      if(!open.some(w=>w.starter===a.id)&&a.designs.has('praca')&&pl&&!s.works.some(w=>w.type==='praca'&&sameP(w,pl))&&plazaSite(s,pl)){
        const B=pub(s,a,'praca',pl,ctx);proposeFound(s,a,ctx,{kind:'found',site:pl,design:'praca',t:.3},B);
      }
      if(!open.some(w=>w.starter===a.id)&&a.designs.has('casacomercio')&&pl&&!s.works.some(w=>w.type==='casacomercio'&&sameP(w,pl))&&plazaSite(s,pl)){
        const B=pub(s,a,'casacomercio',pl,ctx);proposeFound(s,a,ctx,{kind:'found',site:pl,design:'casacomercio',t:.3},B);
      }
    }
    for(const w of open){
      const D=DESIGNS[w.type];
      // R2-5: um turno pago por um patrono (patrocinio.js) vale a comida esperada, mesmo para quem pouco quer a obra.
      const B=pub(s,a,w.type,w,ctx)*(typeof Zelo!=='undefined'?Zelo.fe(s,a,w):1)+(typeof ContaLarga!=='undefined'?ContaLarga.extra(s,a,w):0),paid=w.patron&&typeof Patrocinio!=='undefined'?Patrocinio.bonus(s,a,w,min(.8,hOf(w)*(w.level+1)-w.prog.h),ctx):0,guarda=typeof Mira!=='undefined'?Mira.bonus(s,a,w,min(.8,hOf(w)*(w.level+1)-w.prog.h),ctx):0;const want=B>(collectiveValueOn(s)?0:.05);if(!want&&!(paid+guarda>0))continue;
      // O que falta, e o que eu posso pôr.
      let give=null,gv=0;
      for(const [k,n] of Object.entries(D.cost)){const lack=n*(w.level+1)-w.paid[k];const mine=CavernaUso.available(a,k);if(lack>.05&&mine>.2){const x=min(lack,mine,3);if(x>gv){gv=x;give=k}}}
      const needH=hOf(w)*(w.level+1)-w.prog.h;
      const done=progress(w);
      // Bem comum: vale a parte de cada um, mais a solidariedade; quanto mais perto do fim, mais vale completar.
      const v=2.2*B*(.35+.65*done)*(.6+.4*a.solidarity)*(1+.5*(w.builders.get(a.id)||0)/(1+(w.builders.get(a.id)||0)));
      const site=w.type==='ponte'?s.world.shore(a,w):w;
      if(collectiveValueOn(s)){
        if(give&&want){
          const task={kind:'contribute',site,work:w,give,n:gv,t:.25};
          ctx.consider(task,collectiveProject(s,a,ctx,w.type,w,B,w,task));
        }
        if(needH>.05){
          const task={kind:'contribute',site,work:w,t:min(.8,needH)};
          ctx.consider(task,(B>0?collectiveProject(s,a,ctx,w.type,w,B,w,task):-ctx.work(task.t)-ctx.travel(site))+paid+guarda);
        }
        continue;
      }
      if(give&&want)ctx.consider({kind:'contribute',site,work:w,give,n:gv,t:.25},v-gv*(ctx.V[give]||.1)*.55-ctx.work(.25)-ctx.travel(site));
      if(needH>.05)ctx.consider({kind:'contribute',site,work:w,t:min(.8,needH)},v-ctx.work(min(.8,needH))-ctx.travel(site)+paid+guarda);
    }
  }
  // Cais pronto a menos de 220 px de quem parte (casa) ou do destino: a viagem de barco rende .88 da distância.
  function caisFator(s,a,site){if(s.cfg.cais===0)return 1;for(const w of s.works)if(w.done&&w.type==='cais'&&(dist(w,a.cave)<220||dist(w,site)<220))return .88;return 1}
  function mechanicalBonus(s,site){if(ForcaMotriz.on(s))return 1;return s.works.some(w=>w.done&&w.type==='moinho'&&dist(w,site)<260)?1.12:1}
  function progress(w){const D=DESIGNS[w.type];let n=0,tot=0;for(const [k,c] of Object.entries(D.cost)){n+=min(w.paid[k],c*(w.level+1));tot+=c*(w.level+1)}n+=min(w.prog.h,hOf(w)*(w.level+1))*3;tot+=hOf(w)*(w.level+1)*3;return tot?n/tot:1}
  // Benefício privado de uma obra coletiva para quem decide (vale por muitos anos de uso).
  function pub(s,a,type,site,ctx){return 2*pub0(s,a,type,site,ctx)}
  // De quem é a obra, para quem decide: com fundo, como antes (do fundo ou do grupo dele: 1; senão `out`). Sem fundo (R1-8):
  // do grupo que mora em volta do lugar (cgroup): 1; vizinho a até 250 px: .8; senão `out`.
  function mineOf(a,f,site,out){
    if(f)return a.fund===f.id||a.group>=0&&f.group===a.group?1:out;
    return a.group>=0&&site.cgroup===a.group?1:a.cave&&dist(a.cave,site)<250?.8:out;
  }
  function pub0(s,a,type,site,ctx){
    const W=s.world;
    if(type==='muro'){
      const f=site.kind==='fund'?site:W.funds[site.fund];
      const mine=a.fund===f.id?1:a.group>=0&&f.group===a.group?.6:.15;
      return mine*(.3+.6*min(2,f.attacks||0)+.6*(a.danger||0)+.6*a.threat+.2*(s.acc.raids>0?1:0));
    }
    if(type==='torre')return Torre.worth(s,a,site);
    if(type==='ponte'){
      const dy=W.travessias().reduce((v,c)=>min(v,W.aoLongo(c,site)),1e9);
      return a.crossNeed*clamp((dy-120)/500)*2.2*(W.aoLongo(a.cave,site)<400?1:.3);
    }
    if(type==='templo'){
      const f=site.kind==='fund'?site:W.funds[site.fund];
      const mine=mineOf(a,f,site,.2);
      return mine*religiosity(s,a)*2.6;
    }
    if(type==='praca'){
      // Valor de uma praça: por visita, a satisfação que dá (2+3·gosto de reunião, a .01 por ponto) mais a companhia esperada,
      // vezes os dias de uso previstos (mesmo horizonte do fundo: 25 min + idade, 5 min por dia); quem não é do fundo conta menos.
      const f=site.kind==='fund'?site:W.funds[site.fund];
      const mine=mineOf(a,f,site,.25);
      // Só conta o que uma visita rende ACIMA do valor habitual das tarefas de quem decide (`vAvg`): uma visita que perderia para
      // o trabalho de sempre não acontece, e uma praça que ninguém visita não vale construir.
      if(!ctx)return 0;
      const P=site.kind==='fund'||site.center&&site.kind==='spot'?{x:site.x+78,y:site.y,lastN:0,orn:0}:site;
      const days=min(4,(25+max(0,(s.frame-((f?f.born:site.born)||0))/FPM))/5);
      return mine*max(0,plazaNet(s,a,P,ctx)-(a.vAvg??.5))*days;
    }
    if(type==='moinho'){
      // Valor: por unidade moída, o que o moinho poupa (25% a mais de farinha e 55% do tempo, moinho.js), sem passar do que a moagem ali rende
      // no total (se nem assim compensa moer, o moinho não vale nada). Vezes o grão em casa (até 8 por viagem), menos a ida desde o abrigo,
      // vezes os dias de uso previstos. Quem não sabe moer ou não tem grão não vê valor na obra.
      if(!ctx||s.cfg.taxaMoagem===0)return 0;
      let best=0;const ida=.0031*dist(a.cave,site);
      for(const id of a.tech||[]){
        const r=s.tech.byId.get(id);if(r?.op!=='moer')continue;
        const k=r.ins[0],n=min(8,(CavernaUso.available(a,k))/r.amt[0]);if(n<.5)continue;
        const w=ctx.work(r.t*(ForcaMotriz.on(s)?ForcaMotriz.waterTime(s,site,a):.45)),poupa=ctx.gain(r.out,r.y*1.25)-ctx.gain(r.out,r.y)+ctx.work(r.t)-w;
        const rende=ctx.gain(r.out,r.y*1.25)-r.amt[0]*(ctx.V[k]??.1)*.6-w;
        best=max(best,n*min(poupa,rende)-ida);
        // Leva do dia (#598): o que a roda dá a mais que a mão na farinha que a casa come em até 3 dias, sem passar do que essa moagem rende.
        const lv=Moagem.leva(s,a,r,3,8);
        if(lv){const th=Moagem.tempoLeva(r,lv),wm=ctx.work(th*(ForcaMotriz.on(s)?ForcaMotriz.waterTime(s,site,a):.45)),na=Moagem.valorDia(s,a,r,ctx,lv,1.25)-wm,mao=Moagem.valorDia(s,a,r,ctx,lv,Moagem.yieldMul(s,a,r))-ctx.work(th)-Moagem.cost(s,a,{...r,t:th},ctx);best=max(best,min(na,na-mao)-ida)}
      }
      return best*4;
    }
    if(type==='cais'){
      // Vale para quem tem barco (ou canoa) e mora na margem; os demais pesam pouco (carona, venda de pescado).
      const hb=b=>((b.stock.cn||0)+(b.cave.stock.cn||0)+(b.stock.vl||0)+(b.cave.stock.vl||0))>=1;
      const boats=s.agents.filter(b=>!b.dead&&b.adult&&dist(b,site)<420&&hb(b)).length;
      return (hb(a)?1:.3)*(.25+.2*min(4,boats))*(dist(a.cave,site)<420?1:.4);
    }
    if(type==='casacomercio'){
      // Valor: menos viagens ao mercado (a casa fica no fundo) e sobras guardadas por outro; quem leva sobras e frequenta o mercado vale mais.
      const f=site.kind==='fund'?site:W.funds[site.fund];
      const mine=mineOf(a,f,site,.25);
      let sob=0;for(const k of s.econ.KEYS)if(CavernaUso.available(a,k)>2.5)sob++;
      return mine*(.15+.25*min(4,sob)+(s.frame-(a.atMarket??-1e9)<8*FPM?.3:0)+.3*a.cul[5]);
    }
    return 0;
  }
  // Onde fica o moinho de um fundo: chão seco na margem do rio (14 a 40 px da água), do lado do fundo e perto dele.
  function millSite(s,f){
    const W=s.world;
    for(const m of W.beiras(f)){
      for(let d=10;d<160;d+=6){
        const x=m.x+m.nx*d,y=m.y+m.ny*d,b=W.bank(x,y);
        if(b<14||x<40||x>W.w-40)continue;
        if(b>40)break;
        const p={x:Math.round(x),y:Math.round(y)};
        if(dist(p,f)>240||dist(p,f)<45||s.works.some(w=>w.type!=='escavacao'&&dist(w,p)<40)||s.temples.some(T=>dist(T,p)<50))continue;
        return f.center?{...p,kind:'spot',uid:'spot',center:f.center,via:f.via,cgroup:f.cgroup}:{...p,kind:'fund',id:f.id};
      }
    }
    return null;
  }
  // R1-8 (#513): lugar comum de uma obra coletiva. Com fundo pronto, é o fundo (como antes). Sem fundo, e com cfg.obraSemFundo
  // ligado, é o lugar vivo mais usado perto de casa: fogueira acesa (usuários nos últimos 30 min), poço pronto (abrigos a até
  // 200 px) ou o próprio conjunto de abrigos (centro de ≥3 abrigos a até 200 px). Vence o que tem mais gente, com mínimo de 3.
  // O lugar leva o grupo dominante de quem mora em volta (cgroup), usado para medir de quem é a obra.
  const CENTROS=new WeakMap();
  function place(s,a){
    const W=s.world,fund=a.fund!=null?W.funds[a.fund]:null;
    if(fund?.built)return fund;
    if(s.cfg.obraSemFundo===0||!a.cave)return null;
    const memo=CENTROS.get(a.cave);if(memo&&memo.tick===s.tick)return memo.p;
    const homes=new Map();for(const b of s.agents)if(!b.dead&&b.cave&&!homes.has(b.cave))homes.set(b.cave,b);
    const around=(p,r)=>{let n=0;const gs=new Map();for(const [c,b] of homes)if(abs(c.x-p.x)<r&&dist(c,p)<r){n++;if(b.group>=0)gs.set(b.group,(gs.get(b.group)||0)+1)}let g=null,gn=0;for(const [k,v] of gs)if(v>gn){gn=v;g=k}return {n,g}};
    let best=null,bn=2;
    for(const h of s.hearths||[]){
      if(h.dead||!h.lit||dist(h,a.cave)>400)continue;
      let n=0;for(const t of h.users?.values()||[])if(s.frame-t<30*FPM)n++;
      if(n>bn){bn=n;best={x:h.x,y:h.y,via:'fogueira',g:h.group??around(h,200).g}}
    }
    for(const w of s.works){
      if(!w.done||w.dead||w.type!=='poco'||dist(w,a.cave)>400)continue;
      const r=around(w,200);if(r.n>bn){bn=r.n;best={x:w.x,y:w.y,via:'poco',g:r.g}}
    }
    {const r=around(a.cave,200);if(r.n>bn){let x=0,y=0,k=0;for(const c of homes.keys())if(abs(c.x-a.cave.x)<200&&dist(c,a.cave)<200){x+=c.x;y+=c.y;k++}bn=r.n;best={x:Math.round(x/k),y:Math.round(y/k),via:'abrigos',g:r.g}}}
    // R2-6 c: um lugar que virou sagrado pelo histórico (sacrahist.js) a até 400 px é o lugar comum preferido.
    {const sh=typeof SacraHist!=='undefined'?SacraHist.near(s,a.cave,400):null;if(sh)best={x:Math.round(sh.x),y:Math.round(sh.y),via:'sacra',g:around(sh,200).g}}
    const p=best&&{kind:'spot',uid:'centro',x:best.x,y:best.y,center:'C'+Math.round(best.x/60)+','+Math.round(best.y/60),via:best.via,cgroup:best.g,born:s.frame};
    CENTROS.set(a.cave,{tick:s.tick,p});
    return p;
  }
  // A obra ou o templo já ocupam este lugar comum? (fundo: mesmo id, como antes; lugar sem fundo: qualquer outra do mesmo tipo
  // a menos de 500 px, para que abrigos vizinhos se juntem à obra que já existe em vez de dividir o esforço entre várias)
  const sameP=(o,p)=>p.kind==='fund'?o.fund===p.id:dist(o,p)<500;
  // Texto do lugar: igual ao antigo quando é fundo.
  const lugar=(p,prep)=>p.kind==='fund'||p.fund!=null?prep+' fundo '+((p.kind==='fund'?p.id:p.fund)+1):p.via==='fogueira'?'junto à fogueira':p.via==='poco'?'junto ao poço':p.via==='sacra'?'junto ao lugar sagrado':'entre os abrigos';
  // Onde fica a praça de um fundo: primeiro ponto em terra firme ao redor, sem outra obra em cima.
  function plazaSite(s,f){
    const W=s.world;
    for(let k=0;k<8;k++){
      const ang=k/8*6.283+.4,x=f.x+Math.cos(ang)*78,y=f.y+Math.sin(ang)*78*.7;
      if(x<40||y<50||x>W.w-40||y>W.h-40||W.bank(x,y)<30)continue;
      if(s.works.some(w=>w.type!=='escavacao'&&dist(w,{x,y})<50)||s.temples.some(T=>dist(T,{x,y})<50))continue;
      return {x:Math.round(x),y:Math.round(y)};
    }
    return null;
  }
  // Ornamentar: conchas postas num templo ou numa praça elevam a satisfação de cada visita em 30% por nível (até 3). O valor para
  // quem decide é esse ganho marginal, a .01 por ponto, para quem frequentaria (ele pesa 1; os outros, pela solidariedade),
  // nos dias de uso previstos; o custo são as conchas ao preço de quem as tem, mais trabalho e viagem.
  const baseSat=(s,b,P)=>P.kind==='temple'?3+5*b.cul[2]+2*(b.faith||.3):2+3*b.cul[2];
  function adorn(s,a,ctx){
    if(Life.isNight(s))return;
    const kin=a.solidarity*(s.cfg.collective??1),Vc=ctx.V.c||.2;
    for(const P of [...s.temples,...s.works.filter(w=>w.type==='praca'&&w.done)]){
      const orn=P.orn||0;if(orn>=3)continue;
      const d=s.world.reach(a,P);if(d>700)continue;
      const n=.6*(1+orn);if(!has(a,'c',n))continue;
      let gain=0;
      for(const b of s.agents){
        if(!b.adult||dist(b,P)>450)continue;
        const use=P.kind==='temple'?min(1,religiosity(s,b)):b.cul[2];
        gain+=(b===a?1:clamp(kin))*.01*.3*baseSat(s,b,P)*use;
      }
      const days=min(4,(25+max(0,(s.frame-(P.born||0))/FPM))/5);
      ctx.consider({kind:'adorn',site:P,n,t:.25},gain*days-n*Vc-ctx.work(.25)-ctx.travel(P));
    }
  }
  // A praça: uma visita por dia, de dia; vale a satisfação, a companhia esperada (quem mora perto e gosta de se reunir) e a
  // distância cultural do estilo da praça.
  function plaza(s,a,ctx){
    if(Life.isNight(s)||a.didPlaza===Life.day(s))return;
    let best=null,bd=1e9;
    for(const P of s.works)if(P.type==='praca'&&P.done){const d=s.world.reach(a,P);if(d<bd&&d<700){bd=d;best=P}}
    if(!best)return;
    ctx.consider({kind:'plaza',site:best,t:.3},plazaNet(s,a,best,ctx));
  }
  // Valor líquido de uma visita: satisfação ganha (a .01 por ponto, mais se está insatisfeito) + companhia esperada (quem gosta de
  // se reunir e mora perto) − distância cultural do estilo da praça − trabalho − viagem.
  function plazaNet(s,a,P,ctx){
    const g=(2+3*a.cul[2])*(1+.3*(P.orn||0));
    let near=0;for(const b of s.agents)if(b!==a&&b.adult&&dist(b,P)<450&&b.cul[2]>.4)near++;
    const company=log1p(max(P.lastN||0,.25*near))*.3*(.5+a.cul[2]);
    const cd=P.style?Life.cdist({cul:P.style.cul},a):0;
    // Laços: cada presença soma .015 de laço com cada outro presente (mesma conta do rito). Um ponto de laço vale o bônus de
    // pacto (.08, social.js pactUtility) mais a defesa de um aliado (.12 × ataque esperado × dano × horizonte, como no abrigo).
    const others=max(P.lastN||0,.25*near),ar=Social.attackRate(s,a.danger);
    const dmg=1.6*(16+14*.5)/34,tieUnit=.08+.12*ar*dmg*25;
    // Ajuda na fome: quem passa por aqui e mais tarde fica sem comida recebe parte da produção de quem está por perto
    // (social.js: gift = min(.45, .22·solidariedade·altruísmo·(1+carência)) da produção). Valor = chance de ficar sem comida
    // (fração observada de adultos sem estoque) × o que os vizinhos presentes dariam × valor da comida × chance de ser lembrado
    // por quem o viu na praça (laço crescente, saturando em .5).
    const E=s.econ;let poor=0,adults=0,gifts=0,seen=0;
    for(const b of s.agents){
      if(!b.adult)continue;adults++;
      if(E.foodOf(b.cave.stock)+E.foodOf(b.stock)<1)poor++;
      if(b===a||dist(b,P)>450||b.cul[2]<=.4)continue;
      gifts+=min(.45,.22*b.solidarity*s.cfg.altruism*(1+clamp((60-a.energy)/60)))*(E.FOOD.reduce((v,k)=>v+(b.rate[k]||0),0)*5);
      seen++;
    }
    const pPoor=adults?poor/adults:0,known=min(1,(a.ties?a.ties.size:0)/max(1,seen))*.5+.25;
    // Cada doador ajuda um necessitado por vez: a minha parte é a dos presentes dividida entre todos os sem comida.
    const hungerAid=pPoor*(gifts/max(1,poor))*(ctx.V.f||.5)*known*.25;
    const tieGain=.015*others*tieUnit*(.5+a.solidarity)+hungerAid;
    if(s.probePlaza)s.probePlaza({sat:.01*g*(1+max(0,50-(a.sat??50))/25),company,tieGain,tieUnit,ar,others,vAvg:a.vAvg,hungerAid,pPoor,gifts});
    return .01*g*(1+max(0,50-(a.sat??50))/25)+company+tieGain-.3*cd-ctx.work(.3)-ctx.travel(P);
  }  const religiosity=(s,a)=>(.5*(a.cul[1]+a.cul[2]))*(.6+.8*(a.faith||.3))*(1+uncertainty(s,a));
  // Ritos no templo: ao entardecer; vale pela fé, pela incerteza do momento e pela companhia esperada.
  function rite(s,a,ctx){
    if(!s.temples.length)return;
    const dusk=Life.isDusk(s),night=Life.isNight(s);if(!dusk&&!night)return;
    let best=null,bd=1e9;
    for(const T of s.temples){const d=s.world.reach(a,T);if(d<bd&&d<900){bd=d;best=T}}
    // Ao entardecer vem quem mora até longe; já de noite, só quem mora perto.
    if(!best||night&&!dusk&&bd>300)return;
    if(a.didRite===Life.day(s))return;
    const R=religiosity(s,a),creed=Life.cdist({cul:best.creed},a);
    const day=Life.day(s);
    if(dusk&&best.call?.day!==day){
      const leaders=s.groups.find(g=>g.id===best.group)?.gov?.rito?.holders||[];
      const host=[best.officiant,...leaders].map(id=>s.all[id]).find(x=>x&&!x.dead&&dist(x,best)<900);
      if(host){
        const ids=new Set([host.id]);
        for(const b of s.agents)if(b.adult&&b.energy>40&&dist(b,host)<450&&
          (b.group===host.group&&host.group>=0||b.defer?.rito?.get(host.id)>0)&&religiosity(s,b)>.35)ids.add(b.id);
        best.call={day,ids};
      }
    }
    const expected=best.call?.day===day&&best.call.ids.has(a.id)?min(6,best.call.ids.size-1):0;
    const company=log1p(max(expected,best.gather?.ids.size||best.lastN||0))*.3*(.5+a.cul[2]);
    const v=R*(2.3+1.2*uncertainty(s,a))+company+.01*max(0,50-a.sat)-.6*creed-ctx.work(.35)-ctx.travel(best);
    ctx.consider({kind:'rite',site:best,t:.35},v);
  }
  // ---------- Execução ----------
  const KINDS=new Set(['construct','found','contribute','rite','plaza','adorn']);
  function label(s,a,t){
    const cap=DESIGNS[t.design||t.work?.type];
    if(cap?.capital)return [(t.kind==='found'?'Marcando ':'Trabalhando em ')+cap.name,'build'];
    if(t.kind==='construct')return [t.design==='escavacao'?'Escavando o chão':t.design==='carroca'?'Montando uma carroça com rodas':'Construindo '+(t.design==='poco'?'um poço':'uma '+DESIGNS[t.design].name),'build'];
    if(t.kind==='found')return ['Marcando o lugar de '+(t.design==='torre'?'uma torre de vigia':t.design==='ponte'?'uma ponte':t.design==='templo'?'um templo':t.design==='praca'?'uma praça':t.design==='casacomercio'?'uma casa de comércio':t.design==='moinho'?'um moinho':t.design==='cais'?'um cais':'um muro'),'build'];
    if(t.kind==='contribute')return [(t.give?'Levando material para ':'Trabalhando em ')+(t.work.type==='torre'?'a torre de vigia':t.work.type==='ponte'?'a ponte':t.work.type==='templo'?'o templo':t.work.type==='praca'?'a praça':t.work.type==='casacomercio'?'a casa de comércio':t.work.type==='moinho'?'o moinho':t.work.type==='cais'?'o cais':'o muro'),'build'];
    if(t.kind==='plaza')return ['Passando um tempo na praça','ritual'];
    if(t.kind==='adorn')return ['Enfeitando '+(t.site.kind==='temple'?'o templo':'a praça')+' com conchas','build'];
    if(t.kind==='rite')return ['Participando de um rito no templo','ritual'];
  }
  // Devolve a qualidade da obra (1 = material de costume): a parte improvisada com bem de folga menor que a do material de costume
  // (f/.7 < 1, ver improv) rende uma obra pior na mesma proporção. Desempenho pelas partes (RE-13D, 3º passo).
  function pay(s,a,cost,m){
    let tot=0,bad=0;
    for(const [k,n0] of Object.entries(cost)){tot+=n0;
      let n=n0;
      // Primeiro o bem refinado (rende mais por unidade), depois o bruto.
      for(const [g,f] of subs(k)){if(n<=1e-9)break;const x=s.econ.use(a,g,n/f);if(x>0){m.input[g]=(m.input[g]||0)+x;n-=x*f;s.wstats.refinado=(s.wstats.refinado||0)+x}}
      if(n>1e-9){const x=s.econ.use(a,k,n);m.input[k]+=x;n-=x}
      // Faltando o bruto, improvisa com o que atende à mesma função (rende menos).
      for(const [g,f] of improv(k)){if(n<=1e-9)break;const x=s.econ.use(a,g,n/f);if(x>0){m.input[g]=(m.input[g]||0)+x;n-=x*f;bad+=x*f*(1-min(1,f/.7));s.wstats.improviso=(s.wstats.improviso||0)+x}}
    }
    return tot>0?1-bad/tot:1;
  }
  function finish(s,a,t){
    const m=s.acc,W=s.world,D=DESIGNS[t.design||t.work?.type];
    if(t.kind==='construct'){
      if(t.design==='silo'&&CapitalColetivo.on(s)&&a.cave.silo)return 0;
      if(!affordable(a,D.cost)){a.detail='Faltou material.';return 0}
      const chao=D.predio?Predio.lugar(s,a,t.design):null;if(D.predio&&!chao){a.detail='Não havia chão livre para a obra.';return 0}
      // Margem d'água (Issue #133): obra de casa não se ergue na beira de lago, rio ou mar (W.bank < 14 px); procura chão firme em volta do abrigo e, sem achar, não gasta o material.
      let spot=null;if(!['carroca','escavacao'].includes(t.design)){const off0=(a.id*37%5-2)*7;spot=s.cfg.margemAgua===0?{x:a.cave.x+18+off0,y:a.cave.y+14}:placeDry(s,a.cave,off0);if(!spot){a.detail='Não havia chão firme perto do abrigo para a obra.';s.tot.obraMolhada=(s.tot.obraMolhada||0)+1;return 0}}
      const q=pay(s,a,D.cost,m);a.exp.b=(a.exp.b||0)+D.h;
      if(t.design==='carroca'){s.econ.produce(s,a,'cr',1);s.emit('build',a.id,a.name+' montou uma carroça com rodas.',1);a.detail='Montou uma carroça.';s.wstats.built++;return 1}
      if(t.design==='escavacao')return dig(s,a,t.site);
      const off=(a.id*37%5-2)*7;
      const w=make(s,t.design,spot.x,spot.y,{home:a.cave,owner:a.id,done:true});
      if(typeof ContaHoras!=='undefined')ContaHoras.capitalBuild(s,a,'obra',w.type,1);
      if(q<1-1e-9){w.q=q;s.wstats.obraFraca=(s.wstats.obraFraca||0)+1}
      ObraNova.built(s,a,w);if(chao){w.x=chao.x;w.y=chao.y;Predio.built(s,a,w,chao)}
      s.wstats.built++;s.emit('build',a.id,a.name+' construiu '+(t.design==='poco'?'um poço':'uma '+D.name)+' junto ao abrigo.',1,w.x,w.y);
      a.detail='Construiu '+(t.design==='poco'?'um poço':'uma '+D.name)+'.';
      return 1;
    }
    if(t.kind==='found'){
      const at=t.at||t.site;
      if(D?.capital&&!CapitalColetivo.on(s))return 0;
      const open=s.works.some(w=>!w.done&&w.type===t.design&&dist(w,at)<200);
      if(open)return 0;
      const w=make(s,t.design,at.x,at.y,{fund:at.kind==='fund'?at.id:null,starter:a.id,level:t.design==='muro'?(at.wall||0):0,group:a.group,...(at.center?{center:at.center,via:at.via,cgroup:at.cgroup}:{})});
      w.builders.set(a.id,.3);if(typeof ContaLarga!=='undefined')ContaLarga.comecou(s,a,w);
      if(typeof LugarObra!=='undefined')LugarObra.marca(s,a,w,at);
      if(D.capital){CapitalColetivo.started(s,a,w,t);return 1}
      if(t.design==='praca'||t.design==='casacomercio'){const ps=plazaSite(s,at);if(!ps){w.done=true;w.dead=true;s.works.splice(s.works.indexOf(w),1);s.objects.delete(w.uid);return 0}w.x=ps.x;w.y=ps.y}
      if(at.center){const T=s.tot??={};T.obraSemFundo=(T.obraSemFundo||0)+1;T['obraSemFundo_'+at.via]=(T['obraSemFundo_'+at.via]||0)+1}
      s.emit('build',a.id,a.name+' começou '+(t.design==='torre'?'uma torre de vigia':t.design==='ponte'?'uma ponte sobre o rio':t.design==='templo'?'a construção de um templo '+lugar(at,'no'):t.design==='praca'?'uma praça '+lugar(at,'junto ao'):t.design==='casacomercio'?'uma casa de comércio '+lugar(at,'junto ao'):t.design==='moinho'?'um moinho na margem do rio, '+(at.center?lugar(at,''):'perto do fundo '+(at.id+1)):t.design==='cais'?'um cais na margem do rio':'um muro em volta do fundo '+(at.id+1))+'. Precisa de ajuda.',1,w.x,w.y);
      a.detail='Marcou o lugar da obra.';
      return 1;
    }
    if(t.kind==='contribute'){
      const w=t.work;if(!w||w.done||w.dead)return 0;
      let got=0;const antesConta=progress(w);
      if(t.give){const x=D.capital?CapitalColetivo.payMaterial(s,a,w,t):s.econ.use(a,t.give,t.n);if(x<=0&&D.capital)return 0;m.input[t.give]+=x;w.paid[t.give]+=x;got=x;a.detail='Levou '+x.toFixed(1).replace('.',',')+' de '+s.econ.GOODS[t.give].name+' para a obra.'}
      else{const skill=s.econ.sk(a,'b');const time=D.capital?min(t.t,max(0,hOf(w)*(w.level+1)-w.prog.h)/max(.1,skill)):t.t;if(D.capital&&(!(time>0)||!CapitalColetivo.payLabor(s,a,w,{...t,t:time,wage:t.wage?t.wage*time/t.t:0,promise:t.promise?t.promise*time/t.t:0})))return 0;w.prog.h+=time*skill;got=time;a.exp.b=(a.exp.b||0)+time;a.detail='Trabalhou na obra.'}
      w.builders.set(a.id,(w.builders.get(a.id)||0)+(t.give?.5:t.t));
      if(!t.give&&w.patron&&typeof Patrocinio!=='undefined')Patrocinio.shift(s,a,w,t);
      if(!t.give&&w.pledges&&typeof Promessa!=='undefined')Promessa.shift(s,a,w,t);
      if(typeof ContaHoras!=='undefined')ContaHoras.capitalBuild(s,a,'obra',w.type,max(0,progress(w)-antesConta));
      if(!t.give&&!t.wage&&!t.promise&&typeof Mira!=='undefined')Mira.turno(s,a,w,t.t);
      if(progress(w)>=.999)complete(s,w);
      return got;
    }
    if(t.kind==='plaza'){
      const P=t.site;if(!P||!P.done||dist(a,P)>90)return 0;
      a.didPlaza=Life.day(s);if(typeof Reify!=='undefined')Reify.bump(a,'work:'+P.id,.08);P.gather??={frame:s.frame,ids:new Set()};P.gather.ids.add(a.id);
      a.sat=clamp(a.sat+(2+3*a.cul[2])*(1+.3*(P.orn||0)),0,100);
      // O estilo da praça (a cultura média de quem a ergueu e a frequenta) puxa devagar quem passa por ela.
      const k=.03*(s.cfg.drift??1);
      for(let i=0;i<6;i++)a.cul[i]=clamp(a.cul[i]+k*(P.style.cul[i]-a.cul[i]));
      a.detail='Passou um tempo na praça.';return .3;
    }
    if(t.kind==='adorn'){
      const P=t.site;if(!P||(P.orn||0)>=3||!has(a,'c',t.n))return 0;
      m.input.c+=s.econ.use(a,'c',t.n);P.orn=(P.orn||0)+1;s.wstats.orn=(s.wstats.orn||0)+1;
      s.emit('build',a.id,a.name+' enfeitou '+(P.kind==='temple'?'o templo '+lugar(P,'do'):'a praça '+lugar(P,'do'))+' com conchas (ornamento '+P.orn+').',1,P.x,P.y);
      // Força simbólica (SPEC §15.2): o enfeite carrega a tradição de quem o fez (P.religId, de a.religId) e reforça a crença no ente entre quem mora perto
      // e se identifica com ela (mesma tradição, ou sem tradição); quanto mais enfeitado, maior o reforço. cfg.ornSimbolo=0 desliga.
      if(s.cfg.ornSimbolo!==0&&typeof Reify!=='undefined'){
        if(a.religId!=null&&P.religId==null)P.religId=a.religId;
        const key=(P.kind==='temple'?'temple:':'praca:')+P.id;let n=0;
        for(const b of s.agents)if(!b.dead&&b.adult&&dist(b,P)<450&&(P.religId==null||b.religId==null||b.religId===P.religId)){Reify.bump(b,key,.02*P.orn);n++}
        s.wstats.ornCrentes=(s.wstats.ornCrentes||0)+n;
      }
      a.detail='Enfeitou '+(P.kind==='temple'?'o templo':'a praça')+'.';return .25;
    }
    if(t.kind==='rite'){
      const T=t.site;if(!T||dist(a,T)>90)return 0;
      a.didRite=Life.day(s);if(typeof Reify!=='undefined'){if(s.cfg.reifyReform===0)Reify.bump(a,'temple:'+T.id,.08);else Reify.bumpCRED(a,'temple:'+T.id)}
      T.gather??={frame:s.frame,ids:new Set()};T.gather.ids.add(a.id);
      // Efeito cultural: aproxima do credo do templo e dos outros presentes; reunir dá ânimo.
      const k=.06*(s.cfg.drift??1);
      for(let i=0;i<6;i++)a.cul[i]=clamp(a.cul[i]+k*(T.creed[i]-a.cul[i]));
      a.sat=clamp(a.sat+(3+5*a.cul[2]+2*a.faith)*(1+.3*(T.orn||0)),0,100);
      a.didRitual.fire=true;
      // Oferenda: quem valoriza o fogo queima um pouco de comida ou conchas.
      if(a.cul[1]>.55){for(const k2 of ['c','f','g']){if(CavernaUso.available(a,k2)>.5){const x=s.econ.use(a,k2,.3);m.input[k2]+=x;m.offerings++;break}}}
      a.detail='Participou de um rito no templo.';
      return .3;
    }
    return 0;
  }
  function complete(s,w){
    const W=s.world,D=DESIGNS[w.type];
    w.done=true;
    if(D.capital&&!CapitalColetivo.complete(s,w)){w.dead=true;s.objects.delete(w.uid);return}
    s.wstats.built++;
    // Estilo: a cultura média de quem construiu (a mesma conta do credo do templo).
    {const bs=[...w.builders.keys()].map(id=>s.all[id]).filter(b=>b&&!b.dead);w.style={cul:[0,1,2,3,4,5].map(i=>bs.reduce((v,b)=>v+b.cul[i],0)/max(1,bs.length)||.5)};w.orn=0}
    const names=[...w.builders.keys()].map(id=>s.all[id]?.name).filter(Boolean);
    const who=names.length>3?names.slice(0,3).join(', ')+' e mais '+(names.length-3):names.join(', ');
    if(w.type==='muro'){
      const f=W.funds[w.fund];f.wall=(f.wall||0)+1;
      s.emit('build',null,'Terminaram o muro do fundo '+(f.id+1)+' (nível '+f.wall+'): '+who+'.',1,f.x,f.y);
    }else if(w.type==='ponte'){
      const br=W.addBridge(w);br.work=w;br.integrity=1;w.bridge=br;
      s.emit('build',null,'Uma nova ponte atravessa o rio, obra de '+who+'.',1,w.x,w.y);
    }else if(w.type==='praca'){
      const f=W.funds[w.fund];
      s.emit('build',null,'Ergueram uma praça '+lugar(w,'junto ao')+': '+who+'.',1,w.x,w.y);
    }else if(w.type==='casacomercio'){
      w.cons=[];w.keeper=null;
      s.emit('build',null,'Ergueram uma casa de comércio '+lugar(w,'junto ao')+': '+who+'.',1,w.x,w.y);
    }else if(w.type==='cais'){
      s.emit('build',null,'Ergueram um cais na margem do rio: '+who+'.',1,w.x,w.y);
    }else if(w.type==='torre'){
      s.torreN=(s.torreN||0)+1;s.emit('build',null,'Ergueram uma torre de vigia: '+who+'.',1,w.x,w.y);
    }else if(w.type==='moinho'){
      s.emit('build',null,'Ergueram um moinho na margem do rio: '+who+'.',1,w.x,w.y);
    }else if(w.type==='templo'){
      const f=W.funds[w.fund];
      const list=[...w.builders.keys()].map(id=>s.all[id]).filter(b=>b&&!b.dead);
      const creed=[0,1,2,3,4,5].map(i=>list.reduce((v,b)=>v+b.cul[i],0)/max(1,list.length));
      // R1-8: sem fundo, o templo fica onde a obra foi erguida (perto do lugar comum) e não pertence a fundo nenhum.
      const T={id:s.temples.length,uid:'T'+s.temples.length,kind:'temple',x:f?f.x+70:w.x,y:f?f.y-40:w.y,fund:f?f.id:null,group:w.group,creed,officiant:null,rites:0,lastN:0,orn:0,born:s.frame,founders:[...w.builders.keys()]};
      s.temples.push(T);s.register(T);w.temple=T.id;w.x=T.x;w.y=T.y;
      if(!f){T.via=w.via;T.cgroup=w.cgroup}
      s.emit('ritual',null,'Ergueram um templo '+lugar(w,'junto ao')+': '+who+'.',1,T.x,T.y);
    }
    D;
  }
  // Fim do rito: efeitos de grupo e o gancho para a parte social.
  function closeRite(s,T){
    const ps=[...T.gather.ids].map(id=>s.all[id]).filter(b=>b&&!b.dead&&dist(b,T)<160);
    T.gather=null;if(!ps.length)return;
    s.labRite?.(T,ps);
    T.rites++;T.lastN=ps.length;s.wstats.rites++;s.acc.rites=(s.acc.rites||0)+1;
    // O credo se move devagar com quem frequenta; laços entre os presentes.
    const mean=[0,1,2,3,4,5].map(i=>ps.reduce((v,b)=>v+b.cul[i],0)/ps.length);
    for(let i=0;i<6;i++)T.creed[i]+=.08*(mean[i]-T.creed[i]);
    for(const a of ps)for(const b of ps)if(a!==b&&a.ties)a.ties.set(b.id,min(1,(a.ties.get(b.id)||0)+.015));
    T.pending={frame:s.frame,crisis:crisis(s,T),ids:ps.map(b=>b.id)};
    if(ps.length>=3&&s.rng()<.3)s.emit('ritual',null,ps.length+' pessoas se reuniram no templo '+lugar(T,'do')+'.',1,T.x,T.y);
    if(typeof Social!=='undefined'&&typeof Social.rite==='function')Social.rite(s,T,ps);
  }
  // Escavação: o que se encontra depende do subsolo (altitude e bioma), que ninguém vê antes.
  function dig(s,a,site){
    const W=s.world,m=s.acc,rng=s.rng;
    const e=W.elev(site.x,site.y),b=W.biome(site.x,site.y);
    const w=make(s,'escavacao',site.x,site.y,{owner:a.id,done:true});
    if(rng()<.04){Life.hurt(s,a,10,'desabamento');if(typeof Health!=='undefined')Health.wound(s,a,10);s.emit('attack',a.id,a.name+' se feriu num desabamento da escavação.',8);a.detail='A escavação desabou.';return 0}
    let res=null;
    const u=rng();
    if(e>.55)res=u<.45?'o':u<.85?'s':null;
    else if(b==='deserto')res=u<.35?'l':u<.6?'o':null;
    else if(b==='varzea'||b==='pantano')res=u<.6?'a':null;
    else res=u<.3?'s':u<.45?'a':u<.55?'o':null;
    if(res){
      const max0=res==='o'?8:res==='s'?10:7;
      if(res!=='s'){const d={id:W.deposits.length,uid:'d'+W.deposits.length,kind:'deposit',res,x:site.x,y:site.y,stock:max0*.8,max:max0,regen:.002,living:false,variant:floor(rng()*12),biome:b,claims:new Map(),guards:new Set(),crew:0,dug:true};W.deposits.push(d);s.register(d)}
      else{const rock={id:W.rocks.length,uid:'r'+W.rocks.length,kind:'rock',x:site.x,y:site.y,stock:max0,max:max0,variant:floor(rng()*12),claims:new Map(),guards:new Set(),crew:0,biome:b,dug:true};W.rocks.push(rock);s.register(rock)}
      w.found=res;
      s.emit('stone',a.id,a.name+' escavou e encontrou '+(res==='o'?'um veio de minério':res==='s'?'uma laje de pedra':res==='l'?'uma camada de sal':'um barreiro de argila')+'.',1,site.x,site.y);
      a.detail='Encontrou '+s.econ.GOODS[res].name+' na escavação.';
    }else{
      // Às vezes só se acham conchas antigas no fundo da terra.
      if(rng()<.3){const x=.6;s.econ.produce(s,a,'c',x);a.detail='Achou conchas antigas na escavação.';w.found='c'}
      else a.detail='Escavou, mas não achou nada.';
    }
    return 1;
  }
  return {use,conceive,init,minute,options,label,finish,values,KINDS,DESIGNS,make,placeDry,pub,place,FUNCS,NEED,materialFor,improv,expectQ,progress,pay,tem:has,religiosity,plazaNet,mechanicalBonus,caisFator,capOf,crowdOf};
})();
