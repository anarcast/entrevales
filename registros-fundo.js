/* RF-20: cada decisor conserva fontes independentes, e a casa guarda suportes físicos. */
var RegistrosFundo=(()=>{
  const FPM=120,KINDS=new Set(['writeFundShelf','readFundShelf']);
  const on=s=>s.cfg.registrosFundo!==0&&EscritaRelatos.on(s)&&InfoBusca.on(s);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const topics={contas:['fundo','depositos','retiradas'],gente:['censo','consulta'],equivalencias:['preco','precomercado'],mapa:['mapa','roca','agua'],obras:['obras'],guerra:['avistamento'],mural:['mural']};
  const category=k=>Object.keys(topics).find(x=>topics[x].includes(k.split(':')[0]));
  const source=(a,r)=>InfoBusca.source(a,r);
  const family=k=>k==='vista'?'vistoria':k.startsWith('pessoa:')?'conversa':k.split(':')[0];
  const clone=r=>({...r,values:{...r.values},scope:r.scope?{...r.scope}:undefined});
  function remember(s,a,r){
    if(!on(s)||!category(r.subject))return;
    const history=a.fundSources??=new Map(),key=source(a,r);
    const entries=history.get(r.subject)||new Map(),old=entries.get(key);
    if(old&&old.frame>=r.frame)return;
    entries.delete(key);entries.set(key,clone(r));
    if(entries.size>8)entries.delete(entries.keys().next().value);
    history.delete(r.subject);history.set(r.subject,entries);
    if(history.size>80)history.delete(history.keys().next().value);
  }
  function sources(s,a,k){
    const rows=new Map(a?.fundSources?.get(k)||[]);
    const last=Relatos.report(a,k);
    if(last){const key=source(a,last);if(!rows.has(key)||rows.get(key).frame<last.frame)rows.set(key,last)}
    return [...rows].map(([key,r])=>({key,r,weight:InfoBusca.trust(s,a,k,key)*Math.pow(.5,Relatos.age(s,r)/(key==='vista'?4:7))/(1+.15*r.hops)})).filter(x=>x.weight>.012);
  }
  function mixed(s,a,k){
    if(!on(s))return null;
    let rows=sources(s,a,k);if(!rows.length)return null;
    if(k.startsWith('censo:')){const scope=rows.reduce((best,x)=>x.weight>best.weight?x:best,rows[0]).r.scope;rows=rows.filter(x=>scope?x.r.scope&&dist(scope,x.r.scope)<=45&&scope.r===x.r.scope.r:!x.r.scope)}
    const direct=rows.find(x=>x.key==='vista'&&x.r.frame===s.frame);
    if(direct)return {values:{...direct.r.values},parts:{vistoria:1}};
    const total=rows.reduce((n,x)=>n+x.weight,0),values={},parts={};
    for(const x of rows){
      const w=x.weight/total,type=family(x.key);
      parts[type]=(parts[type]||0)+w;
      for(const [good,n] of Object.entries(x.r.values))if(Number.isFinite(n))values[good]=(values[good]||0)+n*w;
    }
    return {values,parts};
  }
  function verify(s,a,k,values,scope){
    if(!on(s))return;
    const last=Relatos.report(a,k),lastKey=last&&source(a,last);
    for(const {key,r} of sources(s,a,k)){
      if(key==='vista'||key===lastKey||Relatos.age(s,r)>10)continue;
      if(k.startsWith('censo:')&&(!r.scope||!scope||dist(r.scope,scope)>45||r.scope.r!==scope.r))continue;
      const goods=new Set([...Object.keys(values),...Object.keys(r.values)]);let sum=0,error=0;
      for(const good of goods){const x=values[good]||0,y=r.values[good]||0;sum+=Math.max(Math.abs(x),Math.abs(y));error+=Math.abs(x-y)}
      const verified=a.fundVerified??=new Map(),id=k+'|'+key;
      if(verified.get(id)===r.frame)continue;
      verified.delete(id);verified.set(id,r.frame);if(verified.size>160)verified.delete(verified.keys().next().value);
      InfoBusca.judge(s,a,k,key,1-error/Math.max(1,sum),1/(1+Relatos.age(s,r)));
    }
  }
  const records=s=>(s.knowledge?.records||[]).filter(r=>r.kind==='fundShelf'&&Knowledge.valid(s,r));
  const literate=(s,a)=>a.adult&&Lang.level(s,a)>=4&&a.writing_system;
  const relevant=(a,r)=>r.subject.startsWith('censo:')?r.subject==='censo:'+a.group:true;
  function payload(s,a,topic){
    return [...(a.relatos?.values()||[])].filter(r=>category(r.subject)===topic&&relevant(a,r)&&Relatos.age(s,r)<=20).slice(-12).map(clone);
  }
  function knows(a,k,origin,frame){return (a.fundSources?.get(k)?.get(origin)?.frame??-1)>=frame}
  function useful(s,a,r){
    return r.notes.some(n=>{
      return !knows(a,n.subject,'tabuleta:'+r.site.uid,n.frame)&&Relatos.age(s,n)<35;
    });
  }
  function options(s,a,ctx){
    if(!on(s)||!literate(s,a)||s.frame<(a.fundShelfAt||0))return;
    a.fundShelfAt=s.frame+FPM;
    const all=records(s);
    for(const h of s.arch?.houses||[]){
      if(h.dead||h.keeper!==a.id||!Knowledge.affordable(a,'clay'))continue;
      for(const topic of Object.keys(topics)){
        const notes=payload(s,a,topic);if(!notes.length)continue;
        const prior=all.find(r=>r.site===h&&r.topic===topic);
        const changed=notes.some(n=>!prior?.notes.some(p=>p.subject===n.subject&&p.frame>=n.frame));
        if(!changed||prior&&s.frame-prior.born<5*FPM)continue;
        const loss=notes.reduce((n,r)=>Math.max(n,InfoBusca.loss(s,a,r.subject)),0);
        const audience=s.agents.filter(b=>b!==a&&!b.dead&&b.group===a.group&&b.group>=0&&dist(b,h)<250).length;
        ctx.consider({kind:'writeFundShelf',site:h,topic,t:.4},loss+.10*Math.min(10,audience)-ctx.work(.4)-ctx.travel(h)-.1*(ctx.V.a??.3)-.05*(ctx.V.w??.3));
      }
    }
    for(const r of all){
      if(dist(a,r.site)>350||!useful(s,a,r))continue;
      const value=r.notes.reduce((n,q)=>Math.max(n,InfoBusca.loss(s,a,q.subject)+.25*InfoBusca.doubt(s,a,q.subject)),0);
      ctx.consider({kind:'readFundShelf',site:r.site,record:r.id,t:.22},value-ctx.work(.22)-ctx.travel(r.site));
    }
  }
  function finish(s,a,t){
    if(!on(s)||!literate(s,a)||a.dentro||dist(a,t.site)>65||t.site.dead)return 0;
    if(t.kind==='writeFundShelf'){
      if(t.site.keeper!==a.id||!Knowledge.affordable(a,'clay'))return 0;
      const notes=payload(s,a,t.topic);if(!notes.length)return 0;
      const prior=records(s).filter(r=>r.site===t.site&&r.topic===t.topic);
      const r=Knowledge.record(s,a,'fundShelf','clay',{site:t.site,topic:t.topic,notes});
      if(!r)return 0;
      for(const p of prior)p.destroyed=true;
      s.tot.fundoEstantesEscritas=(s.tot.fundoEstantesEscritas||0)+1;return 1;
    }
    const r=records(s).find(x=>x.id===t.record&&x.site===t.site);if(!r)return 0;
    for(const n of r.notes)Relatos.remember(s,a,n.subject,n.values,{author:n.author,frame:n.frame,hops:n.hops+1,via:r.holder,source:'tabuleta:'+r.site.uid,scope:n.scope});
    s.tot.fundoEstantesLidas=(s.tot.fundoEstantesLidas||0)+1;return 1;
  }
  function minute(s){
    if(!on(s))return;
    for(const h of s.arch?.houses||[]){
      const a=s.all[h.keeper];if(h.dead||!a||a.dead||a.dentro||dist(a,h)>65)continue;
      if(a.group>=0)InfoBusca.observe(s,a,'censo:'+a.group,h);
      for(const [id,m] of a.mapMemory||[])if(dist(a,m)<=65)Relatos.remember(s,a,'mapa:'+id,{x:m.x,y:m.y,fert:m.fert||0});
      // O encarregado registra serviços presenciados, e recebe ofertas e pedidos
      // declarados pessoalmente por quem visita a casa.
      for(const b of s.agents){
        if(b.dead||b.dentro||dist(b,h)>65||b.group!==a.group||Lang.intel(a,b)<.35)continue;
        const t=b.task;
        if(t?.kind==='build'&&t.site&&dist(t.site,h)<=100){
          Relatos.remember(s,a,'obras:'+t.site.uid,{trabalhadores:1,x:t.site.x,y:t.site.y});
        }
        if(!b.adult||b===a)continue;
        const values={};
        for(const k of s.econ.KEYS){
          const n=b.stock[k]||0;
          if(n>1.5)values['oferta_'+k]=Math.min(1,n-1.5);
          if(s.econ.FOOD.includes(k)&&b.energy<45&&n<.1)values['procura_'+k]=.5;
        }
        if(Object.keys(values).length)Relatos.remember(s,a,'mural:'+b.id,values,{author:b.id,via:b.id,hops:1,source:'pessoa:'+b.id});
      }
    }
  }
  function panel(s,h){
    if(!on(s))return '';
    const a=s.all[h.keeper],all=records(s).filter(r=>r.site===h);
    return '<p class="subtle">Estantes do fundo</p>'+Object.keys(topics).map(topic=>{
      const r=all.find(x=>x.topic===topic);
      const parts={};let n=0;
      if(a)for(const k of a.fundSources?.keys()||[])if(category(k)===topic){
        const m=mixed(s,a,k);if(!m)continue;n++;
        for(const [key,w] of Object.entries(m.parts))parts[key]=(parts[key]||0)+w;
      }
      const mix=Object.entries(parts).map(([k,w])=>Math.round(10*w/n)+' de 10 '+k).join(', ');
      const ads=topic==='mural'&&r?r.notes.map(q=>Object.entries(q.values).map(([k,n])=>k.replace('oferta_','oferece ').replace('procura_','procura ')+' '+n.toFixed(1)).join(', ')).filter(Boolean).map(t=>'<div class="subtle">'+t+'</div>').join(''):'';
      return '<div class="subtle">'+topic+': '+(r?r.notes.length+' relatos, '+Math.floor((s.frame-r.born)/FPM)+' min':'sem registro')+(mix?' · '+mix:'')+'</div>'+ads;
    }).join('');
  }
  function label(s,a,t){return [t.kind==='writeFundShelf'?'Atualizando estante do fundo':'Consultando estante do fundo','build']}
  return {on,remember,knows,mixed,verify,options,finish,minute,panel,label,KINDS};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'RegistrosFundo',ordem:225,mod:RegistrosFundo});