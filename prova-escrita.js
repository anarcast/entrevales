/* R2-7 / M10: uma prova barata entre as partes antecede a escrita publica. */
const ProvaEscrita=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120,EPS=1e-8,LIFE=10*FPM;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const on=s=>s.cfg.escritaDegraus!==0&&s.cfg.registro!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const clauses=(p,side)=>((side==='a'?p.ta:side==='b'?p.tb:[...(p.ta||[]),...(p.tb||[])])||[]).filter(c=>c.verb==='do'||c.verb==='not');
  const weight=(p,side)=>clauses(p,side).reduce((v,c)=>v+max(.1,c.promisedValue??c.frac??.3),0);
  const strength=(s,p)=>on(s)&&p.note&&!p.ended&&!p.reg?clamp((p.note.until-s.frame)/LIFE):0;
  const valid=(s,p)=>p&&!p.ended&&!p.misunderstood&&p.until>s.frame/FPM&&weight(p)>0;
  const parties=(s,p)=>[Social.repOf(s,p,'a'),Social.repOf(s,p,'b')];
  const material=a=>(a.stock.j||0)+(a.cave.stock.j||0)>=.08?{k:'j',n:.08}:(a.stock.w||0)+(a.cave.stock.w||0)>=.06?{k:'w',n:.06}:null;
  function uncertainty(s,a,b){
    const bond=clamp(a.ties?.get(b.id)||0);
    return clamp((1-Social.rel(a,b.id))*(.4+.6*Life.estrangement(a,b))*(1-.8*bond));
  }
  function loss(s,a,b,p,side){
    const debt=(p.unrepaired||[]).filter(d=>d.agentId===b.id).reduce((v,d)=>v+max(0,d.amount),0);
    return max(debt/max(1,s.frame/FPM-(p.since||0)),uncertainty(s,a,b)*weight(p,side==='a'?'b':'a'));
  }
  function options(s,a,ctx){
    if(!on(s)||!Valor.on(s)||!a.adult||a.pregnant)return;
    if(s.frame<(a.proofAt||0))return;a.proofAt=s.frame+2*FPM;
    const mat=material(a);if(!mat)return;
    for(const p of s.pacts){
      if(!valid(s,p)||p.reg||strength(s,p)>0||p.ga!=null||p.gb!=null)continue;
      const [A,B]=parties(s,p),b=A===a?B:B===a?A:null;
      if(!b||b.dead||dist(a,b)>350||Lang.intel(a,b)<.25)continue;
      const side=A===a?'a':'b',life=min(LIFE/FPM,max(0,p.until-s.frame/FPM));
      const flow=.3*loss(s,a,b,p,side)*(ctx.V.f??.5);
      const v=Valor.projeto(s,a,{fluxoPorMin:flow,vida:life,custoMaterial:mat.n*(ctx.V[mat.k]??.2),custoTurno:ctx.work(.15)+ctx.travel(b)});
      ctx.consider({kind:'makePactNote',site:b,pact:p,t:.15},v);
    }
  }
  function finish(s,a,t){
    const b=t.site,p=t.pact,mat=material(a);
    if(!on(s)||!valid(s,p)||!mat||p.reg||strength(s,p)>0||!b||b.dead||dist(a,b)>90||Lang.intel(a,b)<.25)return 0;
    const [A,B]=parties(s,p);if(!((A===a&&B===b)||(A===b&&B===a)))return 0;
    const side=A===a?'a':'b';
    // Both parties must see enough expected benefit to spend time witnessing the mark.
    const other=loss(s,b,a,p,side==='a'?'b':'a')*min(LIFE/FPM,p.until-s.frame/FPM);
    if(other<=.08)return 0;
    s.acc.input[mat.k]+=s.econ.use(a,mat.k,mat.n);
    p.note={by:a.id,parties:[a.id,b.id],material:mat.k,amount:mat.n,born:s.frame,until:min(s.frame+LIFE,p.until*FPM)};
    for(const [x,y] of [[a,b],[b,a]]){
      (x.pactNotes??=new Map()).set(y.id+':'+p.kind,p.note);
    }
    tally(s,'escritaNos');s.emit('rule',a.id,a.name+' e '+b.name+' marcaram a promessa num suporte simples.',1,a.x,a.y);
    a.detail='Marcou uma promessa com a outra parte.';return 1;
  }
  function cover(s,a,b,kind){
    if(!on(s))return 0;
    const n=a.pactNotes?.get(b.id+':'+kind);
    return n&&n.until>s.frame? .3*clamp((n.until-s.frame)/LIFE):0;
  }
  // The existing R1-10 calculation already includes avoided default losses.
  // Adjust its marginal gain for relationship-specific measurement and proof that already exists.
  function delta(s,a,p,V){
    const [A,B]=parties(s,p);if(!A||!B||A.dead||B.dead)return 0;
    const side=A===a?'a':B===a?'b':null;
    const x=side==='b'?B:A,y=side==='b'?A:B;
    const bond=clamp(x.ties?.get(y.id)||0);
    const stranger=Life.estrangement(x,y);
    const measured=weight(p)*(1-Social.rel(x,y.id))*(.2+.8*stranger);
    return measured*(.35*stranger-.55*bond-.3*strength(s,p))*(V.f??.5)*(side?1:(a.solidarity??.5));
  }
  function adjust(s,a,o,value,V){
    if(!on(s)||!Valor.on(s))return value;
    if(o.kind==='writeHomeTablet'&&o.pact){
      return value+Valor.projeto(s,a,{fluxoPorMin:delta(s,a,o.pact,V),vida:max(0,o.pact.until-s.frame/FPM)});
    }
    if(o.kind==='buildarchive'||o.kind==='archive'){
      const ps=s.pacts.filter(p=>valid(s,p)&&!p.reg&&parties(s,p).every(b=>b&&!b.dead&&b.cave&&dist(b.cave,o.site)<650));
      let flow=0;for(const p of ps)flow+=delta(s,a,p,V);
      if(o.kind==='archive')flow/=max(1,ps.length/3);
      return value+Valor.projeto(s,a,{fluxoPorMin:flow});
    }
    return value;
  }
  function proofShare(s,h){
    let total=0,exclusive=0;
    for(const p of s.pacts){
      if(!valid(s,p))continue;
      const [A,B]=parties(s,p);if(!A||!B||A.dead||B.dead||!A.cave||!B.cave)continue;
      if(dist(A.cave,h)>650||dist(B.cave,h)>650)continue;
      const w=weight(p);total+=w;
      if(p.reg?.by===h.id)exclusive+=w*(1-.25*clamp(((p.note?.until||0)-s.frame)/LIFE));
    }
    return total>EPS?clamp(exclusive/total):0;
  }
  function summary(s){
    return {nos:s.tot?.escritaNos||0,ativos:s.pacts.filter(p=>strength(s,p)>0).length,
      casas:(s.arch?.houses||[]).filter(h=>!h.dead).map(h=>({id:h.id,prova:proofShare(s,h)}))};
  }
  const KINDS=new Set(['makePactNote']);
  const label=()=>['Marcando uma promessa','build'];
  return {on,strength,cover,adjust,proofShare,KINDS,options,finish,label,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ProvaEscrita',ordem:100,mod:ProvaEscrita});
