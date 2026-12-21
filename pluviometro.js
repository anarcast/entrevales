/* Pluviômetro: medir a chuva para antever a seca (SPEC §11.4, medição ambiental).
     Quem já passou por seca (memória a.dryMem, que sobe a cada minuto em região em seca e esquece devagar) constrói perto da própria
     caverna um pluviômetro barato (1 de madeira). Ele lê a chuva da região mais próxima: a seca só começa depois de alguns minutos
     de chuva abaixo da metade do normal (climate.js: dryRun ≥ 3), então os minutos de falta de chuva já são um aviso.
     risco = clamp(dryRun/3), 1 se a seca já começou. Quem tem acesso (dono, mesmo grupo, ou vizinho a menos de 450 px) guarda o
     maior aviso em a.dryWarn (decai 10%/min). Efeito: Pluvio.dryRisk(s,a) entra na reserva que cada um mantém antes de depositar no
     fundo comum (social.js, "surplus"): avisado, guarda mais comida, em vez de depositar o excedente. Sem nenhum valor fixado de antemão
     sobre quanto guardar: o aviso só soma ao que já se guarda por refeição futura.
     Medidas: acertos (seca veio em até 8 min depois de risco ≥ .66), alarmes falsos, nº de pluviômetros. cfg.pluvio=0 desliga.
     Não bloqueia nem cria regime: é só informação com custo de construção e de conserto. */
const Pluvio = (() => {
  'use strict';
  const {min,max,hypot,round}=Math;
  const FPM=120,KINDS=new Set(['buildgauge']);
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const G=s=>s.gau??={list:[],serial:0};
  const gauges=s=>G(s).list.filter(x=>!x.dead);
  const have=(a,k)=>(a.stock[k]||0)+(a.cave.stock[k]||0);
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  function init(s){G(s)}
  // Acesso: dono, mesmo grupo ou vizinho próximo (o aviso corre pela vizinhança).
  const reaches=(s,a,g)=>g.owner===a.id||(a.group>=0&&a.group===g.group)||dist(a,g)<450;
  function regionOf(s,x,y){
    let best=null,bd=1e18;for(const r of s.climate?.regions||[]){const d=(r.x-x)**2+(r.y-y)**2;if(d<bd){bd=d;best=r}}
    return best;
  }
  function options(s,a,ctx){
    if(s.cfg.pluvio===0||!a.adult||a.pregnant||!s.climate)return;
    if(have(a,'w')<1||(a.dryMem||0)<.25)return;
    if(gauges(s).some(g=>dist(g,a.cave)<300&&reaches(s,a,g)))return;
    const V=ctx.V,x=a.cave.x+36,y=a.cave.y+28;
    const v=.1+.9*min(1.5,a.dryMem)+.2*(a.curiosity||.5)-ctx.work(.5)-.4*ctx.travel({x,y})-.3*(V.w||.3);
    if(v>0)ctx.consider({kind:'buildgauge',site:{x,y,kind:'spot',uid:'spotG'},t:.5},v);
  }
  function finish(s,a,t){
    if(t.kind!=='buildgauge')return 0;
    if(have(a,'w')<1)return 0;
    if(gauges(s).some(g=>dist(g,t.site)<200))return 0;
    s.acc.input.w+=s.econ.use(a,'w',1);
    const o={id:G(s).serial++,uid:'G'+G(s).serial,kind:'gauge',x:round(t.site.x),y:round(t.site.y),owner:a.id,group:a.group,born:s.frame,integrity:1,risk:0,dead:false,warnAt:-1e9};
    s.register(o);G(s).list.push(o);tally(s,'gaugeBuilt');
    s.emit('build',a.id,a.name+' pôs um pluviômetro para medir a chuva.',1,o.x,o.y);
    a.detail='Pôs um pluviômetro.';return 1;
  }
  function label(s,a,t){return ['Pondo um pluviômetro','build']}
  function minute(s){
    if(s.cfg.pluvio===0||!s.climate)return;
    for(const a of s.agents){
      if(a.dead)continue;
      a.dryMem=(a.dryMem||0)*.995+(a.climate?.event==='seca'?.25:0);
      if(a.dryMem>3)a.dryMem=3;
      if(a.dryWarn)a.dryWarn*=.9;if(a.dryWarn<.02)a.dryWarn=0;
    }
    for(const g of gauges(s)){
      g.integrity=max(0,g.integrity-.0004);
      if(g.integrity<=0){g.dead=true;s.objects.delete(g.uid);tally(s,'gaugeLost');continue}
      const r=regionOf(s,g.x,g.y);if(!r)continue;
      g.risk=r.event==='seca'?1:clamp((r.dryRun||0)/3);
      if(g.risk>=.66&&s.frame-g.warnAt>FPM*12){g.warnAt=s.frame;g.pending=s.frame;tally(s,'gaugeWarn')}
      if(g.pending!=null){
        if(r.event==='seca'){tally(s,'gaugeHit');g.pending=null}
        else if(s.frame-g.pending>FPM*8){tally(s,'gaugeFalse');g.pending=null}
      }
      if(g.risk>0)for(const a of s.agents)if(!a.dead&&a.adult&&reaches(s,a,g)&&dist(a,g)<600)a.dryWarn=max(a.dryWarn||0,g.risk);
    }
  }
  const dryRisk=(s,a)=>s.cfg.pluvio===0?0:clamp(a.dryWarn||0);
  function summary(s){
    const t=s.tot||{};
    return {pluviometros:gauges(s).length,construidos:t.gaugeBuilt||0,perdidos:t.gaugeLost||0,avisos:t.gaugeWarn||0,acertos:t.gaugeHit||0,falsos:t.gaugeFalse||0};
  }
  return {KINDS,init,options,finish,label,minute,summary,dryRisk,gauges};
})();
