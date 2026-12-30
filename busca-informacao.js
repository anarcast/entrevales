/* RF-13: procurar informação quando a dúvida tem custo vivido, com fontes pessoais. */
var InfoBusca=(()=>{
  const FPM=120, KINDS=new Set(['inspectInfo','askInfo','requestInfo','replyInfo']);
  const on=s=>s.cfg.buscaInfo!==0&&Relatos.on(s);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const topic=k=>k.split(':')[0];
  const count=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const source=(a,r)=>r?.source||(r?.record?'tabuleta:'+r.record.id:r?.author===a.id&&r.hops===0?'vista':'pessoa:'+r?.via);
  function trust(s,a,k,key){
    if(key==='vista')return 1;
    const m=a.infoFontes?.get(topic(k)+'|'+key);
    if(!m)return .5;
    const decay=Math.pow(.5,(s.frame-m.frame)/(30*FPM));
    return (1+m.good*decay)/(2+(m.good+m.bad)*decay);
  }
  function judge(s,a,k,key,score,weight=1){
    if(!on(s)||key==='vista'||!key||!(weight>0))return;
    const map=a.infoFontes??=new Map(),id=topic(k)+'|'+key,m=map.get(id)||{good:0,bad:0,frame:s.frame};
    const decay=Math.pow(.5,(s.frame-m.frame)/(30*FPM));
    m.good=m.good*decay+clamp(score)*weight;m.bad=m.bad*decay+(1-clamp(score))*weight;m.frame=s.frame;
    map.delete(id);map.set(id,m);if(map.size>80)map.delete(map.keys().next().value);
    count(s,score>=.65?'infoFonteAcerto':'infoFonteErro',weight);
  }
  function verify(s,a,k,values,scope=null){
    if(!on(s))return;
    if(typeof RegistrosFundo!=='undefined')RegistrosFundo.verify(s,a,k,values,scope);
    const old=Relatos.report(a,k);if(!old)return;
    const key=source(a,old),age=Relatos.age(s,old);
    if(key==='vista'||age>10)return;
    if(topic(k)==='censo'&&(!old.scope||!scope||dist(old.scope,scope)>45||old.scope.r!==scope.r))return;
    const keys=new Set([...Object.keys(values),...Object.keys(old.values)]);let error=0,total=0;
    for(const q of keys){const x=Number(values[q]||0),y=Number(old.values[q]||0);if(!Number.isFinite(x)||!Number.isFinite(y))continue;error+=Math.abs(x-y);total+=Math.max(Math.abs(x),Math.abs(y))}
    judge(s,a,k,key,1-error/Math.max(1,total),1/(1+age));
    if(old.frame===s.frame&&error>.5&&old.concealed){Social.observe(s,a,old.via,false,1);count(s,'infoMentiraConferida')}
  }
  function loss(s,a,k){
    const m=a.infoLoss?.get(k),w=a.infoTrouble?.get(k);
    const decay=x=>x?x.cost*Math.pow(.5,(s.frame-x.frame)/(20*FPM)):0;
    return Math.max(decay(m),decay(w));
  }
  function lost(s,a,k,cost){
    if(!on(s)||!(cost>0))return;
    const M=a.infoLoss??=new Map(),old=M.get(k);
    const prior=old?old.cost*Math.pow(.5,(s.frame-old.frame)/(20*FPM)):0;
    M.delete(k);M.set(k,{cost:prior+cost,frame:s.frame});if(M.size>60)M.delete(M.keys().next().value);
  }
  function doubt(s,a,k){
    const r=Relatos.report(a,k);if(!r)return 1;
    const age=Relatos.age(s,r),confidence=source(a,r)==='vista'?1:trust(s,a,k,source(a,r));
    return clamp(age/(age+4)+.35*(1-confidence)+.035*(r.hops||0));
  }
  function subject(s,t){
    const o=t.site;if(!o)return null;
    if(o.kind==='fund'&&o.built)return 'fundo:'+o.id;
    if(o.kind==='well')return 'agua:'+o.uid;
    if(['harvest','plant','tend','fenceland'].includes(t.kind)&&Number.isFinite(o.x)&&Number.isFinite(o.y))return 'roca:'+s.world.cellOf(o.x,o.y);
    if(t.kind==='market'&&o.c!=null)return 'mercado:'+o.c;
    return null;
  }
  function known(s,a,k,o){
    return !!Relatos.report(a,k)||dist(a,o)<=120||!!a.know?.has(o.id??o.cell)||
      o.kind==='fund'&&(a.fund===o.id||a.ledger?.[o.id]!=null||s.cons?.F?.[o.id]?.mem?.has(a.id));
  }
  function begin(s,a){return on(s)&&a.adult&&a.energy>=25?{choices:new Map(),best:.035,second:.035,bestKey:'rest',secondKey:null}:null}
  function option(s,a,info,t,value){
    if(!info||!Number.isFinite(value)||KINDS.has(t.kind))return;
    const k=subject(s,t);
    const id=t.kind+':'+(t.site?.uid??t.site?.id??(t.site?.x+','+t.site?.y))+':'+(t.r||t.design||'');
    if(id===info.bestKey)info.best=Math.max(info.best,value);
    else if(value>info.best){info.second=info.best;info.secondKey=info.bestKey;info.best=value;info.bestKey=id}
    else if(value>info.second){info.second=value;info.secondKey=id}
    if(!k||!known(s,a,k,t.site))return;
    const old=info.choices.get(k);
    if(!old||value>old.value)info.choices.set(k,{k,site:t.site,value});
  }
  function observe(s,a,k,o){
    if(!on(s)||!o||dist(a,o)>65||a.dentro)return null;
    const [type,id]=k.split(':');let values={},scope=null;
    if(type==='fundo'){if(!o.built)return null;Relatos.observe(s,a,o,true);return Relatos.report(a,k)}
    if(type==='agua'){if(o.dead)return null;values={agua:Math.max(0,o.q||0),limpo:o.lined?1:0}}
    else if(type==='roca'){const c=s.world.cells[+id];if(!c)return null;values={cultivo:c.crop?1:0,maduro:c.crop?.growth>=1?1:0,crescimento:c.crop?.growth||0}}
    else if(type==='mercado')values={people:s.agents.filter(b=>!b.dead&&!b.dentro&&dist(b,o)<=100).length};
    else if(type==='censo'){
      scope={x:o.x,y:o.y,r:140};
      const people=s.agents.filter(b=>!b.dead&&!b.dentro&&b.group===+id&&dist(b,o)<=scope.r);
      values={people:people.length,adults:people.filter(b=>b.adult).length,children:people.filter(b=>!b.adult).length,
        households:new Set(people.map(b=>b.cave?.uid).filter(x=>x!=null)).size,
        hungry:people.filter(b=>b.energy<35).length,sick:people.filter(b=>Health.doente(b)).length,
        unable:people.filter(b=>!b.adult||b.hp<40).length};
    }else return null;
    verify(s,a,k,values,scope);return Relatos.remember(s,a,k,values,{source:'vista',scope});
  }
  function sources(s,a,k,o){
    const old=Relatos.report(a,k);
    return s.agents.filter(b=>b!==a&&!b.dead&&b.adult&&dist(a,b)<=400&&
      (dist(a,b)<=120||a.ties?.has(b.id)||a.contactHistory?.has(b.id))&&
      (old?.via===b.id||b.cave&&dist(b.cave,o)<=180||topic(k)==='censo'&&b.group===a.group))
      .sort((x,y)=>trust(s,a,k,'pessoa:'+y.id)-trust(s,a,k,'pessoa:'+x.id)||dist(a,x)-dist(a,y)).slice(0,3);
  }
  function answer(s,b,a,k,site){
    const type=topic(k),id=Number(k.split(':')[1]);
    if(type==='necessidade'&&b.id===id){
      const need=Math.max(0,Social.needOf(s,b)*2-s.econ.foodOf(b.stock));
      return {subject:k,values:{comida:need},frame:s.frame,author:b.id,hops:0,source:'pessoa:'+b.id};
    }
    if(type==='producao'&&b.id===id)return {subject:k,values:{...b.minuteProd},frame:s.frame,author:b.id,hops:0,source:'pessoa:'+b.id};
    if(site&&dist(b,site)<=65&&!b.dentro)observe(s,b,k,site);
    return Relatos.report(b,k);
  }
  function convey(s,b,a,k,site){
    if(!on(s)||b.dead||a.dead||b.task?.kind==='sleep'||dist(a,b)>65||Lang.intel(a,b)<.35)return false;
    const r=answer(s,b,a,k,site),key='pessoa:'+b.id;
    if(!r||Relatos.age(s,r)>60){judge(s,a,k,key,.2,.35);return false}
    const values={...r.values},type=topic(k);
    const rival=(b.grudge?.get(a.id)||0)>1||b.energy<45&&(b.solidarity??.5)<.3;
    let concealed=false;
    if(rival&&r.author===b.id&&r.frame===s.frame){
      if(type==='fundo'||type==='producao')for(const q of s.econ.FOOD)if(values[q]>.5){values[q]*=.5;concealed=true}
      if(type==='necessidade'&&values.comida>0){values.comida*=1.5;concealed=true}
    }
    const old=Relatos.report(a,k);
    if(concealed&&old&&source(a,old)==='vista'&&old.frame===r.frame){judge(s,a,k,key,0);Social.observe(s,a,b.id,false,1);count(s,'infoMentiraConferida');return false}
    const stored=Relatos.remember(s,a,k,values,{author:r.author,frame:r.frame,hops:Math.min(5,(r.hops||0)+1),via:b.id,source:key,scope:r.scope,concealed});
    if(stored&&stored!==old){count(s,'infoPerguntasRespondidas');if(concealed)count(s,'infoMentiras');return true}
    return false;
  }
  function request(s,requester,b,k,site){
    if(!on(s)||!b||b.dead||b.task?.kind==='sleep'||dist(requester,b)>65||Lang.intel(b,requester)<.35||!site)return false;
    if((b.solidarity??.5)+Social.rel(b,requester.id)<.85)return false;
    const M=b.infoRequests??=new Map();if(M.size>=8&&!M.has(k))return false;
    M.set(k,{k,site,requester:requester.id,expires:s.frame+12*FPM,ready:false});
    (requester.infoPending??=new Map()).set(k,s.frame+12*FPM);count(s,'infoPedidos');return true;
  }
  function writeOptions(s,a,ctx,k,v){
    const [type,id]=k.split(':');
    for(const r of s.knowledge?.records||[]){
      const relevant=type==='fundo'&&(r.kind==='ledger'&&r.fund===+id||r.kind==='tally'&&r.stockReports?.some(x=>x.subject===k))||
        type==='censo'&&r.kind==='census'&&r.group===+id;
      if(!relevant||r.kind==='ledger'&&(!a.writing_system||Lang.level(s,a)<4)||!Knowledge.valid(s,r))continue;
      const pos=Knowledge.position(s,r);if(!pos||dist(a,pos)>350)continue;
      const date=r.stockFrame??r.born,old=Relatos.report(a,k);if(old&&old.frame>=date)continue;
      ctx.consider({kind:'readInfoRecord',site:pos,record:r,t:.25},v*trust(s,a,k,'tabuleta:'+r.id)-ctx.work(.25)-ctx.travel(pos));
    }
  }
  function evaluate(s,a,ctx,info){
    if(!info||!on(s)||!a.adult||a.energy<25)return;
    for(const [k,until] of a.infoPending||[])if(until<=s.frame)a.infoPending.delete(k);
    for(const f of s.world.funds){
      const k='fundo:'+f.id;
      if(f.built&&known(s,a,k,f)&&!info.choices.has(k)&&((a.energy<75)||loss(s,a,k)>.05))info.choices.set(k,{k,site:f,value:Math.max(.1,ctx.V.f||.2)});
    }
    if(a.group>=0&&(s.groups.some(g=>g.id===a.group&&g.leader===a.id)||loss(s,a,'censo:'+a.group)>.1)){
      const k='censo:'+a.group;info.choices.set(k,{k,site:a.cave,value:Math.max(.15,a.vAvg||.5)});
    }
    const gap=info.best-info.second,ambiguous=gap<=Math.max(.15,info.best*.2);
    const candidates=[...info.choices.values()].filter(x=>x.site&&!x.site.dead&&dist(a,x.site)<=650)
      .map(x=>({...x,d:doubt(s,a,x.k),prior:loss(s,a,x.k)}))
      .filter(x=>x.d>.20&&(ambiguous||x.prior>.05||!Relatos.report(a,x.k)&&topic(x.k)==='fundo'&&a.energy<65))
      .sort((x,y)=>y.d*Math.max(y.value,y.prior)-x.d*Math.max(x.value,x.prior)).slice(0,3);
    for(const c of candidates){
      if((a.infoPending?.get(c.k)||0)>s.frame)continue;
      const v=c.d*Math.max(c.prior,Math.max(0,c.value)*(ambiguous?.9:.45)),risk=(a.danger||0)*dist(a,c.site)/650;
      if(!(v>0))continue;
      ctx.consider({kind:'inspectInfo',site:c.site,subject:c.k,t:.18},v-ctx.work(.18)-ctx.travel(c.site)-risk);
      for(const b of sources(s,a,c.k,c.site)){
        const cost=ctx.work(.15)+ctx.travel(b),confidence=trust(s,a,c.k,'pessoa:'+b.id);
        ctx.consider({kind:'askInfo',site:b,subject:c.k,place:c.site,t:.15},v*confidence-cost);
        if(dist(a,c.site)>180&&b.group===a.group&&a.group>=0&&dist(b,c.site)<dist(a,c.site))
          ctx.consider({kind:'requestInfo',site:b,subject:c.k,place:c.site,t:.15},v*confidence*(b.solidarity??.5)-cost);
      }
      if(typeof Knowledge!=='undefined')writeOptions(s,a,ctx,c.k,v);
    }
    for(const [k,r] of a.infoRequests||[]){
      const b=s.all[r.requester];if(!b||b.dead||s.frame>r.expires){a.infoRequests.delete(k);continue}
      const v=(a.vAvg??1)*(.35+.6*(a.solidarity??.5))*Social.rel(a,b.id);
      if(r.ready)ctx.consider({kind:'replyInfo',site:b,subject:k,place:r.site,t:.15},v-ctx.work(.15)-ctx.travel(b));
      else ctx.consider({kind:'inspectInfo',site:r.site,subject:k,t:.18},v-ctx.work(.18)-ctx.travel(r.site)-(a.danger||0)*.3);
    }
  }
  function finish(s,a,t){
    if(!on(s)||!t.site||dist(a,t.site)>65)return 0;
    const k=t.subject;
    let ok=false;
    if(t.kind==='inspectInfo'){
      ok=!!observe(s,a,k,t.site);
      const r=a.infoRequests?.get(k);if(ok&&r)r.ready=true;
    }else if(t.kind==='askInfo')ok=convey(s,t.site,a,k,t.place);
    else if(t.kind==='requestInfo')ok=request(s,a,t.site,k,t.place);
    else if(t.kind==='replyInfo'){
      ok=convey(s,a,t.site,k,t.place);
      if(ok){a.infoRequests.delete(k);t.site.infoPending?.delete(k);count(s,'infoPedidosEntregues')}
    }
    count(s,'infoBuscas');count(s,'infoTempo',(t.t||.15)+(t.travelled||0)/2.1/36);
    if(!ok)count(s,'infoBuscasVazias');
    a.detail=ok?'Obteve informação sobre '+topic(k)+'.':'Buscou informação sem conseguir resposta.';
    return ok?1:0;
  }
  function marketPrice(s,a,b,k,p){
    if(!on(s))return;
    const m=(s.pol?.markets||[]).find(x=>dist(a,x)<=90&&dist(b,x)<=90);if(!m)return;
    const subject='precomercado:'+m.c+':'+k;
    for(const x of [a,b])Relatos.remember(s,x,subject,{[k]:p},{source:'mercado:'+m.c,scope:{x:m.x,y:m.y,r:90}});
  }
  function after(s,a,t,got){
    if(!on(s)||!['fund','claimRation','redistribute','harvest','plant','market','collect','buscagua'].includes(t.kind))return;
    const k=subject(s,t);if(!k)return;
    const missing=t.n!=null?Math.max(0,t.n-got):got>1e-8?0:1;
    if(missing>.035)lost(s,a,k,(t.t||.2)*Math.max(.5,a.vAvg??1)+.0031*(t.travelled||0)+missing*(a.lastV?.[t.r]??.3));
  }
  const label=(s,a,t)=>[{inspectInfo:'Indo conferir informação',askInfo:'Perguntando a alguém',requestInfo:'Pedindo que alguém vá ver',replyInfo:'Levando resposta'}[t.kind],'build'];
  return {on,source,trust,judge,verify,loss,lost,doubt,begin,option,evaluate,observe,convey,request,marketPrice,after,finish,label,KINDS};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'InfoBusca',ordem:224,mod:InfoBusca});
