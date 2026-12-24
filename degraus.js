/* Degraus entre grupos (SPEC Reforma 2, R2-11 / M13; Issue #536): presente → lugar neutro → trégua → tratado de um assunto → conselho de delegados → federação com saída.
   Cada passo usa o anterior como prova de confiança. Nada é imposto: trégua, tratado e federação passam por voto dos dois lados, e todos podem ser desfeitos.
   PRESENTE: quando gente de dois grupos vizinhos está perto (300 px), quem tem comida sobrando pode dar um pouco (um por par a cada 2 min). Não é tarefa própria: como tarefa nunca vencia
   colher e caçar. Presente retribuído em até 6 min vale o dobro.
   LUGAR NEUTRO: com confiança 3 e retribuição, o ponto do meio vira lugar de trocas (tarefa 'market' de polity.js) e atacar ali pesa mais.
   TRÉGUA: com confiança 4,5, cada grupo vota; se os dois aceitam, pacto de paz de 15 min. Saque, agressão ou queimada entre eles (livro de danos) corta a confiança pela metade.
   TRATADO: passados 4 min da trégua sem dano, um só assunto, escolhido pelo que o par viveu: não saquear (houve dano), socorro na fome (um lado com pouca comida) ou trocas. Vale 12 min; um dano entre eles rompe.
   CONSELHO: com um tratado cumprido (ou 8 min em vigor), cada grupo indica quem os dois lados mais respeitam. Os delegados cobram reparo do agressor, e o dano passa a cortar a confiança em só um quinto.
   FEDERAÇÃO: após 8 min de conselho e confiança 6, os dois votam. Vale paz renovada, socorro na fome e freio ao saque entre membros. A cada 6 min cada lado pesa o que recebeu, o que deu, o dano e a confiança,
   e pode sair sozinho; só volta a se federar depois de 12 min. cfg.degraus=0 desliga tudo; cfg.degrausAltos=0 para na trégua. */
