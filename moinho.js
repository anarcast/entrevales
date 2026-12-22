/* Moinho: serviço negociado, pago em parte da farinha produzida.
   O direito de receber vem dos construtores vivos da obra. */
const Moinho=(()=>{
  'use strict';
  const {min,max}=Math,FPM=120;
  const active=s=>s.cfg.taxaMoagem!==0;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const stats=s=>s.moagem??={contratos:0,registrados:0,usos:0,taxas:0,farinha:0};
  const usable=(s,w)=>w&&w.done&&!w.dead&&w.type==='moinho'&&s.works.includes(w);
  function owners(s,w){
    const builders=[...(w.builders||new Map())].map(([id,peso])=>({a:s.all[id],peso})).filter(x=>x.a&&!x.a.dead&&x.peso>0);
    if(!builders.length&&w.owner!=null&&s.all[w.owner]&&!s.all[w.owner].dead)builders.push({a:s.all[w.owner],peso:1});
    return builders;
  }
  const representative=list=>[...list].sort((a,b)=>b.peso-a.peso||a.a.id-b.a.id)[0]?.a;
  function existing(s,w,a){
    const c=w.moagem?.get(a.id);
    if(!c||c.until<=s.frame)return null;
    if(c.reg&&(!s.arch?.houses.includes(c.reg)||c.reg.dead))c.reg=null;
    return c;
  }
  function quote(s,w,a,ctx,out,r){
    const list=owners(s,w),owner=representative(list);
    if(!owner||list.some(x=>x.a===a))return {w,fee:0,owner:owner?.id??null};
    const handTime=r.t,millTime=handTime*.45,bonus=1.25;
    const gain=ctx.gain(r.out,out*(bonus-1))+ctx.work(handTime)-ctx.work(millTime)-max(0,ctx.travel(w)-.3*ctx.travel(a.cave));
    const fullValue=max(.01,ctx.gain(r.out,out*bonus));
    const ceiling=min(.5,max(0,gain/fullValue));
    const c=existing(s,w,a);
    if(c)return c.rate<=ceiling?{w,fee:c.rate,owner:owner.id}:null;
    const trust=min(1,max(0,owner.ties?.get(a.id)||0));
    const scarcity=max(0,1-s.econ.foodOf(owner.stock)/3);
    const floor=.025+.06*(1-trust)+.05*scarcity;
    if(ceiling<floor)return null;
    const rate=(floor+ceiling)/2;
    return {w,fee:rate,owner:owner.id};
  }
  function offer(s,a,ctx,r,out,val){
    if(!active(s)||r.op!=='moer')return;
    for(const w of s.works){
      if(!usable(s,w)||dist(a,w)>260)continue;
      const q=quote(s,w,a,ctx,out,r);
      if(!q)continue;
      const t=r.t*.45;
      const v=val+ctx.gain(r.out,out*1.25*(1-q.fee))-ctx.gain(r.out,out)+ctx.work(r.t)-ctx.work(t)+.3*ctx.travel(a.cave)-ctx.travel(w);
      ctx.consider({kind:'process',site:w,recipe:r,fuel:null,batch:1,t,mill:q},v);
    }
  }
  function allowed(s,a,t){
    if(!active(s)||!t.mill)return true;
    const w=t.mill.w;
    if(!usable(s,w)||t.site!==w||t.recipe?.op!=='moer')return false;
    const list=owners(s,w),owner=representative(list);
    if(t.mill.fee>0&&(!owner||owner.id!==t.mill.owner))return false;
    if(t.mill.fee===0&&owner&&!list.some(x=>x.a===a))return false;
    return true;
  }
  function yieldMul(s,t){return active(s)&&t.mill?1.25:1}
  function finish(s,a,t,n){
    if(!active(s)||!t.mill||n<=0)return;
    const {w,fee}=t.mill,st=stats(s);
    st.usos++;st.farinha+=n;
    if(fee<=0)return;
    const list=owners(s,w),total=list.reduce((sum,x)=>sum+x.peso,0);
    if(!total)return;
    let paid=0;
    for(const x of list)if(x.a!==a)paid+=s.econ.give(a,x.a,t.recipe.out,n*fee*x.peso/total);
    if(paid<=0)return;
    st.taxas+=paid;
    let c=existing(s,w,a);
    if(!c){
      c={rate:fee,buyer:a.id,rounds:0,paid:0,until:s.frame+20*FPM,reg:null};
      (w.moagem??=new Map()).set(a.id,c);st.contratos++;
      s.emit('trade',a.id,a.name+' negociou '+(100*fee).toFixed(1)+'% da farinha pelo uso do moinho.',paid,w.x,w.y);
    }
    c.rounds++;c.paid+=paid;
    const owner=representative(list);
    if(owner)Social.tie(a,owner,.02);
    // Três moagens cumpridas dão evidência de que vale registrar o contrato.
    // As partes pagam ao escriba em farinha e ele gasta a argila da tabuleta.
    if(c.rounds>=3&&!c.reg&&s.cfg.registro!==0){
      const house=(s.arch?.houses||[]).find(h=>!h.dead&&dist(h,w)<650&&s.all[h.keeper]&&!s.all[h.keeper].dead);
      const keeper=house&&s.all[house.keeper];
      const price=.05;
      if(keeper&&keeper!==a&&(keeper.stock.a+keeper.cave.stock.a)>=.1&&a.stock[t.recipe.out]>=price){
        const feeRecord=s.econ.give(a,keeper,t.recipe.out,price);
        if(feeRecord>=price-1e-9){
          s.acc.input.a+=s.econ.use(keeper,'a',.1);
          c.reg=house;c.until=s.frame+60*FPM;
          (house.moagem??=[]).push({mill:w.uid,buyer:a.id,rate:c.rate,since:s.frame,until:c.until});
          st.registrados++;
          s.emit('rule',a.id,'A taxa acordada no moinho foi registrada em tabuleta.',feeRecord,house.x,house.y);
        }
      }
    }
  }
  function summary(s){return active(s)?{...stats(s)}:{}}
  return {offer,allowed,yieldMul,finish,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Moinho',ordem:130,mod:Moinho});