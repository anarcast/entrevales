/* R2-7 / M8: contas do fundo, racoes nominativas e marcas transferiveis. */
const ContasRacao=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120,EPS=1e-8;
  const on=s=>s.cfg.contaRacaoReforma!==0;
  const accountsOn=s=>on(s)&&s.cfg.contaFundo!==0;
  const rationOn=s=>on(s)&&s.cfg.racaoConta!==0;
  const marksOn=s=>on(s)&&s.cfg.marcaRacao!==0;
  const accepts=s=>on(s)&&s.cfg.aceitaMarcaPropria!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const account=(f,a)=>(f.contas??=new Map()).get(a.id)??null;
  const ensure=(f,a)=>{let q=account(f,a);if(!q){q={in:0,out:0,balance:0,ration:0};f.contas.set(a.id,q)}return q};
  const fund=(s,id)=>s.world.funds[id];
  const state=(s,id)=>(s.est?.states||[]).find(x=>x.id===id&&!x.dead);
  const group=(s,id)=>s.groups.find(x=>x.id===id);
  const own=(t,type,id)=>!t.dead&&t.authority?.type===type&&t.authority.id===id;
  function price(s,k){
    if(s.econ.FOOD.includes(k))return 1;
    const rec=(s.prices?.[k]||[]).filter(x=>s.frame-x.frame<30*FPM&&x.p>0);
    if(rec.length)return max(.05,rec.reduce((v,x)=>v+x.p,0)/rec.length);
    const L=s.cons?.lambda||{};
    return max(.05,L[k]&&L.f?L[k]/L.f:.5);
  }
  function put(s,a,f,k,n){
    if(!accountsOn(s)||!(n>EPS))return;
    const q=ensure(f,a),v=n*price(s,k);q.in+=v;q.balance+=v;tally(s,'contaDepositos',v);if(typeof UnidadeConta!=='undefined')UnidadeConta.flow(s,'fund',f.id,k,n);
  }
  function take(s,a,f,k,n,credit=false){
    if(!accountsOn(s)||!(n>EPS))return;
    const q=ensure(f,a),v=n*price(s,k);q.out+=v;
    if(!credit)q.balance-=v;
    tally(s,'contaRetiradas',v);if(typeof UnidadeConta!=='undefined')UnidadeConta.flow(s,'fund',f.id,k,n);
  }
  const outstanding=(s,type,id)=>s.tokens.reduce((v,t)=>v+(own(t,type,id)?t.value:0),0);
  const food=s=>s.econ.FOOD;
  function reserved(s,f){
    let n=outstanding(s,'fund',f.id);
    for(const [id,q] of f.contas||[])if(s.all[id]&&!s.all[id].dead)n+=q.ration;
    return n;
  }
  const freeFood=(s,f,known=null)=>max(0,(known?s.econ.FOOD.reduce((v,k)=>v+(known[k]||0),0):s.econ.foodOf(f.stock))-reserved(s,f));
  const material=a=>(a.stock.s||0)+(a.cave.stock.s||0)>=.06?'s':(a.stock.w||0)+(a.cave.stock.w||0)>=.06?'w':null;
  function create(s,issuer,holder,authority,value,mat){
    const tok={id:s.tokens.length,issuer:issuer.id,holder:holder.id,value,born:s.frame,dead:false,mat,authority,path:[holder.id]};
    s.tokens.push(tok);holder.tokens.push(tok);if(typeof UnidadeConta!=='undefined')UnidadeConta.issued(s,tok,issuer,holder);
    tally(s,'marcaContaEmitida');return tok;
  }
  function mint(s,issuer,holder,authority,value){
    const mat=material(issuer);if(!mat||value<=EPS)return null;
    s.acc.input[mat]+=s.econ.use(issuer,mat,.06);
    const tok=create(s,issuer,holder,authority,value,mat);
    s.acc.issued++;s.acc.credIssuedNominal=(s.acc.credIssuedNominal||0)+value;return tok;
  }
  function moved(s,t,from,to){
    if(typeof UnidadeConta!=='undefined')UnidadeConta.transferred(s,t,from,to);
    if(!t.authority)return;
    const path=t.path??=[from.id];
    if(!path.includes(to.id))path.push(to.id);
    tally(s,'marcaContaMovimentos');
    if(path.length>=3&&!t.chain){t.chain=true;tally(s,'marcaContaCadeias');tally(s,'marcaContaCadeias_'+t.authority.type);}
  }
  function legacyFactor(s,a,t){
    if(!t.authority)return null;
    if(!on(s)||t.dead)return 0;
    const {type,id}=t.authority;
    if(type==='fund'){
      const f=fund(s,id);if(!f?.built)return 0;
      const backing=min(1,s.econ.foodOf(f.stock)/max(.1,reserved(s,f)));
      const reach=max(.1,1-dist(a.cave,f)/1000);
      return backing*reach*(accepts(s)?1:.25*Social.rel(a,t.issuer));
    }
    if(type==='state'){
      const st=state(s,id);if(!st||!(st.tax>0))return 0;
      const local=Estado.stateOf(s,a)?.id===id?1:.35*max(0,1-dist(a.cave,st.seat)/700);
      return local*(.55+.45*st.legit)*(accepts(s)?1:.1);
    }
    const g=group(s,id),tax=s.reg?.tax?.[id];if(!g||!tax)return 0;
    return (a.group===id?1:.25)*(accepts(s)?.9:.1);
  }
  function factor(s,a,t){const base=legacyFactor(s,a,t);return typeof UnidadeConta!=='undefined'?UnidadeConta.factor(s,a,t,base):base}
  function authorityFor(s,a){
    if(!marksOn(s))return null;
    const st=typeof Estado!=='undefined'?Estado.stateOf(s,a):null;
    if(st?.ruler===a.id&&st.tax>0&&outstanding(s,'state',st.id)<max(1,(st.collected||0)*.5))
      return {type:'state',id:st.id,limit:max(1,(st.collected||0)*.5)-outstanding(s,'state',st.id)};
    const g=group(s,a.group),tax=s.reg?.tax?.[a.group];
    if(g?.leader===a.id&&tax&&outstanding(s,'group',g.id)<tax.due*g.members.length*price(s,tax.good))
      return {type:'group',id:g.id,limit:tax.due*g.members.length*price(s,tax.good)-outstanding(s,'group',g.id)};
    return null;
  }
  function useMark(s,a,t,value){
    if(!t||t.dead||t.holder!==a.id||!a.tokens.includes(t))return 0;
    const n=min(value,t.value);t.value-=n;
    if(t.value<=EPS){t.dead=true;a.tokens=a.tokens.filter(x=>x!==t);s.acc.redeemed++}
    s.acc.credRedeemV=(s.acc.credRedeemV||0)+n;
    if(n>EPS&&typeof UnidadeConta!=='undefined')UnidadeConta.settled(s,t,a,true);
    return n;
  }
  function payTax(s,a,type,id,due){
    if(!(due>EPS))return 0;
    if(!accepts(s)){if(typeof UnidadeConta!=='undefined')for(const t of a.tokens)if(own(t,type,id))UnidadeConta.settled(s,t,a,false);return 0}
    let paid=0;
    for(const t of a.tokens.slice())if(own(t,type,id)&&paid<due)paid+=useMark(s,a,t,due-paid);
    if(paid>EPS){tally(s,'marcaContaImposto',paid);if(typeof ReifyRegimes!=='undefined')ReifyRegimes.account(s,a,type,id,true)}
    return paid;
  }
  function payWage(s,st,ruler,a,wage){
    if(!marksOn(s)||!accepts(s)||!(st.tax>0)||!(st.legit>.3)||!material(ruler))return false;
    if(s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock)<1.3)return false;
    if(outstanding(s,'state',st.id)>=max(1,(st.collected||0)*.5))return false;
    if(!mint(s,ruler,a,{type:'state',id:st.id},wage))return false;
    tally(s,'marcaContaSalario',wage);return true;
  }
  const KINDS=new Set(['bookRation','mintRation','claimRation']);
  function claimable(s,a,f,t){
    if(!f.built)return 0;
    if(t){
      if(!own(t,'fund',f.id)||t.holder!==a.id)return 0;
      if(!accepts(s)&&Social.rel(a,t.issuer)<.75)return 0;
    }
    return t?t.value:(account(f,a)?.ration||0);
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant)return;
    const free=max(0,s.econ.hand(a)-s.econ.load(a.stock));
    for(const f of s.world.funds){
      if(!f.built||dist(a,f)>650)continue;
      const known=typeof Relatos!=='undefined'&&Relatos.on(s)?Relatos.stock(s,a,f):null;
      const q=account(f,a);
      if(q&&rationOn(s)&&q.balance>.15){
        const n=min(1.5,q.balance,freeFood(s,f,known));
        if(n>.15)ctx.consider({kind:'bookRation',site:f,n,t:.15},.8*ctx.gain('f',n)-ctx.work(.15)-ctx.travel(f));
      }
      if(q?.ration>.15&&marksOn(s)&&material(a)){
        const n=min(1.5,q.ration),demand=max(0,...Object.values(ctx.V))- (ctx.V.f??.5)*.5;
        const quote={authority:{type:'fund',id:f.id},issuer:f.founder??a.id};
        let liquidity=0;for(const b of s.agents)if(b!==a&&!b.dead&&b.adult&&dist(b,a)<250)liquidity=max(liquidity,factor(s,b,quote));
        const value=.45*n*max(0,demand)*liquidity-.06*(ctx.V[material(a)]??.2)-ctx.work(.15)-ctx.travel(f);
        ctx.consider({kind:'mintRation',site:f,n,t:.15},value);
      }
      if(free<=.05)continue;
      const rights=[null,...a.tokens.filter(t=>own(t,'fund',f.id))];
      for(const t of rights){
        const n=min(free,claimable(s,a,f,t));
        if(n<=.05)continue;
        const choices=food(s).map(k=>({k,n:min(n,Social.allow(s,a,f,k,true,known))})).filter(x=>x.n>.05);
        for(const x of choices){
          const task={kind:'claimRation',site:f,r:x.k,n:x.n,token:t,t:.2};
          if(known)task.relatoFrame=Relatos.report(a,'fundo:'+f.id)?.frame;
          ctx.consider(task,ctx.gain(x.k,x.n)-ctx.work(.2)-ctx.travel(f));
        }
      }
    }
  }
  function finish(s,a,t){
    const f=t.site;if(!on(s)||!f?.built)return 0;
    const q=account(f,a);
    if(t.kind==='bookRation'){
      if(!rationOn(s)||!q)return 0;
      const n=min(t.n,q.balance,freeFood(s,f));if(n<=EPS)return 0;
      q.balance-=n;q.ration+=n;tally(s,'racaoContaEmitida',n);if(typeof ReifyRegimes!=='undefined')ReifyRegimes.account(s,a,'fund',f.id,true);a.detail='Recebeu uma racao anotada no fundo.';return n;
    }
    if(t.kind==='mintRation'){
      if(!marksOn(s)||!q)return 0;
      const n=min(t.n,q.ration);if(n<=EPS)return 0;
      // The fund is liable, the sponsor identifies the mark; its holder pays the physical support.
      const mat=material(a);if(!mat)return 0;
      const sponsor=s.all[f.founder]||a;
      s.acc.input[mat]+=s.econ.use(a,mat,.06);create(s,sponsor,a,{type:'fund',id:f.id},n,mat);
      s.acc.issued++;s.acc.credIssuedNominal=(s.acc.credIssuedNominal||0)+n;
      q.ration-=n;a.detail='Transformou sua racao em uma marca transferivel.';return n;
    }
    if(t.kind==='claimRation'){
      const free=max(0,s.econ.hand(a)-s.econ.load(a.stock));
      const n=min(free,t.n,claimable(s,a,f,t.token),Social.allow(s,a,f,t.r,true));
      if(n<=EPS){if(t.token&&free>EPS&&claimable(s,a,f,t.token)>EPS&&typeof UnidadeConta!=='undefined')UnidadeConta.settled(s,t.token,a,false);if(typeof Relatos!=='undefined')Relatos.finish(s,a,f,t,0);return 0}
      const got=s.econ.draw(f.stock,t.r,n);a.stock[t.r]+=got;
      if(t.token)useMark(s,a,t.token,got);else q.ration-=got;
      Social.take(s,a,f,t.r,got,true);s.acc.flows.common+=got;if(typeof Relatos!=='undefined')Relatos.finish(s,a,f,t,got);
      tally(s,'racaoContaResgatada',got);a.detail='Resgatou sua racao no fundo.';return got;
    }
    return 0;
  }
  function label(s,a,t){return [{bookRation:'Anotando direito a racao',mintRation:'Fazendo marca de racao',claimRation:'Retirando racao anotada'}[t.kind],'token']}
  function minute(s){
    if(!on(s))return;
    for(const t of s.tokens){
      if(t.dead||!t.authority)continue;
      const {type,id}=t.authority;
      const exists=type==='fund'?fund(s,id)?.built:type==='state'?state(s,id):group(s,id);
      if(exists)continue;
      t.dead=true;
      const a=s.all[t.holder];if(a){a.tokens=a.tokens.filter(x=>x!==t);if(typeof UnidadeConta!=='undefined')UnidadeConta.settled(s,t,a,false)}
      s.acc.defaults++;tally(s,'marcaContaPerdida');
    }
  }
  function summary(s){
    const t=s.tot||{};
    return {depositos:t.contaDepositos||0,retiradas:t.contaRetiradas||0,racao:t.racaoContaEmitida||0,
      resgatada:t.racaoContaResgatada||0,marcas:t.marcaContaEmitida||0,movimentos:t.marcaContaMovimentos||0,
      cadeias:t.marcaContaCadeias||0,imposto:t.marcaContaImposto||0,salarios:t.marcaContaSalario||0,perdidas:t.marcaContaPerdida||0};
  }
  return {KINDS,put,take,price,create,moved,factor,authorityFor,payTax,payWage,options,finish,label,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ContasRacao',ordem:100,mod:ContasRacao});