const Degraus=(()=>{
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120, PERTO=800, ESPERA=2*FPM, VOLTA=6*FPM, TREGUA=15, TRATADO=12, REVISAO=6*FPM, QUARENTENA=12*FPM;
  const ASSUNTO={saque:'não saquear nem agredir',socorro:'socorro na fome',trocas:'trocas'};
  const on=s=>s.cfg.degraus!==0;
  const altos=s=>s.cfg.degrausAltos!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const map=s=>s.degraus??=new Map();
  const comida=(s,a)=>s.econ.FOOD.reduce((v,k)=>v+(a.stock[k]||0)+(a.cave.stock[k]||0),0);
  const membros=(s,g)=>g.members.map(x=>typeof x==='object'?x:s.all[x]).filter(a=>a&&!a.dead&&a.adult);
  const centro=ms=>({x:ms.reduce((v,a)=>v+a.cave.x,0)/ms.length,y:ms.reduce((v,a)=>v+a.cave.y,0)/ms.length});
  const grupo=(s,id)=>s.groups.find(g=>g.id===id);
  const nomes=(s,p)=>Social.groupName(s,p.a)+' e '+Social.groupName(s,p.b);
  const conta=(s,text)=>s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text});
  // Pares de grupos vizinhos, refeitos a cada minuto. Quem já tem tratado, conselho ou federação não os perde por se afastar um pouco.
  function pares(s){
    const gs=s.groups.map(g=>({g,ms:membros(s,g)})).filter(x=>x.ms.length>1).map(x=>({...x,c:centro(x.ms)}));
    const vivos=new Set();
    for(let i=0;i<gs.length;i++)for(let j=i+1;j<gs.length;j++){
      const A=gs[i],B=gs[j],k=A.g.id+'|'+B.g.id,antigo=map(s).get(k);
      if(hypot(A.c.x-B.c.x,A.c.y-B.c.y)>PERTO&&!(antigo&&(antigo.tratado||antigo.conselho||antigo.fed)))continue;
      vivos.add(k);
      const p=antigo||{a:A.g.id,b:B.g.id,conf:0,ultimo:-1e9,de:null,retribuido:0,lugar:false,tregua:-1e9,inicioTregua:null,tratado:null,cumpridos:0,conselho:null,fed:null,saiu:-1e9,dano:-1e9};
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
  function entrega(s,a,b,qty){
    const k=s.econ.FOOD.filter(k=>(a.stock[k]||0)+(a.cave.stock[k]||0)>.2).sort((x,y)=>(a.cave.stock[y]+a.stock[y])-(a.cave.stock[x]+a.stock[x]))[0];
    if(!k)return 0;
    return s.econ.give(a,b,k,min(qty,(a.stock[k]||0)+(a.cave.stock[k]||0)))||0;
  }
  // O par de adultos mais próximo entre os dois grupos em que quem dá tem sobra, quem recebe serve e não há mágoa.
  function parProximo(s,G,H,serve){
    let par=null,d=300;
    for(const a of membros(s,G)){
      if(comida(s,a)<5)continue;
      for(const b of membros(s,H)){const e=hypot(a.x-b.x,a.y-b.y);if(e<d&&serve(b)&&(a.grudge.get(b.id)||0)<.5){d=e;par=[a,b]}}
    }
    return par;
  }
  // O presente acontece no encontro. Tratado de trocas dobra a frequência.
  function presente(s,p,A,B){
    if(s.frame-p.ultimo<(p.tratado?.assunto==='trocas'?ESPERA/2:ESPERA))return;
    const lados=[[A,B],[B,A]];if(p.de===A.id)lados.reverse(); // quem recebeu por último tem a vez de retribuir
    for(const [G,H] of lados){
      const par=parProximo(s,G,H,()=>true);if(!par)continue;
      const [a,b]=par;
      if(s.rng()>.25+.5*(a.solidarity??.5))continue;
      if(!(entrega(s,a,b,1)>0))continue;
      const volta=p.de!=null&&p.de!==G.id&&s.frame-p.ultimo<VOLTA;
      p.conf+=volta?2:1;if(volta)p.retribuido++;p.de=G.id;p.ultimo=s.frame;
      a.ties.set(b.id,min(2,(a.ties.get(b.id)||0)+.1));b.ties.set(a.id,min(2,(b.ties.get(a.id)||0)+.15));
      tally(s,'presentes');if(volta)tally(s,'presentesRetribuidos');
      return;
    }
  }
  // Socorro (tratado de socorro ou federação): quem tem sobra dá a quem está quase sem comida do outro lado.
  function socorro(s,p,A,B){
    for(const [G,H] of [[A,B],[B,A]]){
      const par=parProximo(s,G,H,b=>comida(s,b)<2);if(!par)continue;
      const got=entrega(s,par[0],par[1],2);if(!(got>0))continue;
      p.dado??={};p.dado[G.id]=(p.dado[G.id]||0)+got;
      tally(s,'degrausSocorro');
    }
  }
  // Cada adulto aceita conforme a confiança juntada e a mágoa que guarda de gente do outro lado.
  function aceita(s,g,outro,p,exige=.55){
    const ms=membros(s,g),eles=membros(s,outro);
    const sim=ms.filter(a=>p.conf/10+.5*s.rng()-.3*(eles.some(b=>(a.grudge.get(b.id)||0)>.5)?1:0)>exige).length;
    return sim*2>ms.length;
  }
  const ambos=(s,A,B,p,exige)=>aceita(s,A,B,p,exige)&&aceita(s,B,A,p,exige);
  // Delegado: quem, no próprio grupo, os dois lados mais respeitam.
  function delegado(s,g,outro){
    const todos=[...membros(s,g),...membros(s,outro)];
    let best=null,v=-1e9;
    for(const a of membros(s,g)){const n=todos.reduce((t,b)=>t+(b!==a?b.ties.get(a.id)||0:0),0);if(n>v){v=n;best=a}}
    return best?.id??null;
  }
  // Danos entre os dois grupos no último minuto.
  const danos=(s,p)=>(s.danos||[]).filter(d=>d.f>s.frame-FPM&&d.autor>=0&&((d.grupo===p.a&&s.all[d.autor]?.group===p.b)||(d.grupo===p.b&&s.all[d.autor]?.group===p.a)));
  // O conselho cobra do agressor uma reparação em comida; só se entrega se os dois ainda se alcançam.
  function reparar(s,p,ds){
    for(const d of ds){
      const a=s.all[d.autor],v=s.all[d.vitima];
      if(!a||!v||a.dead||v.dead||hypot(a.x-v.x,a.y-v.y)>600)continue;
      const got=entrega(s,a,v,max(1,min(2,d.valor||1)));
      if(got>0){tally(s,'degrausReparos');conta(s,'O conselho de '+nomes(s,p)+' fez reparar um dano.')}
    }
  }
  function tratado(s,p,A,B,hostil){
    const t=p.tratado;
    if(t){
      if(hostil){p.tratado=null;tally(s,'tratadosRompidos');conta(s,'Tratado rompido entre '+nomes(s,p)+'.')}
      else if(s.frame>=t.ate){p.tratado=null;p.cumpridos++;p.conf+=2;tally(s,'tratadosCumpridos');conta(s,'Tratado cumprido entre '+nomes(s,p)+'.')}
      return;
    }
    if(hostil||p.inicioTregua==null||s.frame-p.inicioTregua<4*FPM||p.conf<4||!ambos(s,A,B,p,.55))return;
    const media=g=>{const ms=membros(s,g);return ms.reduce((v,a)=>v+comida(s,a),0)/max(1,ms.length)};
    const assunto=s.frame-p.dano<20*FPM?'saque':min(media(A),media(B))<3?'socorro':'trocas';
    p.tratado={assunto,desde:s.frame,ate:s.frame+TRATADO*FPM};
    tally(s,'tratados');tally(s,'tratado_'+assunto);conta(s,'Tratado entre '+nomes(s,p)+': '+ASSUNTO[assunto]+'.');
  }
  function conselho(s,p,A,B){
    if(p.conselho){
      if(p.conf<3&&!p.fed){p.conselho=null;tally(s,'conselhosDesfeitos');conta(s,'O conselho de delegados de '+nomes(s,p)+' se desfez.');return}
      // Delegado morto ou que saiu do grupo é substituído; os demais são revistos a cada 8 min.
      const vale=(id,g)=>{const a=s.all[id];return a&&!a.dead&&a.group===g.id};
      if(!vale(p.conselho.da,A)||!vale(p.conselho.db,B)||s.frame-p.conselho.visto>8*FPM)Object.assign(p.conselho,{da:delegado(s,A,B),db:delegado(s,B,A),visto:s.frame});
      return;
    }
    const emVigor=p.tratado&&s.frame-p.tratado.desde>=8*FPM;
    if(!(p.cumpridos>0||emVigor)||p.conf<5||!ambos(s,A,B,p,.55))return;
    p.conselho={desde:s.frame,visto:s.frame,da:delegado(s,A,B),db:delegado(s,B,A)};
    tally(s,'conselhosDeGrupos');conta(s,'Conselho de delegados entre '+nomes(s,p)+': '+s.all[p.conselho.da]?.name+' e '+s.all[p.conselho.db]?.name+'.');
  }
  // Quanto vale, para esta pessoa, continuar federada: saldo do socorro, dano sofrido e o que pensa do outro lado.
  function vale(s,a,outro,p){
    const eles=membros(s,outro),meus=membros(s,grupo(s,a.group)||outro).length;
    let n=0,v=0;for(const b of eles){v+=min(1,a.ties.get(b.id)||0);n++}
    const saldo=((p.dado?.[outro.id]||0)-(p.dado?.[a.group]||0))/max(1,meus);
    const ferido=s.frame-p.dano<REVISAO?.4:0;
    return (saldo<0?saldo*(1-.6*(a.solidarity??.5)):saldo)-ferido+.5*((n?v/n:0)-.1)+.06*(p.conf-4);
  }
  function federacao(s,p,A,B){
    if(p.fed){
      if(s.frame-p.fed.visto>=REVISAO){
        p.fed.visto=s.frame;
        for(const [G,H] of [[A,B],[B,A]]){
          const ms=membros(s,G),nao=ms.filter(a=>vale(s,a,H,p)<0).length;tally(s,'degrausVotos');
          if(nao*2>ms.length){
            p.fed=null;p.conselho=null;p.tratado=null;p.saiu=s.frame;p.conf*=.5;p.dado={};
            tally(s,'federacoesSaidas');conta(s,Social.groupName(s,G.id)+' deixou a federação com '+Social.groupName(s,H.id)+' ('+nao+' de '+ms.length+' votaram pela saída).');
            return;
          }
        }
        p.dado={};
      }
      if(!p.fed.paz||s.frame>=p.fed.paz){if(Social.imposePact(s,A,B,[Social.C('peace',0)],[Social.C('peace',0)],'alliance',20))p.fed.paz=s.frame+20*FPM}
      return;
    }
    if(!p.conselho||s.frame-p.conselho.desde<8*FPM||p.conf<6||s.frame-p.saiu<QUARENTENA||!ambos(s,A,B,p,.65))return;
    p.fed={desde:s.frame,visto:s.frame,paz:0};p.dado={};
    tally(s,'federacoesDeGrupos');conta(s,'Federação entre '+nomes(s,p)+', com saída livre.');
  }
  function minute(s){
    if(!on(s))return;
    pares(s);
    for(const p of map(s).values()){
      p.conf*=.98;
      const ds=danos(s,p),hostil=ds.length>0;
      if(hostil){p.dano=s.frame;p.conf*=p.conselho?.8:.5;tally(s,'degrausQuebra')}
      const A=grupo(s,p.a),B=grupo(s,p.b);if(!A||!B)continue;
      if(hostil){p.inicioTregua=null;if(p.conselho)reparar(s,p,ds)}else presente(s,p,A,B);
      if(!p.lugar&&p.conf>=3&&p.retribuido>0){
        p.lugar=true;tally(s,'lugaresNeutros');conta(s,'Lugar neutro de trocas entre '+nomes(s,p)+'.');
      }else if(p.lugar&&p.conf<1.5)p.lugar=false;
      if(p.lugar&&p.conf>=4.5&&s.frame-p.tregua>TREGUA*FPM&&ambos(s,A,B,p)){
        if(Social.imposePact(s,A,B,[Social.C('peace',0)],[Social.C('peace',0)],'truce',TREGUA)){p.tregua=s.frame;p.inicioTregua??=s.frame;tally(s,'treguasPorConfianca')}
      }
      if(!altos(s))continue;
      tratado(s,p,A,B,hostil);
      conselho(s,p,A,B);
      federacao(s,p,A,B);
      if(!hostil&&(p.fed||p.tratado?.assunto==='socorro'))socorro(s,p,A,B);
    }
  }
  // Freio ao saque: 1 num lugar neutro do próprio grupo; mais 1 se a vítima é de um grupo com quem se combinou não saquear.
  function neutral(s,a,victim){
    if(!on(s)||!s.degraus)return 0;
    const ps=doGrupo(s,a.group);
    const lugar=ps.some(p=>p.lugar&&hypot(a.x-p.x,a.y-p.y)<170)?1:0;
    const g=victim?.group;
    const trato=g!=null&&g>=0&&g!==a.group&&ps.some(p=>(p.a===g||p.b===g)&&(p.fed||p.tratado?.assunto==='saque'))?1:0;
    return lugar+trato;
  }
  return {options,minute,neutral};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Degraus',ordem:272,mod:Degraus});
