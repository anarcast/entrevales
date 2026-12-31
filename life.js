/* Vida: tempo do dia, cultura, corpo, idade, reprodução, desenvolvimento, morte, fogo e satisfação.
   Nada aqui decide instituições: só fornece os fatos biológicos e materiais sobre os quais os
   acordos e as normas (Social) podem incidir. */
const Life = (() => {
  'use strict';
  const {min,max,abs,exp,sqrt,floor,log1p}=Math;
  const FPM=120, YEAR=2*FPM, DAY=5*FPM, ADULT=15, GESTATION=4*FPM, CAP=170;
  const clamp=(v,l=0,h=1)=>min(h,max(l,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  // Traços culturais: valor das conchas, rito do fogo, reunião, partilha, fidelidade, abertura a estranhos.
  const TRAITS=['conchas','fogo','reunião','partilha','fidelidade','abertura'];
  const TRAIT_TEXT=['valoriza conchas','valoriza oferendas ao fogo','gosta de se reunir','valoriza a partilha','valoriza uniões exclusivas','aceita estranhos'];

  // ---------- Dia e noite ----------
  const phase=s=>((s.frame+(s.dayOffset||0))%DAY)/DAY;
  const isNight=s=>phase(s)>=.74;
  const isDusk=s=>{const p=phase(s);return p>=.56&&p<.74};
  const period=s=>{const p=phase(s);return p<.56?'manhã':p<.74?'tarde':'noite'};
  const untilMorning=s=>Math.max(30,Math.round((1-phase(s))*DAY));
  const day=s=>floor((s.frame+(s.dayOffset||0))/DAY)+1;
  function darkness(s){
    const p=phase(s);
    if(p<.05)return .58*(1-p/.05);
    if(p<.56)return 0;
    if(p<.74)return .26*(p-.56)/.18;
    if(p<.8)return .26+.32*(p-.74)/.06;
    return .58;
  }

  // ---------- Cultura ----------
  function culture(rng,center,spread=1){return TRAITS.map((_,i)=>clamp((center?center[i]:rng())+(rng()-.5)*.5*spread))}
  function cdist(a,b){let d=0;for(let i=0;i<5;i++)d+=abs(a.cul[i]-b.cul[i]);return d/5}
  function estrangement(a,b){const e=max(0,cdist(a,b)-(.06+.22*a.cul[5])+(typeof Relig!=='undefined'?Relig.estrangement(a,b):0));
    // Acolhimento (#270): cada noite hospedado na caverna do outro, em troca de aluguel ou guarda, encurta o estranhamento (a.hosp[id] = noites). cfg.acolhimento=0 desliga.
    const n=a.hosp?.get?.(b.id);return n&&globalThis.Entrevales?.sim?.cfg?.acolhimento!==0?e/(1+.12*n):e}
  const prestige=a=>.25+(a.status||0)+.004*a.energy+.004*(a.sat||0);
  // a aprende com b: quanto mais prestígio de b e menos estranhamento, mais a se aproxima.
  function influence(s,a,b,w=1){
    if(!a.adult&&!a.child)return;
    const e=estrangement(a,b),pa=prestige(a),pb=prestige(b);
    // Confiança limitada: quem é parecido aproxima; quem é muito estranho provoca diferenciação.
    // Língua: quem quase não se entende troca pouca cultura e tende a se diferenciar.
    const it=typeof Lang!=='undefined'?Lang.intel(a,b):1;
    const k=.022*s.cfg.drift*w*(pb/(pa+pb))*(e<.12&&it>.25?(1-5*e)*it:-.35-(.3*(1-it)))*(a.adult?1:1.8);
    if(!k)return;
    for(let i=0;i<6;i++)a.cul[i]=clamp(a.cul[i]+k*(b.cul[i]-a.cul[i]));
  }
  function cultureMinute(s,m){
    const groups=new Map();
    for(const a of s.agents){if(a.group<0)continue;if(!groups.has(a.group))groups.set(a.group,[]);groups.get(a.group).push(a)}
    const mean=new Map();
    for(const [g,list] of groups)mean.set(g,TRAITS.map((_,i)=>list.reduce((v,a)=>v+a.cul[i],0)/list.length));
    for(const a of s.agents){
      // Conformidade a quem está próximo (laços fortes e não estranhos) e, mais fraca, ao grupo;
      // cópia de quem prospera, inovação e hábitos que se reforçam ou se perdem.
      let tw=0;const tm=[0,0,0,0,0,0];
      for(const [id,w] of a.ties){const b=s.all[id];if(!b||b.dead||w<.2||estrangement(a,b)>.15)continue;tw+=w;for(let i=0;i<6;i++)tm[i]+=w*b.cul[i]}
      if(tw>0)for(let i=0;i<6;i++)a.cul[i]+=.02*s.cfg.conformity*(tm[i]/tw-a.cul[i]);
      const gm=mean.get(a.group);
      if(gm)for(let i=0;i<6;i++)a.cul[i]+=.004*s.cfg.conformity*(gm[i]-a.cul[i]);
      if(s.rng()<.12*s.cfg.learning){
        const known=[...a.ties.keys()].map(id=>s.all[id]).filter(b=>b&&!b.dead);
        const model=known.sort((x,y)=>success(y)-success(x))[0];
        if(model&&success(model)>success(a)+5){const i=floor(s.rng()*6);a.cul[i]=clamp(a.cul[i]+.18*(model.cul[i]-a.cul[i]))}
      }
      for(let i=0;i<6;i++)a.cul[i]=clamp(a.cul[i]+(s.rng()-.5)*.07*s.cfg.diversity);
      const did=a.didRitual||{};
      if(did.shell)a.cul[0]=clamp(a.cul[0]+.012),a.cul[2]=clamp(a.cul[2]+.012);
      else if(a.cul[2]>.6&&(a.stock.c+a.cave.stock.c)<.3)a.cul[2]=clamp(a.cul[2]-.006);
      if(did.fire)a.cul[1]=clamp(a.cul[1]+.012);
      else if(a.cul[1]>.6&&foodAll(a)<1)a.cul[1]=clamp(a.cul[1]-.008);
      a.didRitual={};
    }
    let d=0,e=0,n=0;
    const list=s.agents;
    for(let k=0;k<200&&list.length>1;k++){
      const a=list[floor(s.rng()*list.length)],b=list[floor(s.rng()*list.length)];
      if(a===b)continue;d+=cdist(a,b);e+=estrangement(a,b);n++;
    }
    m.cultDiv=n?d/n:0;m.estr=n?e/n:0;
    m.cultMean=TRAITS.map((_,i)=>list.reduce((v,a)=>v+a.cul[i],0)/max(1,list.length));
  }
  const success=a=>a.energy+.4*(a.sat||0)+40*(a.status||0)+(a.hp||0)*.2;
  const foodAll=a=>a.stock.f+a.stock.g+a.stock.m+a.cave.stock.f+a.cave.stock.g+a.cave.stock.m;

  // ---------- Corpo e desenvolvimento ----------
  function talents(rng){return {work:.6+.8*rng(),pact:.6+.8*rng(),body:.6+.8*rng()}}
  // Herança parcial: cada característica vem de um dos pais, da média deles ou é nova.
  function inherit(rng,ma,pa,get,fresh){
    const r=rng();
    if(!pa||r<.35)return get(ma);
    if(r<.7)return get(pa);
    if(r<.88)return (get(ma)+get(pa))/2;
    return fresh();
  }
  const canWork=a=>a.adult||a.dev.work>=.3;
  const canPact=a=>a.adult||a.dev.pact>=.6;
  const canFight=a=>a.adult||a.dev.body>=.6;
  // Envelhecimento gradual: a idade reduz produtividade e capacidade antes do risco de morte.
  const senescence=a=>clamp(((a?.age||0)-35)/35);
  const workMult=a=>(a.adult?1:clamp(a.dev.work))*(1-.45*senescence(a))*(a.pregnant?.45:1)*(a.lactating>0?.8:1)*(a.sickMult??1)*(typeof PCD!=='undefined'?PCD.work(a):1);
  function familyCarePotential(s,a){
    let support=0;
    for(const id of a.kids||[]){
      const child=s.all[id];if(!child||child.dead)continue;
      const maturity=child.adult?1:clamp((child.age+62-a.age-15)/20);
      support+=maturity*(1-.45*clamp(dist(a,child)/800));
    }
    return clamp(support/2);
  }
  function careSupport(s,a){
    let support=0;
    for(const id of a.kids||[]){const child=s.all[id];if(child&&!child.dead&&child.adult)support+=1-.45*clamp(dist(a,child)/800)}
    for(const [id,w] of a.ties||[]){
      const b=s.all[id];if(!b||b.dead||!b.adult||b.age>a.age-12||w<.5||dist(a,b)>300)continue;
      support+=.3*clamp(w/1.5);
    }
    return clamp(support/2);
  }
  function careNeed(s,a){return max(senescence(a),s.cfg.sequelas!==0?(a.pcd||0):0)*(1-careSupport(s,a))}
  function reproductivePlan(s,a){
    if(!fertile(s,a))return 0;
    const end=a.sex==='f'?45:62,remaining=end-a.age;
    const urgency=clamp((28-remaining)/25);
    return clamp((1-familyCarePotential(s,a))*(.3+.7*urgency));
  }
  function fertile(s,a){
    if(!a.adult||a.dead||a.pregnant||a.hp<45||a.energy<30)return false;
    if(a.sex==='f'&&(a.age>45||(a.lactating||0)>s.frame))return false;
    if(a.sex==='m'&&a.age>62)return false;
    return true;
  }
  function kin(a,b){
    if(a.mother===b.id||a.father===b.id||b.mother===a.id||b.father===a.id)return true;
    if(a.mother!=null&&a.mother===b.mother)return true;
    if(a.father!=null&&a.father===b.father)return true;
    return false;
  }
  // Chance de concepção num encontro consentido.
  function conceive(s,f,mm){
    const pop=s.agents.length;
    // A fertilidade cai com a desnutrição já bem antes da fome (energia média dos últimos minutos, não só a de agora).
    f.eAvg=f.eAvg==null?f.energy:f.eAvg;
    const nut=clamp((f.eAvg-38)/45,.1,1.1)**1.1;
    const p=.6*s.cfg.fecundity*nut*clamp(1-(pop/CAP)**3)*(f.age>36?.6:1)*(typeof Reproducao!=='undefined'?Reproducao.conception(s,f,mm):1);
    if(s.rng()>=p)return false;
    f.pregnant={father:mm.id,until:s.frame+GESTATION,start:s.frame};
    return true;
  }
  function birth(s,mother){
    const preg=mother.pregnant;mother.pregnant=null;
    const father=s.all[preg.father];
    mother.lactating=s.frame+(s.cfg.lactMin??2)*FPM;
    const child=makeChild(s,mother,father,0,preg.father);
    // Quem acredita ser pai: os parceiros recentes da mãe, conforme o que sabem.
    const mates=[...(mother.mates||new Map()).entries()].filter(([,f])=>f>=preg.start-6*FPM);
    const exclusive=s.excl?.(mother)||null;
    child.beliefs={};
    for(const [id] of mates)child.beliefs[id]=exclusive===id?.92:1/mates.length;
    if(exclusive!=null&&exclusive!==preg.father&&s.rng()<.4)s.onCuckold?.(mother,s.all[exclusive],father);
    mother.kids.push(child.id);if(father&&!father.dead)father.kids.push(child.id);
    s.acc.births++;
    if(s.visualOn)s.visual('ato',{tipo:'nasce',de:mother.id,em:mother.id,x0:mother.x,y0:mother.y,x1:mother.x,y1:mother.y});
    const risk=.025*(mother.energy<40?3:1)*(mother.age>38?2:1)*s.cfg.mortality;
    s.emit('birth',mother.id,mother.name+' deu à luz '+(child.sex==='f'?'uma menina':'um menino')+', '+child.name+'.',1);
    if(s.rng()<risk)die(s,mother,'parto');
    return child;
  }
  // Uma criança com herança dos pais. Usada no parto e na criação das famílias fundadoras (economy.js, cfg.pyramid).
  function makeChild(s,mother,father,age,fatherId){
    const rng=s.rng;
    const child=s.makeAgent({x:mother.x+4,y:mother.y+2,cave:mother.cave,sex:rng()<.5?'f':'m',age,mother:mother.id,father:fatherId??(father?father.id:null)});
    child.adult=false;child.child=true;if(CavernaUso.on(s))CavernaUso.bind(s,child);
    child.dev={work:0,pact:0,body:.05};
    child.talent={
      work:inherit(rng,mother,father,a=>a.talent.work,()=>.6+.8*rng())*(.9+.2*rng()),
      pact:inherit(rng,mother,father,a=>a.talent.pact,()=>.6+.8*rng())*(.9+.2*rng()),
      body:inherit(rng,mother,father,a=>a.talent.body,()=>.6+.8*rng())*(.9+.2*rng())
    };
    for(const k of Object.keys(child.skill))child.skill[k]=clamp(inherit(rng,mother,father,a=>a.skill[k],()=>.72+.6*rng())*(.92+.16*rng()),.5,1.6);
    child.solidarity=inherit(rng,mother,father,a=>a.solidarity,()=>.2+1.6*rng());
    child.boldness=inherit(rng,mother,father,a=>a.boldness,()=>.3+1.2*rng());
    child.libido=inherit(rng,mother,father,a=>a.libido,()=>.5+rng());
    // Cultura: aprendida primeiro com a mãe e o pai presentes, não herdada inteira.
    child.cul=mother.cul.map((v,i)=>clamp((father&&rng()<.4?father.cul[i]:v)+(rng()-.5)*.22*s.cfg.diversity));
    // Genoma (genome.js): metade de cada pai com mutações pequenas; substitui a herança acima de talentos e temperamento.
    if(typeof Genome!=='undefined')Genome.birth(s,child,mother,father);
    child.group=mother.group;
    child.energy=70;child.hp=80;
    return child;
  }
  // Uma vez por minuto: idade, desenvolvimento, saúde e satisfação.
  function bodyMinute(s,m){
    for(const a of s.agents.slice()){
      a.age+=FPM/YEAR;
      a.eAvg=a.eAvg==null?a.energy:.8*a.eAvg+.2*a.energy;
      // Observações territoriais perdem confiança com a idade e podem ser reaprendidas.
      const aging=senescence(a);
      if(aging>0&&a.know?.size){
        const keep=1-.018*aging;let forgot=false;
        for(const [id,k] of a.know){k.sum*=keep;k.n*=keep;if(k.n<.2){a.know.delete(id);a.mapMemory?.delete(id);forgot=true}}
        if(forgot)a.readMaps?.clear();
      }
      if(!a.adult){
        const nut=clamp(a.energy/75,.1,1.2),prot=a.protectedNow?1.15:(isNightCount(s)?.85:1);
        const cap=clamp(a.age/12,0,1);
        const g=(k,bonus)=>{const r=(1/24)*a.talent[k]*nut*prot*(.55+.9*s.rng())*(1+bonus);a.dev[k]=min(cap,a.dev[k]+r)};
        g('work',.9*(a.mentored||0));g('pact',.5*min(1,a.ties.size/6));g('body',.3*min(1,(a.ateMeat||0)));
        a.mentored=0;a.ateMeat=0;a.protectedNow=false;
        if(a.age>=ADULT&&a.dev.body>=.7&&a.dev.work>=.45){
          a.adult=true;a.child=false;a.dev={work:1,pact:1,body:1};
          s.emit('grow',a.id,a.name+' tornou-se adult'+(a.sex==='f'?'a':'o')+'.',1);
        }
      }
      // Saúde: fome prolongada mata, comida cura.
      if(a.energy<4)a.hp-=7;
      else if(a.energy>45)a.hp=min(100,a.hp+5);
      if(a.hp<=0){die(s,a,'fome');continue}
      const haz=a.age>44?.001*exp((a.age-44)/6)*s.cfg.mortality:0;
      if(!a.adult&&a.age<3)a.hp-=a.energy<25?6:0;
      if(s.rng()<haz){die(s,a,'velhice');continue}
      // Satisfação: tende a um patamar e sobe com conchas guardadas e rituais.
      const shells=a.stock.c+(a.cave.owner===a?a.cave.stock.c:0),leaves=a.stock.v;
      a.sat+=.1*(38-a.sat)+3.2*a.cul[0]*log1p(shells)+.8*a.cul[0]*log1p(leaves);
      a.sat=clamp(a.sat,0,100);
      for(const k in a.exp)a.exp[k]*=.992;
      if(a.sex==='f'&&a.pregnant)m.pregnant++;
    }
  }
  const isNightCount=s=>isNight(s);
  // Morte: os bens ficam no abrigo; o abrigo passa a quem mora nele.
  function die(s,a,cause,killer=null,visualHit=false){
    if(a.dead)return;
    if(!visualHit&&typeof CombateVisual!=='undefined')CombateVisual.death(s,a);
    if(a.preso&&!killer)killer=Tampa.culpado(s,a);
    a.dead=true;a.hp=0;a.cause=cause;a.diedAt=s.frame;
    if(typeof ArmasDistancia!=='undefined')ArmasDistancia.death(s,a);
    const i=s.agents.indexOf(a);if(i>=0)s.agents.splice(i,1);
    if(a.task){s.release?.(a,a.task);a.task=null}
    a.queue=[];
    const pile=CavernaUso.deathPile(s,a);
    for(const k of Object.keys(a.stock)){pile.stock[k]+=a.stock[k]+a.carry[k];a.stock[k]=0;a.carry[k]=0}
    // O que estava emprestado volta para a casa do dono.
    for(const b of a.borrowed||[]){const o=s.all[b.from];(CavernaUso.on(s)?pile:o?.cave||a.cave).stock[b.key]+=b.n}
    if(a.borrowed)a.borrowed=[];
    for(const o of s.objects.values())if(o.guards?.has(a))o.guards.delete(a);
    if(!CavernaUso.on(s)&&a.cave.owner===a){
      // Sucessão pelo acordo de casamento (casamento.js, #264); undefined = módulo ausente/desligado, vale a regra antiga.
      const viaPacto=typeof Casamento!=='undefined'?Casamento.succeed(s,a):undefined;
      const heir=viaPacto!==undefined?viaPacto:s.agents.filter(b=>b.cave===a.cave).sort((x,y)=>(y.adult-x.adult)||(y.age-x.age))[0];
      if(heir)a.cave.owner=heir;else a.cave.abandoned=true;
    }
    s.acc.deaths++;s.acc.deathCauses[cause]=(s.acc.deathCauses[cause]||0)+1;
    s.graves.push({x:a.x,y:a.y,frame:s.frame,name:a.name,id:a.id});
    if(s.graves.length>40)s.graves.shift();
    const txt={fome:'morreu de fome',velhice:'morreu de velhice',lobo:'foi morto por um lobo',conflito:'morreu num conflito',fogo:'morreu num incêndio',parto:'morreu no parto','caça':'morreu numa caçada',barranco:'morreu numa queda',sede:'morreu de sede',tremor:'morreu num tremor de terra','erupção':'morreu numa erupção',fosso:'morreu num fosso de caça',gelo:'morreu na água gelada',deslizamento:'foi pego por um deslizamento',avalanche:'foi pego por uma avalanche'}[cause]||s.causeText?.(cause)||'morreu';
    s.emit('death',null,a.name+' '+txt+(killer?' com '+killer.name:'')+(a.adult?'':' ainda criança')+' ('+floor(a.age)+' anos).',1,a.x,a.y);
    // Luto na tela (efeitos.js, #672): só os parentes que estavam ali.
    if(s.visualOn)for(const b of s.agents)if(b!==a&&!b.dead&&Math.hypot(b.x-a.x,b.y-a.y)<90&&kin(a,b))s.visual('ato',{tipo:'luto',de:b.id,em:a.id,x0:b.x,y0:b.y,x1:a.x,y1:a.y});
    s.onDeath?.(a,cause,killer);
  }
  function hurt(s,a,dmg,cause,killer=null,options={}){
    if(a.dead||dmg<=0)return;
    // Armadura protege de golpes (conflito, caça, feras), não de fome, fogo ou doença.
    if(s.armorOf&&(options.projectile||cause==='conflito'||cause==='caça'||cause==='lobo'||String(cause).startsWith('fera')))dmg*=1-.6*s.armorOf(a);
    a.hp-=dmg;
    const AN=typeof CombateVisual!=='undefined'&&CombateVisual.on(s);
    const visualHit=options.visual!==false&&s.visualOn&&killer&&killer.id!=null&&s.all?.[killer.id]===killer&&killer!==a&&(!AN||CombateVisual.physical(cause,options.combatReason));
    if(visualHit)s.visual('golpe',typeof CombateVisual!=='undefined'&&CombateVisual.on(s)?CombateVisual.data(s,killer,a,dmg,cause,options.combatReason):{de:killer.id,em:a.id,x0:killer.x,y0:killer.y,x1:a.x,y1:a.y,dano:dmg,motivo:cause==='conflito'?'briga':cause==='caça'?'caça':'outro',morreu:a.hp<=0,tom:a.look?.tone??a.id%9});
    if(a.hp<=0)die(s,a,cause,killer,visualHit||!!options.projectile);else if(typeof PCD!=='undefined')PCD.hurt(s,a,dmg,cause);
  }

  // ---------- Fogo ----------
  function canControlledBurn(s,a,tree){
    const cell=s.world.cellAt(tree.x,tree.y),own=Social.owner(s,tree);
    return !!(a&&!a.dead&&cell.arable&&!cell.crop&&(!own||own.id===a.id)&&!s.world.caves.some(c=>!c.abandoned&&c.owner&&!c.owner.dead&&dist(c,tree)<70));
  }
  function ignite(s,tree,gen=0,by=null,controlled=false){
    if(tree.burning>0||tree.regrow>0||tree.removed)return false;
    if(gen===0&&by!=null&&typeof Knowledge!=='undefined'&&!Knowledge.canIgnite(s,s.all[by],tree))return false;
    if(controlled&&!canControlledBurn(s,s.all[by],tree))return false;
    if(tree.kind!=='warFire')delete tree.warFireData;
    tree.burning=60+floor(s.rng()*70);tree.fireGen=gen;tree.firedBy=by;tree.controlledBurn=controlled?s.world.cellAt(tree.x,tree.y).uid:null;
    s.fires.push(tree);
    if(s.cfg.knowledgeZero===1&&s.cfg.epistemology!==0&&by==null){s.fireStart??=s.frame;tree.fireEpisode=s.fireStart}
    if(gen===0){s.acc.fires++;s.fireStart??=s.frame}
    return true;
  }
  function fires(s,m){
    // Raios: raros, mais prováveis na estação seca e só durante a tarde.
    if(s.frame%FPM===0&&isDusk(s)&&s.rng()<.18*s.cfg.fireSpread*(1+Math.sin(s.frame/FPM*Math.PI/18))){
      const t=s.world.trees[floor(s.rng()*s.world.trees.length)];
      if(t&&ignite(s,t,0,null)&&(t.fireGen=1))s.emit('fire',null,'Um raio incendiou a mata.',1,t.x,t.y);
    }
    if(!s.fires.length||s.frame%3)return;
    const dry=1+.45*Math.sin(s.frame/FPM*Math.PI/18);
    const W=s.world;
    for(const t of s.fires.slice()){
      t.burning-=3;
      if(t.kind==='warFire'&&t.burning<=0&&typeof FogoGuerra!=='undefined'){FogoGuerra.finishFocus(s,t);continue}
      if(t.stock>0)t.stock=max(0,t.stock-.02*t.max);
      if(t.fireGen<8)for(const u of W.trees){
        if(u===t||u.burning>0||u.regrow>0||u.removed||abs(u.x-t.x)>46||abs(u.y-t.y)>46)continue;
        const d=dist(u,t);if(d>46)continue;
        const controlled=s.cfg.fireTactics!==0&&t.controlledBurn!=null;
        if(controlled&&(W.cellAt(u.x,u.y).uid!==t.controlledBurn||!canControlledBurn(s,s.all[t.firedBy],u)))continue;
        if(s.rng()<.016*dry*(s.dryAt?s.dryAt(u):1)*s.cfg.fireSpread*Math.pow(.7,t.fireGen)*(1-d/62)*(typeof Fogo!=='undefined'?Fogo.spreadMul(s,t,u):1)*(typeof FogoGuerra!=='undefined'?FogoGuerra.spreadMul(s,t):1)){if(ignite(s,u,t.fireGen+1,t.firedBy,controlled)&&typeof FogoGuerra!=='undefined')FogoGuerra.inherit(t,u)}
      }
      if(typeof FogoGuerra!=='undefined')FogoGuerra.tickFire(s,t);
      if(typeof Estantes!=='undefined')Estantes.fire(s,t);
      for(const a of s.agents.slice())if(abs(a.x-t.x)<24&&dist(a,t)<24){
        const by=t.warFireData&&s.cfg.warFireReform!==0?s.all[t.firedBy]:null;
        if(by&&by!==a&&typeof Combate!=='undefined')Combate.noteHit(s,a,by);
        hurt(s,a,1.4,'fogo',by&&by!==a?by:null);
      }
      for(const n of W.animals)if(!n.dead&&dist(n,t)<70){const g=Math.atan2(n.y-t.y,n.x-t.x);n.tx=n.x+Math.cos(g)*140;n.ty=n.y+Math.sin(g)*140}
      if(t.burning<=0){
        if(typeof Registro!=='undefined')Registro.damageManuals?.(s,t);
        t.burning=0;t.stock=0;t.burnt=true;t.regrow=0;t.removed=true;t.removedAt=s.frame;
        s.fires.splice(s.fires.indexOf(t),1);
        m.treesBurned++;s.fireCount=(s.fireCount||0)+1;
        const c=W.cellAt(t.x,t.y);
        c.ash=min(.8,(c.ash||0)+.35);
        if(s.cfg.fireTactics!==0&&t.controlledBurn!=null)c.veg=max(0,(c.veg||0)*.5);
        if(c.crop){const who=s.all[c.crop.planter];c.crop=null;s.emit('destroy',null,'O fogo destruiu a plantação'+(who?' de '+who.name:'')+'.',0,c.x,c.y);s.onFireHarm?.(t.firedBy,who,c);if(typeof Causal!=='undefined')Causal.harm(s,'lavoura',s.all[t.firedBy]||null,who,c.x,c.y)}
        for(const [id] of claimsNear(s,t))s.onFireHarm?.(t.firedBy,s.all[id],t);
      }
    }
    if(!s.fires.length&&s.fireStart!=null){
      s.emit('fire',null,'O incêndio se apagou depois de consumir '+(s.fireCount||0)+' árvore'+(s.fireCount===1?'':'s')+'.',0);
      s.fireStart=null;s.fireCount=0;
    }
  }
  function claimsNear(s,t){return [...(t.claims||new Map()).entries()].filter(([,v])=>v>.5)}
  function extinguish(s,a,site){
    let n=0;
    for(const t of s.fires)if(dist(t,site)<70){t.burning-=40+30*s.rng();t.fireGen+=3;n++}
    return n;
  }

  // ---------- Noite e animais ----------
  function nightAnimals(s){
    const W=s.world,p=phase(s),prev=s.lastPhase??p;s.lastPhase=p;
    if(prev<.7&&p>=.7){
      const extra=Math.round((W.targets.lobo||3)*1.6*s.cfg.nightDanger);
      for(let i=0;i<extra;i++){
        const edge=s.rng()<.5;
        let x=edge?(s.rng()<.5?20:W.w-20):30+s.rng()*(W.w-60),y=edge?60+s.rng()*(W.h-100):(s.rng()<.5?50:W.h-25);
        // Com mar nas bordas, as feras saem da mata do continente, longe das cavernas.
        for(let k=0;k<30&&(W.bank(x,y)<20||W.island?.(x,y)||W.caves.some(c=>Math.abs(c.x-x)<300&&Math.hypot(c.x-x,c.y-y)<300));k++){x=40+s.rng()*(W.w-80);y=60+s.rng()*(W.h-100)}
        if(W.bank(x,y)<20||W.island?.(x,y))continue;
        const sp=Nature.SPECIES.sucuarana&&s.rng()<.3?'sucuarana':'lobo';
        const n=Nature.makeAnimal(W.animals.length,sp,x,y);n.night=true;W.animals.push(n);s.register(n);
      }
      s.emit('night',null,'Anoiteceu. Lobos e suçuaranas saem da mata.',0);
    }
    if(prev>.9&&p<.1){
      for(const n of W.animals)if(n.night){n.leaving=true;const g=s.rng()*6.28;n.tx=Math.max(20,Math.min(W.w-20,n.x+Math.cos(g)*200));n.ty=Math.max(40,Math.min(W.h-20,n.y+Math.sin(g)*200))}
      s.emit('day',null,'Amanheceu · dia '+day(s)+'.',0);
    }
    if(s.frame%FPM===0)for(const n of W.animals)if(n.leaving&&(n.x<12||n.x>W.w-12||s.rng()<.35))n.dead=true;
  }
  // Defesa de quem dorme ou anda à noite: companhia, abrigo, vigias, tochas e lanças.
  function defense(s,a){
    const allies=s.agents.filter(b=>b!==a&&abs(b.x-a.x)<60&&dist(b,a)<60).length;
    let d=.28*s.econ.toolTier(a,'spear')+.12*min(6,allies)+.08*a.strength+(a.adult?0:-.1)+(a.especDef||0);
    const site=a.task?.kind==='sleep'?a.task.site:null;
    if(site?.kind==='fund')d+=.18*site.shelter+.15*site.guards.size;
    else if(site?.kind==='cave'&&(!CavernaUso.interior(a,site)||dist(a,site)<=65))d+=(CavernaUso.interior(a,site)&&!CavernaUso.inside(a,site)?0:.08*site.level)+.12*site.guards.size;
    if(s.econ.toolTier(a,'torch'))d+=.3;
    else if(s.cfg.fireTactics!==0&&isNight(s)&&typeof Fogueiras!=='undefined'&&Fogueiras.lightAt(s,a))d+=.2;
    if(site&&s.wallAt&&(!CavernaUso.interior(a,site)||dist(a,site)<=65))d+=.5*s.wallAt(site);
    return clamp(d,0,.92);
  }

  return {makeChild,FPM,YEAR,DAY,ADULT,GESTATION,CAP,TRAITS,TRAIT_TEXT,phase,isNight,isDusk,period,untilMorning,day,darkness,
    culture,cdist,estrangement,influence,cultureMinute,talents,senescence,careSupport,careNeed,reproductivePlan,canWork,canPact,canFight,workMult,fertile,kin,conceive,birth,
    bodyMinute,die,hurt,canControlledBurn,ignite,fires,extinguish,nightAnimals,defense,prestige};
})();
