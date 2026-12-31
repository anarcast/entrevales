/* Moinho: serviço negociado, pago em parte da farinha produzida.
   O direito de receber vem dos construtores vivos da obra. */
const Moinho=(()=>{
  'use strict';
  const {min,max}=Math,FPM=120;
  const active=s=>s.cfg.taxaMoagem!==0;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const stats=s=>s.moagem??={contratos:0,registrados:0,usos:0,taxas:0,farinha:0};
  // MoinhoTempo carrega depois deste arquivo: só pode ser consultado na hora do uso.
  const MT=()=>typeof MoinhoTempo!=='undefined'?MoinhoTempo:null; // desgaste, vazão e moleiro (moinhotempo.js)
  const usable=(s,w)=>w&&w.done&&!w.dead&&w.type==='moinho'&&s.works.includes(w)&&(!MT()||MT().runs(s,w));
  const TF=(s,w,a)=>ForcaMotriz.on(s)?ForcaMotriz.waterTime(s,w,a):MT()?MT().time(s,w,a):.45,YF=(s,w)=>MT()?MT().yields(s,w):1.25;
  // Posse do moinho (SPEC Moinho Parte 4; MO-4, Issue #403, parte). Nenhuma forma é padrão: sai de quem construiu e de onde está a gente.
  // patrao: o construtor de maior peso que emprega 2+ pessoas fica com o direito. comum: se 60% do trabalho é de um grupo e há ao menos tantos do grupo quanto de fora a <260 px,
  // o direito é dos adultos do grupo por perto (usam de graça; de fora pagam). socios: os construtores (como antes). cfg.moinhoPosse=0 devolve o anterior.
  const fair=s=>s.cfg.moinhoPosse!==0;
  function form(s,w,builders){
    const top=[...builders].sort((a,b)=>b.peso-a.peso||a.a.id-b.a.id)[0];
    if(top&&s.agents.filter(x=>!x.dead&&x.service?.patron===top.a.id).length>=2)return {kind:'patrao',id:top.a.id};
    const by=new Map();let total=0;for(const x of builders){total+=x.peso;if(x.a.group>=0)by.set(x.a.group,(by.get(x.a.group)||0)+x.peso)}
    const [g,pg]=[...by].sort((a,b)=>b[1]-a[1])[0]||[];
    if(g!=null&&pg>=.6*total){
      let inG=0,out=0;for(const x of s.agents)if(!x.dead&&x.adult&&dist(x,w)<260){if(x.group===g)inG++;else out++}
      if(inG>=out&&inG>=3)return {kind:'comum',id:g};
    }
    return {kind:'socios'};
  }
  function owners(s,w){
    const base=builderList(s,w);
    if(!fair(s)||!base.length)return base;
    let f=w.posse;
    const vale=f&&(f.kind==='socios'||(f.kind==='patrao'&&s.all[f.id]&&!s.all[f.id].dead)||(f.kind==='comum'&&s.agents.some(a=>!a.dead&&a.group===f.id)));
    if(!vale){f=w.posse=form(s,w,base);const t=s.tot??={};t['moinhoPosse_'+f.kind]=(t['moinhoPosse_'+f.kind]||0)+1;
      s.emit?.('rule',base[0].a.id,'O direito sobre o moinho ficou como '+(f.kind==='patrao'?'do patrão':f.kind==='comum'?'bem comum do grupo':'dos construtores')+'.',0,w.x,w.y)}
    if(f.kind==='patrao')return [{a:s.all[f.id],peso:1}];
    if(f.kind==='comum'){const m=s.agents.filter(a=>!a.dead&&a.adult&&a.group===f.id&&dist(a,w)<600).map(a=>({a,peso:1}));return m.length?m:base}
    return base;
  }
  function builderList(s,w){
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
  function quote(s,w,a,ctx,out,r,dia){
    const list=owners(s,w),owner=representative(list);
    if(!owner||list.some(x=>x.a===a))return {w,fee:0,owner:owner?.id??null};
    // Boicote: quem tem o dono por trapaceiro ou guarda rancor forte não leva grão ao moinho dele.
    if(fair(s)&&(Social.cheater?.(a,owner.id)||(a.grudge.get(owner.id)||0)>.8))return null;
    const handTime=r.t,millTime=handTime*TF(s,w,a),bonus=YF(s,w);
    const gain=ctx.gain(r.out,out*(bonus-1))+ctx.work(handTime)-ctx.work(millTime)-max(0,ctx.travel(w)-.3*ctx.travel(a.cave));
    const fullValue=max(.01,ctx.gain(r.out,out*bonus));
    // Na leva (#598), o teto é o que sobra ao comprador depois do trabalho, da ida e do que ganharia moendo em casa.
    const ceiling=min(.5,max(0,dia?dia.ganho/dia.valor:gain/fullValue));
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
      const t=r.t*TF(s,w,a);
      const v=val+ctx.gain(r.out,out*YF(s,w)*(1-q.fee-(MT()?MT().cut(s,w,a):0)))-ctx.gain(r.out,out)+ctx.work(r.t)-ctx.work(t)+.3*ctx.travel(a.cave)-ctx.travel(w);
      ctx.consider({kind:'process',site:w,recipe:r,fuel:null,batch:1,t,mill:q},v);
    }
  }
  // A leva no moinho (#598): mesma conta da mão, com a força e o rendimento da roda, menos a taxa e a ida. Quem leva grão para dias
  // anda mais que quem mói uma unidade: até 600 passos, com a distância cobrada na ida.
  function offerDay(s,a,ctx,r,b,tMao){
    if(!active(s))return;
    for(const w of s.works){
      if(!usable(s,w)||dist(a,w)>600)continue;
      const t=tMao*TF(s,w,a),custo=ctx.work(t)+ctx.travel(w),n=b*r.y*(.8+.35*s.econ.sk(a,'k'))*YF(s,w);
      const lv=min(b,Moagem.leva(s,a,r)||0),tl=lv?Moagem.tempoLeva(r,lv):0,mao=lv?max(0,Moagem.valorDia(s,a,r,ctx,lv,Moagem.yieldMul(s,a,r))-ctx.work(tl)-Moagem.cost(s,a,{...r,t:tl},ctx)):0;
      const q=quote(s,w,a,ctx,b,{...r,t:tMao},{ganho:Moagem.valorDia(s,a,r,ctx,b,YF(s,w))-custo-mao,valor:max(.01,ctx.V.f*n*s.econ.GOODS[r.out].food)});
      if(!q)continue;
      const v=Moagem.valorDia(s,a,r,ctx,b,YF(s,w)*(1-q.fee-(MT()?MT().cut(s,w,a):0)))-custo;
      ctx.consider({kind:'process',site:w,recipe:r,fuel:null,batch:b,t,tMao,mill:q},Moagem.porTempo(s,a,v,t,w));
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
  function yieldMul(s,t){return active(s)&&t.mill?YF(s,t.mill.w):1}
  function finish(s,a,t,n){
    if(!active(s)||!t.mill||n<=0)return;
    const {w,fee}=t.mill,st=stats(s);
    st.usos++;st.farinha+=n;ForcaMotriz.millUsed(s,t);
    MT()?.used(s,w,a,t.recipe.out,n);
    if(fee<=0)return;
    const list=owners(s,w),total=list.reduce((sum,x)=>sum+x.peso,0);
    if(!total)return;
    let paid=0;
    for(const x of list)if(x.a!==a)paid+=s.econ.give(a,x.a,t.recipe.out,n*fee*x.peso/total);
    if(paid<=0)return;
    st.taxas+=paid;if(typeof NormasDono!=='undefined')NormasDono.pagou(s,a,w);
    // Roubo no peso: o dono desonesto tira um pouco a mais; quem percebe marca a reputação dele (a fofoca espalha).
    const thief=representative(list);
    if(fair(s)&&thief&&thief!==a&&s.rng()<.3*(thief.strategy?.fraud||0)){
      const extra=s.econ.give(a,thief,t.recipe.out,n*.05);
      if(extra>0){const tt=s.tot??={};tt.moinhoRoubo=(tt.moinhoRoubo||0)+1;if(s.rng()<.4){Social.observe(s,a,thief.id,false,1);Social.grudge(a,thief.id,.25);tt.moinhoRouboVisto=(tt.moinhoRouboVisto||0)+1}}
    }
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
  return {offer,offerDay,allowed,yieldMul,finish,summary,owners};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Moinho',ordem:130,mod:Moinho});