/* RE-13A: shared capital uses the existing Works records, paid/prog and builders. */
const CapitalColetivo=(()=>{
  'use strict';
  const {min,max,ceil,hypot}=Math,FPM=120,EPS=1e-8;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const on=s=>s.cfg.capitalColetivo!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const have=(a,k)=>CavernaUso.available(a,k);
  const conf=(s,a,c,dep)=>typeof TempoRegime!=='undefined'?TempoRegime.confia(s,a,c,dep):c; // RF-25: medo de depender dos outros
  const capital=type=>!!Works.DESIGNS[type]?.capital;
  const enabled=(s,type)=>type==='ferrariaColetiva'?s.cfg.ferraria!==0:type==='arquivoColetivo'?s.cfg.registro!==0:s.cfg.silo!==0;
  const openNear=(s,type,p,r=160)=>on(s)&&s.works.some(w=>w.type===type&&!w.dead&&!w.done&&dist(w,p)<r);
  const local=(s,site)=>s.agents.filter(b=>b.adult&&!b.dead&&b.cave&&dist(b.cave,site)<350);
  const fundOf=(s,a,site)=>s.world.funds.find(f=>f.built&&(f.id===a.fund||a.group>=0&&f.group===a.group)&&dist(f,site)<400);
  function benefit(s,a,type,site,V){
    if(type==='ferrariaColetiva'){
      if(Ferraria.near(s,a,420))return 0;
      const ore=['o','fe','ag','au','bf','bc'].reduce((v,k)=>v+have(a,k),0);
      const want=max(V.kf||0,V.pf||0,V.hf||0,V.lf||0,V.am||0);
      const knows=[...(a.tech||[])].some(id=>s.tech?.byId.get(id)?.op==='fundir');
      return .15*min(2,ore)+.2*min(3,want)+(knows?.18:0);
    }
    if(type==='arquivoColetivo'){
      let sum=0;
      for(const p of s.pacts){
        if(p.ended||p.misunderstood||p.reg?.by!=null)continue;
        const A=Social.repOf(s,p,'a'),B=Social.repOf(s,p,'b');
        if(!A||!B||A.dead||B.dead||dist(A.cave,site)>650||dist(B.cave,site)>650)continue;
        const n=[...(p.ta||[]),...(p.tb||[])].filter(c=>c.verb==='do'||c.verb==='not').length;
        const share=A===a||B===a?1:(a.solidarity??.5)*.25;
        sum+=share*(.04*n+.06*min(3,p.misses||0))*(V.f??.5);
      }
      return sum;
    }
    const home=site.capital?.home?s.objects.get(site.capital.home):site;
    if(!home||home.silo)return 0;
    const grain=(home.stock?.g||0)+(home.stock?.y||0);
    const related=a.cave===home?1:a.group>=0&&home.owner?.group===a.group?.4*(a.solidarity??.5):.15*(a.solidarity??.5);
    return .06*grain*(.5+min(1,a.grainMem||0))*(V.g??V.f??.5)*related;
  }
  function projection(s,a,ctx,type,site,w,t){
    const D=Works.DESIGNS[type];
    let missing=0,deliveries=0;
    for(const [k,n] of Object.entries(D.cost)){
      const q=max(0,n-(w?.paid[k]||0));
      missing+=q*(ctx.V[k]??.2);deliveries+=ceil(q/3);
    }
    const hours=max(0,D.h*(w?.hm||1)-(w?.prog.h||0));
    const turns=max(1,deliveries+ceil(hours/(.8*max(.2,s.econ.sk(a,'b')))));
    const neighbors=local(s,site);
    const helpers=1+neighbors.reduce((v,b)=>v+(b===a?0:.5*(b.solidarity??.5)),0);
    const progress=w?Works.progress(w):0;
    const flux=benefit(s,a,type,site,ctx.V);
    return Valor.projeto(s,a,{fluxoPorMin:flux,turnosFaltam:max(1,turns/helpers),custoMaterial:missing/helpers,
      chanceTerminar:conf(s,a,clamp(.55+.25*helpers/turns+.2*progress),1-1/helpers),custoTurno:ctx.work(t)+ctx.travel(site)});
  }
  function vote(s,w){
    const C=w.capital,f=C.fund!=null?s.world.funds[C.fund]:null;
    if(!f?.built||C.approved||s.frame<(C.voteAt||0))return;
    C.voteAt=s.frame+4*FPM;
    const g=s.groups.find(g=>g.id===f.group);
    const ms=g?g.members.map(id=>s.all[id]).filter(b=>b&&!b.dead&&b.adult):local(s,f).filter(b=>b.fund===f.id);
    if(ms.length<2)return;
    const D=Works.DESIGNS[w.type],ballots=new Map();
    for(const b of ms){
      const V=b.lastV||s.econ.values(b);
      let cost=0;for(const [k,n] of Object.entries(D.cost))cost+=min(max(0,n-w.paid[k]),f.stock[k]||0)*(V[k]??.2);
      const gain=benefit(s,b,w.type,w,V)*Valor.horizonte(s,b);
      ballots.set(b.id,cost>EPS&&gain>cost/ms.length);
    }
    const yes=[...ballots.values()].filter(Boolean).length;
    if(Polity.tally(s,g,'oficio',yes,ms.length,ballots).ok){
      C.approved=true;tally(s,'capitalVotos');
      s.emit('rule',w.starter,'O fundo aprovou contribuir para '+D.name+'.',1,w.x,w.y);
    }
  }
  function started(s,a,w,t){
    const f=fundOf(s,a,w);
    w.capital={fund:f?.id??null,home:t.home||null,approved:false,fundSpent:0,
      patron:s.agents.some(b=>!b.dead&&b.service?.patron===a.id)?a.id:null};
    vote(s,w);
    tally(s,'capitalIniciadas');s.emit('build',a.id,a.name+' iniciou '+Works.DESIGNS[w.type].name+' com contribuicoes abertas.',1,w.x,w.y);
    a.detail='Marcou o lugar da obra compartilhada.';
  }
  function propose(s,a,ctx,type,site,home=null){
    if(!enabled(s,type)||openNear(s,type,site,type==='arquivoColetivo'?650:200)||local(s,site).length<2)return;
    const task={kind:'found',site,design:type,home,t:.3};
    const v=projection(s,a,ctx,type,site,null,.3);
    if(v>0)ctx.consider(task,v);
  }
  function promiseCapacity(s,w){
    const a=s.all[w.starter];if(!a||a.dead)return 0;
    const mat=have(a,'s')>=.06?'s':have(a,'w')>=.06?'w':null;
    if(!mat)return 0;
    const V=a.lastV||s.econ.values(a);
    const debt=s.tokens.reduce((v,t)=>v+(!t.dead&&!t.authority&&t.issuer===a.id?t.value:0),0);
    const gain=benefit(s,a,w.type,w,V)*Valor.horizonte(s,a)/max(.2,V.f||.5);
    return max(0,gain-debt);
  }
  function offerPromise(s,w,a,n){
    const issuer=s.all[w.starter];
    if(!issuer||issuer===a||issuer.dead||Social.rel(a,issuer.id)<.35||n>promiseCapacity(s,w))return false;
    const mat=have(issuer,'s')>=.06?'s':have(issuer,'w')>=.06?'w':null;
    if(!mat)return false;
    s.acc.input[mat]+=s.econ.use(issuer,mat,.06);
    const tok={id:s.tokens.length,issuer:issuer.id,holder:a.id,value:n,born:s.frame,dead:false,mat,project:w.uid};
    s.tokens.push(tok);a.tokens.push(tok);s.acc.issued++;s.acc.credIssuedNominal=(s.acc.credIssuedNominal||0)+n;
    tally(s,'capitalPromessas',n);return true;
  }
  function payMaterial(s,a,w,t){
    const D=Works.DESIGNS[w.type],k=t.give;
    const lack=max(0,(D.cost[k]||0)-(w.paid[k]||0));
    const f=w.capital.fund!=null?s.world.funds[w.capital.fund]:null;
    const n=min(lack,t.n,t.fundPay?f?.stock[k]||0:have(a,k));
    if(n<=EPS)return 0;
    if(t.fundPay){
      if(!w.capital.approved||!f?.built||!(a.fund===f.id||a.group>=0&&a.group===f.group))return 0;
      const x=s.econ.draw(f.stock,k,n);w.capital.fundSpent+=x;if(typeof Descontos!=='undefined')Descontos.gasta(s,f,'obra',k,x);tally(s,'capitalFundo',x);return x;
    }
    if(t.promise&&!offerPromise(s,w,a,t.promise*n/t.n))return 0;
    const x=s.econ.use(a,k,n);tally(s,'capitalMutiraoMaterial',x);return x;
  }
  function payLabor(s,a,w,t){
    if(t.promise)return offerPromise(s,w,a,t.promise);
    if(!t.wage)return true;
    const p=s.all[w.capital.patron];
    if(!p||p.dead||a.service?.patron!==p.id||s.econ.foodOf(p.stock)+s.econ.foodOf(p.cave.stock)<t.wage+1)return false;
    let left=t.wage;
    for(const k of s.econ.FOOD){if(left<=EPS)break;left-=s.econ.give(p,a,k,left)}
    s.acc.flows.wage+=t.wage-left;tally(s,'capitalSalario',t.wage-left);return true;
  }
  function contributions(s,a,ctx,w){
    if(!enabled(s,w.type)||!w.capital||dist(a,w)>700)return;
    const D=Works.DESIGNS[w.type],v0=projection(s,a,ctx,w.type,w,w,.25),v=v0>0&&typeof Zelo!=='undefined'?v0*Zelo.fe(s,a,w):v0;
    const fund=w.capital.approved?s.world.funds[w.capital.fund]:null;
    const eligible=fund?.built&&(a.fund===fund.id||a.group>=0&&a.group===fund.group);
    for(const [k,q] of Object.entries(D.cost)){
      const lack=max(0,q-w.paid[k]),n=min(3,lack,have(a,k));
      if(n>.05){
        const task={kind:'contribute',site:w,work:w,give:k,n,t:.25};
        const cost=n*(ctx.V[k]??.2);
        ctx.consider(task,v-.25*cost);
        const credit=cost/max(.2,ctx.V.f??.5);
        if(a.id!==w.starter&&credit<=promiseCapacity(s,w)&&Social.rel(a,w.starter)>.35)
          ctx.consider({...task,promise:credit},v-.25*cost+ctx.gain('f',credit)*Social.rel(a,w.starter)*.8);
      }
      const funded=eligible?min(3,lack,fund.stock[k]||0):0;
      if(funded>.05)ctx.consider({kind:'contribute',site:w,work:w,give:k,n:funded,t:.25,fundPay:true},v);
    }
    const hours=max(0,D.h*(w.hm||1)-w.prog.h);
    if(hours>.05){
      const t=min(.8,hours/max(.2,s.econ.sk(a,'b'))),task={kind:'contribute',site:w,work:w,t};
      const value=projection(s,a,ctx,w.type,w,w,t);
      ctx.consider(task,value+(typeof Mira!=='undefined'?Mira.bonus(s,a,w,t,ctx):0));
      const p=s.all[w.capital.patron],wage=.3*t;
      if(p&&!p.dead&&a.service?.patron===p.id&&s.econ.foodOf(p.stock)+s.econ.foodOf(p.cave.stock)>1+wage)
        ctx.consider({...task,wage},value+ctx.gain('f',wage));
      if(a.id!==w.starter&&wage<=promiseCapacity(s,w)&&Social.rel(a,w.starter)>.35)
        ctx.consider({...task,promise:wage},value+ctx.gain('f',wage)*Social.rel(a,w.starter)*.8);
    }
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant)return;
    for(const w of s.works)if(capital(w.type)&&!w.done&&!w.dead)contributions(s,a,ctx,w);
    if(s.frame<(a.capitalAt||0))return;a.capitalAt=s.frame+2*FPM;
    if(s.works.some(w=>capital(w.type)&&!w.done&&!w.dead&&w.starter===a.id))return;
    if(!Ferraria.near(s,a,420)&&benefit(s,a,'ferrariaColetiva',a.cave,ctx.V)>.15){
      const plan=Ferraria.sitePlan(s,a);
      const site=plan&&{x:plan.x,y:plan.y,uid:'spotCapital',kind:'spot'};
      if(site)propose(s,a,ctx,'ferrariaColetiva',typeof LugarObra!=='undefined'?LugarObra.escolhe(s,a,'ferrariaColetiva',site):site); // CO-18
    }
    if(!s.arch?.houses.some(h=>!h.dead&&dist(h,a.cave)<650)&&benefit(s,a,'arquivoColetivo',a.cave,ctx.V)>.08){
      const site={x:a.cave.x+35,y:a.cave.y+20,uid:'spotCapital',kind:'spot'};
      if(s.world.bank(site.x,site.y)>=30)propose(s,a,ctx,'arquivoColetivo',typeof LugarObra!=='undefined'?LugarObra.escolhe(s,a,'arquivoColetivo',site):site);
    }
    if(a.designs?.has('silo')&&!a.cave.silo&&benefit(s,a,'siloColetivo',a.cave,ctx.V)>0)
      propose(s,a,ctx,'siloColetivo',a.cave,a.cave.uid);
  }
  function minute(s){
    if(!on(s))return;
    for(const w of s.works)if(capital(w.type)&&!w.done&&!w.dead&&w.capital)vote(s,w);
  }
  function complete(s,w){
    if(!enabled(s,w.type))return false;
    const a=[s.all[w.starter],...[...w.builders.keys()].map(id=>s.all[id])].find(b=>b&&!b.dead);
    if(!a)return false;
    let ok;
    if(w.type==='ferrariaColetiva')ok=Ferraria.finish(s,a,{kind:'buildsmithy',site:w,capital:w});
    else if(w.type==='arquivoColetivo')ok=Registro.finish(s,a,{kind:'buildarchive',site:w,capital:w});
    else {const h=s.objects.get(w.capital.home);if(h&&!h.silo){h.silo=true;tally(s,'siloN');ok=1}}
    if(ok){w.capital.installed=true;tally(s,'capitalConcluidas');tally(s,'capitalConcluidas_'+w.type);tally(s,'capitalConstrutores',w.builders.size);}
    return !!ok;
  }
  return {on,benefit,capital,openNear,started,payMaterial,payLabor,complete,options,minute,
    summary:s=>({iniciadas:s.tot?.capitalIniciadas||0,concluidas:s.tot?.capitalConcluidas||0,
      fundo:s.tot?.capitalFundo||0,promessas:s.tot?.capitalPromessas||0,salario:s.tot?.capitalSalario||0,
      construtores:s.tot?.capitalConstrutores||0})};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'CapitalColetivo',ordem:100,mod:CapitalColetivo});
