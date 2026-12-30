/* RF-3 (#715): o suporte escrito vale pela experiência de falta de informação.
   Leituras usam o conteúdo gravado, com data e fonte originais, presencialmente. */
const EscritaRelatos = (() => {
  const FPM=120;
  const KINDS=new Set(['readInfoRecord','readInfoAloud']);
  const on=s=>s.cfg.escritaRelatos!==0&&s.cfg.epistemology!==0&&typeof Relatos!=='undefined'&&Relatos.on(s);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const subject=f=>'fundo:'+f.id, census=g=>'censo:'+g;
  const tally=(s,k,n=1)=>{const T=s.tot??={};T[k]=(T[k]||0)+n};
  const level=(s,a)=>Lang.level(s,a);
  const literacy=(s,a)=>!!a.writing_system&&level(s,a)>=4;
  const memory=(s,a,k)=>{const m=a.infoTrouble?.get(k);return m?m.cost*Math.exp(-(s.frame-m.frame)/(20*FPM)):0};
  function trouble(s,a,k,cost){
    if(!on(s)||!a||a.dead||!(cost>0))return;
    const M=a.infoTrouble??=new Map(),value=memory(s,a,k)+cost;
    M.delete(k);M.set(k,{cost:value,frame:s.frame});
    if(M.size>60)M.delete(M.keys().next().value);
  }
  function after(s,a,t,got){
    if(!on(s)||t.site?.kind!=='fund'||!['fund','claimRation','redistribute'].includes(t.kind))return;
    const missing=t.n!=null?Math.max(0,t.n-got):(got>1e-8?0:1);
    if(missing<=.035)return;
    const cost=(t.t||.2)*Math.max(.5,a.vAvg??1)+.0031*(t.travelled||0)+missing*(a.lastV?.[t.r]??.3);
    trouble(s,a,subject(t.site),cost);
    if(t.kind==='redistribute'||t.kind==='claimRation')trouble(s,a,census(a.group),cost);
    tally(s,'escritaErrosVividos');
  }
  function dispute(s,off,victim,obj){
    if(!on(s)||obj?.kind!=='fund')return;
    for(const a of [off,victim])if(a&&!a.dead&&dist(a,obj)<100){
      trouble(s,a,subject(obj),.25*Math.max(.5,a.vAvg??1));
      tally(s,'escritaDisputasVividas');
    }
  }
  const fresh=(a,k,frame,hops=0)=>{
    const m=Relatos.report(a,k);
    return !m||m.frame<frame||(m.frame===frame&&m.hops>hops);
  };
  function payload(s,a,kind,f){
    if(!on(s))return null;
    if(kind==='ledger'){
      const r=Relatos.report(a,subject(f));if(!r)return null;
      const entries=[];
      for(const b of s.agents){
        if(b.dead||!b.ledger?.[f.id]||b!==a&&(dist(a,b)>65||Lang.intel(a,b)<.35))continue;
        const l=b.ledger[f.id];
        if(!Object.keys(l.sum||{}).length&&!Object.keys(l.drawn||{}).length)continue;
        entries.push({id:b.id,deposits:{...l.sum},withdrawals:Object.fromEntries(Object.entries(l.drawn||{}).map(([k,v])=>[k,v.reduce((n,x)=>n+x.qty,0)]))});
      }
      return {stock:{...r.values},stockFrame:r.frame,stockAuthor:r.author,stockHops:r.hops,entries};
    }
    if(kind==='tally'){
      const reports=[...(a.relatos?.values()||[])].filter(r=>r.subject.startsWith('fundo:')&&Relatos.age(s,r)<=60).slice(-12);
      return {stockReports:reports.map(r=>({subject:r.subject,values:{...r.values},frame:r.frame,author:r.author,hops:r.hops}))};
    }
    return {};
  }
  function facts(r){
    const out=[];
    if(r.kind==='ledger'){
      if(r.stock)out.push({subject:'fundo:'+r.fund,values:r.stock,frame:r.stockFrame??r.born,author:r.stockAuthor??r.holder,hops:r.stockHops??0});
      for(const e of r.entries||[]){
        if(Object.keys(e.deposits||{}).length)out.push({subject:'depositos:'+r.fund+':'+e.id,values:e.deposits,frame:r.born,author:r.holder,hops:0});
        if(Object.keys(e.withdrawals||{}).length)out.push({subject:'retiradas:'+r.fund+':'+e.id,values:e.withdrawals,frame:r.born,author:r.holder,hops:0});
      }
    }else if(r.kind==='tally'){
      for(const f of r.stockReports||[])out.push(f);
      for(const e of r.entries||[])if(Object.keys(e.deposits||{}).length)out.push({subject:'depositos:'+e.fund+':'+r.holder,values:e.deposits,frame:r.born,author:r.holder,hops:0});
    }else if(r.kind==='census')out.push({subject:census(r.group),values:r.counts||{},frame:r.born,author:r.holder,hops:0});
    return out;
  }
  function use(s,a,r,via){
    let n=0;
    // As contas mais importantes para o leitor entram por último na memória
    // limitada: o próprio saldo, a contagem do grupo e o estoque do fundo.
    const priority=f=>f.subject.startsWith('fundo:')||f.subject.startsWith('censo:')?2:f.subject.endsWith(':'+a.id)?1:0;
    for(const f of facts(r).sort((x,y)=>priority(x)-priority(y))){
      if(!fresh(a,f.subject,f.frame,f.hops)&&!(typeof RegistrosFundo!=='undefined'&&RegistrosFundo.on(s)))continue;
      const p=Relatos.remember(s,a,f.subject,f.values,{author:f.author,frame:f.frame,hops:f.hops,via,source:typeof RegistrosFundo!=='undefined'&&RegistrosFundo.on(s)?(r.kind==='tally'?'talha:':'tabuleta:')+(r.site?.uid??r.holder):null});
      if(p&&p.frame===f.frame&&p.via===via){p.record={id:r.id,author:r.holder,born:r.born,support:r.support};n++}
    }
    if(n){tally(s,'escritaLeituras');tally(s,'escritaRelatosLidos',n)}
    return n;
  }
  function audience(s,a,pos,f){
    // Público provável: conhecidos do grupo que moram fora do alcance de
    // observação da fonte, mas podem chegar ao suporte.
    return s.agents.filter(b=>b!==a&&!b.dead&&b.adult&&b.group===a.group&&
      (a.contactHistory?.has(b.id)||dist(a,b)<120)&&dist(b.cave,pos)<350&&(!f||dist(b.cave,f)>65)).length;
  }
  function fundOf(s,k){const [type,id]=k.split(':');return ['fundo','depositos','retiradas'].includes(type)?s.world.funds[Number(id)]:null}
  function valueWrite(s,a,subjects,pos,ctx){
    let value=0;
    for(const k of subjects){
      const f=fundOf(s,k);
      if(f&&!f.built)continue;
      const n=audience(s,a,pos,f);
      if(n>0)value=Math.max(value,memory(s,a,k)*(1+.25*Math.min(4,n)));
    }
    return value-ctx.travel(pos)*.5;
  }
  const cost=(ctx,support)=>support==='wood'?.15*(ctx.V.w??.3):support==='clay'?.1*(ctx.V.a??.3)+.05*(ctx.V.w??.3):.5*(ctx.V.s??.3);
  function offers(s,a,ctx,records,L){
    if(!on(s))return;
    if(Knowledge.affordable(a,'wood')){
      const p=payload(s,a,'tally'),entries=(a.ledger||[]).some(x=>x&&Object.keys(x.sum||{}).length);
      if(L>=2&&(p.stockReports.length||entries)&&!records.some(r=>r.kind==='tally'&&r.holder===a.id)){
        const subjects=p.stockReports.map(r=>r.subject);
        if(entries)for(let i=0;i<a.ledger.length;i++)if(a.ledger[i]?.sum)subjects.push('fundo:'+i);
        ctx.consider({kind:'writeTally',site:a.cave,support:'wood',t:.2},valueWrite(s,a,subjects,a.cave,ctx)-ctx.work(.2)-cost(ctx,'wood'));
      }
      if(L>=4&&!records.some(r=>r.kind==='census'&&r.holder===a.id)){
        ctx.consider({kind:'writeCensus',site:a.cave,support:'wood',t:.3},valueWrite(s,a,[census(a.group)],a.cave,ctx)-ctx.work(.3)-cost(ctx,'wood'));
      }
    }
    if(L>=4)for(const h of s.arch?.houses||[]){
      if(h.dead||h.keeper!==a.id)continue;
      const support=['clay','stone'].find(k=>Knowledge.affordable(a,k));if(!support)continue;
      for(const f of s.world.funds){
        if(!f.built||dist(f,h)>650)continue;
        const r=Relatos.report(a,subject(f));if(!r||records.some(x=>x.kind==='ledger'&&x.fund===f.id&&(x.stockFrame??x.born)>=r.frame))continue;
        ctx.consider({kind:'writeLedger',site:h,fund:f.id,support,t:.4},valueWrite(s,a,[subject(f)],h,ctx)-ctx.work(.4)-cost(ctx,support));
      }
    }
    for(const r of records){
      if(!['ledger','tally','census'].includes(r.kind))continue;
      const pos=Knowledge.position(s,r);if(!pos||dist(a,pos)>350)continue;
      // O título e a data do suporte bastam para decidir ler. Os valores
      // registrados só são transferidos quando a leitura termina.
      const topics=facts(r);
      const useful=topics.filter(f=>fresh(a,f.subject,f.frame,f.hops));
      if(r.kind!=='ledger'||literacy(s,a)){
        let v=0;
        for(const f of useful){
          const k=f.subject,fund=fundOf(s,k);
          const deposited=fund&&Object.values(a.ledger?.[fund.id]?.sum||{}).some(n=>n>0);
          const member=fund&&(a.fund===fund.id||deposited||s.cons?.F?.[fund.id]?.planner===a.id);
          const saved=member?Math.max(0,ctx.travel(fund)-ctx.travel(pos)):0;
          const experienced=Math.max(memory(s,a,k),fund?memory(s,a,subject(fund)):0);
          v=Math.max(v,experienced+saved);
        }
        if(useful.length)ctx.consider({kind:'readInfoRecord',site:pos,record:r,t:.25},v-ctx.work(.25)-ctx.travel(pos)*.5);
      }
      if(r.kind==='ledger'&&literacy(s,a)){
        const listeners=s.agents.filter(b=>!b.dead&&b.adult&&b!==a&&!literacy(s,b)&&dist(b,pos)<80&&Lang.intel(a,b)>=.35);
        if(listeners.length){
          const expected=topics.reduce((v,f)=>Math.max(v,memory(s,a,f.subject)),0)*Math.min(3,listeners.length)*(a.solidarity??.5);
          ctx.consider({kind:'readInfoAloud',site:pos,record:r,t:.35},expected-ctx.work(.35)-ctx.travel(pos)*.5);
        }
      }
    }
  }
  function finish(s,a,t){
    if(!on(s))return 0;
    const r=t.record,pos=r&&Knowledge.position(s,r);
    if(!r||!['ledger','tally','census'].includes(r.kind)||!s.knowledge?.records.includes(r)||!Knowledge.valid(s,r)||!pos||dist(a,pos)>100)return 0;
    if(r.kind==='ledger'&&!literacy(s,a))return 0;
    let n=use(s,a,r,r.holder);
    if(t.kind==='readInfoAloud'&&r.kind==='ledger'&&literacy(s,a)){
      for(const b of s.agents)if(b!==a&&!b.dead&&b.adult&&dist(b,pos)<80&&dist(a,b)<100&&Lang.intel(a,b)>=.35){
        const read=use(s,b,r,a.id);if(read){n+=read;tally(s,'escritaOuvintes')}
      }
    }
    if(n)a.detail='Leu '+n+' informações de um registro.';
    return n?1:0;
  }
  return {on,after,dispute,payload,offers,KINDS,finish,label:(s,a,t)=>[t.kind==='readInfoAloud'?'Lendo registro em voz alta':'Lendo registro','build']};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'EscritaRelatos',ordem:223,mod:EscritaRelatos});
