/* Degraus entre grupos (SPEC Reforma 2, R2-11 / M13; Issue #536): presente → lugar neutro → trégua com prazo. Cada passo usa o anterior como prova de confiança.
   PRESENTE: quando gente de dois grupos vizinhos está perto (300 px), quem tem comida sobrando pode dar um pouco (um por par a cada 2 min). Não é tarefa própria: como tarefa nunca vencia
   colher e caçar. Presente retribuído em até 6 min vale o dobro.
   LUGAR NEUTRO: com confiança 3 e retribuição, o ponto do meio entre os dois grupos vira lugar de trocas (tarefa 'market' de polity.js) e atacar ali pesa mais.
   TRÉGUA: com confiança 4,5, cada grupo vota; se os dois aceitam, pacto de paz de 15 min. Saque ou agressão entre eles (livro de danos) corta a confiança pela metade.
   Faltam tratado de um assunto, conselho de delegados e federação com saída ligados a esta confiança. cfg.degraus=0 desliga. */
const Degraus=(()=>{
  'use strict';
  const {min,max,hypot,floor}=Math;
  const FPM=120, PERTO=800, ESPERA=2*FPM, VOLTA=6*FPM, TREGUA=15;
  const on=s=>s.cfg.degraus!==0;
  const tally=(s,k)=>{const t=s.tot??={};t[k]=(t[k]||0)+1};
  const map=s=>s.degraus??=new Map();
  const comida=a=>s=>s.econ.FOOD.reduce((v,k)=>v+(a.stock[k]||0)+(a.cave.stock[k]||0),0);
  const membros=(s,g)=>g.members.map(x=>typeof x==='object'?x:s.all[x]).filter(a=>a&&!a.dead&&a.adult);
  const centro=ms=>({x:ms.reduce((v,a)=>v+a.cave.x,0)/ms.length,y:ms.reduce((v,a)=>v+a.cave.y,0)/ms.length});
  const grupo=(s,id)=>s.groups.find(g=>g.id===id);
  // Pares de grupos vizinhos, refeitos a cada minuto.
  function pares(s){
    const gs=s.groups.map(g=>({g,ms:membros(s,g)})).filter(x=>x.ms.length>1).map(x=>({...x,c:centro(x.ms)}));
    const vivos=new Set();
    for(let i=0;i<gs.length;i++)for(let j=i+1;j<gs.length;j++){
      const A=gs[i],B=gs[j];if(hypot(A.c.x-B.c.x,A.c.y-B.c.y)>PERTO)continue;
      const k=A.g.id+'|'+B.g.id;vivos.add(k);
      const p=map(s).get(k)||{a:A.g.id,b:B.g.id,conf:0,ultimo:-1e9,de:null,retribuido:0,lugar:false,tregua:-1e9};
      p.x=(A.c.x+B.c.x)/2;p.y=(A.c.y+B.c.y)/2;map(s).set(k,p);
    }
    for(const k of [...map(s).keys()])if(!vivos.has(k))map(s).delete(k);
  }
  const doGrupo=(s,id)=>[...map(s).values()].filter(p=>p.a===id||p.b===id);
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant||a.group<0||Life.isNight(s))return;
    for(const p of doGrupo(s,a.group)){
      if(p.lugar&&hypot(a.x-p.x,a.y-p.y)<500&&s.frame-(a.atMarket??-1e9)>=4*FPM)
        ctx.consider({kind:'market',site:{x:p.x,y:p.y,kind:'spot'},t:.3},2.6+.4*(a.cul?.[5]||0)-ctx.work(.3)-ctx.travel(p));
    }
  }
  // O presente acontece no encontro: o par de adultos mais próximo entre os dois grupos, em que quem dá tem sobra e não guarda mágoa.
  function presente(s,p,A,B){
    if(s.frame-p.ultimo<ESPERA)return;
    const lados=[[A,B],[B,A]];if(p.de===A.id)lados.reverse(); // quem recebeu por último tem a vez de retribuir
    for(const [G,H] of lados){
      let par=null,d=300;
      for(const a of membros(s,G)){
        if(comida(a)(s)<5)continue;
        for(const b of membros(s,H)){const e=hypot(a.x-b.x,a.y-b.y);if(e<d&&(a.grudge.get(b.id)||0)<.5){d=e;par=[a,b]}}
      }
      if(!par)continue;
      const [a,b]=par;
      if(s.rng()>.25+.5*(a.solidarity??.5))continue;
      const k=s.econ.FOOD.filter(k=>(a.stock[k]||0)+(a.cave.stock[k]||0)>.2).sort((x,y)=>(a.cave.stock[y]+a.stock[y])-(a.cave.stock[x]+a.stock[x]))[0];
      if(!k)continue;
      if(!(s.econ.give(a,b,k,min(1,(a.stock[k]||0)+(a.cave.stock[k]||0)))>0))continue;
      const volta=p.de!=null&&p.de!==G.id&&s.frame-p.ultimo<VOLTA;
      p.conf+=volta?2:1;if(volta)p.retribuido++;p.de=G.id;p.ultimo=s.frame;
      a.ties.set(b.id,min(2,(a.ties.get(b.id)||0)+.1));b.ties.set(a.id,min(2,(b.ties.get(a.id)||0)+.15));
      tally(s,'presentes');if(volta)tally(s,'presentesRetribuidos');
      return;
    }
  }
  // Cada adulto aceita a trégua conforme a confiança juntada e a mágoa que guarda de gente do outro lado.
  function aceita(s,g,outro,p){
    const ms=membros(s,g),eles=membros(s,outro);
    const sim=ms.filter(a=>p.conf/10+.5*s.rng()-.3*(eles.some(b=>(a.grudge.get(b.id)||0)>.5)?1:0)>.55).length;
    return sim*2>ms.length;
  }
  function minute(s){
    if(!on(s))return;
    pares(s);
    for(const p of map(s).values()){
      p.conf*=.98;
      const hostil=(s.danos||[]).some(d=>d.f>s.frame-FPM&&d.autor>=0&&((d.grupo===p.a&&s.all[d.autor]?.group===p.b)||(d.grupo===p.b&&s.all[d.autor]?.group===p.a)));
      if(hostil){p.conf*=.5;tally(s,'degrausQuebra')}
      const A=grupo(s,p.a),B=grupo(s,p.b);if(!A||!B)continue;
      if(!hostil)presente(s,p,A,B);
      if(!p.lugar&&p.conf>=3&&p.retribuido>0){
        p.lugar=true;tally(s,'lugaresNeutros');
        s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Lugar neutro de trocas entre '+Social.groupName(s,A.id)+' e '+Social.groupName(s,B.id)+'.'});
      }else if(p.lugar&&p.conf<1.5)p.lugar=false;
      if(p.lugar&&p.conf>=4.5&&s.frame-p.tregua>TREGUA*FPM&&aceita(s,A,B,p)&&aceita(s,B,A,p)){
        if(Social.imposePact(s,A,B,[Social.C('peace',0)],[Social.C('peace',0)],'truce',TREGUA)){p.tregua=s.frame;tally(s,'treguasPorConfianca')}
      }
    }
  }
  // 1 se quem decide está num lugar neutro do seu grupo.
  const neutral=(s,a)=>on(s)&&s.degraus&&doGrupo(s,a.group).some(p=>p.lugar&&hypot(a.x-p.x,a.y-p.y)<170)?1:0;
  return {options,minute,neutral};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Degraus',ordem:272,mod:Degraus});