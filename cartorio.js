/* CT-9: marco, testemunho, tabuleta e titulo sao provas, nao mudancas de posse. */
const Cartorio=(()=>{
  'use strict';
  const {min,max,hypot}=Math,FPM=120,CLAY=.1;
  const KINDS=new Set(['cartMarco','cartTabuleta','cartTitulo','cartConsulta','cartVerTabuleta','cartBaixa']);
  const on=s=>s.cfg.cartorio!==0&&s.cfg.direito!==0&&s.cfg.registro!==0;
  const book=s=>s.cartorio??={serial:0,witnesses:new Map(),moves:new Map()};
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const count=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const writes=(s,a)=>a&&!a.dead&&Lang.level(s,a)>=5;
  const houses=s=>(s.arch?.houses||[]).filter(h=>!h.dead&&h.keeper!=null&&!s.all[h.keeper]?.dead);
  const trusts=(s,a,h)=>(s.all[h.keeper]===a||Reify.has(s,a,'house:'+h.id));
  const belongs=(a,dn)=>dn==='p'+a.id||a.group>=0&&dn==='g'+a.group;
  function claim(s,a,o){
    const dn=Direito.dono(s,o);
    if(belongs(a,dn))return dn;
    if(a.claims?.has(o.uid)||o.kind==='land'&&o.commons&&(o.owner===a.id||o.det?.has(a.id)))return 'p'+a.id;
    return null;
  }
  function witness(s,o,place=o){
    if(!on(s)||!o?.uid)return;
    const dn=Direito.dono(s,o);if(!dn)return;
    let w=book(s).witnesses.get(o.uid)||[];
    for(const a of s.agents)if(!a.dead&&a.adult&&dist(a,place)<150&&!belongs(a,dn)){
      w=w.filter(x=>x.id!==a.id||x.owner!==dn);
      w.push({id:a.id,owner:dn,frame:s.frame});
    }
    book(s).witnesses.set(o.uid,w.slice(-24));count(s,'cartTestemunho');
  }
  function movement(s,o,kind,from,to){
    if(!on(s)||!o?.uid)return;
    book(s).moves.set(o.uid,{kind,from,to,frame:s.frame});
  }
  const witnesses=(s,o,dn)=>(book(s).witnesses.get(o.uid)||[]).filter(x=>x.owner===dn&&!s.all[x.id]?.dead);
  const limit=o=>({x:o.x,y:o.y,r:o.r??0,parent:o.parentLandUid??null});
  function norms(s,o){
    const out=[];
    for(const p of s.pacts||[])for(const c of [...(p.ta||[]),...(p.tb||[])])if(c.obj===o.uid)out.push({pact:p.id,verb:c.verb,act:c.act??null});
    return out.slice(0,16);
  }
  function newTitle(s,a,o,dn,house,kind){
    return {id:book(s).serial++,obj:o.uid,kind:o.kind,owner:dn,limit:limit(o),norms:norms(s,o),
      witnesses:witnesses(s,o,dn).map(x=>x.id),frame:s.frame,author:a.id,house:house?.id??null,movement:kind,active:true};
  }
  const copy=(a,t)=>{(a.titleCopies??=[]).push({...t});if(a.titleCopies.length>48)a.titleCopies.shift()};
  const seen=(a,t)=>{(a.titleRead??=new Map()).set(t.obj,{id:t.id,house:t.house,owner:t.owner,frame:t.frame})};
  const current=(h,o)=>(h.titles||[]).filter(t=>t.active&&t.obj===o.uid);
  const costKind=k=>k==='cartTitulo'?2*CLAY:k==='cartTabuleta'||k==='cartBaixa'?CLAY:0;
  function clay(s,a,k,h=null){
    const n=costKind(k);return n<=0||CavernaUso.available(a,'a')>=n&&(!h||a.stock.a>=n||CavernaUso.inside({x:h.x,y:h.y,cave:a.cave}));
  }
  function trustsClaim(s,K,a,o,dn){
    if(K===a)return true;
    const actual=Direito.dono(s,o)===dn,rel=Social.rel(K,a.id),proof=Direito.de(s,K,o,dn);
    const w=witnesses(s,o,dn).length;
    // Um escrivao pode favorecer um aliado; testemunho contraditorio continua existindo.
    return (actual?.35:0)+.45*proof+.12*min(3,w)+.55*rel+(a.group>=0&&a.group===K.group?.15:0)>.55;
  }
  function fee(s,a,K){return K!==a&&K.energy<65?.15:0}
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant||s.frame<(a.cartAt||0))return;
    a.cartAt=s.frame+FPM;
    const objects=[...(s.lands||[]),...(s.world.caves||[]),...(s.works||[]).filter(w=>w.done),...(s.world.funds||[]).filter(f=>f.built)];
    const owned=objects.filter(o=>!o.dead&&o.uid&&dist(a,o)<520&&claim(s,a,o)).sort((x,y)=>dist(a,x)-dist(a,y)).slice(0,6);
    const H=houses(s).filter(h=>dist(a,h)<650);
    for(const o of owned){
      const dn=claim(s,a,o),value=(a.vAvg??1)*(.35+.45*(1-Direito.aceito(s,o))+.2*(o.breached||0));
      if(o.kind==='land'&&!o.cartMark&&CavernaUso.available(a,'s')>=.3){
        const site={kind:'spot',uid:'marco'+o.uid,x:min(s.world.w-12,o.x+(o.r||0)),y:o.y};
        if(s.world.bank(site.x,site.y)>6)ctx.consider({kind:'cartMarco',site,obj:o.uid,owner:dn,t:.35},value-ctx.work(.35)-ctx.travel(site)-.3*(ctx.V.s||.2));
      }
      if(!writes(s,a))continue;
      const ownCopy=(a.titleCopies||[]).some(t=>t.obj===o.uid&&t.owner===dn);
      if(!ownCopy&&clay(s,a,'cartTabuleta'))ctx.consider({kind:'cartTabuleta',site:a.cave,obj:o.uid,owner:dn,t:.4},value-ctx.travel(a.cave)-ctx.work(.4)-CLAY*(ctx.V.a||.3));
      for(const h of H){
        const K=s.all[h.keeper];if(!writes(s,K)||dist(K,h)>75)continue;
        const old=current(h,o);
        const move=book(s).moves.get(o.uid);
        if(old.some(t=>t.owner===dn&&(!move||move.frame<=t.frame)))continue;
        if(!clay(s,a,'cartTitulo',h)||!trustsClaim(s,K,a,o,dn))continue;
        const f=fee(s,a,K),kind=move?.kind||(o.parentLandUid?'divisao':old.length?'cessao':'registro');
        if(f&&s.econ.foodOf(a.stock)<f)continue;
        ctx.consider({kind:'cartTitulo',site:h,obj:o.uid,owner:dn,movement:kind,t:.55},
          1.6*value-ctx.travel(h)-ctx.work(.55)-2*CLAY*(ctx.V.a||.3)-f*(ctx.V.f||.5));
      }
    }
    if(!writes(s,a))return;
    for(const b of s.agents)if(b!==a&&!b.dead&&dist(a,b)<180)for(const proof of (b.titleCopies||[]).filter(x=>x.house==null).slice(-4)){
      const o=s.objects.get(proof.obj);
      if(!o||o.dead||a.titleRead?.get(o.uid)?.id===proof.id||!a.claims?.has(o.uid)&&dist(a,o)>160)continue;
      const value=(a.vAvg??1)*.35*Social.rel(a,b.id);
      ctx.consider({kind:'cartVerTabuleta',site:b,obj:o.uid,title:proof.id,t:.25},value-ctx.travel(b)-ctx.work(.25));
    }
    for(const h of H){
      const trust=trusts(s,a,h),K=s.all[h.keeper];if(dist(K,h)>75)continue;
      for(const t of (h.titles||[]).filter(t=>t.active).slice(-18)){
        const o=s.objects.get(t.obj);if(!o||dist(a,o)>450)continue;
        const actual=Direito.dono(s,o),old=o.dead||t.owner!==actual;
        if(old&&(belongs(a,t.owner)||K===a)&&clay(s,a,'cartBaixa',h)){
          ctx.consider({kind:'cartBaixa',site:h,obj:o.uid,title:t.id,t:.3},.55*(a.vAvg??1)-ctx.travel(h)-ctx.work(.3)-CLAY*(ctx.V.a||.3));
        }
        if(!trust||a.titleRead?.get(t.obj)?.id===t.id||belongs(a,t.owner))continue;
        if(!a.claims?.has(t.obj)&&dist(a,o)>170)continue;
        const v=(a.vAvg??1)*(.3+.4*(1-Direito.de(s,a,o,t.owner))+(a.cartMarks?.has(o.uid)?.12:0));
        ctx.consider({kind:'cartConsulta',site:h,obj:o.uid,title:t.id,t:.25},v-ctx.work(.25)-ctx.travel(h));
      }
    }
  }
  function spend(s,a,k,n){const x=s.econ.use(a,k,n);s.acc.input[k]+=x;return x}
  function atHouse(s,a,h){return h&&!h.dead&&dist(a,h)<=65&&writes(s,a)&&writes(s,s.all[h.keeper])&&dist(s.all[h.keeper],h)<=75}
  function finish(s,a,t){
    if(!on(s))return 0;
    const o=s.objects.get(t.obj);if(!o||o.dead&&t.kind!=='cartBaixa')return 0;
    if(t.kind==='cartMarco'){
      if(o.cartMark||claim(s,a,o)!==t.owner||dist(a,t.site)>40||CavernaUso.available(a,'s')<.3)return 0;
      spend(s,a,'s',.3);o.cartMark={x:t.site.x,y:t.site.y,frame:s.frame};witness(s,o,t.site);count(s,'cartMarcos');return 1;
    }
    if(!writes(s,a))return 0;
    if(t.kind==='cartTabuleta'){
      if(claim(s,a,o)!==t.owner||!CavernaUso.inside(a)||!clay(s,a,t.kind))return 0;
      spend(s,a,'a',CLAY);copy(a,newTitle(s,a,o,t.owner,null,'tabuleta'));count(s,'cartTabuletas');return 1;
    }
    if(t.kind==='cartVerTabuleta'){
      const b=t.site,proof=b.titleCopies?.find(x=>x.house==null&&x.id===t.title);
      if(!proof||b.dead||dist(a,b)>65)return 0;
      seen(a,proof);const rel=Social.rel(a,b.id);if(rel>.45)Direito.marca(s,a,o,.22*rel,proof.owner);
      count(s,'cartTabuletaVista');return 1;
    }
    const h=t.site;if(!atHouse(s,a,h))return 0;
    const K=s.all[h.keeper];
    if(t.kind==='cartConsulta'){
      const title=(h.titles||[]).find(x=>x.id===t.title&&x.active);if(!title||!trusts(s,a,h))return 0;
      seen(a,title);Direito.marca(s,a,o,.35,title.owner);Reify.bump(a,'house:'+h.id,.04);
      count(s,'cartConsultas');return 1;
    }
    if(t.kind==='cartBaixa'){
      const title=(h.titles||[]).find(x=>x.id===t.title&&x.active);
      if(!title||!o.dead&&title.owner===Direito.dono(s,o)||!belongs(a,title.owner)&&a!==K||!clay(s,a,t.kind,h))return 0;
      spend(s,a,'a',CLAY);title.active=false;title.closed=s.frame;count(s,'cartBaixas');return 1;
    }
    if(claim(s,a,o)!==t.owner||!clay(s,a,t.kind,h)||!trustsClaim(s,K,a,o,t.owner))return 0;
    const n=fee(s,a,K),k=n?s.econ.FOOD.find(k=>(a.stock[k]||0)>=n):null;if(n&&!k)return 0;
    if(k)s.econ.give(a,K,k,n);
    spend(s,a,'a',2*CLAY);
    const old=current(h,o);
    for(const x of old)if(x.owner===t.owner||t.movement!=='registro'&&Direito.dono(s,o)===t.owner){x.active=false;x.closed=s.frame}
    const title=newTitle(s,a,o,t.owner,h,t.movement);
    (h.titles??=[]).push(title);h.tablets=(h.tablets||0)+1;h.tb=(h.tb||0)+1;h.tbWeight=(h.tbWeight||0)+.15;
    copy(a,title);seen(a,title);Reify.bump(a,'house:'+h.id,.08);
    count(s,'cartTitulos');count(s,'cartMov_'+t.movement);
    if(t.owner!==Direito.dono(s,o))count(s,'cartContestados');
    if(houses(s).some(q=>q!==h&&current(q,o).some(x=>x.owner!==title.owner)))count(s,'cartOpostos');
    s.emit('rule',a.id,a.name+' registrou um titulo de propriedade.',1,h.x,h.y);
    return 1;
  }
  function sharedProof(s,a,b,c){
    if(!on(s)||!c.obj)return false;
    const x=a.titleRead?.get(c.obj),y=b.titleRead?.get(c.obj);
    if(!x||!y||x.id!==y.id||x.house==null)return false;
    const h=houses(s).find(h=>h.id===x.house);
    return !!h&&trusts(s,a,h)&&trusts(s,b,h)&&(h.titles||[]).some(t=>t.id===x.id&&t.active);
  }
  const label=(s,a,t)=>[{cartMarco:'Marcando limite',cartTabuleta:'Gravando prova em casa',cartTitulo:'Registrando titulo',cartConsulta:'Consultando titulo',cartVerTabuleta:'Lendo tabuleta particular',cartBaixa:'Dando baixa no titulo'}[t.kind],'build'];
  function clayWant(s,a){
    if(!on(s)||!writes(s,a)||CavernaUso.available(a,'a')>=2*CLAY)return 0;
    const candidates=[...(s.lands||[]),a.cave].filter(o=>o&&!o.dead&&claim(s,a,o)&&dist(a,o)<520);
    return candidates.some(o=>!(a.titleCopies||[]).some(t=>t.obj===o.uid&&t.owner===claim(s,a,o)))?.65:0;
  }
  function minute(s){
    if(!on(s))return;
    for(const o of s.lands||[])if(!o.dead&&o.cartMark){
      for(const a of s.agents)if(!a.dead&&a.adult&&dist(a,o.cartMark)<120){
        const marks=a.cartMarks??=new Map();
        if(!marks.has(o.uid))count(s,'cartMarcosVistos');
        marks.delete(o.uid);marks.set(o.uid,s.frame);
        if(marks.size>40)marks.delete(marks.keys().next().value);
      }
    }
  }
  const summary=s=>({titulos:houses(s).reduce((n,h)=>n+(h.titles||[]).filter(t=>t.active).length,0),...Object.fromEntries(Object.entries(s.tot||{}).filter(([k])=>k.startsWith('cart')))});
  return {on,clayWant,KINDS,options,finish,label,witness,movement,sharedProof,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Cartorio',ordem:202,mod:Cartorio});
