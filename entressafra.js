/* Entressafra: crédito de comida a quem espera a colheita (SPEC §22.2, Issue #95).
     Quem plantou e ainda não colheu (lavoura própria com crescimento <1) e está com pouca comida (<2) pede adiantamento a um vizinho de
     confiança que tem sobra (>6): empresta até 1,5 de comida (no máximo 30% do que passa de 5). Juro = .1 + .3·(1 − laço), de .1 a .4; se há casa
     de tabuletas viva por perto (650 px) o empréstimo é registrado: juro menos .05 e prazo maior (18 min contra 12), e a falta de pagamento
     fica na casa (h.faults) e abala a crença do devedor nela (Reify.shock). Pagamento: o devedor entrega até 60% do que passa de 3 de comida,
     a cada rodada, até quitar. Vencido sem quitar: o credor perde confiança nele (observe/grudge), e quem não cumpre não consegue novo
     empréstimo de quem foi lesado (Social.cheater). Medidas: s.tot.safraEmprestado/Pago/Perdido, Entressafra.summary(s). cfg.entressafra=0 desliga.
     Sem regime prévio: o juro nasce do laço e a garantia, do que a casa de tabuletas já oferece. */
const Entressafra = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const L=s=>s.safra??={loans:[],serial:0};
  const food=(s,a)=>CavernaUso.on(s)?s.econ.FOOD.reduce((n,k)=>n+CavernaUso.available(a,k),0):s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
  function move(s,from,to,amt){
    let left=amt,done=0;
    if(CavernaUso.on(s)){for(const k of s.econ.FOOD){if(left<=1e-9)break;const x=CavernaUso.handoff(s,from,to,k,left);left-=x;done+=x}return done;}
    for(const k of s.econ.FOOD){if(left<=1e-9)break;const x=s.econ.give(from,to,k,min(left,from.stock[k]||0));left-=x;done+=x}
    // o que está só na caverna do credor
    for(const k of s.econ.FOOD){if(left<=1e-9)break;const have=from.cave.stock[k]||0;if(have<=1e-9)continue;const x=min(left,have);from.cave.stock[k]-=x;to.stock[k]=(to.stock[k]||0)+x;left-=x;done+=x}
    return done;
  }
  function planters(s){
    const m=new Map();
    for(const c of s.world.cells||[]){const cr=c.crop;if(cr&&cr.planter!=null&&(cr.growth||0)<1)m.set(cr.planter,(m.get(cr.planter)||0)+1)}
    return m;
  }
  function init(s){L(s)}
  function minute(s){
    if(s.cfg.entressafra===0||typeof Social==='undefined')return;
    const B=L(s),houses=(s.arch?.houses||[]).filter(h=>!h.dead&&h.keeper!=null&&!s.all[h.keeper]?.dead);
    // Pagamento, quitação e vencimento.
    for(const ln of B.loans){
      if(ln.done)continue;
      const lender=s.all[ln.from],b=s.all[ln.to];
      if(!b||b.dead||!lender||lender.dead){ln.done=true;tally(s,'safraPerdido',ln.owed);continue}
      const surplus=food(s,b)-3;
      if(surplus>0){
        const x=move(s,b,lender,min(ln.owed,.6*surplus));
        ln.owed-=x;tally(s,'safraPago',x);
        if(ln.owed<.05){ln.done=true;Social.observe(s,lender,b.id,true,.8);if(ln.reg!=null&&typeof Reify!=='undefined')Reify.bump(b,'house:'+ln.reg,.05);continue}
      }
      if(s.frame>ln.due){
        ln.done=true;tally(s,'safraPerdido',ln.owed);tally(s,'safraCalote');
        Social.observe(s,lender,b.id,false,1);Social.grudge(lender,b.id,.4);
        const h=houses.find(x=>x.id===ln.reg);if(h){h.faults=(h.faults||0)+1;if(typeof Reify!=='undefined')Reify.shock(b,'house:'+h.id)}
      }
    }
    B.loans=B.loans.filter(l=>!l.done||s.frame-l.due<5*FPM);
    if(s.tick%2)return;
    // Novos pedidos.
    const P=planters(s),debtors=new Set(B.loans.filter(l=>!l.done).map(l=>l.to));
    for(const a of s.agents){
      if(a.dead||!a.adult||!P.has(a.id)||debtors.has(a.id)||food(s,a)>=2)continue;
      let best=null,bs=0;
      for(const l of s.agents){
        if(l===a||l.dead||!l.adult||hypot(l.x-a.x,l.y-a.y)>350||food(s,l)<=6)continue;
        if(Social.cheater?.(l,a.id))continue;
        const r=Social.rel(l,a.id);if(r<.15)continue;
        if(r>bs){bs=r;best=l}
      }
      if(!best)continue;
      const amt=min(1.5,.3*(food(s,best)-5));if(amt<.2)continue;
      const h=houses.find(x=>hypot(x.x-a.x,x.y-a.y)<650);
      const rate=clamp(.1+.3*(1-bs)-(h?.05:0),.1,.4);
      const got=move(s,best,a,amt);if(got<.05)continue;
      B.loans.push({id:B.serial++,from:best.id,to:a.id,amt:got,owed:got*(1+rate),rate,t0:s.frame,due:s.frame+(h?18:12)*FPM,reg:h?h.id:null,done:false});
      tally(s,'safraEmprestado',got);tally(s,'safraN');
      if(h)tally(s,'safraRegistrado');
    }
  }
  function summary(s){
    const t=s.tot||{},r=x=>+(x||0).toFixed(2);
    return {emprestimos:t.safraN||0,registrados:t.safraRegistrado||0,emprestado:r(t.safraEmprestado),pago:r(t.safraPago),perdido:r(t.safraPerdido),calotes:t.safraCalote||0,abertos:L(s).loans.filter(l=>!l.done).length};
  }
  return {init,minute,summary};
})();
// Registro do módulo sem editar a linha MODS de economy.js (docs/GIT_PROTOCOLO.md §7.3).
(globalThis.EntrevalesMods??=[]).push({nome:'Entressafra',ordem:100,mod:Entressafra});