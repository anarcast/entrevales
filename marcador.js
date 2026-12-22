/* Marcador de estação / relógio solar (SPEC §11.4, medição ambiental; Issue #145). Quem já passou frio forte (memória a.coldMem, que sobe a cada minuto
     em que a.chill >2 e esquece devagar) constrói perto da própria caverna um marcador: uma pedra e um pouco de madeira cravadas no chão que
     leem a sombra do dia e contam o ano. Sem o marcador ninguém sabe em que ponto do ano está (só sente o tempo), com ele o grupo vê o inverno
     chegando: risco de inverno = rampa de 0 a 1 entre 55% e 75% do ano (do fim do verão ao começo do frio), 1 durante o inverno e 0 depois.
     Quem tem acesso (dono, mesmo grupo ou vizinho a <450 px) guarda o maior risco em a.winterWarn (decai 10%/min). Efeito: Marcador.winterRisk(s,a)
     soma na reserva que cada um mantém antes de depositar no fundo comum (social.js, o mesmo ponto do Pluvio), então a vizinhança forma estoque
     antes do inverno. Sem valor fixado de quanto guardar: só informação, com custo de construção e de conserto (integridade cai devagar).
     Medidas: Marcador.summary(s) {marcadores, construidos, perdidos, avisos}. cfg.marcador=0 desliga. */
const Marcador = (() => {
  'use strict';
  const {min,max,hypot,round}=Math;
  const KINDS=new Set(['buildmarker']);
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const G=s=>s.mrk??={list:[],serial:0};
  const marks=s=>G(s).list.filter(x=>!x.dead);
  const have=(a,k)=>(a.stock[k]||0)+(a.cave.stock[k]||0);
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  function init(s){G(s)}
  const reaches=(s,a,g)=>g.owner===a.id||(a.group>=0&&a.group===g.group)||dist(a,g)<450;
  const risk=s=>{const p=typeof Climate!=='undefined'&&Climate.yearPhase?Climate.yearPhase(s):0;return p>=.75?1:clamp((p-.55)/.2)};
  function options(s,a,ctx){
    if(s.cfg.marcador===0||!a.adult||a.pregnant||typeof Climate==='undefined'||!Climate.yearPhase)return;
    if(have(a,'w')<1||have(a,'s')<1||(a.coldMem||0)<.25)return;
    if(marks(s).some(g=>dist(g,a.cave)<300&&reaches(s,a,g)))return;
    const V=ctx.V,x=a.cave.x-36,y=a.cave.y+28;
    const v=.1+.9*min(1.5,a.coldMem)+.2*(a.curiosity||.5)-ctx.work(.5)-.4*ctx.travel({x,y})-.3*(V.w||.3)-.3*(V.s||.3);
    if(v>0)ctx.consider({kind:'buildmarker',site:{x,y,kind:'spot',uid:'spotM'},t:.6},v);
  }
  function finish(s,a,t){
    if(t.kind!=='buildmarker')return 0;
    if(have(a,'w')<1||have(a,'s')<1)return 0;
    if(marks(s).some(g=>dist(g,t.site)<200))return 0;
    s.acc.input.w+=s.econ.use(a,'w',1);s.acc.input.s+=s.econ.use(a,'s',1);
    const o={id:G(s).serial++,uid:'M'+G(s).serial,kind:'marker',x:round(t.site.x),y:round(t.site.y),owner:a.id,group:a.group,born:s.frame,integrity:1,dead:false};
    s.register(o);G(s).list.push(o);tally(s,'markerBuilt');
    s.emit('build',a.id,a.name+' cravou um marcador de estação para contar o ano.',1,o.x,o.y);
    a.detail='Cravou um marcador de estação.';return 1;
  }
  function label(){return ['Cravando um marcador de estação','build']}
  let lastBand=-1;
  function minute(s){
    if(s.cfg.marcador===0)return;
    for(const a of s.agents){
      if(a.dead)continue;
      a.coldMem=(a.coldMem||0)*.995+((a.chill||0)>2?.25:0);if(a.coldMem>3)a.coldMem=3;
      if(a.winterWarn)a.winterWarn*=.9;if(a.winterWarn<.02)a.winterWarn=0;
    }
    const r=risk(s),ms=marks(s);
    if(!ms.length)return;
    const band=r>=.66?2:r>0?1:0;
    for(const g of ms){
      g.integrity=max(0,g.integrity-.0004);
      if(g.integrity<=0){g.dead=true;s.objects.delete(g.uid);tally(s,'markerLost');continue}
      if(r>0)for(const a of s.agents)if(!a.dead&&a.adult&&reaches(s,a,g)&&dist(a,g)<600)a.winterWarn=max(a.winterWarn||0,r*g.integrity);
    }
    if(band===2&&lastBand!==2)tally(s,'markerWarn');
    lastBand=band;
  }
  const winterRisk=(s,a)=>s.cfg.marcador===0?0:clamp(a.winterWarn||0);
  function summary(s){const t=s.tot||{};return {marcadores:marks(s).length,construidos:t.markerBuilt||0,perdidos:t.markerLost||0,avisos:t.markerWarn||0}}
  return {KINDS,init,options,finish,label,minute,summary,winterRisk,marks};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Marcador',ordem:240,mod:Marcador});