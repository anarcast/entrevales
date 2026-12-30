/* RF-21: informação consultiva, obtida em encontros locais por quem decide. */
var ConsultaFundo=(()=>{
  const FPM=120,KINDS=new Set(['consultFund']);
  const on=s=>s.cfg.consultaFundo!==0&&InfoBusca.on(s)&&s.cfg.councils!==0&&s.cfg.councils!==false;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=n=>Math.max(0,Math.min(1,n));
  const subject=f=>'consulta:'+f.id;
  function count(s,k){const t=s.tot??={};t[k]=(t[k]||0)+1}
  function eligible(a){return a&&!a.dead&&!a.dentro&&a.adult}
  function present(s,a,C,site){
    return s.agents.filter(b=>b!==a&&eligible(b)&&C.mem.has(b.id)&&dist(b,site)<=65&&Lang.intel(a,b)>=.35);
  }
  function response(s,b){
    const food=s.econ.foodOf(b.stock),home=s.econ.foodOf(b.cave.stock),values={};
    const appetite=clamp((65-b.energy)/65),need=clamp(1-(food+home)/2);
    const help=clamp(b.solidarity??.5),culture=b.cul?.[3]??.5;
    values.comida=clamp(.65*appetite+.35*need);
    values.obra=clamp(.3*help+.3*culture+.25*(b.cave.level<2?1:0)+.15*(1-appetite));
    values.semente=clamp((b.rate?.g||0)>.02?1-(b.stock.g||0)-(b.cave.stock.g||0):0);
    const exaggeration=clamp((b.strategy?.fraud??0)*(1-help)*need);
    values.comida=clamp(values.comida+.4*exaggeration);
    values.semente=clamp(values.semente+.3*exaggeration);
    return values;
  }
  function schedule(s,a,f,C,required=false){
    if(!on(s)||!eligible(a)||!f?.built||!C?.mem)return;
    const recent=C.consultations?.get(a.id);
    if(recent&&s.frame-recent.frame<4*FPM&&recent.by===a.id&&!(required&&recent.contributionUsed))return;
    if(required||Math.max(InfoBusca.doubt(s,a,'fundo:'+f.id),InfoBusca.doubt(s,a,subject(f)))>.5){
      (a.consultPending??=new Map()).set(f.id,{until:s.frame+3*FPM,required});
    }
  }
  function options(s,a,ctx){
    if(!on(s)||!eligible(a)||!a.consultPending)return;
    for(const [id,p] of a.consultPending){
      const f=s.world.funds[id],C=s.cons?.F?.[id];
      if(p.until<s.frame||!f?.built||!C){a.consultPending.delete(id);continue}
      const local=present(s,a,C,a),atFund=present(s,a,C,f);
      const site=local.length>=atFund.length?{x:a.x,y:a.y,kind:'spot',uid:'consulta-'+a.id}:f;
      const n=Math.max(local.length,atFund.length);if(n<2)continue;
      const doubt=Math.max(InfoBusca.doubt(s,a,'fundo:'+f.id),InfoBusca.doubt(s,a,subject(f)));
      const benefit=(doubt*(.15+.1*Math.min(8,n))+InfoBusca.loss(s,a,'fundo:'+f.id)+(p.required?.7:0));
      ctx.consider({kind:'consultFund',site,fund:id,t:.22+.025*Math.min(8,n)},benefit-ctx.work(.22+.025*Math.min(8,n))-ctx.travel(site));
    }
  }
  function finish(s,a,t){
    if(!on(s)||!eligible(a)||dist(a,t.site)>65)return 0;
    const f=s.world.funds[t.fund],C=s.cons?.F?.[t.fund];if(!C||!f?.built)return 0;
    const people=present(s,a,C,a);if(people.length<2)return 0;
    const answers=[];
    for(const b of people){
      const values=response(s,b);
      answers.push({id:b.id,values});
      Relatos.remember(s,a,subject(f),values,{author:b.id,via:b.id,hops:1,source:'consulta:'+b.id});
    }
    const avg={comida:0,obra:0,semente:0};let total=0;
    for(const b of answers){const w=InfoBusca.trust(s,a,subject(f),'consulta:'+b.id);total+=w;for(const k of Object.keys(avg))avg[k]+=b.values[k]*w}
    for(const k of Object.keys(avg))avg[k]/=Math.max(.01,total);
    C.consultation={by:a.id,frame:s.frame,answers,avg};
    (C.consultations??=new Map()).set(a.id,C.consultation);
    a.consultPending?.delete(f.id);
    count(s,'consultaRealizada');
    s.emit('rule',a.id,a.name+' consultou '+people.length+' pessoas sobre o fundo '+(f.id+1)+'.',1,a.x,a.y);
    return 1;
  }
  function result(s,a,C){
    const q=C?.consultations?.get(a?.id);
    if(!on(s)||!q||q.by!==a?.id||s.frame-q.frame>6*FPM)return null;
    return q;
  }
  function preference(s,a,C,k){
    const q=result(s,a,C);if(!q)return 0;
    const v=q.avg;
    if(k==='g')return Math.max(v.comida,v.semente);
    if(s.econ.FOOD.includes(k))return v.comida;
    if(['w','s','a'].includes(k))return v.obra;
    return 0;
  }
  function decision(s,a,C,k){
    const q=result(s,a,C);if(!q||q.used)return;
    q.used=true;
    const food=s.econ.FOOD.includes(k),work=['w','s','a'].includes(k);
    for(const r of q.answers){
      const b=s.all[r.id];if(!eligible(b)||dist(a,b)>100)continue;
      const preferred=r.values.comida-r.values.obra;
      const disagrees=(preferred>.35&&!food)||(preferred<-.35&&!work);
      if(disagrees){Social.observe(s,b,a.id,false,.25);count(s,'consultaIgnorada')}
    }
  }
  function vote(s,C,f,a){
    if(!on(s)||!s.cfg.evolve||!eligible(a)||a.group<0||Lang.level(s,a)<3)return;
    const group=s.groups.find(g=>g.id===a.group);
    if(!group||group.leader!==a.id||C.consultRuleAt>s.frame)return;
    const q=result(s,a,C);if(!q||q.answers.length<2)return;
    C.consultRuleAt=s.frame+10*FPM;
    const current=s.rules.find(r=>r.scope===group.id&&r.kind==='consultBeforeContribution');
    const ballots=new Map();
    // A iniciativa vem de uma consulta já vivida. Votar é outra ação jurídica.
    for(const id of group.members){
      const b=s.all[id];if(!eligible(b)||Lang.intel(a,b)<.35)continue;
      const experienced=q.answers.some(x=>x.id===id)||id===a.id;
      const need=clamp((65-b.energy)/65);
      const value=need+.5*(b.cul?.[4]??.5)+.2*(experienced?1:0)-.45;
      ballots.set(id,value>0);
    }
    const yes=[...ballots.values()].filter(Boolean).length;
    if(ballots.size<3)return;
    const v=Polity.tally(s,group,'partilha',yes,ballots.size,ballots);s.acc.votes++;
    if(v.ok&&!current){
      Social.register(s,'consultBeforeContribution',0,true,{scope:group.id});
      count(s,'consultaRegraAprovada');
    }else if(!v.ok&&current)s.rules=s.rules.filter(r=>r!==current);
  }
  function allowIncrease(s,scope,voters){
    if(!on(s))return true;
    const groups=s.groups.filter(g=>(scope==null||g.id===scope)&&s.rules.some(r=>r.kind==='consultBeforeContribution'&&r.scope===g.id));
    let ok=true;const consultations=[];
    for(const g of groups){
      const a=s.all[g.leader];
      if(!eligible(a)){ok=false;continue}
      const C=Object.values(s.cons?.F||{}).find(c=>c.mem?.has(a.id)&&c.id===a.fund)||Object.values(s.cons?.F||{}).find(c=>c.mem?.has(a.id));
      const f=C&&s.world.funds[C.id];
      if(!f?.built){ok=false;continue}
      const q=result(s,a,C);if(q&&!q.contributionUsed){consultations.push(q);continue}
      schedule(s,a,f,C,true);ok=false;
    }
    if(ok)for(const q of consultations)q.contributionUsed=true;
    return ok;
  }
  function minute(s){
    if(!on(s))return;
    for(const C of Object.values(s.cons?.F||{})){
      if(!C?.mem?.size)continue;
      const f=s.world.funds[C.id],planner=s.all[C.planner],a=eligible(planner)?planner:s.all[s.groups.find(g=>g.id===f?.group)?.leader];
      if(!f?.built||!eligible(a))continue;
      for(const [id,q] of C.consultations||[])if(s.frame-q.frame>6*FPM||s.all[id]?.dead)C.consultations.delete(id);
      schedule(s,a,f,C);vote(s,C,f,a);
      const leader=s.all[s.groups.find(g=>g.id===f.group)?.leader];
      if(leader!==a&&eligible(leader)&&C.mem.has(leader.id)){schedule(s,leader,f,C);vote(s,C,f,leader)}
    }
  }
  function register(){
    Conduct.ACTS.consultFund='consultar membros do fundo';
    Conduct.ACTS.raiseContribution='aumentar contribuição do fundo sem consulta';
    const obligation='Consultar membros antes de aumentar a contribuição do fundo';
    const mirror='Aumentar a contribuição do fundo sem consulta';
    Social.RULES.consultBeforeContribution={label:()=>obligation};
    Social.RULES.raiseWithoutConsultation={label:()=>mirror};
    Conduct.NORMS.consultBeforeContribution={label:obligation,c:{verb:'not',act:'raiseContribution',tgt:{type:'any'}}};
    Conduct.NORMS.raiseWithoutConsultation={label:mirror,c:{verb:'do',act:'raiseContribution',tgt:{type:'any'}}};
    Conduct.MIRROR.consultBeforeContribution='raiseWithoutConsultation';
  }
  function label(){return ['Consultando membros do fundo','talk']}
  return {on,schedule,options,finish,preference,decision,allowIncrease,minute,register,label,KINDS};
})();
ConsultaFundo.register();
(globalThis.EntrevalesMods??=[]).push({nome:'ConsultaFundo',ordem:226,mod:ConsultaFundo});