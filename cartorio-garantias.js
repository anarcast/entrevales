/* CT-9: averbação de garantia em título existente, com dívida e consentimento reais. */
var CartorioGarantias=(()=>{
  const KINDS=new Set(['cartGarantia','cartBaixaGarantia']);
  const CLAY=.1,EPS=1e-8;
  const on=s=>s.cfg.cartorioGarantias!==0&&Cartorio.on(s);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const records=s=>s.cartGarantias||new Map();
  const record=s=>(s.cartGarantias??=new Map());
  const count=(s,k)=>{const t=s.tot??={};t[k]=(t[k]||0)+1};
  const token=(s,id)=>(s.tokens||[]).find(t=>t.id===id);
  const house=(s,id)=>(s.arch?.houses||[]).find(h=>h.id===id&&!h.dead);
  const title=(h,id)=>h?.titles?.find(t=>t.id===id&&t.active);
  const object=(s,id)=>s.objects.get(id);
  const owner=(s,a,o)=>o&&!o.dead&&Direito.dono(s,o)==='p'+a.id;
  const keeper=(s,h)=>s.all[h?.keeper];
  const exists=(s,h)=>h&&!h.dead&&keeper(s,h)&&!keeper(s,h).dead;
  const writes=(s,a)=>a&&!a.dead&&Lang.level(s,a)>=5;
  const trusts=(s,a,h)=>a===keeper(s,h)||Reify.has(s,a,'house:'+h.id);
  const canClay=a=>CavernaUso.available(a,'a')+EPS>=CLAY;
  const fee=(s,a,h)=>a!==keeper(s,h)&&keeper(s,h).energy<65?.15:0;
  const feeGood=(s,a,n)=>n?s.econ.FOOD.find(k=>(a.stock[k]||0)>=n):null;
  const held=(s,o)=>[...records(s).values()].some(g=>g.obj===o.uid&&g.status!=='baixada');
  function eligible(s,a,h,t,debt){
    const o=t&&object(s,t.obj),b=debt&&s.all[debt.holder],k=keeper(s,h);
    return on(s)&&exists(s,h)&&writes(s,a)&&writes(s,k)&&dist(k,h)<=75&&t?.active&&
      t.owner==='p'+a.id&&owner(s,a,o)&&!held(s,o)&&debt&&!debt.dead&&!debt.authority&&
      debt.issuer===a.id&&debt.value>EPS&&debt.garantia==null&&b&&!b.dead&&b!==a&&
      dist(b,h)<=75&&trusts(s,b,h)&&Direito.de(s,b,o,t.owner)>=.25&&
      (writes(s,b)||Lang.intel(b,k)>.4)&&canClay(a)&&(!fee(s,a,h)||feeGood(s,a,fee(s,a,h)));
  }
  function guarantee(s,debt){
    if(!on(s)||!debt||debt.garantia==null)return null;
    return records(s).get(debt.garantia)||null;
  }
  // Consultável pela CT-13: um documento não dá direito sobre bem alienado ou contestado.
  function assetValid(s,g){const h=house(s,g.house),t=title(h,g.title),a=s.all[g.debtor];return !!(exists(s,h)&&t?.owner==='p'+g.debtor&&a&&!a.dead&&owner(s,a,object(s,g.obj)))}
  function canClose(s,a,g){
    if(g.status==='baixada')return false;
    if(g.status==='paga'||g.status==='extinta')return a.id===g.debtor||a.id===g.creditor||a===keeper(s,house(s,g.house));
    return a.id===g.creditor&&!assetValid(s,g);
  }
  function enforceable(s,g){
    if(!on(s)||!g||!['ativa','vencida'].includes(g.status)||g.remaining<=EPS||g.status==='ativa'&&token(s,g.token)?.dead)return false;
    const h=house(s,g.house),t=title(h,g.title),o=object(s,g.obj);
    const a=s.all[g.debtor],b=s.all[g.creditor];
    const dn='p'+g.debtor;
    return !!(exists(s,h)&&t?.owner===dn&&a&&!a.dead&&b&&!b.dead&&owner(s,a,o)&&
      trusts(s,b,h)&&Direito.de(s,b,o,dn)>=.25);
  }
  const atHouse=(s,a,h)=>exists(s,h)&&writes(s,a)&&writes(s,keeper(s,h))&&dist(a,h)<=65&&dist(keeper(s,h),h)<=75;
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant||!writes(s,a))return;
    const debts=(s.tokens||[]).filter(t=>!t.dead&&!t.authority&&t.issuer===a.id&&t.garantia==null);
    for(const h of s.arch?.houses||[]){
      if(!exists(s,h)||dist(a,h)>650)continue;
      for(const t of h.titles||[]){
        if(t.owner!=='p'+a.id||!t.active)continue;
        for(const d of debts){
          if(!eligible(s,a,h,t,d))continue;
          const b=s.all[d.holder],v=(a.vAvg??1)*Math.min(2,d.value)*(.35+.35*(1-Social.rel(a,b.id)));
          ctx.consider({kind:'cartGarantia',site:h,title:t.id,debt:d.id,t:.35},v-ctx.travel(h)-ctx.work(.35)-CLAY*(ctx.V.a||.3)-fee(s,a,h)*(ctx.V.f||.5));
        }
      }
      for(const g of records(s).values()){
        if(g.house!==h.id||!canClose(s,a,g))continue;
        if(!canClay(a)||fee(s,a,h)&&!feeGood(s,a,fee(s,a,h)))continue;
        ctx.consider({kind:'cartBaixaGarantia',site:h,guarantee:g.id,t:.25},.55*(a.vAvg??1)-ctx.travel(h)-ctx.work(.25)-CLAY*(ctx.V.a||.3)-fee(s,a,h)*(ctx.V.f||.5));
      }
    }
  }
  function spend(s,a,h){
    const n=fee(s,a,h),k=feeGood(s,a,n);
    if(!canClay(a)||n&&!k)return false;
    const x=s.econ.use(a,'a',CLAY);s.acc.input.a+=x;
    if(n)s.econ.give(a,keeper(s,h),k,n);
    h.tablets=(h.tablets||0)+1;h.tb=(h.tb||0)+1;h.tbWeight=(h.tbWeight||0)+.075;
    return true;
  }
  function finish(s,a,t){
    const h=t.site;if(!on(s)||!atHouse(s,a,h))return 0;
    if(t.kind==='cartGarantia'){
      const proof=title(h,t.title),d=token(s,t.debt);
      if(!eligible(s,a,h,proof,d)||!spend(s,a,h))return 0;
      const g={id:d.id,token:d.id,obj:proof.obj,title:proof.id,house:h.id,debtor:a.id,creditor:d.holder,
        value:d.value,remaining:d.value,frame:s.frame,status:'ativa',author:keeper(s,h).id};
      record(s).set(g.id,g);d.garantia=g.id;
      (proof.garantias??=[]).push(g.id);
      count(s,'cartMov_garantia');a.detail='Registrou uma garantia de dívida sobre o título.';
      return 1;
    }
    const g=records(s).get(t.guarantee);
    if(!g||g.house!==h.id||!canClose(s,a,g)||!spend(s,a,h))return 0;
    g.status='baixada';g.closed=s.frame;count(s,'cartBaixaGarantia');
    a.detail='Deu baixa na garantia registrada.';return 1;
  }
  function settled(s,debt,paid){
    const g=guarantee(s,debt);if(!g||g.status!=='ativa')return;
    g.remaining=Math.max(0,g.value-Math.max(0,paid));
    g.status=g.remaining<=EPS?'paga':'vencida';g.settled=s.frame;
    count(s,g.status==='paga'?'cartGarantiaPaga':'cartGarantiaVencida');
  }
  function expired(s,debt){const g=guarantee(s,debt);if(g?.status==='ativa'){g.status='extinta';g.settled=s.frame;count(s,'cartGarantiaExtinta')}}
  function transferred(s,debt,to){
    const g=guarantee(s,debt);if(!g||g.status!=='ativa')return;
    g.creditor=to.id;g.transferred=s.frame;count(s,'cartGarantiaTransferida');
  }
  function list(s,o){return on(s)?[...records(s).values()].filter(g=>g.obj===o.uid&&g.status!=='baixada'):[]}
  const label=(s,a,t)=>[t.kind==='cartGarantia'?'Registrando garantia':'Dando baixa na garantia','build'];
  return {on,KINDS,options,finish,label,guarantee,enforceable,settled,expired,transferred,list};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'CartorioGarantias',ordem:203,mod:CartorioGarantias});
