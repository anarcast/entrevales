/* Culinária aberta.
   Um prato é qualquer combinação de um a quatro ingredientes com um modo de preparo
   (cru, assado no fogo, cozido na panela, no forno da fornalha, fermentado ou decantado no decantador).
   Não há lista de receitas. O que cada prato rende é calculado por funções escondidas e pouco lineares:
   - dimensão biológica: digestibilidade de cada ingrediente no preparo (o amido cru quase não se aproveita),
     equilíbrio de nutrientes (média geométrica saturada: falta de um limita os outros), sinergias
     (gordura com vitaminas, grão com feijão), toxinas e micróbios que o preparo destrói ou não;
   - dimensão cultural: harmonia dos aromas (cada mundo sorteia a "química" dos aromas), contrastes
     de sabor (doce e ácido, sal e doce, gordura e acidez), intensidade preferida (que se acostuma),
     complexidade preferida, familiaridade, tradição do grupo, prestígio dos ingredientes raros e
     a refeição partilhada.
   Os agentes não conhecem essas funções. Cada um guarda o que observou ao comer e um modelo simples
   (aditivo, por ingrediente, par e preparo) que corrige a cada refeição. Escolhem o prato pelo valor
   esperado mais um bônus de exploração: experimentam o que ainda não conhecem quando vale a pena.
   As preferências de um grupo se tornam tradição e as cozinhas dos grupos se diferenciam. */
