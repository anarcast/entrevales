/* OR-4: fontes de prova para fatos do direito de retirar, observadas e datadas.
   A máquina OR-2 consulta resolve; o módulo não concede direito nem move bens. */
var ProvaFundo=(()=>{
  const FPM=120,MAX_MEMORY=80;
  const on=s=>s.cfg.provaFundo===1&&Relatos.on(s);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const present=(a,f)=>a&&f&&!a.dead&&!a.dentro&&dist(a,f)<=65;
  const memoryKey=(f,a,k)=>f.id+':'+a.id+':'+k;
  function memory(s,a,f,b,k){
    const m=a?.fundProofMemory?.get(memoryKey(f,b,k));
    if(!m)return null;
    const minutes=Math.max(0,(s.frame-m.frame)/FPM);
    const keep=Math.pow(.8,minutes);
    return {...m,put:m.put*keep,take:m.take.filter(x=>s.frame-x.frame<FPM),events:(m.events||[]).filter(x=>s.frame-x.frame<20*FPM)};
  }
  function transaction(s,b,f,k,q,kind){
    if(!on(s)||!present(b,f)||!(q>0))return;
    for(const a of s.agents){
      if(!present(a,f)||a!==b&&dist(a,b)>65)continue;
      const records=a.fundProofMemory??=new Map(),id=memoryKey(f,b,k);
      const m=memory(s,a,f,b,k)||{put:0,take:[],events:[],frame:s.frame};
      if(kind==='put')m.put+=q;
      else m.take.push({qty:q,frame:s.frame});
      m.events.push({kind,qty:q,frame:s.frame});
      m.frame=s.frame;
      records.delete(id);records.set(id,m);
      if(records.size>MAX_MEMORY)records.delete(records.keys().next().value);
      Relatos.remember(s,a,'provaContribuicao:'+id,{put:m.put,take:m.take.reduce((n,x)=>n+x.qty,0)});
    }
  }
  const evidence=(source,frame,value,extra={})=>({known:true,source,frame,value,...extra});
  const unknown=()=>({known:false,source:null,frame:null,value:null});
  function written(s,observer,applicant,f,k){
    if(Lang.level(s,observer)<2)return null;
    const records=(s.knowledge?.records||[]).filter(r=>Knowledge.valid(s,r));
    const found=[];
    for(const r of records){
      const site=Knowledge.position(s,r);
      if(!site||!present(observer,site))continue;
      if(r.kind==='ledger'&&r.fund===f.id&&observer.writing_system&&Lang.level(s,observer)>=4){
        const entry=r.entries?.find(e=>e.id===applicant.id);
        if(!entry)continue;
        if(Object.hasOwn(entry.deposits||{},k)||Object.hasOwn(entry.withdrawals||{},k))found.push(evidence('registro',r.born,{put:entry.deposits?.[k]||0,take:entry.withdrawals?.[k]||0},{record:r.id}));
      }else if(r.kind==='tally'&&r.holder===applicant.id){
        const entry=r.entries?.find(e=>e.fund===f.id);
        if(entry&&Object.hasOwn(entry.deposits||{},k))found.push(evidence('objeto',r.born,{put:entry.deposits[k],take:null},{record:r.id}));
      }
    }
    return found.sort((a,b)=>b.frame-a.frame)[0]||null;
  }
  function rememberedReport(s,a,b,f,k){
    const put=Relatos.report(a,'depositos:'+f.id+':'+b.id),take=Relatos.report(a,'retiradas:'+f.id+':'+b.id);
    if(!put&&!take)return null;
    const r=put||take;
    return evidence(r.record?'registro':'testemunha',r.frame,{put:put?.values[k]??null,take:take?.values[k]??null},{record:r.record?.id,author:r.author});
  }
  function contribution(s,a,b,f,k){
    const m=memory(s,a,f,b,k);
    const documents=[written(s,a,b,f,k),rememberedReport(s,a,b,f,k)].filter(Boolean).sort((x,y)=>y.frame-x.frame);
    const prior=documents[0];
    const testimony=Relatos.report(a,'provaContribuicao:'+memoryKey(f,b,k));
    if(prior){
      const age=Math.max(0,(s.frame-prior.frame)/FPM),value={...prior.value};
      if(value.put!=null)value.put*=Math.pow(.8,age);
      if(value.take!=null&&age>=1)value.take=0;
      for(const event of m?.events||[]){
        if(event.frame<=prior.frame)continue;
        if(event.kind==='put'&&value.put!=null)value.put+=event.qty*Math.pow(.8,(s.frame-event.frame)/FPM);
        if(event.kind==='take'&&value.take!=null&&s.frame-event.frame<FPM)value.take+=event.qty;
      }
      return {...prior,value};
    }
    if(m&&(!testimony||m.frame>=testimony.frame))return evidence(a===b?'memoria':'vista',m.frame,{put:m.put,take:m.take.reduce((n,x)=>n+x.qty,0)});
    if(testimony){const age=Math.max(0,(s.frame-testimony.frame)/FPM);return evidence('testemunha',testimony.frame,{put:testimony.values.put*Math.pow(.8,age),take:age<1?testimony.values.take:0},{author:testimony.author})}
    return unknown();
  }
  function membership(s,a,b,f){
    if(a===b)return evidence('memoria',s.frame,b.group===f.group&&f.group>=0||b.fund===f.id);
    if(!present(a,f)||!present(b,f)||dist(a,b)>65)return unknown();
    const recognized=a.contactHistory?.has(b.id)||a.group>=0&&a.group===b.group;
    return recognized?evidence('vista',s.frame,b.group===f.group&&f.group>=0||b.fund===f.id):unknown();
  }
  function need(s,a,b,f){
    if(a!==b&&(!present(a,f)||!present(b,f)||dist(a,b)>65))return unknown();
    return evidence(a===b?'memoria':'vista',s.frame,{energy:b.energy,sick:Health.doente(b),unable:!b.adult||b.hp<40});
  }
  function token(s,a,b,f){
    const found=(s.knowledge?.records||[]).filter(r=>r.kind==='councilToken'&&r.fund===f.id&&r.account===b.id&&ConselhosEscrita.valid(s,r)&&present(a,Knowledge.position(s,r)));
    if(!found.length)return unknown();
    return evidence(found.some(r=>r.site)?'registro':'objeto',s.frame,found.reduce((n,r)=>n+(r.balance||0),0),{records:found.map(r=>r.id)});
  }
  function resolve(s,observer,applicant,f,reason,good){
    if(!on(s)||!observer||observer.dead||!applicant||!f?.built)return unknown();
    switch(reason){
      case 'pertencer':return membership(s,observer,applicant,f);
      case 'precisar':return need(s,observer,applicant,f);
      case 'contribuir':return contribution(s,observer,applicant,f,good);
      case 'pagar':return token(s,observer,applicant,f);
      default:return unknown();
    }
  }
  return {on,transaction,resolve,unknown};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ProvaFundo',ordem:227,mod:ProvaFundo});