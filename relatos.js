/* RF-2 (#714): relatos individuais, adquiridos por presença e conversa.
   Estoque real só é consultado durante observação ou execução física. */
const Relatos = (() => {
  const FPM=120, MAX_REPORTS=80;
  const on=s=>s.cfg.relatoFundo!==0;
  const key=f=>'fundo:'+f.id;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const near=(a,f)=>!a.dead&&!a.dentro&&Math.hypot(a.x-f.x,a.y-f.y)<=65;
  function precision(q,hops){
    const step=(q>=10?1:q>=1?.25:.05)*(1+hops);
    return Math.max(0,Math.round(q/step)*step);
  }
  function remember(s,a,subject,values,{author=a.id,frame=s.frame,hops=0,via=author,source=null,scope=null,concealed=false}={}){
    if(!on(s)||a.dead)return null;
    const list=a.relatos??=new Map();
    const record={subject,values:{...values},author,frame,hops,via,received:s.frame};
    if(source)record.source=source;if(scope)record.scope={...scope};if(concealed)record.concealed=true;
    if(typeof RegistrosFundo!=='undefined')RegistrosFundo.remember(s,a,record);
    const old=list.get(subject);
    if(old&&(old.frame>frame||(old.frame===frame&&old.hops<=hops&&hops!==0)))return old;
    list.delete(subject);list.set(subject,record);
    if(list.size>MAX_REPORTS)list.delete(list.keys().next().value);
    return record;
  }
  function observe(s,a,f,force=false){
    if(!on(s)||!f.built||!near(a,f))return;
    const previous=report(a,key(f));
    if(!force&&previous?.hops===0&&previous.frame===s.frame)return;
    const values={};
    for(const [r,q] of Object.entries(f.stock))if(q>0)values[r]=precision(q,0);
    if(typeof InfoBusca!=='undefined')InfoBusca.verify(s,a,key(f),values);
    remember(s,a,key(f),values);
  }
  function report(a,subject){return a?.relatos?.get(subject)||null}
  function stock(s,a,f){
    if(!on(s))return f.stock;
    return (typeof RegistrosFundo!=='undefined'?RegistrosFundo.mixed(s,a,key(f))?.values:null)||report(a,key(f))?.values||{};
  }
  function qty(s,a,f,r){return stock(s,a,f)[r]||0}
  function food(s,a,f){return s.econ.FOOD.reduce((v,r)=>v+qty(s,a,f,r),0)}
  function age(s,record){return record?Math.max(0,(s.frame-record.frame)/FPM):Infinity}
  function every10(s){
    if(!on(s))return;
    for(const f of s.world.funds)if(f.built)for(const a of s.agents)if(near(a,f))observe(s,a,f);
    // Vigias em serviço e combatentes em marcha relatam gente avistada perto
    // de si, por célula. Não recebem a lista de exércitos do mundo.
    for(const a of s.agents){
      if(a.dead||a.dentro||a.group<0||!['guard','duty','march','muster'].includes(a.task?.kind))continue;
      const visible={};
      for(const b of s.agents){
        if(b.dead||b.dentro||b.group<0||b.group===a.group||Math.hypot(a.x-b.x,a.y-b.y)>70)continue;
        if(s.world.walk(a,b)(0).dist>82)continue;
        visible[b.group]=(visible[b.group]||0)+1;
      }
      remember(s,a,'avistamento:'+s.world.cellOf(a.x,a.y),visible);
    }
  }
  function tell(s,from,to,record){
    if(record.hops>=5||age(s,record)>60)return;
    const old=report(to,record.subject);
    const trust=Social.rel(to,from.id);
    if(trust<.25||typeof InfoBusca!=='undefined'&&InfoBusca.on(s)&&InfoBusca.trust(s,to,record.subject,'pessoa:'+from.id)<.15)return;
    const values={};
    for(const [r,q] of Object.entries(record.values))values[r]=precision(q,record.hops+1);
    // Quem disputa o mesmo sustento pode ocultar comida de um rival. A fonte deve
    // ter visto o estoque agora; divergência de relatos antigos não prova mentira.
    const conceals=record.subject.startsWith('fundo:')&&record.hops===0&&record.frame===s.frame&&
      (from.grudge?.get(to.id)||0)>1&&from.solidarity<.35&&from.energy<45;
    if(conceals)for(const r of s.econ.FOOD)if(values[r]>=.5)values[r]=0;
    if(conceals&&old?.hops===0&&old.frame===record.frame&&s.econ.FOOD.some(r=>(old.values[r]||0)>=.5&&!(values[r]>0))){
      Social.observe(s,to,from.id,false,1);Social.grudge(to,from.id,.5);tally(s,'relatoMentiraDescoberta');return;
    }
    if(old&&(old.frame>record.frame||(old.frame===record.frame&&old.hops<=record.hops+1))&&!(typeof RegistrosFundo!=='undefined'&&RegistrosFundo.on(s)&&!RegistrosFundo.knows(to,record.subject,'pessoa:'+from.id,record.frame)))return;
    remember(s,to,record.subject,values,{author:record.author,frame:record.frame,hops:record.hops+1,via:from.id,scope:typeof InfoBusca!=='undefined'&&InfoBusca.on(s)?record.scope:null,concealed:typeof InfoBusca!=='undefined'&&InfoBusca.on(s)&&conceals});
    tally(s,'relatoTransmitido');
  }
  function meet(s,a,b){
    if(!on(s)||a.dead||b.dead||Lang.intel(a,b)<.35)return;
    // Atualiza só o que cada interlocutor pode observar; o restante vem da memória.
    for(const f of s.world.funds)if(f.built){if(near(a,f))observe(s,a,f);if(near(b,f))observe(s,b,f)}
    const A=[...(a.relatos?.values()||[])],B=[...(b.relatos?.values()||[])];
    for(const r of A)tell(s,a,b,r);
    for(const r of B)tell(s,b,a,r);
  }
  function price(s,a,b,r,p){
    if(!on(s))return;
    const subject='preco:'+r;
    remember(s,a,subject,{[r]:precision(p,0)});
    remember(s,b,subject,{[r]:precision(p,0)});
    if(typeof InfoBusca!=='undefined')InfoBusca.marketPrice(s,a,b,r,p);
  }
  function finish(s,a,f,t,got){
    if(!on(s))return;
    tally(s,'relatoIdas');
    if(got<.035)tally(s,'relatoIdasVazias');
    if(t.relatoFrame!=null){tally(s,'relatoIdadeIdas',Math.max(0,(s.frame-t.relatoFrame)/FPM));tally(s,'relatoErroRetirada',Math.max(0,(t.n||0)-got))}
    observe(s,a,f,true);
  }
  // A fonte de uma notícia pode ser um batedor, um registro lido ou uma troca presenciada.
  // A API de relato preserva a data original (remember), sem consultar a verdade à distância.
  return {on,remember,report,stock,qty,food,age,observe,meet,price,finish,every10};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Relatos',ordem:100,mod:Relatos});
