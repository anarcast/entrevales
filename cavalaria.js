/* Cavalaria: cavalos domados podem ser treinados e servir de montaria e de tração.
     treino    tarefa 'trainhorse' junto ao cercado: comida e tempo sobem o treino (0 a 1). Quanto mais bravo o cavalo (dificuldade), mais devagar;
     montaria  cavalo com treino >= .25 vira montaria de quem o domou (a.mount): viaja mais depressa (até +60%) e leva mais carga;
               com carroça, puxa melhor nas estradas e o cavalo compensa a perda fora delas;
     custo     o cavalo come pasto e grãos do dono; sem comida, o treino cai e ele volta ao cercado.
   Arco e dardos (economy.js GOODS 'ar' e 'dd') entram na caça como armas de alcance. cfg.cavalos=0 desliga. Contadores s.tot.hor*. */
const Cavalaria = (() => {
  'use strict';
  const {min,max,hypot,floor}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const KINDS=new Set(['trainhorse','fletch']);
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const horses=s=>s.world.animals.filter(n=>n.species==='cavalo'&&!n.dead&&!n.wild);
  const mine=(s,a,h)=>h.tamer===a.id||(s.all[h.tamer]&&s.all[h.tamer].cave===a.cave);
  function options(s,a,ctx){
    if(s.cfg.cavalos===0||!a.adult||a.pregnant)return;
    if(s.frame<(a.horseAt||0))return;
    a.horseAt=s.frame+floor(FPM*(.5+1.2*s.rng()));
    // Quem caça ou precisa de proteína fabrica o próprio arco (ou dardos, mais simples) com a madeira que tem.
    {
      const E=s.econ,wood=(a.stock.w||0)+(a.cave.stock.w||0);
      const hasR=E.toolTier(a,'bow')>0,hasD=E.toolTier(a,'dart')>0;
      if(!hasR&&wood>=.8){
        const he=min(1,(a.exp?.h||0)/4),hp=a.nut?clamp((.7-a.nut.prot)/.7):0;
        const v=.95+1.3*he+.9*hp+.4*(a.strategy?.invent??.5)+.2*(a.threat||0)-.35*(ctx.V.w||.3)-ctx.work(.4)-.4*ctx.travel(a.cave);
        ctx.consider({kind:'fletch',site:a.cave,part:hasD?'ar':(wood>=1.2&&he>.2?'ar':'dd'),t:.4},v);
      }
    }
    for(const h of horses(s)){
      if(!mine(s,a,h)||(h.train||0)>=1||dist(a,h)>700)continue;
      const tr=h.train||0;
      const grain=(a.stock.g||0)+(a.cave.stock.g||0)+(a.stock.f||0)+(a.cave.stock.f||0);
      if(grain<.4)continue;
      // Vale pelo que o cavalo treinado dá: caminhar menos, carregar mais, puxar carroça.
      const cart=((a.stock.cr||0)+(a.cave.stock.cr||0))>.5?.35:0;
      // O cavalo só vira montaria treinado: o treino leva a parte que falta (1−treino) do mesmo ganho de montar que a domesticação já conta (2,4 + .8·explorar, economy.js). cfg.treinoValor=0 volta ao valor antigo.
      const monta=s.cfg.treinoValor===0?0:(2.4+.8*(a.strategy?.explore??.5))*(1-tr);
      const v=1.5+monta+.9*(1-tr)+.35*(a.strategy?.explore??.5)+cart+.25*min(1,(a.tech?.size||0)/5)-.5*(ctx.V.f||.3)-ctx.work(.5)-.4*ctx.travel(h);
      ctx.consider({kind:'trainhorse',site:h,t:.5},v);
    }
  }
  function finish(s,a,t){
    if(t.kind==='fletch'){
      const E=s.econ,key=t.part==='ar'?'ar':'dd',need=key==='ar'?.6:.4;
      const skill=clamp(.55+.5*E.sk(a,'k')*min(1,(t.t||.4)/.4),.3,1.4),waste=1.25-.25*min(1,skill);
      if((a.stock.w||0)+(a.cave.stock.w||0)<need*waste)return 0;
      s.acc.input.w+=E.use(a,'w',need*waste);
      if(s.rng()>=clamp(.4+.55*skill,.3,.97)){a.detail='O arco quebrou ao ser feito.';return 0}
      const got=E.produce(s,a,key,1);tally(s,'horFletch');tally(s,'horFletch_'+key);
      a.detail='Fez '+(key==='ar'?'um arco':'dardos')+'.';
      return got>0?got:1;
    }
    const h=t.site;
    if(!h||h.dead||h.wild||dist(a,h)>90)return 0;
    const E=s.econ;
    const key=((a.stock.g||0)+(a.cave.stock.g||0))>=.3?'g':'f';
    const x=E.use(a,key,.3);if(x<EPS)return 0;
    s.acc.input[key]+=x;
    const d=Nature.SPECIES.cavalo.difficulty||1.9;
    const before=h.train||0;
    h.train=min(1,before+(.1+.06*E.sk(a,'h'))/d*(.8+.4*s.rng()));
    tally(s,'horTrain');
    if(before<.25&&h.train>=.25){tally(s,'horMount');s.emit('tame',a.id,a.name+' já pode montar '+Nature.animalName(h)+'.',1,h.x,h.y)}
    if(before<1&&h.train>=1)s.emit('tame',a.id,a.name+' terminou de treinar '+Nature.animalName(h)+'.',1,h.x,h.y);
    a.detail='Treinou o cavalo ('+Math.round(h.train*100)+'%).';
    return 1;
  }
  const label=(s,a,t)=>t.kind==='fletch'?['Fazendo '+(t.part==='ar'?'um arco':'dardos'),'build']:['Treinando um cavalo','tame'];
  // A montaria viaja junto: posição acompanha o dono enquanto ele anda; sem dono vivo, volta ao cercado.
  function ride(s,a,noRoad){
    const h=a.mount;
    if(!h)return 1;
    if(h.dead||h.wild||h.train<.25){a.mount=null;return 1}
    h.x=a.x+(a.dir<0?-9:9);h.y=a.y+2;h.tx=h.x;h.ty=h.y;h.rideAt=s.frame;h.walking=true;h.dir=a.dir||1;
    tally(s,'horRideStep');
    // Com carroça fora de estrada o cavalo compensa a perda; nas estradas, rende mais.
    return 1+.6*h.train+(((a.stock.cr||0)>.5)?(noRoad?.2:.12)*h.train:0);
  }
  function minute(s,acc){
    if(s.cfg.cavalos===0)return;
    for(const h of horses(s)){
      const o=s.all[h.tamer];
      // O cavalo domado fica por perto do abrigo do dono: se se afasta, volta aos poucos (quem o monta o leva junto).
      if(o&&!o.dead&&s.frame-(h.rideAt||-1e9)>FPM){
        const dx=o.cave.x-h.x,dy=o.cave.y-h.y,dd=Math.hypot(dx,dy);
        if(dd>240){const k=min(.5,140/dd);h.x+=dx*k;h.y+=dy*k;h.tx=h.x;h.ty=h.y}
      }
      // Atribui a montaria ao dono se treinada; sem dono, solta.
      if(o&&!o.dead&&(h.train||0)>=.25&&!o.mount){o.mount=h;h.rider=o.id}
      if((!o||o.dead)&&h.rider!=null){h.rider=null}
      // Sem comida o treino se perde aos poucos.
      if(o&&!o.dead&&(h.food??.7)<.25)h.train=max(0,(h.train||0)-.03);
    }
    for(const a of s.agents)if(a.mount&&(a.mount.dead||a.mount.wild||a.dead))a.mount=null;
    // Quem tem montaria e carroça conta como transporte para o mercado (apenas medição).
    for(const a of s.agents)if(a.mount&&(a.stock.cr||0)>.5)tally(s,'horCartMin');
    for(const a of s.agents)if(a.mount)tally(s,'horMountMin');
  }
  function summary(s){
    const t=s.tot||{},hs=horses(s);
    return {domados:hs.length,treinados:hs.filter(h=>(h.train||0)>=.25).length,treinoMedio:hs.length?+(hs.reduce((v,h)=>v+(h.train||0),0)/hs.length).toFixed(2):0,
      sessoes:t.horTrain||0,montariasIniciadas:t.horMount||0,arcosFeitos:t.horFletch_ar||0,dardosFeitos:t.horFletch_dd||0,minutosMontados:t.horMountMin||0,minutosComCarroca:t.horCartMin||0,passosMontados:t.horRideStep||0,
      cavalosSelvagens:s.world.animals.filter(n=>n.species==='cavalo'&&n.wild&&!n.dead).length};
  }
  return {KINDS,options,finish,label,ride,minute,summary};
})();
