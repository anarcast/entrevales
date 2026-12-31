/* Spots: conhecimento espacial de jazidas, trocado em encontros (SPEC §15.4, a.know/informação sobre pontos do mundo).
     Cada adulto guarda a.spots (jazida → quando viu). Vê a jazida quando passa a menos de 140 px (conferido a cada 3 min simulados) e
     a conhece sem ter visto se ela está a menos de 450 px da própria caverna (o que se vê da porta de casa). Em encontros, quem sabe conta a
     quem não sabe: até 3 pontos por conversa, com chance = inteligibilidade da fala (Lang.intel) × quanto o ouvinte confia no falante
     (Social.rel). Efeito: ferraria.js só considera jazida que o agente conhece (Spots.knows), então quem nunca viu nem ouviu falar
     não vai cavar longe; guias, vizinhos de confiança e quem fala a mesma língua espalham o mapa.
     Medidas: s.tot.spotSeen, spotShared; Spots.summary(s) = {conhecidas por agente (média), jazidas, pares que trocaram}. cfg.spots=0
     desliga (todos conhecem todas, como antes). Não inventa pontos: só marca o que já existe no mundo (nature.js deposits). */
const Spots = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120,SEEN=140,HOME=450;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  function init(s){(s.world.deposits||[]).forEach((d,i)=>{d._k=i});for(const a of s.agents)a.spots??=new Map()}
  const key=d=>d._k;
  function knows(s,a,d){
    if(s.cfg.spots===0||!a||!d)return true;
    if(typeof Visao!=='undefined'&&Visao.on(s))return Visao.sabeJazida(s,a,d);
    if(hypot(a.cave.x-d.x,a.cave.y-d.y)<HOME)return true;
    return !!a.spots?.has(key(d));
  }
  function minute(s){
    if(s.cfg.spots===0||s.tick%3!==0||typeof Visao!=='undefined'&&Visao.on(s))return;
    const D=s.world.deposits||[];
    for(const a of s.agents){
      if(a.dead||!a.adult)continue;
      a.spots??=new Map();
      for(const d of D){if(d._k==null)d._k=D.indexOf(d);if(!a.spots.has(d._k)&&hypot(a.x-d.x,a.y-d.y)<SEEN){a.spots.set(d._k,s.frame);tally(s,'spotSeen')}}
    }
  }
  // Encontro entre a e b: cada um conta ao outro o que o outro não conhece.
  function tell(s,a,b){
    if(s.cfg.spots===0||typeof Lang==='undefined')return;
    for(const [x,y] of [[a,b],[b,a]]){
      if(!x.spots?.size)continue;y.spots??=new Map();
      const eff=clamp(Lang.intel(x,y))*clamp(Social.rel(y,x.id));
      if(eff<=0)continue;
      let n=0;
      for(const [k,t] of x.spots){
        if(n>=3)break;
        if(y.spots.has(k))continue;
        if(s.rng()<eff){y.spots.set(k,t);n++;tally(s,'spotShared')}
      }
    }
  }
  function summary(s){
    const t=s.tot||{},ag=s.agents.filter(a=>!a.dead&&a.adult);
    return {jazidas:(s.world.deposits||[]).length,conhecidasPorAdulto:+(ag.reduce((v,a)=>v+(a.spots?.size||0),0)/max(1,ag.length)).toFixed(2),vistas:t.spotSeen||0,contadas:t.spotShared||0};
  }
  return {init,minute,knows,tell,summary};
})();// Registro do módulo sem editar a linha MODS de economy.js (docs/GIT_PROTOCOLO.md §7.3).
(globalThis.EntrevalesMods??=[]).push({nome:'Spots',ordem:100,mod:Spots});
