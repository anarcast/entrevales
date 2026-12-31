/* Clima: estações, tempo regional e eventos extremos.
   O vale é dividido em regiões. Cada uma tem temperatura e chuva que dependem do bioma, da estação
   e de uma anomalia que persiste por alguns minutos (séries com memória: secas e anos chuvosos).
   O clima não decide nada pelos agentes: muda o crescimento das plantas, o gasto de energia,
   o risco de doenças e de incêndio, e fecha os vaus nas cheias. Eles reagem a isso. */
const Climate = (() => {
  'use strict';
  const {min,max,sin,cos,floor,exp,abs,PI}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const FPM=120,YEARMIN=36;
  const SEASONS=['primavera','verão','outono','inverno'];
  // Chuva típica e amplitude sazonal de cada bioma (a savana tem estação seca forte; a selva chove sempre).
  const RAIN={selva:[.85,.1],pantano:[.75,.15],floresta:[.6,.18],varzea:[.55,.2],campo:[.45,.22],taiga:[.5,.15],serra:[.5,.2],savana:[.38,.35],deserto:[.08,.07]};
  const EVENTS={seca:'seca',tempestade:'tempestade',geada:'geada',calor:'onda de calor',cheia:'cheia'};

  function init(s){
    const W=s.world,cw=max(3,Math.round(W.w/650)),ch=max(2,Math.round(W.h/650));
    const regions=[];
    for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){
      const x=(i+.5)*W.w/cw,y=(j+.5)*W.h/ch;
      // Bioma dominante da região, por amostragem.
      const count={};for(let k=0;k<25;k++){const px=x+((k%5)/4-.5)*W.w/cw*.9,py=y+(floor(k/5)/4-.5)*W.h/ch*.9;if(W.novo&&W.bank(px,py)<0&&k<24)continue;const b=W.biome(px,py);count[b]=(count[b]||0)+1}
      const biome=Object.entries(count).sort((p,q)=>q[1]-p[1])[0][0];
      regions.push({i,j,x,y,biome,normal:RAIN[biome]?.[0]??.5,baseT:W.temp(x,y),anomR:0,anomT:0,rain:RAIN[biome]?.[0]??.5,temp:W.temp(x,y),dryRun:0,event:null,until:0,grow:1});
    }
    s.climate={cw,ch,regions,season:0,log:[],flood:false,events:0};
    s.grow=o=>regionAt(s,o.x,o.y).grow;s.world.growAt=s.grow;
    s.dryAt=o=>{const r=regionAt(s,o.x,o.y);return clamp(1.6-1.4*r.rain,.35,2.2)*(r.event==='seca'||r.event==='calor'?1.5:1)};
    update(s,true);
  }
  function regionAt(s,x,y){
    const C=s.climate,W=s.world;
    const i=clamp(floor(x/W.w*C.cw),0,C.cw-1),j=clamp(floor(y/W.h*C.ch),0,C.ch-1);
    return C.regions[j*C.cw+i];
  }
  const yearPhase=s=>((s.frame/FPM)/YEARMIN)%1;
  function seasonOf(s){return SEASONS[floor(yearPhase(s)*4)%4]}
  // Temperatura e chuva num ponto: a região dá a anomalia; o ponto dá o relevo.
  function at(s,x,y){
    const r=regionAt(s,x,y),W=s.world;
    const ph=yearPhase(s)*2*PI,lat=.6+.8*(1-y/W.h);
    const temp=clamp(W.temp(x,y)+.16*lat*sin(ph)+.1*r.anomT+(r.event==='calor'?.15:0)-(r.event==='geada'?.15:0));
    return {temp,rain:r.rain,normal:r.normal,event:r.event,biome:r.biome,season:seasonOf(s)};
  }
  // Crescimento: curva em sino na temperatura e saturação na chuva; o pior fator limita (lei do mínimo).
  function growthOf(temp,rain,event){
    const t=exp(-Math.pow((temp-.55)/.32,2)),w=1-exp(-rain/.28);
    let g=min(t,w)*.75+.25*t*w;
    if(event==='seca')g*=.35;else if(event==='geada')g*=.2;else if(event==='tempestade')g*=.85;else if(event==='calor')g*=.6;
    return clamp(g/.55,.05,1.6);
  }
  function update(s,first=false){
    const C=s.climate,rng=s.rng,ph=yearPhase(s)*2*PI,k=s.cfg.climate??1;
    C.season=floor(yearPhase(s)*4)%4;
    let wet=0;
    for(const r of C.regions){
      // Anomalias com memória (processo autorregressivo): persistem alguns minutos.
      r.anomR=.86*r.anomR+.14*(rng()*2-1)*1.6*k;
      r.anomT=.9*r.anomT+.1*(rng()*2-1)*1.4*k;
      const [base,amp]=RAIN[r.biome]||[.5,.2];
      // O rigor também amplia as estações (mais seca na seca, mais frio no inverno).
      r.rain=clamp(base+amp*Math.min(2,.5+.5*k)*cos(ph)+.28*r.anomR);
      const lat=.6+.8*(1-r.y/s.world.h);
      r.temp=clamp(r.baseT+.16*Math.min(2,.5+.5*k)*lat*sin(ph)+.1*r.anomT);
      r.dryRun=r.rain<base*.55?r.dryRun+1:0;
      if(first)continue;
      if(r.event&&s.frame>=r.until){r.event=null}
      if(!r.event){
        let ev=null;
        if(r.dryRun>=3&&rng()<.35*k)ev='seca';
        else if(r.rain>.8&&rng()<.18*k)ev='tempestade';
        else if(r.temp<.16&&rng()<.3*k)ev='geada';
        else if(r.temp>.82&&rng()<.25*k)ev='calor';
        if(ev){
          r.event=ev;r.until=s.frame+FPM*(ev==='seca'?4+floor(rng()*5):ev==='tempestade'?1:2+floor(rng()*2));
          C.events++;s.acc.climateEvents=(s.acc.climateEvents||0)+1;
          const near=s.agents.filter(a=>abs(a.x-r.x)<s.world.w/C.cw&&abs(a.y-r.y)<s.world.h/C.ch).length;
          if(near)s.emit(ev==='seca'?'destroy':'night',null,TEXT[ev](r),0,r.x,r.y);
          C.log.push({frame:s.frame,ev,biome:r.biome});if(C.log.length>60)C.log.shift();
        }
      }
      if(r.event==='tempestade'&&s.rng()<.25){
        // Raios em tempestades: só pegam fogo na mata se a vegetação já estiver seca.
        const t=s.world.trees[floor(rng()*s.world.trees.length)];
        // Raio seco do começo da tempestade: pega na mata quando a região vinha de pouca chuva.
        if(t&&abs(t.x-r.x)<s.world.w/C.cw&&abs(t.y-r.y)<s.world.h/C.ch&&(r.dryRun>0||s.dryAt(t)>.95)&&rng()<.5*(s.cfg.fireSpread??1))Life.ignite(s,t,1,null);
      }
      if(r.event==='geada')for(const c of s.world.cells)if(c.crop&&abs(c.x-r.x)<s.world.w/C.cw/2&&abs(c.y-r.y)<s.world.h/C.ch/2&&rng()<.3){c.crop.growth-=.3;if(c.crop.growth<0){c.crop=null;s.emit('destroy',null,'',0,c.x,c.y)}}
      r.grow=growthOf(r.temp,r.rain,r.event);
      if(r.rain>.75||r.event==='tempestade')wet++;
    }
    // Cheia: quando chove muito em boa parte do vale, os vaus ficam intransitáveis.
    const flood=wet>=C.regions.length*.4;
    if(typeof Estacoes!=='undefined'&&Estacoes.porRio(s))C.flood=Estacoes.cheio(s); // mundo novo: cada rio enche por si (estacoes.js)
    else if(flood!==C.flood){
      C.flood=flood;s.world.flood(flood);
      s.emit('night',null,flood?'O rio encheu: os vaus estão fundos demais para atravessar.':'O rio baixou e os vaus voltaram a dar passagem.',0);
    }
    if(first)for(const r of C.regions)r.grow=growthOf(r.temp,r.rain,null);
  }
  const TEXT={
    seca:r=>'Começou uma seca na região de '+bname(r.biome)+'.',
    tempestade:r=>'Uma tempestade cai sobre a região de '+bname(r.biome)+'.',
    geada:r=>'Geada na região de '+bname(r.biome)+': as plantações sofrem.',
    calor:r=>'Onda de calor na região de '+bname(r.biome)+'.'
  };
  const bname=b=>({varzea:'várzea',pantano:'pântano',serra:'serra',taiga:'taiga',floresta:'floresta',campo:'campo',selva:'selva',savana:'savana',deserto:'deserto'})[b]||b;

  // Efeitos sobre as pessoas, uma vez por minuto: frio sem abrigo, calor no trabalho, chuva que atrasa.
  function thermalExposure(c,P,night,sheltered,torch){
    if(sheltered)return 0;
    const cold=max(0,.45-c.temp)*(night?1:.7)*(1-(P?.cold||0))*(torch?.35:1);
    const wet=max(0,c.rain-.55)*max(0,.65-c.temp)*(1-(P?.wet||0))*1.6;
    return cold+wet;
  }
  const roof=(s,site)=>!UrsoInvasao.on(s)||!site.camp||s.works.some(w=>w.done&&!w.dead&&w.home===site&&Works.DESIGNS[w.type]?.capBonus);
  function minute(s,m){
    update(s);
    let cold=0,hot=0,thermalLoss=0;
    for(const a of s.agents){
      const c=at(s,a.x,a.y);a.climate=c;
      const t=a.task,sheltered=t?.kind==='sleep'&&t.site&&(t.site.kind==='fund'?t.site.shelter>0:t.site.kind==='cave'&&roof(s,t.site));
      const warm=sheltered||s.econ.toolTier(a,'torch')>0;
      a.pace=c.event==='tempestade'?.75:c.rain>.85?.9:1;
      // Roupa quente e adaptação ao frio (Oficios) reduzem a perda; roupa pesada no calor atrapalha.
      const P=s.protect?s.protect(a,c):null;
      if(s.cfg.thermalStress!==0){
        const inside=!!a.dentro||!!(a.cave&&roof(s,a.cave)&&t?.phase!=='walk'&&Math.hypot(a.x-a.cave.x,a.y-a.cave.y)<22);
        const sleeping=!!(sheltered&&Math.hypot(a.x-t.site.x,a.y-t.site.y)<35);
        let stress=thermalExposure(c,P,Life.isNight(s),inside||sleeping,s.econ.toolTier(a,'torch')>0);
        if(typeof Intemperie!=='undefined')stress=Intemperie.frio(s,a,c,stress,inside||sleeping); // vento, roupa molhada, corpo junto, gordura (MV-30)
        a.thermalStress=stress;
        a.chill=clamp(.8*(a.chill||0)+5*stress,0,8);
        const loss=min(a.energy,14*stress*(a.adult?1:1.5));
        a.energy-=loss;a.stamina=max(0,(a.stamina??100)-18*stress);
        thermalLoss+=loss;if(stress>.05)cold++;
      }else if(c.temp<.3&&Life.isNight(s)&&!warm&&(P?P.cold<.95:true)){
        const loss=(.3-c.temp)*14*(a.adult?1:1.5)*(P?1-P.cold:1);a.energy=max(0,a.energy-loss);cold++;
        a.chill=(a.chill||0)+1;
      }else a.chill=max(0,(a.chill||0)-1);
      if(c.temp>.75&&!Life.isNight(s)&&t&&t.kind!=='rest'&&t.kind!=='sleep'){a.extra+=(c.temp-.75)*.9*(P?1-P.heat:1)*(typeof Intemperie!=='undefined'?Intemperie.calor(s,a):1);hot++}
    }
    m.cold=cold;m.hot=hot;m.thermalLoss=thermalLoss;
    m.season=SEASONS[s.climate.season];
    m.drought=s.climate.regions.filter(r=>r.event==='seca').length;
    m.meanRain=s.climate.regions.reduce((v,r)=>v+r.rain,0)/s.climate.regions.length;
    m.meanGrow=s.climate.regions.reduce((v,r)=>v+r.grow,0)/s.climate.regions.length;
  }
  // O que se vê: chuva, neve, névoa de calor e céu de tempestade em cada região.
  function overlay(s){
    const C=s.climate;if(!C)return [];
    return C.regions.map(r=>({x:r.x,y:r.y,w:s.world.w/C.cw,h:s.world.h/C.ch,rain:r.rain,temp:r.temp,event:r.event,biome:r.biome}));
  }
  return {roof,thermalExposure,init,minute,at,regionAt,seasonOf,yearPhase,overlay,growthOf,SEASONS,EVENTS,RAIN};
})();