const Cuisine = (() => {
  'use strict';
  const {min,max,exp,sqrt,abs,log1p,floor,tanh}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  // Nutrientes: carboidrato, proteína, gordura, vitaminas, minerais. Sabores: doce, salgado, ácido, amargo, umami, picante.
  // starch: amido que só se aproveita cozido · tox: toxina natural · mic: micróbios · anti: conserva e protege.
  const ING={
    f:{n:[.7,0,0,.8,.1],t:[.8,0,.4,0,0,0]},
    g:{n:[1,.3,.05,.1,.2],t:[.2,0,0,.1,.1,0],starch:.9},
    m:{n:[0,1,.5,.1,.4],t:[0,.1,0,0,.7,0],mic:.6},
    p:{n:[0,.9,.4,.3,.5],t:[0,.2,0,0,.6,0],mic:.6},
    r:{n:[.9,.1,0,.2,.2],t:[.2,0,0,.2,0,0],starch:.8,tox:.4},
    u:{n:[.1,.2,0,.5,.3],t:[0,0,0,.1,.9,0],tox:.2},
    n:{n:[.15,.5,.9,.1,.5],t:[.2,0,0,.15,.2,0]},
    q:{n:[0,0,0,.2,.1],t:[0,0,.1,.2,0,.95],anti:.6,amt:.3},
    z:{n:[0,0,0,.3,.2],t:[0,0,0,.6,0,.1],anti:.2,amt:.3},
    y:{n:[.6,.8,.05,.1,.4],t:[0,0,0,.1,.2,0],starch:.7,tox:.5},
    t:{n:[.9,0,0,.2,.3],t:[1,0,0,0,0,0]},
    i:{n:[1,0,0,0,.05],t:[1,0,0,0,0,0],anti:.5,amt:.4},
    e:{n:[0,.8,.5,.4,.2],t:[0,0,0,0,.3,0],mic:.5},
    h:{n:[.3,.4,.5,.2,.5],t:[.2,0,0,0,.1,0],mic:.5},
    l:{n:[0,0,0,0,.3],t:[0,1,0,0,0,0],anti:.7,amt:.15},
    v:{n:[0,0,0,.6,.1],t:[0,0,0,.4,0,0],amt:.5}
  };
  // Preparo: digestibilidade do amido, toxina e micróbios que restam, vitaminas que restam,
  // reação de tostar (umami e doce), acidez da fermentação, refinamento (caldo claro).
  const METH={
    cru:{name:'cru',st:null,dig:.25,tox:1,mic:1,vit:1,roast:0,acid:0,blend:0,fuel:0,t:.2,lvl:0},
    assado:{name:'assado',st:'fogo',dig:.7,tox:.6,mic:.15,vit:.75,roast:.3,acid:0,blend:.1,fuel:.15,t:.35,lvl:1},
    cozido:{name:'cozido',st:'panela',dig:.95,tox:.2,mic:.05,vit:.55,roast:0,acid:0,blend:.6,fuel:.2,t:.45,lvl:2},
    forno:{name:'no forno',st:'fornalha',dig:.9,tox:.4,mic:.05,vit:.6,roast:.45,acid:0,blend:.35,fuel:.3,t:.5,lvl:3},
    fermentado:{name:'fermentado',st:'decantador',dig:.6,tox:.3,mic:.35,vit:1.3,roast:0,acid:.6,blend:.4,fuel:0,t:.4,lvl:3},
    decantado:{name:'decantado',st:'decantador',dig:.95,tox:.15,mic:.05,vit:.7,roast:0,acid:0,blend:.7,fuel:.2,t:.55,lvl:4,refine:.4}
  };
  const NEED=[1,.6,.35,.5,.4];
  const names={cru:'salada de',assado:'assado de',cozido:'cozido de',forno:'torta de',fermentado:'conserva de',decantado:'caldo claro de'};

  function init(s){
    const rng=World.random(s.cfg.seed+'aromas');
    // Química dos aromas deste mundo: cada ingrediente tem uma "assinatura" de seis compostos.
    const aroma={};for(const k of Object.keys(ING))aroma[k]=Array.from({length:6},()=>rng()<.4?0:rng());
    s.cuisine={aroma,dishes:new Map(),groups:new Map(),meals:0,inventions:0,log:[],best:null};
    for(const a of s.agents)prep(s,a);
  }
  function prep(s,a){
    a.cook??=new Map();a.cw??=new Map();a.cb??=1.8+.6*s.rng();
    a.palate??={heat:.15+.35*s.rng(),complex:.2+.5*(a.cul?.[2]??.5),sweet:.3+.4*s.rng()};
    a.nut??={vit:.6,prot:.6};
  }
  // ---------- Funções escondidas ----------
  const cos=(u,v)=>{let d=0,a=0,b=0;for(let i=0;i<u.length;i++){d+=u[i]*v[i];a+=u[i]*u[i];b+=v[i]*v[i]}return a&&b?d/sqrt(a*b):0};
  function truth(s,ings,meth){
    const M=METH[meth];
    const N=[0,0,0,0,0],T=[0,0,0,0,0,0];
    let energy=0,tox=0,mic=0,anti=0,Q=0;
    for(const k of ings){
      const I=ING[k],q=I.amt||1;Q+=q;
      const st=I.starch||0,dig=1-st*(1-M.dig);
      const base=s.econ.GOODS[k].food||0;
      // Energia: amido cozido rende mais; proteína cozida se aproveita melhor.
      energy+=q*base*(1+.6*st*(M.dig-.25))*(1+(M.lvl>0?.12*I.n[1]:0));
      for(let j=0;j<5;j++)N[j]+=q*I.n[j]*(j<3?dig:j===3?M.vit:1);
      for(let j=0;j<6;j++)T[j]+=q*I.t[j];
      tox+=q*(I.tox||0)*M.tox;mic+=q*(I.mic||0)*M.mic;anti+=q*(I.anti||0);
    }
    // Reações do preparo: tostar dá umami e doçura; fermentar dá acidez e umami.
    const pc=(N[0]+N[1])/max(1,Q);
    T[4]+=M.roast*pc*Q;T[0]+=M.roast*.5*N[0];T[2]+=M.acid*Q*.6;T[4]+=M.acid*.3*Q;
    // Proteções: sal, mel, especiarias e acidez reduzem micróbios; na fermentação sem sal nem acidez, podem crescer.
    const protect=clamp(anti/max(1,Q)+T[2]/max(1,Q)*.4);
    mic*=(1-.8*protect);if(meth==='fermentado')mic*=1+.8*(1-protect);
    // Equilíbrio: média geométrica de nutrientes saturados (a falta de um limita o conjunto).
    let g=1;for(let j=0;j<5;j++)g*=1-exp(-N[j]/NEED[j]);
    const balance=Math.pow(g,1/5);
    const has=k=>ings.includes(k);
    const syn=.18*min(N[2],N[3])+(has('g')&&has('y')?.25:0)+(has('f')&&has('n')?.08:0);
    // Mesma base de quem come cru (economy.js: food × quantidade); o equilíbrio só soma, nunca tira.
    const bio=energy*(1+.35*balance+syn);
    return {bio,N,T,Q,tox,mic,balance,refine:M.refine||0,lvl:M.lvl};
  }
  // Valor cultural para quem come: prazer do sabor, harmonia, complexidade, costume e prestígio.
  function taste(s,a,ings,meth,tr,group,companions){
    const A=s.cuisine.aroma,T=tr.T.map(x=>x/max(1,tr.Q));
    // Harmonia de aromas (pares) e contrastes de sabor.
    let harm=0,pairs=0;
    for(let i=0;i<ings.length;i++)for(let j=i+1;j<ings.length;j++){harm+=cos(A[ings[i]],A[ings[j]])-.35;pairs++}
    harm=pairs?harm/pairs:0;
    const contrast=1.2*min(T[0],T[2])+.9*min(T[1],T[0])+.8*min(tr.N[2]/max(1,tr.Q),T[2])+.7*min(T[4],T[1])-.6*max(0,T[3]-.35);
    // Intensidade: prazer em sino, centrado no gosto de cada um (que se acostuma).
    const heat=T[5],hot=exp(-Math.pow((heat-a.palate.heat)/.3,2))-(heat>a.palate.heat+.5?.4:0);
    const sweet=exp(-Math.pow((T[0]-a.palate.sweet)/.45,2));
    const cx=(ings.length+tr.lvl)/7,cpx=exp(-Math.pow((cx-a.palate.complex)/.25,2));
    const sig=sigOf(ings,meth);
    const mine=a.cook.get(sig)?.n||0,trad=group?(s.cuisine.groups.get(group)?.get(sig)||0):0;
    const familiar=.25*log1p(mine)/(1+.15*mine)+.35*log1p(trad)*(.5+(s.cfg.conformity??1)*.5);
    const novel=mine===0?.3*(a.curiosity||.6):0;
    let rare=0;for(const k of ings)rare+=s.cuisine.rarity?.[k]||0;
    const prestige=rare*(.4+a.cul[0])*.5;
    const together=.15*log1p(companions)*(.5+a.cul[2]);
    const raw=1.1*harm+contrast+.6*hot+.4*sweet+.5*cpx+familiar+novel+prestige+together+tr.refine*(.3+.4*a.cul[0]);
    return 6*tanh(raw/2.5);
  }
  const sigOf=(ings,meth)=>meth+':'+ings.slice().sort().join('+');
  function nameOf(s,ings,meth){
    const G=s.econ.GOODS,w=k=>G[k].name;
    const main=ings.filter(k=>!ING[k].amt),side=ings.filter(k=>ING[k].amt);
    const head=main.length?main:ings;
    let nm=(meth==='cozido'&&(ings.includes('h')||head.length>2)?'sopa de':names[meth])+' '+head.map(w).join(' e ');
    if(side.length)nm+=' com '+side.map(w).join(' e ');
    if(meth==='fermentado'&&ings.length===1&&ings[0]==='h')nm='coalhada';
    if(meth==='forno'&&ings.includes('g'))nm='pão de '+ings.filter(k=>k!=='g').map(w).concat(ings.length===1?['grãos']:[]).join(' e ');
    return nm;
  }
  // ---------- Modelo que cada agente faz da comida ----------
  function features(ings,meth){const f=['m:'+meth];for(const k of ings)f.push('i:'+k,'im:'+k+meth);for(let i=0;i<ings.length;i++)for(let j=i+1;j<ings.length;j++)f.push('p:'+[ings[i],ings[j]].sort().join(''));return f}
  function predict(a,ings,meth){
    const sig=sigOf(ings,meth),c=a.cook.get(sig);
    let v=a.cb;for(const f of features(ings,meth))v+=a.cw.get(f)||0;
    if(c)v=(c.v*c.n+v)/(c.n+1);
    return {v,n:c?.n||0};
  }
  function learn(a,ings,meth,obs,w=1){
    const sig=sigOf(ings,meth),c=a.cook.get(sig)||{n:0,v:0};
    c.n+=w;c.v+=(obs-c.v)*w/c.n;a.cook.set(sig,c);
    const fs=features(ings,meth);let p=a.cb;for(const f of fs)p+=a.cw.get(f)||0;
    const err=obs-p,eta=.12*w;
    a.cb+=eta*err*.2;for(const f of fs)a.cw.set(f,(a.cw.get(f)||0)+eta*err/fs.length);
  }
  // ---------- Escolha ----------
  // ---------- Fontes de calor ----------
  // Não se cozinha do nada: só numa fogueira acesa (gasta o fogo dela), numa grelha instalada em casa
  // ou numa fornalha instalada (as duas queimam carvão, lenha ou carvão mineral do estoque).
  // A panela fica instalada em cima de uma fogueira.
  const PERW=4;
  function canUse(s,a,h){const f=h.fund!=null?s.world.funds[h.fund]:null;return !f||Social.access(s,a,f).cost<.25}
  function stockFuel(a,amt){
    const q=k=>CavernaUso.available(a,k);
    if(q('cv')>=amt*.5)return {k:'cv',amt:amt*.5};
    if(q('w')>=amt)return {k:'w',amt};
    if(q('cm')>=amt*.6)return {k:'cm',amt:amt*.6};
    return null;
  }
  function ovenAt(s,a){return !!(s.stationNear?.(a,'fornalha')||s.tech?.devices?.some(d=>!d.dead&&(d.type==='forno'||d.type==='forja')&&d.home===a.cave))}
  // need: {pot, oven, amt}. Devolve a fonte mais perto que serve, com o combustível que vai gastar.
  function heat(s,a,need={}){
    const amt=need.amt??.2;let best=null,bd=Infinity;
    if(!need.oven&&typeof Fogueiras!=='undefined'&&s.cfg.fogueiras!==0)for(const h of Fogueiras.lit(s)){
      if(need.pot&&!h.pot)continue;
      const d=min(dist(a,h),dist(a.cave,h)+40);if(d>180||d>=bd)continue;
      if(h.fuel<amt*PERW*.5||!canUse(s,a,h))continue;
      best={type:'fogueira',site:h,hid:h.id,fuel:{hearth:true,amt}};bd=d;
    }
    // Fogão de pedra apagado perto de casa (com panela, se a receita pede): reacende-se com um pouco de lenha.
    if(!need.oven&&typeof Fogueiras!=='undefined'&&s.cfg.fogueiras!==0){
      const w=CavernaUso.available(a,'w'),k=amt+RELIGHT;
      if(w>=k)for(const h of Fogueiras.live(s)){
        if(h.lit||h.type!=='stone'||need.pot&&!h.pot)continue;
        const d=min(dist(a,h),dist(a.cave,h)+40);if(d>180||d>=bd||!canUse(s,a,h))continue;
        best={type:'reacender',site:h,hid:h.id,fuel:{k:'w',amt:k,kindle:true}};bd=d;
      }
    }
    if(!need.pot){
      const home=dist(a,a.cave);
      if(home<bd&&(need.oven?ovenAt(s,a):((a.cave.stock.gr||0)>=1||ovenAt(s,a)))){
        const grill=!need.oven&&(a.cave.stock.gr||0)>=1;
        const f=stockFuel(a,amt*(grill?.55:1.1));
        if(f){best={type:grill?'grelha':'fornalha',site:a.cave,fuel:f};bd=home}
      }
    }
    // Sem fogo por perto: acender um pequeno em casa. Custa a lenha do acendimento além da do preparo,
    // e a fogueira fica acesa uns minutos para quem quiser usar ou alimentar.
    if(!best&&!need.pot&&!need.oven&&typeof Fogueiras!=='undefined'&&s.cfg.fogueiras!==0&&dist(a,a.cave)<420){
      const w=CavernaUso.available(a,'w'),k=amt+KINDLE;
      if(w>=k)best={type:'acender',site:{x:a.cave.x+((a.id*37)%50)-25,y:a.cave.y+22,kind:'spot',uid:'spotC'},fuel:{k:'w',amt:k,kindle:true}};
    }
    if(best?.fuel?.kindle&&typeof Knowledge!=='undefined'&&!Knowledge.canIgnite(s,a,best.site))return null;
    return best;
  }
  const KINDLE=.8,RELIGHT=.4,FLAME=3;
  // Ritmo de cozinha da casa: refeições preparadas nos últimos ~30 min (média que decai).
  const cookRate=(s,c)=>c?.cookRate?c.cookRate*exp(-(s.frame-c.cookAt)/(30*FPM)):0;
  function lightUp(s,a,src){const h=Fogueiras.kindle?.(s,a,src.site,FLAME);if(h){s.cuisine.kindled=(s.cuisine.kindled||0)+1;return h}}
  // Queima o combustível da fonte. Lenha da fogueira já foi contada quando a alimentaram.
  function burn(s,a,src){
    if(!src?.fuel)return true;
    if(src.fuel.hearth){
      const h=src.site;if(!h||h.dead||!h.lit)return false;
      h.fuel=max(0,h.fuel-src.fuel.amt*PERW);Fogueiras.used?.(s,a,h);return true;
    }
    const k=src.fuel.k;if(CavernaUso.available(a,k)<src.fuel.amt*.5)return false;
    const x=s.econ.use(a,k,src.fuel.amt);s.acc.input[k]+=x;s.acc.fuel=(s.acc.fuel||0)+x;
    if(src.fuel.kindle)lightUp(s,a,src);
    return true;
  }
  // Fogão de pedra em casa: quem cozinha com frequência e acende fogo toda vez passa a querer um lugar de fogo
  // que dure apagado, onde a panela fique e que se reacenda com pouca lenha.
  function stoneHome(s,a){return Fogueiras.live(s).find(h=>h.type==='stone'&&dist(h,a.cave)<110)}
  function stoveOption(s,a,ctx){
    if(typeof Fogueiras==='undefined'||s.cfg.fogueiras===0||s.frame<(a.stoveAt||0))return;
    a.stoveAt=s.frame+FPM*(1.5+s.rng());
    const r=cookRate(s,a.cave);if(r<1.5||stoneHome(s,a))return;
    const st=CavernaUso.available(a,'s'),w=CavernaUso.available(a,'w');if(st<2||w<1)return;
    const pot=a.designs?.has?.('panela')?1:0;
    // Ganho esperado: lenha poupada a cada vez (acender − reacender) e, para quem sabe, a panela que fica.
    const v=min(6,r)*((KINDLE-RELIGHT)*(ctx.V.w||.3)+.12+.15*pot)+.15*a.cul[2]-(2*(ctx.V.s||.2)+(ctx.V.w||.3))*.6;
    ctx.consider({kind:'stove',site:{x:a.cave.x+((a.id*37)%50)-25,y:a.cave.y+22,kind:'spot',uid:'spotC'},t:.5},v-ctx.work(.5)-ctx.travel(a.cave)*.5);
  }
  // Instalar uma panela de argila sobre uma fogueira perto de casa (acesa, ou de pedra, que dura apagada).
  function potOption(s,a,ctx){
    if(typeof Fogueiras==='undefined'||s.frame<(a.potAt||0))return;
    a.potAt=s.frame+FPMc*(2+s.rng());
    const clay=CavernaUso.available(a,'a');if(clay<1.2)return;
    let h=null;for(const x of Fogueiras.live(s))if(!x.pot&&(x.lit||x.type==='stone')&&dist(x,a.cave)<160&&canUse(s,a,x)&&(!h||(x.type==='stone')>(h.type==='stone')||dist(x,a.cave)<dist(h,a.cave)))h=x;
    if(!h)return;
    // Sabe fazer: já concebeu a panela ou viu uma sobre outra fogueira.
    const seen=Fogueiras.live(s).some(x=>x.pot&&dist(x,a)<400);
    if(!(a.designs?.has?.('panela')||seen))return;
    // Numa fogueira de lenha a panela se perde quando ela morre: vale menos.
    const v=(.35+.5*min(1,(a.cook?.size||0)/6)+.2*(a.curiosity||.6)+.1*min(4,cookRate(s,a.cave)))*(h.type==='stone'?1:.5)*(s.cfg.cuisine??1)-1.2*(ctx.V.a||.1)*.6;
    ctx.consider({kind:'setpot',site:h,t:.4},v-ctx.work(.4)-ctx.travel(h));
  }
  const FPMc=120;  function stations(s,a){
    const st={fogo:!!heat(s,a),panela:!!heat(s,a,{pot:true}),fornalha:!!heat(s,a,{oven:true})};
    st.decantador=!!s.stationNear?.(a,'decantador');
    return st;
  }  function options(s,a,ctx){
    prep(s,a);
    if(!a.adult)return;
    potOption(s,a,ctx);stoveOption(s,a,ctx);
    const hungry=a.energy<90||Life.isDusk(s);if(!hungry)return;
    if(dist(a,a.cave)>420)return;
    const have=Object.keys(ING).filter(k=>(CavernaUso.available(a,k)-(a.energy>25?a.seedKeep?.[k]||0:0))>=(ING[k].amt||1)*.9).sort((p,q)=>(CavernaUso.available(a,q))-(CavernaUso.available(a,p))).slice(0,6);
    if(!have.length)return;
    const st=stations(s,a);
    // Sem fogo, o cru digere mal e guarda toxinas: a vontade de cozinhar vira procura por uma fogueira.
    a.cookWant=st.fogo?(a.cookWant||0)*.5:min(.8,.3+.4*min(1,(a.cook?.size||0)/4))*(s.cfg.cuisine??1);
    const meths=Object.keys(METH).filter(m=>!METH[m].st||st[METH[m].st]);
    // Fonte de calor de cada preparo (fogueira, grelha ou fornalha instaladas); sem ela, o preparo não existe.
    const srcOf={};
    for(const m of meths){const M=METH[m];srcOf[m]=M.fuel?(M.st==='panela'?heat(s,a,{pot:true,amt:M.fuel}):M.st==='fornalha'?heat(s,a,{oven:true,amt:M.fuel}):heat(s,a,{amt:M.fuel})):null}
    let best=null,bv=-Infinity;
    const eval1=(ings,meth)=>{
      const M=METH[meth];if(M.fuel&&!srcOf[meth])return;
      // Um só ingrediente cru não é prato: é só comer.
      if(meth==='cru'&&ings.length<2)return;
      const p=predict(a,ings,meth);
      const ucb=p.v+(.4+.8*(a.curiosity||.6))/sqrt(1+p.n)*(s.cfg.cuisine??1);
      if(ucb>bv){bv=ucb;best={ings,meth,pred:p.v}}
    };
    for(const m of meths){
      for(let i=0;i<have.length;i++){
        eval1([have[i]],m);
        for(let j=i+1;j<have.length;j++){
          eval1([have[i],have[j]],m);
          for(let k=j+1;k<have.length;k++){
            eval1([have[i],have[j],have[k]],m);
            if(have.length>4&&m!=='cru')for(let l=k+1;l<have.length;l++)eval1([have[i],have[j],have[k],have[l]],m);
          }
        }
      }
    }
    if(!best)return;
    // Valor: o prato esperado (prazer e saciedade, na escala do que já se sentiu) para si e para a casa.
    // Os ingredientes seriam comidos de qualquer jeito: o custo é a parte que se perde ao cozinhar, a lenha, o trabalho e a ida.
    const M=METH[best.meth],src=srcOf[best.meth];
    const fuelV=!src?0:src.fuel.hearth?.05:src.fuel.amt*(ctx.V[src.fuel.k]||.1);
    const inputs=best.ings.reduce((v,k)=>v+(ING[k].amt||1)*(ctx.V[k]||.1),0)+fuelV;
    const where=src?.site?.kind==='hearth'||src?.fuel?.kindle?src.site:a.cave;
    const family=s.agents.filter(b=>b!==a&&b.cave===a.cave&&dist(b,a.cave)<200).length;
    // Ganho material frente a comer os mesmos ingredientes crus: a energia a mais do preparo e o que,
    // cru, a pessoa aprendeu a evitar (passou mal) e por isso nem comeria. Vale em comida (V.f).
    const G=s.econ.GOODS,tr=truth(s,best.ings,best.meth);
    let rawE=0;for(const k of best.ings)if(!a.avoid?.has(k))rawE+=(ING[k].amt||1)*(G[k].food||0);
    const material=max(0,tr.bio-rawE)*min(3,ctx.V.f)*.5;
    const fL=typeof Lugares!=='undefined'?Lugares.passo(s,a,'cozinhar',where):1,tt=M.t*fL;
    const share=1+.2*min(3,family)*(.5+.5*a.solidarity/1.8);
    const v=(.4*(s.cfg.cuisine??1)*bv*(.6+.4*min(3,ctx.V.f))+material)*share-.25*inputs-ctx.work(tt)-ctx.travel(where)*.5;
    ctx.consider({kind:'cook',site:where,ings:best.ings,meth:best.meth,t:tt,...(fL<1?{lugarF:fL}:{})},v);
  }
  // ---------- Execução ----------
  const KINDS=new Set(['cook','setpot','stove']);
  function label(s,a,t){return t.kind==='stove'?['Montando um fogão de pedra','build']:t.kind==='setpot'?['Instalando uma panela sobre a fogueira','build']:['Cozinhando: '+nameOf(s,t.ings,t.meth),'eat']}
  function finish(s,a,t){
    if(t.kind==='setpot'){
      const h=t.site;if(!h||h.dead||!h.lit&&h.type!=='stone'||h.pot){a.detail='A fogueira não serve mais.';return 0}
      if(CavernaUso.available(a,'a')<1){a.detail='Faltou argila.';return 0}
      const x=s.econ.use(a,'a',1.2);s.acc.input.a+=x;
      h.pot={by:a.id,at:s.frame};if(a.designs&&!a.designs.has('panela')){a.designs.add('panela');if(typeof Descoberta!=='undefined')Descoberta.learned(s,a,'obra:panela','faisca')}
      s.cuisine.pots=(s.cuisine.pots||0)+1;
      s.emit?.('make',a.id,a.name+' instalou uma panela de argila sobre a fogueira.',0,h.x,h.y);
      return 0;
    }
    if(t.kind==='stove'){
      if(stoneHome(s,a)){a.detail='Já há um fogão de pedra aqui.';return 0}
      if(CavernaUso.available(a,'s')<2||CavernaUso.available(a,'w')<1){a.detail='Faltou pedra ou lenha.';return 0}
      s.acc.input.s+=s.econ.use(a,'s',2);s.acc.input.w+=s.econ.use(a,'w',1);
      const h=Fogueiras.kindle(s,a,t.site,8,'stone');if(!h)return 0;
      s.cuisine.stoves=(s.cuisine.stoves||0)+1;
      s.emit?.('build',a.id,a.name+' montou um fogão de pedra junto de casa.',1,h.x,h.y);
      a.detail='Montou um fogão de pedra.';return 0;
    }
    const m=s.acc,E=s.econ,M=METH[t.meth];
    for(const k of t.ings)if(CavernaUso.available(a,k)<(ING[k].amt||1)*.5){a.detail='Faltou ingrediente.';return 0}
    let src=null;
    if(M.fuel){src=M.st==='panela'?heat(s,a,{pot:true,amt:M.fuel}):M.st==='fornalha'?heat(s,a,{oven:true,amt:M.fuel}):heat(s,a,{amt:M.fuel});if(!src){a.detail='Não havia fogo para cozinhar.';return 0}}
    if(src&&!burn(s,a,src)){a.detail='O fogo apagou antes.';return 0}
    let scale=1;
    for(const k of t.ings){const need=ING[k].amt||1,x=E.use(a,k,need);m.input[k]+=x;scale=min(scale,x/need)}
    if(src){const c=s.cuisine.heat??={};c[src.type]=(c[src.type]||0)+1}
    {const c=a.cave;c.cookRate=cookRate(s,c)+1;c.cookAt=s.frame}
    const tr=truth(s,t.ings,t.meth),sig=sigOf(t.ings,t.meth);
    // Quem come junto: a casa e quem está por perto, até o tamanho do prato.
    const eaters=[a];
    for(const b of s.agents)if(b!==a&&eaters.length<1+floor(tr.Q*1.6)&&dist(a,b)<70&&(b.cave===a.cave||b.group===a.group&&a.group>=0||!b.adult))eaters.push(b);
    const total=tr.bio*scale,portion=total/eaters.length;
    const group=a.group>=0?a.group:null;
    let pleasureSum=0;
    for(const b of eaters){
      prep(s,b);
      const room=max(0,(100-b.energy)/34+.3);
      const got=min(portion,room);
      b.energy=clamp(b.energy+34*got,0,100);
      m.mealEnergy=(m.mealEnergy||0)+got;
      const pl=taste(s,b,t.ings,t.meth,tr,group,eaters.length-1);
      b.sat=clamp(b.sat+pl*(.6+.4*scale),0,100);pleasureSum+=pl;
      // Nutrição acumulada (para carências) e riscos do prato.
      const q=max(1,tr.Q);b.nut.vit=.85*b.nut.vit+.15*clamp(tr.N[3]/q*2);b.nut.prot=.85*b.nut.prot+.15*clamp(tr.N[1]/q*1.6);
      if(typeof Health!=='undefined'){
        if(tr.tox>.15)Health.expose(s,b,'veneno',tr.tox*.35/eaters.length*tr.Q);
        if(tr.mic>.1)Health.expose(s,b,'disenteria',tr.mic*.25/eaters.length*tr.Q);
      }
      // O que cada um observa: o quanto sentiu de prazer e de saciedade (com ruído).
      const felt=pl+3*got*(.8+.4*tr.balance)+(s.rng()-.5)*.8;
      learn(b,t.ings,t.meth,felt,b===a?1:.7);
      // O paladar se acostuma ao que se come.
      const T=tr.T.map(x=>x/q);
      b.palate.heat+=.04*(T[5]-b.palate.heat);b.palate.sweet+=.03*(T[0]-b.palate.sweet);
      b.palate.complex+=.03*((t.ings.length+tr.lvl)/7-b.palate.complex);
      if(b!==a&&b.ties)b.ties.set(a.id,min(1,(b.ties.get(a.id)||0)+.02));
    }
    // Registro do prato e da tradição do grupo.
    const C=s.cuisine;
    let d=C.dishes.get(sig);
    if(!d){
      d={sig,name:nameOf(s,t.ings,t.meth),ings:t.ings,meth:t.meth,by:a.id,frame:s.frame,n:0,bio:tr.bio,pleasure:0,groups:new Set()};
      C.dishes.set(sig,d);C.inventions++;m.dishesNew=(m.dishesNew||0)+1;
      if(t.ings.length>=2||t.meth!=='cru')s.emit('make',a.id,a.name+' preparou pela primeira vez '+d.name+'.',1);
    }
    d.n++;d.pleasure+=(pleasureSum/eaters.length-d.pleasure)/d.n;if(group!=null)d.groups.add(group);
    if(group!=null){let g=C.groups.get(group);if(!g)C.groups.set(group,g=new Map());const c=(g.get(sig)||0)+1;g.set(sig,c);
      if(c===8)s.emit('ritual',a.id,d.name[0].toUpperCase()+d.name.slice(1)+' virou um prato tradicional do grupo de '+a.name+'.',1)}
    C.meals++;m.meals=(m.meals||0)+1;
    a.exp.k=(a.exp.k||0)+.1;
    a.detail='Preparou '+d.name+' e comeu com '+(eaters.length>1?(eaters.length-1)+' pessoa'+(eaters.length>2?'s':''):'ninguém')+'.';
    return total;
  }
  // Comer sem cozinhar também conta para a nutrição.
  function ate(s,a,k,x){
    const I=ING[k];if(!I)return;prep(s,a);
    const w=clamp(x/2);a.nut.vit=(1-.1*w)*a.nut.vit+.1*w*clamp(I.n[3]*2);a.nut.prot=(1-.1*w)*a.nut.prot+.1*w*clamp(I.n[1]*1.6);
  }
  function minute(s,m){
    // Raridade de cada ingrediente: poucas fontes no vale, mais prestígio.
    const W=s.world,count={};
    for(const d of W.deposits)if(d.stock>.3)count[d.res]=(count[d.res]||0)+1;
    for(const n of W.animals)if(!n.wild&&!n.dead){const sp=Nature.SPECIES[n.species];if(sp?.milk)count.h=(count.h||0)+1;if(sp?.eggs)count.e=(count.e||0)+1}
    count.f=99;count.m=99;count.g=(count.g||0)+20;count.l=count.l||0;
    s.cuisine.rarity={};for(const k of Object.keys(ING))s.cuisine.rarity[k]=1/(1+(count[k]||0)*.5);
    m.dishes=s.cuisine.dishes.size;
    // Saber de casa: quem passou mal com algo cru conta aos da mesma casa (e a quem come junto à fogueira);
    // eles passam a evitar comê-lo cru sem ter adoecido. Comer um prato cozido sem passar mal confirma o costume.
    if(s.cfg.rawLore!==0)for(const a of s.agents){
      if(a.dead||!a.avoid?.size)continue;
      for(const b of s.agents){
        if(b===a||b.dead||!b.avoid||dist(a,b)>90||b.cave!==a.cave&&!(a.group>=0&&b.group===a.group))continue;
        for(const k of a.avoid)if(!b.avoid.has(k)&&s.rng()<.08*(.5+.5*(b.conformity??b.cul?.[2]??.5))){b.avoid.add(k);m.rawLore=(m.rawLore||0)+1}
      }
    }
    let best=null;for(const d of s.cuisine.dishes.values())if(d.n>=3&&(!best||d.pleasure>best.pleasure))best=d;
    s.cuisine.best=best;
  }
  // Quem aprendeu que um ingrediente melhora os pratos passa a dar valor a ele (temperos, mel, leite...).
  function values(s,a,V,stock){
    if(!a.cw?.size)return;
    for(const k of Object.keys(ING)){const w=a.cw.get('i:'+k)||0;if(w>.15)V[k]=max(V[k]||0,(.1+.25*min(2,w))*exp(-stock(a,k)/2))}
    let fire=0;for(const m of ['assado','cozido','forno','decantado'])fire=max(fire,a.cw.get('m:'+m)||0);
    if(fire>.2)V.w=max(V.w,(.1+.15*min(2,fire))*exp(-stock(a,'w')/2.5));
    // Quem sabe fazer panela, já cozinha e tem fogueira acesa perto de casa sem panela passa a querer argila.
    if(a.designs?.has?.('panela')&&(a.cook?.size||0)>=2&&typeof Fogueiras!=='undefined'&&(cookRate(s,a.cave)>=2||s.hearths?.some(h=>!h.dead&&!h.pot&&(h.lit||h.type==='stone')&&dist(h,a.cave)<160)))V.a=max(V.a||0,(.15+.1*min(2,fire+.5))*exp(-stock(a,'a')/1.5));
  }
  return {init,options,label,finish,ate,minute,values,KINDS,ING,METH,truth,taste,nameOf,sigOf,predict,heat,burn,lightUp};
})();
